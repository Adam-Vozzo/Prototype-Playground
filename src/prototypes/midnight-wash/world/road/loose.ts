import * as THREE from 'three';
import type { Leg } from '../../core/leg';
import { looseOf } from '../../core/loose';
import { clamp } from '../../core/rng';
import type { SimEvent } from '../../core/types';
import { K, Mesher, type Brush, type Glows } from '../../paint/mesher';
import { signs } from '../signs';
import { board, cut, put, tube, type Cut } from './kit';

type Knock = Extract<SimEvent, { t: 'knock' }>;
const ORANGE: Brush = { color: [0.95, 0.27, 0.05], kind: K.STEEL, glow: 0.1 }, WHITE: Brush = { color: [0.92, 0.92, 0.88], kind: K.REFLECT, glow: 0.08 }, lit = (glow: number): Brush => ({ color: [1, 1, 1], kind: K.SIGN, glow });
/** Half their height, which they turn about, and half their thickness, which they come to lie on. */
const MID = { post: 0.43, board: 1.25 }, THICK = { post: 0.15, board: 0.1 };

/** An orange post on a rubber foot, as loose as they really are. */
function post(m: Mesher, glows: Glows, q: Cut, d: number): void {
  tube(m, q, [[d, 0, 0], [d, 0.05, 0]], 0.17, 0.15, { color: [0.12, 0.12, 0.14] }, 6); tube(m, q, [[d, 0.05, 0], [d, 0.86, 0]], 0.055, 0.05, ORANGE, 6);
  for (const h of [0.5, 0.7]) tube(m, q, [[d, h, 0], [d, h + 0.1, 0]], 0.062, 0.062, WHITE, 6); glows.add(put(q, d, 0.66, -0.08), [1, 0.42, 0.1], 0.16, -1);
}
/** The board you steer by: a blue disc, keep left, over chevrons, lit from inside, and a lantern on top that blinks. */
function arrow(m: Mesher, glows: Glows, q: Cut, d: number): void {
  const S = signs(), [u0, v0, u1, v1] = S.uv('stripes'), n = 0.46;
  for (const o of [-0.3, 0.3]) tube(m, q, [[d + o, 0, 0.05], [d + o, 2.35, 0.05]], 0.05, 0.05, ORANGE, 6);
  m.use({ color: [0.1, 0.1, 0.13], kind: K.METAL }); { const [x, y, z] = put(q, d, 0.42, 0.06); m.near(q.s, 98, 1.4).box(x, y, z, q.heading, 1.04, 1.86, 0.08, { top: true, bottom: true }); }
  m.use(lit(0.95)); board(m, q, d - n, 1.3, d + n, 1.3 + n * 2, S.uv('keep'), -0.01); m.use(lit(0.5)); board(m, q, d - n, 0.48, d + n, 1.24, [u0, v0, u0 + (u1 - u0) * 0.55, v1], -0.01);
  m.use({ color: [1, 0.55, 0.05], kind: K.FLASH, glow: 1, seed: 0.2 }); { const [x, y, z] = put(q, d, 2.36, 0.05); m.box(x, y, z, q.heading, 0.24, 0.24, 0.2); }
  glows.add(put(q, d, 2.48, -0.1), [1, 0.5, 0.06], 1, 1); glows.add(put(q, d, 1.75, -0.3), [0.16, 0.3, 0.8], 1.1, 0.6);
}

/** One thing in the air or lying where it fell. Along the road, across it, up, and how fast; `tip` is end over end, `turn` is round and round. */
interface Fly { i: number; s: number; d: number; h: number; vs: number; vd: number; vh: number; tip: number; tipV: number; turn: number; turnV: number; lean: number; t: number }

/**
 * The light things standing on one leg (core/loose.ts), in one draw call. Standing, they cost nothing; hit, each one's corners are moved here until it
 * lies still. The sim says what was hit (a 'knock'); where it ends up is only for the eye.
 */
