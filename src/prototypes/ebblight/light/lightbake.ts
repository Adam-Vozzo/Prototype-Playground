// The light bake (ENGINE.md 4.1, first three rows; assignment 5): for one room it writes
//   light.r  the baked ambient: a cool scalar map, 0.50 plus a bump at the low line and one toward
//            each open hall, clipped to 1.3 (eblib.py 9 as ref1_gallery.py stage 5a uses it)
//   light.g  the grate shaft: parallel rays from every `grille` and lit `slit` prop of the world,
//            leaning by `lean`, marched on the world tile grid (so a shaft that leaves by a south
//            exit lights the room below), dimming down the wall, cut to 0.45 / 0.72 / 1.0 with a
//            gradient-limited Bayer edge; the machine shadows the wall behind it with one offset
//            read (eblib.shift by (-3, 5), x 0.45; ref3_pumphall.py stage 5b)
//   food     one 160 x 90 map per light group: a port of eblib.pool(). Up to 56 emitter pixels of
//            the group picked by hash; per map texel the sum of (1 - (d/r)^2)^2 x visibility,
//            visibility sphere-traced on the room's distance field (geom.b, 16 steps at most);
//            averaged, times the group's gain, blurred, zero inside solids, times poolMask.
//            The map holds the light at full biomass; the composite multiplies by the group gain
//            (0.25 + 0.75 x biomass) and does the wobble and the five POOL_CUTS bands.
//            Round 2 polish (RULINGS R13, "food light does not grow in step with food"): a group
//            is solved in PARTS and the map is their maximum, never their sum: the BODY (the
//            baked flora of its seam and rivet sites, one pool as before) and each BEAD-STRING by
//            itself, a seam colony on a thread. A part's gain and reach rise with the square
//            root of its pixel count up to a full colony (STRENGTH) and not at all beyond it, and
//            no part enters another's extent or samples: a string hung by a machine neither
//            stretches the machine's pool nor dims it.
//            The map is the light ABOVE the line: the composite and the light field cut every
//            pool at the line (RULINGS R15).
//            Round 3 (RULINGS R16, "food light in air is pools, not fields"): a solved part is
//            shaped by the distance to its nearest emitter (POOL_SHAPE: its fourth band only
//            near a head, its third within 40 px), a part that grows wholly below a tidal room's
//            crust dies above the crust, and in the upper works a machine's colony is lit as a
//            seam (compact pools round its heads) instead of the wide area light. A pool also dims
//            as its colony drowns: that is a gain per group at draw time (light/lightfield.ts,
//            gfx/airshare.ts), never a new solve. The den room's shaft is capped (DEN_SHAFT_CAP).
// Bleed groups (slots 3-6) take the open border pixels of their side's exits as emitters, and
// their `weights` (the share of each neighbour pool A-C that reaches the opening, ENGINE.md 4.5)
// come from the world data alone, so no room's bake depends on another's.
// light.b and light.a (the light factors) belong to the terrain bake and are never touched here.
// Node-safe: no DOM, no clock, erasable syntax only. The generators yield after every row band
// and every sampled emitter, well under 2 ms of work each.
import {
  AMB_CODE, COLS, DIRTY, DROWNED_CODE, FOOD_H, FOOD_W, GEOM, H, LAYER, LIGHT, MARK, MAP_COLS, P, REGION, ROWS, TILE, TILE_ID,
  W, WORLD_COLS, WORLD_ROWS,
  type LightBaker, type LightGroup, type PropDef, type RoomBake, type RoomDef, type Side, type WorldGrid,
} from '../contracts';
import { hash2 } from '../core/rng';

/* ---------- shared numbers (eblib.py section 9 and the reference scripts) ---------- */

/** eblib._B4: the 4 x 4 ordered dither, (b + 0.5) / 16. Room sizes are multiples of 4, so room
 *  and world coordinates give the same pattern. */
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x: number, y: number): number => (B4[((y & 3) << 2) | (x & 3)] + 0.5) / 16;

/** The flat level of `f` (cuts ascending; vals the level at or above each cut). */
export function band(f: number, cuts: readonly number[], vals: readonly number[]): number {
  let out = 0;
  for (let i = 0; i < cuts.length; i++) if (f >= cuts[i]) out = vals[i];
  return out;
}

/** Shaft: soft edge of the slot (px), and the fall down the wall per light kind:
 *  clip(a - dy / b, 0, 1). Stone: ref1_gallery.py (0.92, 230); ash: ref3_pumphall.py (0.95, 260). */
export const SHAFT_SOFT = 2.5;
const FALL = { stone: [0.92, 230], ash: [0.95, 260] } as const;
const SHAFT_EDGE = 0.05;                     // bands(edge=0.05) in both scripts
const SHADOW_OFF = [-3, 5] as const;         // eblib.shift(machine, -3, 5)
const SHADOW_K = 0.45;                       // shaft x 0.45 in the machine's shadow
/** Round 3 (AD6, the den row's 1 % above L* 50): the den room's shaft stops under its middle step
 *  (A3 on ashlar; its top step was A4 and carried r00 to 1.15 %). ref-4 has no shaft at all. */
const DEN_SHAFT_CAP = 0.55;

/** Ambient (ENGINE.md 4.1 row 1). Tidal and drowned rooms: ref1_gallery.py 5a, ref2_cistern.py 5a.
 *  Upper works: ref3_pumphall.py 5a (a brighter hall under open grates; the wall right round the
 *  machine x 0.42). Dens: ref4_den.py (0.55 in the den region, 0.70 elsewhere in a den room). */
const AMB = {
  low: { base: 0.50, line: 0.55, lineSig: 30, hall: 0.30, hallSig: 46 },
  upper: { base: 0.92, line: 0.30, lineSig: 30, hall: 0.22, hallSig: 70 },
  denAir: 0.55, denRoom: 0.70, machineRing: 0.42, max: 1.3,
} as const;

