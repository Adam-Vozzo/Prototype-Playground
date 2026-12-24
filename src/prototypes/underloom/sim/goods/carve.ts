/**
 * Whittles small props out of flat faces. Every face takes a piece of the goods sheet, a tint and some painted-in shade.
 *   const c = new Carve();
 *   c.box(0, 0, 0, 0.6, 0.6, 0.6, { tile: 'crate', tint: 0x8d7558 });
 *   c.build()   // { body, glow }: geometry for the lit mesh and for the part that shines, or null
 */
import * as T from 'three';
import { rects, type Rect, type TileName } from './sheet';

export type P = [number, number, number];
export interface Finish {
  tile: TileName;
  tint?: number;
  /** Brightness multiplier, for a face that should read darker or paler. */
  shade?: number;
  /** Part of the tile to use, 0..1: x, y, w, h. */
  part?: [number, number, number, number];
  /** Shines by itself. */
  glow?: boolean;
  /** Texels per metre when a face crops the tile. Default 96. */
  grain?: number;
  /** Always show the whole tile however big the face is. */
  fit?: boolean;
}
interface Bin {
  pos: number[];
  uv: number[];
  rgb: number[];
}
const tau = Math.PI * 2;
export class Carve {
  private bins: [Bin, Bin] = [
    { pos: [], uv: [], rgb: [] },
    { pos: [], uv: [], rgb: [] },
  ];
  private stack = [new T.Matrix4()];
  private turn = 0;

