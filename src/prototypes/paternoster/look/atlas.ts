/**
 * The one texture: 64 little hand-coded tiles, 64 × 64 each. Most are near-white so vertex colour does the tinting;
 * pictures, signs and warnings bring their own colours. Everything is painted into a wrapping pixel buffer, so tiles
 * meet at the edges. At play distance a metre is about 24 game pixels: marks thinner than 3 texels won't be seen.
 */
import * as THREE from 'three';
import { makeRng, type Rng } from '../core/rng';
import { smallGlyph } from './font';
import { ATLAS_COLS, TILE_PX as N, TILES, type Tile } from './tiles';

export type Pen = CanvasRenderingContext2D;

const g = (v: number): number => {
  const k = Math.max(0, Math.min(255, Math.round(v)));
  return (k << 16) | (k << 8) | k;
};

/** A 64 × 64 square that wraps. (0, 0) is the top left. */
class Tex {
  readonly d = new Float32Array(N * N * 4);
  constructor(readonly r: Rng) {}
  private at(x: number, y: number): number {
    return ((((Math.floor(y) % N) + N) % N) * N + (((Math.floor(x) % N) + N) % N)) * 4;
  }
  base(c: number): this {
    return this.rect(0, 0, N, N, c);
  }
  put(x: number, y: number, c: number, a = 1): void {
    const i = this.at(x, y);
    const d = this.d;
    d[i] += (((c >> 16) & 255) - d[i]) * a;
    d[i + 1] += (((c >> 8) & 255) - d[i + 1]) * a;
    d[i + 2] += ((c & 255) - d[i + 2]) * a;
    d[i + 3] = Math.max(d[i + 3], 255 * (a >= 1 ? 1 : 0));
  }
  rect(x: number, y: number, w: number, h: number, c: number, a = 1): this {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(x + i, y + j, c, a);
    return this;
  }
  frame(x: number, y: number, w: number, h: number, t: number, c: number, a = 1): this {
    return this.rect(x, y, w, t, c, a).rect(x, y + h - t, w, t, c, a).rect(x, y + t, t, h - 2 * t, c, a).rect(x + w - t, y + t, t, h - 2 * t, c, a);
  }
  /** Multiply brightness. */
  mul(x: number, y: number, k: number): void {
    const i = this.at(x, y);
    this.d[i] *= k;
    this.d[i + 1] *= k;
    this.d[i + 2] *= k;
  }
  shade(x: number, y: number, w: number, h: number, k: number): this {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.mul(x + i, y + j, k);
    return this;
  }
  each(f: (x: number, y: number) => number): this {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) this.mul(x, y, f(x, y));
    return this;
  }
  hole(x: number, y: number, w: number, h: number, alpha = 0): this {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const k = this.at(x + i, y + j);
        this.d[k + 3] = alpha;
      }
    return this;
  }
  disc(cx: number, cy: number, rad: number, c: number, a = 1): this {
    for (let y = -Math.ceil(rad); y <= rad; y++) for (let x = -Math.ceil(rad); x <= rad; x++) if (x * x + y * y <= rad * rad) this.put(cx + x, cy + y, c, a);
    return this;
  }
  line(x0: number, y0: number, x1: number, y1: number, w: number, c: number, a = 1): this {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= n; i++) this.rect(Math.round(x0 + ((x1 - x0) * i) / n - w / 2 + 0.01), Math.round(y0 + ((y1 - y0) * i) / n - w / 2 + 0.01), w, w, c, a);
    return this;
  }
  /** Smooth value noise that wraps, −1…1. `cells` across the tile. */
  field(cells: number, cellsY = cells): (x: number, y: number) => number {
    const v = Array.from({ length: cells * cellsY }, () => this.r() * 2 - 1);
    return (x, y) => {
      const fx = (((x / N) % 1) + 1) % 1 * cells;
      const fy = (((y / N) % 1) + 1) % 1 * cellsY;
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const s = (t: number) => t * t * (3 - 2 * t);
      const tx = s(fx - x0);
      const ty = s(fy - y0);
      const q = (i: number, j: number) => v[(j % cellsY) * cells + (i % cells)];
      return (q(x0, y0) * (1 - tx) + q(x0 + 1, y0) * tx) * (1 - ty) + (q(x0, y0 + 1) * (1 - tx) + q(x0 + 1, y0 + 1) * tx) * ty;
    };
  }
  /** Blotches: big soft ones and smaller ones on top. */
  blotch(amount: number, cells = 4): this {
    const a = this.field(cells);
    const b = this.field(cells * 3);
    return this.each((x, y) => 1 + amount * (a(x, y) * 0.7 + b(x, y) * 0.45));
  }
  speck(amount: number, size = 2): this {
    for (let y = 0; y < N; y += size) for (let x = 0; x < N; x += size) this.shade(x, y, size, size, 1 + (this.r() - 0.5) * 2 * amount);
    return this;
  }
  /** Dirt that has run down from somewhere. */
  drips(n: number, c: number, a: number, y0 = -1): this {
    for (let i = 0; i < n; i++) {
      const x = this.r.int(0, N - 1);
      const top = y0 >= 0 ? y0 : this.r.int(0, N - 1);
      const len = this.r.int(8, 26);
      const w = this.r.int(2, 4);
      for (let j = 0; j < len; j++) this.rect(x + (j > len * 0.6 ? 1 : 0), top + j, Math.max(1, Math.round(w * (1 - j / len) + 0.6)), 1, c, a * (1 - j / len));
    }
    return this;
  }
  /** Patches where a colour shows through, with a ragged edge. */
  patch(c: number, a: number, level: number, cells = 5): this {
    const f = this.field(cells);
    const h = this.field(cells * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (f(x, y) + h(x, y) * 0.45 > level) this.put(x, y, c, a);
    return this;
  }
  crack(x: number, y: number, len: number, c: number, a: number): this {
    let dir = this.r.range(0, 6.28);
    for (let i = 0; i < len; i++) {
      this.rect(x, y, 2, 1, c, a);
      dir += this.r.range(-0.5, 0.5);
      x += Math.cos(dir) * 1.4;
      y += Math.sin(dir) * 1.4;
    }
    return this;
  }
  text(s: string, x: number, y: number, c: number, k = 1, a = 1): this {
    for (const ch of s) {
      const q = smallGlyph(ch);
      if (q) for (let j = 0; j < q.h; j++) for (let i = 0; i < q.w; i++) if (q.on(i, j)) this.rect(x + i * k, y + j * k, k, k, c, a);
      x += (q && ch === 'I' ? 6 : 6) * k;
    }
    return this;
  }
  /** Lines of type nobody will ever read. */
  scrawl(x: number, y: number, w: number, rows: number, gap: number, c: number, a = 1, t = 2): this {
    for (let j = 0; j < rows; j++) {
      const end = j === rows - 1 ? w * this.r.range(0.35, 0.7) : w * this.r.range(0.86, 1);
      for (let i = 0; i < end; ) {
        const n = this.r.int(3, 9);
        this.rect(x + i, y + j * gap, Math.min(n, end - i), t, c, a);
        i += n + 2;
      }
    }
    return this;
  }
}