/** Round 2 (AD3): the drowned row's ambient is ref6_beds.py's amb_map, not ref-1's:
 *  clip(1.5 + 0.95 exp(-((y - line) / 34)^2), 0, 1.75) (no hall term in the painter), and x 0.35
 *  under the line (the composite does that part). r12 is ref-2's own room (RULINGS R1) and takes
 *  ref2_cistern.py's: clip(0.50 + 0.55 exp(-((y - line) / 26)^2), 0, 1.3), x 0.35 under the line.
 *  ref-6's ambient comes with ref-6's stronger pools (poolParams), or the floor would own the
 *  food light's fringes. The drowned row's light.r is coded x DROWNED_CODE (1.75 at 255):
 *  `ambientCode(room)` gives a room's code; the composite and the light field decode with it. */
export const AMB_DROWNED = { base: 1.5, line: 0.95, lineSig: 34, max: 1.75 } as const;
export const AMB_REF2 = { base: 0.50, line: 0.55, lineSig: 26, max: 1.3 } as const;
/** Rooms of the drowned row painted by other numbers than ref-6's. The room file's `light` header
 *  (`light ref-2`, `light ref-6`; RoomDef.light) decides; this list is the fallback for a room
 *  without one (a test room built in code). */
const DROWNED_STYLE: Readonly<Record<string, 'ref2' | 'ref1'>> = { r12: 'ref2' };
const HEADER_STYLE: Readonly<Record<string, 'ref6' | 'ref2' | 'ref1'>> = { 'ref-6': 'ref6', 'ref-2': 'ref2', 'ref-1': 'ref1' };
export type DrownedStyle = 'ref6' | 'ref2' | 'ref1' | null;
export const drownedStyle = (room: RoomDef): DrownedStyle => {
  if (room.biome !== 'drowned') return null;
  const header = room.light;
  return (header !== undefined ? HEADER_STYLE[header] : undefined) ?? DROWNED_STYLE[room.id] ?? 'ref6';
};
export { AMB_CODE, DROWNED_CODE };   // contracts.ts section 4 (DROWNED_CODE = 255 / AMB_DROWNED.max)
/** The light.r code of a room: ambient x code = byte. */
export const ambientCode = (room: RoomDef): number => (room.biome === 'drowned' ? DROWNED_CODE : AMB_CODE);
/** What the sim takes of a room's decoded ambient: round 1's sense (ref-1's base 0.50) is kept,
 *  so ref-6's brighter floor is the picture's change, not the animals'. */
export const simAmbientK = (room: RoomDef): number => (drownedStyle(room) === 'ref6' ? 0.5 / AMB_DROWNED.base : 1);

/** The ambient the PICTURE takes at a room pixel: ambientAt, except in the drowned row (AD3). */
export function ambientPictureAt(room: RoomDef, x: number, y: number, line: number | null, halls: readonly number[]): number {
  const style = drownedStyle(room);
  if (style === null || style === 'ref1') return ambientAt(room, x, y, line, halls);
  const a = style === 'ref6' ? AMB_DROWNED : AMB_REF2;
  let v = a.base;
  if (line !== null) { const u = (y - line) / a.lineSig; v += a.line * Math.exp(-u * u); }
  return v > a.max ? a.max : v;
}

/* ---------- the room's light geometry, from world data only ---------- */

/** A light source: a `grille`, or a `slit` with `light=`. World px. */
export interface ShaftSource {
  x0: number; x1: number;      // slot, x0 <= xs < x1 at the top row
  ytop: number;
  slope: number;               // px sideways per px down (`lean`)
  ash: boolean;
  fallA: number; fallB: number;   // strength down the wall: clip(fallA - dy / fallB, 0, 1)
  room: number;                // the room that owns the prop (its shaft may light the rooms below through an exit)
}

/** Round 2 (WD5, R13): the fall of one light prop. Without `fall=` it is the reference painters'
 *  pair for its light kind. With `fall=<px>` the darkest of the three steps ends that many px
 *  below the prop's top row (the strength reaches SHAFT_CUTS[0] there), however far that is: the
 *  room above owns the grille and its shaft is carried through the exit to the line below. */
export function fallOf(p: PropDef, ash: boolean): [number, number] {
  const [a, b] = ash ? FALL.ash : FALL.stone;
  const px = Number(p.args.fall);
  return p.args.fall !== undefined && Number.isFinite(px) && px > 0 ? [a, px / (a - LIGHT.SHAFT_CUTS[0])] : [a, b];
}

/** Every light source in the world (any room can light another through an exit). */
export function shaftSources(world: WorldGrid): ShaftSource[] {
  const out: ShaftSource[] = [];
  for (const r of world.def.rooms) {
    for (const p of r.props) {
      if (p.kind !== 'grille' && !(p.kind === 'slit' && p.args.light)) continue;
      const ox = r.col * W, oy = r.row * H;
      const lean = Number(p.args.lean ?? 0);
      const light = p.args.light ?? (r.row === 0 || r.lut === 'ash' ? 'ash' : 'stone');
      const [fallA, fallB] = fallOf(p, light === 'ash');
      out.push({
        x0: ox + p.x * TILE, x1: ox + (p.x + p.w) * TILE, ytop: oy + p.y * TILE,
        slope: Number.isFinite(lean) ? lean : 0, ash: light === 'ash', fallA, fallB, room: r.index,
      });
    }
  }
  return out;
}

const isLightProp = (p: PropDef): boolean => p.kind === 'grille' || (p.kind === 'slit' && !!p.args.light);

/** World tile occluders for light: masonry, iron, live pipe and closed doors stop it; a light
 *  prop's own rectangle (the slot the baker opens over a grille, a slit through a roof) passes it,
 *  and so does the rest of the roof straight below it, down to the first open tile of each of its
 *  columns (2 tiles at most) (WORLD.md 4.1: a grille is "a light source over solid tiles"; r11's grille covers rows
 *  0-3 of a roof that is 5 tiles thick, so without this its shaft never reaches the room). */
