// Creature kit: chains (ENGINE.md 2.2; techniques.md 2.2 and 2.3).
// Owner: creature kit (assignment 8). Node-safe, erasable syntax, no allocation per tick.
//
// Two kinds:
//   rope(pts, n, seg, gx, gy, drag, iters)
//     A verlet rope for anything that hangs or trails: tails, feelers, barbels, bead-strings.
//     pts are packed x, y, px, py (4 floats a point), n points, `seg` px between neighbours.
//     Point 0 is pinned: the caller puts it on its chunk or anchor each tick and rope() never
//     moves it. Every other point integrates one tick (x' = x + (x - px) * (1 - drag) + g * DT^2,
//     gravity gx, gy in px/s^2, drag 0..1 of the velocity lost per tick), then `iters` passes
//     restore the segment lengths, root outward. Per-point forces (water, draught) are applied
//     before the call with `push()`, which writes them into the velocity, so they integrate once.
//     Keep ropes at 12 points or fewer (techniques.md 2.2 item 8).
//   follow(pts, n, seg, maxTurn)
//     A follow-the-leader chain for spines that swim or slither: pts are packed x, y, point 0 is
//     the head. No velocity: each point is pulled to `seg` px behind the one before it and the turn
//     between neighbouring segments is clamped to maxTurn radians. The body follows the head's
//     path joint by joint, so a chain of straight plates (the Shutter, R11) bends only at its
//     joints: draw one rigid slat per segment. `seg` may change from tick to tick (telescoping).
//
// ropeCollide() keeps rope points out of solid tiles through the world's signed distance.
import { DT, TILE, type Who, type WorldGrid } from '../contracts';

export function rope(pts: Float32Array, n: number, seg: number, gx: number, gy: number, drag: number, iters: number): void {
  const k = 1 - drag, ax = gx * DT * DT, ay = gy * DT * DT;
  for (let i = 1; i < n; i++) {
    const o = i * 4;
    const x = pts[o], y = pts[o + 1];
    const vx = (x - pts[o + 2]) * k, vy = (y - pts[o + 3]) * k;
    pts[o + 2] = x; pts[o + 3] = y;
    pts[o] = x + vx + ax; pts[o + 1] = y + vy + ay;
  }
  for (let it = 0; it < iters; it++) {
    // the root is pinned: segment 0's whole correction is point 1's
    if (n > 1) {
      const dx = pts[4] - pts[0], dy = pts[5] - pts[1];
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > 1e-6) { const c = (d - seg) / d; pts[4] -= dx * c; pts[5] -= dy * c; }
    }
    for (let b = 8, a = 4, end = n * 4; b < end; a = b, b += 4) {
      const dx = pts[b] - pts[a], dy = pts[b + 1] - pts[a + 1];
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 1e-6) continue;
      const c = ((d - seg) / d) * 0.5;
      const hx = dx * c, hy = dy * c;
      pts[a] += hx; pts[a + 1] += hy;
      pts[b] -= hx; pts[b + 1] -= hy;
    }
  }
}

/** Add an acceleration (px/s^2) and extra drag (0..1 a tick) to rope point i before rope(). */
export function push(pts: Float32Array, i: number, ax: number, ay: number, drag: number): void {
  const o = i * 4, k = 1 - drag;
  const vx = (pts[o] - pts[o + 2]) * k + ax * DT * DT;
  const vy = (pts[o + 1] - pts[o + 3]) * k + ay * DT * DT;
  pts[o + 2] = pts[o] - vx; pts[o + 3] = pts[o + 1] - vy;
}

/** Lay a rope out straight from point 0 along (dx, dy), at rest. */
export function layRope(pts: Float32Array, n: number, seg: number, dx: number, dy: number): void {
  const d = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / d, uy = dy / d;
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    pts[o] = pts[0] + ux * seg * i; pts[o + 1] = pts[1] + uy * seg * i;
    pts[o + 2] = pts[o]; pts[o + 3] = pts[o + 1];
  }
}

/** Keep rope points 1..n-1 at least r px out of solid tiles (one sd lookup a point, three more
 *  only for a point that touches). The velocity into the wall is removed and the tangential part
 *  scaled by 1 - friction. Returns how many points touched. */
const sdOut = new Float64Array(3);

export function ropeCollide(pts: Float32Array, n: number, world: WorldGrid, who: Who, r: number, friction: number): number {
  let touched = 0;
  for (let i = 1; i < n; i++) {
    const o = i * 4;
    const x = pts[o], y = pts[o + 1];
    if (!nearSolid(world, x, y, r, who)) continue;     // the common case: one or two tile reads
    // round 3 (PF4): the distance and its gradient from one read of the tiles (world.sdGrad: the
    // same numbers as five sd() calls)
    world.sdGrad(x, y, who, sdOut);
    const d = sdOut[0];
    if (d >= r) continue;
    let gx = sdOut[1];
    let gy = sdOut[2];
    const gl = Math.sqrt(gx * gx + gy * gy);
    if (gl < 1e-6) { gx = 0; gy = -1; } else { gx /= gl; gy /= gl; }
    const pen = r - d;
    pts[o] = x + gx * pen; pts[o + 1] = y + gy * pen;
    // velocity: drop the part into the wall, scale the rest
    const vx = pts[o] - pts[o + 2] - gx * pen, vy = pts[o + 1] - pts[o + 3] - gy * pen;
    const vn = vx * gx + vy * gy;
    let tx = vx, ty = vy;
    if (vn < 0) { tx -= gx * vn; ty -= gy * vn; }
    tx *= 1 - friction; ty *= 1 - friction;
    pts[o + 2] = pts[o] - tx; pts[o + 3] = pts[o + 1] - ty;
    touched++;
  }
  return touched;
}

/** True if any tile overlapping the box [x - r, x + r] x [y - r, y + r] is solid to `who`
 *  (at most 4 tile reads for r <= TILE / 2): the cheap test before a signed-distance lookup. */
export function nearSolid(world: WorldGrid, x: number, y: number, r: number, who: Who): boolean {
  const tx0 = Math.floor((x - r) / TILE), tx1 = Math.floor((x + r) / TILE);
  const ty0 = Math.floor((y - r) / TILE), ty1 = Math.floor((y + r) / TILE);
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) if (world.solid(tx, ty, who)) return true;
  return false;
}

export function follow(pts: Float32Array, n: number, seg: number, maxTurn: number): void {
  const cosT = Math.cos(maxTurn), sinT = Math.sin(maxTurn);
  // the head's own heading, from point 0 back to point 1, starts the clamp
  let px = 0, py = 0, havePrev = false;
  for (let i = 1; i < n; i++) {
    const ax = pts[(i - 1) * 2], ay = pts[(i - 1) * 2 + 1];
    let dx = ax - pts[i * 2], dy = ay - pts[i * 2 + 1];    // from this point toward the one ahead
    let d = Math.sqrt(dx * dx + dy * dy);
    if (d < 1e-6) { dx = havePrev ? px : 1; dy = havePrev ? py : 0; d = 1; }
    dx /= d; dy /= d;
    if (havePrev) {
      const dot = dx * px + dy * py;
      if (dot < cosT) {
        // rotate the previous heading by +-maxTurn toward this one
        const cross = px * dy - py * dx;
        const s = cross >= 0 ? sinT : -sinT;
        dx = px * cosT - py * s;
        dy = px * s + py * cosT;
      }
    }
    pts[i * 2] = ax - dx * seg;
    pts[i * 2 + 1] = ay - dy * seg;
    px = dx; py = dy; havePrev = true;
  }
}
