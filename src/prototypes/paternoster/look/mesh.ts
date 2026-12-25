/**
 * Low-poly models in code. A Shape collects flat-shaded triangles with a colour, a tile and a few extras per vertex;
 * the whole game draws them with one material (material.ts).
 *
 *   const s = new Shape();
 *   s.box(1, 2, 0.5, { at: [0, 1, 0], color: 0x8a9a86, tile: 'concrete' });
 *   s.ball(0.3, { at: [0, 2.2, 0], color: 0xe08a2e, glow: 1 });
 *   const geo = s.build();
 *
 * Units are metres, +Y is up and models face +Z.
 */
import * as THREE from 'three';
import { rgb } from '../core/math';
import { tileIndex, type Tile } from './tiles';

export type V3 = readonly [number, number, number];

export interface Look {
  /** Position of the primitive's centre (base centre for `cyl`, `cone`, `lathe` with `base: true`). */
  at?: V3;
  /** Euler radians, XYZ order. */
  rot?: V3;
  scale?: V3 | number;
  color?: number;
  /** Colour at the top (highest local Y of this primitive); blends down to `color`. Cheap ambient occlusion. */
  top?: number;
  tile?: Tile;
  /** Texture repeats per metre (default 1). 0 stretches one tile over each face. */
  uv?: number;
  /** 0–1: ignores light and most of the fog. For lamps, screens, embers. */
  glow?: number;
  /** 0–1: sways in the wind, more with height. Leaves, washing, cables. */
  sway?: number;
  /** Random colour variation per primitive, 0–0.3. */
  vary?: number;
  /** Per-vertex wobble in metres, so boxes stop looking like boxes. */
  bend?: number;
  /** Smooth normals (balls, lathes). Default is faceted. */
  smooth?: boolean;
}

let seed = 7;
const rand = () => {
  seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
};

const m4 = new THREE.Matrix4();
const m3 = new THREE.Matrix3();
const q = new THREE.Quaternion();
const eu = new THREE.Euler();
const vp = new THREE.Vector3();
const vs = new THREE.Vector3();
const vn = new THREE.Vector3();
const va = new THREE.Vector3();
const vb = new THREE.Vector3();

export class Shape {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  uvs: number[] = [];
  /** tile, sway, glow, part */
  dat: number[] = [];

  get triangles(): number {
    return this.pos.length / 9;
  }