export function lightOccluders(world: WorldGrid, out?: Uint8Array): Uint8Array {
  const occ = out ?? new Uint8Array(WORLD_COLS * WORLD_ROWS);
  const t = world.tiles;
  for (let i = 0; i < occ.length; i++) {
    const k = t[i];
    occ[i] = k === TILE_ID.MASONRY || k === TILE_ID.IRON || k === TILE_ID.PIPE || k === TILE_ID.DOOR ? 1 : 0;
  }
  for (const r of world.def.rooms) {
    const otx = r.col * COLS, oty = r.row * ROWS;
    for (const p of r.props) {
      if (!isLightProp(p)) continue;
      for (let x = p.x; x < p.x + p.w; x++) {
        if (x < 0 || x >= COLS) continue;
        for (let y = Math.max(0, p.y); y < p.y + p.h && y < ROWS; y++) occ[(oty + y) * WORLD_COLS + otx + x] = 0;
        // r11's grille now covers its roof (h=5); this keeps a slot one or two rows short open too.
        for (let y = p.y + p.h; y >= 0 && y < ROWS && y < p.y + p.h + 2 && occ[(oty + y) * WORLD_COLS + otx + x]; y++) occ[(oty + y) * WORLD_COLS + otx + x] = 0;
      }
    }
  }
  return occ;
}

/** Occluder at a world pixel (outside the map: solid). */
export function occAt(occ: Uint8Array, wx: number, wy: number): number {
  const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE);
  if (tx < 0 || ty < 0 || tx >= WORLD_COLS || ty >= WORLD_ROWS) return 1;
  return occ[ty * WORLD_COLS + tx];
}

/** Tile line of sight between two world points: no occluding tile on the segment, the end
 *  tiles themselves excluded. Sampled every 2 px (solids are 2 tiles thick, 10 px). */
export function lineOfSight(occ: Uint8Array, ax: number, ay: number, bx: number, by: number): boolean {
  const dx = bx - ax, dy = by - ay;
  const L = Math.sqrt(dx * dx + dy * dy);
  const n = Math.floor(L / 2);
  const atx = Math.floor(ax / TILE), aty = Math.floor(ay / TILE), btx = Math.floor(bx / TILE), bty = Math.floor(by / TILE);
  for (let k = 1; k < n; k++) {
    const t = k / n, x = ax + dx * t, y = ay + dy * t;
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    if ((tx === atx && ty === aty) || (tx === btx && ty === bty)) continue;
    if (occAt(occ, x, y)) return false;
  }
  return true;
}

/** eblib.shaft for one source at one world pixel, before banding and with the fall applied:
 *  0..1, 1 in the core. The ray is marched one row at a time up to the slot's top row. */
export function shaftAt(s: ShaftSource, occ: Uint8Array, wx: number, wy: number): number {
  const dy = wy - s.ytop;
  if (dy < 0) return 0;
  const xs = wx - dy * s.slope;
  const edge = Math.min(xs - s.x0, s.x1 - xs);
  if (edge <= 0) return 0;
  const k = s.fallA - dy / s.fallB;
  if (k <= 0) return 0;
  for (let t = 1; t < dy; t++) {
    if (occAt(occ, Math.round(wx - t * s.slope), wy - t)) return 0;
  }
  return Math.min(1, edge / SHAFT_SOFT) * Math.min(1, k);
}

/** Sources whose slanted strip can reach a room's pixels. */
function sourcesFor(all: readonly ShaftSource[], ox: number, oy: number): ShaftSource[] {
  return all.filter((s) => {
    if (s.ytop > oy + H) return false;
    const d0 = Math.max(0, oy - s.ytop), d1 = oy + H - s.ytop;
    const a = Math.min(s.x0 + d0 * s.slope, s.x0 + d1 * s.slope), b = Math.max(s.x1 + d0 * s.slope, s.x1 + d1 * s.slope);
    return b >= ox && a <= ox + W;
  });
}

/** The low line row in room px (for the ambient bump), or null: the tide's low line, else the
 *  top row of standing water. */
function lineRow(room: RoomDef): number | null {
  if (room.tideLow !== null) return room.tideLow * TILE;
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
    if (room.tiles[ty * COLS + tx] === TILE_ID.STANDING) return ty * TILE;
  }
  return null;
}

/** Centres (room px) of the room's open halls: its `farhall` props. */
function hallCentres(room: RoomDef): number[] {
  return room.props.filter((p) => p.kind === 'farhall').map((p) => (p.x + p.w / 2) * TILE);
}

/** The ambient scalar of a room at a room pixel (den region and machine ring aside). */
export function ambientAt(room: RoomDef, x: number, y: number, line: number | null, halls: readonly number[]): number {
  if (room.biome === 'den') return AMB.denRoom;
  const a = room.biome === 'upper' ? AMB.upper : AMB.low;
  let v = a.base;
  if (line !== null) { const u = (y - line) / a.lineSig; v += a.line * Math.exp(-u * u); }
  for (const hx of halls) { const u = (x - hx) / a.hallSig; v += a.hall * Math.exp(-u * u); }
  return v > AMB.max ? AMB.max : v;
}

export { lineRow as ambientLine, hallCentres as ambientHalls };

/* ---------- food groups ---------- */

/** How a group is solved (eblib.pool arguments). */
export interface PoolParams {
  reach: number; n: number; gain: number; soften: number; seed: number; kind: string;
  /** Round 3 (AD7, pools not fields): shape the solved map by the distance to the part's nearest
   *  emitter (POOL_SHAPE). Absent: the map is left as solved (a bleed group, the tools). */
  shape?: boolean;
  /** Round 3 (AD7, "stop at the crust"): the room px row above which the part's light dies
   *  (a part that grows wholly below a tidal room's crust), or absent. */
  topY?: number;
}

/** Round 3 (RULINGS R16, "food light in air is pools, not fields"; ART_BIBLE 3: "food-lit surfaces
 *  are V3/V4 within 40 px of food, V2 beyond"). A solved map is cut by the distance to the nearest
 *  emitter of its part: the fourth pool band and up only within HEAD px of a head, the third only
 *  within NEAR px, so far from its heads a pool is at its second band at most. Both caps trade a
 *  band for the next one down, and sit just under the POOL_CUTS they keep a texel below. (Tighter
 *  pairs were tried for the upper works, 6/16 and 5/9: where heads stand every 10 to 15 px, as in
 *  r20's gauge loft, every texel is near one, so they changed under 0.1 % of the frame.)
 *  TOP_FADE: px over which a part dies above `topY`. */
export const POOL_SHAPE = { HEAD: 10, NEAR: 40, TOP_FADE: 6 } as const;

