// Creature kit: the sim body (ENGINE.md 2.2; techniques.md 2.1 and 2.2).
// Owner: creature kit (assignment 8). Node-safe, erasable syntax, no allocation per tick.
//
// A sim body is 1 to 4 chunks (circles with a radius and a mass) joined by bonds. It is all the
// AI, combat and saving ever see; the cosmetic rig is derived from it and never writes back.
// Per tick, in this order: stepChunk on every chunk (position verlet), bond 3 or 4 times, buoy,
// collide.
//
//   stepChunk(c, ax, ay, drag)    x' = x + (x - px) * (1 - drag) + a * DT^2; a in px/s^2, drag the
//                                 share of the velocity lost this tick (0..1).
//   bond(a, b, rest, stiff, mode) distance bond; the mass ratio decides who drags whom
//                                 (a moves by mb / (ma + mb) of the correction). A chunk with
//                                 m = Infinity (or m <= 0) is immovable: a pin. Modes: 0 exact,
//                                 1 not closer than rest (two animals touching), 2 not farther
//                                 than rest (a bite, a tether).
//   bendLimit(a, b, c, len, maxBend)  for two links of length len, keeps the bend at b under
//                                 maxBend radians (a mode-1 bond from a to c).
//   collide(c, world, who, friction)  tiles through the baked signed distance (one lookup when
//                                 clear), the one-way top of gratings, and solid movers (pushed
//                                 out and carried). Removes the velocity into the surface and
//                                 scales the tangential part by 1 - friction. True if it touched.
//   buoy(c, water, buoyancy, drag)    the submerged share s of the chunk (0..1, from the depth of
//                                 its centre against its radius): lifts it by buoyancy * s px/s^2
//                                 and drags its velocity toward the water's current by drag * s.
import { DT, TILE, TILE_ID, type Water, type Who, type WorldGrid } from '../contracts';
import { nearSolid } from './chain';

export interface Chunk { x: number; y: number; px: number; py: number; r: number; m: number }

export function stepChunk(c: Chunk, ax: number, ay: number, drag: number): void {
  const k = 1 - drag;
  const vx = (c.x - c.px) * k, vy = (c.y - c.py) * k;
  c.px = c.x; c.py = c.y;
  c.x += vx + ax * DT * DT; c.y += vy + ay * DT * DT;
}

/** Velocity of a chunk in px/s. */
export function speedOf(c: Chunk): number {
  const vx = c.x - c.px, vy = c.y - c.py;
  return Math.sqrt(vx * vx + vy * vy) / DT;
}

/** Move a chunk to a point with no velocity (placement, a cut). */
export function placeChunk(c: Chunk, x: number, y: number): void {
  c.x = x; c.y = y; c.px = x; c.py = y;
}

const fixedMass = (m: number): boolean => !(m > 0) || m === Infinity;

export function bond(a: Chunk, b: Chunk, rest: number, stiff: number, mode: 0 | 1 | 2 = 0): void {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d < 1e-6) return;
  if (mode === 1 && d >= rest) return;
  if (mode === 2 && d <= rest) return;
  const fa = fixedMass(a.m), fb = fixedMass(b.m);
  if (fa && fb) return;
  const wa = fa ? 0 : fb ? 1 : b.m / (a.m + b.m);
  const wb = fb ? 0 : fa ? 1 : a.m / (a.m + b.m);
  const c = ((d - rest) / d) * stiff;
  a.x += dx * c * wa; a.y += dy * c * wa;
  b.x -= dx * c * wb; b.y -= dy * c * wb;
}

export function bendLimit(a: Chunk, b: Chunk, c: Chunk, len: number, maxBend: number): void {
  void b;
  bond(a, c, 2 * len * Math.cos(maxBend / 2), 1, 1);
}

const sdOut = new Float64Array(3);

