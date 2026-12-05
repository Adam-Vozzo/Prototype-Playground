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
//     line plus a lift of `lift` px at the middle, away from the surface it lands on;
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

export interface Foot { x: number; y: number; homeX: number; homeY: number; fromX: number; fromY: number; toX: number; toY: number; t: number; planted: boolean }

const SD_NEAR = 14.5;           // the grid's sd is exact within 15 px
const STEP_UP = 3 * TILE;       // a walker steps up or down at most 3 tiles
const snapOut = new Float32Array(2);

/** A foot planted at (x, y) with no step in progress. */
export function makeFoot(x: number, y: number): Foot {
  return { x, y, homeX: x, homeY: y, fromX: x, fromY: y, toX: x, toY: y, t: 0, planted: true };
}

/** Snap a point onto the nearest tile face (along the sd gradient). False when no face is
 *  within reach of the signed distance. Writes out[0], out[1]. */
export function snapToSurface(world: WorldGrid, x: number, y: number, who: Who, out: Float32Array): boolean {
  for (let it = 0; it < 3; it++) {
    const d = world.sd(x, y, who);
    if (d >= SD_NEAR) { out[0] = x; out[1] = y; return false; }
    if (Math.abs(d) < 0.05) break;
    let gx = world.sd(x + 0.5, y, who) - world.sd(x - 0.5, y, who);
    let gy = world.sd(x, y + 0.5, who) - world.sd(x, y - 0.5, who);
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
  holdTicks = 0, lift = 2, snap: 0 | 1 = 0): number {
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
    const bx = f.fromX + (f.toX - f.fromX) * s, by = f.fromY + (f.toY - f.fromY) * s;
    // lift away from the surface at the target: up for a floor, out for a wall
    let nx = 0, ny = -1;
    if (snap === 0) {
      const gx = world.sd(f.toX + 0.5, f.toY, who) - world.sd(f.toX - 0.5, f.toY, who);
      const gy = world.sd(f.toX, f.toY + 0.5, who) - world.sd(f.toX, f.toY - 0.5, who);
      const gl = Math.sqrt(gx * gx + gy * gy);
      if (gl > 1e-6) { nx = gx / gl; ny = gy / gl; }
    }
    // a step up or down lifts clear of the higher end
    const rise = snap === 1 ? Math.max(0, f.fromY - f.toY, f.toY - f.fromY) * 0.5 : 0;
    const arc = Math.sin(Math.PI * s) * (lift + rise);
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
