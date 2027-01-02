import * as THREE from 'three';
import type { Leg } from '../core/leg';
import type { RoadFrame } from '../core/types';

/** A place on the road turned into the world, with the road's own directions there. Reused: read it straight away. */
export const spot = { x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 0, rx: 0, ry: 0, rz: 0, half: 0, heading: 0 };
const F = {} as RoadFrame;
export function locate(leg: Leg, s: number, d: number, h: number): typeof spot { IN[0] = s; IN[1] = d; IN[2] = h; return locateIn(leg); }
/** The same, with s, d, h left in `IN` first: numbers handed to a function get boxed, and the loops here ask hundreds of times a frame. */
export const IN = new Float64Array(3);
export function locateIn(leg: Leg): typeof spot {
  const s = IN[0]!, d = IN[1]!, h = IN[2]!; leg.at(s, F);
  const c = Math.cos(F.heading), n = Math.sin(F.heading), over = s < 0 ? s : s > leg.length ? s - leg.length : 0, o = spot;
  o.x = F.x + c * d + n * over; o.y = F.y - F.bank * d + h; o.z = F.z + n * d - c * over;
  o.fx = n; o.fy = F.slope; o.fz = -c; o.rx = c; o.ry = -F.bank; o.rz = n; o.half = F.half; o.heading = F.heading;
  return o;
}

/** The other way round: which s, d, h on `leg` is this point of the world? Left in `IN`; put a guess at s there first. Exact to a fraction of a millimetre, so what starts on a car starts on the car. */
export function seekIn(leg: Leg, p: { x: number; y: number; z: number }): void {
  let s = IN[0]!, d = 0;
  for (let i = 0; i < 6; i++) {
    leg.at(s, F); const c = Math.cos(F.heading), n = Math.sin(F.heading), over = s < 0 ? s : s > leg.length ? s - leg.length : 0, x = p.x - F.x - n * over, z = p.z - F.z + c * over, along = x * n - z * c; d = x * c + z * n;
    if (Math.abs(along) < 1e-4) break; s += along / (over ? 1 : Math.max(0.3, 1 - d * F.curv));
  }
  IN[0] = s; IN[1] = d; IN[2] = p.y - F.y + F.bank * d;
}

/** What to throw. One of these is filled in and handed to `Sprites.add`; nothing is allocated while driving. */
export class Spec {
  leg!: Leg; kind = 0; s = 0; d = 0; h = 0; vs = 0; vd = 0; vh = 0;
  size = 0.3; grow = 1; life = 0.5; r = 1; g = 1; b = 1; a = 1; seed = 0;
  /** Seconds for the air to stop it (0 = never), pull down in m/s², how much of its fall a bounce gives back. */
  drag = 0; fall = 0; bounce = 0; turn = 0; squash = 1; glow = 0;
  /** Seconds before it shows. */
  wait = 0;
  /** Seconds of exposure: how long its stroke is for how fast it crosses the picture. */
  expose = 0;
  at(leg: Leg, s: number, d: number, h: number): this { this.leg = leg; this.s = s; this.d = d; this.h = h; return this; }
  go(vs: number, vd: number, vh: number): this { this.vs = vs; this.vd = vd; this.vh = vh; return this; }
  look(kind: number, size: number, grow: number, life: number, a = 1): this {
    this.kind = kind; this.size = size; this.grow = grow; this.life = life; this.a = a;
    this.drag = this.fall = this.bounce = this.glow = this.wait = this.expose = 0; this.squash = 1; this.turn = Math.random() * 6.28; this.seed = Math.random(); return this;
  }
  tint(r: number, g: number, b: number): this { this.r = r; this.g = g; this.b = b; return this; }
  feel(drag: number, fall = 0, bounce = 0, expose = 0): this { this.drag = drag; this.fall = fall; this.bounce = bounce; this.expose = expose; return this; }
}

const FIELDS = 24, STRIDE = 20;
const enum P { s, d, h, vs, vd, vh, size, grow, age, life, r, g, b, a, seed, drag, fall, bounce, turn, squash, glow, kind, expose, wait }

/**
 * Painted sprites in one draw call. Some live by themselves (add), some are placed anew each frame (draw).
 * They move in road space, so smoke follows the bend and sparks bounce off the real wall. When full, the oldest goes.
 */
export class Sprites {
  readonly mesh: THREE.Mesh;
  count = 0;
  private data: Float32Array; private legs: (Leg | null)[]; private order: Int32Array; private depth: Float32Array;
  private out: Float32Array; private buffer: THREE.InstancedInterleavedBuffer; private geo: THREE.InstancedBufferGeometry;
  private next = 0; private n = 0;

