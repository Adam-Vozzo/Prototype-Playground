/**
 * A jointed character drawn in one call. Parts are rigid, as they were on old hardware; each is a Shape hung on a
 * named node, and nodes are ordinary Object3Ds you rotate. Other objects (hats, tools) can be parented to a node too.
 *
 *   const model = rigModel({ body: { at: [0, 0.8, 0], shape: body }, head: { parent: 'body', at: [0, 0.5, 0], shape: head } });
 *   const rig = new Rig(model, stage);     // cheap: geometry is shared between instances
 *   rig.node.head.rotation.y = 0.4;
 *   rig.flash(1);  rig.update(dt);
 */
import * as THREE from 'three';
import { makeLofi, MAX_PARTS } from './material';
import type { Shape, V3 } from './mesh';
import { Shape as S } from './mesh';
import type { Stage } from './stage';

export interface PartDef {
  parent?: string;
  at?: V3;
  rot?: V3;
  shape?: Shape;
}
export interface RigModel<K extends string = string> {
  names: K[];
  parts: Record<K, PartDef>;
  geometry: THREE.BufferGeometry;
}

export function rigModel<K extends string>(parts: Record<K, PartDef>): RigModel<K> {
  const names = Object.keys(parts) as K[];
  if (names.length > MAX_PARTS) throw new Error(`Rig has ${names.length} parts; the limit is ${MAX_PARTS}`);
  const all = new S();
  names.forEach((n, i) => {
    const shape = parts[n].shape;
    if (shape) all.add(shape, {}, i);
  });
  return { names, parts, geometry: all.build() };
}

const inv = new THREE.Matrix4();
const m = new THREE.Matrix4();

export class Rig<K extends string = string> {
  /** Add this to the scene and move it. */
  readonly object = new THREE.Group();
  readonly node: Record<K, THREE.Object3D>;
  /** The rest pose, to animate around. */
  readonly rest: Record<K, { p: THREE.Vector3; r: THREE.Euler }>;
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private flashV = 0;
  /** Colour of the hit flash. */
  readonly flashColor = new THREE.Vector3(1, 1, 0.94);

  constructor(
    readonly model: RigModel<K>,
    stage: Stage,
  ) {
    this.node = {} as Record<K, THREE.Object3D>;
    this.rest = {} as Record<K, { p: THREE.Vector3; r: THREE.Euler }>;
    for (const n of model.names) {
      const d = model.parts[n];
      const o = new THREE.Object3D();
      o.position.set(...(d.at ?? [0, 0, 0]));
      o.rotation.set(...(d.rot ?? [0, 0, 0]));
      this.node[n] = o;
      this.rest[n] = { p: o.position.clone(), r: o.rotation.clone() };
      const parent = d.parent as K | undefined;
      if (parent && !this.node[parent]) throw new Error(`Rig part ${n} is listed before its parent ${parent}`);
      (parent ? this.node[parent] : this.object).add(o);
    }
    this.mesh = new THREE.Mesh(model.geometry, makeLofi(stage.world, { rig: true }));
    this.mesh.frustumCulled = false;
    this.object.add(this.mesh);
  }

  /** Put every node back to its rest pose. Call at the start of pose(). */
  reset(): void {
    for (const n of this.model.names) {
      const o = this.node[n];
      o.position.copy(this.rest[n].p);
      o.rotation.copy(this.rest[n].r);
      o.scale.set(1, 1, 1);
    }
  }

  /** Solid white, fading fast. 0–1. */
  flash(v = 1): void {
    this.flashV = Math.max(this.flashV, v);
  }
  /** Colour wash for statuses: strength 0–1. */
  tint(r: number, g: number, b: number, strength: number): void {
    this.mesh.material.uniforms.uTint.value.set(r, g, b, strength);
  }
  /** 0 solid – 1 dissolved. */
  gone(v: number): void {
    this.mesh.material.uniforms.uGone.value = v;
  }

  update(dt: number): void {
    this.object.updateWorldMatrix(true, true);
    inv.copy(this.object.matrixWorld).invert();
    const u = this.mesh.material.uniforms.uParts.value as THREE.Vector4[];
    this.model.names.forEach((n, i) => {
      const e = m.multiplyMatrices(inv, this.node[n].matrixWorld).elements;
      u[i * 3].set(e[0], e[4], e[8], e[12]);
      u[i * 3 + 1].set(e[1], e[5], e[9], e[13]);
      u[i * 3 + 2].set(e[2], e[6], e[10], e[14]);
    });
    this.flashV = Math.max(0, this.flashV - dt / 0.11);
    const f = this.mesh.material.uniforms.uFlash.value as THREE.Vector4;
    f.set(this.flashColor.x, this.flashColor.y, this.flashColor.z, this.flashV > 0.35 ? 0.92 : this.flashV * 1.4);
  }

  /** The geometry belongs to the model and is shared, so only the material goes. */
  dispose(): void {
    this.object.removeFromParent();
    this.mesh.material.dispose();
  }
}
