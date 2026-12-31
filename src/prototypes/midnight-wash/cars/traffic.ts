import * as THREE from 'three';
import type { RoadFrame, Rgb, TrafficCar, TrafficKind } from '../core/types';
import { celMaterial, shadowMaterial } from '../paint/materials';
import type { TrafficModels } from './cars';
import { geometry, info, type Colours } from './load';

/** 'deko' is a lorry somebody loves: one truck in four. */
type Mesh = TrafficKind | 'deko';
const MAX = 24, SHADOWS = 64;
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

interface Lot { mesh: THREE.InstancedMesh; at: THREE.InstancedBufferAttribute; paint: THREE.InstancedBufferAttribute; n: number }

/** Traffic: one draw per kind that's about, and one for all their shadows. Meshes are made the first time a kind turns up. */
export class Traffic implements TrafficModels {
  readonly root = new THREE.Group();
  private lots = new Map<Mesh, Lot>(); private mat = celMaterial(true); private smat = shadowMaterial();
  private dark: THREE.InstancedMesh; private P = [0, 0, 0]; private f = {} as RoadFrame; private t = 0;

  constructor() {
    this.dark = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.smat, SHADOWS); this.dark.frustumCulled = false; this.dark.renderOrder = 1; this.dark.count = 0;
    this.root.add(this.dark);
  }
  private lot(kind: Mesh): Lot {
    let l = this.lots.get(kind);
    if (!l) {
      const g = geometry(info(kind) ? kind : 'sedan', ['body', 'one'], EXTRA[kind]), four = (): THREE.InstancedBufferAttribute => { const a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4); a.setUsage(THREE.DynamicDrawUsage); return a; };
      l = { mesh: new THREE.InstancedMesh(g, this.mat, MAX), at: four(), paint: four(), n: 0 };
      g.setAttribute('iAt', l.at); g.setAttribute('iPaint', l.paint); l.mesh.frustumCulled = false; l.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.lots.set(kind, l); this.root.add(l.mesh);
    }
    return l;
  }
  update(list: TrafficCar[], dt: number): void {
    const P = this.P; let shadows = 0; this.t += dt; for (const l of this.lots.values()) l.n = 0;
    for (const t of list) {
      const kind: Mesh = t.kind === 'truck' && t.tint % 4 === 3 ? 'deko' : t.kind, l = this.lot(kind); if (l.n >= MAX) continue;
      const f = t.leg.at(t.s, this.f), back = t.dir < 0; t.leg.place(t.s, t.d, 0, P);
      E.set(Math.atan(f.slope) * (back ? -1 : 1), -(f.heading + t.yaw) + (back ? Math.PI : 0), back ? f.bank : -f.bank, 'YXZ'); Q.setFromEuler(E); T.set(P[0]!, P[1]!, P[2]!);
      l.mesh.setMatrixAt(l.n, M.compose(T, Q, S));
      const c = (PAINT[kind] ?? COMMON), p = c[(kind === 'deko' ? t.tint >> 2 : t.tint) % c.length]!, still = Math.abs(t.speed) < 0.1 && !t.hurt, siren = t.siren && (this.t * 3.2) % 1 < 0.5;
      l.at.setXYZW(l.n, t.s, t.d, t.braking || siren ? 1 : 0, t.hurt ? 2 : t.blinker); l.paint.setXYZW(l.n, p[0], p[1], p[2], still ? 0 : (t.flash ?? 0) > 0 ? 2 : 1); l.n++;
      if (shadows < SHADOWS) { T.y += 0.03; this.dark.setMatrixAt(shadows++, M.compose(T, Q, W.set(t.width + 0.7, 1, t.length + 0.7))); }
    }
    for (const l of this.lots.values()) { l.mesh.visible = l.n > 0; if (!l.n) continue; l.mesh.count = l.n; l.mesh.instanceMatrix.needsUpdate = l.at.needsUpdate = l.paint.needsUpdate = true; }
    this.dark.visible = shadows > 0; this.dark.count = shadows; this.dark.instanceMatrix.needsUpdate = true;
  }
  dispose(): void { for (const l of this.lots.values()) { l.mesh.geometry.dispose(); l.mesh.dispose(); } this.lots.clear(); this.dark.geometry.dispose(); this.dark.dispose(); this.mat.dispose(); this.smat.dispose(); }
}
