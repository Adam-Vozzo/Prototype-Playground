import * as THREE from 'three';
import type { CarModel } from '../cars/cars';
import { roadFrame } from '../core/fractions';
import type { Leg } from '../core/leg';
import { LEAP, leap, parcelOf } from '../core/loose';
import { clamp, smooth } from '../core/rng';
import { celMaterial, shadowMaterial } from '../paint/materials';
import type { Sim } from '../sim/sim';

/** As it stands on the road, in metres: bigger than it has any right to be, so you see it coming. In the car it's the size of a real one. */
const W = 0.94, H = 0.68, D = 0.74, ABOARD = 0.38, OUT = 0.72;
/** Waiting on this road and on the next ones, and your own. */
const WAITING = 3, MINE = WAITING;
type Rgb = [number, number, number];
const CARD: Rgb = [0.6, 0.38, 0.19], DARK: Rgb = [0.34, 0.2, 0.1], TAPE: Rgb = [0.84, 0.7, 0.42], LABEL: Rgb = [0.93, 0.9, 0.82], RED: Rgb = [0.72, 0.09, 0.05], LAMP: Rgb = [1, 0.36, 0.05];

/** Flat-coloured pieces for celMaterial(true). `part`: how it's shaded (cars/slots.py), `glow`: how much of it shines by itself. */
export class Pieces {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private i: number[] = [];
  private face(a: THREE.Vector3[], n: THREE.Vector3, c: Rgb, part: number, glow: number, seed: number): void {
    for (const v of a) { this.p.push(v.x, v.y, v.z); this.n.push(n.x * 127, n.y * 127, n.z * 127, 0); this.c.push(c[0] * 255, c[1] * 255, c[2] * 255, part); this.i.push(glow * 255, seed, 0, 0); } // triangles, in threes
  }
  /** A box, about its middle. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, c: Rgb, glow = 0.07, part = 3, seed = 10): this {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), P = g.getAttribute('position'), N = g.getAttribute('normal');
    for (let k = 0; k < P.count; k += 3) this.face([0, 1, 2].map((o) => new THREE.Vector3(P.getX(k + o) + x, P.getY(k + o) + y, P.getZ(k + o) + z)), new THREE.Vector3(N.getX(k), N.getY(k), N.getZ(k)), c, part, glow, seed);
    g.dispose(); return this;
  }
  /** A flat shape with some thickness, upright, its faces towards ±z: points [x, y], the other way round the clock. */
  slab(pts: [number, number][], z: number, c: Rgb, glow = 0.1, part = 3, seed = 10): this {
    for (const s of [1, -1]) for (let k = 1; k < pts.length - 1; k++) { const q = [pts[0]!, pts[k]!, pts[k + 1]!].map(([x, y]) => new THREE.Vector3(x, y, z * s)); if (s < 0) q.reverse(); this.face(q, new THREE.Vector3(0, 0, s), c, part, glow, seed); }
    pts.forEach((a, k) => { const b = pts[(k + 1) % pts.length]!, n = new THREE.Vector3(b[1] - a[1], a[0] - b[0], 0).normalize(), q = [[a, 1], [a, -1], [b, -1], [b, 1]].map(([p, s]) => new THREE.Vector3((p as number[])[0], (p as number[])[1], (s as number) * z)); this.face([q[0]!, q[1]!, q[2]!], n, c, part, glow, seed + 7); this.face([q[0]!, q[2]!, q[3]!], n, c, part, glow, seed + 7); });
    return this;
  }
  /** A flat shape a hair off the back (z) of the box: points [x, y], fanned from the first. */
  flat(pts: [number, number][], z: number, c: Rgb, glow = 0.1, seed = 60): this { for (let k = 1; k < pts.length - 1; k++) this.face([pts[0]!, pts[k]!, pts[k + 1]!].map(([x, y]) => new THREE.Vector3(x, y, z)), new THREE.Vector3(0, 0, 1), c, 3, glow, seed); return this; }
  /** Turned round and round: [radius, height] pairs, as a band. */
  ring(shape: [number, number][], c: Rgb, glow: number, part: number, sides = 20): this {
    for (let s = 0; s < sides; s++) for (let k = 0; k < shape.length - 1; k++) {
      const a = (s / sides) * Math.PI * 2, b = ((s + 1) / sides) * Math.PI * 2, [r0, h0] = shape[k]!, [r1, h1] = shape[k + 1]!, at = (r: number, h: number, t: number): THREE.Vector3 => new THREE.Vector3(Math.cos(t) * r, h, Math.sin(t) * r);
      const q = [at(r0, h0, a), at(r1, h1, a), at(r1, h1, b), at(r0, h0, b)], n = new THREE.Vector3().subVectors(q[1]!, q[0]!).cross(new THREE.Vector3().subVectors(q[2]!, q[0]!)).normalize();
      this.face([q[0]!, q[1]!, q[2]!], n, c, part, glow, 90); this.face([q[0]!, q[2]!, q[3]!], n, c, part, glow, 90);
    }
    return this;
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n), 4, true));
    g.setAttribute('aTint', new THREE.BufferAttribute(new Uint8Array(this.c), 4, true)); g.setAttribute('aInfo', new THREE.BufferAttribute(new Uint8Array(this.i), 4, true)); return g;
  }
}
/** A cardboard box taped down the middle, with a label and "this way up" on every side you might see. */
function carton(): THREE.BufferGeometry {
  const m = new Pieces().box(0, 0, 0, W, H, D, CARD); // about its middle, so it can tumble
  m.box(0, H / 2 + 0.006, 0, 0.17, 0.014, D + 0.02, TAPE, 0.1, 3, 30); for (const s of [-1, 1]) m.box(0, H / 2 - 0.1, (s * (D + 0.014)) / 2, 0.17, 0.21, 0.014, TAPE, 0.1, 3, 30); // tape
  for (const s of [-1, 1]) { m.box(s * (W / 4 + 0.045), H / 2 + 0.002, 0, 0.008, 0.01, D, DARK, 0, 3, 50); m.box((s * (W + 0.008)) / 2, H / 2 - 0.14, 0, 0.008, 0.016, D * 0.3, DARK, 0, 3, 50); } // where the flaps end, and the hand holes
  const z = D / 2 + 0.006, L = -0.27, T = 0.04;
  m.flat([[L - 0.15, T - 0.28], [L + 0.15, T - 0.28], [L + 0.15, T], [L - 0.15, T]], z, LABEL, 0.16); m.flat([[L - 0.15, T - 0.07], [L + 0.15, T - 0.07], [L + 0.15, T], [L - 0.15, T]], z + 0.003, RED, 0.16, 70); // the label
  for (const y of [-0.13, -0.19]) m.flat([[L - 0.11, y - 0.012], [L + (y < -0.15 ? 0.03 : 0.11), y - 0.012], [L + (y < -0.15 ? 0.03 : 0.11), y + 0.012], [L - 0.11, y + 0.012]], z + 0.003, DARK, 0, 70);
  for (const x of [0.2, 0.33]) { m.flat([[x - 0.055, -0.1], [x + 0.055, -0.1], [x, 0]], z, RED, 0.12); m.flat([[x - 0.02, -0.22], [x + 0.02, -0.22], [x + 0.02, -0.1], [x - 0.02, -0.1]], z, RED, 0.12); } // this way up
  m.flat([[0.13, -0.27], [0.4, -0.27], [0.4, -0.245], [0.13, -0.245]], z, RED, 0.12);
  return m.build();
}
/** What you steer by: a ring of light on the road and an arrow over it. */
const ring = (): THREE.BufferGeometry => new Pieces().ring([[0.86, 0.03], [1.06, 0.06], [1.24, 0.03]], LAMP, 0.55, 12).build();
const arrow = (): THREE.BufferGeometry => new Pieces().ring([[0, 0], [0.42, 0.46], [0.17, 0.46], [0.17, 0.92], [0, 0.92]], LAMP, 0.55, 12, 12).build();