/** The pool arguments of the reference scripts, chosen from what the group's emitters stand on:
 *  - a colony on a machine (most emitters on L2): the recessed-gate pool, a wide soft area light
 *    (ref1 g_gate: reach 72, 56 samples, gain 0.74, soften 7; ref2 g_mach: 46, 56, 0.90, 6):
 *    reach 0.8 x the colony's extent, 24 to 72;
 *  - only bead-strings: ref4's den pool (reach 9, 12 samples, gain 0.8, soften 1);
 *  - a seam colony on the wall: ref1 g_left (reach 20, 24 samples, gain 1.15) and ref2's seam
 *    groups (12 to 15): reach 12 + 0.2 x extent, at most 22; 40 samples for a big colony; the
 *    upper works' leaks are brighter (ref3: gain 1.9 and 2.3);
 *  - a bleed group (light through an exit): reach 40, 24 samples, gain 0.6, soften 3. */
/** The drowned row's pools beside ref-6's ambient. ref6_beds.py's g_disc is 2.3 and its wall pools
 *  1.6 for its own albedo; at those gains the engine's machine plates in r22 and r32 go past V5 (more
 *  than 1.2 % over L* 70), so the gains are cut back until no still loses a check (measured). */
const REF6_GAIN = { machine: 1.2, wall: 1.5 } as const;
/** The upper works' leaks (ref3_pumphall.py: gain 1.9 and 2.3 on seam networks 80 px wide). The
 *  engine's colonies are compact (a site is one tile), so at 2.0 every pool stood at its cap from
 *  jamb to jamb; round 3 (AD7) brings it down until a pool falls off round its heads. */
const UPPER_GAIN = 2.0;
const UPPER_MACHINE_REACH = 28;

/** Round 2 polish (RULINGS R13): "a colony's light rises more slowly than its pixel count". A
 *  part's strength is sqrt(pixels / FULL), 1 from FULL pixels on: its gain is the painters' gain
 *  x strength, and its reach runs from MIN_REACH to the painters' reach with it. So a few lit
 *  pixels make a faint small pool, a colony the reference's, and every pixel after that adds
 *  nothing: a room can carry 0.5 % of emitters without a wash and without more V5. FULL is set
 *  at the smallest colonies round 2's rooms were tuned with (r02's east rivets, 10 px on the
 *  machine; a bead-string, 8 to 12), so their pools are as they were. */
export const STRENGTH = { FULL_WALL: 8, FULL_MACHINE: 12, MIN_REACH: 8 } as const;
export const strengthOf = (pixels: number, full: number): number => (pixels >= full ? 1 : Math.sqrt(Math.max(0, pixels) / full));

/** The pool arguments of one PART of a group. `part`: 'machine' (the body, most of the group's
 *  emitters on the machine layer: the wide soft area light), 'wall' (the body otherwise: a seam
 *  pool) or 'string' (one bead-string: a seam colony on a thread, by the wall's numbers). `total`
 *  is the part's emitter pixels and `span` its extent. */
export type PoolPart = 'machine' | 'wall' | 'string';
export function poolParams(kind: LightGroup['kind'], room: RoomDef, g: number, part: PoolPart, total: number, span: number): PoolParams {
  const seed = 1 + 2 * g;
  if (kind === 'bleed') return { reach: 40, n: 24, gain: 0.6, soften: 3, seed, kind: 'bleed' };
  const grow = (reach: number, k: number): number => Math.round(Math.min(reach, STRENGTH.MIN_REACH) + Math.max(0, reach - STRENGTH.MIN_REACH) * k);
  // ref-6's pools (AD3: they come with its ambient): g_disc gain 2.3, the wall pools 1.6
  const ref6 = drownedStyle(room) === 'ref6';
  const upper = room.biome === 'upper';
  // a colony on the machine (a sprout is never one: it is one tile, and a machine-sized area
  // light would be far too wide for it)
  // Round 3 (AD7): in the upper works a machine's colony is lit as a wall seam, compact pools round
  // its heads (ref-3's wheel: a glow that hugs the rim colony), not as the wide soft area light
  // that washed r20's wheel and the pier behind it and r30's drum (V family 16.3 % and 16.9 % of the
  // frame against ref-3's 8.2 %)
  if (part === 'machine' && kind !== 'sprout' && !upper) {
    const k = strengthOf(total, STRENGTH.FULL_MACHINE);
    return { reach: grow(Math.max(24, Math.min(72, Math.round(0.8 * span))), k), n: 56, gain: (ref6 ? REF6_GAIN.machine : 0.8) * k, soften: 7, seed, kind: 'machine', shape: true };
  }
  // a seam colony on the wall, a bead-string, and a colony seeded in play (R13: lit as a wall
  // seam whatever it grew on)
  const k = strengthOf(total, STRENGTH.FULL_WALL);
  if (part === 'machine' && kind !== 'sprout') {
    // the upper works' machine colony (round 3): a seam pool with a longer skirt
    return { reach: grow(UPPER_MACHINE_REACH, k), n: 56, gain: UPPER_GAIN * k, soften: 4, seed, kind: 'machine', shape: true };
  }
  return {
    reach: grow(Math.max(12, Math.min(22, Math.round(12 + 0.2 * span))), k), n: total > 300 ? 40 : 24,
    gain: (upper ? UPPER_GAIN : ref6 ? REF6_GAIN.wall : 1.15) * k, soften: 2.5, seed, kind: part === 'string' ? 'strings' : kind === 'sprout' ? 'sprout' : 'wall',
    shape: true,
  };
}

const E_FIRST = P.E1, E_LAST = P.E4;
/** PF4 (RULINGS R13: no bake step over 2 ms): texels of emitter squares one step of a pool may
 *  visit. A machine pool's emitter (reach 72) is about 5,300 alone. */
const POOL_WORK = 6000;
const SPHERE_STEPS = 16;

/** The length of the bead-string a `!` anchor hangs (bake/flora.ts stringLength: R2, 20 to 45 px
 *  by hash2(anchor wx, anchor wy, 73)). Repeated here: cross-owner imports of bake/* are not
 *  allowed (ENGINE.md 1). */
function stringLen(wx: number, wy: number): number {
  return 20 + Math.floor(hash2(wx, wy, 73) * 26);
}

