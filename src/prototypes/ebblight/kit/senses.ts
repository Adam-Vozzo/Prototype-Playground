// Creature kit: senses and memory (ENGINE.md 2.2; techniques.md 3.4 and 3.5; CREATURES.md 0.1).
// Owner: creature kit (assignment 8). Node-safe, erasable syntax, no allocation per tick.
//
//   los(world, a, b, who)    tile line of sight: an Amanatides-Woo DDA walk over the tiles the
//                            segment crosses, false at the first tile solid to `who`. The tiles
//                            the two ends sit in are not tested (an animal on a wall still sees).
//   sight(env, i, j, d0, coneCos, axisX, axisY)   what observer i sees of creature j, CREATURES.md
//                            0.1: (glow + light at j) * size * (0.4 + 0.6 * moving) * cone
//                            / (1 + (d / d0)^2); 0 when the tiles block it; x 0.5 across the water
//                            surface. The player's glow term is 0.1 + 0.9 * g. The cone is the
//                            axis (axisX, axisY) with a soft 0.15 edge below coneCos; a zero axis
//                            sees all round. `size` is the target's bounding radius / 6.
//   hear(env, i, range, out) the loudest sound event of this tick that reaches i: heard within
//                            loud * range px, x 0.5 through a wall, x 0.25 across the surface.
//                            Writes the heard position to out[0], out[1] with an error that grows
//                            with distance (drawn from i's own stream); returns the loudness heard,
//                            0 for none. A creature never hears its own sounds.
//   makeEar(), listen(env, i, range, ear)   round 2 (R13 "hearing loses nothing"): call listen from
//                            update(), every tick; the ear keeps the loudest sound that reached i
//                            since it was last emptied. sense() reads ear.loud, ear.x, ear.y and
//                            sets ear.loud = 0. hear() alone, called at the sense rate, misses
//                            five sounds in six.
//   pressure(env, i, radius) the nearest real creature moving faster than 12 px/s in water within
//                            radius of i (the Float's and the Shutter's sense); its index or -1.
//   aware(g, target, stimulus, leak, wx, wy)   graded awareness per remembered target, at the
//                            sense rate (SENSE_EVERY ticks): a += (stimulus - leak) * dt, clamped
//                            0..1.5; thresholds 0.3 turn the head, 0.7 investigate, 1.0 pursue.
//                            While stimulus > 0 the ghost sits on (wx, wy) and learns its
//                            velocity; a ghost whose awareness reaches 0 is forgotten. The weakest
//                            ghost is replaced when all slots are full. Returns the awareness.
//   driftGhosts(g, slow)     unseen ghosts keep moving at `slow` (0.7) of their last velocity and
//                            lose confidence (techniques.md 3.5 item 22); call at the sense rate.
//   createSenseTrace()       round 2 (EB6): the debug record of what each animal's last sense()
//                            found (contracts `SenseTrace`, `SimEnv.trace`). Off in play; the sim
//                            never reads it. A species writes its slots only while `trace.on`.
//   makeGhosts(slots)        1 to 4 slots (CREATURES.md 0.1: 1 Float, Stud, Caisson; 2 Lintel,
//                            Shutter; 3 Turnkey). Ghosts.a is the awareness, used as confidence.
import { DT, MAX_CREATURES, SENSE_EVERY, TILE, type SenseTrace, type SimEnv, type Who, type WorldGrid } from '../contracts';
import { rnd } from '../core/rng';

const SENSE_DT = SENSE_EVERY * DT;
const FAST = 12;                 // px/s: the pressure threshold

export function los(world: WorldGrid, ax: number, ay: number, bx: number, by: number, who: Who): boolean {
  let tx = Math.floor(ax / TILE), ty = Math.floor(ay / TILE);
  const ex = Math.floor(bx / TILE), ey = Math.floor(by / TILE);
  if (tx === ex && ty === ey) return true;
  const dx = bx - ax, dy = by - ay;
  const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1;
  const tdx = dx !== 0 ? Math.abs(TILE / dx) : Infinity, tdy = dy !== 0 ? Math.abs(TILE / dy) : Infinity;
  let tmx = dx !== 0 ? ((dx > 0 ? (tx + 1) * TILE - ax : ax - tx * TILE) / Math.abs(dx)) : Infinity;
  let tmy = dy !== 0 ? ((dy > 0 ? (ty + 1) * TILE - ay : ay - ty * TILE) / Math.abs(dy)) : Infinity;
  for (let guard = 0; guard < 1024; guard++) {
    if ((tmx < tmy ? tmx : tmy) > 1) return true;      // the next tile starts beyond the end
    if (tmx < tmy) { tmx += tdx; tx += sx; } else { tmy += tdy; ty += sy; }
    if (tx === ex && ty === ey) return true;
    if (world.solid(tx, ty, who)) return false;
  }
  return true;
}