/**
 * The parcel of a delivery. It waits on the road, leaps in through your back window as you come by, rides beside the cat and is thrown out where the road
 * ends. The sim says when (a 'parcel'); the way it goes is only for the eye.
 */
export class Parcels {
  readonly root = new THREE.Group();
  /** Reduced motion: it goes the same way, without the somersaults and the hopping. */
  calm = false;
  private box: THREE.InstancedMesh; private ring: THREE.InstancedMesh; private arrow: THREE.InstancedMesh; private dark: THREE.InstancedMesh;
  private mat = celMaterial(true); private shade = shadowMaterial(); private made: THREE.BufferGeometry[] = [];
  private t = 0; private sim: Sim | null = null; private heard = -1;
  /** Yours: not there, on its way in, aboard, on its way out through the window, or gone its own way. `u`: how long it's been at it. */
  private at: 'none' | 'in' | 'aboard' | 'out' | 'free' = 'none'; private u = 0; private from = new THREE.Vector3(); private speed = 0;
  /** What's left of it, 1 down to 0, and a spring for every landing and knock. */
  private whole = 1; private squash = 0; private squashV = 0;
  /** Its own way, along the road it's left on. */
  private fly = { leg: null as Leg | null, s: 0, d: 0, h: 0, vs: 0, vd: 0, vh: 0, tip: 0, tipV: 0, turn: 0, turnV: 0 };
  private f = roadFrame(); private p = [0, 0, 0];