/** The emitter pixels of one light group (room px), in parts, flat x, y pairs. `body`: a bleed
 *  group's open border pixels, else the baked flora of the group's seam and rivet sites.
 *  `strings`: one list per bead-string site, its baked pixels and its beads as they hang at the
 *  bake. `onMachine`, `offMachine`: how many of the group's emitters stand on the machine layer
 *  and how many do not, beads included (the vote that makes the body a machine's pool or a
 *  wall's is the one round 2's rooms were tuned with). */
interface Emitters { body: number[]; strings: number[][]; nStrings: number; onMachine: number; offMachine: number; want: Uint8Array }
/** One for a baker, filled again for every group (no arrays are made per group). */
const newEmitters = (): Emitters => ({ body: [], strings: [], nStrings: 0, onMachine: 0, offMachine: 0, want: new Uint8Array(256) });

const isAir = (geom: Uint8Array, x: number, y: number): boolean => geom[(y * W + x) * 4 + 2] > 128;

/** The emitter pixels of light group g (room px). Round 2 polish (R13): a bead-string is kept
 *  apart from the body, so it never enters the body's extent or samples. */
function emittersOf(room: RoomDef, bake: RoomBake, g: number, em: Emitters): Emitters {
  const body = em.body, strings = em.strings;
  body.length = 0;
  let nStrings = 0;
  const grp = bake.groups[g];
  const geom = bake.geom;
  let onMachine = 0, offMachine = 0;
  const count = (x: number, y: number): void => {
    if ((geom[(y * W + x) * 4 + 3] & GEOM.LAYER_MASK) === LAYER.MACHINE) onMachine++; else offMachine++;
  };
  if (grp.kind === 'bleed') {
    if (grp.from >= 0 && grp.side) {
      for (const e of room.exits) {
        if (e.side !== grp.side) continue;
        for (let k = e.from * TILE; k < (e.to + 1) * TILE; k++) {
          const x = e.side === 'W' ? 0 : e.side === 'E' ? W - 1 : k;
          const y = e.side === 'N' ? 0 : e.side === 'S' ? H - 1 : k;
          if (x >= 0 && y >= 0 && x < W && y < H && isAir(geom, x, y)) body.push(x, y);
        }
      }
    }
  } else {
    // want[site + 1]: 1 a seam or rivet site, 2 + k the k-th string site of the group
    const want = em.want;
    want.fill(0);
    let any = false;
    for (const s of bake.sites) {
      if (s.group !== g) continue;
      any = true;
      if (s.kind === 'string') {
        want[s.index + 1] = 2 + nStrings;
        if (nStrings === strings.length) strings.push([]);
        strings[nStrings++].length = 0;
      } else want[s.index + 1] = 1;
    }
    if (any) {
      const m = bake.mark;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const o = (y * W + x) * 4;
        const w = want[m[o + 1]];
        if (!w || (m[o + 3] & MARK.FAR_STEP)) continue;
        const pal = m[o] - 1;
        if (pal < E_FIRST || pal > E_LAST) continue;
        count(x, y);
        if (w > 1) strings[w - 2].push(x, y); else body.push(x, y);
      }
      // bead-strings are drawn by fx/strings.ts, not baked: their beads (every 4 px) and hot
      // tip hang straight down from the anchor at the bake
      const ox = room.col * W, oy = room.row * H;
      for (const s of bake.sites) {
        if (s.group !== g || s.kind !== 'string') continue;
        const list = strings[want[s.index + 1] - 2];
        const ax = s.tx * TILE + 2, ay = s.ty * TILE;
        const len = stringLen(ox + ax, oy + ay);
        for (let d = 4; d <= len; d += 4) {
          const y = Math.min(ay + d, ay + len);
          if (y >= H || !isAir(geom, ax, y)) break;
          list.push(ax, y);
          count(ax, y);
        }
      }
    }
  }
  em.nStrings = nStrings; em.onMachine = onMachine; em.offMachine = offMachine;
  return em;
}

/** The larger side of a part's bounding box (flat x, y pairs). */
function spanOf(list: readonly number[]): number {
  let x0 = W, x1 = -1, y0 = H, y1 = -1;
  for (let i = 0; i < list.length; i += 2) {
    if (list[i] < x0) x0 = list[i]; if (list[i] > x1) x1 = list[i];
    if (list[i + 1] < y0) y0 = list[i + 1]; if (list[i + 1] > y1) y1 = list[i + 1];
  }
  return list.length ? Math.max(x1 - x0, y1 - y0) : 0;
}

/** Separable Gaussian on a FOOD_W x FOOD_H field, edge-clamped (eblib.blur). PF4: a generator
 *  that yields between the two passes and every BLUR_ROWS rows of each. */
const BLUR_ROWS = 30;
function* blurFieldSteps(a: Float32Array, tmp: Float32Array, sigma: number): Generator<number, void, void> {
  if (sigma <= 0) return;
  const R = Math.floor(3 * sigma) + 1;
  const k = new Float32Array(2 * R + 1);
  let s = 0;
  for (let i = -R; i <= R; i++) { k[i + R] = Math.exp(-0.5 * (i / sigma) * (i / sigma)); s += k[i + R]; }
  for (let i = 0; i < k.length; i++) k[i] /= s;
  for (let y = 0; y < FOOD_H; y++) {
    for (let x = 0; x < FOOD_W; x++) {
      let v = 0;
      for (let i = -R; i <= R; i++) { const xx = x + i < 0 ? 0 : x + i >= FOOD_W ? FOOD_W - 1 : x + i; v += k[i + R] * a[y * FOOD_W + xx]; }
      tmp[y * FOOD_W + x] = v;
    }
    if (y % BLUR_ROWS === BLUR_ROWS - 1) yield 0.25 * (y / FOOD_H);
  }
  for (let y = 0; y < FOOD_H; y++) {
    for (let x = 0; x < FOOD_W; x++) {
      let v = 0;
      for (let i = -R; i <= R; i++) { const yy = y + i < 0 ? 0 : y + i >= FOOD_H ? FOOD_H - 1 : y + i; v += k[i + R] * tmp[yy * FOOD_W + x]; }
      a[y * FOOD_W + x] = v;
    }
    if (y % BLUR_ROWS === BLUR_ROWS - 1) yield 0.5 + 0.25 * (y / FOOD_H);
  }
}