  /** Work inside a moved and turned frame. */
  at(x: number, y: number, z: number, rx: number, ry: number, rz: number, cut: () => void) {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m));
    cut();
    this.stack.pop();
  }
  /** Four corners, anticlockwise from the front, starting bottom left. `uv` in tile fractions, v up. */
  quad(a: P, b: P, c: P, d: P, f: Finish, uv?: [number, number][], shade?: [number, number, number, number]) {
    const m = this.stack[this.stack.length - 1],
      pts = [a, b, c, d].map((p) => new T.Vector3(...p).applyMatrix4(m));
    const r = piece(f);
    if (!uv) {
      const w = Math.max(pts[0].distanceTo(pts[1]), pts[3].distanceTo(pts[2])),
        h = Math.max(pts[0].distanceTo(pts[3]), pts[1].distanceTo(pts[2])),
        k = f.grain ?? 96,
        cu = f.fit ? 1 : Math.min(1, (w * k) / r.w),
        cv = f.fit ? 1 : Math.min(1, (h * k) / r.h);
      // Slide the crop about so equal faces don't repeat.
      const ou = f.fit ? 0 : (1 - cu) * ((this.turn * 0.618) % 1),
        ov = f.fit ? 0 : (1 - cv) * ((this.turn * 0.382) % 1);
      this.turn++;
      uv = [
        [ou, ov],
        [ou + cu, ov],
        [ou + cu, ov + cv],
        [ou, ov + cv],
      ];
    }
    const out = this.bins[f.glow ? 1 : 0],
      n = pts[2].clone().sub(pts[0]).cross(pts[3].clone().sub(pts[1])).normalize(),
      tint = new T.Color(f.tint ?? 0xffffff).multiplyScalar((f.shade ?? 1) * (n.y < -0.5 ? 0.62 : n.y > 0.7 ? 1.06 : 1));
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const p = pts[i],
        s = shade ? shade[i] : 1;
      out.pos.push(p.x, p.y, p.z);
      out.uv.push((r.x + uv[i][0] * r.w) / 512, 1 - (r.y + (1 - uv[i][1]) * r.h) / 512);
      out.rgb.push(tint.r * s, tint.g * s, tint.b * s);
    }
  }
  /** Box standing on (x,y,z). `faces` overrides a side: n s e w t b. `flare` widens the top. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, f: Finish, faces: Partial<Record<'n' | 's' | 'e' | 'w' | 't' | 'b', Finish | null>> = {}, flare = 1) {
    const X = w / 2,
      Z = d / 2,
      tX = X * flare,
      tZ = Z * flare,
      t = y + h;
    const side = (k: 'n' | 's' | 'e' | 'w' | 't' | 'b', a: P, b: P, c: P, e: P) => {
      const own = faces[k] === undefined ? f : faces[k];
      if (own) this.quad(a, b, c, e, own);
    };
    side('s', [x - X, y, z + Z], [x + X, y, z + Z], [x + tX, t, z + tZ], [x - tX, t, z + tZ]);
    side('n', [x + X, y, z - Z], [x - X, y, z - Z], [x - tX, t, z - tZ], [x + tX, t, z - tZ]);
    side('e', [x + X, y, z + Z], [x + X, y, z - Z], [x + tX, t, z - tZ], [x + tX, t, z + tZ]);
    side('w', [x - X, y, z - Z], [x - X, y, z + Z], [x - tX, t, z + tZ], [x - tX, t, z - tZ]);
    side('t', [x - tX, t, z + tZ], [x + tX, t, z + tZ], [x + tX, t, z - tZ], [x - tX, t, z - tZ]);
    side('b', [x - X, y, z - Z], [x + X, y, z - Z], [x + X, y, z + Z], [x - X, y, z + Z]);
  }
  /**
   * Turned shape around Y. Rows of [height, radius, finish?]; the tile wraps once (or `wrap` times) round and
   * runs down the rows that share a finish. Shade 0..1 can be given per row as a fourth number.
   */
  lathe(x: number, y: number, z: number, rows: [number, number, Finish?, number?][], n: number, f: Finish, opts: { wrap?: number; caps?: boolean; from?: number; to?: number; spin?: number } = {}) {
    const from = opts.from ?? 0,
      to = opts.to ?? n,
      wrap = opts.wrap ?? 1,
      spin = opts.spin ?? 0;
    const pt = (r: number, i: number, h: number): P => [x + r * Math.sin(((i + spin) * tau) / n), y + h, z + r * Math.cos(((i + spin) * tau) / n)];
    // Length down the profile, for each run of one finish.
    let k = 1;
    while (k < rows.length) {
      const own = rows[k][2] ?? f;
      let end = k;
      while (end + 1 < rows.length && (rows[end + 1][2] ?? f) === own) end++;
      const len = [0];
      for (let j = k; j <= end; j++) len.push(len[len.length - 1] + Math.hypot(rows[j][0] - rows[j - 1][0], rows[j][1] - rows[j - 1][1]));
      const all = len[len.length - 1] || 1;
      for (let j = k; j <= end; j++) {
        const [h0, r0, , s0 = 1] = rows[j - 1],
          [h1, r1, , s1 = 1] = rows[j];
        const v0 = len[j - k] / all,
          v1 = len[j - k + 1] / all;
        for (let i = from; i < to; i++) {
          const u0 = ((i * wrap) / n) % 1,
            u1 = u0 + wrap / n;
          this.quad(pt(r0, i, h0), pt(r0, i + 1, h0), pt(r1, i + 1, h1), pt(r1, i, h1), own, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], [s0, s0, s1, s1]);
        }
      }
      k = end + 1;
    }
    if (opts.caps === false) return;
    const top = rows[rows.length - 1],
      bottom = rows[0];
    if (top[1] > 0.004) this.disc(x, y + top[0], z, top[1], n, top[2] ?? f, false, spin);
    if (bottom[1] > 0.004) this.disc(x, y + bottom[0], z, bottom[1], n, bottom[2] ?? f, true, spin);
  }
  /** Flat many-sided disc facing up, or down. The tile is laid flat across it. */
  disc(x: number, y: number, z: number, r: number, n: number, f: Finish, under = false, spin = 0) {
    const at = (i: number): P => [x + r * Math.sin(((i + spin) * tau) / n), y, z + r * Math.cos(((i + spin) * tau) / n)];
    const uv = (i: number): [number, number] => [0.5 + 0.49 * Math.sin(((i + spin) * tau) / n), 0.5 - 0.49 * Math.cos(((i + spin) * tau) / n)];
    const s = under ? -1 : 1;
    for (let i = 1; i < n - 1; i += 2) {
      const j = Math.min(i + 2, n - 1);
      this.quad(at(0), at(s * i), at(s * (i + 1)), at(s * j), f, [uv(0), uv(s * i), uv(s * (i + 1)), uv(s * j)]);
    }
  }
  /** Rod between two points, tapering to r2. */
  bar(a: P, b: P, r: number, f: Finish, n = 5, r2 = r) {
    const A = new T.Vector3(...a),
      B = new T.Vector3(...b),
      l = A.distanceTo(B),
      q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()),
      m = new T.Matrix4().compose(A, q, new T.Vector3(1, 1, 1));
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m));
    this.lathe(0, 0, 0, [[0, r], [l, r2]], n, f);
    this.stack.pop();
  }
  /** Bent rod through points. */
  wire(pts: P[], r: number, f: Finish, n = 4) {
    for (let i = 1; i < pts.length; i++) this.bar(pts[i - 1], pts[i], r, f, n);
  }
  /** Ring of `n` bars standing in the XY plane, thickness r. */
  hoop(x: number, y: number, z: number, R: number, r: number, n: number, f: Finish, from = 0, to = n) {
    const p = (i: number): P => [x + R * Math.sin((i * tau) / n), y + R * Math.cos((i * tau) / n), z];
    for (let i = from; i < to; i++) this.bar(p(i), p(i + 1), r, f, 5);
  }
  /** Upright cutout facing +z, seen from both sides. */
  card(x: number, y: number, z: number, w: number, h: number, yaw: number, f: Finish) {
    this.at(x, y, z, 0, yaw, 0, () => this.quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0], { fit: true, ...f }));
  }
  /** Darken what is near the ground, or tucked under something: `f(p)` returns a multiplier. */
  shade(f: (x: number, y: number, z: number) => number) {
    const { pos, rgb } = this.bins[0];
    for (let i = 0; i < pos.length; i += 3) {
      const k = f(pos[i], pos[i + 1], pos[i + 2]);
      rgb[i] *= k;
      rgb[i + 1] *= k;
      rgb[i + 2] *= k;
    }
    return this;
  }
  /** Pull corners about a little: nothing here was made by a machine that cared. */
  warp(f: (p: T.Vector3) => void) {
    const p = new T.Vector3();
    for (const { pos } of this.bins)
      for (let i = 0; i < pos.length; i += 3) {
        p.fromArray(pos, i);
        f(p);
        p.toArray(pos, i);
      }
    return this;
  }
  build(): Shape {
    const [body, glow] = this.bins.map((b) => (b.pos.length ? geometry(b) : null));
    return { body, glow };
  }
}
export interface Shape {
  body: T.BufferGeometry | null;
  glow: T.BufferGeometry | null;
}
function geometry(b: Bin) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(b.rgb, 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}
function piece(f: Finish): Rect {
  const r = rects[f.tile];
  if (!f.part) return r;
  const [x, y, w, h] = f.part;
  return { x: r.x + x * r.w, y: r.y + y * r.h, w: w * r.w, h: h * r.h };
}

/** Shapes are shared between props of one kind and kept for as long as the page lives. */
const shapes = new Map<string, Shape>();
export function shape(key: string, cut: (c: Carve) => void): Shape {
  let s = shapes.get(key);
  if (!s) {
    const c = new Carve();
    cut(c);
    shapes.set(key, (s = c.build()));
  }
  return s;
}
