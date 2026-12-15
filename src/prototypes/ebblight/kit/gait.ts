// Creature kit: gait (ENGINE.md 2.2; techniques.md 2.6). Feet plant, the body follows.
// Owner: creature kit (assignment 8). Node-safe, erasable syntax, no allocation per tick.
//
// Each foot has a planted world position (x, y) and a home the species sets every tick (hip
// plus a stride offset in the travel direction). stepFeet() then, for every foot:
//   - snaps its home to the surface: `snap` 0 moves it along the signed-distance gradient onto
//     the nearest tile face (floors, walls and ceilings alike: climbers need no special case);
//     `snap` 1 drops it onto the floor below, gratings included, stepping up at most 3 tiles
//     (walkers and waders: the Lintel's feet plant on the spillway stair's gratings, R5c);
//   - starts a step when |planted - home| > 0.6 * reach and no other foot of its group is in the
//     air, and the group's last landing is at least `holdTicks` old. Of several candidates in a
//     group the longest-held foot goes first (RW 8.2 item 7). The target is home + body velocity
//     x step time (it lands ahead, not behind), snapped the same way;
//   - in the air, moves from (fromX, fromY) to (toX, toY) over stepTicks ticks along a straight
//     line plus a lift of `lift` px at the middle, away from the surface it lands on (`snap` 0);
//   - `snap` 1 (walkers and waders, round 2, CM7 and R14.6/R14.7): the foot is a pad `pad` px
//     either side of its x and 2 px tall (its rows y - 1 and y), and it never enters a solid tile
//     or grating on the way. It eases out of its plant and into the next (x on a smoothstep), lifts
//     on the same sine arc (`lift` plus half the step's height, peak mid-swing), and on a step up it
//     rises before it travels (on a step down it travels before it sinks), so it is clear of the
//     riser before it passes it. Two guards keep that true on any ground: the pad never sinks
//     below the floor under it, and it does not move on while the ground ahead is higher than it
//     (it catches up at 2.5x the mean speed once clear). The landing x moves up to `pad` px away
//     from a riser so the planted pad is not inside it (the floor under its middle unchanged);
//   - lands: planted again, t = 0 on the landing tick (the species dips the body 1 px then).
// `t` is a tick count in the foot's present state: ticks into the step while in the air, ticks
// since it landed while planted. `groups[i]` is foot i's group: two legs that alternate share a
// group (one stilt at a time); four legs go as diagonal pairs, six as two tripods.
// Returns the footing, planted feet over all feet (techniques.md 2.6 item 27): below the
// species' threshold the animal stops being driven and falls as a rag doll.
//
// The two-stilt walk of the Lintel (CREATURES.md 2.4: one stilt at a time, lift 3 px, a 22 px
// swing over 0.45 s, then a half-second hold) is stepFeet(feet, [0, 0], reach, vx, 0, world,
// who, 27, 30, 3, 1) with each foot's home under its own hip; holdBack() is the "a planted foot
// would exceed its reach, so the body is held back this tick" rule that gives it weight.
import { DT, TILE, TILE_ID, type Who, type WorldGrid } from '../contracts';

export interface Foot {
  x: number; y: number; homeX: number; homeY: number; fromX: number; fromY: number; toX: number; toY: number; t: number; planted: boolean;
  /** snap 1 only (kit-internal): progress of x along the swing, 0..1, and the row the ground
   *  search starts from (above every height the pad takes on this swing). */
  p: number; sy: number;
  /** snap 1 only (kit-internal): a sideways offset, px, the pad takes while it rises so that it
   *  passes the end of a flight above it rather than through it (0 for most steps). */
  o: number;
}

const SD_NEAR = 14.5;           // the grid's sd is exact within 15 px
const STEP_UP = 3 * TILE;       // a walker steps up or down at most 3 tiles
const snapOut = new Float32Array(2);
/** Half the width of a walker's pad, px: the Lintel's 7 x 2 pad (species/lintel.ts draws x - 3..x + 3). */
export const PAD = 3;

