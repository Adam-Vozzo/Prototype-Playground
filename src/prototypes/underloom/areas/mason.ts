/**
 * Mason: builds an area's scenery, its collision and its baked light from the same calls.
 *
 *   m.box(0, 0, 0, 4, 1, 4, { tex: 'stone', tint: 0x8a7a60 });      // centre-bottom x,y,z then w,h,d
 *   m.at(10, 0, 5, Math.PI / 2, () => { ...build in a turned, moved frame... });
 *   m.lamp(0, 3, 0, 0xffb060, 9);
 *   await m.finish();                                                // once, at the end of the builder
 *
 * Big faces are cut into cells (default 2 m) so light and dirt can be painted into the vertices.
 * Everything with the same texture is one draw call.
 */
import * as T from 'three';
import { blind } from '../game/blind';
import type { SurfaceName, V3 } from '../game/types';
import type { Rung, Zone } from '../game/solids';
import { Mover, type Bar, type Solids } from '../game/solids';
import { surfaceNames } from '../game/surfaces';
import { sphere, type Lamp, type Light } from '../look/light';
import type { Mist } from '../look/air';
import { Skin, worldMaterial } from '../look/materials';
import { cutouts, laid, texture, type TextureName } from '../look/paint';

/** How big a thing for hands is, against what its kit says. */
export const HAND = 0.8;

export type P = [number, number, number];
export interface Coat {
  tex?: TextureName;
  /** Multiplies the texture. Textures are near white, so this is the hue. */
  tint?: number;
  /** What it is to touch, or false for decoration you pass through. Default 'stone', cutout cards false. */
  solid?: SurfaceName | false;
  /** Metres one texture tile covers. Default: the size it was painted for (`metres` in look/paint.ts). */
  uv?: number;
  /** Lighting cell, metres. */
  cell?: number;
  /** Shines by itself; not darkened by the bake. */
  glow?: number;
  /** Extra darkness 0..1 at the bottom edge of upright faces. */
  foot?: number;
  double?: boolean;
  /** Each corner feels for its own shade and doesn't share it with what lies within a hand's breadth: smooth ground with a thin edge, where a shared one shows as a dent. Dearer. */
  own?: boolean;
  /** Moves in the wind; the top of the card (v=1) moves most. */
  sway?: boolean;
  /** There, solid, throwing its shadow, and not drawn: for what lies under or behind something else, where nobody can ever look. */
  unseen?: boolean;
}
/** What a face of `quad` has at each of its four corners, in the order of the corners. */
export interface Soft {
  nor?: P[];
  tint?: number[];
  glow?: number[];
}
export interface Batch {
  pos: number[];
  nor: number[];
  uv: number[];
  rgb: number[];
  index: number[];
  tex: string;
  glow: number[];
  /** Per corner: 0 stays, 1 may thin out, .5 may unless it turns out to lie on something solid. */
  thin: number[];
  /** Corners that share their shade with nobody. */
  own?: Set<number>;
  double: boolean;
  sway: boolean;
}
const tau = Math.PI * 2;
const same = (p: number[], a: number, b: number) => p[a * 3] === p[b * 3] && p[a * 3 + 1] === p[b * 3 + 1] && p[a * 3 + 2] === p[b * 3 + 2];
const WHITE: [number, number, number] = [1, 1, 1];

/** One draw call's worth of finished scenery, as plain arrays: what a worker hands over. */
export interface Baked {
  tex: string;
  double: boolean;
  sway: boolean;
  pos: Float32Array;
  nor: Float32Array;
  uv: Float32Array;
  rgb: Float32Array;
  thin: Float32Array | null;
  index: Uint16Array | Uint32Array;
}
/** The solid half. */
export interface Collider {
  pos: Float32Array;
  surf: Uint8Array;
  index: Uint32Array;
}

