import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const tau = Math.PI * 2;
export const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
export const ink = 0x24133e;
export function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}

type Paint = number | T.Material;
export function mesh(parent: T.Object3D, geo: T.BufferGeometry, paint: Paint, x = 0, y = 0, z = 0) {
  const mat =
    typeof paint === 'number'
      ? new T.MeshPhongMaterial({ color: paint, shininess: 24, specular: 0x222039 })
      : paint;
  const obj = new T.Mesh(geo, mat);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}

export function ball(g: T.Object3D, c: Paint, x: number, y: number, z: number, w: number, h = w, d = w, n = 12) {
  const m = mesh(g, new T.SphereGeometry(1, n, Math.max(5, n / 2)), c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}

export function box(
  g: T.Object3D,
  c: Paint,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0,
) {
  return mesh(g, r ? new RoundedBoxGeometry(w, h, d, 3, r) : new T.BoxGeometry(w, h, d), c, x, y, z);
}

export function rod(g: T.Object3D, c: Paint, a: T.Vector3, b: T.Vector3, r: number, end = r, n = 8) {
  const dir = b.clone().sub(a);
  const m = mesh(g, new T.CylinderGeometry(end, r, dir.length(), n), c);
  m.position.lerpVectors(a, b, 0.5);
  m.quaternion.setFromUnitVectors(v(0, 1, 0), dir.normalize());
  return m;
}

// Collapse the painted parts of a figure into one draw call before instancing.
export function bake(g: T.Group) {
  g.updateMatrixWorld();
  const parts: T.BufferGeometry[] = [];
  g.traverse((m) => {
    if (!(m instanceof T.Mesh)) return;
    const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    geo.applyMatrix4(m.matrixWorld);
    const n = geo.attributes.position.count;
    const tint = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) m.material.color.toArray(tint, i * 3);
    geo.setAttribute('color', new T.BufferAttribute(tint, 3));
    parts.push(geo);
    m.geometry.dispose();
    m.material.dispose();
  });
  const geo = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return geo;
}

export function instances(parent: T.Object3D, geo: T.BufferGeometry, mat: T.Material, n: number) {
  const m = new T.InstancedMesh(geo, mat, n);
  m.frustumCulled = false;
  parent.add(m);
  return m;
}
export const enamel = () => new T.MeshPhongMaterial({ vertexColors: true, shininess: 25, specular: 0x272038 });
export function shadow(parent: T.Object3D, n: number) {
  return instances(
    parent,
    new T.CircleGeometry(1, 18).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x2a1246, transparent: true, opacity: 0.38, depthWrite: false }),
    n,
  );
}
