/**
 * Kit: a small modelling kit that merges every primitive you add into one mesh.
 * World-space coordinates, y is the BASE of a shape (not its centre) unless said
 * otherwise. Every call takes a Look: a colour plus optional pattern and glow.
 */
import { BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, Euler, ExtrudeGeometry, LatheGeometry, Matrix4, Quaternion, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from 'three';

export const PATTERN = { plain: 0, stripes: 1, checks: 2, glazed: 3, flutes: 4, hatch: 5 } as const;
export interface LookObject {
  color: string;
  /** Emissive strength, 0–1. */
  glow?: number;
  pattern?: keyof typeof PATTERN;
}
export type Look = string | LookObject;

interface Part {
  pos: Float32Array;
  nor: Float32Array;
  n: number;
  tint: [number, number, number];
  aux: [number, number];
}

const M = new Matrix4(), Q = new Quaternion(), E = new Euler(), P = new Vector3(), S = new Vector3(), V = new Vector3();
const c = new Color();
const IDENTITY = new Matrix4();

export class Kit {
  private parts: Part[] = [];
  private count = 0;

  /** Add any geometry, transformed. Rotations in radians, order YXZ. */
  geo(g: BufferGeometry, look: Look, x = 0, y = 0, z = 0, rot: number | [number, number, number] = 0, scale: number | [number, number, number] = 1): this {
    const flat = g.index ? g.toNonIndexed() : g;
    if (!flat.attributes.normal) flat.computeVertexNormals();
    const r = typeof rot === 'number' ? E.set(0, rot, 0, 'YXZ') : E.set(rot[0], rot[1], rot[2], 'YXZ');
    if (typeof scale === 'number') S.setScalar(scale);
    else S.set(...scale);
    M.compose(P.set(x, y, z), Q.setFromEuler(r), S);
    return this.matrix(flat, look, M, true);
  }

  /** Add geometry with a full matrix. */
  matrix(g: BufferGeometry, look: Look, m: Matrix4, owned = false): this {
    const flat = g.index ? g.toNonIndexed() : g;
    const l: LookObject = typeof look === 'string' ? { color: look } : look;
    const src = flat.attributes.position, nsrc = flat.attributes.normal, n = src.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    const nm = new Matrix4().copy(m).invert().transpose();
    const flip = m.determinant() < 0;
    for (let i = 0; i < n; i++) {
      const o = flip ? i - (i % 3) + (2 - (i % 3)) : i;
      V.fromBufferAttribute(src, i).applyMatrix4(m).toArray(pos, o * 3);
      V.fromBufferAttribute(nsrc, i);
      const e = nm.elements, nx = V.x, ny = V.y, nz = V.z;
      V.set(e[0] * nx + e[4] * ny + e[8] * nz, e[1] * nx + e[5] * ny + e[9] * nz, e[2] * nx + e[6] * ny + e[10] * nz).normalize().toArray(nor, o * 3);
    }
    // Hard corners on turned forms leave triangles with no area: drop them.
    let kept = 0;
    const same = (a: number, b: number) => Math.abs(pos[a] - pos[b]) + Math.abs(pos[a + 1] - pos[b + 1]) + Math.abs(pos[a + 2] - pos[b + 2]) < 1e-6;
    for (let i = 0; i < n * 3; i += 9) {
      if (same(i, i + 3) || same(i + 3, i + 6) || same(i, i + 6)) continue;
      if (kept !== i) {
        pos.copyWithin(kept, i, i + 9);
        nor.copyWithin(kept, i, i + 9);
      }
      kept += 9;
    }
    c.set(l.color); // Color converts sRGB hex to linear
    this.parts.push({ pos: pos.subarray(0, kept), nor: nor.subarray(0, kept), n: kept / 3, tint: [c.r, c.g, c.b], aux: [l.glow ?? 0, PATTERN[l.pattern ?? 'plain']] });
    this.count += kept / 3;
    if (owned || flat !== g) flat.dispose();
    return this;
  }

  /** Box: width (x), height, depth (z), standing on y. */
  box(look: Look, x: number, y: number, z: number, w: number, h: number, d: number, rot: number | [number, number, number] = 0): this {
    if (typeof rot === 'number') return this.geo(new BoxGeometry(w, h, d), look, x, y + h / 2, z, rot);
    return this.geo(new BoxGeometry(w, h, d).translate(0, h / 2, 0), look, x, y, z, rot);
  }
  /** Column or frustum standing on y. r1 is the top radius. */
  cyl(look: Look, x: number, y: number, z: number, r: number, h: number, r1 = r, seg = 40, rot: number | [number, number, number] = 0): this {
    return this.geo(new CylinderGeometry(r1, r, h, seg).translate(0, h / 2, 0), look, x, y, z, rot);
  }
  cone(look: Look, x: number, y: number, z: number, r: number, h: number, seg = 40, rot: number | [number, number, number] = 0): this {
    return this.geo(new ConeGeometry(r, h, seg).translate(0, h / 2, 0), look, x, y, z, rot);
  }
  /** Sphere centred on y. scale squashes it. */
  ball(look: Look, x: number, y: number, z: number, r: number, scale: number | [number, number, number] = 1, rot: number | [number, number, number] = 0, seg = 36): this {
    return this.geo(new SphereGeometry(r, seg, Math.round(seg * 0.6)), look, x, y, z, rot, scale);
  }
  /** Ring centred on y; default lies flat, tip it with rot. */
  ring(look: Look, x: number, y: number, z: number, r: number, tube: number, rot: number | [number, number, number] = 0, arc = Math.PI * 2, seg = 72): this {
    return this.geo(new TorusGeometry(r, tube, 14, seg, arc).rotateX(Math.PI / 2), look, x, y, z, rot);
  }
  /** Turned form: profile points [radius, height] from bottom to top, standing on y. */
  lathe(look: Look, x: number, y: number, z: number, profile: [number, number][], seg = 48, rot: number | [number, number, number] = 0): this {
    return this.geo(new LatheGeometry(profile.map(([r, h]) => new Vector2(r, h)), seg), look, x, y, z, rot);
  }
  /** Round tube through world points. */
  tube(look: Look, points: [number, number, number][], r: number, seg = points.length * 8, closed = false, sides = 10): this {
    return this.geo(new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p)), closed), seg, r, sides, closed), look);
  }
  /** Straight round bar between two world points. */
  bar(look: Look, a: [number, number, number], b: [number, number, number], r: number, r1 = r, seg = 12): this {
    const A = new Vector3(...a), D = new Vector3(...b).sub(A), len = D.length();
    const m = new Matrix4().compose(A, new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), D.normalize()), new Vector3(1, 1, 1));
    return this.matrix(new CylinderGeometry(r1, r, len, seg).translate(0, len / 2, 0), look, m);
  }
  /** Flat outline in x/y extruded along z by `depth` (centred), standing on y. Holes are optional outlines. */
  slab(look: Look, x: number, y: number, z: number, outline: [number, number][], depth: number, rot: number | [number, number, number] = 0, holes: [number, number][][] = [], curve = 24): this {
    const s = new Shape(outline.map(([a, b]) => new Vector2(a, b)));
    for (const h of holes) s.holes.push(new Shape(h.map(([a, b]) => new Vector2(a, b))));
    return this.geo(new ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: curve }).translate(0, 0, -depth / 2), look, x, y, z, rot);
  }
  /** Wall with a round-headed opening through z. Centred on x, standing on y. */
  arch(look: Look, x: number, y: number, z: number, w: number, h: number, depth: number, openW: number, openH: number, rot = 0): this {
    const r = openW / 2, pts: [number, number][] = [[-w / 2, 0], [-r, 0], [-r, openH - r]];
    for (let i = 1; i < 20; i++) pts.push([-Math.cos((i / 20) * Math.PI) * r, openH - r + Math.sin((i / 20) * Math.PI) * r]);
    pts.push([r, openH - r], [r, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]);
    return this.slab(look, x, y, z, pts, depth, rot);
  }

  /** One triangle, counter-clockwise from the front; flat unless given normals. */
  triangle(look: Look, p: [number, number, number][], n?: [number, number, number][]): this {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(p.flat()), 3));
    if (n) g.setAttribute('normal', new BufferAttribute(new Float32Array(n.flat()), 3));
    else g.computeVertexNormals();
    return this.matrix(g, look, IDENTITY);
  }

  get empty(): boolean {
    return !this.count;
  }
  /** Merge into one BufferGeometry (positions minus `origin`). */
  build(origin: Vector3 = new Vector3()): BufferGeometry {
    const pos = new Float32Array(this.count * 3), nor = new Float32Array(this.count * 3), tint = new Float32Array(this.count * 3), aux = new Float32Array(this.count * 2);
    let o = 0;
    for (const p of this.parts) {
      pos.set(p.pos, o * 3);
      nor.set(p.nor, o * 3);
      for (let i = 0; i < p.n; i++) {
        tint.set(p.tint, (o + i) * 3);
        aux.set(p.aux, (o + i) * 2);
      }
      o += p.n;
    }
    for (let i = 0; i < pos.length; i += 3) {
      pos[i] -= origin.x;
      pos[i + 1] -= origin.y;
      pos[i + 2] -= origin.z;
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('normal', new BufferAttribute(nor, 3));
    g.setAttribute('tint', new BufferAttribute(tint, 3));
    g.setAttribute('aux', new BufferAttribute(aux, 2));
    g.computeBoundingSphere();
    this.parts = [];
    this.count = 0;
    return g;
  }
}

