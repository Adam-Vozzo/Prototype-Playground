// The placeable library. Every piece draws itself into the voxel window from its size and its own variant seed.
import type { Ctx } from './context.ts';
import { rng, type Rng } from './rng.ts';
import { AUTO, B, FLAT, GLOW, HARD, SHADE, SOFT, paint, type Vox } from './vox.ts';
import { CELL as C, type Placed } from './world.ts';

export type Anchor = 'face' | 'floor' | 'hang' | 'side' | 'air';

export interface Light {
  x: number;
  y: number;
  z: number;
  r: number;
  power: number;
  flicker: number; // 0 steady … 1 failing
  v: number;
}
export interface Mover {
  kind: 'fan' | 'smoke' | 'spark' | 'steam';
  x: number;
  y: number;
  z: number;
  r: number;
  v: number;
}
export interface Extras {
  lights?: Light[];
  movers?: Mover[];
}

export interface PieceDef {
  id: string;
  name: string;
  group: 'Structure' | 'Openings' | 'Pipes' | 'Machines' | 'Vessels' | 'Landmarks';
  size: [number, number]; // default, in cells
  anchor: Anchor;
  /** Slices in front of the band's own start that it may poke into. */
  draw(v: Vox, x: number, y: number, w: number, h: number, z: number, R: Rng, c: Ctx): void;
  extras?(x: number, y: number, w: number, h: number, z: number, R: Rng): Extras;
}

const rust = paint(0, 0, SHADE.rust);
const deep = paint(0, 0, SHADE.deep);
const pale = paint(0, 0, SHADE.pale);
const H = AUTO | HARD;

/** A solid turned on a vertical axis, squashed into the band. `radius(t)` runs 0 at the top to 1 at the bottom. */
function turned(v: Vox, cx: number, y0: number, h: number, z: number, depth: number, radius: (t: number) => number, a = AUTO, b = 0) {
  const K = [0.5, 0.76, 0.91, 1];
  for (let j = 0; j < h; j++) {
    const r = radius(j / Math.max(1, h - 1));
    if (r < 0.5) continue;
    for (let k = 0; k <= depth; k++) {
      const s = Math.round(r * K[Math.min(3, k)]);
      v.box(cx - s, y0 + j, s * 2 + 1, 1, z + k, z + k, a, b);
    }
  }
}

/** A ring of rivets, slots or panes around a turned solid: spacing tightens toward the edges, as it would. */
function around(n: number, cx: number, r: number, fn: (x: number, squash: number) => void) {
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n - 0.5) * Math.PI;
    fn(Math.round(cx + Math.sin(a) * r), Math.cos(a));
  }
}

const truss = (v: Vox, x: number, y: number, w: number, h: number, z: number, seed: number) => {
  for (const q of [z, z + 5]) {
    v.box(x, y, w, 2, q, q + 1, H);
    v.box(x, y + h - 2, w, 2, q, q + 1, H);
    const bay = Math.max(8, h);
    for (let i = 0; i * bay < w; i++) {
      const flip = (i + (q > z ? 1 : 0)) & 1;
      const x0 = x + i * bay;
      const x1 = Math.min(x + w - 1, x0 + bay);
      if ((seed + i * 7) % 11 === 0) continue;
      v.line(x0, flip ? y + 1 : y + h - 2, x1, flip ? y + h - 2 : y + 1, 2, q, q, H);
      if (i % 2 === 0) v.box(x0, y, 2, h, q, q, H);
    }
  }
  v.box(x, y, w, 1, z, z + 6, H);
  v.box(x, y + h - 1, w, 1, z, z + 6, H);
};

/** Letters from no alphabet: a few strokes on a 5 × 7 grid. */
export function glyph(put: (x: number, y: number) => void, seed: number) {
  const R = rng(seed);
  const spine = R.int(0, 4);
  for (let j = 0; j < 7; j++) if (R() < 0.9) put(spine, j);
  for (let k = 0; k < 2 + R.int(0, 1); k++) {
    const y = R.pick([0, 2, 3, 5, 6]);
    const from = R.int(0, 2);
    for (let i = from; i <= from + R.int(2, 3) && i < 5; i++) put(i, y);
  }
  if (R.chance(0.5)) {
    const x = spine > 2 ? 0 : 4;
    const y = R.int(0, 3);
    for (let j = 0; j < R.int(2, 4); j++) put(x, y + j);
  }
}