export class Mason {
  /** Put meshes you make yourself in here. */
  group = new T.Group();
  solids: Solids;
  light: Light;
  /** A room's own mists; null means the whole game's. See look/mist.ts. */
  mists: Mist[] | null = null;
  private batches = new Map<string, Batch>();
  private cPos: number[] = [];
  private cIdx: number[] = [];
  private cSurf: number[] = [];
  private stack: T.Matrix4[] = [new T.Matrix4()];
  private capture: { batches: Map<string, Batch>; pos: number[]; idx: number[]; surf: number[] } | null = null;
  private skins: Skin[] = [];

  constructor(solids: Solids, light: Light) {
    this.solids = solids;
    this.light = light;
  }

  /* ---- frames ---- */
  /** Work in this frame from now on: a room's own space. */
  rebase(m: T.Matrix4) {
    this.stack = [m];
  }
  /** Is there scenery nobody has asked to be finished? */
  get stray() {
    return this.batches.size > 0;
  }
  get frame() {
    return this.stack[this.stack.length - 1];
  }
  /** Build inside a moved and turned frame. */
  at(x: number, y: number, z: number, yaw: number, build: () => void) {
    const m = new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
    this.with(m, build);
  }
  /** The same for what a hand made or holds: crates, lamps, stools, coils. All of it was drawn for somebody of 1.35 m, and the hero is 1.08. */
  hand(x: number, y: number, z: number, yaw: number, build: () => void) {
    this.with(new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z).scale(new T.Vector3(HAND, HAND, HAND)), build);
  }
  with(m: T.Matrix4, build: () => void) {
    this.stack.push(this.frame.clone().multiply(m));
    build();
    this.stack.pop();
  }
  /** World position of a point in the current frame. */
  world(x: number, y: number, z: number): V3 {
    return new T.Vector3(x, y, z).applyMatrix4(this.frame);
  }

  /**
   * Decoration thins out by itself when it comes between the camera and the hero; solid things don't, so that no wall
   * ever opens. Wrap small solid things that stand about (a hutch, a stall) in this to let them do it too.
   */
  small(build: () => void) {
    const was = this.slight;
    this.slight = true;
    build();
    this.slight = was;
  }
  private slight = false;

  /* ---- faces ---- */
  private batch(coat: Coat) {
    const tex = coat.tex ?? 'plain';
    const double = coat.double ?? cutouts.has(tex);
    const key = tex + (double ? '|d' : '') + (coat.sway ? '|s' : '');
    const map = this.capture?.batches ?? this.batches;
    let b = map.get(key);
    if (!b) map.set(key, (b = { pos: [], nor: [], uv: [], rgb: [], index: [], glow: [], thin: [], tex, double, sway: !!coat.sway }));
    return b;
  }
  private surfaceOf(coat: Coat): SurfaceName | null {
    if (coat.solid === false) return null;
    return coat.solid ?? (coat.tex && cutouts.has(coat.tex) ? null : 'stone');
  }
  private thinness(coat: Coat): number {
    if (this.slight) return 1;
    return this.surfaceOf(coat) ? 0 : coat.sway ? 1 : 0.5;
  }
  private collide(pts: V3[], surface: SurfaceName) {
    const c = this.capture ?? { pos: this.cPos, idx: this.cIdx, surf: this.cSurf };
    const n = c.pos.length / 3,
      s = surfaceNames.indexOf(surface);
    for (const p of pts) {
      c.pos.push(p.x, p.y, p.z);
      c.surf.push(s);
    }
    for (let i = 2; i < pts.length; i++) c.idx.push(n, n + i - 1, n + i);
  }
  /**
   * Four corners, anticlockwise seen from the front, starting bottom left.
   * `uv` gives the corner UVs if the texture should fit the face instead of tiling.
   * `soft` says at each corner which way the whole shape faces there, what colour it is and how it glows: cloth in many pieces that is to look like one.
   */
  quad(a: P, b: P, c: P, d: P, coat: Coat, uv?: [number, number][], soft?: Soft) {
    const L = [a, b, c, d].map((p) => new T.Vector3(...p));
    const W = L.map((p) => p.clone().applyMatrix4(this.frame));
    if (coat.unseen) {
      const surface = this.surfaceOf(coat);
      if (surface) this.collide(W, surface);
      return;
    }
    const e1 = L[1].clone().sub(L[0]),
      e2 = L[3].clone().sub(L[0]);
    const n = L[2].clone().sub(L[0]).cross(L[3].clone().sub(L[1])).normalize();
    // Tile along the face's own directions, anchored to the frame origin so neighbours line up.
    const flat = Math.abs(n.y) > 0.9;
    const u = flat ? new T.Vector3(1, 0, 0) : new T.Vector3(n.z, 0, -n.x).normalize();
    const v = flat ? new T.Vector3(0, 0, -1) : n.clone().cross(u).normalize();
    const size = coat.uv ?? laid(coat.tex);
    const nw = n.clone().transformDirection(this.frame);
    const cell = coat.cell ?? 2;
    const lu = Math.max(e1.length(), L[2].distanceTo(L[3])),
      lv = Math.max(e2.length(), L[2].distanceTo(L[1]));
    const nu = Math.min(24, Math.max(1, Math.ceil(lu / cell - 0.05))),
      nv = Math.min(24, Math.max(1, Math.ceil(lv / cell - 0.05)));
    const out = this.batch(coat),
      first = out.pos.length / 3;
    const tint = new T.Color(coat.tint ?? 0xffffff),
      // A big blank face is a wall to look at, whatever it is to touch.
      thin = lu * lv > 5 && !out.double && !this.slight ? 0 : this.thinness(coat);
    const p = new T.Vector3(),
      q = new T.Vector3(),
      w = new T.Vector3();
    const nors = soft?.nor?.map((v) => new T.Vector3(...v).transformDirection(this.frame)),
      tints = soft?.tint?.map((v) => new T.Color(v)),
      weigh = (s: number, t: number, of: (k: number) => number) => ((1 - s) * of(0) + s * of(1)) * (1 - t) + ((1 - s) * of(3) + s * of(2)) * t;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const s = i / nu,
          t = j / nv;
        p.lerpVectors(L[0], L[1], s);
        q.lerpVectors(L[3], L[2], s);
        p.lerp(q, t);
        w.copy(p).applyMatrix4(this.frame);
        out.pos.push(w.x, w.y, w.z);
        if (nors) {
          q.set(weigh(s, t, (k) => nors[k].x), weigh(s, t, (k) => nors[k].y), weigh(s, t, (k) => nors[k].z)).normalize();
          out.nor.push(q.x, q.y, q.z);
        } else out.nor.push(nw.x, nw.y, nw.z);
        if (uv) {
          const lo = [uv[0][0] + (uv[1][0] - uv[0][0]) * s, uv[0][1] + (uv[1][1] - uv[0][1]) * s],
            hi = [uv[3][0] + (uv[2][0] - uv[3][0]) * s, uv[3][1] + (uv[2][1] - uv[3][1]) * s];
          out.uv.push(lo[0] + (hi[0] - lo[0]) * t, lo[1] + (hi[1] - lo[1]) * t);
        } else out.uv.push(p.dot(u) / size, p.dot(v) / size);
        const shade = !flat && coat.foot ? 1 - coat.foot * (1 - t) ** 2 : 1;
        if (tints) out.rgb.push(weigh(s, t, (k) => tints[k].r) * shade, weigh(s, t, (k) => tints[k].g) * shade, weigh(s, t, (k) => tints[k].b) * shade);
        else out.rgb.push(tint.r * shade, tint.g * shade, tint.b * shade);
        out.glow.push(soft?.glow ? weigh(s, t, (k) => soft.glow![k]) : (coat.glow ?? 0));
        out.thin.push(thin);
        if (coat.own) (out.own ??= new Set()).add(out.thin.length - 1);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const k = first + j * (nu + 1) + i,
          m = k + nu + 1;
        // Two corners in one place (a triangle, the last piece of an odd polygon) make half of it nothing at all: that half isn't drawn.
        if (!same(out.pos, k, k + 1) && !same(out.pos, k + 1, m + 1)) out.index.push(k, k + 1, m + 1);
        if (!same(out.pos, m, m + 1) && !same(out.pos, k, m)) out.index.push(k, m + 1, m);
      }
    const surface = this.surfaceOf(coat);
    if (surface) this.collide(W, surface);
  }
  tri(a: P, b: P, c: P, coat: Coat) {
    this.quad(a, b, c, c, coat);
  }
  /** Flat convex polygon, anticlockwise from the front. */
  poly(pts: P[], coat: Coat) {
    for (let i = 1; i < pts.length - 1; i += 2) {
      const last = Math.min(i + 2, pts.length - 1);
      this.quad(pts[0], pts[i], pts[i + 1], pts[last], coat);
    }
  }

  /* ---- shapes ---- */
  /** Box standing on (x,y,z). `skip` leaves faces out: any of 'n','s','e','w','t','b' (n = -z). */
  box(x: number, y: number, z: number, w: number, h: number, d: number, coat: Coat, skip = '', top?: Coat) {
    const x0 = x - w / 2,
      x1 = x + w / 2,
      z0 = z - d / 2,
      z1 = z + d / 2,
      y1 = y + h;
    if (!skip.includes('s')) this.quad([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], coat);
    if (!skip.includes('n')) this.quad([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], coat);
    if (!skip.includes('e')) this.quad([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], coat);
    if (!skip.includes('w')) this.quad([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], coat);
    if (!skip.includes('t')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top ?? coat);
    if (!skip.includes('b')) this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], coat);
  }
  /** Platform with a pale lip so edges read from above. */
  ledge(x: number, y: number, z: number, w: number, h: number, d: number, coat: Coat, lip = 0xd8ccb0) {
    this.box(x, y, z, w, h, d, coat);
    const c: Coat = { tex: coat.tex, tint: lip, solid: false, uv: coat.uv, cell: 4 };
    const o = 0.012,
      b = 0.09,
      t = y + h + o;
    this.quad([x - w / 2, t, z + d / 2], [x + w / 2, t, z + d / 2], [x + w / 2, t, z + d / 2 - b], [x - w / 2, t, z + d / 2 - b], c);
    this.quad([x + w / 2, t, z - d / 2], [x - w / 2, t, z - d / 2], [x - w / 2, t, z - d / 2 + b], [x + w / 2, t, z - d / 2 + b], c);
    this.quad([x + w / 2, t, z + d / 2], [x + w / 2, t, z - d / 2], [x + w / 2 - b, t, z - d / 2], [x + w / 2 - b, t, z + d / 2], c);
    this.quad([x - w / 2, t, z - d / 2], [x - w / 2, t, z + d / 2], [x - w / 2 + b, t, z + d / 2], [x - w / 2 + b, t, z - d / 2], c);
  }
  /** Convex footprint (anticlockwise from above, [x,z]) pulled up from y0 to y1. */
  prism(foot: [number, number][], y0: number, y1: number, coat: Coat, top?: Coat) {
    const n = foot.length;
    for (let i = 0; i < n; i++) {
      const a = foot[(i + 1) % n],
        b = foot[i];
      this.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], coat);
    }
    this.poly(
      foot.map(([x, z]): P => [x, y1, z]),
      top ?? coat,
    );
    this.poly([...foot].reverse().map(([x, z]): P => [x, y0, z]), coat);
  }
  /** Turned shape: rows of [height, radius]. Facets, never smooth. */
  lathe(x: number, y: number, z: number, rows: [number, number][], n: number, coat: Coat, caps = true) {
    const p = (r: number, i: number, h: number): P => [x + r * Math.sin((i * tau) / n), y + h, z + r * Math.cos((i * tau) / n)];
    for (let k = 1; k < rows.length; k++)
      for (let i = 0; i < n; i++) {
        const [h0, r0] = rows[k - 1],
          [h1, r1] = rows[k];
        this.quad(p(r0, i, h0), p(r0, i + 1, h0), p(r1, i + 1, h1), p(r1, i, h1), coat);
      }
    if (caps) {
      const [h1, r1] = rows[rows.length - 1],
        [h0, r0] = rows[0];
      if (r1 > 0.01) this.poly(Array.from({ length: n }, (_, i) => p(r1, i, h1)), coat);
      if (r0 > 0.01) this.poly(Array.from({ length: n }, (_, i) => p(r0, n - i, h0)), coat);
    }
  }
  /** Pipe, beam or post between two points. */
  bar(a: P, b: P, r: number, coat: Coat, n = 6, r2 = r) {
    const A = new T.Vector3(...a),
      B = new T.Vector3(...b),
      v = B.clone().sub(A).normalize();
    const s = v.clone().cross(Math.abs(v.y) > 0.9 ? new T.Vector3(0, 0, 1) : new T.Vector3(0, 1, 0)).normalize(),
      t = v.clone().cross(s);
    const p = (o: V3, q: number, i: number): P =>
      o
        .clone()
        .addScaledVector(s, q * Math.cos((i * tau) / n))
        .addScaledVector(t, q * Math.sin((i * tau) / n))
        .toArray() as P;
    for (let i = 0; i < n; i++) this.quad(p(A, r, i), p(A, r, i + 1), p(B, r2, i + 1), p(B, r2, i), coat);
    this.poly(Array.from({ length: n }, (_, i) => p(B, r2, i)), coat);
    this.poly(Array.from({ length: n }, (_, i) => p(A, r, n - i)), coat);
  }
  /** Sagging cable. Decoration unless `hold`, which makes it something the hero can swing from. */
  cable(a: P, b: P, sag: number, r: number, coat: Coat, hold = false) {
    const n = 8,
      pts: P[] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]);
    }
    for (let i = 0; i < n; i++) {
      this.bar(pts[i], pts[i + 1], r, { solid: false, ...coat }, 4);
      if (hold) this.hold(pts[i], pts[i + 1], 'cable');
    }
  }
  /** Something to grab. Draw it yourself with bar(). */
  hold(a: P, b: P, kind: Bar['kind'] = 'pole', rung?: Rung): Bar {
    const bar: Bar = { a: this.world(...a), b: this.world(...b), kind, owner: null, load: 0 };
    if (rung) {
      const [x, y, z] = rung.face,
        out = this.world(a[0] + x, a[1] + y, a[2] + z).sub(bar.a).setY(0).normalize();
      bar.rung = { ...rung, face: [out.x, 0, out.z] };
    }
    this.solids.bars.add(bar);
    return bar;
  }
  /** Straight stairs from a (bottom centre) going `n` steps along +z of the frame. */
  stairs(x: number, y: number, z: number, w: number, rise: number, run: number, n: number, coat: Coat) {
    for (let i = 0; i < n; i++) this.box(x, y, z + (i + 0.5) * run, w, rise * (i + 1), run, coat, 'b');
  }
  /** Arch in a wall facing +z: opening w wide, h to the crown, in a wall of W x H, thickness d. */
  arch(x: number, y: number, z: number, W: number, H: number, w: number, h: number, d: number, coat: Coat, n = 6) {
    const r = w / 2,
      spring = h - r,
      side = (W - w) / 2;
    this.box(x - (w + side) / 2, y, z, side, H, d, coat);
    this.box(x + (w + side) / 2, y, z, side, H, d, coat);
    for (let i = 0; i < n; i++) {
      const a0 = Math.PI * (1 - i / n),
        a1 = Math.PI * (1 - (i + 1) / n);
      const x0 = x + r * Math.cos(a0),
        x1 = x + r * Math.cos(a1),
        y0 = y + spring + r * Math.sin(a0),
        y1 = y + spring + r * Math.sin(a1),
        t = y + H,
        f = z + d / 2,
        k = z - d / 2;
      this.quad([x0, y0, f], [x1, y1, f], [x1, t, f], [x0, t, f], coat);
      this.quad([x1, y1, k], [x0, y0, k], [x0, t, k], [x1, t, k], coat);
      this.quad([x0, y0, k], [x1, y1, k], [x1, y1, f], [x0, y0, f], coat);
    }
    this.quad([x - r, y + H, z + d / 2], [x + r, y + H, z + d / 2], [x + r, y + H, z - d / 2], [x - r, y + H, z - d / 2], coat);
  }
  /** Upright picture: foliage, hanging thread, banner. Base centre at x,y,z, facing +z then turned by yaw. */
  card(x: number, y: number, z: number, w: number, h: number, yaw: number, coat: Coat) {
    this.at(x, y, z, yaw, () =>
      this.quad([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0], { solid: false, double: true, ...coat }, [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]),
    );
  }
  /** Any three.js geometry, in the current frame. */
  geo(g: T.BufferGeometry, m: T.Matrix4 | null, coat: Coat) {
    const src = g.index ? g.toNonIndexed() : g;
    src.computeVertexNormals();
    const pos = src.getAttribute('position'),
      uv = src.getAttribute('uv');
    const mat = this.frame.clone();
    if (m) mat.multiply(m);
    const out = this.batch(coat),
      first = out.pos.length / 3,
      tint = new T.Color(coat.tint ?? 0xffffff),
      surface = this.surfaceOf(coat);
    const a = new T.Vector3(),
      n = new T.Vector3(),
      face: V3[] = [];
    for (let i = 0; i < pos.count; i++) {
      a.fromBufferAttribute(pos, i).applyMatrix4(mat);
      n.fromBufferAttribute(src.getAttribute('normal'), i).transformDirection(mat);
      out.pos.push(a.x, a.y, a.z);
      out.nor.push(n.x, n.y, n.z);
      out.uv.push(uv ? uv.getX(i) : a.x / 3, uv ? uv.getY(i) : a.y / 3);
      out.rgb.push(tint.r, tint.g, tint.b);
      out.glow.push(coat.glow ?? 0);
      out.thin.push(this.thinness(coat));
      out.index.push(first + i);
      face.push(a.clone());
      if (face.length === 3) {
        if (surface) this.collide(face, surface);
        face.length = 0;
      }
    }
  }
  /** Collision with nothing to see. */
  clip(x: number, y: number, z: number, w: number, h: number, d: number, surface: SurfaceName = 'stone') {
    // Build into a throwaway batch so nothing is drawn.
    const cap = this.capture,
      keep = cap ? cap.batches : this.batches;
    if (cap) cap.batches = new Map();
    else this.batches = new Map();
    this.box(x, y, z, w, h, d, { solid: surface, cell: 999 });
    if (cap) cap.batches = keep;
    else this.batches = keep;
  }

  /* ---- light and rules ---- */
  lamp(x: number, y: number, z: number, color: number, radius: number, power = 1): Lamp {
    return this.light.lamp(this.world(x, y, z), color, radius, power);
  }
  /** Axis-aligned rule volume, given like a box: centre-bottom and size. `way` is given in this frame too. */
  zone(kind: Zone['kind'], x: number, y: number, z: number, w: number, h: number, d: number, more: Partial<Zone> = {}): Zone {
    const box = new T.Box3();
    for (const i of [-0.5, 0.5]) for (const j of [0, 1]) for (const k of [-0.5, 0.5]) box.expandByPoint(this.world(x + w * i, y + h * j, z + d * k));
    const zone: Zone = { kind, box, on: true, ...more };
    if (more.way) zone.way = new T.Vector3(...more.way).transformDirection(this.frame).multiplyScalar(Math.hypot(...more.way)).toArray();
    this.solids.zones.push(zone);
    return zone;
  }

  /**
   * Build something that moves. Coordinates inside `build` are local to the returned node.
   * Not baked: it takes light at run time through its skin. Pass `surface` to make it solid.
   *   const lift = m.part(() => m.box(0,0,0,3,.3,3,{tex:'rust'}), true);
   *   lift.node.position.set(...)  // move it in area.update; riders are carried
   */
  part(build: () => void, solid = false): { node: T.Group; skin: Skin; mover: Mover | null } {
    if (typeof document === 'undefined') throw new Error('m.part() makes something that moves, and a shape is only what stands still. Do it in `live`.');
    const cap = { batches: new Map<string, Batch>(), pos: [] as number[], idx: [] as number[], surf: [] as number[] };
    const outer = this.capture;
    this.capture = cap;
    this.stack.push(new T.Matrix4());
    build();
    this.stack.pop();
    this.capture = outer;
    const node = new T.Group(),
      skin = new Skin();
    skin.uniforms.uThin.value = solid ? 0 : 1;
    this.skins.push(skin);
    this.parts.push(node);
    for (const b of cap.batches.values()) {
      const mesh = new T.Mesh(geometry(b, null), skin.material(b.tex === 'plain' ? null : texture(b.tex), { double: b.double, glow: Math.max(...b.glow) }));
      node.add(mesh);
    }
    let mover: Mover | null = null;
    if (solid && cap.idx.length) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(cap.pos, 3));
      g.setAttribute('surf', new T.BufferAttribute(new Uint8Array(cap.surf), 1));
      g.setIndex(cap.idx);
      mover = this.solids.addMover(new Mover(node, g));
    }
    return { node, skin, mover };
  }
  /** Light all moving parts made by part(). The game calls this every frame. */
  lightParts(dt: number) {
    const p = new T.Vector3();
    for (const s of this.skins) {
      const mesh = s.materials[0] && this.owners.get(s);
      if (mesh) s.light(this.light, mesh.getWorldPosition(p), dt);
    }
  }
  private owners = new Map<Skin, T.Object3D>();
  private parts: T.Group[] = [];
  /** Put a part into the world. */
  place(part: { node: T.Group; skin: Skin }, x: number, y: number, z: number, yaw = 0) {
    part.node.position.copy(this.world(x, y, z));
    part.node.rotation.y = yaw + Math.atan2(this.frame.elements[8], this.frame.elements[10]);
    this.group.add(part.node);
    this.owners.set(part.skin, part.node);
    return part;
  }

  /* ---- finish ---- */
  /** Hand over collision, bake light and make the meshes. Yields every `budget` milliseconds so a loading line can animate. */
  async finish(progress?: (done: number) => void, budget = 24) {
    this.solids.setStatic(solidGeometry(this.collider()));
    const bake = this.bake();
    let slice = performance.now(),
      step = bake.next();
    while (!step.done) {
      if (performance.now() - slice > budget) {
        progress?.(step.value);
        await new Promise((r) => setTimeout(r));
        slice = performance.now();
      }
      step = bake.next();
    }
    for (const b of step.value) this.group.add(sceneryMesh(b));
  }
  /** Lay other colours on what is built, before its light is baked in. */
  dye(over: (b: Batch) => void) {
    for (const b of this.batches.values()) over(b);
  }
  /** Everything solid so far. */
  collider(): Collider {
    return { pos: new Float32Array(this.cPos), surf: new Uint8Array(this.cSurf), index: new Uint32Array(this.cIdx) };
  }
  /** Light every corner, against the solids that are in place now. Yields how far along it is, 0..1, every few dozen corners. */
  *bake(): Generator<number, Baked[]> {
    const out: Baked[] = [];
    const rays = sphere(14);
    const c = new T.Color(),
      p = new T.Vector3(),
      n = new T.Vector3();
    const total = [...this.batches.values()].reduce((s, b) => s + b.pos.length / 3, 0);
    let done = 0;
    // Same place, same normal, same light: big levels share most of their corners.
    const memo = new Map<string, [number, number, number]>();
    for (const b of this.batches.values()) {
      const rgb = new Float32Array(b.rgb.length);
      for (let i = 0; i < b.pos.length / 3; i++) {
        p.fromArray(b.pos, i * 3);
        n.fromArray(b.nor, i * 3);
        const own = !!b.own?.has(i),
          k = `${own ? 'o' : ''}${(p.x * 20) | 0},${(p.y * 20) | 0},${(p.z * 20) | 0},${(n.x * 4) | 0},${(n.y * 4) | 0},${(n.z * 4) | 0}`;
        // What shines by itself takes nothing from any lamp.
        let l = blind || b.glow[i] >= 1 ? WHITE : memo.get(k);
        if (!l) {
          this.light.bake(p, n, c, rays, own);
          memo.set(k, (l = [c.r, c.g, c.b]));
        }
        // Paint on a wall, a mat, a kerb's pale lip: these belong to what they lie on, and that never opens up.
        if (b.thin[i] === 0.5 && !blind) b.thin[i] = this.solids.distance(p, 0.14) < 0.14 ? 0 : 1;
        const g = b.glow[i];
        for (let j = 0; j < 3; j++) rgb[i * 3 + j] = b.rgb[i * 3 + j] * (l[j] * (1 - Math.min(1, g)) + g);
        if (!(++done % 64)) yield done / total;
      }
      out.push({
        tex: b.tex,
        double: b.double,
        sway: b.sway,
        pos: new Float32Array(b.pos),
        nor: new Float32Array(b.nor),
        uv: new Float32Array(b.uv),
        rgb,
        thin: b.thin.some((v) => v > 0) ? new Float32Array(b.thin) : null,
        index: b.pos.length / 3 > 65535 ? new Uint32Array(b.index) : new Uint16Array(b.index),
      });
    }
    this.batches.clear();
    return out;
  }
  dispose() {
    this.group.traverse((o) => {
      // Snow is points, and a thread a line.
      if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Line) {
        o.geometry.dispose();
        if (o instanceof T.InstancedMesh) o.dispose();
        for (const m of [o.material].flat()) (m as T.Material).dispose();
      }
    });
    this.group.removeFromParent();
    // Many a part hangs on some thing or other, and not in the group: a lever, a seal, a limb of an opponent.
    for (const p of this.parts) for (const o of p.children) if (o instanceof T.Mesh) o.geometry.dispose();
    this.parts = [];
  }
}
export function solidGeometry(c: Collider) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(c.pos, 3));
  g.setAttribute('surf', new T.BufferAttribute(c.surf, 1));
  g.setIndex(new T.BufferAttribute(c.index, 1));
  return g;
}
export function sceneryMesh(b: Baked): T.Mesh<T.BufferGeometry, T.ShaderMaterial> {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(b.pos, 3));
  g.setAttribute('normal', new T.BufferAttribute(b.nor, 3));
  g.setAttribute('uv', new T.BufferAttribute(b.uv, 2));
  g.setAttribute('color', new T.BufferAttribute(b.rgb, 3));
  if (b.thin) g.setAttribute('thin', new T.BufferAttribute(b.thin, 1));
  g.setIndex(new T.BufferAttribute(b.index, 1));
  const mesh = new T.Mesh(g, worldMaterial(b.tex === 'plain' ? null : texture(b.tex), { double: b.double, sway: b.sway, thin: !!b.thin }));
  mesh.name = 'scenery:' + b.tex;
  return mesh;
}
function geometry(b: Batch, rgb: Float32Array | null) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(b.nor, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2));
  g.setAttribute('color', rgb ? new T.BufferAttribute(rgb, 3) : new T.Float32BufferAttribute(b.rgb, 3));
  g.setIndex(b.index);
  return g;
}