/** Weights of a bleed group (ENGINE.md 4.5): for each neighbour pool A-C, (1 - (d/80)^2)^2 of the
 *  distance in px from the pool's centre to the middle of the opening (the nearest opening on that
 *  side), zero where the tile line of sight is blocked. */
export function bleedWeights(world: WorldGrid, occ: Uint8Array, room: RoomDef, side: Side, from: number): [number, number, number] {
  const w: [number, number, number] = [0, 0, 0];
  const nb = world.def.rooms[from];
  if (!nb) return w;
  const ox = room.col * W, oy = room.row * H;
  const mids: [number, number][] = [];
  for (const e of room.exits) {
    if (e.side !== side) continue;
    const m = ((e.from + e.to + 1) / 2) * TILE;
    mids.push(side === 'W' ? [ox, oy + m] : side === 'E' ? [ox + W, oy + m] : side === 'N' ? [ox + m, oy] : [ox + m, oy + H]);
  }
  for (let p = 0; p < 3 && p < nb.pools.length; p++) {
    const px = nb.col * W + nb.pools[p].tx * TILE + 2.5, py = nb.row * H + nb.pools[p].ty * TILE + 2.5;
    let best = 0;
    for (const [mx, my] of mids) {
      const d = Math.hypot(mx - px, my - py) / 80;
      if (d >= 1) continue;
      // the opening's middle sits on the shared edge: test the line to a point just inside the neighbour
      const ix = mx + (side === 'W' ? -1 : side === 'E' ? 1 : 0), iy = my + (side === 'N' ? -1 : side === 'S' ? 1 : 0);
      if (!lineOfSight(occ, px, py, ix, iy)) continue;
      const q = (1 - d * d) * (1 - d * d);
      if (q > best) best = q;
    }
    w[p] = best;
  }
  return w;
}

/* ---------- the two solvers as pure functions (the tools call them on the painters' masks) ---------- */

/** eblib.bands(sh_fall, SHAFT_CUTS, SHAFT_VALS, edge=0.05) into light.g: the ordered dither is
 *  limited by the local gradient (np.gradient), so a shallow field still ends in a crisp edge. Then
 *  the machine's offset shadow: x 0.45 on a non-machine pixel that the L2 mask shifted by (-3, 5)
 *  covers. `field` is W x H, 0..1, before banding.
 *  `cap` (round 3): the brightest step the room's shaft may show (the den room's: DEN_SHAFT_CAP). */
export function bandShaft(field: Float32Array, geom: Uint8Array, light: Uint8Array, cap = 1): void {
  const layerAt = (x: number, y: number) => geom[(y * W + x) * 4 + 3] & GEOM.LAYER_MASK;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, f = field[i];
    if (f <= 0 && (x === 0 || field[i - 1] <= 0) && (x === W - 1 || field[i + 1] <= 0)
      && (y === 0 || field[i - W] <= 0) && (y === H - 1 || field[i + W] <= 0)) { light[i * 4 + 1] = 0; continue; }
    const gx = x === 0 ? field[i + 1] - f : x === W - 1 ? f - field[i - 1] : (field[i + 1] - field[i - 1]) / 2;
    const gy = y === 0 ? field[i + W] - f : y === H - 1 ? f - field[i - W] : (field[i + W] - field[i - W]) / 2;
    const e = Math.min(SHAFT_EDGE, Math.hypot(gx, gy));
    let v = Math.min(cap, band(f + (bayer(x, y) - 0.5) * e * 2, LIGHT.SHAFT_CUTS, LIGHT.SHAFT_VALS));
    if (v > 0 && layerAt(x, y) !== LAYER.MACHINE) {
      const sx = x - SHADOW_OFF[0], sy = y - SHADOW_OFF[1];
      if (sx >= 0 && sy >= 0 && sx < W && sy < H && layerAt(sx, sy) === LAYER.MACHINE) v *= SHADOW_K;
    }
    light[i * 4 + 1] = Math.round(v * 255);
  }
}

export interface PoolScratch { field: Float32Array; tmp: Float32Array; texAir: Uint8Array; dist?: Float32Array }
export const poolScratch = (): PoolScratch => ({
  field: new Float32Array(FOOD_W * FOOD_H), tmp: new Float32Array(FOOD_W * FOOD_H), texAir: new Uint8Array(FOOD_W * FOOD_H),
  dist: new Float32Array(FOOD_W * FOOD_H),
});

/** Round 3 (AD7): the distance in px from every map texel to the nearest emitter of a part, a
 *  two-pass 3-4 chamfer on the half-resolution grid (within 8 % of the true distance). */
function emitterDistance(xs: readonly number[], ys: readonly number[], dist: Float32Array): void {
  const BIG = 1e6;
  dist.fill(BIG);
  for (let k = 0; k < xs.length; k++) {
    const i = xs[k] >> 1, j = ys[k] >> 1;
    if (i >= 0 && j >= 0 && i < FOOD_W && j < FOOD_H) dist[j * FOOD_W + i] = 0;
  }
  const A = 2, B = 2.83;                       // one texel is 2 px: straight and diagonal steps
  for (let j = 0; j < FOOD_H; j++) for (let i = 0; i < FOOD_W; i++) {
    const t = j * FOOD_W + i;
    let d = dist[t];
    if (i > 0 && dist[t - 1] + A < d) d = dist[t - 1] + A;
    if (j > 0) {
      if (dist[t - FOOD_W] + A < d) d = dist[t - FOOD_W] + A;
      if (i > 0 && dist[t - FOOD_W - 1] + B < d) d = dist[t - FOOD_W - 1] + B;
      if (i < FOOD_W - 1 && dist[t - FOOD_W + 1] + B < d) d = dist[t - FOOD_W + 1] + B;
    }
    dist[t] = d;
  }
  for (let j = FOOD_H - 1; j >= 0; j--) for (let i = FOOD_W - 1; i >= 0; i--) {
    const t = j * FOOD_W + i;
    let d = dist[t];
    if (i < FOOD_W - 1 && dist[t + 1] + A < d) d = dist[t + 1] + A;
    if (j < FOOD_H - 1) {
      if (dist[t + FOOD_W] + A < d) d = dist[t + FOOD_W] + A;
      if (i < FOOD_W - 1 && dist[t + FOOD_W + 1] + B < d) d = dist[t + FOOD_W + 1] + B;
      if (i > 0 && dist[t + FOOD_W - 1] + B < d) d = dist[t + FOOD_W - 1] + B;
    }
    dist[t] = d;
  }
}

