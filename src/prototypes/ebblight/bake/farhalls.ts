// L0 far halls (art bible section 5; eblib.far_halls, far_coords): the room's own arcade redrawn
// at 0.62, 0.38, 0.23 and 0.14 toward a vanishing point on the tide line, in flat steps only:
// S1-S4 (A1-A4 in the upper works) then S5 (A5) haze where grate light reaches the halls, K1, K2,
// K2, K3 then K3 elsewhere. The crust crosses every step. No detail, no emitters.
// Far-hall pixels are exact writes (above the line) with their step number in mark.g and the
// FAR_STEP flag, so the composite can step the tank band down by it under water (ENGINE.md 4.2
// item 4). They carry no substrate and take no light (factor 0). Node-safe, erasable syntax only.
// `farhall` args: vp=x,y (tiles), steps=a,b,c,d, pitch (tiles), kind=colonnade | arcade,
// floor=<n> (the hall's floor is drawn in air), foot=<row> (the row the far piers' feet stand on;
// default the box's foot; a hall given its foot has no floor line under water), end=arcade (the
// last step is the cistern's arcaded end wall, as ref-2 paints it), lit=1|0 (grate light reaches
// the halls: the lit ramp), haze=1 (the far end beyond the last hall is pale S5 / A5 haze even
// when the halls themselves are dark: r32's outfall, RULINGS R10), haze=dim (the far end is the
// lit ramp's first step). world/FORMAT.md has the table.
// Round 2 (AD4, RULINGS R12): a colonnade is square piers under a flat lintel standing on a floor,
// as ref-2's cistern paints them: the piers run from the lintel to the floor in air and through
// every water band, and stand on a floor line (4 px in far coordinates); under the floor line the
// hall is open, as ref-2's floor is water. `gap=<tiles>` is the clear width between two far piers
// (default: the old 1.6 x the box's half-width) and `lintel=<row>` the far lintel's soffit in room
// tiles (default: the box's top row), so a farhall prop that spans a whole room keeps ref-2's
// proportions.
import { GEOM, H, LAYER, MARK, P, PAL, W, type Pal, type PropDef } from '../contracts';
import { inArch } from '../core/shapes';
import { asTerrain, type TerrainCtx } from './materials';
import { crustAt, tideRows } from './tidechart';

/** An opening in the back wall, as props.ts records it (room px). */
export interface Opening {
  kind: 'arch' | 'bay';
  x0: number; y0: number; x1: number; y1: number;   // box, inclusive
  cx: number; half: number; spring: number; base: number;   // the round head (arch), or the bay's width and top
  /** Round 2 (WD3): an arch whose `springing=` lies higher than a round head allows has a flat
   *  (elliptic) head: semi-axes `half` across and `rise` up from the springing. Absent: round. */
  rise?: number;
}

/** Inside an arch's opening (room px): the jambs below the springing, the head above it, round or
 *  elliptic (`rise`). `inArch` with no rise. */
export function inHead(x: number, y: number, cx: number, half: number, spring: number, base: number, rise?: number): boolean {
  if (rise === undefined) return inArch(x, y, cx, half, spring, base);
  const dx = x - cx;
  if (Math.abs(dx) < half && y >= spring && y < base) return true;
  if (y >= spring + 1) return false;
  const u = dx / half, v = (y - spring) / rise;
  return u * u + v * v < 1;
}

export const FAR_SCALES = [0.62, 0.38, 0.23, 0.14] as const;
const LIT_STONE: readonly Pal[] = [P.S1, P.S2, P.S3, P.S4];
const LIT_ASH: readonly Pal[] = [P.A1, P.A2, P.A3, P.A4];
const DARK: readonly Pal[] = [P.K1, P.K2, P.K2, P.K3];
// Round 2 polish (F1, R15 "the far vanishing point on the flood line"): a hall whose vanishing
// point stands above its floor shows that floor in air, one strip in front of each step. The
// strips in front of the nearest `floor=<n>` colonnades are K2, so the K1 piers stand on them;
// farther strips are the haze's own step. Under water every strip is open water (ref-2: the floor
// between far piers is water).
const DARK_FLOOR: Pal = P.K2, DARK_FLOOR_FAR: Pal = P.K3;
// `haze=dim`: the far end of a dark hall catches a little of the room's stone light, the dimmest
// step of the lit ramp (S1, A1 in the upper works): the haze beyond the last step (what shows in
// an end wall's arches) and the floor strip in front of that last step. The piers and the end
// wall stay K, so they are silhouettes against it, as they are against lit water at flood.