export function sight(env: SimEnv, i: number, j: number, d0: number, coneCos: number, axisX: number, axisY: number): number {
  const s = env.store;
  if (!s.alive[j] || i === j) return 0;
  const ox = s.x[i], oy = s.y[i], tx = s.x[j], ty = s.y[j];
  const dx = tx - ox, dy = ty - oy;
  const d = Math.sqrt(dx * dx + dy * dy);
  // cone
  let cone = 1;
  const al = Math.sqrt(axisX * axisX + axisY * axisY);
  if (al > 1e-6 && d > 1e-6) {
    const c = (dx * axisX + dy * axisY) / (d * al);
    cone = c >= coneCos ? 1 : c <= coneCos - 0.15 ? 0 : (c - (coneCos - 0.15)) / 0.15;
    if (cone <= 0) return 0;
  }
  const glow = j === 0 ? 0.1 + 0.9 * env.player.glow : s.glow[j];
  const light = env.light.at(tx, ty, j);
  const def = env.species.defs[s.species[j]];
  const size = Math.min(3, Math.max(0.3, (def ? def.radius : 4) / 6));
  const sp = Math.sqrt(s.vx[j] * s.vx[j] + s.vy[j] * s.vy[j]);
  const moving = sp >= 10 ? 1 : sp / 10;
  let st = ((glow + light) * size * (0.4 + 0.6 * moving) * cone) / (1 + (d / d0) * (d / d0));
  if (st <= 0) return 0;
  if (!los(env.world, ox, oy, tx, ty, 0)) return 0;
  if (acrossSurface(env, ox, oy, tx, ty)) st *= 0.5;
  return st;
}

/** True when one point is under water and the other is not. */
function acrossSurface(env: SimEnv, ax: number, ay: number, bx: number, by: number): boolean {
  const da = env.water.depth(ax, ay), db = env.water.depth(bx, by);
  return (da > 0) !== (db > 0);
}

/** The loudest sound of this tick's list that reaches i (see the header), without its error:
 *  writes the loudness heard to heardBuf[0] and the sound's true position and distance to
 *  heardBuf[1..3]. Draws no random number. */
const heardBuf = new Float64Array(4);
function loudest(env: SimEnv, i: number, range: number): number {
  const s = env.store, ev = env.events.now;
  const hx = s.x[i], hy = s.y[i];
  let best = 0, bx = 0, by = 0, bd = 0;
  for (let k = 0; k < ev.length; k++) {
    const e = ev[k];
    if (e.kind !== 'sound' || e.by === i) continue;
    const dx = e.wx - hx, dy = e.wy - hy, d = Math.sqrt(dx * dx + dy * dy);
    let loud = e.loud;
    if (d > loud * range) continue;
    if (!los(env.world, hx, hy, e.wx, e.wy, 0)) loud *= 0.5;
    if (acrossSurface(env, hx, hy, e.wx, e.wy)) loud *= 0.25;
    if (loud > best) { best = loud; bx = e.wx; by = e.wy; bd = d; }
  }
  heardBuf[0] = best; heardBuf[1] = bx; heardBuf[2] = by; heardBuf[3] = bd;
  return best;
}

export function hear(env: SimEnv, i: number, range: number, out: Float32Array): number {
  const best = loudest(env, i, range);
  if (best > 0) {
    const err = heardBuf[3] * 0.12, bx = heardBuf[1], by = heardBuf[2];
    out[0] = bx + (rnd(env.store.rng, i) * 2 - 1) * err;
    out[1] = by + (rnd(env.store.rng, i) * 2 - 1) * err;
  }
  return best;
}

/** What a creature has heard since its last sense (round 2): the loudest sound and where. */
export interface Ear { loud: number; x: number; y: number }
export function makeEar(): Ear { return { loud: 0, x: 0, y: 0 }; }
/** Every tick, from update(): hear this tick's sounds and keep the loudest since the ear was last
 *  emptied (the species' sense() reads it, then sets `ear.loud = 0`). Every sound in range reaches
 *  every listener in range on the tick after it is made, whatever the two indices (the bus is
 *  double-buffered), so nothing is lost between senses (R13). The position error is drawn from
 *  i's stream only when a sound replaces what the ear holds: two numbers per sound kept, not per
 *  tick a sound is heard, so a run of footsteps does not drain the stream. */