  constructor(readonly cap: number, readonly extra: number, material: THREE.Material, order: number) {
    this.data = new Float32Array(cap * FIELDS); this.legs = new Array<Leg | null>(cap).fill(null); this.order = new Int32Array(cap); this.depth = new Float32Array(cap);
    for (let i = 0; i < cap; i++) this.order[i] = i;
    this.out = new Float32Array((cap + extra) * STRIDE);
    const g = this.geo = new THREE.InstancedBufferGeometry();
    // Cut into rows: water takes the depth of the road behind it, which bends where the road ends.
    const rows = 6, at: number[] = [], ix: number[] = []; for (let k = 0; k <= rows; k++) { const y = (k / rows) * 2 - 1; at.push(-1, y, 0, 1, y, 0); if (k) { const a = k * 2 - 2; ix.push(a, a + 1, a + 3, a, a + 3, a + 2); } }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3)); g.setIndex(ix);
    const b = this.buffer = new THREE.InstancedInterleavedBuffer(this.out, STRIDE); b.setUsage(THREE.DynamicDrawUsage);
    ['iAt', 'iAxis', 'iCol', 'iRoad', 'iLife'].forEach((name, i) => g.setAttribute(name, new THREE.InterleavedBufferAttribute(b, 4, i * 4)));
    g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, material); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.visible = false;
  }

  add(q: Spec): void {
    // Take a free slot near the cursor, else the oldest.
    let i = this.next;
    for (let k = 0; k < 24; k++) { const j = (this.next + k) % this.cap; if (!this.legs[j]) { i = j; break; } }
    this.next = (i + 1) % this.cap;
    const o = i * FIELDS, D = this.data; this.legs[i] = q.leg;
    D[o + P.s] = q.s; D[o + P.d] = q.d; D[o + P.h] = q.h; D[o + P.vs] = q.vs; D[o + P.vd] = q.vd; D[o + P.vh] = q.vh;
    D[o + P.size] = q.size; D[o + P.grow] = q.grow; D[o + P.age] = 0; D[o + P.life] = q.life; D[o + P.r] = q.r; D[o + P.g] = q.g; D[o + P.b] = q.b; D[o + P.a] = q.a;
    D[o + P.seed] = q.seed; D[o + P.drag] = q.drag; D[o + P.fall] = q.fall; D[o + P.bounce] = q.bounce; D[o + P.turn] = q.turn; D[o + P.squash] = q.squash; D[o + P.glow] = q.glow;
    D[o + P.kind] = q.kind; D[o + P.expose] = q.expose; D[o + P.wait] = q.wait;
  }

  /** A new frame: whatever `draw` adds from here on is in the picture, under the particles if it comes before `step`. */
  begin(): void { this.n = 0; }

  /** Move everything on, then lay it out far to near. `vs`, `vd`: the car's, which strokes are drawn relative to. */
  step(dt: number, eye: THREE.Vector3, vs: number, vd: number, twos: number): void {
    const D = this.data, N = this.cap, order = this.order, depth = this.depth;
    this.count = 0;
    for (let i = 0; i < N; i++) {
      const leg = this.legs[i]; if (!leg) { depth[i] = -1; continue; }
      const o = i * FIELDS;
      if (D[o + P.wait]! > 0) { D[o + P.wait]! -= dt; D[o + P.s]! += D[o + P.vs]! * dt; depth[i] = -1; continue; }
      if (D[o + P.age]! >= D[o + P.life]!) { this.legs[i] = null; depth[i] = -1; continue; }
      if (D[o + P.drag]! > 0) { const k = Math.exp(-dt / D[o + P.drag]!); D[o + P.vs]! *= k; D[o + P.vd]! *= k; D[o + P.vh]! *= k; }
      D[o + P.vh]! -= D[o + P.fall]! * dt;
      D[o + P.s]! += D[o + P.vs]! * dt; D[o + P.d]! += D[o + P.vd]! * dt; D[o + P.h]! += D[o + P.vh]! * dt;
      IN[0] = D[o + P.s]!; IN[1] = D[o + P.d]!; IN[2] = D[o + P.h]!; const at = locateIn(leg), b = D[o + P.bounce]!;
      if (b > 0) {
        if (D[o + P.h]! < 0.02 && D[o + P.vh]! < 0) { D[o + P.h] = 0.02; D[o + P.vh]! *= -b; D[o + P.vd]! += (Math.random() - 0.5) * 1.6; }
        const wall = at.half - 0.05; if (Math.abs(D[o + P.d]!) > wall && D[o + P.h]! < 1) { const side = Math.sign(D[o + P.d]!); D[o + P.d] = wall * side; if (D[o + P.vd]! * side > 0) D[o + P.vd]! *= -0.5; }
      }
      depth[i] = Math.max(0, (at.x - eye.x) ** 2 + (at.y - eye.y) ** 2 + (at.z - eye.z) ** 2);
      this.count++;
    }
    // Nearly sorted already, so an insertion sort is almost free.
    for (let i = 1; i < N; i++) { const id = order[i]!, z = depth[id]!; let j = i - 1; while (j >= 0 && depth[order[j]!]! < z) { order[j + 1] = order[j]!; j--; } order[j + 1] = id; }
    for (let k = 0; k < this.count; k++) {
      const i = order[k]!, o = i * FIELDS, leg = this.legs[i]; if (!leg || depth[i]! < 0) break;
      const age = D[o + P.age]! / D[o + P.life]!, held = Math.floor(D[o + P.age]! * twos) / twos / D[o + P.life]!;
      const kind = D[o + P.kind]!, grown = D[o + P.size]! * (1 + (D[o + P.grow]! - 1) * (1 - (1 - held) * (1 - held)));
      // Puffs sit on the road instead of being sliced by it.
      const h = kind < 2 ? Math.max(D[o + P.h]!, grown * (kind === 1 ? 0.7 : 0.6)) : D[o + P.h]!;
      IN[0] = D[o + P.s]!; IN[1] = D[o + P.d]!; IN[2] = h; const at = locateIn(leg);
      let ax = at.fx, ay = at.fy, az = at.fz; const e = D[o + P.expose]!;
      if (e > 0) { const u = (D[o + P.vs]! - vs) * e, v = (D[o + P.vd]! - vd) * e, w = D[o + P.vh]! * e; ax = at.fx * u + at.rx * v; ay = at.fy * u + at.ry * v + w; az = at.fz * u + at.rz * v; }
      const fade = kind >= 10 && kind < 20 ? 1 - age * age * age : 1;
      const alpha = D[o + P.a]! * fade;
      if (this.n < N + this.extra && alpha >= 0.004) {
        const w = this.n++ * STRIDE, O = this.out;
        O[w] = at.x; O[w + 1] = at.y; O[w + 2] = at.z; O[w + 3] = grown; O[w + 4] = ax; O[w + 5] = ay; O[w + 6] = az; O[w + 7] = kind; O[w + 8] = D[o + P.r]!; O[w + 9] = D[o + P.g]!; O[w + 10] = D[o + P.b]!; O[w + 11] = alpha;
        O[w + 12] = D[o + P.s]!; O[w + 13] = D[o + P.d]!; O[w + 14] = h; O[w + 15] = D[o + P.seed]!; O[w + 16] = held; O[w + 17] = D[o + P.turn]!; O[w + 18] = D[o + P.squash]!; O[w + 19] = D[o + P.glow]! * (1 - age);
      }
      D[o + P.age]! += dt;
    }
  }

  /** One drawn thing for this frame only. Axis in metres. */
  draw(kind: number, leg: Leg, s: number, d: number, h: number, size: number, along: number, across: number, up: number, r: number, g: number, b: number, a: number, seed: number, age = 0, squash = 1): void {
    const at = locate(leg, s, d, h);
    this.write(at.x, at.y, at.z, size, at.fx * along + at.rx * across, at.fy * along + at.ry * across + up, at.fz * along + at.rz * across, kind, r, g, b, a, s, d, h, seed, age, seed * 6.28, squash, 0);
  }

  private write(x: number, y: number, z: number, size: number, ax: number, ay: number, az: number, kind: number, r: number, g: number, b: number, a: number, s: number, d: number, h: number, seed: number, age: number, turn: number, squash: number, glow: number): void {
    if (this.n >= this.cap + this.extra || a < 0.004) return;
    const o = this.n++ * STRIDE, O = this.out;
    O[o] = x; O[o + 1] = y; O[o + 2] = z; O[o + 3] = size; O[o + 4] = ax; O[o + 5] = ay; O[o + 6] = az; O[o + 7] = kind; O[o + 8] = r; O[o + 9] = g; O[o + 10] = b; O[o + 11] = a;
    O[o + 12] = s; O[o + 13] = d; O[o + 14] = h; O[o + 15] = seed; O[o + 16] = age; O[o + 17] = turn; O[o + 18] = squash; O[o + 19] = glow;
  }

  /** A stroke on the picture itself, from (x0, y0) to (x1, y1) in halves of its short side from the middle. */
  stroke(kind: number, x0: number, y0: number, x1: number, y1: number, width: number, seed: number, age: number, r: number, g: number, b: number, a: number): void { this.write(x0, y0, x1, y1, width, 0, 0, kind, r, g, b, a, 0, 0, 0, seed, age, 0, 1, 0); }

  /** Hand this frame's drawings to the GPU. */
  flush(): void {
    this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0;
    if (this.n) { this.buffer.clearUpdateRanges(); this.buffer.addUpdateRange(0, this.n * STRIDE); this.buffer.needsUpdate = true; }
  }
  clear(): void { this.legs.fill(null); this.n = 0; this.flush(); }
  dispose(): void { this.geo.dispose(); }
}