/** The colour one step up the same ramp: what the crust's x 1.45 lands on after the snap. */
function brighter(p: Pal): Pal {
  switch (p) {
    case P.K1: return P.K2; case P.K2: return P.K3; case P.K3: return P.S1;
    case P.S1: return P.S2; case P.S2: return P.S3; case P.S3: return P.S4; case P.S4: return P.S5;
    case P.A1: return P.A2; case P.A2: return P.A3; case P.A3: return P.A4; case P.A4: return P.A5;
    default: return p;
  }
}

/** The colour one step down the same ramp (a lit hall's floor strip). */
function darker(p: Pal): Pal {
  switch (p) {
    case P.K2: return P.K1; case P.K3: return P.K2; case P.S1: return P.K3;
    case P.S2: return P.S1; case P.S3: return P.S2; case P.S4: return P.S3; case P.S5: return P.S4;
    case P.A1: return P.K3; case P.A2: return P.A1; case P.A3: return P.A2; case P.A4: return P.A3; case P.A5: return P.A4;
    default: return p;
  }
}

function parseList(s: string | undefined, def: readonly number[]): number[] {
  if (!s) return def.slice();
  const v = s.split(',').map(Number).filter((n) => Number.isFinite(n) && n > 0 && n < 1);
  return v.length ? v : def.slice();
}

export interface FarSpec {
  vx: number; vy: number;                 // vanishing point, room px
  scales: number[];
  lit: boolean;                           // grate light reaches the far halls
  haze: boolean;                          // the far end is pale haze whatever `lit` says
  dim?: boolean;                          // `haze=dim` on a dark hall: the far end is the lit ramp's first step
  /** Round 3 (WD7): `haze=lit` on a dark hall, the dim far end one step brighter (S2 beyond the end
   *  wall, S1 down the floor from the second step on): the far end takes the dim stone light of a
   *  shaft that reaches it (R15) and the piers stand dark against it. */
  farLit?: boolean;
  ash: boolean;                           // the upper works' ramp
  colonnade: boolean;                     // piers under a flat lintel (drowned row) instead of arches
  /** Round 2 polish (A2, R12 "arcades in flat steps"): `kind=arcade`, round-headed arches whose
   *  crowns stand at the `lintel=` row, on piers to the hall's floor (ref-6's east end). */
  arcade?: boolean;
  cx: number; half: number; spring: number; base: number; pitch: number;   // the far arcade, room px
  rise?: number;                          // an elliptic head (WD3), scaled with the far half
  lintel: number;                         // colonnade: the far lintel's soffit, room px (v above it is wall)
  /** Round 2 polish (F1): `floor=<n>` on a colonnade or an arcade. In air the hall's own floor is
   *  drawn under each step's floor line, K2 in front of the nearest n colonnades and the haze's
   *  step beyond (a lit hall: its ramp one step down), so a hall composed for the flood line
   *  (ART_BIBLE 5; R15) is a dark arcade on a dark floor at low water and not a field of far
   *  haze. Under the line nothing changes: the floor between far piers is water (ref-2), the
   *  step number stays the open hall's. 0 or absent: no floor (round 2's picture). */
  floor: number;
  /** Round 2 polish (F1, R15 "the far colonnade read as light between them"): `end=arcade` on a
   *  colonnade. The last step of `steps` is not one more row of piers but the cistern's end wall:
   *  a wall pierced by round arches on the colonnade's own pitch, their crowns END_CROWN px under
   *  the lintel, standing on its floor line (ref2_cistern.py FAR: 0.62 and 0.38 colonnades, then
   *  the arched end wall at 0.23). At flood it is one band down with the tank's own band in its
   *  arches, which is ref-2's row of lit round heads under the line; in air it is a dark arcade. */
  endArcade?: boolean;
  /** `foot=<row>` was given: under water the far piers stand open at the foot (ART_BIBLE 6
   *  "Layers"; ref2_cistern.py colonnade()), so a floor line is an air-only pixel. Without it a
   *  colonnade keeps round 2's floor line through the water, which is what grounds piers whose
   *  feet fall inside a band. */
  openFeet?: boolean;
  crust: number | null;                   // the high-water row, room px
}

/** The far arcade's wall mask at far coordinates (u, v): 0 open, 1 wall (pier, lintel, spandrel),
 *  2 the floor line alone, between the piers' feet. */