/** eblib.pool(emit, r, occ, n, seed, gain, soften, raw=True) at half resolution, into one food map
 *  (0..255 = 0..1). Emitters are room px; geom.b is the distance field; `bit` the poolMask bit (0:
 *  unmasked). Yields after every 4 sampled emitters. */
export function* poolMap(geom: Uint8Array, poolMask: Uint8Array, bit: number, xs: readonly number[], ys: readonly number[],
  pp: PoolParams, ox: number, oy: number, map: Uint8Array, sc: PoolScratch): Generator<number, void, void> {
  const { field, tmp, texAir } = sc;
  // texels whose 2 x 2 pixels are mostly air (eblib.pool: x (1 - blur(occ, 0.8) > 0.5))
  for (let j = 0; j < FOOD_H; j++) for (let i = 0; i < FOOD_W; i++) {
    let a = 0;
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) if (isAir(geom, 2 * i + dx, 2 * j + dy)) a++;
    texAir[j * FOOD_W + i] = a >= 2 ? 1 : 0;
  }
  yield 0;                                    // PF4: every part of the solve is its own step
  // order = argsort(hash01(xs, ys, seed + 77)); pick = order[::max(1, len // n)][:n]
  const N = xs.length;
  const order = new Array<number>(N);
  const hv = new Float64Array(N);
  for (let k = 0; k < N; k++) { order[k] = k; hv[k] = hash2(ox + xs[k], oy + ys[k], pp.seed + 77); }
  order.sort((a, b) => hv[a] - hv[b] || a - b);
  const stride = Math.max(1, Math.floor(N / pp.n));
  const pick: number[] = [];
  for (let k = 0; k < N && pick.length < pp.n; k += stride) pick.push(order[k]);
  yield 0;

  const sdAt = (x: number, y: number): number => {
    const xi = x < 0 ? 0 : x >= W ? W - 1 : x | 0, yi = y < 0 ? 0 : y >= H ? H - 1 : y | 0;
    return geom[(yi * W + xi) * 4 + 2] - 128;
  };
  field.fill(0);
  const r = pp.reach, r2 = r * r;
  let work = 0;
  for (let pi = 0; pi < pick.length; pi++) {
    const ex = xs[pick[pi]] + 0.5, ey = ys[pick[pi]] + 0.5;
    const i0 = Math.max(0, Math.floor((ex - r) / 2)), i1 = Math.min(FOOD_W - 1, Math.ceil((ex + r) / 2));
    const j0 = Math.max(0, Math.floor((ey - r) / 2)), j1 = Math.min(FOOD_H - 1, Math.ceil((ey + r) / 2));
    // PF4: a step ends when the next emitter's square would take it past POOL_WORK texels
    const area = (i1 - i0 + 1) * (j1 - j0 + 1);
    if (work > 0 && work + area > POOL_WORK) { work = 0; yield pi / pick.length; }
    work += area;
    for (let j = j0; j <= j1; j++) {
      const py = 2 * j + 1, ddy = ey - py;
      for (let i = i0; i <= i1; i++) {
        const t = j * FOOD_W + i;
        if (!texAir[t]) continue;
        const px = 2 * i + 1, ddx = ex - px;
        const d2 = ddx * ddx + ddy * ddy;
        if (d2 >= r2) continue;
        // visibility: sphere-trace from the texel toward the emitter on the distance field
        const Ld = Math.sqrt(d2);
        let vis = 1;
        if (Ld > 1.5) {
          const ux = ddx / Ld, uy = ddy / Ld;
          let s = 0;
          for (let k = 0; k < SPHERE_STEPS; k++) {
            const rem = Ld - s;
            if (rem <= 1.5) break;
            const sd = sdAt(px + ux * s, py + uy * s);
            if (sd <= 0) { vis = 0; break; }
            if (sd - 0.5 >= rem) break;
            s += sd - 0.5 > 1 ? sd - 0.5 : 1;
          }
        }
        if (vis === 0) continue;
        const q = 1 - d2 / r2;
        field[t] += q * q;
      }
    }
  }
  yield 1;
  const k = pp.gain / Math.max(1, pick.length);
  for (let t = 0; t < field.length; t++) field[t] *= k;
  yield* blurFieldSteps(field, tmp, pp.soften / 2);   // soften is in px; the map is half resolution
  // round 3 (AD7): pools, not fields
  const dist = pp.shape ? sc.dist ?? (sc.dist = new Float32Array(FOOD_W * FOOD_H)) : null;
  if (dist) { emitterDistance(xs, ys, dist); yield 1; }
  const capHead = LIGHT.POOL_CUTS[3] - 0.012, capNear = LIGHT.POOL_CUTS[2] - 0.012;
  const topY = pp.topY ?? -1;
  for (let j = 0; j < FOOD_H; j++) for (let i = 0; i < FOOD_W; i++) {
    const t = j * FOOD_W + i;
    let v = texAir[t] ? field[t] : 0;
    if (v > 0 && dist) {
      const d = dist[t];
      if (d > POOL_SHAPE.NEAR) { if (v > capNear) v = capNear; }
      else if (d > POOL_SHAPE.HEAD && v > capHead) v = capHead;
      if (topY >= 0) { const up = topY - (2 * j + 1); if (up > 0) v *= up >= POOL_SHAPE.TOP_FADE ? 0 : 1 - up / POOL_SHAPE.TOP_FADE; }
    }
    if (v > 0 && bit) {
      const p0 = 2 * j * W + 2 * i;
      if (!((poolMask[p0] | poolMask[p0 + 1] | poolMask[p0 + W] | poolMask[p0 + W + 1]) & bit)) v = 0;
    }
    map[t] = v <= 0 ? 0 : v >= 1 ? 255 : Math.round(v * 255);
  }
  yield 1;
}

/* ---------- the baker ---------- */