export function listen(env: SimEnv, i: number, range: number, ear: Ear): void {
  const l = loudest(env, i, range);
  if (!(l > ear.loud)) return;
  const err = heardBuf[3] * 0.12, bx = heardBuf[1], by = heardBuf[2];
  ear.loud = l;
  ear.x = bx + (rnd(env.store.rng, i) * 2 - 1) * err;
  ear.y = by + (rnd(env.store.rng, i) * 2 - 1) * err;
}

export function pressure(env: SimEnv, i: number, radius: number): number {
  const s = env.store, x = s.x[i], y = s.y[i], r2 = radius * radius;
  let best = -1, bd = r2;
  for (let j = 0; j < s.high; j++) {
    if (j === i || !s.alive[j] || !s.real[j]) continue;
    const dx = s.x[j] - x, dy = s.y[j] - y, d2 = dx * dx + dy * dy;
    if (d2 > bd) continue;
    if (s.vx[j] * s.vx[j] + s.vy[j] * s.vy[j] <= FAST * FAST) continue;
    if (!(env.water.depth(s.x[j], s.y[j]) > 0)) continue;
    best = j; bd = d2;
  }
  return best;
}

export interface Ghosts { id: Int16Array; x: Float32Array; y: Float32Array; vx: Float32Array; vy: Float32Array; a: Float32Array; n: number }

export function makeGhosts(slots: number): Ghosts {
  const n = Math.max(1, Math.min(4, slots | 0));
  return { id: new Int16Array(n).fill(-1), x: new Float32Array(n), y: new Float32Array(n), vx: new Float32Array(n), vy: new Float32Array(n), a: new Float32Array(n), n };
}

export function aware(g: Ghosts, target: number, stimulus: number, leak: number, wx: number, wy: number): number {
  let k = -1;
  for (let q = 0; q < g.n; q++) if (g.id[q] === target) { k = q; break; }
  if (k < 0) {
    if (stimulus <= 0) return 0;
    // a free slot, else the weakest ghost
    let weak = Infinity;
    for (let q = 0; q < g.n; q++) {
      if (g.id[q] < 0) { k = q; break; }
      if (g.a[q] < weak) { weak = g.a[q]; k = q; }
    }
    g.id[k] = target; g.a[k] = 0; g.x[k] = wx; g.y[k] = wy; g.vx[k] = 0; g.vy[k] = 0;
  }
  let a = g.a[k] + (stimulus - leak) * SENSE_DT;
  a = a < 0 ? 0 : a > 1.5 ? 1.5 : a;
  g.a[k] = a;
  if (stimulus > 0) {
    g.vx[k] = (wx - g.x[k]) / SENSE_DT; g.vy[k] = (wy - g.y[k]) / SENSE_DT;
    g.x[k] = wx; g.y[k] = wy;
  }
  if (a <= 0) g.id[k] = -1;
  return a;
}

export function driftGhosts(g: Ghosts, slow: number): void {
  for (let q = 0; q < g.n; q++) {
    if (g.id[q] < 0) continue;
    g.x[q] += g.vx[q] * slow * SENSE_DT;
    g.y[q] += g.vy[q] * slow * SENSE_DT;
    g.vx[q] *= 0.9; g.vy[q] *= 0.9;
  }
}

/** The ghost slot remembering `target`, or -1. */
export function ghostOf(g: Ghosts, target: number): number {
  for (let q = 0; q < g.n; q++) if (g.id[q] === target) return q;
  return -1;
}

/** The sense overlay's data (contracts `SenseTrace`): one slot per creature index, off in play.
 *  core/sim.ts makes one per sim as `env.trace`. Nothing in the sim may read it. */
export function createSenseTrace(): SenseTrace {
  const N = MAX_CREATURES;
  const t: SenseTrace = {
    on: false,
    tick: new Int32Array(N).fill(-1),
    range: new Float32Array(N), axisX: new Float32Array(N), axisY: new Float32Array(N), coneCos: new Float32Array(N).fill(-1),
    seen: new Int16Array(N).fill(-1), seenA: new Float32Array(N),
    heard: new Float32Array(N), heardX: new Float32Array(N), heardY: new Float32Array(N),
    felt: new Int16Array(N).fill(-1),
    note(i, tick) {
      if (!t.on || i < 0 || i >= N) return;
      t.tick[i] = tick;
      t.range[i] = 0; t.axisX[i] = 0; t.axisY[i] = 0; t.coneCos[i] = -1;
      t.seen[i] = -1; t.seenA[i] = 0; t.heard[i] = 0; t.heardX[i] = 0; t.heardY[i] = 0; t.felt[i] = -1;
    },
  };
  return t;
}
