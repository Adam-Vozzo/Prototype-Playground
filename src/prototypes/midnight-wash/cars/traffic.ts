import * as THREE from 'three';
import type { RoadFrame, Rgb, TrafficCar, TrafficKind } from '../core/types';
import { celMaterial, glowMaterial, shadowMaterial, shared } from '../paint/materials';
import type { TrafficModels } from './cars';
import { geometry, info, type Colours } from './load';

/** Each kind has one or two bodies, and `tint` picks. deko: a lorry somebody loves. tora: a farm's little lorry with cabbages and a dog. tofu: the tofu man. wagon: home from the sea. */
type Mesh = TrafficKind | 'deko' | 'tora' | 'tofu' | 'wagon';
const bodyOf = (kind: TrafficKind, tint: number): Mesh => (kind === 'truck' && tint % 4 === 3 ? 'deko' : kind === 'kei' && tint % 3 === 1 ? 'tora' : kind === 'van' && tint % 2 === 1 ? 'tofu' : kind === 'sedan' && tint % 3 === 2 ? 'wagon' : kind);
const MAX = 24, SHADOWS = 64, SIRENS = 8;
/** A patrol car's roof bar: x, y, z of the lamp that turns in its right half (BEAM in scripts/midnight-wash/cars/patrol.py), and how many times a second it goes round. Two lamps, half a turn apart, pass you 2.3 times a second: under three, which is as fast as anything may flash. */
const BEACON = [0.39, 1.5, 0.31] as const, TURN = 1.15;
/** Metres from you beyond which a car isn't drawn in the wet road's mirror: there it's under two pixels tall. */
const MIRRORED = 110;
/** Metres from the camera past which a plainer mesh does; a little apart, so nobody flickers between the two. */
const PLAIN = 42, FINE = 38;
const COMMON: Rgb[] = [[0.78, 0.78, 0.74], [0.1, 0.115, 0.16], [0.44, 0.5, 0.56], [0.5, 0.09, 0.08], [0.12, 0.22, 0.44], [0.7, 0.62, 0.44], [0.16, 0.34, 0.29], [0.62, 0.66, 0.7]];
const PAINT: Partial<Record<Mesh, Rgb[]>> = {
  kei: [[0.82, 0.8, 0.72], [0.62, 0.78, 0.74], [0.86, 0.62, 0.6], [0.55, 0.1, 0.08], [0.5, 0.64, 0.8], [0.84, 0.74, 0.44], [0.24, 0.42, 0.34], [0.7, 0.72, 0.75]],
  van: [[0.8, 0.8, 0.76], [0.74, 0.76, 0.78], [0.3, 0.42, 0.52], [0.8, 0.78, 0.7], [0.12, 0.2, 0.36], [0.66, 0.6, 0.46], [0.2, 0.36, 0.3], [0.82, 0.82, 0.8]],
  taxi: [[0.92, 0.6, 0.06], [0.05, 0.055, 0.08], [0.16, 0.46, 0.3], [0.92, 0.6, 0.06], [0.72, 0.24, 0.05], [0.92, 0.6, 0.06], [0.16, 0.46, 0.3], [0.05, 0.055, 0.08]],
  truck: [[0.8, 0.8, 0.76], [0.74, 0.72, 0.62], [0.52, 0.62, 0.72], [0.82, 0.8, 0.74], [0.8, 0.8, 0.76], [0.8, 0.7, 0.42], [0.5, 0.64, 0.56], [0.8, 0.8, 0.78]],
  tora: [[0.78, 0.8, 0.78], [0.42, 0.56, 0.66], [0.72, 0.76, 0.68]],
  tofu: [[0.86, 0.84, 0.76], [0.8, 0.82, 0.8]],
  wagon: [[0.2, 0.36, 0.34], [0.62, 0.52, 0.34], [0.66, 0.24, 0.14]],
  deko: [[0.62, 0.07, 0.09], [0.06, 0.34, 0.36]],
  bus: [[0.84, 0.83, 0.78], [0.78, 0.8, 0.82], [0.84, 0.8, 0.66], [0.84, 0.83, 0.78]],
  police: [[0.86, 0.87, 0.86]],
};
// Second colours, painted so the first doesn't tint them.
/** Whoever's inside is painted on the glass, dimmed as if behind it. */
const INSIDE: Colours = { skin: [0.4, 0.25, 0.19], hand: [0.4, 0.25, 0.19], hair: [0.035, 0.03, 0.05], shirt: [0.2, 0.23, 0.3], collar: [0.42, 0.42, 0.42], lace: [0.5, 0.5, 0.54], hat: [0.04, 0.06, 0.16] };
const EXTRA: Partial<Record<Mesh, Colours>> = {
  kei: { shirt: [0.36, 0.22, 0.3] }, sedan: { curtain: [0.22, 0.17, 0.2] }, wagon: { accent: [0.6, 0.3, 0.08], shirt: [0.16, 0.34, 0.4] }, van: { shirt: [0.42, 0.12, 0.1] }, tofu: { shirt: [0.5, 0.5, 0.5], lace: [0.42, 0.42, 0.44] }, tora: { hat: [0.32, 0.36, 0.2], shirt: [0.24, 0.3, 0.42] },
  taxi: { paint2: [0.86, 0.84, 0.76, 9], hand: [0.6, 0.6, 0.6], shirt: [0.06, 0.08, 0.16] }, police: { paint2: [0.008, 0.008, 0.014], shirt: [0.2, 0.3, 0.44], hat: [0.03, 0.05, 0.14], lace: [0.34, 0.37, 0.44] }, bus: { paint2: [0.16, 0.12, 0.42, 9], stripe2: [0.85, 0.42, 0.22, 9], curtain: [0.34, 0.1, 0.14, 9], accent: [0.42, 0.12, 0.08] },
};
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(1, 1, 1), T = new THREE.Vector3(), W = new THREE.Vector3();