export class Standing {
  readonly geo: THREE.BufferGeometry;
  private from: number[] = []; /** Which of the stretch's lights are whose. */ private lamps: number[] = [];
  private rest: Float32Array; private way: Int8Array; private base: number[][] = []; private flying: Fly[] = [];
  constructor(private leg: Leg, private origin: THREE.Vector3, glows: Glows) {
    const m = new Mesher(origin).reserve(8192), list = looseOf(leg);
    for (const q of list) {
      this.from.push(m.triangles * 3); this.lamps.push(glows.size.length / 2); const c = cut(leg, q.s);
      if (q.kind === 'post') post(m, glows, c, q.d); else arrow(m, glows, c, q.d); this.base.push(put(c, q.d, MID[q.kind]));
    }
    this.from.push(m.triangles * 3); this.lamps.push(glows.size.length / 2);
    this.geo = m.build(); this.rest = (this.geo.getAttribute('position').array as Float32Array).slice(); this.way = (this.geo.getAttribute('normal').array as Int8Array).slice();
    for (const a of [this.geo.getAttribute('position'), this.geo.getAttribute('normal')]) (a as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
  }
  /** Something ran into one. `out(first, count)` puts its lights out. */
  hit(e: Knock, out: (first: number, count: number) => void): void {
    const q = looseOf(this.leg)[e.i]!, big = q.kind === 'board', v = Math.max(3, Math.abs(e.vs)), way = Math.sign(e.vs) || 1, r = Math.random;
    out(this.lamps[e.i]!, this.lamps[e.i + 1]! - this.lamps[e.i]!);
    // Much lighter than the car, so it leaves faster than the car comes, up and off to its side.
    this.flying.push({ i: e.i, s: q.s, d: q.d, h: MID[q.kind], vs: way * v * (big ? 1.04 + r() * 0.08 : 1.06 + r() * 0.24), vd: e.vd * 0.5 + e.side * (big ? 2.2 + r() * 1.5 : 1.4 + r() * 4), vh: (big ? 3 : 2.2) + r() * 2.6 + v * 0.045,
      tip: 0, tipV: -way * clamp(v * (big ? 0.16 : 0.3) * (0.7 + r() * 0.6), 2, big ? 8 : 17), turn: 0, turnV: (r() - 0.5) * (big ? 5 : 12), lean: e.side * r() * 0.7, t: 0 });
  }
  /** `dt` is the world's time, slowed when it is. */
  step(dt: number): void {
    if (!this.flying.length || dt <= 0) return; const list = looseOf(this.leg), P = this.geo.getAttribute('position') as THREE.BufferAttribute, N = this.geo.getAttribute('normal') as THREE.BufferAttribute; P.clearUpdateRanges(); N.clearUpdateRanges();
    for (let k = this.flying.length - 1; k >= 0; k--) {
      const f = this.flying[k]!, kind = list[f.i]!.kind, mid = MID[kind], thick = THICK[kind], half = this.leg.at(f.s, frame).half - 0.35;
      for (let left = Math.min(dt, 0.1); left > 1e-5; left -= 1 / 120) {
        const h = Math.min(left, 1 / 120), air = 1 - 0.35 * h; f.t += h; f.vh -= 15 * h; f.vs *= air; f.vd *= air; f.s += f.vs * h; f.d += f.vd * h; f.h += f.vh * h; f.tip += f.tipV * h; f.turn += f.turnV * h;
        if (Math.abs(f.d) > half) { f.d = Math.sign(f.d) * half; f.vd *= -0.4; f.vs *= 0.85; f.turnV += (Math.random() - 0.5) * 6; }
        // Its lowest corner is what lands.
        const low = Math.abs(Math.cos(f.tip)) * mid + thick * Math.abs(Math.sin(f.tip)); if (f.h > low) continue;
        f.h = low; const fast = f.vh < -1.6; f.vh = fast ? -f.vh * 0.36 : 0; const grip = Math.max(0, 1 - ((fast ? 30 : 11) * h) / Math.max(0.5, Math.hypot(f.vs, f.vd))); f.vs *= grip; f.vd *= grip; f.turnV *= 1 - 3 * h;
        if (fast) { f.tipV *= 0.72; f.vs *= 0.86; } else { const flat = (Math.floor(f.tip / Math.PI) + 0.5) * Math.PI; f.tipV += ((flat - f.tip) * 90 - f.tipV * 15) * h; }
      }
      this.pose(f, P, N);
      if (f.t > 9 || (f.t > 0.6 && Math.hypot(f.vs, f.vd) < 0.15 && Math.abs(f.tipV) < 0.1 && f.vh === 0)) { this.flying[k] = this.flying[this.flying.length - 1]!; this.flying.pop(); }
    }
    P.needsUpdate = N.needsUpdate = true;
  }
  /** Writes one thing's corners where it is now: tipped end over end along its way, then turned, about its middle. */
  private pose(f: Fly, P: THREE.BufferAttribute, N: THREE.BufferAttribute): void {
    const a = this.from[f.i]! * 3, b = this.from[f.i + 1]! * 3, R = this.rest, W = this.way, p = P.array as Float32Array, n = N.array as Int8Array, o = this.origin, c = this.base[f.i]!, L = looseOf(this.leg)[f.i]!;
    this.leg.place(f.s, f.d, f.h, at); const head = this.leg.at(L.s, frame).heading + f.lean;
    // End over end about the line across its way; the same turn round the upright for everything after.
    axis.set(Math.cos(head), 0, Math.sin(head)); tip.setFromAxisAngle(axis, f.tip); turn.setFromAxisAngle(UP, f.turn).multiply(tip); M.makeRotationFromQuaternion(turn); const e = M.elements;
    const X = at[0]! - o.x, Y = at[1]! - o.y, Z = at[2]! - o.z, cx = c[0]! - o.x, cy = c[1]! - o.y, cz = c[2]! - o.z;
    for (let i = a; i < b; i += 3) {
      const x = R[i]! - cx, y = R[i + 1]! - cy, z = R[i + 2]! - cz, u = W[i]!, v = W[i + 1]!, w = W[i + 2]!;
      p[i] = X + e[0]! * x + e[4]! * y + e[8]! * z; p[i + 1] = Y + e[1]! * x + e[5]! * y + e[9]! * z; p[i + 2] = Z + e[2]! * x + e[6]! * y + e[10]! * z;
      n[i] = e[0]! * u + e[4]! * v + e[8]! * w; n[i + 1] = e[1]! * u + e[5]! * v + e[9]! * w; n[i + 2] = e[2]! * u + e[6]! * v + e[10]! * w;
    }
    P.addUpdateRange(a, b - a); N.addUpdateRange(a, b - a);
  }
}
const frame = { x: 0, y: 0, z: 0, heading: 0, curv: 0, slope: 0, bank: 0, half: 0 }, at = [0, 0, 0], axis = new THREE.Vector3(), tip = new THREE.Quaternion(), turn = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4();
