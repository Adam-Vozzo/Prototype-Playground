// Geometry for three television sets, built from primitives: a wood-veneer console on tapered
// legs, a beige plastic table set, and a small portable with a carry handle and a telescopic
// aerial. Every part carries a material id (aMat) and its own part-space position (aLocal) so
// one shader can draw veneer, plastic, cloth, knurled knobs, vents and chrome.
import * as THREE from 'three';
import { mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { UNIT_HALF } from './crtSim';

export const M = { CASE: 0, BEZEL: 1, FASCIA: 2, KNOB: 3, GRILLE: 4, BACK: 5, CHROME: 6, FOOT: 7, BUTTON: 8, ANTENNA: 9 } as const;

export interface ScreenSpec {
  /** Centre of the tube face on the set, set space. */
  x: number; y: number;
  /** Half width and height of the opening in the bezel. */
  a: number; b: number;
  /** z of the glass at its edge, and how far its middle bulges past that. */
  z: number; bulge: number;
}

/** A box with rounded edges, optionally narrowing toward its back (-z). */
function rbox(w: number, h: number, d: number, r: number, taper = 0, taperY = taper) {
  const n = 6, bevel = 2;
  const g = new THREE.BoxGeometry(w, h, d, n, n, n);
  const pos = g.attributes.position as THREE.BufferAttribute, nor = g.attributes.normal as THREE.BufferAttribute;
  const half = [w / 2, h / 2, d / 2];
  const v = [0, 0, 0], inner = [0, 0, 0];
  for (let i = 0; i < pos.count; i++) {
    v[0] = pos.getX(i); v[1] = pos.getY(i); v[2] = pos.getZ(i);
    for (let a = 0; a < 3; a++) {
      // Crowd the outer two rows of each face into the rounded edge.
      const j = Math.round(((v[a] / half[a] + 1) / 2) * n);
      const x = j < bevel ? -half[a] + (r * j) / bevel : j > n - bevel ? half[a] - (r * (n - j)) / bevel
        : -half[a] + r + ((2 * half[a] - 2 * r) * (j - bevel)) / (n - 2 * bevel);
      v[a] = x;
      inner[a] = Math.max(-half[a] + r, Math.min(half[a] - r, x));
    }
    let nx = v[0] - inner[0], ny = v[1] - inner[1], nz = v[2] - inner[2];
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    let x = inner[0] + nx * r, y = inner[1] + ny * r;
    const z = inner[2] + nz * r;
    if (taper || taperY) {
      const f = 0.5 - z / d; // 0 at the front, 1 at the back
      x *= 1 - taper * f * f;
      y *= 1 - taperY * f * f;
    }
    pos.setXYZ(i, x, y, z);
    nor.setXYZ(i, nx, ny, nz);
  }
  if (!taper && !taperY) return g;
  const creased = toCreasedNormals(g, 0.7);
  g.dispose();
  return creased;
}

/** Points of a superellipse |x/a|^n + |y/b|^n = 1, counter-clockwise. */
function superellipse(a: number, b: number, n: number, count = 56) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    pts.push(new THREE.Vector2(a * Math.sign(c) * Math.abs(c) ** (2 / n), b * Math.sign(s) * Math.abs(s) ** (2 / n)));
  }
  return pts;
}

/** A frame: rounded-rectangle outside, superellipse hole, bevelled and extruded from z = 0 forward. */
function frame(w: number, h: number, r: number, a: number, b: number, n: number, depth: number, bevel: number) {
  const shape = new THREE.Shape(superellipse(w / 2, h / 2, Math.max(2.5, Math.min(w, h) / r)));
  shape.holes.push(new THREE.Path(superellipse(a, b, n).reverse()));
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, bevel);
  const creased = toCreasedNormals(g, 0.6);
  g.dispose();
  return creased;
}

function knob(radius: number, height: number) {
  const p = (x: number, y: number) => new THREE.Vector2(x * radius, y * height);
  // A skirt, a fluted grip and a slightly domed cap.
  const g = new THREE.LatheGeometry([p(0.001, 0), p(1.16, 0), p(1.16, 0.1), p(1.02, 0.2), p(0.9, 0.24), p(0.84, 0.9), p(0.76, 1), p(0.4, 1.04), p(0.001, 1.05)], 28);
  const creased = toCreasedNormals(g, 0.55);
  g.dispose();
  creased.rotateX(Math.PI / 2); // axis toward the viewer
  return creased;
}