function wallAt(s: FarSpec, u: number, v: number): 0 | 1 | 2 {
  const k = Math.round((u - s.cx) / s.pitch);
  const cx = s.cx + s.pitch * k;
  // piers under a flat lintel, standing on the hall's floor (R12: to the floor in air, and seen
  // through every water band)
  if (s.colonnade) return (Math.abs(u - cx) > s.half && v < s.base + 4) || v < s.lintel ? 1 : v >= s.base && v < s.base + 4 ? 2 : 0;
  // round heads under the lintel row, open under the floor line as the colonnade is (ref-6)
  if (s.arcade) return v >= s.base + 4 ? 0 : v >= s.base ? (Math.abs(u - cx) > s.half ? 1 : 2) : inArch(u, v, cx, s.half, s.lintel + s.half, s.base) ? 0 : 1;
  return inHead(u, v, cx, s.half, s.spring, s.base, s.rise) ? 0 : 1;
}

/** The end wall's mask at far coordinates (u, v), `scale` its step's scale: a wall from the lintel
 *  to its floor line (2 screen px, as ref-2's, and kept under water: it is the wall's own foot),
 *  pierced by round arches; open under the floor. */
const END_CROWN = 10;                     // far px from the lintel's soffit to an arch's crown (ref-2: 10.5)
function endWallAt(s: FarSpec, u: number, v: number, scale: number): 0 | 1 {
  const foot = s.base + 4;
  if (v >= foot) return 0;
  if (v >= foot - 2 / scale || v < s.lintel) return 1;
  const cx = s.cx + s.pitch * Math.round((u - s.cx) / s.pitch);
  return inArch(u, v, cx, s.half, s.lintel + END_CROWN + s.half, foot) ? 0 : 1;
}

/** Build the far spec of a `farhall` prop (or of an opening that has none) from its arguments
 *  and the opening it looks through. */
export function farSpec(ctx: TerrainCtx, op: Opening, prop: PropDef | null, lit: boolean, ash: boolean): FarSpec {
  const tr = tideRows(ctx.room);
  let vx = op.cx, vy = tr ? tr.low : op.base - 1;
  const vp = prop?.args.vp;
  if (vp) {
    const [a, b] = vp.split(',').map(Number);
    if (Number.isFinite(a) && Number.isFinite(b)) { vx = a * 5; vy = b * 5; }
  }
  const colonnade = (prop?.args.kind ?? '') === 'colonnade';
  const arcade = (prop?.args.kind ?? '') === 'arcade';
  // The hall behind is wider than our opening (ref-1: our half 31, the long hall's 40, 124 apart).
  const gap = Number(prop?.args.gap);
  const half = colonnade || arcade ? (gap > 0 ? gap * 2.5 : Math.max(20, op.half * 1.6)) : op.half * 1.3;
  const lintelArg = Number(prop?.args.lintel);
  const pitch = Number(prop?.args.pitch) > 0 ? Number(prop!.args.pitch) * 5 : colonnade || arcade ? half * 2 + 25 : op.half * 4;
  const litArg = prop?.args.lit;
  // `foot=<row>`: the row the far piers' feet stand on, where the hall behind is deeper (or
  // shallower) than the box it is seen through. Default: the box's foot. A hall given its foot
  // is composed for the flood as ref-2 is (the feet of the 0.62 and 0.38 colonnades on the tank's
  // band edges, 77 and 48 px under its origin, when the vanishing point is on that origin and the
  // foot 127 px under it), so its floor lines are drawn in air only (`openFeet`).
  const footArg = Number(prop?.args.foot);
  const openFeet = (colonnade || arcade) && prop?.args.foot !== undefined && Number.isFinite(footArg);
  const base = openFeet ? footArg * 5 - 4 : op.base;
  return {
    vx, vy,
    scales: parseList(prop?.args.steps, FAR_SCALES),
    lit: litArg === undefined ? lit : litArg === '1' || litArg === 'true',
    haze: prop?.args.haze === '1' || prop?.args.haze === 'true',
    dim: prop?.args.haze === 'dim' || prop?.args.haze === 'lit',
    farLit: prop?.args.haze === 'lit',
    ash, colonnade, arcade,
    floor: (colonnade || arcade) && Number(prop?.args.floor) > 0 ? Math.floor(Number(prop!.args.floor)) : 0,
    endArcade: colonnade && prop?.args.end === 'arcade',
    openFeet,
    cx: op.cx, half, spring: op.spring, base, pitch,
    rise: op.rise !== undefined && !colonnade ? op.rise * (half / Math.max(1, op.half)) : undefined,
    lintel: prop?.args.lintel !== undefined && Number.isFinite(lintelArg) ? lintelArg * 5 : op.y0,
    crust: tr && tr.crust !== null ? tr.crust : null,
  };
}