const FAR = Object.fromEntries(['kei', 'tora', 'sedan', 'wagon', 'van', 'tofu', 'taxi', 'truck', 'deko', 'bus', 'police'].map((k) => [k, `${k}.far`])) as Record<Mesh, string>;

const NONE = { head: [0.6, 0.65, -2.2], tail: [0.6, 0.78, 2.3] };
export const lampsOf = (kind: TrafficKind, tint: number): { head: readonly number[]; tail: readonly number[] } => info(bodyOf(kind, tint)) ?? NONE;
interface Lot { mesh: THREE.InstancedMesh; at: THREE.InstancedBufferAttribute; paint: THREE.InstancedBufferAttribute; n: number; /** How many of them, the first, are near enough to be seen in the wet road. */ near: number }

/** Traffic: one draw per kind that's about, another for those a long way off, and one for all their shadows. Meshes are made the first time a kind turns up. */
export class Traffic implements TrafficModels {
  readonly root = new THREE.Group();
  private lots = new Map<string, Lot>(); private plain = new Set<number>(); private from = new THREE.Vector3(); private mat = celMaterial(true); private gmat = glowMaterial(); private smat = shadowMaterial();
  calm = false; /** How far each patrol car's nose dips, and how fast it was going. */ private sprung = new Map<number, [dip: number, speed: number]>(); private turn = 0; /** The light on the road is this one's: the cars across the barrier and in the rest area have traffic of their own. */ private mine = false; private ray = new THREE.Vector3(); private wide = new Float32Array(SIRENS * 2);
  private halo: THREE.Mesh<THREE.InstancedBufferGeometry>; private lamp = new THREE.InstancedBufferAttribute(new Float32Array(SIRENS * 3), 3); private tone = new THREE.InstancedBufferAttribute(new Float32Array(SIRENS * 3), 3);
  private dark: THREE.InstancedMesh; private P = [0, 0, 0]; private f = {} as RoadFrame;