export const PIECES: PieceDef[] = [
  // ---- Structure
  {
    id: 'beam', name: 'Beam', group: 'Structure', size: [10, 2], anchor: 'side',
    draw(v, x, y, w, h, z, R) {
      const pw = w * C;
      const ph = Math.max(10, h * C - 4);
      v.box(x, y, pw, 3, z + 1, z + 8);
      v.box(x, y + ph - 3, pw, 3, z + 1, z + 8);
      v.box(x, y + 3, pw, ph - 6, z + 4, z + 5, AUTO, deep);
      const step = R.int(16, 24);
      for (let i = R.int(4, 12); i < pw - 3; i += step) {
        v.box(x + i, y + 3, 2, ph - 6, z + 2, z + 7);
        if (ph > 13) v.disc(x + i + step / 2, y + ph / 2, 3, z, z + 9, 0, 0);
      }
      for (let i = 3; i < pw; i += 7) v.set(x + i, y + 1, z);
    },
  },
  {
    id: 'truss', name: 'Truss', group: 'Structure', size: [12, 2], anchor: 'side',
    draw: (v, x, y, w, h, z, R) => truss(v, x, y, w * C, h * C - 4, z + 2, R.int(0, 99)),
  },
  {
    id: 'pillar', name: 'Pillar', group: 'Structure', size: [3, 12], anchor: 'floor',
    draw(v, x, y, w, h, z, R) {
      const pw = w * C;
      const ph = h * C;
      const cx = x + pw / 2;
      const r = pw / 2 - 4;
      turned(v, cx, y, ph, z + 2, 6, () => r);
      const step = R.int(20, 34);
      for (let j = step; j < ph - 12; j += step) v.cut(cx - r, y + j, r * 2 + 2, 1, z + 2, z + 4);
      const flute = R.chance(0.5);
      if (flute) around(5, cx, r - 2, (i, s) => s > 0.3 && v.cut(i, y + 9, 1, ph - 20, z, z + 4));
      v.box(x + 1, y, pw - 2, 4, z + 1, z + 9);
      v.box(x + 3, y + 4, pw - 6, 3, z + 1, z + 9);
      v.box(x + 2, y + ph - 8, pw - 4, 3, z + 1, z + 9);
      v.box(x, y + ph - 5, pw, 5, z + 1, z + 9);
    },
  },
  {
    // Not in the library: made whenever something needs holding up.
    id: 'post', name: 'Post', group: 'Structure', size: [2, 6], anchor: 'floor',
    draw(v, x, y, w, h, z, R) {
      const pw = w * C;
      const ph = h * C;
      if (w < 2) {
        v.box(x + 3, y - 2, 4, ph + 4, z + 4, z + 7, H);
        v.box(x + 1, y - 2, 8, 3, z + 3, z + 8, H);
        for (let j = R.int(12, 30); j < ph; j += R.int(24, 44)) v.box(x + 2, y + j, 6, 2, z + 3, z + 8, H);
        return;
      }
      for (const q of [z + 3, z + 7]) {
        v.box(x + 2, y - 2, 3, ph + 4, q, q + 1, H);
        v.box(x + pw - 5, y - 2, 3, ph + 4, q, q + 1, H);
        for (let j = 0; j < ph; j += 16) {
          const f = ((j / 16) | 0) & 1;
          v.line(f ? x + 3 : x + pw - 4, y + j, f ? x + pw - 4 : x + 3, Math.min(y + ph, y + j + 16), 2, q, q, H);
        }
      }
      v.box(x, y - 2, pw, 3, z + 2, z + 9, H);
    },
  },
  {
    id: 'brace', name: 'Cross brace', group: 'Structure', size: [8, 8], anchor: 'side',
    draw(v, x, y, w, h, z) {
      const pw = w * C;
      const ph = h * C;
      v.line(x + 1, y + 1, x + pw - 2, y + ph - 2, 3, z + 4, z + 6, H);
      v.line(x + pw - 2, y + 1, x + 1, y + ph - 2, 3, z + 5, z + 7, H);
      v.disc(x + pw / 2, y + ph / 2, 5, z + 3, z + 7, H);
      v.disc(x + pw / 2, y + ph / 2, 1, z + 2, z + 2, H);
      for (const [a, b] of [[0, 0], [pw - 6, 0], [0, ph - 6], [pw - 6, ph - 6]]) v.box(x + a, y + b, 6, 6, z + 3, z + 7, H);
    },
  },
  {
    id: 'frame', name: 'A-frame', group: 'Structure', size: [12, 14], anchor: 'floor',
    draw(v, x, y, w, h, z, R) {
      const pw = w * C;
      const ph = h * C;
      const cx = x + pw / 2;
      v.line(x + 3, y + ph, cx - 3, y + 4, 4, z + 3, z + 5, H);
      v.line(x + pw - 4, y + ph, cx + 3, y + 4, 4, z + 3, z + 5, H);
      v.box(cx - 7, y, 15, 7, z + 2, z + 8);
      for (let k = 1; k <= 2 + R.int(0, 1); k++) {
        const t = k / 3.6;
        const half = (pw / 2 - 5) * t + 3;
        v.box(cx - half - 4, y + ph * t, half * 2 + 9, 3, z + 4, z + 6, H);
      }
    },
  },
  {
    id: 'balcony', name: 'Balcony', group: 'Structure', size: [6, 3], anchor: 'side',
    draw(v, x, y, w, h, z, R) {
      const pw = w * C;
      const d = y + h * C - 12;
      v.box(x, d, pw, 4, z + 1, z + 8);
      v.box(x + 2, d + 4, pw - 4, 2, z + 3, z + 7);
      for (let i = 4; i < pw; i += R.int(18, 26)) {
        v.line(x + i, d + 12, x + i + 6, d + 4, 2, z + 4, z + 5, H);
      }
      for (let i = 1; i < pw; i += 8) v.box(x + i, d - 11, 1, 11, z + 1, z + 1, H);
      v.box(x, d - 12, pw, 1, z + 1, z + 1, H);
      v.box(x, d - 6, pw, 1, z + 1, z + 1, H);
    },
  },
  {
    id: 'fence', name: 'Mesh fence', group: 'Structure', size: [10, 3], anchor: 'floor',
    draw(v, x, y, w, h, z, R) {
      const pw = w * C;
      const ph = h * C;
      const torn = R.int(0, pw);
      for (let j = 3; j < ph; j++)
        for (let i = 0; i < pw; i++)
          if (((i + j) % 5 === 0 || (i - j + 500) % 5 === 0) && Math.hypot(i - torn, j - ph * 0.6) > 9) v.set(x + i, y + j, z + 5, H);
      for (let i = 0; i <= pw; i += 20) v.box(x + i - 1, y, 2, ph, z + 4, z + 6, H);
      v.box(x, y + 2, pw, 1, z + 5, z + 5, H);
    },
  },
  {
    id: 'mast', name: 'Mast', group: 'Structure', size: [3, 14], anchor: 'floor',
    draw(v, x, y, w, h, z, R) {
      const cx = x + (w * C) / 2;
      const ph = h * C;
      v.box(cx - 1, y, 2, ph, z + 4, z + 5, H);
      v.box(cx - 2, y + ph * 0.55, 4, ph * 0.45, z + 4, z + 6, H);
      for (let k = 0; k < R.int(1, 3); k++) {
        const j = 6 + k * 14 + R.int(0, 5);
        const s = R.int(5, 10);
        v.box(cx - s, y + j, s * 2, 1, z + 4, z + 4, H);
        for (const q of [-s, s - 2]) v.box(cx + q, y + j - 3, 2, 3, z + 4, z + 5, H);
      }
      v.box(cx - 5, y + ph - 4, 10, 4, z + 3, z + 7);
    },
  },
  // ---- Openings
  {
    id: 'grille', name: 'Grille', group: 'Openings', size: [4, 3], anchor: 'face',
    draw(v, x, y, w, h, z, R) {
      const pw = w * C - 2;
      const ph = h * C - 2;
      v.box(x + 1, y + 1, pw, ph, z + 1, z + 3);
      v.cut(x + 4, y + 4, pw - 6, ph - 6, z, z + 6);
      v.box(x + 4, y + 4, pw - 6, ph - 6, z + 7, z + 8, AUTO, deep);
      if (R.chance(0.5)) for (let i = 6; i < pw - 2; i += 4) R.chance(0.93) && v.box(x + i, y + 4, 2, ph - 6, z + 2, z + 3);
      else for (let j = 5; j < ph - 2; j += 4) R.chance(0.93) && v.box(x + 4, y + j, pw - 6, 2, z + 2, z + 4);
    },
  },
  {
    id: 'port', name: 'Porthole', group: 'Openings', size: [2, 2], anchor: 'face',
    draw(v, x, y, w, h, z, R) {
      const r = (Math.min(w, h) * C) / 2 - 1;
      const cx = x + (w * C) / 2;
      const cy = y + (h * C) / 2;
      v.disc(cx, cy, r, z + 1, z + 3);
      v.disc(cx, cy, r - 2, z, z + 6, 0, 0);
      const lit = R.chance(0.35);
      v.disc(cx, cy, r - 2, z + 6, z + 8, lit ? FLAT : AUTO, lit ? paint(GLOW, 9) : deep);
      if (r > 6) {
        v.box(cx, cy - r + 2, 1, r * 2 - 4, z + 4, z + 4, H);
        v.box(cx - r + 2, cy, r * 2 - 4, 1, z + 4, z + 4, H);
      }
    },
    extras(x, y, w, h, z, R) {
      return R.chance(0.35) ? { lights: [{ x: x + w * 5, y: y + h * 5, z: z + 4, r: 26, power: 0.5, flicker: 0.1, v: R.int(0, 999) }] } : {};
    },
  },
  {
    id: 'window', name: 'Tall window', group: 'Openings', size: [3, 6], anchor: 'face',
    draw(v, x, y, w, h, z, R) {
      const pw = w * C - 4;
      const ph = h * C - 3;
      const cx = x + 2 + pw / 2;
      const r = pw / 2;
      const inside = (i: number, j: number, m: number) => Math.abs(i) <= r - m && (j > r - m || i * i + (j - r) ** 2 <= (r - m) ** 2 + 2) && j >= m && j < ph - m;
      const fill = (m: number, z0: number, z1: number, a: number, b: number) =>
        v.shape(cx, y + 1, r + 1, ph, z0, z1, (i, j) => j >= 0 && inside(i, j, m), a, b);
      const lit = R.chance(0.3);
      fill(0, z + 1, z + 3, AUTO, 0);
      fill(3, z, z + 6, 0, 0);
      fill(3, z + 7, z + 8, lit ? FLAT : AUTO, lit ? paint(GLOW, 7) : deep);
      v.box(cx, y + 3, 1, ph - 5, z + 4, z + 4, H);
      for (let j = Math.floor(r) + 2; j < ph - 3; j += 8) v.box(cx - r + 3, y + j, r * 2 - 5, 1, z + 4, z + 4, H);
      v.box(x, y + ph - 1, w * C, 3, z, z + 3);
    },
    extras(x, y, w, h, z, R) {
      return R.chance(0.3) ? { lights: [{ x: x + w * 5, y: y + h * 5, z: z + 3, r: 44, power: 0.5, flicker: 0.05, v: R.int(0, 999) }] } : {};
    },
  },
  {
    id: 'hatch', name: 'Hatch', group: 'Openings', size: [3, 4], anchor: 'face',
    draw(v, x, y, w, h, z, R) {
      const pw = w * C - 4;
      const ph = h * C - 2;
      v.box(x + 2, y + 2, pw, ph, z + 1, z + 3);
      v.cut(x + 5, y + 5, pw - 6, ph - 6, z, z + 3);
      v.box(x + 6, y + 6, pw - 8, ph - 8, z + 2, z + 4, AUTO, R.chance(0.5) ? rust : 0);
      v.disc(x + 2 + pw / 2, y + 2 + ph * 0.45, 4, z + 1, z + 1, H, 0, 2);
      v.box(x + 2 + pw / 2, y - 2 + ph * 0.45, 1, 9, z + 1, z + 1, H);
      for (const j of [8, ph - 9]) v.box(x + 4, y + j, 4, 3, z + 1, z + 2);
    },
  },
  // ---- Pipes
  {
    id: 'pipe', name: 'Pipe run', group: 'Pipes', size: [10, 1], anchor: 'face',
    draw(v, x, y, w, h, z, R) {
      const tall = h > w;
      const r = Math.max(2, Math.min(4, Math.round(Math.min(w, h) * 2.4)));
      const len = (tall ? h : w) * C;
      const mid = (Math.min(w, h) * C) / 2;
      const col = R.chance(0.35) ? rust : 0;
      if (tall) v.pipeV(x + mid, y, len, r, z, AUTO, col);
      else v.pipeH(x, y + mid, len, r, z, AUTO, col);
      for (let i = R.int(4, 14); i < len - 4; i += R.int(26, 46)) {
        if (tall) v.box(x + mid - r - 1, y + i, r * 2 + 3, 4, z, z + r * 2);
        else v.box(x + i, y + mid - r - 1, 4, r * 2 + 3, z, z + r * 2);
        if (R.chance(0.25) && !tall) {
          v.box(x + i + 1, y + mid - r - 6, 2, 6, z + 1, z + 2, H);
          v.disc(x + i + 1, y + mid - r - 7, 4, z + 1, z + 1, H, paint(B, 6), 2);
        }
      }
    },
  },
  {
    id: 'duct', name: 'Duct', group: 'Pipes', size: [8, 3], anchor: 'face',
    draw(v, x, y, w, h, z, R) {
      const pw = w * C;
      const ph = h * C - 4;
      v.box(x, y + 2, pw, ph, z + 1, z + 7);
      for (let i = 0; i <= pw - 3; i += 20) v.box(x + i, y + 1, 3, ph + 2, z, z + 8);
      for (let i = 20; i < pw - 20; i += 40) {
        if (!R.chance(0.7)) continue;
        v.cut(x + i + 5, y + 7, 13, ph - 10, z, z + 3);
        for (let j = 8; j < ph - 4; j += 3) v.box(x + i + 5, y + j, 13, 1, z + 2, z + 3);
      }
    },
  },
  {
    id: 'box', name: 'Meter box', group: 'Pipes', size: [2, 2], anchor: 'face',
    draw(v, x, y, w, h, z, R) {
      const pw = w * C - 4;
      const ph = h * C - 5;
      v.box(x + 2, y + 2, pw, ph, z, z + 3, AUTO, R.chance(0.4) ? rust : 0);
      v.box(x + 4, y + 4, pw - 4, 4, z, z, AUTO, deep);
      if (R.chance(0.5)) v.box(x + pw - 2, y + ph - 2, 1, 1, z, z, FLAT, paint(GLOW, 12));
      for (let i = 0; i < 3; i++) v.box(x + 5 + i * 3, y + ph + 2, 1, R.int(4, 16), z + 2, z + 2, H);
      v.box(x + 2 + pw / 2, y - R.int(4, 14), 2, 16, z + 2, z + 3, H);
    },
  },
  // ---- Machines
  {
    id: 'fan', name: 'Fan', group: 'Machines', size: [5, 5], anchor: 'face',
    draw(v, x, y, w, _h, z) {
      const r = (w * C) / 2 - 1;
      const cx = x + r + 1;
      const cy = y + r + 1;
      v.box(x + 1, y + 1, r * 2 + 1, r * 2 + 1, z + 1, z + 3);
      v.disc(cx, cy, r - 1, z, z + 7, 0, 0);
      v.disc(cx, cy, r, z, z + 4, AUTO, 0, r - 3);
      v.disc(cx, cy, r - 2, z + 8, z + 9, AUTO, deep);
      for (const [i, j] of [[3, 3], [-3, 3], [3, -3], [-3, -3]]) v.box(cx + Math.sign(i) * (r - 3), cy + Math.sign(j) * (r - 3), 2, 2, z, z);
    },
    extras: (x, y, w, _h, z, R) => ({ movers: [{ kind: 'fan', x: x + (w * C) / 2, y: y + (w * C) / 2, z: z + 5, r: (w * C) / 2 - 5, v: R.int(0, 9999) }] }),
  },
  {
    id: 'wheel', name: 'Wheel', group: 'Machines', size: [8, 8], anchor: 'air',
    draw(v, x, y, w, _h, z, R) {
      const r = (w * C) / 2 - 1;
      const cx = x + r + 1;
      const cy = y + r + 1;
      const teeth = R.chance(0.5);
      v.disc(cx, cy, r - 3, z + 3, z + 6, AUTO, rust, r - 9);
      v.disc(cx, cy, r - 6, z + 2, z + 7, AUTO, 0, r - 8);
      const n = teeth ? Math.round(r / 2.2) : 0;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        v.box(cx + Math.cos(a) * (r - 2) - 2, cy + Math.sin(a) * (r - 2) - 2, 4, 4, z + 3, z + 6, AUTO, rust);
      }
      const spokes = R.int(3, 5);
      const off = R();
      for (let i = 0; i < spokes; i++) {
        const a = ((i + off) / spokes) * Math.PI;
        v.line(cx - Math.cos(a) * (r - 8), cy - Math.sin(a) * (r - 8), cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8), 3, z + 4, z + 5, H);
      }
      v.disc(cx, cy, Math.max(4, r / 5), z + 1, z + 8);
      v.disc(cx, cy, Math.max(1, r / 9), z, z + 1);
    },
  },
  {
    id: 'engine', name: 'Engine', group: 'Machines', size: [7, 5], anchor: 'floor',
    draw(v, x, y, w, h, z, R) {
      const pw = w * C;
      const ph = h * C;
      v.box(x + 2, y + 12, pw - 4, ph - 12, z + 2, z + 9);
      v.box(x, y + ph - 6, pw, 6, z + 1, z + 9);
      const ribs = Math.floor((pw * 0.5) / 5);
      for (let i = 0; i < ribs; i++) v.box(x + 6 + i * 5, y + 4, 3, ph - 14, z + 1, z + 8);
      v.box(x + 4, y + 8, ribs * 5 + 2, 3, z + 1, z + 9);
      const cx = x + pw - 15;
      const cy = y + ph - 20;
      v.disc(cx, cy, 11, z, z + 5);
      v.disc(cx, cy, 8, z, z + 1, AUTO, rust);
      v.disc(cx, cy, 3, z, z + 1, 0, 0);
      v.pipeV(x + pw - 9, y - R.int(2, 12), 26, 2, z + 4, AUTO, rust);
      v.pipeV(x + pw - 18, y + 2, 14, 2, z + 5);
    },
  },
  // ---- Vessels
  {
    id: 'tank', name: 'Tank', group: 'Vessels', size: [5, 8], anchor: 'floor',
    draw(v, x, y, w, h, z, R) {
      const pw = w * C;
      const ph = h * C - 8;
      const cx = x + pw / 2;
      const r = pw / 2 - 2;
      const cap = r * 0.55;
      const round = (t: number) => {
        const j = t * ph;
        return j < cap ? r * Math.sqrt(1 - (1 - j / cap) ** 2 * 0.95) : j > ph - cap * 0.6 ? r * Math.sqrt(Math.max(0, 1 - ((j - ph + cap * 0.6) / (cap * 0.6)) ** 2 * 0.5)) : r;
      };
      const col = R.chance(0.4) ? rust : 0;
      turned(v, cx, y, ph, z + 1, 7, round, AUTO, col);
      for (let j = cap; j < ph - cap; j += R.int(16, 26)) v.box(cx - r - 1, y + j, r * 2 + 3, 2, z + 1, z + 8);
      for (const q of [-r + 2, r - 5]) v.box(cx + q, y + ph - 6, 4, 14, z + 2, z + 7);
      v.pipeV(cx + r * 0.4, y - 5, 12, 2, z + 3);
      v.disc(cx - r * 0.2, y + ph * 0.45, 4, z, z + 1, AUTO, 0, 2);
      if (R.chance(0.5)) {
        for (let j = 6; j < ph; j += 4) v.box(cx + r - 8, y + j, 5, 1, z, z, H);
        v.box(cx + r - 9, y + 4, 1, ph, z, z, H);
        v.box(cx + r - 3, y + 4, 1, ph, z, z, H);
      }
    },
  },
  {
    id: 'stack', name: 'Smokestack', group: 'Vessels', size: [5, 22], anchor: 'floor',
    draw(v, x, y, w, h, z, R) {
      const pw = w * C;
      const ph = h * C;
      const cx = x + pw / 2;
      const r = pw / 2 - 2;
      const taper = R.range(0.55, 0.75);
      const rad = (t: number) => r * (taper + (1 - taper) * t * t);
      turned(v, cx, y, ph, z + 2, 7, rad);
      const step = R.int(24, 38);
      for (let j = 10; j < ph; j += step) {
        const q = rad(j / ph) + 1;
        v.box(cx - q, y + j, q * 2 + 1, 3, z + 1, z + 8);
      }
      v.box(cx - r * taper - 3, y, r * taper * 2 + 7, 5, z + 1, z + 9);
      v.box(cx - r * taper + 2, y - 1, r * taper * 2 - 3, 2, z + 3, z + 7, 0, 0);
      for (let j = 14; j < ph; j += 4) v.box(cx + rad(j / ph) * 0.5, y + j, 4, 1, z + 1, z + 1, H);
    },
    extras: (x, y, w, _h, z, R) => (R.chance(0.7) ? { movers: [{ kind: 'smoke', x: x + (w * C) / 2, y: y - 2, z: z + 5, r: w * 2, v: R.int(0, 9999) }] } : {}),
  },
  {
    id: 'pots', name: 'Stacked pots', group: 'Vessels', size: [6, 4], anchor: 'floor',
    draw(v, x, y, w, h, z, R) {
      const pw = w * C;
      const base = y + h * C;
      for (let row = 0; row < h / 2 + 0.5; row++) {
        const n = Math.max(1, Math.floor(pw / 15) - row);
        for (let i = 0; i < n; i++) {
          if (row && R.chance(0.3)) continue;
          const r = R.int(5, 7);
          const cx = x + pw / 2 + (i - (n - 1) / 2) * 15 + R.int(-1, 1);
          const top = base - (row + 1) * 14;
          const b = R.pick([0, rust, pale, deep, paint(B, R.int(3, 8))]);
          const q = z + 1 + R.int(0, 3) + row;
          turned(v, cx, top, 14, q, 4, (t) => (t < 0.12 ? r * 0.72 : t < 0.24 ? r * 0.55 : r * (0.62 + 0.38 * Math.sin((t - 0.2) * 3.3))), AUTO, b);
        }
      }
    },
  },
  // ---- Landmarks
  {
    id: 'bell', name: 'Bell', group: 'Landmarks', size: [9, 11], anchor: 'hang',
    draw(v, x, y, w, h, z, R) {
      const pw = w * C;
      const ph = h * C;
      const cx = x + pw / 2;
      const r = pw / 2 - 2;
      const yoke = Math.max(8, ph * 0.13);
      const bh = ph - yoke;
      const rad = (t: number) => r * (t < 0.1 ? 0.28 + t * 2.4 : 0.5 + 0.12 * t + 0.38 * Math.pow(Math.max(0, (t - 0.45) / 0.55), 2.2));
      turned(v, cx, y + yoke, bh, z + 1, 8, rad);
      // Cast bands: thin raised rings, and a frieze between the upper two.
      for (const t of [0.13, 0.17, 0.36, 0.8, 0.86, 0.985]) {
        const q = rad(t) + 1;
        v.box(cx - q, y + yoke + bh * t, q * 2 + 1, t > 0.9 ? 3 : 1, z, z + 9);
      }
      const n = Math.max(4, Math.round(r / 5));
      around(n, cx, rad(0.27) - 2, (i, s) => s > 0.25 && v.box(i - 1, y + yoke + bh * 0.21, Math.max(1, Math.round(3 * s)), bh * 0.1, z, z + 1, AUTO, deep));
      if (r > 24) {
        const g = R.int(0, 9999);
        for (let q = 0; q < 3; q++) glyph((i, j) => v.box(cx - 19 + q * 14 + i * 2, y + yoke + bh * 0.48 + j * 2, 2, 2, z, z + 1, AUTO, deep), g + q);
      }
      if (R.chance(0.45)) {
        // A crack climbing from the lip, showing fresh metal.
        let px = cx + R.range(-0.5, 0.5) * r;
        for (let j = bh; j > bh * R.range(0.4, 0.7); j--) {
          px += R.pick([-1, 0, 0, 1]);
          v.cut(px, y + yoke + j, 2, 1, z, z + 4);
          v.set(px - 1, y + yoke + j, z + 1, AUTO, paint(B, 9));
        }
      }
      v.box(cx - r * 0.42, y, r * 0.84, yoke + 2, z + 2, z + 8);
      v.box(cx - r * 0.55, y + 2, r * 1.1, 4, z + 1, z + 9);
      v.box(cx - 1, y + ph - 6, 3, 12, z + 5, z + 6, H);
      v.disc(cx, y + ph + 7, Math.max(2, r / 9), z + 4, z + 7);
    },
  },
  {
    id: 'dome', name: 'Glass dome', group: 'Landmarks', size: [18, 13], anchor: 'floor',
    draw(v, x, y, w, h, z, R, c) {
      const pw = w * C;
      const ph = h * C;
      const cx = x + pw / 2;
      const base = y + ph;
      const wall = ph * 0.3;
      const ry = ph - wall - 8;
      const rx = pw / 2 - 2;
      const broken = 0.15 + c.ruin(cx, y) * 0.8;
      const side = R.chance(0.5) ? 1 : -1;
// Broken away from one shoulder, along a slanting, snapped edge.
      const hole = (i: number, j: number) => {
        const snap = ((((Math.floor(i / 5) * 7 + Math.floor(j / 4) * 13) % 8) + 8) % 8) / 8;
        return ((side * i) / rx) * 0.85 + (-j / ry) * 0.7 + snap * 0.09 > 1.32 - broken * 0.95;
      };
      // Panes first, then iron over them.
      const K = 9;
      v.shape(cx, base - wall, rx, ry, z + 5, z + 5, (i, j) => {
        if (j > 0 || (i / rx) ** 2 + (j / ry) ** 2 > 0.97 || hole(i, j)) return false;
        return (((i + j * 3) % 8) + 8) % 8 === 0 || (((i * 2 + j) % 37) + 37) % 37 < 2;
      }, FLAT | SOFT, pale);
      for (let k = 0; k <= K; k++) {
        const a = (k / K) * Math.PI;
        const top = Math.cos(a) * rx;
        const N = 60;
        for (let q = 0; q < N; q++) {
          // Ribs run from the rim to the crown and bow outward.
          const t = q / N;
          const i = top * Math.cos((t * Math.PI) / 2);
          const j = -ry * Math.sin((t * Math.PI) / 2);
          if (hole(i, j + (k % 3) * 5)) break;
          v.box(cx + i - 1, base - wall + j, k === 0 || k === K ? 4 : 2, 3, k % 2 ? z + 3 : z + 1, z + 5, H);
        }
      }
      for (const t of [0.34, 0.62, 0.84]) {
        const half = rx * Math.sqrt(1 - t * t);
        for (let i = -half; i <= half; i++) if (!hole(i, -ry * t)) v.box(cx + i, base - wall - ry * t, 1, 2, z + 2, z + 5, H);
      }
      // Drum wall with tall panes.
      v.box(cx - rx - 2, base - wall - 3, rx * 2 + 5, 4, z + 2, z + 8);
      for (let i = -rx; i <= rx; i += (rx * 2) / 12) v.box(cx + i - 1, base - wall, 3, wall, z + 3, z + 6, H);
      v.box(cx - rx, base - wall * 0.5, rx * 2, 1, z + 4, z + 5, H);
      v.shape(cx, base, rx, wall, z + 5, z + 5, (i, j) => j < 0 && (((i + j * 3) % 8) + 8) % 8 === 0, FLAT | SOFT, pale);
      v.box(cx - rx - 3, base - 7, rx * 2 + 7, 7, z + 1, z + 9);
      if (!hole(0, -ry)) {
        v.box(cx - 5, base - wall - ry - 6, 11, 7, z + 3, z + 7);
        v.box(cx, base - wall - ry - 16, 1, 11, z + 5, z + 5, H);
      }
    },
  },
  {
    id: 'kiln', name: 'Kiln', group: 'Landmarks', size: [13, 15], anchor: 'floor',
    draw(v, x, y, w, h, z, R) {
      const pw = w * C;
      const ph = h * C;
      const cx = x + pw / 2;
      const r = pw / 2 - 2;
      const rad = (t: number) => (t < 0.16 ? r * 0.24 : r * Math.sqrt(Math.max(0.05, 1 - (1 - (t - 0.16) / 0.84) ** 2.2 * 0.93)));
      turned(v, cx, y, ph, z + 1, 8, rad);
      v.box(cx - r * 0.24 - 2, y, r * 0.48 + 5, 4, z + 1, z + 9);
      for (let j = Math.round(ph * 0.2); j < ph; j += 6) {
        const q = rad(j / ph);
        const row = (j / 6) | 0;
        if ((row * 7 + R.int(0, 2)) % 5 === 0) continue;
        v.cut(cx - q * 0.93, y + j, q * 1.86, 1, z, z + 3);
        for (let i = -q * 0.9 + (row & 1 ? 6 : 0); i < q * 0.9; i += 12) R.chance(0.55) && v.cut(cx + i, y + j, 1, 6, z, z + 3);
      }
      for (const t of [0.34, 0.66]) {
        const q = rad(t) + 1;
        v.box(cx - q, y + ph * t, q * 2 + 1, 3, z, z + 9, AUTO, rust);
      }
      // The mouth: an arch cut to the fire.
      const mw = Math.max(7, r * 0.34);
      const mh = Math.max(16, ph * 0.28);
      const arch = (m: number) => (i: number, j: number) => j <= 0 && j > -mh - m && Math.abs(i) <= mw + m && (j > -(mh - mw) || i * i + (j + mh - mw) ** 2 <= (mw + m) ** 2);
      v.shape(cx, y + ph, mw + 5, mh + 5, z, z + 4, arch(4), AUTO, 0);
      v.shape(cx, y + ph, mw, mh, z, z + 6, arch(0), 0, 0);
      v.shape(cx, y + ph, mw, mh, z + 7, z + 9, arch(0), FLAT, paint(GLOW, 15));
      for (let i = -mw + 2; i < mw; i += 5) v.box(cx + i, y + ph - mh * R.range(0.12, 0.4), 4, mh, z + 5, z + 6, AUTO, deep);
      if (R.chance(0.6)) {
        // A split in the shell with light in it.
        let px = cx + R.pick([-1, 1]) * r * R.range(0.35, 0.6);
        for (let j = ph * 0.4; j < ph * R.range(0.6, 0.85); j++) {
          px += R.pick([-1, 0, 0, 1]);
          v.cut(px, y + j, 2, 1, z, z + 5);
          v.box(px, y + j, 2, 1, z + 5, z + 6, FLAT, paint(GLOW, 11));
        }
      }
    },
    extras: (x, y, w, h, z, R) => ({
      lights: [{ x: x + (w * C) / 2, y: y + h * C - 14, z: z + 1, r: 60 + w * 5, power: 1, flicker: 0.35, v: R.int(0, 999) }],
      movers: [
        { kind: 'smoke', x: x + (w * C) / 2, y: y - 2, z: z + 5, r: w, v: R.int(0, 9999) },
        { kind: 'spark', x: x + (w * C) / 2, y: y + h * C - 10, z: z + 1, r: w * 1.5, v: R.int(0, 9999) },
      ],
    }),
  },
  {
    id: 'tree', name: 'Dead tree', group: 'Landmarks', size: [10, 14], anchor: 'floor',
    draw(v, x, y, w, h, z, R) {
      const limb = (px: number, py: number, a: number, len: number, t: number, q: number) => {
        let bend = R.range(-0.05, 0.05);
        for (let i = 0; i < len; i++) {
          px += Math.cos(a);
          py += Math.sin(a);
          a += bend + R.range(-0.09, 0.09);
          if (R.chance(0.08)) bend = R.range(-0.07, 0.07);
          const s = Math.max(1, Math.round(t * (1 - (i / len) * 0.45)));
          v.box(px - s / 2, py - s / 2, s, s, q, q + Math.min(3, s), H);
          if (t > 1.6 && i > len * 0.35 && R.chance(0.055)) limb(px, py, a + R.pick([-1, 1]) * R.range(0.5, 1.1), len * R.range(0.4, 0.7), t * 0.58, Math.max(z, Math.min(z + 8, q + R.int(-1, 1))));
        }
        if (t > 1.3) for (const s of [-1, 1]) limb(px, py, a + s * R.range(0.25, 0.7), len * R.range(0.5, 0.75), t * 0.6, q);
      };
      const base = y + h * C;
      const cx = x + (w * C) / 2;
      const t = Math.max(3, w * 0.7);
      limb(cx, base + 2, -Math.PI / 2 + R.range(-0.2, 0.2), h * C * 0.42, t, z + 4);
      for (const s of [-1, 1]) v.line(cx, base - 5, cx + s * (t + 3), base + 2, 3, z + 3, z + 6, H);
    },
  },
  {
    id: 'lamp', name: 'Lamp post', group: 'Landmarks', size: [2, 6], anchor: 'floor',
    draw(v, x, y, w, h, z, R) {
      const cx = x + (w * C) / 2;
      const ph = h * C;
      const s = R.chance(0.5) ? 1 : -1;
      v.box(cx - 1, y + 4, 2, ph - 4, z + 4, z + 5, H);
      v.box(cx - 3, y + ph - 5, 6, 5, z + 3, z + 6);
      v.line(cx, y + 5, cx + s * 7, y + 2, 2, z + 4, z + 5, H);
      v.box(cx + s * 7 - 3, y + 3, 7, 2, z + 3, z + 6, H);
      v.box(cx + s * 7 - 2, y + 5, 5, 5, z + 4, z + 5, FLAT | HARD, paint(GLOW, 15));
      v.box(cx + s * 7 - 2, y + 10, 5, 1, z + 3, z + 6, H);
    },
    extras(x, y, w, _h, z, R) {
      const s = R.chance(0.5) ? 1 : -1;
      return { lights: [{ x: x + (w * C) / 2 + s * 7, y: y + 8, z: z + 4, r: 62, power: 0.9, flicker: R.chance(0.3) ? 0.9 : 0.12, v: R.int(0, 999) }] };
    },
  },
  {
    id: 'sign', name: 'Sign', group: 'Landmarks', size: [3, 7], anchor: 'side',
    draw(v, x, y, w, h, z, R) {
      const pw = w * C - 6;
      const ph = h * C - 4;
      v.box(x + 3, y + 2, pw, ph, z + 2, z + 4, AUTO, deep);
      v.box(x + 5, y + 4, pw - 4, ph - 4, z + 1, z + 2);
      const n = Math.floor((ph - 8) / 18);
      const g = R.int(0, 99999);
      const s = Math.max(2, Math.floor((pw - 8) / 6));
      for (let k = 0; k < n; k++) {
        const dead = R.chance(0.2);
        glyph((i, j) => R.chance(0.94) && v.box(x + 7 + i * s, y + 8 + k * 18 + j * 2, s, 2, z, z + 1, FLAT, dead ? deep : paint(B, 12)), g + k);
      }
      v.box(x, y + 6, 4, 2, z + 3, z + 4, H);
      v.box(x, y + ph - 6, 4, 2, z + 3, z + 4, H);
    },
  },
];

export const PIECE = new Map(PIECES.map((p) => [p.id, p]));

/** How far a piece may draw outside its cells. */
const SPILL = 24;
export const pieceBox = (p: Placed) => ({ x: p.x - SPILL, y: p.y - SPILL, w: p.w * C + SPILL * 2, h: p.h * C + SPILL * 2 });

export function drawPiece(v: Vox, p: Placed, c: Ctx): void {
  const def = PIECE.get(p.kind);
  if (!def) return;
  v.clip(pieceBox(p));
  def.draw(v, p.x, p.y, p.w, p.h, p.band * 10, rng(p.v), c);
  v.clip();
}
export function pieceExtras(p: Placed): Extras {
  return PIECE.get(p.kind)?.extras?.(p.x, p.y, p.w, p.h, p.band * 10, rng(p.v)) ?? {};
}