/** Give any plain geometry the tint/aux attributes the materials expect (for InstancedMesh and one-off meshes). */
export function dress(g: BufferGeometry, look: Look): BufferGeometry {
  const l: LookObject = typeof look === 'string' ? { color: look } : look;
  c.set(l.color);
  const n = g.attributes.position.count, t = new Float32Array(n * 3), a = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    t.set([c.r, c.g, c.b], i * 3);
    a.set([l.glow ?? 0, PATTERN[l.pattern ?? 'plain']], i * 2);
  }
  g.setAttribute('tint', new BufferAttribute(t, 3));
  g.setAttribute('aux', new BufferAttribute(a, 2));
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

/** World-space corner points of a box standing on y, for Builder.caster(). */
export function boxHull(x: number, y: number, z: number, w: number, h: number, d: number, rot = 0): Vector3[] {
  const out: Vector3[] = [], co = Math.cos(rot), si = Math.sin(rot);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const sy of [0, 1]) {
    const lx = (sx * w) / 2, lz = (sz * d) / 2;
    out.push(new Vector3(x + lx * co + lz * si, y + sy * h, z - lx * si + lz * co));
  }
  return out;
}
/** The same for a column or frustum. */
export function cylHull(x: number, y: number, z: number, r: number, h: number, r1 = r, seg = 16): Vector3[] {
  const out: Vector3[] = [];
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    out.push(new Vector3(x + Math.cos(a) * r, y, z + Math.sin(a) * r), new Vector3(x + Math.cos(a) * r1, y + h, z + Math.sin(a) * r1));
  }
  return out;
}