  /** Bake any three.js geometry in. */
  geo(g: THREE.BufferGeometry, o: Look = {}, part = 0): this {
    const src = g.index ? g.toNonIndexed() : g;
    if (!o.smooth) src.computeVertexNormals();
    const p = src.attributes.position;
    const n = src.attributes.normal;
    const at = o.at ?? [0, 0, 0];
    const r = o.rot ?? [0, 0, 0];
    const sc: V3 = typeof o.scale === 'number' ? [o.scale, o.scale, o.scale] : (o.scale ?? [1, 1, 1]);
    m4.compose(vp.set(...at), q.setFromEuler(eu.set(...r)), vs.set(...sc));
    m3.getNormalMatrix(m4);
    const flip = m4.determinant() < 0;
    const k = 1 + (o.vary ? (rand() - 0.5) * 2 * o.vary : 0);
    const base = rgb(o.color ?? 0xffffff);
    const top = rgb(o.top ?? o.color ?? 0xffffff);
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      if (y < lo) lo = y;
      if (y > hi) hi = y;
    }
    const tile = tileIndex(o.tile ?? 'grime');
    const rep = o.uv ?? 1;
    const uv0 = src.attributes.uv;
    const wob = o.bend ?? 0;
    for (let i = 0; i < p.count; i += 3) {
      const order = flip ? [i, i + 2, i + 1] : [i, i + 1, i + 2];
      const px: number[][] = [];
      for (const j of order) {
        const t = hi > lo ? (p.getY(j) - lo) / (hi - lo) : 0;
        vp.fromBufferAttribute(p, j);
        if (wob) {
          // the same corner gets the same offset in every triangle that shares it
          const h = Math.sin(vp.x * 91.7 + vp.y * 47.3 + vp.z * 133.1 + at[0] * 17.1 + at[2] * 11.3) * 43758.5;
          const f = (n2: number) => ((h * n2) % 1) * wob;
          vp.x += f(1);
          vp.y += f(1.7);
          vp.z += f(2.3);
        }
        const sx = vp.x * sc[0];
        const sy = vp.y * sc[1];
        const sz = vp.z * sc[2];
        vn.fromBufferAttribute(n, j);
        const ax = Math.abs(vn.x);
        const ay = Math.abs(vn.y);
        const az = Math.abs(vn.z);
        let u: number;
        let v: number;
        if (rep === 0 && uv0) {
          u = uv0.getX(j) * 0.999;
          v = uv0.getY(j) * 0.999;
        } else if (ay >= ax && ay >= az) {
          u = sx * rep;
          v = -sz * rep;
        } else if (ax >= az) {
          u = sz * rep;
          v = sy * rep;
        } else {
          u = sx * rep;
          v = sy * rep;
        }
        vp.applyMatrix4(m4);
        vn.applyMatrix3(m3).normalize();
        this.pos.push(vp.x, vp.y, vp.z);
        this.nor.push(vn.x, vn.y, vn.z);
        for (let c = 0; c < 3; c++) this.col.push(Math.min(1, (base[c] + (top[c] - base[c]) * t) * k));
        this.uvs.push(u, v);
        this.dat.push(tile, (o.sway ?? 0) * t, o.glow ?? 0, part);
        px.push([vp.x, vp.y, vp.z]);
      }
      if (wob && !o.smooth) {
        const l = this.nor.length;
        va.set(px[1][0] - px[0][0], px[1][1] - px[0][1], px[1][2] - px[0][2]);
        vb.set(px[2][0] - px[0][0], px[2][1] - px[0][1], px[2][2] - px[0][2]);
        va.cross(vb).normalize();
        for (let c = 0; c < 9; c += 3) {
          this.nor[l - 9 + c] = va.x;
          this.nor[l - 8 + c] = va.y;
          this.nor[l - 7 + c] = va.z;
        }
      }
    }
    if (src !== g) src.dispose();
    g.dispose();
    return this;
  }

  /** Box centred on `at`. `taper` scales the top face (1 = straight, 0 = wedge to a line/point). */
  box(w: number, h: number, d: number, o: Look & { taper?: number | readonly [number, number] } = {}): this {
    const g = new THREE.BoxGeometry(w, h, d);
    if (o.taper !== undefined) {
      const [tx, tz] = typeof o.taper === 'number' ? [o.taper, o.taper] : o.taper;
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * tx, p.getY(i), p.getZ(i) * tz);
    }
    return this.geo(g, o);
  }

  /** Cylinder or cone along Y, centred on `at` unless `base` (then it stands on `at`). */
  cyl(rTop: number, rBottom: number, h: number, o: Look & { sides?: number; open?: boolean; base?: boolean; arc?: number } = {}): this {
    const g = new THREE.CylinderGeometry(rTop, rBottom, h, o.sides ?? 7, 1, o.open ?? false, 0, o.arc ?? Math.PI * 2);
    if (o.base) g.translate(0, h / 2, 0);
    return this.geo(g, o);
  }

  cone(r: number, h: number, o: Look & { sides?: number; base?: boolean } = {}): this {
    return this.cyl(0.0001, r, h, o);
  }

  /** Low-poly ball. `cut` keeps only the top part: 0.5 is a dome. */
  ball(r: number, o: Look & { seg?: number; cut?: number } = {}): this {
    const s = o.seg ?? 7;
    return this.geo(new THREE.SphereGeometry(r, s, Math.max(3, Math.round(s * 0.7)), 0, Math.PI * 2, 0, Math.PI * (o.cut ?? 1)), o);
  }

  /** Chunky lump (icosahedron). */
  lump(r: number, o: Look = {}): this {
    return this.geo(new THREE.IcosahedronGeometry(r, 0), o);
  }

  torus(r: number, tube: number, o: Look & { seg?: number; sides?: number; arc?: number } = {}): this {
    return this.geo(new THREE.TorusGeometry(r, tube, o.sides ?? 4, o.seg ?? 9, o.arc ?? Math.PI * 2), o);
  }

  /** Spin a profile of [radius, y] around Y. */
  lathe(profile: readonly (readonly [number, number])[], o: Look & { sides?: number } = {}): this {
    return this.geo(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), o.sides ?? 8), o);
  }

  /** Pipe through points. `r` may change along it: pass a function of 0–1. */
  tube(path: readonly V3[], r: number | ((t: number) => number), o: Look & { sides?: number; steps?: number } = {}): this {
    const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
    const steps = o.steps ?? Math.max(2, path.length * 2);
    const g = new THREE.TubeGeometry(curve, steps, 1, o.sides ?? 5, false);
    const p = g.attributes.position;
    const sides = o.sides ?? 5;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const c = curve.getPointAt(t);
      const rr = typeof r === 'number' ? r : r(t);
      for (let j = 0; j <= sides; j++) {
        const k = i * (sides + 1) + j;
        p.setXYZ(k, c.x + (p.getX(k) - c.x) * rr, c.y + (p.getY(k) - c.y) * rr, c.z + (p.getZ(k) - c.z) * rr);
      }
    }
    return this.geo(g, o);
  }

  /** Straight bar between two points. */
  bar(a: V3, b: V3, r: number, o: Look & { sides?: number } = {}): this {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = d.length();
    const g = new THREE.CylinderGeometry(r, r, len, o.sides ?? 4);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return this.geo(g, o);
  }

  /** Flat card facing +Z, both sides drawn. */
  card(w: number, h: number, o: Look = {}): this {
    this.geo(new THREE.PlaneGeometry(w, h), { uv: 0, ...o });
    return this.geo(new THREE.PlaneGeometry(w, h).rotateY(Math.PI), { uv: 0, ...o });
  }

  /** Free quad, corners counter-clockwise seen from the front. */
  quad(a: V3, b: V3, c: V3, d: V3, o: Look = {}): this {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
    g.computeVertexNormals();
    return this.geo(g, o);
  }

  /** Extruded outline in XY, `depth` thick, centred on Z. */
  slab(outline: readonly (readonly [number, number])[], depth: number, o: Look = {}): this {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: false });
    g.translate(0, 0, -depth / 2);
    return this.geo(g, o);
  }

  /** Copy another shape in, moved. */
  add(other: Shape, o: { at?: V3; rot?: V3; scale?: V3 | number; tint?: number } = {}, part?: number): this {
    const sc: V3 = typeof o.scale === 'number' ? [o.scale, o.scale, o.scale] : (o.scale ?? [1, 1, 1]);
    m4.compose(vp.set(...(o.at ?? [0, 0, 0])), q.setFromEuler(eu.set(...(o.rot ?? [0, 0, 0]))), vs.set(...sc));
    m3.getNormalMatrix(m4);
    const flip = m4.determinant() < 0;
    const t = rgb(o.tint ?? 0xffffff);
    for (let i = 0; i < other.pos.length / 3; i += 3) {
      for (const j of flip ? [i, i + 2, i + 1] : [i, i + 1, i + 2]) {
        vp.set(other.pos[j * 3], other.pos[j * 3 + 1], other.pos[j * 3 + 2]).applyMatrix4(m4);
        vn.set(other.nor[j * 3], other.nor[j * 3 + 1], other.nor[j * 3 + 2]).applyMatrix3(m3).normalize();
        this.pos.push(vp.x, vp.y, vp.z);
        this.nor.push(vn.x, vn.y, vn.z);
        this.col.push(other.col[j * 3] * t[0], other.col[j * 3 + 1] * t[1], other.col[j * 3 + 2] * t[2]);
        this.uvs.push(other.uvs[j * 2], other.uvs[j * 2 + 1]);
        this.dat.push(other.dat[j * 4], other.dat[j * 4 + 1], other.dat[j * 4 + 2], part ?? other.dat[j * 4 + 3]);
      }
    }
    return this;
  }

  /** The same shape flipped left to right, for paired parts. */
  mirrored(): Shape {
    return new Shape().add(this, { scale: [-1, 1, 1] });
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    g.setAttribute('dat', new THREE.Float32BufferAttribute(this.dat, 4));
    g.computeBoundingSphere();
    return g;
  }
}
