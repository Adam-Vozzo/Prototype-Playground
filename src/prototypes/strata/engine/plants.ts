// Growth that stands on things. Colour runs from the stem swatch at the base to the leaf swatch at the tip.
import { rng, type Rng } from './rng.ts';
import { A, AUTO, B, DARK, FLAT, HARD, LIT, SOFT, paint, type Vox } from './vox.ts';
import type { Placed, Rect } from './world.ts';

export interface PlantDef {
  id: string;
  name: string;
  w: number; // px, before scaling
  h: number;
  draw(v: Vox, x: number, y: number, w: number, h: number, z: number, R: Rng): void;
}

const G = AUTO | SOFT | HARD;
const tip = (t: number) => paint(A, 2 + t * 13);

/** A stem that bends as it goes. Calls back at every pixel so leaves can hang off it. */
function stem(v: Vox, x: number, y: number, a: number, len: number, bend: number, z: number, t: number, each?: (x: number, y: number, k: number, a: number) => void, from = 0, to = 1) {
  for (let i = 0; i < len; i++) {
    const k = i / len;
    x += Math.cos(a);
    y += Math.sin(a);
    a += bend * (0.4 + k);
    const s = t > 1 && k < 0.6 ? t : 1;
    v.box(x - s / 2, y, s, 1, z, z, G, tip(from + (to - from) * k));
    each?.(x, y, k, a);
  }
  return [x, y] as const;
}