  constructor() {
    const many = (g: THREE.BufferGeometry, m: THREE.Material, n: number): THREE.InstancedMesh => {
      this.made.push(g); const i = new THREE.InstancedMesh(g, m, n); i.frustumCulled = false; i.visible = false; i.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (m === this.mat) { g.setAttribute('iAt', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('iPaint', new THREE.InstancedBufferAttribute(new Float32Array(n * 4).map((_, k) => (k % 4 === 3 ? 1 : -1)), 4)); }
      this.root.add(i); return i;
    };
    this.box = many(carton(), this.mat, MINE + 1); this.ring = many(ring(), this.mat, WAITING); this.arrow = many(arrow(), this.mat, WAITING);
    this.dark = many(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.shade, MINE + 1); this.dark.renderOrder = 1; this.dark.layers.set(1); this.ring.layers.set(1);
  }
  /** Another night. */
  clear(): void { this.at = 'none'; this.sim = null; }

  /** After your car's been put where it is. `dt` is the world's time, slowed when it is. Says when it lands beside you. */
  update(sim: Sim, you: CarModel, there: (leg: Leg, s: number) => boolean, dt: number): boolean {
    let landed = false; const c = sim.car, t = (this.t += dt);
    if (this.sim !== sim) { this.sim = sim; this.at = sim.cargo.on ? 'aboard' : 'none'; } else if (this.at === 'none' && sim.cargo.on || this.at === 'aboard' && !sim.cargo.on) this.at = sim.cargo.on ? 'aboard' : 'none'; // nobody saw it happen
    if (sim.time !== this.heard) for (const e of sim.events) { // once each: a paused game goes on saying the last thing it said
      if (e.t === 'cargo') { this.squashV -= 3 + 5 * e.power; }
      if (e.t !== 'parcel') continue; this.u = 0; this.speed = c.speed;
      if (e.in) { this.at = 'in'; const q = parcelOf(c.leg)!; c.leg.place(q.s, q.d, H / 2, this.p); you.root.worldToLocal(this.from.set(this.p[0]!, this.p[1]!, this.p[2]!)); } else this.at = 'out';
    }
    this.heard = sim.time; if (dt > 0) { const h = Math.min(dt, 0.033); this.squashV += (-this.squash * 210 - this.squashV * 13) * h; this.squash = clamp(this.squash + this.squashV * h, -0.45, 0.3); }
    if (sim.cargo.on) this.whole = sim.cargo.health / 100;

    let boxes = 0, marks = 0; const size = this.box.geometry.getAttribute('iAt') as THREE.BufferAttribute, lit = this.ring.geometry.getAttribute('iAt') as THREE.BufferAttribute, lit2 = this.arrow.geometry.getAttribute('iAt') as THREE.BufferAttribute;
    // Waiting, here or round the fork.
    for (let i = -1; i < c.leg.next.length && marks < WAITING; i++) {
      const L = i < 0 ? c.leg : c.leg.next[i]!, q = i < 0 ? sim.pickup : parcelOf(L); if (!q || (i >= 0 && !there(L, q.s))) continue;
      const left = i < 0 ? q.s - c.s : q.s + c.leg.length - c.s, f = L.at(q.s, this.f);
      // It crouches the moment before it jumps, and hops on the spot till then so that you see it.
      const soon = smooth(leap(c.speed) * 1.9, leap(c.speed), left), beat = (t * 1.25) % 1, hop = this.calm ? 0 : Math.max(0, Math.sin(Math.min(1, beat * 1.7) * Math.PI)) * 0.2 * (1 - soon), flat = this.calm ? 1 : 1 - 0.34 * soon - 0.1 * smooth(0.12, 0, Math.min(Math.abs(beat - 0.62), beat + 0.02)) * (1 - soon);
      L.place(q.s, q.d, 0, this.p); this.stand(f.heading, f.slope, f.bank); UP.set(0, 1, 0).applyQuaternion(Qr);
      M.compose(T.set(this.p[0]!, this.p[1]!, this.p[2]!).addScaledVector(UP, hop + (H / 2) * flat + 0.02), Q.copy(Qr).multiply(Q2.setFromAxisAngle(Y, 0.22)), S.set(2 - flat, flat, 2 - flat)); this.box.setMatrixAt(boxes, M); size.setXYZW(boxes, q.s, q.d, 0, 0);
      M.compose(T.set(this.p[0]!, this.p[1]!, this.p[2]!).addScaledVector(UP, 0.03), Qr, S.set(W + 0.5, 1, D + 0.5)); this.dark.setMatrixAt(boxes++, M);
      const far = clamp(Math.abs(left) / 32, 1, 3.4), beatRing = this.calm ? 1 : 1 + 0.12 * Math.sin(beat * Math.PI * 2);
      M.compose(T.set(this.p[0]!, this.p[1]!, this.p[2]!).addScaledVector(UP, 0.02), Qr, S.set(beatRing, 1, beatRing)); this.ring.setMatrixAt(marks, M); lit.setXYZW(marks, q.s, q.d, 0, 0);
      M.compose(T.set(this.p[0]!, this.p[1]!, this.p[2]!).addScaledVector(UP, 1.15 + 0.5 * hop + (this.calm ? 0 : 0.1 * Math.sin(t * 4)) + 1.5 * soon), Q.copy(Qr).multiply(Q2.setFromAxisAngle(Y, this.calm ? 0 : t * 1.8)), S.setScalar(far * (1 - soon))); this.arrow.setMatrixAt(marks, M); lit2.setXYZW(marks++, q.s, q.d, 0, 0);
    }
    this.ring.count = this.arrow.count = marks; this.ring.visible = this.arrow.visible = marks > 0;

    // Yours.
    if (this.at !== 'none') {
      if (this.at !== 'free') you.root.updateMatrixWorld(); this.u += dt; const shelf = you.shelf ?? [-0.33, 0.9, 0.75, 0.88], k = ABOARD * Math.min(1, shelf[3]! * 1.1), crush = 0.42 + 0.58 * smooth(0, 0.85, this.whole), sit = shelf[1]! + (H / 2) * k * crush, X = shelf[0]! - 0.04, Z = shelf[2]!;
      let s = c.s, d = c.d, shadow = 0;
      if (this.at === 'in') {
        // Off the road exactly as fast as it was coming at you, up over the roof, down through the back window.
        const u = Math.min(1, this.u / LEAP), a = this.from, over = you.tall + 1.55;
        bezier(T, u, a, B.set(a.x * 0.9, over, a.z + (this.speed * LEAP) / 3), C.set(X * 1.2, over, Z + 1.9), E.set(X, sit, Z));
        const turn = this.calm ? 0 : smooth(0, 1, u), size_ = 1 + (k - 1) * smooth(0.25, 0.9, u); Qe.setFromEuler(Eu.set(-turn * Math.PI * 2, 0.22 - turn * 0.3, 0)); S.set(size_ * (1 - 0.1 * Math.sin(u * Math.PI)), size_ * (1 + 0.16 * Math.sin(u * Math.PI)), size_);
        M.compose(T, Qe, S).premultiply((you.inside ?? you.root).matrixWorld); shadow = 1 - smooth(0.05, 0.4, u);
        if (u >= 1) { this.at = 'aboard'; this.squash = -0.1; this.squashV = -4.5; landed = true; }
      } else if (this.at === 'aboard') {
        const q = clamp(this.squash, -0.4, 0.3); Qe.setFromEuler(Eu.set(0, -0.08 + (1 - this.whole) * 0.3, clamp(-c.ay * 0.006, -0.06, 0.06) + (1 - crush) * 0.2));
        M.compose(T.set(X, shelf[1]! + (H / 2) * k * crush * (1 + q) + Math.max(0, q) * 0.1, Z), Qe, S.set(k * (1 - q * 0.45), k * crush * (1 + q), k * (1 - q * 0.45))).premultiply((you.inside ?? you.root).matrixWorld);
      } else if (this.at === 'out') {
        // Back out the way it came, up and to your left.
        const u = Math.min(1, this.u / 0.42), size_ = k + (OUT - k) * smooth(0, 1, u); bezier(T, u, A.set(X, sit, Z), B.set(X, sit + 0.9, Z + 1.3), C.set(X - 0.7, you.tall + 0.9, Z + 1.2), E.set(-2, you.tall + 0.7, Z + 0.2));
        Qe.setFromEuler(Eu.set(u * u * 1.6 * (this.calm ? 0 : 1), 0, u * 0.5 * (this.calm ? 0 : 1))); M.compose(T, Qe, S.set(size_, size_ * crush, size_)).premultiply((you.inside ?? you.root).matrixWorld);
        if (u >= 1) { const F = this.fly; this.at = 'free'; this.u = 0; F.leg = c.leg; F.s = c.s - (Z + 0.2); F.d = c.d - 2; F.h = you.tall + 0.7; F.vs = c.speed + 1.5; F.vd = -3.4; F.vh = 1.8; F.tip = this.calm ? 0 : 1.6; F.tipV = this.calm ? 0 : 4.5; F.turn = 0; F.turnV = this.calm ? 0 : 2.2; }
      }
      if (this.at === 'free') {
        const F = this.fly, L = F.leg!;
        for (let left = Math.min(dt, 0.1); left > 1e-5; left -= 1 / 120) {
          const h = Math.min(left, 1 / 120), low = OUT * Math.max((H / 2) * crush, (D / 2) * Math.abs(Math.sin(F.tip))); F.vh -= 13 * h; F.vs *= 1 - 0.3 * h; F.s += F.vs * h; F.d += F.vd * h; F.h += F.vh * h; F.tip += F.tipV * h; F.turn += F.turnV * h;
          const edge = L.at(clamp(F.s, 0, L.length), this.f).half - 0.5; if (F.d < -edge) { F.d = -edge; F.vd *= -0.3; }
          if (F.h > low) continue; F.h = low; const fast = F.vh < -1.5; F.vh = fast ? -F.vh * 0.34 : 0; if (fast) { this.squashV -= 4; F.tipV *= 0.6; } const grip = Math.max(0, 1 - ((fast ? 60 : 12) * h) / Math.max(0.5, F.vs)); F.vs *= grip; F.vd *= 1 - 4 * h; F.turnV *= 1 - 3 * h;
          if (!fast) { const flat = Math.round(F.tip / Math.PI / 2) * Math.PI * 2; F.tipV += ((flat - F.tip) * 60 - F.tipV * 12) * h; }
        }
        s = F.s; d = F.d; const f = L.at(clamp(s, 0, L.length), this.f); L.place(clamp(s, 0, L.length), d, F.h, this.p); this.stand(f.heading, f.slope, f.bank); const q = this.squash;
        M.compose(T.set(this.p[0]!, this.p[1]!, this.p[2]!), Q.copy(Qr).multiply(Qe.setFromEuler(Eu.set(F.tip, F.turn, 0.5 * Math.max(0, 1 - this.u)))), S.set(OUT * (1 - q * 0.4), OUT * crush * (1 + q), OUT * (1 - q * 0.4))); shadow = smooth(3, 0.3, F.h);
        if (this.u > 6 || L !== c.leg) this.at = 'none';
      }
      if (this.at === 'aboard') d = 90; // no street lamp finds it under the roof
      this.box.setMatrixAt(boxes, M); size.setXYZW(boxes, s, d, 0, 0);
      if (shadow > 0.01 && this.at === 'free') { const L = this.fly.leg!; L.place(s, d, 0.03, this.p); M.compose(T.set(this.p[0]!, this.p[1]!, this.p[2]!), Qr, S.set((W + 0.5) * shadow, 1, (D + 0.5) * shadow)); } else M.makeScale(0, 0, 0);
      this.dark.setMatrixAt(boxes++, M);
    }
    you.scoot = this.at === 'aboard' || (this.at === 'in' && this.u > LEAP * 0.72) || this.at === 'out';
    this.box.count = this.dark.count = boxes; this.box.visible = this.dark.visible = boxes > 0; if (!boxes) return landed;
    size.needsUpdate = lit.needsUpdate = lit2.needsUpdate = true; for (const m of [this.box, this.ring, this.arrow, this.dark]) m.instanceMatrix.needsUpdate = true;
    return landed;
  }
  /** Turned to lie on the road, as the cars are. */
  private stand(heading: number, slope: number, bank: number): void { Qr.setFromEuler(Eu.set(Math.atan(slope), -heading, -bank, 'YXZ')); Eu.order = 'XYZ'; }
  dispose(): void { for (const g of this.made) g.dispose(); for (const m of [this.box, this.ring, this.arrow, this.dark]) m.dispose(); this.mat.dispose(); this.shade.dispose(); }
}
const M = new THREE.Matrix4(), T = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), E = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Qr = new THREE.Quaternion(), Qe = new THREE.Quaternion(), Eu = new THREE.Euler();
function bezier(o: THREE.Vector3, u: number, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3): void { const v = 1 - u; o.copy(a).multiplyScalar(v * v * v).addScaledVector(b, 3 * v * v * u).addScaledVector(c, 3 * v * u * u).addScaledVector(d, u * u * u); }