// The palette in `design.md`: chalk blue and cream gloss, apricot lamps, plum shadows, one hazard yellow.
const CREAM = 0xf2e8cf;
const CHALK = 0x7f9db8;
const NAVY = 0x2f3f56;
const PLUM = 0x2a1e24;
const BRICK = 0xa8503a;
const OCHRE = 0xd79a3c;
const APRICOT = 0xffc27a;

/** The Authority's mark: a stair climbing past a door that doesn't stop. */
const mark = (t: Tex, x: number, y: number, k: number, c: number, a = 1) => {
  for (let i = 0; i < 4; i++) t.rect(x + i * 2 * k, y + (6 - i * 2) * k, 2 * k, (2 + i * 2) * k, c, a);
  t.rect(x, y, 2 * k, 2 * k, c, a);
};

const weave = (t: Tex, size: number, lo: number) => t.each((x, y) => ((Math.floor(x / size) + Math.floor(y / size)) % 2 ? 1 : lo));

const PAINT: Record<Tile, (t: Tex, r: Rng) => void> = {
  plain: (t) => void t.base(0xffffff),
  grime: (t) => void t.base(g(240)).blotch(0.07).drips(7, 0x2a2420, 0.16).speck(0.025, 2),
  concrete: (t, r) => {
    t.base(g(218)).blotch(0.1, 3).speck(0.05, 2);
    for (const y of [15, 31, 47, 63]) t.shade(0, y, N, 1, 0.9);
    for (let i = 0; i < 12; i++) t.rect(r.int(0, 63), r.int(0, 63), 2, 2, 0x3a3430, 0.35);
    t.crack(10, 8, 24, 0x2a2624, 0.35).drips(4, 0x2c2622, 0.14);
  },
  panel: (t, r) => {
    // pebble-dash in a cast frame: the joint grid is the look
    t.base(g(212)).blotch(0.07, 3);
    for (let i = 0; i < 230; i++) {
      const x = r.int(3, 60);
      const y = r.int(3, 60);
      const v = r();
      t.rect(x, y, 2, 2, v < 0.5 ? g(240) : v < 0.8 ? 0x8f857a : 0xb99a80, v < 0.5 ? 0.75 : 0.5);
    }
    t.frame(0, 0, 64, 64, 2, 0x2c2628, 0.78).frame(2, 2, 60, 60, 1, g(250), 0.35);
    t.drips(5, 0x2c2420, 0.25, 2);
    t.rect(0, 0, N, 1, 0x5a4a44, 0.6);
  },
  halfwall: (t, r) => {
    t.base(CREAM).blotch(0.05, 3);
    t.rect(0, 26, N, 38, CHALK);
    // gloss picks up soft upright highlights; the line above it was ruled by hand
    for (let y = 28; y < 62; y++) for (let x = 0; x < N; x++) t.mul(x, y, 1 + 0.09 * Math.sin((x / N) * Math.PI * 4 + 0.6) + 0.05 * Math.sin((x / N) * Math.PI * 10));
    for (let x = 0; x < N; x++) t.rect(x, 24 + Math.round(Math.sin((x / N) * Math.PI * 2) * 0.7), 1, 3, NAVY, 0.92);
    t.rect(0, 58, N, 6, NAVY, 0.75);
    for (let i = 0; i < 9; i++) t.rect(r.int(0, 63), r.int(44, 56), r.int(4, 11), 1, r() < 0.5 ? NAVY : 0xd8dde0, 0.35);
    t.rect(20, 34, 4, 3, CREAM, 0.8).rect(23, 36, 3, 2, CREAM, 0.8).rect(49, 47, 5, 3, 0xb9c4c8, 0.8);
    t.drips(3, 0x6b4a34, 0.22, 27);
  },
  lino: (t, r) => {
    t.base(g(226));
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) if ((i + j) % 2) t.shade(i * 32, j * 32, 32, 32, 0.93);
    t.blotch(0.045, 6);
    for (let i = 0; i < 40; i++) t.rect(r.int(0, 63), r.int(0, 63), r.int(2, 5), 1, r() < 0.5 ? g(255) : 0x6a5a50, 0.22);
    t.each((x, y) => (x % 32 === 0 || y % 32 === 0 ? 0.9 : 1));
  },
  terrazzo: (t, r) => {
    t.base(g(222)).blotch(0.035, 3);
    const chips = [0xffffff, 0xb08a78, 0x8a8f96, 0xe6cfa8, 0x6f665f];
    for (let i = 0; i < 120; i++) {
      const c = r.pick(chips);
      const x = r.int(0, 63);
      const y = r.int(0, 63);
      t.rect(x, y, r.int(2, 4), 2, c, 0.32).rect(x + 1, y + 1, 2, 2, c, 0.3);
    }
    // a brass strip every metre, as they did it
    t.rect(0, 0, 2, N, 0xb0925a, 0.55).rect(0, 0, N, 2, 0xb0925a, 0.55);
  },
  tilefloor: (t, r) => {
    t.base(g(226));
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) t.shade(i * 32, j * 32, 32, 32, r.range(0.94, 1.03));
    t.blotch(0.05, 4);
    t.each((x, y) => (x % 32 < 3 || y % 32 < 3 ? 0.8 : x % 32 === 3 || y % 32 === 3 ? 1.04 : 1));
    t.crack(38, 40, 13, 0x4a4240, 0.35);
  },
  asphalt: (t, r) => {
    t.base(g(206)).blotch(0.07, 3).speck(0.07, 2);
    for (let i = 0; i < 46; i++) t.rect(r.int(0, 63), r.int(0, 63), 2, 2, r() < 0.55 ? g(250) : 0x4a4444, 0.3);
    t.rect(34, 8, 20, 26, 0x4c4648, 0.22).crack(2, 50, 34, 0x2a2628, 0.3);
  },
  puddle: (t) => {
    t.base(0x51586a).blotch(0.12, 2);
    const f = t.field(3, 7);
    t.each((x, y) => (Math.abs(f(x, y)) < 0.07 ? 1.6 : 1));
  },
  brick: (t, r) => {
    t.base(0x8c847c);
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 4; x++) {
        const v = r.range(196, 246);
        const ox = x * 16 + (y % 2) * 8;
        t.rect(ox + 1, y * 8 + 1, 14, 6, g(v)).rect(ox + 1, y * 8 + 1, 14, 1, 0xffffff, 0.35).rect(ox + 1, y * 8 + 6, 14, 1, 0x3a2a26, 0.28);
        if (r() < 0.12) t.shade(ox + 1, y * 8 + 1, 14, 6, 0.72);
      }
    t.speck(0.05, 2).drips(4, 0x2a2220, 0.18);
  },
  mosaic: (t, r) => {
    // sixteen by sixteen tiles: a sun over a stair, in the four colours the depot had left
    const pal: Record<string, number> = { b: 0x4f7596, d: 0x33506c, c: 0xefe2bf, o: 0xdf9a35, r: 0xb04a34, y: 0xf2c65a };
    const art = ['bbbbbbbbbbbbbbbb', 'bbbyybbbbbbbbbcc', 'bbyyyybbbbbbbccc', 'byyooyybbbbbcccr', 'byoooyybbbbbccrr', 'bbyyyybbbbccccrr', 'bbbyybbbbbcccrrr', 'bbbbbbbbccccrrrr', 'dbbbbbbbcccrrrro', 'ddbbbbccccrrrroo', 'dddbbbcccrrrrooo', 'ddddccccrrrroooo', 'ddddcccrrrrooood', 'ddddddrrrroooodd', 'dddddddrrooooddd', 'bbddddddddddddbb'];
    t.base(0x5d564f);
    art.forEach((row, y) => [...row].forEach((k, x) => (t.rect(x * 4, y * 4, 3, 3, pal[k]), t.shade(x * 4, y * 4, 3, 3, r.range(0.82, 1.1)))));
    for (let i = 0; i < 5; i++) t.rect(r.int(0, 15) * 4, r.int(0, 15) * 4, 3, 3, 0x8a7d70);
  },
  plate: (t) => {
    t.base(g(188)).blotch(0.09, 3);
    for (let y = 0; y < N; y += 16)
      for (let x = 0; x < N; x += 16) {
        t.line(x + 2, y + 6, x + 7, y + 1, 2, g(250), 0.75).line(x + 3, y + 8, x + 8, y + 3, 1, 0x2a2628, 0.4);
        t.line(x + 9, y + 9, x + 14, y + 14, 2, g(250), 0.75).line(x + 9, y + 12, x + 12, y + 15, 1, 0x2a2628, 0.4);
      }
    t.speck(0.03, 2);
  },
  corrugated: (t) => {
    t.base(g(222)).each((x) => 0.78 + 0.28 * Math.sin((x / 16) * Math.PI * 2));
    t.blotch(0.06, 3).drips(8, 0x7a4326, 0.3).rect(0, 0, N, 2, 0x2a2424, 0.4);
    for (let x = 4; x < N; x += 16) t.rect(x, 5, 3, 3, 0x3a3030, 0.6);
  },
  rust: (t) => {
    t.base(0xe6ddd2).blotch(0.08, 4).patch(0xb86f3e, 0.62, 0.12, 4).patch(0x7c3f22, 0.7, 0.42, 4).speck(0.07, 2).drips(9, 0x9a5228, 0.45);
  },
  steel: (t, r) => {
    t.base(g(222));
    const f = t.field(2, 32);
    t.each((x, y) => 1 + 0.07 * f(x, y));
    for (let i = 0; i < 9; i++) t.rect(r.int(0, 63), r.int(0, 63), r.int(10, 30), 1, r() < 0.6 ? 0xffffff : 0x4a4648, 0.4);
    t.blotch(0.04, 3);
  },
  grating: (t) => {
    t.base(0x171214);
    for (let i = 0; i < N; i += 8) t.rect(i, 0, 3, N, g(186)).rect(i, 0, 1, N, g(236));
    for (let y = 0; y < N; y += 32) t.rect(0, y, N, 4, g(206)).rect(0, y + 4, N, 1, 0x171214, 0.7);
    t.blotch(0.08, 3);
  },
  pipe: (t, r) => {
    // lagging: bandage wound round and round, with a tin strap
    t.base(g(236));
    t.each((x, y) => (((y * 2 + x) % 32) < 3 ? 0.72 : 1 + 0.06 * Math.sin((((y * 2 + x) % 32) / 32) * Math.PI)));
    t.blotch(0.06, 4).drips(5, 0x5a4030, 0.25);
    t.rect(0, 28, N, 7, g(172)).rect(0, 28, N, 2, 0xffffff, 0.5).rect(0, 34, N, 1, 0x2a2220, 0.7).rect(r.int(10, 40), 29, 5, 5, 0x4a4040);
  },
  vent: (t) => {
    t.base(g(212));
    for (let y = 6; y < 58; y += 9) t.rect(6, y, 52, 4, 0x1c1618).rect(6, y + 4, 52, 2, 0xffffff, 0.55);
    t.frame(0, 0, 64, 64, 2, 0x3a3234, 0.55);
    for (const [x, y] of [[4, 3], [58, 3], [4, 60], [58, 60]]) t.rect(x - 1, y - 1, 3, 3, 0x4a4244);
    t.blotch(0.05, 3);
  },
  plank: (t, r) => {
    t.base(g(228));
    const f = t.field(3, 32);
    for (let i = 0; i < 4; i++) t.shade(0, i * 16, N, 16, r.range(0.86, 1.06));
    t.each((x, y) => 1 + 0.12 * f(x + (y >> 4) * 19, y));
    for (let i = 0; i < 4; i++) {
      t.rect(0, i * 16, N, 2, 0x2e211b, 0.68).rect(0, i * 16 + 2, N, 1, 0xffffff, 0.3);
      const x = (i * 27 + 9) % 64;
      t.rect(x, i * 16 + 2, 2, 14, 0x2e211b, 0.55).rect(x - 4, i * 16 + 5, 2, 2, 0x2a2224, 0.7).rect(x + 4, i * 16 + 11, 2, 2, 0x2a2224, 0.7);
    }
    t.disc(44, 24, 3, 0x5a4030, 0.35);
  },
  parquet: (t, r) => {
    t.base(g(224));
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++) {
        const up = (i + j) % 2 === 0;
        for (let k = 0; k < 2; k++) {
          const x = i * 16 + (up ? k * 8 : 0);
          const y = j * 16 + (up ? 0 : k * 8);
          const w = up ? 8 : 16;
          const h = up ? 16 : 8;
          t.shade(x, y, w, h, r.range(0.9, 1.05)).shade(x, y, w, 1, 0.82).shade(x, y, 1, h, 0.82);
        }
      }
    t.blotch(0.05, 3);
  },
  door: (t) => {
    // padded vinyl with brass studs, as half the block had fitted
    t.base(g(226)).blotch(0.05, 3);
    t.frame(0, 0, 64, 64, 3, 0x2a2022, 0.7);
    t.each((x, y) => {
      if (x < 6 || x > 57 || y < 5 || y > 58) return 1;
      const u = Math.abs((((x - y) % 18) + 18) % 18 - 9) / 9;
      const v = Math.abs(((x + y) % 18) - 9) / 9;
      return 0.8 + 0.26 * Math.min(1, 1.5 - Math.max(u, v)) ;
    });
    for (let y = 5; y < 60; y += 9) t.rect(5, y, 2, 2, 0xe0b45c).rect(57, y, 2, 2, 0xe0b45c);
    t.rect(29, 14, 6, 6, 0x2a2224).rect(31, 16, 2, 2, 0xffe2a8);
    t.rect(20, 5, 24, 6, CREAM).rect(24, 7, 4, 2, NAVY).rect(30, 7, 9, 2, NAVY);
    t.rect(49, 33, 6, 4, 0xd8a848).rect(49, 37, 2, 5, 0x3a2a20, 0.7);
  },
  window: (t) => {
    t.base(0x2e3a4c).each((_x, y) => 1.1 - y * 0.004);
    for (let i = -20; i < 64; i += 34) for (let k = 0; k < 9; k++) t.line(i + k, 63, i + 26 + k, 0, 1, 0x8ea6bd, 0.22);
    t.rect(6, 6, 15, 52, 0x6a6f78, 0.35).rect(20, 6, 2, 52, 0x2a2c34, 0.5);
    t.frame(0, 0, 64, 64, 5, 0xe8dfc8).frame(5, 5, 54, 54, 1, 0x2a2226, 0.8).rect(30, 5, 4, 54, 0xe8dfc8).rect(34, 6, 1, 52, 0x2a2226, 0.7).rect(35, 20, 24, 3, 0xe8dfc8);
    t.drips(4, 0x4a3a34, 0.3, 0);
  },
  windowlit: (t) => {
    // somebody's kitchen: net curtain, a plant, a shade over the table
    t.base(0xffcb80).each((x, y) => 1.02 - Math.hypot(x - 44, y - 22) * 0.0062);
    t.rect(6, 6, 13, 52, 0xf0dcae).rect(9, 6, 2, 52, 0xd9b67a).rect(14, 6, 2, 52, 0xd9b67a).rect(19, 6, 1, 52, 0xa8763a, 0.7);
    t.line(46, 6, 46, 14, 1, 0x6a4428).rect(40, 14, 13, 3, 0x9a4a30).rect(37, 17, 19, 4, 0xb8583a).rect(39, 21, 15, 3, 0xfff4cf);
    t.rect(41, 50, 9, 8, 0x7a4630);
    for (const [x, y] of [[45, 49], [41, 46], [49, 45], [43, 41], [47, 40], [39, 42], [51, 41]]) t.disc(x, y, 3, 0x4f6240);
    t.frame(0, 0, 64, 64, 5, 0x6d5a4a).frame(5, 5, 54, 54, 1, 0x2a1c18, 0.8).rect(29, 5, 4, 54, 0x6d5a4a).rect(5, 28, 25, 3, 0x6d5a4a);
  },
  curtain: (t, r) => {
    t.base(g(236)).each((x) => 0.82 + 0.2 * Math.sin((x / 16) * Math.PI * 2) + 0.05 * Math.sin((x / 8) * Math.PI * 2));
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = i * 16 + (j % 2) * 8 + 4;
      const y = j * 16 + 6;
      t.rect(x, y - 2, 2, 6, BRICK, 0.4).rect(x - 2, y, 6, 2, BRICK, 0.4).rect(x, y, 2, 2, OCHRE, 0.9);
    }
    t.rect(0, 0, N, 3, 0x3a2a28, 0.4).drips(2, 0x3a2a28, r.range(0.08, 0.12));
  },
  carpet: (t) => {
    // the rug everyone has
    t.base(0x8f3230);
    t.frame(0, 0, 64, 64, 3, 0x2c2436).frame(3, 3, 58, 58, 2, 0xd8b476).frame(5, 5, 54, 54, 6, 0x3c4a66);
    for (let i = 6; i < 58; i += 7) t.rect(i, 7, 3, 2, 0xe2c88e).rect(i, 55, 3, 2, 0xe2c88e).rect(7, i, 2, 3, 0xe2c88e).rect(55, i, 2, 3, 0xe2c88e);
    t.frame(11, 11, 42, 42, 1, 0xd8b476);
    for (let y = -16; y <= 16; y++)
      for (let x = -16; x <= 16; x++) {
        const d = Math.abs(x) + Math.abs(y) * 0.8;
        const c = d < 3 ? 0xf0dcae : d < 6 ? 0x2c2436 : d < 9 ? 0xd98a3c : d < 12 ? 0x3c4a66 : d < 13.5 ? 0xe2c88e : -1;
        if (c >= 0) t.put(32 + x, 32 + y, c);
      }
    for (const [x, y] of [[16, 16], [47, 16], [16, 47], [47, 47]]) t.disc(x, y, 3, 0xd8b476).disc(x, y, 1, 0x2c2436);
    weave(t, 2, 0.93).blotch(0.06, 3);
  },
  quilt: (t) => {
    // stuffed channels with a stitched seam every 16
    t.base(g(244)).each((x, y) => {
      const u = (x % 16) / 16;
      const seam = x % 16 < 2;
      if (seam) return y % 6 < 4 ? 0.5 : 0.72;
      return 0.8 + 0.24 * Math.sin(u * Math.PI) + (((x >> 4) * 13 + y) % 21 < 2 ? -0.08 : 0);
    });
    t.blotch(0.06, 4);
  },
  canvas: (t) => {
    weave(t.base(g(236)), 2, 0.88).blotch(0.07, 4);
    t.rect(0, 0, N, 2, 0x3a3028, 0.3);
    for (let x = 0; x < N; x += 6) t.rect(x, 4, 4, 1, 0xffffff, 0.45);
  },
  webbing: (t) => {
    t.base(g(230)).each((x, y) => ((x + (Math.floor(y / 4) % 2) * 4) % 8 < 4 ? 0.8 : 1.04) * (y % 32 < 3 ? 0.42 : 1));
    for (let x = 1; x < N; x += 8) t.rect(x, 5, 4, 2, 0xffffff, 0.6).rect(x, 28, 4, 2, 0xffffff, 0.6).rect(x, 37, 4, 2, 0xffffff, 0.6).rect(x, 60, 4, 2, 0xffffff, 0.6);
  },
  fur: (t, r) => {
    t.base(g(214));
    for (let i = 0; i < 330; i++) {
      const x = r.int(0, 63);
      const y = r.int(0, 63);
      const l = r.int(4, 9);
      t.line(x, y, x + r.int(-2, 2), y + l, 2, r() < 0.55 ? g(250) : 0x5a4c44, r() < 0.55 ? 0.4 : 0.26);
    }
  },
  knit: (t) => {
    t.base(g(236)).each((x, y) => {
      const u = x % 8;
      const v = (y + (u < 4 ? u : 7 - u)) % 8;
      return v < 2 ? 0.62 : u === 0 || u === 7 ? 0.8 : 1.02;
    });
    t.blotch(0.04, 4);
  },
  leather: (t, r) => {
    t.base(g(226)).blotch(0.12, 5);
    for (let i = 0; i < 9; i++) t.crack(r.int(0, 63), r.int(0, 63), 13, 0x2a201c, 0.35);
    for (let x = 0; x < N; x += 6) t.rect(x, 3, 4, 2, 0xffffff, 0.55);
    t.rect(0, 1, N, 1, 0x2a201c, 0.5);
  },
  rubber: (t) => {
    t.base(g(216)).each((_x, y) => (y % 16 < 3 ? 0.6 : y % 16 === 3 ? 1.16 : 1)).blotch(0.05, 3);
    for (let y = 10; y < N; y += 16) for (let x = 3; x < N; x += 16) t.rect(x + ((y >> 4) % 2) * 8, y - 1, 6, 3, 0xffffff, 0.22);
  },
  paper: (t, r) => {
    t.base(0xfaf4e4).blotch(0.03, 3);
    for (let y = 9; y < N; y += 9) t.rect(0, y, N, 1, CHALK, 0.4);
    t.rect(9, 0, 1, N, BRICK, 0.45).rect(31, 0, 2, N, 0x6a5a4a, 0.14).rect(0, 40, N, 2, 0x6a5a4a, 0.14);
    t.scrawl(13, 12, 44, 3, 9, NAVY, 0.5, 2);
    t.rect(r.int(40, 46), 44, 12, 8, BRICK, 0.28);
  },
  notice: (t) => {
    t.base(0xf6eeda).frame(0, 0, 64, 64, 1, 0x8a7a68, 0.6);
    t.rect(3, 3, 58, 12, NAVY).text('NOTICE', 15, 6, 0xf6eeda);
    t.scrawl(6, 20, 52, 6, 5, 0x3a3236, 0.72, 2);
    mark(t, 7, 53, 1, NAVY, 0.9);
    t.scrawl(18, 55, 20, 1, 5, 0x3a3236, 0.7, 2);
    for (let a = 0; a < 40; a++) t.rect(48 + Math.cos(a * 0.157) * 7, 50 + Math.sin(a * 0.157) * 7, 2, 2, BRICK, 0.7);
    t.line(43, 53, 53, 47, 2, BRICK, 0.7);
    t.rect(29, 0, 6, 3, 0xd9c98a);
  },
  poster: (t) => {
    // the canteen's: a bowl, three curls of steam and a promise
    t.base(0xd98a3a).rect(0, 0, N, 38, 0x35506e);
    t.disc(32, 30, 17, 0xf0b85a).disc(32, 30, 12, 0xf7d58a);
    for (const x of [22, 31, 40]) for (let y = 0; y < 15; y++) t.rect(x + Math.round(Math.sin(y * 0.7) * 2), 7 + y, 3, 1, CREAM);
    for (let y = 0; y < 13; y++) t.rect(12 + Math.round(y * y * 0.09), 27 + y, 40 - 2 * Math.round(y * y * 0.09), 1, y < 2 ? 0x7a2c22 : CREAM);
    t.rect(12, 31, 40, 2, BRICK).rect(25, 40, 14, 2, 0xb8a888);
    t.text('SOUP', 9, 45, PLUM, 2).scrawl(9, 60, 46, 1, 4, PLUM, 0.6, 1);
    t.frame(0, 0, 64, 64, 2, CREAM).blotch(0.05, 3).rect(48, 0, 2, 20, 0xffffff, 0.12);
  },
  screen: (t) => {
    // the Authority's own green, and nobody else's
    t.base(0x0d2a18);
    mark(t, 7, 8, 2, 0x8dffa0);
    t.rect(28, 10, 28, 3, 0x6fe08a).rect(28, 16, 20, 3, 0x4fb56c);
    t.scrawl(7, 30, 46, 5, 6, 0x58c878, 0.95, 3).rect(7, 57, 6, 4, 0xb8ffc4);
    t.each((x, y) => (y % 4 === 0 ? 0.66 : 1) * (1.12 - Math.hypot(x - 32, y - 32) * 0.009));
    t.frame(0, 0, 64, 64, 2, 0x06120b);
  },
  dial: (t) => {
    t.base(g(150)).disc(32, 32, 30, 0x2a2224).disc(32, 32, 27, 0xf4ead0);
    for (let i = 0; i <= 10; i++) {
      const a = 2.36 + (i / 10) * 4.71;
      const c = Math.cos(a);
      const s = Math.sin(a);
      t.line(32 + c * 19, 32 + s * 19, 32 + c * 24, 32 + s * 24, i % 5 ? 2 : 3, i > 7 ? 0xc03a24 : 0x2a2224);
    }
    t.line(32, 32, 47, 20, 3, 0xc03a24).line(32, 32, 26, 37, 3, 0xc03a24).disc(32, 32, 4, 0x2a2224).scrawl(25, 45, 14, 1, 4, 0x4a4044, 0.8, 2);
  },
  speaker: (t) => {
    t.base(g(224)).frame(0, 0, 64, 64, 2, 0x3a3234, 0.5);
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if ((x - 4) ** 2 + (y - 4) ** 2 < 19) t.disc(8 + x * 6, 8 + y * 6, 2, 0x1d1618);
    for (const [x, y] of [[5, 5], [58, 5], [5, 58], [58, 58]]) t.disc(x, y, 2, 0x5a5052);
    t.blotch(0.04, 3);
  },
  hazard: (t) => {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) t.put(x, y, (x + y) % 32 < 16 ? 0xf0b92c : 0x231c1e);
    t.blotch(0.08, 4).patch(0x6a5a48, 0.6, 0.62, 6).speck(0.03, 2);
  },
  snow: (t, r) => {
    t.base(0xf7f8ff);
    const a = t.field(3);
    const b = t.field(8);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) t.put(x, y, 0xb4bfdc, Math.max(0, Math.min(0.5, a(x, y) * 0.3 + b(x, y) * 0.22 + 0.1)));
    for (let i = 0; i < 16; i++) t.rect(r.int(0, 63), r.int(0, 63), 2, 2, 0xffffff);
  },
  ice: (t, r) => {
    t.base(0xdbe8f4).blotch(0.05, 3);
    for (let i = 0; i < 6; i++) t.crack(r.int(0, 63), r.int(0, 63), 26, i % 2 ? 0xffffff : 0x8aa4c0, 0.7);
    t.rect(10, 12, 18, 3, 0xffffff, 0.5).rect(16, 17, 9, 2, 0xffffff, 0.45);
  },
  roofing: (t, r) => {
    // tar paper laid in strips, lapped and patched
    t.base(g(216)).blotch(0.07, 3).speck(0.06, 2);
    t.rect(0, 0, N, 4, 0x2a2428, 0.62).rect(0, 4, N, 2, 0xffffff, 0.28).rect(0, 32, N, 3, 0x2a2428, 0.5).rect(0, 35, N, 1, 0xffffff, 0.25);
    t.rect(40, 9, 15, 14, 0x3a3236, 0.3).frame(40, 9, 15, 14, 1, 0x1a1416, 0.3).crack(6, 48, 16, 0x1a1416, 0.35);
    for (let x = r.int(2, 6); x < N; x += 13) t.rect(x, 2, 2, 2, g(240), 0.6);
  },
  gravel: (t, r) => {
    t.base(0x8c847e);
    for (let i = 0; i < 210; i++) {
      const x = r.int(0, 63);
      const y = r.int(0, 63);
      const v = r.range(170, 250);
      const w = r.int(3, 6);
      t.rect(x, y, w, 3, g(v)).rect(x, y + 3, w, 1, 0x3a3230, 0.55);
    }
  },
  grass: (t, r) => {
    t.base(0xb8b4a4).blotch(0.1, 4);
    for (let i = 0; i < 260; i++) {
      const x = r.int(0, 63);
      const y = r.int(0, 63);
      t.line(x, y, x + r.int(-2, 2), y - r.int(3, 7), 2, r() < 0.6 ? 0xffffff : 0x5a5a44, 0.5);
    }
  },
  leaf: (t, r) => {
    t.base(0x5f665a);
    for (let i = 0; i < 74; i++) {
      const x = r.int(0, 63);
      const y = r.int(0, 63);
      const c = g(r.range(178, 252));
      t.disc(x, y, 3, c).rect(x - 1, y - 5, 3, 4, c).rect(x, y - 4, 1, 7, 0x5f665a, 0.6);
    }
  },
  cable: (t) => void t.base(g(232)).each((x, y) => ((x + y * 0.5) % 16 < 5 ? 0.55 : (x + y * 0.5) % 16 < 7 ? 1.08 : 0.95)).blotch(0.05, 3),
  cage: (t) => {
    t.base(g(226)).hole(0, 0, N, N);
    for (let i = 0; i < N; i += 16) t.rect(i, 0, 4, N, g(226)).rect(0, i, N, 4, g(226)).rect(i, 0, 1, N, g(255)).rect(0, i, N, 1, g(255));
  },
  glass: (t) => {
    t.base(0xeef6fb).hole(0, 0, N, N, 150);
    for (let k = 0; k < 11; k++) for (let y = 0; y < N; y++) t.rect(((k < 7 ? 8 : 20) + k + y) % 64, 63 - y, 1, 1, 0xffffff);
    t.frame(0, 0, 64, 64, 2, 0xc8d4dc);
  },
  ember: (t) => {
    t.base(0x2a1210);
    const a = t.field(5);
    const b = t.field(11);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const v = 1 - Math.abs(a(x, y) * 0.8 + b(x, y) * 0.5) * 3.4;
        if (v > 0.72) t.put(x, y, 0xffe08a);
        else if (v > 0.36) t.put(x, y, 0xff8a2c);
        else if (v > 0) t.put(x, y, 0xb8340e);
      }
  },
  radiator: (t) => {
    t.base(g(236)).each((x, y) => {
      const u = (x % 16) / 16;
      const edge = y < 5 || y > 58;
      return (x % 16 < 3 ? 0.36 : 0.72 + 0.34 * Math.sin(u * Math.PI)) * (edge ? 0.82 : 1);
    });
    t.rect(0, 5, N, 2, 0x2a2224, 0.4).rect(0, 57, N, 2, 0x2a2224, 0.4).blotch(0.05, 3).patch(0x9a5a34, 0.45, 0.72, 6);
  },
  cardboard: (t) => {
    t.base(g(240)).each((x) => (x % 4 === 0 ? 0.95 : 1)).blotch(0.06, 3);
    t.rect(0, 27, N, 10, 0xfff2cc, 0.75).rect(0, 27, N, 1, 0x4a3828, 0.35).rect(0, 36, N, 1, 0x4a3828, 0.35).rect(0, 31, N, 2, 0x3a2c22, 0.45);
    // this way up
    for (const x of [12, 24]) t.line(x, 56, x, 46, 2, 0x3a2c22, 0.7).line(x, 45, x - 3, 49, 2, 0x3a2c22, 0.7).line(x, 45, x + 3, 49, 2, 0x3a2c22, 0.7);
    t.scrawl(36, 8, 22, 3, 5, 0x3a2c22, 0.55, 2);
  },
  enamel: (t, r) => {
    // dented letterbox tin
    t.base(g(244)).blotch(0.035, 3);
    for (let i = 0; i < 4; i++) {
      const cx = r.int(0, 63);
      const cy = r.int(0, 63);
      const w = r.int(6, 11);
      const h = r.int(4, 8);
      for (let y = -h; y <= h; y++)
        for (let x = -w; x <= w; x++) {
          const d = (x / w) ** 2 + (y / h) ** 2;
          // dark where it dips away from the light, bright on the far lip
          if (d < 1) t.mul(cx + x, cy + y, 1 + (d > 0.55 ? 0.16 : 0.24) * ((x / w) * 0.4 + y / h) * (d > 0.55 ? 0.6 : 1));
        }
    }
    for (let i = 0; i < 6; i++) {
      const x = r.int(0, 63);
      const y = r.int(0, 63);
      t.rect(x, y, r.int(2, 5), r.int(2, 3), 0x4a3630, 0.75).rect(x - 1, y - 1, 2, 1, 0xffffff, 0.6);
    }
    t.drips(3, 0x8a5030, 0.28);
  },
  chrome: (t) => {
    const bands = [0.62, 0.8, 1, 1.05, 0.98, 0.72, 0.36, 0.3, 0.42, 0.6, 0.78, 0.86, 0.9, 0.82, 0.72, 0.66];
    t.base(0xf4f6ff).each((x, y) => bands[(Math.floor((y + Math.sin((x / N) * Math.PI * 2) * 1.5) / 4) + 16) % 16]);
    t.rect(8, 10, 14, 2, 0xffffff);
  },
  feather: (t) => {
    t.base(g(238));
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 4; i++) {
        const cx = i * 16 + (j % 2) * 8 + 8;
        const y0 = j * 13;
        for (let y = 0; y < 13; y++) t.rect(cx - Math.round(Math.sqrt(Math.max(0, 1 - (y / 13) ** 2)) * 8), y0 + y, 1, 2, 0x3a3434, 0.5).rect(cx + Math.round(Math.sqrt(Math.max(0, 1 - (y / 13) ** 2)) * 8) - 1, y0 + y, 1, 2, 0x3a3434, 0.5);
        t.rect(cx, y0 + 1, 1, 9, 0x4a4444, 0.45);
      }
  },
  bone: (t, r) => {
    t.base(0xf5ecd8).blotch(0.07, 4);
    for (let i = 0; i < 4; i++) t.crack(r.int(0, 63), r.int(0, 63), 18, 0x6a5444, 0.4);
    for (let i = 0; i < 12; i++) t.rect(r.int(0, 63), r.int(0, 63), 2, 2, 0x6a5444, 0.35);
  },
  sign: (t) => {
    t.base(NAVY).frame(2, 2, 60, 60, 2, CREAM);
    mark(t, 24, 8, 2, CREAM);
    t.text('HOUSING', 11, 29, CREAM).text('AUTHORITY', 6, 40, CREAM);
    t.scrawl(10, 52, 42, 1, 4, CHALK, 0.9, 3);
    for (const [x, y] of [[6, 6], [57, 6], [6, 57], [57, 57]]) t.rect(x - 1, y - 1, 3, 3, 0xb8a07a);
    t.blotch(0.05, 3).drips(2, 0x8a5030, 0.35);
  },
  arrow: (t) => {
    t.base(PLUM).frame(2, 2, 60, 60, 2, APRICOT);
    for (let y = 0; y < 20; y++) t.rect(32 - y, 9 + y, y * 2 + 1, 1, APRICOT);
    t.rect(25, 29, 15, 26, APRICOT).blotch(0.05, 3).patch(PLUM, 0.6, 0.78, 6);
  },
  number: (t) => {
    // sprayed through a stencil, with the ties showing
    t.base(g(236)).blotch(0.05, 3);
    t.text('21', 5, 12, 0x33262a, 5, 0.9);
    t.rect(16, 12, 2, 36, g(236)).rect(0, 29, N, 2, g(236), 0.9);
    t.rect(8, 54, 48, 3, 0x33262a, 0.7).drips(5, 0x33262a, 0.4, 46);
  },
  wallpaper: (t) => {
    t.base(0xf6efe2);
    for (let x = 0; x < N; x += 16) t.rect(x, 0, 6, N, 0xdccdb8).rect(x + 6, 0, 1, N, 0xb59a80, 0.6);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const x = i * 16 + 11;
      const y = j * 16 + (i % 2) * 8 + 5;
      t.rect(x - 2, y, 5, 2, BRICK, 0.55).rect(x, y - 2, 1, 6, BRICK, 0.55).rect(x - 1, y + 4, 3, 2, 0x7a8462, 0.8);
    }
    t.blotch(0.05, 3).drips(3, 0x7a5a40, 0.2);
  },
  lace: (t) => {
    t.base(0xfbf6ea);
    for (let y = 0; y < N; y += 8) for (let x = 0; x < N; x += 8) if (y < 52) (x / 8 + y / 8) % 2 ? t.hole(x + 1, y + 1, 5, 5) : t.hole(x + 2, y + 2, 2, 2);
    for (let x = 0; x < N; x += 16) for (let i = 0; i < 16; i++) t.hole(x + i, 58 + Math.round(Math.sin((i / 16) * Math.PI) * 5), 1, 8);
    t.rect(0, 0, N, 2, 0xffffff);
  },
  slab: (t, r) => {
    t.base(g(220));
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) t.shade(i * 32, j * 32, 32, 32, r.range(0.92, 1.04));
    t.blotch(0.07, 4).speck(0.03, 2);
    t.each((x, y) => {
      const u = (x + (y < 32 ? 0 : 16)) % 32;
      const v = y % 32;
      return u < 3 || v < 3 ? 0.66 : u === 3 || v === 3 ? 1.06 : 1;
    });
    for (let i = 0; i < 12; i++) t.rect(r.int(0, 63), r() < 0.5 ? 0 : 32, 4, 3, 0x6a7450, 0.5);
    t.crack(12, 44, 12, 0x3a3432, 0.35);
  },
  drain: (t) => {
    t.base(g(206)).blotch(0.06, 3).rect(8, 8, 48, 48, g(140)).frame(8, 8, 48, 48, 3, g(186));
    for (let x = 14; x < 52; x += 8) t.rect(x, 14, 4, 36, 0x120e10);
    t.rect(11, 30, 42, 4, g(150)).drips(3, 0x3a2c28, 0.3, 54);
  },
  void: (t) => void t.base(0x1a1216).blotch(0.12, 3),
};

export function paintAtlas(): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = cv.height = ATLAS_COLS * N;
  const out = cv.getContext('2d')!;
  const im = out.createImageData(N, N);
  TILES.forEach((name, i) => {
    const r = makeRng(1000 + i * 77);
    const t = new Tex(r);
    PAINT[name](t, r);
    // colour is stored times coverage, and the shader divides again, so mip levels of wire and glass stay clean
    for (let k = 0; k < t.d.length; k += 4) {
      const a = t.d[k + 3];
      for (let c = 0; c < 3; c++) im.data[k + c] = (t.d[k + c] * a) / 255;
      im.data[k + 3] = a;
    }
    out.putImageData(im, (i % ATLAS_COLS) * N, Math.floor(i / ATLAS_COLS) * N);
  });
  return cv;
}

export function atlasTexture(): THREE.Texture {
  const t = new THREE.CanvasTexture(paintAtlas());
  t.magFilter = THREE.NearestFilter;
  // every tile is 64 px on a 64 px grid, so its mip levels never mix with its neighbours'
  t.minFilter = THREE.NearestMipmapNearestFilter;
  t.generateMipmaps = true;
  t.flipY = false;
  t.colorSpace = THREE.NoColorSpace;
  t.premultiplyAlpha = false;
  return t;
}
