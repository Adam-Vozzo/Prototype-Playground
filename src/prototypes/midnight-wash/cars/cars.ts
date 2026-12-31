import * as THREE from 'three';
import type { CarId, CarState, Rgb, TrafficCar, TrafficKind } from '../core/types';
import { celMaterial } from '../paint/materials';
import { K, Mesher } from '../paint/mesher';

/** Colours someone can order a car in. */
export interface CarLook { id: CarId; paint?: Rgb; /** Decal set, e.g. a rival's crew. */ crew?: string }

/** A car you can put on the road. Its origin is on the tarmac between the axles, nose towards -Z. */
export interface CarModel {
  readonly root: THREE.Object3D;
  /** Pose and light it from the sim. `at` = [s, d] for the street lamps. */
  update(c: CarState, dt: number): void;
  /** Points in the car's own space: tail lamps, headlamps, exhaust, tyre contact patches. For glows, smoke and skids. */
  readonly points: { tail: THREE.Vector3[]; head: THREE.Vector3[]; exhaust: THREE.Vector3[]; tyres: THREE.Vector3[] };
  dispose(): void;
}
/** Everything on the road that isn't you or a rival. */
export interface TrafficModels { readonly root: THREE.Object3D; update(list: TrafficCar[], dt: number): void; dispose(): void }

function greyCar(paint: Rgb, w: number, h: number, l: number): THREE.BufferGeometry {
  const m = new Mesher(new THREE.Vector3());
  m.use({ color: paint, kind: K.METAL }).box(0, 0.25, 0, 0, w, h * 0.42, l);
  m.use({ color: [0.06, 0.08, 0.12], kind: K.GLASS }).box(0, 0.25 + h * 0.42, 0.25, 0, w * 0.82, h * 0.36, l * 0.45);
  m.use({ color: [1, 0.08, 0.05], glow: 0.8 }); for (const x of [-1, 1]) m.box(x * w * 0.36, 0.6, l / 2, 0, w * 0.2, 0.14, 0.06);
  m.use({ color: [1, 0.95, 0.8], glow: 0.8 }); for (const x of [-1, 1]) m.box(x * w * 0.36, 0.55, -l / 2, 0, w * 0.18, 0.16, 0.06);
  return m.build();
}

/** Loads whatever the models need. Awaited once before the title shows. */
export async function loadCars(): Promise<void> {}

export function makeCar(look: CarLook): CarModel {
  const mat = celMaterial(), geo = greyCar(look.paint ?? [0.85, 0.85, 0.8], 1.76, 1.25, 4.3), root = new THREE.Group(), body = new THREE.Mesh(geo, mat);
  root.add(body);
  const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
  return {
    root,
    points: { tail: [V(-0.63, 0.67, 2.2), V(0.63, 0.67, 2.2)], head: [V(-0.63, 0.63, -2.2), V(0.63, 0.63, -2.2)], exhaust: [V(0.5, 0.3, 2.2)], tyres: [V(-0.75, 0, -1.3), V(0.75, 0, -1.3), V(-0.75, 0, 1.3), V(0.75, 0, 1.3)] },
    update(c) { mat.uniforms.uAt.value.set(c.s, c.d, 0); body.rotation.set(c.ax * 0.004, 0, c.ay * 0.004); },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}

const TINTS: Rgb[] = [[0.8, 0.8, 0.78], [0.12, 0.13, 0.16], [0.5, 0.55, 0.6], [0.55, 0.12, 0.1], [0.16, 0.25, 0.45], [0.75, 0.68, 0.5], [0.2, 0.38, 0.32], [0.9, 0.7, 0.2]];
export function makeTraffic(): TrafficModels {
  const root = new THREE.Group(), live = new Map<number, { mesh: THREE.Mesh; mat: ReturnType<typeof celMaterial> }>(), P = [0, 0, 0];
  const tall: Record<TrafficKind, number> = { kei: 1.6, sedan: 1.35, van: 1.9, taxi: 1.45, truck: 3, bus: 3.1, police: 1.4 };
  return {
    root,
    update(list) {
      const ids = new Set(list.map((t) => t.id));
      for (const [id, v] of live) if (!ids.has(id)) { root.remove(v.mesh); v.mesh.geometry.dispose(); v.mat.dispose(); live.delete(id); }
      for (const t of list) {
        let v = live.get(t.id);
        if (!v) { const mat = celMaterial(); v = { mat, mesh: new THREE.Mesh(greyCar(TINTS[t.tint]!, t.width, tall[t.kind], t.length), mat) }; live.set(t.id, v); root.add(v.mesh); }
        const f = t.leg.at(t.s); t.leg.place(t.s, t.d, 0, P); v.mesh.position.set(P[0]!, P[1]!, P[2]!);
        v.mesh.rotation.set(0, -(f.heading + t.yaw) + (t.dir < 0 ? Math.PI : 0), 0); v.mat.uniforms.uAt.value.set(t.s, t.d, 0);
      }
    },
    dispose() { for (const v of live.values()) { v.mesh.geometry.dispose(); v.mat.dispose(); } live.clear(); },
  };
}