/** A foot planted at (x, y) with no step in progress. */
export function makeFoot(x: number, y: number): Foot {
  return { x, y, homeX: x, homeY: y, fromX: x, fromY: y, toX: x, toY: y, t: 0, planted: true, p: 0, sy: y, o: 0 };
}

/** Snap a point onto the nearest tile face (along the sd gradient). False when no face is
 *  within reach of the signed distance. Writes out[0], out[1]. */
const sdOut = new Float64Array(3);

export function snapToSurface(world: WorldGrid, x: number, y: number, who: Who, out: Float32Array): boolean {
  for (let it = 0; it < 3; it++) {
    const d = world.sd(x, y, who);
    if (d >= SD_NEAR) { out[0] = x; out[1] = y; return false; }
    if (Math.abs(d) < 0.05) break;
    world.sdGrad(x, y, who, sdOut);              // round 3 (PF4): the five sd() reads in one
    let gx = sdOut[1];
    let gy = sdOut[2];
    const gl = Math.sqrt(gx * gx + gy * gy);
    if (gl < 1e-6) break;
    gx /= gl; gy /= gl;
    x -= gx * d; y -= gy * d;
  }
  out[0] = x; out[1] = y;
  return true;
}

/** The floor under (x, y): the top of the first solid tile or grating below, searching from
 *  STEP_UP above the point down to maxDrop below it. NaN if none. */
export function ground(world: WorldGrid, x: number, y: number, maxDrop: number, who: Who): number {
  const tx = Math.floor(x / TILE);
  let ty = Math.floor((y - STEP_UP) / TILE);
  const last = Math.floor((y + maxDrop) / TILE);
  // start in air: if the search starts inside a solid, rise out of it no more than STEP_UP
  while (ty < last && isFloor(world, tx, ty, who)) ty++;
  for (; ty <= last; ty++) if (isFloor(world, tx, ty, who) && !isFloor(world, tx, ty - 1, who)) return ty * TILE;
  return NaN;
}

function isFloor(world: WorldGrid, tx: number, ty: number, who: Who): boolean {
  return world.solid(tx, ty, who) || world.tile(tx, ty) === TILE_ID.GRATE;
}

function snapPoint(world: WorldGrid, x: number, y: number, who: Who, snap: number, reach: number, out: Float32Array): void {
  if (snap === 1) {
    const g = ground(world, x, y, reach * 2 + STEP_UP, who);
    out[0] = x; out[1] = g === g ? g : y;
    return;
  }
  snapToSurface(world, x, y, who, out);
}

