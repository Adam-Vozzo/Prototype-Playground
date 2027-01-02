import * as THREE from 'three';
import type { CarModel } from '../cars/cars';
import { roadFrame } from '../core/fractions';
import type { Leg } from '../core/leg';
import { type Charm, charmsOf } from '../core/loose';
import { clamp, smooth } from '../core/rng';
import { celMaterial } from '../paint/materials';
import type { Sim } from '../sim/sim';
import { Pieces } from './parcel';

type P = [number, number]; type Rgb = [number, number, number];
const RED: Rgb = [0.72, 0.06, 0.05], DEEP: Rgb = [0.42, 0.02, 0.05], GOLD: Rgb = [0.95, 0.6, 0.12], CORD: Rgb = [0.95, 0.9, 0.78], PAPER: Rgb = [0.97, 0.92, 0.78], INK: Rgb = [0.05, 0.04, 0.1], HALO: Rgb = [1, 0.62, 0.16];
/** How many can be in sight, how far off one is hung up, how high its middle is (your roof mustn't hide it from you), and how big it's drawn. */
const MOST = 7, FAR = 520, LOW = 1.72, SIZE = 1.4;

/** An omamori as tall as your waist: red brocade tied at the neck, a white cord in two loops, and a paper label with its one word, 守. */
function pouch(): THREE.BufferGeometry {
  const m = new Pieces(), z = 0.1, body: P[] = [[-0.33, -0.48], [0.33, -0.48], [0.35, 0.2], [0.2, 0.42], [-0.2, 0.42], [-0.35, 0.2]];
  m.slab(body, z, RED, 0.3);
  const strip = (x: number, y: number, w: number, h: number, c: Rgb, glow: number, out = 0.006, seed = 40): void => { for (const s of [1, -1]) m.box(x * s, y, s * (z + out), w, h, 0.008, c, glow, 3, seed); };
  strip(0, -0.42, 0.68, 0.05, GOLD, 0.5); strip(0, 0.19, 0.7, 0.045, GOLD, 0.5);
  for (const x of [-0.25, 0.25]) for (const y of [-0.3, -0.12, 0.06]) { strip(x, y, 0.07, 0.07, GOLD, 0.42); strip(x, y, 0.032, 0.032, DEEP, 0.1, 0.012); } // the brocade
  strip(0, -0.11, 0.27, 0.48, PAPER, 0.5, 0.01, 50);
  // 守: a dot, a roof, a cross-stroke, an upright with a hook, a dot.
  const ink = (x: number, y: number, w: number, h: number): void => strip(x, y, w, h, INK, 0, 0.018, 60);
  ink(0, 0.085, 0.022, 0.045); ink(0, 0.05, 0.2, 0.022); ink(-0.09, 0.028, 0.02, 0.05); ink(0.09, 0.028, 0.02, 0.05); ink(0, -0.05, 0.21, 0.022); ink(0.03, -0.14, 0.024, 0.26); ink(0.005, -0.262, 0.05, 0.02); ink(-0.055, -0.14, 0.026, 0.05);
  // The cord: round the neck, two loops and two tails.
  m.box(0, 0.36, 0, 0.46, 0.06, 0.25, CORD, 0.3); m.box(0, 0.36, 0, 0.1, 0.1, 0.3, CORD, 0.36);
  const rope = (...p: P[]): void => { for (let i = 0; i < p.length - 1; i++) { const [a, b] = [p[i]!, p[i + 1]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = ((b[1] - a[1]) / l) * 0.026, y = ((b[0] - a[0]) / l) * 0.026; m.slab([[a[0] + x, a[1] - y], [b[0] + x, b[1] - y], [b[0] - x, b[1] + y], [a[0] - x, a[1] + y]], 0.028, CORD, 0.36); } };
  for (const s of [-1, 1]) rope(...([[0, 0.38], [0.14, 0.5], [0.3, 0.52], [0.32, 0.4], [0.16, 0.35], [0, 0.36]] as P[]).map(([x, y]): P => [x * s, y]));
  rope([0, 0.4], [-0.07, 0.62], [-0.06, 0.84], [0, 0.9], [0.06, 0.84], [0.07, 0.62], [0, 0.4]);
  return m.build();
}
/** A thin hoop of gold light it hangs in, and another lying on the road under it, so you know where to put the car. */
const hoop = (): THREE.BufferGeometry => { const m = new Pieces(), n = 36; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, at = (r: number, t: number): P => [Math.cos(t) * r, Math.sin(t) * r]; m.slab([at(0.74, a), at(0.84, a), at(0.84, b), at(0.74, b)], 0.02, HALO, 0.6, 12, 90); } return m.build(); };

/** The thread it hangs by, going up out of sight: what you see first, from far off. */
const thread = (): THREE.BufferGeometry => new Pieces().slab([[-0.045, 0.5], [0.045, 0.5], [0.012, 6.5], [-0.012, 6.5]], 0.02, HALO, 0.5, 12, 90).build();

