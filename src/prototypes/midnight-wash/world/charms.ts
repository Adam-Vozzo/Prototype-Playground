import * as THREE from 'three';
import type { CarModel } from '../cars/cars';
import { roadFrame } from '../core/fractions';
import type { Leg } from '../core/leg';
import { type Charm, charmsOf } from '../core/loose';
import { clamp, smooth } from '../core/rng';
import { celMaterial, shared } from '../paint/materials';
import type { Sim } from '../sim/sim';
import { Pieces } from './parcel';

type P = [number, number]; type Rgb = [number, number, number];
const RED: Rgb = [0.72, 0.06, 0.05], DEEP: Rgb = [0.42, 0.02, 0.05], GOLD: Rgb = [0.95, 0.6, 0.12], CORD: Rgb = [0.95, 0.9, 0.78], PAPER: Rgb = [0.97, 0.92, 0.78], INK: Rgb = [0.05, 0.04, 0.1], HALO: Rgb = [1, 0.62, 0.16];
/** How many can be in sight, how far off one is hung up, how high its middle is (your roof mustn't hide it from you), and how big it's drawn. */
const MOST = 7, FAR = 520, LOW = 1.62, SIZE = 1.25, MANY = 5;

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
/** The thin gold ring it hangs in, which stays square to the road while the charm swings. */
const hoop = (): THREE.BufferGeometry => { const m = new Pieces(), n = 36; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, at = (r: number, t: number): P => [Math.cos(t) * r, Math.sin(t) * r]; m.slab([at(0.77, a), at(0.84, a), at(0.84, b), at(0.77, b)], 0.02, HALO, 0.42, 12, 90); } return m.build(); };
/** The glow it hangs in: soft, round, always facing you, with no edge of its own. It's what you see first, from far off. */
const GLOW = (): THREE.ShaderMaterial => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: shared, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  vertexShader: `out vec2 vQ; out float vFar; void main() { vec4 e = viewMatrix * modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = length(instanceMatrix[0].xyz); vQ = position.xy * 2.0; vFar = -e.z; e.xy += position.xy * s * 4.2; e.z -= 0.3 * s; gl_Position = projectionMatrix * e; }`,
  fragmentShader: `precision highp float; layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oGuide; in vec2 vQ; in float vFar; void main() { float r = length(vQ), a = pow(max(0.0, 1.0 - r * r), 3.6) * exp(-r * 2.1) * 0.66 * smoothstep(3.0, 9.0, vFar); oColor = vec4(mix(vec3(1.0, 0.52, 0.2), vec3(1.0, 0.8, 0.5), a) * a, a * 0.7); oGuide = vec4(0.0); }` });

