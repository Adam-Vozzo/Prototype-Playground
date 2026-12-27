/** Writes the far world's triangles into flat arrays: a few plain shapes, every corner with its paint, its light and the room it stands in for. No three.js here, so it runs in Node too. */

export type P3 = [number, number, number];
type Q = [number, number];

/** Sheets the far world is painted with, in the order they lie in its texture. Metres one sheet covers; 0 for those fitted to a shape. The last ones have holes in them. */
export const sheets = {
  plain: 3, blackoak: 4, girder: 2, underboards: 3, plank: 3, wetwood: 3, brick: 4, vatbrick: 4, timbered: 4, plaster: 4, shingle: 4, snowroof: 4, iron: 3, corrugate: 3, twist: 1.2, thrum: 3, weave: 4, damask: 4, quilt: 4, spools: 4,
  dustboard: 3, rubble: 3, mossfelt: 3, turf: 4, setts: 3, ruinbrick: 4, bankearth: 4, folded: 4, roughway: 4, tally: 2, strungwall: 3, boneplaster: 4, limewood: 3, greyfelt: 3, lint: 4, verdigris: 3, clay: 2, lancet: 0, window: 0, swatches: 0,
  numeral: 0, fringe: 0, crackboards: 3, eaten: 3,
} as const;
export type Sheet = keyof typeof sheets;
export const sheetNames = Object.keys(sheets) as Sheet[];
/** From this one on they are cut out. */
export const CUT = sheetNames.indexOf('numeral');

export interface Mat {
  tex: Sheet;
  tint: number;
  /** Metres per sheet, if not the usual. */
  uv?: number;
  /** 0..1 how much of its light is its own. */
  glow?: number;
  /** 0..1 lamplight on it from nearby. */
  warm?: number;
  /** 1 open to the light, 0 none gets there. */
  ao?: number;
  /** 0..1 how much of the sun comes through it from behind. */
  thin?: number;
}

/** Arrays that grow. They start large enough for all of it, because growing one takes 30 ms. */
class Pile<A extends Float32Array | Uint8Array | Int8Array | Uint32Array> {
  n = 0;
  data: A;
  private make: (n: number) => A;
  constructor(make: (n: number) => A, start: number) {
    this.make = make;
    this.data = make(start);
  }
  push(...v: number[]) {
    if (this.n + v.length > this.data.length) {
      const old = this.data;
      this.data = this.make(old.length * 2);
      this.data.set(old);
    }
    for (const x of v) this.data[this.n++] = x;
  }
  done() {
    return this.data.slice(0, this.n) as A;
  }
}
const F = (n: number) => new Float32Array(n),
  U = (n: number) => new Uint8Array(n),
  I = (n: number) => new Int8Array(n);
const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  size = (a: P3) => Math.hypot(...a) || 1,
  /** Square to f and as level as it gets; for what stands upright, along z. (Not to be asked of `size`, which calls nothing 1: every upright under 20 m was drawn as a line.) */
  aside = (f: P3, up: P3 = [0, 1, 0]): P3 => {
    const s = cross(f, up);
    return Math.hypot(...s) < Math.hypot(...f) * 0.05 ? cross(f, [1, 0, 0]) : s;
  },
  add = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const lerp = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const byte = (hex: number): P3 => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];