/** The charms hanging over this road and the next, and the one on its way into your car. */
export class CharmsHung {
  readonly root = new THREE.Group();
  /** Reduced motion: they hang still. */ calm = false;
  private mat = celMaterial(true); private bag: THREE.InstancedMesh; private hoop: THREE.InstancedMesh; private floor: THREE.InstancedMesh; private thread: THREE.InstancedMesh; private made: THREE.BufferGeometry[] = [];
  private t = 0; private heard = -1; private sim: Sim | null = null; private u = 1; private from = new THREE.Vector3(); private f = roadFrame(); private p = [0, 0, 0]; private n = 0;
  constructor() {
    const many = (g: THREE.BufferGeometry, n: number): THREE.InstancedMesh => {
      g.setAttribute('iAt', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('iPaint', new THREE.InstancedBufferAttribute(new Float32Array(n * 4).map((_, k) => (k % 4 === 3 ? 1 : -1)), 4));
      this.made.push(g); const i = new THREE.InstancedMesh(g, this.mat, n); i.frustumCulled = false; i.visible = false; i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.root.add(i); return i;
    };
    this.bag = many(pouch(), MOST + 1); this.hoop = many(hoop(), MOST); this.floor = many(hoop(), MOST); this.thread = many(thread(), MOST); this.thread.layers.set(1); this.floor.layers.set(1); this.hoop.layers.set(1); this.all = [this.bag, this.hoop, this.floor, this.thread];
  }
  private all: THREE.InstancedMesh[] = [];
  clear(): void { this.sim = null; this.u = 1; }
  private hang(L: Leg, q: Charm, left: number): void {
    if (this.n >= MOST || left > FAR || left < -12) return;
    const i = this.n++, t = this.t + q.s, still = this.calm ? 0 : 1, f = L.at(q.s, this.f), up = smooth(FAR, FAR - 90, left), big = SIZE * clamp(left / 62, 1, 3.2) * up; // drawn larger far off, where it would be a dot
    L.place(q.s, q.d, LOW + 0.08 * Math.sin(t * 2.1) * still + (big - SIZE) * 0.3, this.p); T.set(this.p[0]!, this.p[1]!, this.p[2]!);
    Q.setFromEuler(E.set(0, -f.heading + 0.5 * Math.sin(t * 1.5) * still, 0.07 * Math.sin(t * 2.7) * still)); M.compose(T, Q, S.setScalar(big)); this.bag.setMatrixAt(i, M);
    Q.setFromEuler(E.set(0, -f.heading, 0)); M.compose(T, Q, S.setScalar(big * (1 + 0.05 * Math.sin(t * 4) * still))); this.hoop.setMatrixAt(i, M); this.thread.setMatrixAt(i, M);
    L.place(q.s, q.d, 0.05, this.p); E.set(Math.atan(f.slope) - Math.PI / 2, -f.heading, -f.bank, 'YXZ'); Q.setFromEuler(E); E.order = 'XYZ'; M.compose(T.set(this.p[0]!, this.p[1]!, this.p[2]!), Q, S.setScalar(1.25 * up)); this.floor.setMatrixAt(i, M);
    for (const m of this.all) (m.geometry.getAttribute('iAt') as THREE.BufferAttribute).setXYZW(i, q.s, q.d, 0, 0);
  }
  update(sim: Sim, you: CarModel, there: (leg: Leg, s: number) => boolean, dt: number): void {
    const c = sim.car, L = c.leg; this.t += dt; this.n = 0; if (this.sim !== sim) { this.sim = sim; this.u = 1; }
    if (sim.time !== this.heard) { this.heard = sim.time; for (const e of sim.events) if (e.t === 'charm') { const q = charmsOf(L)[e.i]!; L.place(q.s, q.d, LOW, this.p); you.root.worldToLocal(this.from.set(this.p[0]!, this.p[1]!, this.p[2]!)); this.u = 0; } }
    const mine = charmsOf(L); for (let i = 0; i < mine.length; i++) if (!((sim.charmed >> i) & 1)) this.hang(L, mine[i]!, mine[i]!.s - c.s);
    for (let k = 0; k < L.next.length; k++) { const N = L.next[k]!, far = charmsOf(N); for (let i = 0; i < far.length; i++) { const left = far[i]!.s + L.length - c.s; if (left < FAR && there(N, far[i]!.s)) this.hang(N, far[i]!, left); } }
    let bags = this.n;
    if (this.u < 1) { // over the bonnet and the roof, getting smaller, and in with whatever hangs from the mirror
      const u = (this.u = Math.min(1, this.u + dt / 0.5)), k = u * u * (3 - 2 * u); T.set(this.from.x * (1 - k), this.from.y + Math.sin(u * Math.PI) * 0.9 + (you.tall - 0.45 - this.from.y) * k, this.from.z + (-0.1 - this.from.z) * k);
      M.compose(T, Q.setFromEuler(E.set(0, this.calm ? 0 : k * Math.PI * 2, 0)), S.setScalar(SIZE * (1 - 0.9 * k))).premultiply((you.inside ?? you.root).matrixWorld); this.bag.setMatrixAt(bags, M); (this.bag.geometry.getAttribute('iAt') as THREE.BufferAttribute).setXYZW(bags++, c.s, c.d, 0, 0);
    }
    this.bag.count = bags; this.hoop.count = this.floor.count = this.thread.count = this.n; this.bag.visible = bags > 0; this.hoop.visible = this.floor.visible = this.thread.visible = this.n > 0; if (!bags) return;
    for (const m of this.all) { m.instanceMatrix.needsUpdate = true; (m.geometry.getAttribute('iAt') as THREE.BufferAttribute).needsUpdate = true; }
  }
  dispose(): void { for (const g of this.made) g.dispose(); for (const m of this.all) m.dispose(); this.mat.dispose(); }
}
const M = new THREE.Matrix4(), T = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
