// A still picture of any part of any recipe, drawn on the CPU. Used for every thumbnail: worlds, variants,
// materials and pieces. Same marching, shadow and colours as the shader, without weather.
import { BIOME } from './biomes.ts';
import { bakeRect, planOf } from './bake.ts';
import { LUT_H, LUT_W, buildLut, inksAt, mix, toRgb, type Lab } from './colour.ts';
import { FH, FW, drawFar } from './far.ts';
import { PIECE } from './pieces.ts';
import type { Item } from './plan.ts';
import { fbm } from './rng.ts';
import { D, WH, rectClip, type Placed, type Recipe, type Rect } from './world.ts';

export interface Shot {
  rect: Rect; // the part of the world to show, in px
  w: number; // picture size
  h: number;
  /** No sky, just the thing on nothing. */
  bare?: boolean;
  /** Only this piece. */
  only?: Placed;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export function snapshot(r: Recipe, s: Shot): Uint8ClampedArray {
  const { rect } = s;
  const out = new Uint8ClampedArray(s.w * s.h * 4);
  const items: Item[] = s.only ? [{ id: 1, mine: true, [PIECE.has(s.only.kind) ? 'piece' : 'plant']: s.only, box: { x: -999, y: -999, w: 9999, h: 9999 }, hit: rect }] : planOf(r);
  const win = rectClip({ x: rect.x - 14, y: rect.y - 14, w: rect.w + 28, h: rect.h + 40 });
  const vox = bakeRect(r, items, win);
  const ink = inksAt(BIOME[r.biome], r.mood.time);
  const lut = new Uint8Array(LUT_W * LUT_H * 4);
  buildLut(ink, r.mood, lut);
  const far = s.bare ? null : drawFar(r.biome, r.seed);
  const at = (x: number, y: number, z: number) => {
    x = Math.max(win.x, Math.min(win.x + win.w - 1, x)) - win.x;
    y = Math.max(win.y, Math.min(win.y + win.h - 1, y)) - win.y;
    return ((z * win.h + y) * win.w + x) * 2;
  };
  const lx = -r.mood.sunX * 1.35;
  const ly = 0.4 + r.mood.sunY * 1.05;
  const px = (c: Lab) => toRgb(c).map((v) => v * 255) as [number, number, number];
  const sky = px(ink.sky);
  const low = px(mix(ink.sky, ink.haze, 0.62));
  const planes = [0, 1, 2].map((k) => px(mix(ink.haze, ink.sky, 0.24 + k * 0.24)));
  const pool = px(ink.water);
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h * 0.33;
  for (let j = 0; j < s.h; j++)
    for (let i = 0; i < s.w; i++) {
      const wx = rect.x + ((i + 0.5) * rect.w) / s.w;
      const wy = rect.y + ((j + 0.5) * rect.h) / s.h;
      const o = (j * s.w + i) * 4;
      const under = r.mood.water > 0 && !s.bare && wy > WH - r.mood.water;
      let hit = -1;
      let hx = 0;
      let hy = 0;
      let q = 0;
      for (let z = 0; z < D; z++) {
        const k = 1 + (z - 5) * 0.003;
        hx = Math.floor(cx + (wx - cx) * k);
        hy = Math.floor(cy + (wy - cy) * k);
        q = at(hx, hy, z);
        if (vox[q]) {
          hit = z;
          break;
        }
      }
      let c: ArrayLike<number>;
      if (hit < 0) {
        if (s.bare) continue;
        const g = Math.floor(((j / s.h) * 0.95 * 9) + BAYER[(j & 3) * 4 + (i & 3)] / 16) / 9;
        c = [0, 1, 2].map((n) => sky[n] + (low[n] - sky[n]) * Math.min(1, g));
        for (let k = 0; k < 3; k++) {
          const f = 0.72 - k * 0.17;
          const u = Math.floor((((wx - rect.x + rect.x * f + 180 * k) % FW) + FW) % FW);
          const v = Math.max(0, Math.min(FH - 1, Math.floor(wy - rect.y + rect.y * f + (WH - rect.h) * (1 - f) * 0.62)));
          const t = far![(v * FW + u) * 4 + k];
          if (t) {
            const m = t === 3 ? 1.05 : t === 1 ? 0.955 : 1;
            c = planes[k].map((n) => n * m);
            break;
          }
        }
      } else {
        const a = vox[q];
        const slot = (a >> 2) & 3;
        const str = a >> 4;
        const tone = (a & 3) - 1;
        let lit = 1;
        for (let z = hit - 1; z >= 0 && lit; z--) if (vox[at(Math.floor(hx - lx * (hit - z)), Math.floor(hy - ly * (hit - z)), z)]) lit = 0;
        if (!s.bare && fbm(hx * 0.013, hy * 0.013, 77) < 0.5) lit = 0;
        const row = slot === 3 ? 216 + str : tone * 2 + lit + (slot === 0 ? vox[q + 1] * 6 : slot === 1 ? 24 + str * 6 : 120 + str * 6);
        const l = (row * LUT_W + hit) * 4;
        c = lut.subarray(l, l + 3);
      }
      const w = under ? 0.5 : 0;
      for (let n = 0; n < 3; n++) out[o + n] = c[n] + (pool[n] - c[n]) * w;
      out[o + 3] = 255;
    }
  return out;
}