export class Brush {
  pos = new Pile(F, 1 << 21);
  uvs = new Pile(F, 1 << 20);
  /** Normal, and how open to the light. */
  nrm = new Pile(I, 1 << 21);
  /** Tint, and which sheet. */
  tone = new Pile(U, 1 << 21);
  /** Room it stands in for (0 none), lamplight, own light. */
  misc = new Pile(U, 1 << 21);
  index = new Pile((n) => new Uint32Array(n), 1 << 20);
  /** Soft lights: middle, corner and size, colour and how bright, room, how much it wanders. */
  halo = { pos: new Pile(F, 1 << 12), way: new Pile(F, 1 << 12), tone: new Pile(U, 1 << 12), misc: new Pile(U, 1 << 12), index: new Pile((n) => new Uint32Array(n), 1 << 12) };
  /** Threads side by side: sheets of lines that thin out to a haze. `s` metres across them, spacing, thickness; colour and how solid; room. */
  veil = { pos: new Pile(F, 1 << 12), way: new Pile(F, 1 << 12), tone: new Pile(U, 1 << 12), misc: new Pile(U, 1 << 12), index: new Pile((n) => new Uint32Array(n), 1 << 12) };
  /** Where chimneys end. */
  smoke: P3[] = [];
  room = 0;
  private seed = 7;
  /** Where and how turned what is being drawn stands. */
  private spot: { x: number; y: number; z: number; c: number; s: number } | null = null;
  /** Draw something in its own space, stood at a point and turned (yaw 0 faces south, a quarter turn east). Not nested. */
  at(x: number, y: number, z: number, yaw: number, draw: () => void) {
    this.spot = { x, y, z, c: Math.cos(yaw), s: Math.sin(yaw) };
    draw();
    this.spot = null;
  }
  /** Things that are put away whole or not at all, as stretches of the index. A chimney's cap may not stay in the sky when its shaft is in the way of a room. */
  things: [from: number, to: number][] = [];
  /** From that space to the world. */
  out(p: P3): P3 {
    const o = this.spot;
    return o ? [o.x + p[0] * o.c + p[2] * o.s, o.y + p[1], o.z - p[0] * o.s + p[2] * o.c] : p;
  }
  /** Same numbers every time. */
  rand = () => {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  };
  pick = (a: number, b: number) => a + (b - a) * this.rand();
  reseed(n: number) {
    this.seed = n * 7919 + 13;
  }
  get tris() {
    return this.index.n / 3;
  }