export function stepFeet(feet: Foot[], groups: Uint8Array, reach: number, vx: number, vy: number, world: WorldGrid, who: Who, stepTicks: number,
  holdTicks = 0, lift = 2, snap: 0 | 1 = 0, pad = PAD): number {
  const n = feet.length;
  const ticks = Math.max(1, Math.round(stepTicks));
  // 1. homes onto the surface
  for (let i = 0; i < n; i++) {
    const f = feet[i];
    snapPoint(world, f.homeX, f.homeY, who, snap, reach, snapOut);
    f.homeX = snapOut[0]; f.homeY = snapOut[1];
  }
  // 2. feet in the air move; landings
  for (let i = 0; i < n; i++) {
    const f = feet[i];
    if (f.planted) { f.t++; continue; }
    f.t++;
    const s = Math.min(1, f.t / ticks);
    if (snap === 1) { swingPad(f, s, ticks, lift, pad, world, who); continue; }
    const bx = f.fromX + (f.toX - f.fromX) * s, by = f.fromY + (f.toY - f.fromY) * s;
    // lift away from the surface at the target: up for a floor, out for a wall
    let nx = 0, ny = -1;
    world.sdGrad(f.toX, f.toY, who, sdOut);      // round 3 (PF4): the four sd() reads in one
    const gx = sdOut[1];
    const gy = sdOut[2];
    const gl = Math.sqrt(gx * gx + gy * gy);
    if (gl > 1e-6) { nx = gx / gl; ny = gy / gl; }
    const arc = Math.sin(Math.PI * s) * lift;
    f.x = bx + nx * arc; f.y = by + ny * arc;
    if (s >= 1) { f.x = f.toX; f.y = f.toY; f.planted = true; f.t = 0; }
  }
  // 3. start steps, one group at a time
  const gMax = maxGroup(groups, n);
  for (let g = 0; g <= gMax; g++) {
    let any = false, busy = false, youngest = Infinity, pickI = -1, pickT = -1;
    for (let i = 0; i < n; i++) {
      if (groups[i] !== g) continue;
      any = true;
      const f = feet[i];
      if (!f.planted) { busy = true; break; }
      if (f.t < youngest) youngest = f.t;
    }
    if (!any || busy || youngest < holdTicks) continue;
    for (let i = 0; i < n; i++) {
      if (groups[i] !== g) continue;
      const f = feet[i];
      const dx = f.x - f.homeX, dy = f.y - f.homeY;
      if (dx * dx + dy * dy <= 0.36 * reach * reach) continue;
      if (f.t > pickT) { pickT = f.t; pickI = i; }
    }
    if (pickI < 0) continue;
    const f = feet[pickI];
    const lead = ticks * DT;
    snapPoint(world, f.homeX + vx * lead, f.homeY + vy * lead, who, snap, reach, snapOut);
    f.fromX = f.x; f.fromY = f.y;
    f.toX = snapOut[0]; f.toY = snapOut[1];
    f.planted = false; f.t = 0;
  }
  let planted = 0;
  for (let i = 0; i < n; i++) if (feet[i].planted) planted++;
  return n > 0 ? planted / n : 0;
}

/* ---------- snap 1: a pad that never passes through a riser (CM7) ---------- */

const smoothU = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

/** The top px row of the first floor tile (solid or grating) in tile column tx at or below px row
 *  sy; a column whose row sy is already inside a floor is read from under it (that tile is a
 *  ceiling over the pad's way). Infinity when none within 8 tiles. */
function floorTop(world: WorldGrid, tx: number, sy: number, who: Who): number {
  let ty = Math.floor(sy / TILE);
  const last = ty + 8;
  while (ty < last && isFloor(world, tx, ty, who)) ty++;
  for (; ty <= last; ty++) if (isFloor(world, tx, ty, who)) return ty * TILE;
  return Infinity;
}

/** The lowest y a pad centred on x may take without a pixel in a floor tile: the floors under its
 *  2 * pad + 1 columns, less 1 (the pad's bottom row stands on the floor's top). */
function padCeil(world: WorldGrid, x: number, sy: number, pad: number, who: Who): number {
  const px = Math.floor(x);
  const t0 = Math.floor((px - pad) / TILE), t1 = Math.floor((px + pad) / TILE);
  let m = Infinity;
  for (let tx = t0; tx <= t1; tx++) { const f = floorTop(world, tx, sy, who); if (f < m) m = f; }
  return m - 1;
}

/** The highest y a pad centred on x may take at about height y without its top row (y - 1) in a
 *  solid tile above it: the bottom of the lowest solid tile over its columns within 2 tiles of y,
 *  plus 1. -Infinity when there is none. Gratings do not count (one-way from below). */
function padRoof(world: WorldGrid, x: number, y: number, pad: number, who: Who): number {
  const px = Math.floor(x), ty0 = Math.floor((y - 1) / TILE);
  const t0 = Math.floor((px - pad) / TILE), t1 = Math.floor((px + pad) / TILE);
  let m = -Infinity;
  for (let tx = t0; tx <= t1; tx++) {
    for (let ty = ty0 + 1; ty >= ty0 - 2; ty--) {
      if (!world.solid(tx, ty, who)) continue;
      // a solid the pad stands in at its bottom row is a floor, not a roof
      if ((ty + 1) * TILE > y) continue;
      const b = (ty + 1) * TILE + 1;
      if (b > m) m = b;
      break;
    }
  }
  return m;
}