/** The charms hanging over this road and the next, and the one on its way into your car. */
export class CharmsHung {
  readonly root = new THREE.Group();
  /** Reduced motion: they hang still. */ calm = false;
  private mat = celMaterial(true); private bag: THREE.InstancedMesh; private hoop: THREE.InstancedMesh; private glow: THREE.InstancedMesh; private made: THREE.BufferGeometry[] = [];
  private t = 0; private heard = -1; private sim: Sim | null = null; /** Those on their way into the car: how far, and where from. */ private flying = Array.from({ length: MANY + 1 }, () => ({ u: 1, pop: false, from: new THREE.Vector3() })); private f = roadFrame(); private p = [0, 0, 0]; private n = 0;
  constructor() {
    const many = (g: THREE.BufferGeometry, n: number): THREE.InstancedMesh => {
      g.setAttribute('iAt', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('iPaint', new THREE.InstancedBufferAttribute(new Float32Array(n * 4).map((_, k) => (k % 4 === 3 ? 1 : -1)), 4));
      this.made.push(g); const i = new THREE.InstancedMesh(g, this.mat, n); i.frustumCulled = false; i.visible = false; i.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.root.add(i); return i;
    };
    this.bag = many(pouch(), MOST + MANY + 1); this.hoop = many(hoop(), MOST); this.hoop.layers.set(1);
    const g = new THREE.PlaneGeometry(1, 1); this.made.push(g); this.glow = new THREE.InstancedMesh(g, GLOW(), MOST + MANY + 1); this.glow.frustumCulled = false; this.glow.visible = false; this.glow.renderOrder = 3; this.glow.layers.set(1); this.glow.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.root.add(this.glow);
  }
  private launch(x: number, y: number, z: number, pop: boolean): void { const f = this.flying.find((q) => q.u >= 1) ?? this.flying[0]!; f.from.set(x, y, z); f.u = 0; f.pop = pop; }
  clear(): void { this.sim = null; for (const f of this.flying) f.u = 1; }
  private hang(L: Leg, q: Charm, left: number): void {
    if (this.n >= MOST || left > FAR || left < -12) return;
    const i = this.n++, t = this.t + q.s, still = this.calm ? 0 : 1, f = L.at(q.s, this.f), up = smooth(FAR, FAR - 90, left), big = SIZE * clamp(left / 62, 1, 3.2) * up; // drawn larger far off, where it would be a dot
    L.place(q.s, q.d, LOW + 0.08 * Math.sin(t * 2.1) * still + (big - SIZE) * 0.3, this.p); T.set(this.p[0]!, this.p[1]!, this.p[2]!);
    Q.setFromEuler(E.set(0, -f.heading + 0.5 * Math.sin(t * 1.5) * still, 0.07 * Math.sin(t * 2.7) * still)); M.compose(T, Q, S.setScalar(big)); this.bag.setMatrixAt(i, M);
    this.glow.setMatrixAt(i, M); M.compose(T, Q.setFromEuler(E.set(0, -f.heading, 0)), S.setScalar(big * (1 + 0.04 * Math.sin(t * 4) * still))); this.hoop.setMatrixAt(i, M); for (const m of [this.bag, this.hoop]) (m.geometry.getAttribute('iAt') as THREE.BufferAttribute).setXYZW(i, q.s, q.d, 0, 0);
  }
  update(sim: Sim, you: CarModel, there: (leg: Leg, s: number) => boolean, dt: number): void {
    const c = sim.car, L = c.leg; this.t += dt; this.n = 0; if (this.sim !== sim) { this.clear(); this.sim = sim; }
    if (sim.time !== this.heard) { this.heard = sim.time; for (const e of sim.events) if (e.t === 'charm') { const q = charmsOf(L)[e.i]!; L.place(q.s, q.d, LOW, this.p); you.root.worldToLocal(T.set(this.p[0]!, this.p[1]!, this.p[2]!)); this.launch(T.x, T.y, T.z, false); } else if (e.t === 'gift') this.launch(e.side * 1.5, 1.9 - Math.abs(e.side) * 0.3, -7, true); }
    const mine = charmsOf(L); for (let i = 0; i < mine.length; i++) if (!((sim.charmed >> i) & 1)) this.hang(L, mine[i]!, mine[i]!.s - c.s);
    for (let k = 0; k < L.next.length; k++) { const N = L.next[k]!, far = charmsOf(N); for (let i = 0; i < far.length; i++) { const left = far[i]!.s + L.length - c.s; if (left < FAR && there(N, far[i]!.s)) this.hang(N, far[i]!, left); } }
    let bags = this.n;
    for (const fly of this.flying) if (fly.u < 1) { // over the bonnet and the roof, getting smaller, and in with whatever hangs from the mirror. One you've been given turns up in the air first.
      const t = (fly.u = Math.min(1, fly.u + dt / (fly.pop ? 0.82 : 0.5))), hold = fly.pop ? 0.34 : 0, u = clamp((t - hold) / (1 - hold), 0, 1), k = u * u * (3 - 2 * u), a = fly.from, in_ = fly.pop ? clamp(t / 0.2, 0, 1) : 1, size = SIZE * (1 - 0.9 * k) * (in_ < 1 ? in_ * (1.9 - 0.9 * in_) + 0.35 * Math.sin(in_ * Math.PI) : 1);
      T.set(a.x * (1 - k), a.y + Math.sin(u * Math.PI) * (fly.pop ? 1.15 : 0.9) + (you.tall - 0.45 - a.y) * k, a.z + (-0.1 - a.z) * k);
      M.compose(T, Q.setFromEuler(E.set(0, this.calm ? 0 : (fly.pop ? (1 - in_) * 4 : 0) + k * Math.PI * 2, 0)), S.setScalar(size)).premultiply((you.inside ?? you.root).matrixWorld); this.bag.setMatrixAt(bags, M); this.glow.setMatrixAt(bags, M); (this.bag.geometry.getAttribute('iAt') as THREE.BufferAttribute).setXYZW(bags++, c.s, c.d, 0, 0);
    }
    this.bag.count = this.glow.count = bags; this.bag.visible = this.glow.visible = bags > 0; this.hoop.count = this.n; this.hoop.visible = this.n > 0; if (!bags) return;
    if (this.n) this.hoop.instanceMatrix.needsUpdate = (this.hoop.geometry.getAttribute('iAt') as THREE.BufferAttribute).needsUpdate = true;
    this.bag.instanceMatrix.needsUpdate = this.glow.instanceMatrix.needsUpdate = true; (this.bag.geometry.getAttribute('iAt') as THREE.BufferAttribute).needsUpdate = true;
  }
  dispose(): void { for (const g of this.made) g.dispose(); this.bag.dispose(); this.hoop.dispose(); this.glow.dispose(); (this.glow.material as THREE.Material).dispose(); this.mat.dispose(); }
}
const M = new THREE.Matrix4(), T = new THREE.Vector3(), S = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler();