export function createLightBaker(world: WorldGrid): LightBaker {
  const occ = new Uint8Array(WORLD_COLS * WORLD_ROWS);
  let occVersion = -1;
  let sources: ShaftSource[] = [];
  const scratch = poolScratch();
  const shaft = new Float32Array(W * H);
  const part = new Uint8Array(FOOD_W * FOOD_H);          // one part's map before it joins its group's
  const partX: number[] = [], partY: number[] = [];
  const emit = newEmitters();

  function prepare(): void {
    if (occVersion === world.version) return;
    lightOccluders(world, occ);
    sources = shaftSources(world);
    occVersion = world.version;
  }

  /* light.r */
  function* ambient(room: RoomDef, bake: RoomBake): Generator<number, void, void> {
    const L = bake.light, geom = bake.geom;
    const line = lineRow(room), halls = hallCentres(room);
    const upper = room.biome === 'upper';
    const code = ambientCode(room);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        let v = ambientPictureAt(room, x, y, line, halls);
        if ((geom[i * 4 + 3] >> GEOM.REGION_SHIFT) === REGION.DEN) v = AMB.denAir;
        else if (upper && (geom[i * 4 + 3] & GEOM.LAYER_MASK) !== LAYER.MACHINE) {
          // ref3: the wall right round the machine is occluded by it (dilate(machine, 2) & ~machine)
          let near = false;
          for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2 && !near; dx++) {
            if (Math.abs(dx) + Math.abs(dy) > 2) continue;
            const xx = x + dx, yy = y + dy;
            if (xx >= 0 && yy >= 0 && xx < W && yy < H && (geom[(yy * W + xx) * 4 + 3] & GEOM.LAYER_MASK) === LAYER.MACHINE) near = true;
          }
          if (near) v *= AMB.machineRing;
        }
        L[i * 4] = Math.min(255, Math.round(v * code));
      }
      if ((y & 7) === 7) yield y / H;
    }
  }

  /* light.g */
  function* shafts(room: RoomDef, bake: RoomBake): Generator<number, void, void> {
    prepare();
    const ox = room.col * W, oy = room.row * H;
    const mine = sourcesFor(sources, ox, oy);
    shaft.fill(0);
    if (mine.length) {
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          let v = 0;
          for (const s of mine) { const f = shaftAt(s, occ, ox + x, oy + y); if (f > v) v = f; }
          shaft[y * W + x] = v;
        }
        if ((y & 3) === 3) yield y / H;
      }
    }
    bandShaft(shaft, bake.geom, bake.light, room.biome === 'den' ? DEN_SHAFT_CAP : 1);
    yield 1;
  }

  /* one food map */
  function* group(room: RoomDef, bake: RoomBake, g: number): Generator<number, void, void> {
    prepare();
    const grp = bake.groups[g];
    const map = bake.food.subarray(g * FOOD_W * FOOD_H, (g + 1) * FOOD_W * FOOD_H);
    if (grp.kind === 'bleed') {
      grp.weights = grp.from >= 0 && grp.side ? bleedWeights(world, occ, room, grp.side, grp.from) : [0, 0, 0];
    }
    const em = emittersOf(room, bake, g, emit);
    let lit = false;
    // a sprout (round 2, R13 seam i: groups 7-11) is not one of the room's pools: no pool-mask bit
    // keeps it in a bay (groups 8-11 have none in the 8-bit mask anyway)
    const bit = grp.kind === 'sprout' || g >= 8 ? 0 : 1 << g;
    const ox = room.col * W, oy = room.row * H;
    const crustY = room.biome === 'tidal' && typeof room.tideHigh === 'number' ? room.tideHigh * TILE : -1;
    // R13: every part by itself, the brightest of them at each texel: the body, then each string
    map.fill(0);
    const bodyPart: PoolPart = em.onMachine >= em.offMachine ? 'machine' : 'wall';
    for (let k = 0; k <= em.nStrings; k++) {
      const list = k === 0 ? em.body : em.strings[k - 1];
      if (list.length === 0) continue;
      partX.length = 0; partY.length = 0;
      for (let i = 0; i < list.length; i += 2) { partX.push(list[i]); partY.push(list[i + 1]); }
      const pp = poolParams(grp.kind, room, g, k === 0 ? bodyPart : 'string', partX.length, spanOf(list));
      // round 3 (AD7, "stop at jambs, lip and crust"): a part that grows wholly below a tidal room's
      // crust keeps its light below it (r11: the gate's pool no longer climbs over the hand-wheel)
      if (crustY >= 0 && pp.shape) {
        let top = H;
        for (let i = 0; i < partY.length; i++) if (partY[i] < top) top = partY[i];
        if (top >= crustY) pp.topY = crustY;
      }
      yield 0;
      yield* poolMap(bake.geom, bake.poolMask, bit, partX, partY, pp, ox, oy, part, scratch);
      for (let t = 0; t < map.length; t++) if (part[t] > map[t]) map[t] = part[t];
    }
    for (let t = 0; t < map.length && !lit; t++) if (map[t]) lit = true;
    // A sprout's group is solved when it shines (R13: "a sprout counts for nothing until it
    // shines"): painted emitters and light in its map. An unpainted sprout slot stays unsolved, and
    // core/sim.ts attachView() hands this bake to eco.sproutsLit, which counts only solved groups.
    grp.solved = grp.kind === 'sprout' ? lit : true;
  }

  return {
    *solve(room: RoomDef, bake: RoomBake) {
      for (const p of ambient(room, bake)) yield 0.05 * p;
      for (const p of shafts(room, bake)) yield 0.05 + 0.15 * p;
      const n = bake.groups.length;
      for (let g = 0; g < n; g++) {
        for (const p of group(room, bake, g)) yield 0.2 + (0.8 * (g + p)) / n;
      }
      bake.dirty |= DIRTY.LIGHT | DIRTY.FOOD;
      yield 1;
    },
    *resolve(room: RoomDef, bake: RoomBake, g: number) {
      if (g < 0 || g >= bake.groups.length) return;
      for (const p of group(room, bake, g)) yield p;
      bake.dirty |= DIRTY.FOOD;
    },
  };
}

/** World px origin of a room index (for tools). */
export const roomOrigin = (index: number): [number, number] => [(index % MAP_COLS) * W, Math.floor(index / MAP_COLS) * H];
