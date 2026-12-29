import * as T from 'three';
import { Batch, type Point } from './mesh';
import { rng } from './geography';

// A common palette gives the pulley, mill gate, two crossings and their workers
// the same blue rope, darkened iron and freshly cut timber.
export const oak = 0x814529,
  endgrain = 0xb57849,
  pitch = 0x462b28,
  tar = 0x302129;
export const iron = 0x383844,
  bronze = 0xb37338,
  brass = 0xecba63,
  cord = 0x366e81;
const { sin, cos, PI, abs } = Math;
const tau = PI * 2;
export function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
export function knot(parent: T.Object3D, mesh: T.Mesh, x = 0, y = 0, z = 0) {
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

// Fast grain for the large, hand-coloured surfaces. UVs are per plank face or
// stone face. This texture is deliberately subdued at one texel per 6 cm.
export function patina(seed: number) {
  const r = rng(seed),
    size = 64,
    bytes = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) {
    let stain = r(),
      ring = sin(j * 1.5) * 0.03;
    for (let i = 0; i < size; i++) {
      if (r() < 0.16) stain = r();
      const v = Math.round(255 * (0.78 + ring + stain * 0.12 + r() * 0.07));
      bytes.set([v, v, v, 255], (j * size + i) * 4);
    }
  }
  const t = new T.DataTexture(bytes, size, size);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.NearestFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

type Station = [y: number, rx: number, rz: number, x?: number, z?: number];
export class Forge extends Batch {
  constructor() {
    super(true);
  }
  // Rectangular section, arbitrary direction in 3D. Along the major axis,
  // slightly lighten the exposed edges and shade the underhung face.
  rail(a: Point, b: Point, w: number, d: number, col: number) {
    const v = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const u = new T.Vector3()
      .crossVectors(v, abs(v.y) > 0.975 ? new T.Vector3(0, 0, 1) : new T.Vector3(0, 1, 0))
      .normalize();
    const n = new T.Vector3()
      .crossVectors(u, v)
      .normalize()
      .multiplyScalar(d * 0.5);
    u.multiplyScalar(w * 0.5);
    const rim = (p: Point): Point[] =>
      [
        [1, -1],
        [1, 1],
        [-1, 1],
        [-1, -1],
      ].map(([a, b]) => [p[0] + u.x * a + n.x * b, p[1] + u.y * a + n.y * b, p[2] + u.z * a + n.z * b]);
    const left = rim(a),
      right = rim(b);
    this.join(left, right, col, 1, 0.065);
    this.cap(left, col, false, 0.8);
    this.cap(right, col, true, 0.86);
  }
  // Separate cap and seam normals but continuous shade along cloth, fur,
  // sleeve, boot and face profiles, even when a side has a brighter panel.
  loft(col: number, stations: Station[], n = 9) {
    const rings = stations.map(([y, w, d, x = 0, z = 0]) =>
      Array.from({ length: n }, (_, i): Point => {
        const a = ((i + 0.5) * tau) / n;
        return [x + sin(a) * w, y, z + cos(a) * d];
      }),
    );
    this.cap(rings[0], col, false, 0.72);
    for (let j = 1; j < rings.length; j++) this.join(rings[j - 1], rings[j], col);
    this.cap(rings.at(-1)!, col, true);
  }
  oval(x: number, y: number, z: number, w: number, h: number, d: number, col: number, n = 8) {
    this.loft(
      col,
      [
        [-0.96, 0.24],
        [-0.62, 0.82],
        [0, 1],
        [0.63, 0.79],
        [0.96, 0.24],
      ].map(([a, b]): Station => [y + h * a, w * b, d * b, x, z]),
      n,
    );
  }
  // Ring in the XY plane (face-on toward the southern bank).
  hoop(x: number, y: number, z: number, r: number, thick: number, col: number, n = 16) {
    for (let i = 0; i < n; i++) {
      const point = (t: number): Point => [x + r * cos((t * tau) / n), y + r * sin((t * tau) / n), z];
      this.beam(point(i), point(i + 1), thick, thick, col, 5);
    }
  }
  mesh(map?: T.Texture) {
    const m = this.finish();
    const p = m.geometry.getAttribute('position'),
      norm = m.geometry.getAttribute('normal');
    if (map) {
      const uv = new Float32Array(2 * p.count);
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          nx = abs(norm.getX(i)),
          ny = abs(norm.getY(i)),
          nz = abs(norm.getZ(i));
        uv[i * 2] = (nx > nz && nx > ny ? z : x) * 0.235;
        uv[i * 2 + 1] = (ny > nx && ny > nz ? z : y) * 0.36;
      }
      m.geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
      m.material.map = map;
    }
    return m;
  }
}
export function lantern(b: Forge, light: Forge, x: number, y: number, z: number, s = 1) {
  b.beam([x, y + 0.14 * s, z], [x, y + 0.29 * s, z], s * 0.213, s * 0.055, iron, 6);
  b.beam([x, y - 0.215 * s, z], [x, y - 0.16 * s, z], s * 0.12, s * 0.17, bronze, 6);
  for (let i = 0; i < 4; i++) {
    const u = x + sin((PI * i) / 2 + 0.79) * s * 0.167,
      v = z + cos((PI * i) / 2 + 0.79) * s * 0.167;
    b.beam([u, y - 0.19 * s, v], [u, y + 0.155 * s, v], s * 0.016, s * 0.016, iron, 4);
  }
  light.beam([x, y - 0.16 * s, z], [x, y + 0.14 * s, z], s * 0.157, s * 0.16, 0xffca63, 8);
  light.beam([x, y - 0.09 * s, z], [x, y + 0.095 * s, z], s * 0.163, s * 0.166, 0xfff6b6, 8);
}
export function pendant(b: Forge, x: number, y: number, z: number, drop: number, s = 1) {
  for (const side of [-1, 1]) {
    const w = 0.36 * s;
    b.quad(
      [x, y, z],
      [x + w * side, y, z],
      [x + w * side, y - drop * 0.86, z + 0.11],
      [x, y - drop, z + 0.16],
      side === 1 ? 0x973d24 : 0xb35330,
    );
    b.rail([x + w * side, y, z + 0.01], [x + w * side, y - drop * 0.86, z + 0.11], 0.044, 0.044, brass);
    b.rail(
      [x, y - drop * 0.19, z + 0.053],
      [x + 0.24 * s * side, y - drop * 0.46, z + 0.083],
      0.043,
      0.034,
      brass,
    );
    b.rail(
      [x, y - drop * 0.77, z + 0.137],
      [x + 0.24 * s * side, y - drop * 0.46, z + 0.083],
      0.043,
      0.034,
      brass,
    );
  }
}