export function collide(c: Chunk, world: WorldGrid, who: Who, friction: number): boolean {
  let hit = false;
  // 1. tiles, through the signed distance
  // round 3 (PF4): the distance and its gradient from one read of the tiles (world.sdGrad: the same
  // numbers as five sd() calls)
  const near = nearSolid(world, c.x, c.y, c.r, who);
  if (near) world.sdGrad(c.x, c.y, who, sdOut);
  const d = near ? sdOut[0] : Infinity;
  if (d < c.r) {
    let gx = sdOut[1];
    let gy = sdOut[2];
    const gl = Math.sqrt(gx * gx + gy * gy);
    if (gl < 1e-6) { gx = 0; gy = -1; } else { gx /= gl; gy /= gl; }
    resolve(c, gx, gy, c.r - d, friction);
    hit = true;
  }
  // 2. gratings: one-way platforms, solid only to a chunk coming down onto their top
  const tx = Math.floor(c.x / TILE);
  const bottom = c.y + c.r, prevBottom = c.py + c.r;
  const ty = Math.floor(bottom / TILE);
  if (bottom > prevBottom && world.tile(tx, ty) === TILE_ID.GRATE) {
    const top = ty * TILE;
    if (prevBottom <= top + 0.01 && bottom > top) { resolve(c, 0, -1, bottom - top, friction); hit = true; }
  }
  // 3. solid movers: push out along the shallowest axis; a chunk on top is carried
  const ms = world.movers;
  for (let i = 0; i < ms.length; i++) {
    const m = ms[i];
    if (!m.solid) continue;
    const x0 = m.x - c.r, x1 = m.x + m.w + c.r, y0 = m.y - c.r, y1 = m.y + m.h + c.r;
    if (c.x <= x0 || c.x >= x1 || c.y <= y0 || c.y >= y1) continue;
    const l = c.x - x0, r = x1 - c.x, t = c.y - y0, b = y1 - c.y;
    const mn = Math.min(l, r, t, b);
    if (mn === t) {
      resolve(c, 0, -1, t, friction);
      const cx = m.vx * DT, cy = m.vy * DT;            // ride the mover
      c.x += cx; c.y += cy; c.px += cx; c.py += cy;
    } else if (mn === b) resolve(c, 0, 1, b, friction);
    else if (mn === l) resolve(c, -1, 0, l, friction);
    else resolve(c, 1, 0, r, friction);
    hit = true;
  }
  return hit;
}

/** Move a chunk out along the unit normal (nx, ny) by pen px; remove the velocity into the
 *  surface, scale the tangential velocity by 1 - friction. */
function resolve(c: Chunk, nx: number, ny: number, pen: number, friction: number): void {
  const vx = c.x - c.px, vy = c.y - c.py;
  c.x += nx * pen; c.y += ny * pen;
  const vn = vx * nx + vy * ny;
  let tx = vx, ty = vy;
  if (vn < 0) { tx -= nx * vn; ty -= ny * vn; }
  tx *= 1 - friction; ty *= 1 - friction;
  c.px = c.x - tx; c.py = c.y - ty;
}

const flowScratch = new Float32Array(2);

export function buoy(c: Chunk, water: Water, buoyancy: number, drag: number): number {
  const depth = water.depth(c.x, c.y);
  if (!(depth > -c.r)) return 0;                      // dry, or no water here (-Infinity)
  const r2 = c.r > 0 ? 2 * c.r : 1;
  const s = Math.min(1, (depth + c.r) / r2);
  water.flow(c.x, c.y, flowScratch);
  // velocity relative to the current, dragged toward it
  const vx = c.x - c.px, vy = c.y - c.py;
  const fx = flowScratch[0] * DT, fy = flowScratch[1] * DT;
  const k = Math.min(1, drag * s);
  const nvx = vx + (fx - vx) * k;
  const nvy = vy + (fy - vy) * k - buoyancy * s * DT * DT;
  c.px = c.x - nvx; c.py = c.y - nvy;
  return s;
}