  /** Corners anticlockwise as seen from the front. */
  quad(a: P3, b: P3, c: P3, d: P3, m: Mat, uv?: [Q, Q, Q, Q] | null, ao?: [number, number, number, number], smooth?: P3[], tints?: number[]) {
    const n = cross(sub(c, a), sub(d, b)),
      l = size(n),
      base = this.pos.n / 3,
      t = byte(m.tint),
      sheet = sheetNames.indexOf(m.tex);
    if (!uv) {
      const k = m.uv ?? (sheets[m.tex] || 1),
        x = Math.abs(n[0]),
        y = Math.abs(n[1]),
        z = Math.abs(n[2]);
      uv = [a, b, c, d].map((p): Q => (y > x && y > z ? [p[0] / k, p[2] / k] : x > z ? [p[2] / k, p[1] / k] : [p[0] / k, p[1] / k])) as [Q, Q, Q, Q];
    }
    const o = this.spot,
      nx = o ? n[0] * o.c + n[2] * o.s : n[0],
      nz = o ? n[2] * o.c - n[0] * o.s : n[2];
    [a, b, c, d].forEach((q, i) => {
      const p = this.out(q);
      this.pos.push(p[0], p[1], p[2]);
      this.uvs.push(uv![i][0], uv![i][1]);
      const N = smooth?.[i];
      if (N) this.nrm.push(N[0] * 127, N[1] * 127, N[2] * 127, (m.ao ?? 1) * (ao?.[i] ?? 1) * 127);
      else this.nrm.push((nx / l) * 127, (n[1] / l) * 127, (nz / l) * 127, (m.ao ?? 1) * (ao?.[i] ?? 1) * 127);
      const own = tints ? byte(tints[i]) : t;
      this.tone.push(own[0], own[1], own[2], sheet);
      this.misc.push(this.room, (m.warm ?? 0) * 255, (m.glow ?? 0) * 255, (m.thin ?? 0) * 255);
    });
    if (c === d) this.index.push(base, base + 1, base + 2);
    else this.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  /**
   * Rounded ground: a net of points, n along by m across, so that `at(i, j)` with i to the right and j away from you is seen from above. Smooth light. `mat` gives each
   * square its paint, or null for none; it is asked for its middle.
   */
  net(n: number, m: number, at: (i: number, j: number) => P3, mat: (i: number, j: number, mid: P3) => Mat | null) {
    const p: P3[] = [],
      q: P3[] = [];
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) p.push(at(i, j));
    const P = (i: number, j: number) => p[Math.min(m - 1, Math.max(0, j)) * n + Math.min(n - 1, Math.max(0, i))];
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const c = cross(sub(P(i + 1, j), P(i - 1, j)), sub(P(i, j + 1), P(i, j - 1))),
          l = size(c);
        q.push([c[0] / l, c[1] / l, c[2] / l]);
      }
    for (let j = 1; j < m; j++)
      for (let i = 1; i < n; i++) {
        const k = [(j - 1) * n + i - 1, (j - 1) * n + i, j * n + i, j * n + i - 1],
          c = k.map((g) => p[g]),
          mid: P3 = [(c[0][0] + c[2][0]) / 2, (c[0][1] + c[2][1]) / 2, (c[0][2] + c[2][2]) / 2],
          t = mat(i, j, mid);
        if (t) this.quad(c[0], c[1], c[2], c[3], t, null, undefined, k.map((g) => q[g]));
      }
  }
  tri(a: P3, b: P3, c: P3, m: Mat) {
    this.quad(a, b, c, c, m);
  }
  /** One more corner, halfway from one to another. */
  private between(u: number, v: number) {
    for (const [pile, n] of [[this.pos, 3], [this.uvs, 2], [this.nrm, 4], [this.tone, 4], [this.misc, 4]] as [Pile<Float32Array>, number][])
      for (let j = 0; j < n; j++) pile.push((pile.data[u * n + j] + pile.data[v * n + j]) / 2);
    return this.pos.n / 3 - 1;
  }
  /** Put the triangle at `i` under a room's number, with corners of its own: those next to it stay as they are. */
  apart(i: number, room: number) {
    for (let k = i; k < i + 3; k++) {
      const u = this.index.data[k],
        own = this.between(u, u);
      this.index.data[k] = own;
      this.misc.data[own * 4] = room;
    }
  }
  /** Cut the triangle at `i` in two across its longest side, if that is longer than `least`: one half stays there, the other goes to the end. */
  halve(i: number, least: number) {
    const at = this.index.data,
      p = this.pos.data,
      side = (k: number) => {
        const [u, v] = [at[i + k] * 3, at[i + ((k + 1) % 3)] * 3];
        return Math.hypot(p[u] - p[v], p[u + 1] - p[v + 1], p[u + 2] - p[v + 2]);
      },
      sides = [side(0), side(1), side(2)],
      k = sides.indexOf(Math.max(...sides));
    if (sides[k] <= least) return false;
    const [u, v, w] = [at[i + k], at[i + ((k + 1) % 3)], at[i + ((k + 2) % 3)]],
      mid = this.between(u, v);
    this.index.data.set([u, mid, w], i);
    this.index.push(mid, v, w);
    return true;
  }
  /** Faces: any of n s e w t b. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: Mat, faces = 'nsewtb', top?: Mat) {
    const has = (f: string) => faces.includes(f);
    if (has('s')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], m);
    if (has('n')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], m);
    if (has('e')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], m);
    if (has('w')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], m);
    if (has('t')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], top ?? m);
    if (has('b')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], m);
  }
  /** A timber from a to b, w wide and h high. `ends`: draw them. */
  beam(a: P3, b: P3, w: number, h: number, m: Mat, ends = false, up: P3 = [0, 1, 0]) {
    const f = sub(b, a),
      len = size(f);
    let side = aside(f, up);
    const s = size(side);
    side = [side[0] / s, side[1] / s, side[2] / s];
    const u0 = cross(side, f),
      v = [u0[0] / len, u0[1] / len, u0[2] / len] as P3,
      k = m.uv ?? (sheets[m.tex] || 1),
      ring: Q[] = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]],
      at = (o: P3, q: Q) => add(add(o, side, q[0]), v, q[1]);
    ring.forEach((q, i) => {
      const r = ring[(i + 1) % 4],
        e = (i % 2 ? h : w) / k,
        L = len / k;
      this.quad(at(b, q), at(b, r), at(a, r), at(a, q), m, [[0, L], [e, L], [e, 0], [0, 0]]);
    });
    if (ends) {
      this.quad(at(a, ring[0]), at(a, ring[1]), at(a, ring[2]), at(a, ring[3]), m);
      this.quad(at(b, ring[1]), at(b, ring[0]), at(b, ring[3]), at(b, ring[2]), m);
    }
  }
  /** A cord of three sides, hanging down `sag` metres in the middle. */
  rope(a: P3, b: P3, r: number, m: Mat, sag = 0, parts = sag ? 5 : 1) {
    let p = a;
    for (let i = 1; i <= parts; i++) {
      const t = i / parts,
        q = lerp(a, b, t);
      q[1] -= sag * 4 * t * (1 - t);
      this.tube(p, q, r, r, 3, m);
      p = q;
    }
  }
  tube(a: P3, b: P3, ra: number, rb: number, n: number, m: Mat, turn = 0) {
    const f = sub(b, a),
      len = size(f);
    const side = aside(f),
      s = size(side),
      x: P3 = [side[0] / s, side[1] / s, side[2] / s],
      y0 = cross(x, f),
      y: P3 = [y0[0] / len, y0[1] / len, y0[2] / len],
      k = m.uv ?? (sheets[m.tex] || 1),
      round = (Math.max(ra, rb) * Math.PI * 2) / k,
      on = (o: P3, r: number, i: number) => {
        const g = (i / n) * Math.PI * 2 + turn;
        return add(add(o, x, Math.cos(g) * r), y, Math.sin(g) * r);
      };
    for (let i = 0; i < n; i++)
      this.quad(on(b, rb, i), on(b, rb, i + 1), on(a, ra, i + 1), on(a, ra, i), m, [[(i / n) * round, len / k], [((i + 1) / n) * round, len / k], [((i + 1) / n) * round, 0], [(i / n) * round, 0]]);
  }
  /** Turned about an upright line: rings of [height, radius], from the bottom up. */
  lathe(x: number, z: number, rings: Q[], n: number, m: Mat, turn = 0, squash = 1) {
    const k = m.uv ?? (sheets[m.tex] || 1);
    let v = 0;
    for (let j = 1; j < rings.length; j++) {
      const [y0, r0] = rings[j - 1],
        [y1, r1] = rings[j],
        rise = Math.hypot(y1 - y0, r1 - r0) / k,
        round = (Math.max(r0, r1) * Math.PI * 2) / k,
        on = (r: number, y: number, i: number): P3 => {
          const g = (i / n) * Math.PI * 2 + turn;
          return [x + Math.sin(g) * r, y, z + Math.cos(g) * r * squash];
        };
      for (let i = 0; i < n; i++)
        this.quad(on(r0, y0, i), on(r0, y0, i + 1), on(r1, y1, i + 1), on(r1, y1, i), m, [[(i / n) * round, v], [((i + 1) / n) * round, v], [((i + 1) / n) * round, v + rise], [(i / n) * round, v + rise]]);
      v += rise;
    }
  }
  /** A flat sheet of any outline, seen from above, or with `under` from below. */
  slab(ring: [x: number, z: number][], y: number, m: Mat, under = false) {
    const mid = ring.reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length], [0, 0]),
      c: P3 = [mid[0], y, mid[1]],
      flip = turned(ring) !== under;
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length],
        a: P3 = [p[0], y, p[1]],
        b: P3 = [q[0], y, q[1]];
      if (flip) this.tri(c, b, a, m);
      else this.tri(c, a, b, m);
    });
  }
  /** Walls up round an outline; `top`: where its corners are at the top, if not straight over. */
  wall(ring: [x: number, z: number][], y0: number, y1: number, m: Mat, top?: [x: number, z: number][]) {
    const k = m.uv ?? (sheets[m.tex] || 1),
      up = top ?? ring,
      flip = turned(ring);
    let s = 0;
    ring.forEach((p, i) => {
      const j = (i + 1) % ring.length,
        q = ring[j],
        l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        c: [P3, P3, P3, P3] = [[p[0], y0, p[1]], [q[0], y0, q[1]], [up[j][0], y1, up[j][1]], [up[i][0], y1, up[i][1]]],
        t: [Q, Q, Q, Q] = [[s / k, y0 / k], [(s + l) / k, y0 / k], [(s + l) / k, y1 / k], [s / k, y1 / k]];
      if (flip) this.quad(c[1], c[0], c[3], c[2], m, [t[1], t[0], t[3], t[2]]);
      else this.quad(...c, m, t);
      s += l;
    });
  }
  /** A pitched roof over a rectangle, ridge along the longer side unless told. `over`: how far the eaves stick out. */
  roof(x0: number, z0: number, x1: number, z1: number, y: number, rise: number, m: Mat, gable?: Mat, along: 'x' | 'z' = x1 - x0 > z1 - z0 ? 'x' : 'z', over = 0.5) {
    const k = m.uv ?? (sheets[m.tex] || 1),
      half = (along === 'x' ? z1 - z0 : x1 - x0) / 2,
      slope = Math.hypot(half, rise) / half,
      drop = (rise / half) * over,
      t = (l: number, w: number): [Q, Q, Q, Q] => [[0, 0], [l / k, 0], [l / k, w / k], [0, w / k]],
      w = (half + over) * slope;
    if (along === 'x') {
      const c = (z0 + z1) / 2,
        [a, b] = [x0 - over, x1 + over];
      this.quad([a, y - drop, z1 + over], [b, y - drop, z1 + over], [b, y + rise, c], [a, y + rise, c], m, t(b - a, w));
      this.quad([b, y - drop, z0 - over], [a, y - drop, z0 - over], [a, y + rise, c], [b, y + rise, c], m, t(b - a, w));
      if (gable) {
        this.tri([x1, y, z1], [x1, y, z0], [x1, y + rise, c], gable);
        this.tri([x0, y, z0], [x0, y, z1], [x0, y + rise, c], gable);
      }
    } else {
      const c = (x0 + x1) / 2,
        [a, b] = [z0 - over, z1 + over];
      this.quad([x1 + over, y - drop, b], [x1 + over, y - drop, a], [c, y + rise, a], [c, y + rise, b], m, t(b - a, w));
      this.quad([x0 - over, y - drop, a], [x0 - over, y - drop, b], [c, y + rise, b], [c, y + rise, a], m, t(b - a, w));
      if (gable) {
        this.tri([x0, y, z1], [x1, y, z1], [c, y + rise, z1], gable);
        this.tri([x1, y, z0], [x0, y, z0], [c, y + rise, z0], gable);
      }
    }
  }
  /** Something flat on a wall: middle of its lower edge, the way the wall faces (yaw 0 south, a quarter turn east), its size, and how far off the wall. */
  pane(x: number, y: number, z: number, yaw: number, w: number, h: number, m: Mat, uv: [Q, Q, Q, Q] = [[0, 0], [1, 0], [1, 1], [0, 1]], off = 0.12) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      at = (a: number, b: number): P3 => [x + c * a + s * off, y + b, z - s * a + c * off];
    this.quad(at(-w / 2, 0), at(w / 2, 0), at(w / 2, h), at(-w / 2, h), m, uv);
  }
  /** A soft light in the air. `wander`: metres it drifts about. */
  light(x: number, y: number, z: number, r: number, color: number, power = 0.6, wander = 0) {
    const h = this.halo,
      base = h.pos.n / 3,
      t = byte(color);
    [x, y, z] = this.out([x, y, z]);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      h.pos.push(x, y, z);
      h.way.push(a, b, r, wander);
      h.tone.push(t[0], t[1], t[2], power * 255);
      h.misc.push(this.room, (base * 37) & 255, 0, 0);
    }
    h.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  /** A sheet of threads running from the edge ab to the edge dc. `gap` between two of them, `r` how thick, `solid` how much one hides. */
  threads(a: P3, b: P3, c: P3, d: P3, gap: number, r: number, color: number, solid = 1) {
    const v = this.veil,
      base = v.pos.n / 3,
      t = byte(color),
      w = size(sub(b, a));
    [a, b, c, d].forEach((q, i) => {
      const p = this.out(q);
      v.pos.push(p[0], p[1], p[2]);
      v.way.push(i === 1 || i === 2 ? w : 0, i > 1 ? size(sub(d, a)) : 0, gap, r);
      v.tone.push(t[0], t[1], t[2], solid * 255);
      v.misc.push(this.room, 0, 0, 0);
    });
    v.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}
/** Which way round is an outline drawn? True: clockwise as seen from above (x to the right, z towards you). */
function turned(ring: [x: number, z: number][]) {
  return ring.reduce((s, p, i) => s + p[0] * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * p[1], 0) > 0;
}
