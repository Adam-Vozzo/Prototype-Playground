import * as THREE from 'three';
import type { RoadFrame, Rgb, TrafficCar, TrafficKind } from '../core/types';
import { celMaterial, glowMaterial, shadowMaterial, shared } from '../paint/materials';
import type { TrafficModels } from './cars';
import { geometry, info, type Colours } from './load';

/** 'deko' is a lorry somebody loves: one truck in four. */
type Mesh = TrafficKind | 'deko';
const MAX = 24, SHADOWS = 64, SIRENS = 8;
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
  deko: [[0.62, 0.07, 0.09], [0.06, 0.34, 0.36]],
  bus: [[0.84, 0.83, 0.78], [0.78, 0.8, 0.82], [0.84, 0.8, 0.66], [0.84, 0.83, 0.78]],
  police: [[0.86, 0.87, 0.86]],
};
// Second colours, painted so the first doesn't tint them.
const EXTRA: Partial<Record<Mesh, Colours>> = {
  taxi: { paint2: [0.86, 0.84, 0.76, 9] }, police: { paint2: [0.02, 0.022, 0.035, 3] }, bus: { paint2: [0.16, 0.12, 0.42, 9], stripe2: [0.85, 0.42, 0.22, 9], curtain: [0.34, 0.1, 0.14, 9] },
};
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(1, 1, 1), T = new THREE.Vector3(), W = new THREE.Vector3();

const FAR = Object.fromEntries(['kei', 'sedan', 'van', 'taxi', 'truck', 'bus', 'police', 'deko'].map((k) => [k, `${k}.far`])) as Record<Mesh, string>;

interface Lot { mesh: THREE.InstancedMesh; at: THREE.InstancedBufferAttribute; paint: THREE.InstancedBufferAttribute; n: number; /** How many of them, the first, are near enough to be seen in the wet road. */ near: number }

/** Traffic: one draw per kind that's about, another for those a long way off, and one for all their shadows. Meshes are made the first time a kind turns up. */
export class Traffic implements TrafficModels {
  readonly root = new THREE.Group();
  private lots = new Map<string, Lot>(); private plain = new Set<number>(); private from = new THREE.Vector3(); private mat = celMaterial(true); private gmat = glowMaterial(); private smat = shadowMaterial();
  private halo: THREE.Mesh<THREE.InstancedBufferGeometry>; private lamp = new THREE.InstancedBufferAttribute(new Float32Array(SIRENS * 6), 3); private tone = new THREE.InstancedBufferAttribute(new Float32Array(SIRENS * 6), 3);
  private dark: THREE.InstancedMesh; private P = [0, 0, 0]; private f = {} as RoadFrame;