class Builder {
  pos: number[] = []; nor: number[] = []; mat: number[] = []; local: number[] = [];
  private v = new THREE.Vector3();
  private m3 = new THREE.Matrix3();
  /** Append `g` (consumed) under `matrix`; aLocal is its own position times `localScale`. */
  add(g: THREE.BufferGeometry, mat: number, matrix: THREE.Matrix4, localScale = 1) {
    const flat = g.index ? g.toNonIndexed() : g;
    const p = flat.attributes.position, n = flat.attributes.normal;
    this.m3.getNormalMatrix(matrix);
    for (let i = 0; i < p.count; i++) {
      this.v.fromBufferAttribute(p, i);
      this.local.push(this.v.x * localScale, this.v.y * localScale, this.v.z * localScale);
      this.v.applyMatrix4(matrix);
      this.pos.push(this.v.x, this.v.y, this.v.z);
      this.v.fromBufferAttribute(n, i).applyMatrix3(this.m3).normalize();
      this.nor.push(this.v.x, this.v.y, this.v.z);
      this.mat.push(mat);
    }
    if (flat !== g) flat.dispose();
    g.dispose();
  }
  at(g: THREE.BufferGeometry, mat: number, x: number, y: number, z: number, localScale = 1) {
    this.add(g, mat, new THREE.Matrix4().makeTranslation(x, y, z), localScale);
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.mat, 1));
    g.setAttribute('aLocal', new THREE.Float32BufferAttribute(this.local, 3));
    const merged = mergeVertices(g, 1e-5);
    g.dispose();
    merged.computeBoundingSphere();
    return merged;
  }
}

/** The curved face of the tube: a grid bulging toward the viewer, uv = -1..1 across the opening. */
function glass(s: ScreenSpec) {
  const nx = 22, ny = 18, over = 1.06;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      const u = ((i / nx) * 2 - 1) * over, v = ((j / ny) * 2 - 1) * over;
      pos.push(s.x + u * s.a, s.y + v * s.b, s.z + s.bulge * (1 - 0.5 * (u * u + v * v) - 0.12 * u * u * v * v));
      uv.push(u, v);
    }
  }
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const k = j * (nx + 1) + i;
      idx.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

export const SCREENS: ScreenSpec[] = [
  { x: -0.1, y: 0.03, a: 0.193, b: 0.146, z: 0.2105, bulge: 0.021 },
  { x: -0.06, y: 0.012, a: 0.158, b: 0.12, z: 0.2, bulge: 0.018 },
  { x: -0.034, y: -0.008, a: 0.1, b: 0.077, z: 0.148, bulge: 0.0125 },
];
/** Total length of the portable's aerial; the shader bends it by aLocal.y (0 at the base, 1 at the tip). */
export const ANTENNA_LENGTH = 0.36;

