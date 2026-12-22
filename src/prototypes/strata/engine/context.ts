// Everything a generator may ask about the scene. All answers depend only on nearby cells.
import { fbm, hash, hashText, noise } from './rng.ts';
import { BAND, CELL, GH, GW, WW, cellIndex, growAt, type Recipe } from './world.ts';

export interface Ctx {
  r: Recipe;
  seed: number;
  /** Material index + 1 at a cell, 0 for air. Beyond the world's edge the edge cell repeats. */
  cell(band: number, cx: number, cy: number): number;
  /** Dressing hash for a cell. Changes with "Again", never with shapes. */
  dress(band: number, cx: number, cy: number, salt: number): number;
  /** 0..1, how broken things are around a pixel. Always a gradient across the world. */
  ruin(x: number, y: number): number;
  /** 0..1, painted growth plus the mood sliders. */
  growth(kind: number, band: number, x: number, y: number): number;
  z0(band: number): number;
}

export function context(r: Recipe): Ctx {
  const world = hashText(r.seed);
  const seed = hash(world, r.dress, 77);
  const lean = hash(world, 5) & 1;
  const m = r.mood;
  const base = [m.overgrown, m.overgrown * 0.8, 0.25 + m.overgrown * 0.6, m.ruined * 0.7, 0.2 + m.wet * 0.8];
  return {
    r,
    seed,
    cell(band, cx, cy) {
      cx = cx < 0 ? 0 : cx >= GW ? GW - 1 : cx;
      cy = cy < 0 ? 0 : cy >= GH ? GH - 1 : cy;
      return r.mass[band][cy * GW + cx];
    },
    dress(band, cx, cy, salt) {
      const i = cx < 0 || cy < 0 || cx >= GW || cy >= GH ? 0 : r.reroll[band][cellIndex(cx, cy)];
      return hash(seed + i * 7919, cx + cy * 131, band, salt);
    },
    ruin(x, y) {
      const across = lean ? x / WW : 1 - x / WW;
      return Math.min(1, m.ruined * (0.25 + 1.5 * across) * (0.35 + 1.3 * noise(x * 0.017, y * 0.02, world + 3)));
    },
    growth(kind, band, x, y) {
      const cx = Math.max(0, Math.min(GW - 1, Math.floor(x / CELL)));
      const cy = Math.max(0, Math.min(GH - 1, Math.floor(y / CELL)));
      const painted = growAt(r, kind, band)[cellIndex(cx, cy)] / 15;
      const patch = fbm(x * 0.02 + kind * 31, y * 0.024, world + 11 + kind);
      return Math.min(1, Math.max(0, base[kind] * (patch * 3 - 0.75)) + painted);
    },
    z0: (band) => band * BAND,
  };
}