  constructor() {
    this.dark = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.smat, SHADOWS); this.dark.frustumCulled = false; this.dark.renderOrder = 1; this.dark.count = 0;
    this.dark.onBeforeRender = (_r, _s, camera): void => { if (shared.uMirror.value < 1.5) this.from.setFromMatrixPosition(camera.matrixWorld); }; // where it was seen from, for the next frame
    // Police with the siren on: red thrown about by whichever half of the bar is lit (celMaterial, part 10), and more of it on the road.
    const g = new THREE.InstancedBufferGeometry(), size = new Float32Array(SIRENS * 2); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    for (let i = 0; i < SIRENS; i++) size[i * 2] = i % 2 ? 1.9 : 0.75;
    g.setAttribute('aAt', this.lamp); g.setAttribute('aColor', this.tone); g.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 2));
    this.halo = new THREE.Mesh(g, this.gmat); this.halo.frustumCulled = false; this.halo.visible = false; this.halo.renderOrder = 6;
    this.root.add(this.dark, this.halo);
  }
  private lot(kind: Mesh, far: boolean): Lot {
    const key = far ? FAR[kind] : kind; let l = this.lots.get(key);
    if (!l) {
      const g = geometry(info(kind) ? kind : 'sedan', far ? ['far', 'farone'] : ['body', 'one'], EXTRA[kind]), four = (): THREE.InstancedBufferAttribute => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; };
      l = { mesh: new THREE.InstancedMesh(g, this.mat, MAX), at: four(), paint: four(), n: 0, near: 0 };
      const me = l; l.mesh.onBeforeRender = () => { me.mesh.count = shared.uMirror.value > 1.5 ? me.near : me.n; };
      g.setAttribute('iAt', l.at); g.setAttribute('iPaint', l.paint); l.mesh.frustumCulled = false; l.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.lots.set(key, l); this.root.add(l.mesh);
    }
    return l;
  }
  update(list: TrafficCar[], _dt: number, eye?: THREE.Vector3): void {
    const P = this.P; let shadows = 0, sirens = 0; const right = (shared.uTime.value * 1.6) % 1 >= 0.5 ? 1 : -1; for (const l of this.lots.values()) l.n = l.near = 0;
    for (let pass = 0; pass < 2; pass++) for (const t of list) { // the near ones first
      const kind: Mesh = t.kind === 'truck' && t.tint % 4 === 3 ? 'deko' : t.kind, back = t.dir < 0, f = t.leg.at(t.s, this.f);
      if ((!eye || Math.hypot(f.x - eye.x, f.z - eye.z) < MIRRORED ? 0 : 1) !== pass) continue; const off = Math.hypot(f.x - this.from.x, f.z - this.from.z) - t.length * 0.4, far = off > (this.plain.has(t.id) ? FINE : PLAIN); if (far) this.plain.add(t.id); else this.plain.delete(t.id);
      const l = this.lot(kind, far); if (l.n >= MAX) continue;
      t.leg.place(t.s, t.d, 0, P);
      E.set(Math.atan(f.slope) * (back ? -1 : 1), -(f.heading + t.yaw) + (back ? Math.PI : 0), back ? f.bank : -f.bank, 'YXZ'); Q.setFromEuler(E); T.set(P[0]!, P[1]!, P[2]!);
      l.mesh.setMatrixAt(l.n, M.compose(T, Q, S));
      const c = (PAINT[kind] ?? COMMON), p = c[(kind === 'deko' ? t.tint >> 2 : t.tint) % c.length]!, still = Math.abs(t.speed) < 0.1 && !t.hurt;
      l.at.setXYZW(l.n, t.s, t.d, (t.braking ? 1 : 0) + (t.siren ? 2 : 0), t.hurt ? 2 : t.blinker); l.paint.setXYZW(l.n, p[0], p[1], p[2], still ? 0 : (t.flash ?? 0) > 0 ? 2 : 1); l.n++; if (!pass) l.near = l.n;
      if (t.siren && sirens < SIRENS - 1) { // a hot lamp, then a wide faint wash low down beside the car
        t.leg.place(t.s, t.d + right * t.dir * 0.36, 1.5, P); this.lamp.setXYZ(sirens, P[0]!, P[1]!, P[2]!); this.tone.setXYZ(sirens++, 2.6, 0.16, 0.1);
        t.leg.place(t.s, t.d + right * t.dir * 1.2, 0.7, P); this.lamp.setXYZ(sirens, P[0]!, P[1]!, P[2]!); this.tone.setXYZ(sirens++, 0.5, 0.03, 0.05);
      }
      if (shadows < SHADOWS) { T.y += 0.03; this.dark.setMatrixAt(shadows++, M.compose(T, Q, W.set(t.width + 0.7, 1, t.length + 0.7))); }
    }
    if (this.plain.size > 400) this.plain.clear();
    for (const l of this.lots.values()) { l.mesh.visible = l.n > 0; if (!l.n) continue; l.mesh.count = l.n; l.mesh.instanceMatrix.needsUpdate = l.at.needsUpdate = l.paint.needsUpdate = true; }
    this.halo.visible = sirens > 0; this.halo.geometry.instanceCount = sirens; if (sirens) this.lamp.needsUpdate = this.tone.needsUpdate = true;
    this.dark.visible = shadows > 0; this.dark.count = shadows; this.dark.instanceMatrix.needsUpdate = true;
  }
  dispose(): void { for (const l of this.lots.values()) { l.mesh.geometry.dispose(); l.mesh.dispose(); } this.lots.clear(); this.dark.geometry.dispose(); this.dark.dispose(); this.halo.geometry.dispose(); this.gmat.dispose(); this.mat.dispose(); this.smat.dispose(); }
}