/** True when the 2 x (2 pad + 1) pad at (x, y) has no pixel in a floor tile. */
function padFree(world: WorldGrid, x: number, y: number, pad: number, who: Who): boolean {
  const px = Math.floor(x), py = Math.floor(y);
  const t0 = Math.floor((px - pad) / TILE), t1 = Math.floor((px + pad) / TILE);
  const r0 = Math.floor((py - 1) / TILE), r1 = Math.floor(py / TILE);
  for (let tx = t0; tx <= t1; tx++) for (let ty = r0; ty <= r1; ty++) if (isFloor(world, tx, ty, who)) return false;
  return true;
}

/** Where a pad `pad` px either side of x lands on the floor whose top is y + 1: x itself when
 *  the pad is clear of every solid tile and grating there, else the nearest x within 2 * pad px
 *  that is, on the same floor (the floor under its middle unchanged); x when there is none.
 *  Species may use it when they plan a step (stepFeet applies it to every snap-1 landing). */
export function padLanding(world: WorldGrid, x: number, y: number, who: Who, pad = PAD): number {
  if (padFree(world, x, y, pad, who)) return x;
  const ft = Math.floor(y) + 1;                    // the floor's top under the pad
  const tc = Math.floor(x / TILE);
  for (let k = 1; k <= 4 * pad; k++) {
    const dx = (k & 1 ? 1 : -1) * ((k + 1) >> 1);
    const nx = x + dx;
    if (Math.floor(nx / TILE) !== tc && floorTop(world, Math.floor(nx / TILE), ft - 1, who) !== ft) continue;
    if (padFree(world, nx, y, pad, who)) return nx;
  }
  return x;
}

/** One tick of a snap-1 swing at s = t / ticks (see the header). */
function swingPad(f: Foot, s: number, ticks: number, lift: number, pad: number, world: WorldGrid, who: Who): void {
  if (f.t === 1) {
    // a new swing: the landing x clear of a riser, the search row, progress 0
    f.p = 0;
    f.toX = padLanding(world, f.toX, f.toY, who, pad);
    f.sy = Math.min(f.fromY, f.toY) - lift - 2;
    // a step that the landing rule has turned into no step at all (a square-up toward a riser
    // the pad cannot stand against) stays planted: no lift, no swing in place
    if (Math.abs(f.toX - f.fromX) < 1 && Math.abs(f.toY - f.fromY) < 1) {
      f.x = f.fromX; f.y = f.fromY; f.p = 1; f.planted = true; f.t = 0; return;
    }
    f.o = f.toY < f.fromY - 0.5 ? riseOffset(world, f.fromX, f.fromY, f.toX, f.toY, lift, pad, who) : 0;
  }
  if (s >= 1) { f.x = f.toX; f.y = f.toY; f.p = 1; f.planted = true; f.t = 0; return; }
  const dx = f.toX - f.fromX, dy = f.toY - f.fromY, D = Math.abs(dx);
  // height: up steps rise in the first 60 % of the swing, down steps sink in the last 60 %; the
  // sine lift of `lift` px peaks mid-swing over that (R14.7: a foot travels on an arc). The rise
  // itself takes the pad over the riser, so the arc adds no more than `lift`: a pad never climbs
  // above the landing it is going to by more than that (round 1 added half the height again,
  // which lifted it into the flight above on r31's stair).
  const v = dy < -0.5 ? smoothU(s / 0.6) : dy > 0.5 ? smoothU((s - 0.4) / 0.6) : s;
  let y = f.fromY + dy * v - Math.sin(Math.PI * s) * lift;
  // guard 1: never below the floor under the pad where it is now, searched from the pad's own
  // height on the last tick (a grating the pad is still under, or passing up through, is not under it)
  const here = f.x;
  const c0 = padCeil(world, here, f.y, pad, who);
  if (y > c0) y = c0;
  // guard 3: never up into a solid tile over the pad (a grating is one-way: a pad may rise
  // through one from below, as every body does)
  const r0 = padRoof(world, here, y, pad, who);
  if (y < r0) y = r0 < c0 ? r0 : c0;
  // guard 2: x eases toward its mark, 1 px at a time while the ground ahead is clear of the pad,
  // and at most 2.5x the mean speed (so a held pad catches up smoothly)
  let p = f.p;
  if (D > 1e-6) {
    const want = smoothU(s), maxP = p + 2.5 / ticks, inc = 1 / D;
    const goal = want < maxP ? want : maxP;
    while (p < goal) {
      const np = p + inc < goal ? p + inc : goal;
      if (padCeil(world, f.fromX + dx * np, f.sy, pad, who) < y) break;
      p = np;
    }
  } else p = smoothU(s);
  f.p = p;
  // the sideways offset of a rise: in over the first 12 % of the swing, held while it rises, out
  // over the travel at the top
  const wo = f.o === 0 ? 0 : s <= 0.6 ? smoothU(s / 0.12) : 1 - smoothU((s - 0.6) / 0.3);
  f.x = f.fromX + dx * p + f.o * wo; f.y = y;
}