export function setGeometry(kind: number): { body: THREE.BufferGeometry; screen: THREE.BufferGeometry } {
  const b = new Builder();
  const h = UNIT_HALF[kind], s = SCREENS[kind];
  const T = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
  if (kind === 0) {
    // ---- the console: veneered cabinet, cloth grille, two big dials, stubby tapered legs ----
    for (const x of [-0.31, 0.31]) {
      for (const z of [-0.06, 0.15]) {
        const m = T(x, -h.y + 0.029, z).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(z > 0 ? -0.14 : 0.14, 0, x > 0 ? 0.14 : -0.14)));
        b.add(new THREE.CylinderGeometry(0.024, 0.013, 0.062, 12).translate(0, 0, 0), M.FOOT, m, 1 / 0.062);
      }
    }
    b.at(rbox(0.75, 0.42, 0.305, 0.011), M.CASE, 0, 0.025, 0.0525);
    b.at(frame(0.75, 0.42, 0.016, 0.348, 0.183, 14, 0.011, 0.0035), M.CASE, 0, 0.025, 0.205);
    b.at(rbox(0.7, 0.37, 0.006, 0.002), M.FASCIA, 0, 0.025, 0.206);
    b.at(frame(0.45, 0.336, 0.05, s.a, s.b, 4.4, 0.0075, 0.004), M.BEZEL, s.x, s.y, 0.209);
    b.at(rbox(0.19, 0.165, 0.005, 0.002), M.GRILLE, 0.24, -0.042, 0.2085);
    b.at(frame(0.204, 0.179, 0.012, 0.094, 0.0815, 12, 0.004, 0.002), M.CHROME, 0.24, -0.042, 0.209);
    b.at(knob(0.029, 0.03), M.KNOB, 0.192, 0.118, 0.209, 1 / 0.029);
    b.at(knob(0.029, 0.03), M.KNOB, 0.29, 0.118, 0.209, 1 / 0.029);
    b.at(rbox(0.07, 0.013, 0.004, 0.0015), M.CHROME, 0.24, -0.141, 0.2085);
    b.at(rbox(0.54, 0.28, 0.14, 0.02, 0.3, 0.22), M.BACK, 0, 0.03, -0.155);
  } else if (kind === 1) {
    // ---- the table set: one moulding of yellowed plastic, dials and buttons down the right ----
    for (const x of [-0.22, 0.22]) for (const z of [-0.0, 0.16]) b.at(new THREE.CylinderGeometry(0.02, 0.018, 0.014, 12), M.FOOT, x, -h.y + 0.007, z, 1 / 0.014);
    b.at(rbox(0.56, 0.388, 0.228, 0.021), M.CASE, 0, 0.006, 0.084);
    b.at(frame(0.375, 0.298, 0.075, s.a, s.b, 4, 0.006, 0.004), M.BEZEL, s.x, s.y, 0.197);
    b.at(knob(0.027, 0.026), M.KNOB, 0.2, 0.112, 0.197, 1 / 0.027);
    b.at(knob(0.02, 0.022), M.KNOB, 0.2, 0.04, 0.197, 1 / 0.02);
    for (let i = 0; i < 3; i++) b.at(rbox(0.021, 0.014, 0.012, 0.003), M.BUTTON, 0.172 + i * 0.028, -0.018, 0.2);
    b.at(rbox(0.1, 0.098, 0.004, 0.0015), M.GRILLE, 0.2, -0.108, 0.1975);
    b.at(rbox(0.4, 0.29, 0.2, 0.026, 0.34, 0.26), M.BACK, 0, 0.005, -0.11);
  } else {
    // ---- the portable: dark case, aluminium face, handle and aerial ----
    for (const x of [-0.13, 0.13]) for (const z of [-0.0, 0.11]) b.at(new THREE.CylinderGeometry(0.014, 0.013, 0.01, 10), M.FOOT, x, -h.y + 0.005, z, 1 / 0.01);
    b.at(rbox(0.356, 0.246, 0.182, 0.024), M.CASE, 0, -0.011, 0.051);
    b.at(rbox(0.322, 0.212, 0.005, 0.0015), M.FASCIA, 0, -0.011, 0.1425);
    b.at(frame(0.244, 0.196, 0.06, s.a, s.b, 4, 0.0045, 0.003), M.BEZEL, s.x, s.y, 0.1445);
    b.at(knob(0.022, 0.02), M.KNOB, 0.121, 0.04, 0.145, 1 / 0.022);
    b.at(knob(0.014, 0.016), M.KNOB, 0.121, -0.018, 0.145, 1 / 0.014);
    b.at(rbox(0.058, 0.05, 0.003, 0.001), M.GRILLE, 0.121, -0.074, 0.1445);
    b.at(rbox(0.26, 0.19, 0.13, 0.024, 0.4, 0.3), M.BACK, 0, -0.008, -0.09);
    // The handle: a flattened hoop of plastic over the top.
    const hoop = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.092, 0.1, 0.03), new THREE.Vector3(-0.088, 0.128, 0.03), new THREE.Vector3(-0.06, 0.139, 0.03),
      new THREE.Vector3(0.06, 0.139, 0.03), new THREE.Vector3(0.088, 0.128, 0.03), new THREE.Vector3(0.092, 0.1, 0.03),
    ], false, 'catmullrom', 0.3);
    b.add(new THREE.TubeGeometry(hoop, 28, 0.0075, 8).scale(1, 1, 1.7), M.BEZEL, T(0, 0, -0.021));
    // The aerial: three chrome sections and a bead, hinged at a swivel on the back corner.
    const lean = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.3, 0, -0.36)).setPosition(0.118, 0.108, -0.035);
    const L = ANTENNA_LENGTH;
    b.add(new THREE.CylinderGeometry(0.0105, 0.012, 0.018, 10), M.CHROME, T(0.118, 0.114, -0.035));
    let y = 0;
    for (const [len, rad] of [[0.14, 0.0046], [0.12, 0.0036], [0.09, 0.0027]] as const) {
      b.add(new THREE.CylinderGeometry(rad, rad, len, 8).translate(0, y + len / 2, 0), M.ANTENNA, lean, 1 / L);
      b.add(new THREE.CylinderGeometry(rad * 1.25, rad * 1.25, 0.006, 8).translate(0, y + len, 0), M.ANTENNA, lean, 1 / L);
      y += len;
    }
    b.add(new THREE.SphereGeometry(0.0058, 10, 8).translate(0, y + 0.006, 0), M.ANTENNA, lean, 1 / L);
  }
  return { body: b.build(), screen: glass(s) };
}

/** The mains plug on the end of the console's lead: a rubber body and two brass pins, pins along -y. */
export function plugGeometry() {
  const b = new Builder();
  b.at(rbox(0.03, 0.034, 0.02, 0.006), M.FOOT, 0, 0, 0);
  b.at(rbox(0.014, 0.012, 0.012, 0.004), M.FOOT, 0, 0.021, 0);
  for (const x of [-0.007, 0.007]) b.at(rbox(0.004, 0.02, 0.0025, 0.0005), M.CHROME, x, -0.026, 0);
  return b.build();
}