/** Paint far halls into the opening pixels of `mask` (room px, 1 = paint here). Pixels already
 *  claimed by a nearer layer are not touched: call before the machine. Returns pixels written. */
export function paintFarHalls(ctxIn: TerrainCtx, s: FarSpec, inBox: (x: number, y: number) => boolean): number {
  const ctx = asTerrain(ctxIn)!;
  const ramp = s.lit ? (s.ash ? LIT_ASH : LIT_STONE) : DARK;
  const dimEnd: Pal = s.ash ? P.A1 : P.S1;
  // `haze=lit` (round 3, WD7 "a lit far end"): one step up the lit ramp from the dim floor, so the
  // end wall's arches read as light beyond, not as more floor
  const beyond: Pal = s.lit || s.haze ? (s.ash ? P.A5 : P.S5) : s.dim ? (s.farLit ? brighter(dimEnd) : dimEnd) : P.K3;
  const n = s.scales.length;
  // the step of open water behind every far wall: the composite steps a far pixel down by its
  // step number (0: two bands, 1-2: one, 3 and over: none, the tank itself), so with fewer than
  // three steps "beyond the last" must still be 3
  const open = Math.max(n, 3);
  // `haze=dim`: the floor strip in front of the last step; `haze=lit` (round 3) takes the dim
  // light down its floor from the second step on, so its middle piers stand dark on a lit floor,
  // and its nearest strip is K3, not K2: the floor brightens from the front to the lit far end
  const dimFrom = s.farLit && n > 2 ? 1 : Math.max(1, n - 1);
  const alb = ctx.bake.albedo, geom = ctx.bake.geom, mark = ctx.bake.mark, light = ctx.bake.light;
  let count = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (!ctx.opening[i] || ctx.solid[i] || !inBox(x, y)) continue;
    let step = open, col: Pal = beyond;
    for (let k = 0; k < n; k++) {                    // nearer walls cover farther ones
      const u = s.vx + (x - s.vx) / s.scales[k], v = s.vy + (y - s.vy) / s.scales[k];
      const hit = s.endArcade && k === n - 1 ? endWallAt(s, u, v, s.scales[k]) : wallAt(s, u, v);
      if (hit) {
        step = k;
        col = ramp[Math.min(k, ramp.length - 1)];
        // `haze=lit`: the arcaded end wall itself stands in the shaft's dim light (S1), its arches
        // one step brighter, so the hall's piers are dark against a lit far end
        if (s.farLit && s.endArcade && k === n - 1 && n > 2) col = dimEnd;
        if (s.crust !== null && crustAt(u, v, s.crust)) col = brighter(col);
        // A hall composed by its foot (`openFeet`) draws its floor lines in air only. Under
        // water its far piers stand open at the foot, the floor between them is water: the
        // pixel takes the step of whatever wall stands behind the line, or the open tank's.
        if (hit === 2 && s.openFeet) {
          step = open;
          for (let j = k + 1; j < n; j++) {
            const uj = s.vx + (x - s.vx) / s.scales[j], vj = s.vy + (y - s.vy) / s.scales[j];
            if ((s.endArcade && j === n - 1 ? endWallAt(s, uj, vj, s.scales[j]) : wallAt(s, uj, vj)) === 1) { step = j; break; }
          }
        }
        break;
      }
      // under this step's floor line and in front of it: the hall's floor (in air), open water
      // at flood (step n, as before: nothing farther stands there)
      if (s.floor > 0 && v >= s.base + 4 && s.vy < s.base) {
        col = s.lit ? darker(ramp[Math.min(k, ramp.length - 1)])
          : s.dim && k >= dimFrom ? dimEnd : k < s.floor && !s.farLit ? DARK_FLOOR : DARK_FLOOR_FAR;
        break;
      }
    }
    const o = i * 4, c = PAL[col];
    alb[o] = c >> 16; alb[o + 1] = (c >> 8) & 255; alb[o + 2] = c & 255; alb[o + 3] = 0;
    geom[o + 3] = (geom[o + 3] & 0xc0) | LAYER.FAR | GEOM.FLAT;
    mark[o] = col + 1; mark[o + 1] = step; mark[o + 2] = 0; mark[o + 3] = MARK.FAR_STEP;
    light[o + 2] = 0; light[o + 3] = 0;
    ctx.substrate[i] = 0;
    count++;
  }
  return count;
}