/** True when a pad at x is clear of every solid tile and grating at every height from y0 up to y1. */
function sweepFree(world: WorldGrid, x: number, y0: number, y1: number, pad: number, who: Who): boolean {
  for (let y = Math.floor(y0); y >= Math.floor(y1); y--) if (!padFree(world, x, y, pad, who)) return false;
  return true;
}

/** The smallest sideways offset (0, then 1 to 2 * pad px either way) that lets a pad planted at
 *  (x0, y0) rise to the landing at height y1 (and `lift` over it) and travel at that height to x1
 *  without touching a solid tile or a grating, other than the grating it lands on, which a pad
 *  rising from below must pass (a grating is one-way). 0 when the straight rise is already clear
 *  or no offset is. */
function riseOffset(world: WorldGrid, x0: number, y0: number, x1: number, y1: number, lift: number, pad: number, who: Who): number {
  const under = y1 + TILE + 2, yt = y1 - lift;          // the pad wholly under the landing's tile; the top of the arc
  const clear = (x: number) => sweepFree(world, x, y0, under, pad, who) && sweepFree(world, x, y1, yt, pad, who);
  if (clear(x0)) return 0;
  for (let k = 1; k <= 4 * pad; k++) {
    const o = (k & 1 ? 1 : -1) * ((k + 1) >> 1);
    if (!clear(x0 + o)) continue;
    // the way out to the offset, low down, and the way back along the top
    let ok = true;
    for (let j = 1; ok && j < Math.abs(o); j++) ok = sweepFree(world, x0 + Math.sign(o) * j, y0, y0 - 4, pad, who);
    const a = Math.min(x0 + o, x1), b = Math.max(x0 + o, x1);
    for (let x = a; ok && x <= b; x++) ok = padFree(world, x, yt, pad, who);
    if (ok) return o;
  }
  return 0;
}

function maxGroup(groups: Uint8Array, n: number): number {
  let m = 0;
  for (let i = 0; i < n; i++) if (groups[i] > m) m = groups[i];
  return m;
}

/** The weight rule (techniques.md 2.6 item 26): pull a wanted hip position (x, y) back so that a
 *  planted foot (fx, fy) stays within `reach` horizontally and `len` in all. Writes out[0..1];
 *  returns true if the hip was held back. */
export function holdBack(x: number, y: number, fx: number, fy: number, reach: number, len: number, out: Float32Array): boolean {
  let hx = x, hy = y, held = false;
  if (hx - fx > reach) { hx = fx + reach; held = true; }
  else if (fx - hx > reach) { hx = fx - reach; held = true; }
  const dx = hx - fx, dy = hy - fy, d = Math.sqrt(dx * dx + dy * dy);
  if (d > len && d > 1e-6) { hx = fx + (dx / d) * len; hy = fy + (dy / d) * len; held = true; }
  out[0] = hx; out[1] = hy;
  return held;
}