export const PLANTS: PlantDef[] = [
  {
    id: 'fern', name: 'Fern', w: 26, h: 18,
    draw(v, x, y, w, h, z, R) {
      const n = R.int(4, 7);
      for (let i = 0; i < n; i++) {
        const s = (i / (n - 1)) * 2 - 1 + R.range(-0.12, 0.12);
        const len = h * R.range(0.7, 1.1) * (1.1 - Math.abs(s) * 0.15);
        stem(v, x + s * 2, y, -Math.PI / 2 + s * 0.75, len, (s / Math.max(8, w)) * 1.8, z + R.int(0, 3), 1, (px, py, k, a) => {
          if (k < 0.15) return;
          const q = Math.round((1 - k) * h * 0.24) + 1;
          const nx = -Math.sin(a);
          const ny = Math.cos(a);
          for (const d of [-1, 1]) for (let j = 1; j <= q; j++) if ((Math.round(k * len) + j) % 2 === 0) v.set(px + nx * d * j, py + ny * d * j + j * 0.4, z, G, tip(k * 0.7 + (j / q) * 0.3));
        });
      }
    },
  },
  {
    id: 'leaf', name: 'Broad leaf', w: 30, h: 30,
    draw(v, x, y, w, h, z, R) {
      const n = R.int(3, 5);
      for (let i = 0; i < n; i++) {
        const s = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
        const q = z + (i % 3);
        const [tx, ty] = stem(v, x + s * 2, y, -Math.PI / 2 + s * 0.6 + R.range(-0.1, 0.1), h * R.range(0.5, 0.95), s * 0.03, q, 2, undefined, 0, 0.35);
        // A shield-shaped leaf with a bright midrib and a dark notch.
        const lw = Math.max(3, w * R.range(0.16, 0.26));
        const lh = lw * R.range(1.1, 1.6);
        const lean = s * 0.5;
        v.shape(tx, ty, lw + lh, lh + 1, q, q + 1, (a, b) => {
          const t = (b + lh * 0.45) / (lh * 1.45);
          if (t < 0 || t > 1) return false;
          const half = lw * Math.sin(Math.pow(1 - t, 0.75) * Math.PI * 0.86 + 0.25) * 0.95;
          return Math.abs(a - lean * b) <= half;
        }, G, tip(0.62 + R() * 0.3));
        for (let b = -lh * 0.4; b < lh * 0.85; b++) v.set(tx + lean * b, ty + b, q, (b | 0) % 4 === 3 ? DARK | HARD : LIT | HARD, tip(0.9));
      }
    },
  },
  {
    id: 'curl', name: 'Curl', w: 16, h: 30,
    draw(v, x, y, _w, h, z, R) {
      for (let i = 0; i < R.int(1, 3); i++) {
        const d = R.pick([-1, 1]);
        let a = -Math.PI / 2 - d * 0.15;
        let px = x + R.int(-5, 5);
        let py = y;
        const len = h * R.range(0.7, 1.15);
        const q = z + R.int(0, 3);
        for (let k = 0; k < len * 1.7; k++) {
          const t = k / (len * 1.7);
          px += Math.cos(a);
          py += Math.sin(a);
          a += d * (t < 0.55 ? 0.006 : 0.03 + (t - 0.55) * 1.1);
          v.box(px, py, t < 0.5 ? 2 : 1, 1, q, q, G, tip(t));
        }
        v.disc(px, py, 1, q, q, G, paint(B, 9));
      }
    },
  },
  {
    id: 'reed', name: 'Reeds', w: 18, h: 26,
    draw(v, x, y, w, h, z, R) {
      const n = R.int(5, 10);
      for (let i = 0; i < n; i++) {
        const s = R.range(-1, 1);
        const q = z + R.int(0, 4);
        const [tx, ty] = stem(v, x + (s * w) / 2, y, -Math.PI / 2 + s * 0.12, h * R.range(0.5, 1.15), s * 0.012, q, 1, undefined, 0, 0.8);
        if (R.chance(0.35)) v.box(tx - 1, ty - 1, 2, R.int(4, 7), q, q + 1, G, paint(B, 5));
      }
    },
  },
  {
    id: 'shrub', name: 'Shrub', w: 30, h: 22,
    draw(v, x, y, w, h, z, R) {
      // Leaf clusters: several small clumps with sky between them, never one blob.
      const n = R.int(7, 13);
      for (let i = 0; i < n; i++) {
        const cx = x + (R() + R() - 1) * w * 0.62;
        const cy = y - R.range(0.12, 1) * h * (1 - (Math.abs(cx - x) / w) * 0.9);
        const r = R.range(1.8, 4.2);
        const q = z + R.int(0, 4);
        v.line(x, y, cx, cy, 1, q + 1, q + 1, G, tip(0.05));
        const k = 0.35 + (1 - (cy - (y - h)) / h) * 0.55;
        v.shape(cx, cy, r + 1, r, q, q + 1, (a, b) => (a * a) / ((r + 1) * (r + 1)) + (b * b) / (r * r) < 1 && (a * 3 + b * 5 + i) % 7 !== 0, G, tip(k));
      }
      if (R.chance(0.35)) for (let i = 0; i < 3; i++) v.box(x + R.range(-0.5, 0.5) * w, y - h * R.range(0.4, 1), 2, 2, z, z, FLAT | HARD, paint(B, 13));
    },
  },
  {
    id: 'shelf', name: 'Shelf fungus', w: 20, h: 14,
    draw(v, x, y, _w, h, z, R) {
      const n = R.int(3, 6);
      let px = x + R.int(-3, 3);
      for (let i = 0; i < n; i++) {
        const r = Math.max(2, h * R.range(0.2, 0.5) * (1 - (i / n) * 0.5));
        const py = y - 1 - i * h * 0.24;
        v.shape(px, py, r + 1, r, z, z + 4, (a, b) => b <= 0 && b > -r * 0.5 && a * a <= r * r * (1 + b / (r * 0.6)), G, paint(A, 5 + i));
        v.box(px - r * 0.8, py + 1, r * 1.6, 1, z + 1, z + 4, DARK | HARD, paint(A, 2));
        px += R.int(-4, 4);
      }
    },
  },
];

export const PLANT = new Map(PLANTS.map((p) => [p.id, p]));

/** For plants, x is the root and y the ground; w and h are in pixels. */
export const plantBox = (p: Placed): Rect => {
  const r = Math.ceil(Math.max(p.w, p.h) * 1.15 + 6);
  return { x: p.x - r, y: p.y - Math.ceil(p.h * 1.5 + 8), w: r * 2, h: Math.ceil(p.h * 1.5 + 8) + 14 };
};

export function drawPlant(v: Vox, p: Placed): void {
  const def = PLANT.get(p.kind);
  if (!def) return;
  v.clip(plantBox(p));
  const R = rng(p.v);
  def.draw(v, p.x, p.y, p.w, p.h, p.band * 10 + 1 + R.int(0, 4), R);
  v.clip();
}
