import * as THREE from 'three';
import { M } from './shaders';

export type V3 = [number, number, number];
export type RGB = [number, number, number];

export const hex = (c: string): RGB => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
export const mixHex = (a: string, b: string, t: number) => {
  const p = hex(a), q = hex(b);
  return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
/** Repeatable pseudo-random numbers, so the town is the same every visit. */
export function rng(seed: number) {
  let s = (Math.imul(seed | 0, 2654435761) ^ 0x9e3779b9) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A wall's own space: x runs left to right as you face it, y up, z out towards you. */
export class Frame {
  constructor(readonly ox: number, readonly oy: number, readonly oz: number, readonly ux: number, readonly uz: number) {}
  static wall(ax: number, az: number, bx: number, bz: number, y: number) {
    const l = Math.hypot(bx - ax, bz - az) || 1;
    return new Frame(ax, y, az, (bx - ax) / l, (bz - az) / l);
  }
  at(x: number, y: number, z: number): V3 {
    return [this.ox + this.ux * x - this.uz * z, this.oy + y, this.oz + this.uz * x + this.ux * z];
  }
}

/** Collects quads and triangles into one buffer. */
export class Mesher {
  private pos: number[] = [];
  private nor: number[] = [];
  private tint: number[] = [];
  private uvs: number[] = [];
  private idx: number[] = [];
  /** What's been drawn so far. */
  get raw() { const { pos, idx, tint } = this; return { pos, idx, tint } as const; }
  get triangles() {
    return this.idx.length / 3;
  }

  /** A flat polygon (convex, anticlockwise from outside) with uvs given or measured in metres. One normal lights it flat; one for each corner rounds it. */
  poly(p: V3[], c: string | RGB, kind: number = M.PLAIN, uv?: number[], normal?: V3 | V3[]) {
    const col = typeof c === 'string' ? hex(c) : c;
    const round = normal && typeof normal[0] !== 'number' ? (normal as V3[]) : undefined;
    let n = round ? round[0] : (normal as V3 | undefined);
    if (!n) {
      let x = 0, y = 0, z = 0;
      for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[(i + 1) % p.length];
        x += (a[1] - b[1]) * (a[2] + b[2]);
        y += (a[2] - b[2]) * (a[0] + b[0]);
        z += (a[0] - b[0]) * (a[1] + b[1]);
      }
      const l = Math.hypot(x, y, z) || 1;
      n = [x / l, y / l, z / l];
    }
    const base = this.pos.length / 3;
    let e: V3 | undefined;
    if (!uv) {
      const d = [p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]];
      const l = Math.hypot(d[0], d[1], d[2]) || 1;
      e = [d[0] / l, d[1] / l, d[2] / l];
    }
    p.forEach((v, i) => {
      this.pos.push(v[0], v[1], v[2]);
      this.nor.push(...(round ? round[i] : n));
      this.tint.push(col[0], col[1], col[2], kind);
      if (uv) this.uvs.push(uv[i * 2], uv[i * 2 + 1]);
      else {
        const r = [v[0] - p[0][0], v[1] - p[0][1], v[2] - p[0][2]];
        const f = [n[1] * e![2] - n[2] * e![1], n[2] * e![0] - n[0] * e![2], n[0] * e![1] - n[1] * e![0]];
        this.uvs.push(r[0] * e![0] + r[1] * e![1] + r[2] * e![2], r[0] * f[0] + r[1] * f[1] + r[2] * f[2]);
      }
    });
    for (let i = 1; i < p.length - 1; i++) this.idx.push(base, base + i, base + i + 1);
  }

  /** An axis-aligned box in a frame. `skip` drops faces: any of f(ront) b(ack) l r t(op) d(own). */
  box(f: Frame, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: string | RGB, kind: number = M.PLAIN, skip = '') {
    const P = (x: number, y: number, z: number) => f.at(x, y, z);
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    const q = (k: string, a: V3, b: V3, e: V3, g: V3, u: number, v: number, u0 = 0, v0 = 0) => {
      if (!skip.includes(k)) this.poly([a, b, e, g], c, kind, [u0, v0, u0 + u, v0, u0 + u, v0 + v, u0, v0 + v]);
    };
    q('f', P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), w, h, x0, y0);
    q('b', P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), w, h, x0, y0);
    q('r', P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), d, h, z0, y0);
    q('l', P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), d, h, z0, y0);
    q('t', P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), w, d, x0, z0);
    q('d', P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), w, d, x0, z0);
  }

  /** A thin round bar between two points, shaded round unless it's only a few sides. */
  rod(a: V3, b: V3, r0: number, r1: number, c: string | RGB, sides = 6, kind: number = M.PLAIN) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const len = d.length();
    d.normalize();
    const u = new THREE.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize();
    const v = new THREE.Vector3().crossVectors(d, u);
    const ring = (p: V3, r: number, i: number): V3 => {
      const t = (i / sides) * Math.PI * 2, s = Math.sin(t) * r, k = Math.cos(t) * r;
      return [p[0] + u.x * k + v.x * s, p[1] + u.y * k + v.y * s, p[2] + u.z * k + v.z * s];
    };
    const out = (i: number) => ring([0, 0, 0], 1, i), round = sides > 5 || kind === M.WIRE;
    for (let i = 0; i < sides; i++) this.poly([ring(a, r0, i), ring(a, r0, i + 1), ring(b, r1, i + 1), ring(b, r1, i)], c, kind, [i * 0.2, 0, i * 0.2 + 0.2, 0, i * 0.2 + 0.2, len, i * 0.2, len], round ? [out(i), out(i + 1), out(i + 1), out(i)] : undefined);
  }

  /** A ball; `wob` pushes the surface in and out, which leaves it lumpy unless it's to be `smooth`. */
  blob(c: V3, r: V3, col: string | RGB, seed = 1, wob = 0, seg = 7, kind: number = M.PLAIN, smooth = !wob) {
    const rand = rng(seed);
    const rows = Math.max(4, Math.round(seg * 0.7));
    const jit = Array.from({ length: (rows + 1) * seg }, () => 1 + (rand() - 0.5) * wob);
    const at = (i: number, j: number): V3 => {
      const t = (j / rows) * Math.PI, a = ((i % seg) / seg) * Math.PI * 2, k = j === 0 || j === rows ? 1 : jit[j * seg + (i % seg)];
      return [c[0] + Math.sin(t) * Math.cos(a) * r[0] * k, c[1] + Math.cos(t) * r[1] * k, c[2] + Math.sin(t) * Math.sin(a) * r[2] * k];
    };
    const out = (p: V3): V3 => {
      const x = (p[0] - c[0]) / r[0] ** 2, y = (p[1] - c[1]) / r[1] ** 2, z = (p[2] - c[2]) / r[2] ** 2, l = Math.hypot(x, y, z) || 1;
      return [x / l, y / l, z / l];
    };
    const face = (p: V3[], uv: number[]) => this.poly(p, col, kind, uv, smooth ? p.map(out) : undefined);
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < seg; i++) {
        const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
        if (j === 0) face([q[0], q[2], q[3]], [0, 0, 1, 0, 1, 1]);
        else if (j === rows - 1) face([q[0], q[1], q[2]], [0, 0, 1, 0, 1, 1]);
        else face(q, [0, 0, 1, 0, 1, 1, 0, 1]);
      }
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.nor.map((v) => Math.round(v * 127))), 3, true));
    g.setAttribute('aTint', new THREE.BufferAttribute(new Uint8Array(this.tint), 4, true));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    g.setIndex(this.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    return g;
  }
}