  constructor() {
    this.dark = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.smat, SHADOWS); this.dark.frustumCulled = false; this.dark.renderOrder = 1; this.dark.count = 0;
    this.dark.onBeforeRender = (_r, _s, camera): void => { if (shared.uMirror.value < 1.5) this.from.setFromMatrixPosition(camera.matrixWorld); }; // where it was seen from, for the next frame
    // Police with the siren on: in each half of the bar a lamp, hottest as it comes round to you, and a wide bloom that comes and goes with it. What they throw on the road is sweeps() in LIGHT.
    const g = new THREE.InstancedBufferGeometry(), size = this.wide; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aAt', this.lamp); g.setAttribute('aColor', this.tone); g.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 2));
    this.halo = new THREE.Mesh(g, this.gmat); this.halo.frustumCulled = false; this.halo.visible = false; this.halo.renderOrder = 6;
    this.root.add(this.dark, this.halo);
  }
  readonly lamps = lampsOf;
  stock(): void { for (const k of Object.keys(FAR) as Mesh[]) for (const far of [false, true]) this.lot(k, far).mesh.visible = false; }
  private lot(kind: Mesh, far: boolean): Lot {
    const key = far ? FAR[kind] : kind; let l = this.lots.get(key);
    if (!l) {
      const g = geometry(info(kind) ? kind : 'sedan', far ? ['far', 'farone'] : ['body', 'one'], { ...INSIDE, ...EXTRA[kind] }), four = (): THREE.InstancedBufferAttribute => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; };
      l = { mesh: new THREE.InstancedMesh(g, this.mat, MAX), at: four(), paint: four(), n: 0, near: 0 };
      const me = l; l.mesh.onBeforeRender = () => { me.mesh.count = shared.uMirror.value > 1.5 ? me.near : me.n; };
      g.setAttribute('iAt', l.at); g.setAttribute('iPaint', l.paint); l.mesh.frustumCulled = false; l.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.lots.set(key, l); this.root.add(l.mesh);
    }
    return l;
  }
  /** The roof bar of a patrol car with its siren on, posed by Q and T. The nearest one also lights the road, the walls and everybody's bodywork. */
  private beacons(n: number, nearest: boolean): number {
    const a = this.turn, lit = shared.uElectric.value, day = (0.45 + 0.55 * lit) / Math.max(0.05, lit), V = this.ray, L = shared.uSiren.value;
    for (let side = 1; side > -2; side -= 2) {
      V.set(Math.sin(a), 0, -Math.cos(a) * side).applyQuaternion(Q); if (nearest) { if (side > 0) { L.x = V.x; L.y = V.z; } else { L.z = V.x; L.w = V.z; } } const rx = V.x, rz = V.z;
      V.set(BEACON[0] * side, BEACON[1], BEACON[2]).applyQuaternion(Q).add(T); const ex = this.from.x - V.x, ey = this.from.y - V.y, ez = this.from.z - V.z, d = Math.hypot(ex, ey, ez) || 1, at = Math.max(0, (rx * ex + rz * ez) / (Math.hypot(ex, ez) || 1)), hot = this.calm ? 0.45 : at ** 5, out = Math.min(0.35, d * 0.1) / d;
      for (let wide = 0; wide < 2; wide++) { this.wide[n * 2] = wide ? Math.min(2.3 + d * 0.035, d * 0.3) : Math.min(0.55 + d * 0.014, d * 0.13); /* bigger from far off: it's what you look for in the mirror. Within a few metres of the lens it shrinks and dims, so a patrol car at your door doesn't wash over the picture. `from` is the last picture drawn: run the game without drawing and it's sized for far too far away */ const k = (wide ? 0.05 + 0.5 * hot : 0.5 + 2.6 * hot) * day * Math.min(1, Math.max(0.15, (d - 1.5) / 6)); this.lamp.setXYZ(n, V.x + ex * out, V.y + ey * out, V.z + ez * out); this.tone.setXYZ(n++, k, k * (wide ? 0.05 : 0.1), k * (wide ? 0.08 : 0.06)); }
    }
    return n;
  }
  /** −1 nose up … 1 nose down: a patrol car on its springs. */
  private dip(t: TrafficCar, dt: number): number {
    let q = this.sprung.get(t.id); if (!q) { if (this.sprung.size > 40) this.sprung.clear(); this.sprung.set(t.id, (q = [0, t.speed])); }
    if (dt > 0) { const want = Math.max(t.braking ? 0.45 : -1, Math.min(1, (q[1] - t.speed) / dt / 9)); q[0] += (want - q[0]) * Math.min(1, dt * 6); q[1] = t.speed; } return q[0];
  }
  update(list: TrafficCar[], dt: number, eye?: THREE.Vector3): void {
    const P = this.P, B = shared.uBeacon.value; let shadows = 0, sirens = 0, best = 1e9; this.turn = this.calm ? Math.PI / 2 : (shared.uTime.value * TURN % 1) * 2 * Math.PI; for (const l of this.lots.values()) l.n = l.near = 0;
    for (let pass = 0; pass < 2; pass++) for (const t of list) { // the near ones first
      const kind = bodyOf(t.kind, t.tint), back = t.dir < 0, f = t.leg.at(t.s, this.f);
      if ((!eye || Math.hypot(f.x - eye.x, f.z - eye.z) < MIRRORED ? 0 : 1) !== pass) continue; const off = Math.hypot(f.x - this.from.x, f.z - this.from.z) - t.length * 0.4, far = off > (this.plain.has(t.id) ? FINE : PLAIN); if (far) this.plain.add(t.id); else this.plain.delete(t.id);
      const l = this.lot(kind, far); if (l.n >= MAX) continue;
      t.leg.place(t.s, t.d, 0, P);
      E.set(Math.atan(f.slope) * (back ? -1 : 1), -(f.heading + t.yaw) + (back ? Math.PI : 0), back ? f.bank : -f.bank, 'YXZ'); Q.setFromEuler(E); T.set(P[0]!, P[1]!, P[2]!);
      l.mesh.setMatrixAt(l.n, M.compose(T, Q, S));
      const c = (PAINT[kind] ?? COMMON), p = c[(kind === 'deko' ? t.tint >> 2 : t.tint) % c.length]!, still = Math.abs(t.speed) < 0.1 && !t.hurt;
      l.at.setXYZW(l.n, t.s, t.d, (t.braking ? 1 : 0) + (t.siren ? 2 : 0), t.hurt ? 2 : t.blinker); l.paint.setXYZW(l.n, p[0], p[1], p[2], (still ? 0 : (t.flash ?? 0) > 0 ? 2 : 1) + (t.kind === 'police' ? 0.25 + 0.2 * this.dip(t, dt) : 0)); l.n++; if (!pass) l.near = l.n;
      if (t.siren && sirens < SIRENS - 3) { const near = off < best; if (near) { best = off; shared.uSirenAt.value.set(0, BEACON[1], BEACON[2]).applyQuaternion(Q).add(T); } sirens = this.beacons(sirens, near); }
      if (shadows < SHADOWS) { T.y += 0.03; this.dark.setMatrixAt(shadows++, M.compose(T, Q, W.set(t.width + 0.7, 1, t.length + 0.7))); }
    }
    if (sirens || this.mine) { this.mine = sirens > 0 || B.x > 0.01; B.set(this.mine ? B.x + ((sirens ? 1 : 0) - B.x) * Math.min(1, dt * 7) : 0, this.turn, this.calm ? 1 : 0); }
    if (this.plain.size > 400) this.plain.clear();
    for (const l of this.lots.values()) { l.mesh.visible = l.n > 0; if (!l.n) continue; l.mesh.count = l.n; l.mesh.instanceMatrix.needsUpdate = l.at.needsUpdate = l.paint.needsUpdate = true; }
    this.halo.visible = sirens > 0; this.halo.geometry.instanceCount = sirens; if (sirens) this.lamp.needsUpdate = this.tone.needsUpdate = this.halo.geometry.getAttribute('aSize').needsUpdate = true;
    this.dark.visible = shadows > 0; this.dark.count = shadows; this.dark.instanceMatrix.needsUpdate = true;
  }
  dispose(): void { if (this.mine) shared.uBeacon.value.x = 0; for (const l of this.lots.values()) { l.mesh.geometry.dispose(); l.mesh.dispose(); } this.lots.clear(); this.dark.geometry.dispose(); this.dark.dispose(); this.halo.geometry.dispose(); this.gmat.dispose(); this.mat.dispose(); this.smat.dispose(); }
}
