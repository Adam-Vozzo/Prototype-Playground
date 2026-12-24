import type * as T from 'three';
import { field, random, sheet } from '../../look/paint';

const kept = new Map<string, T.CanvasTexture>();
/** A spill seen from above: hard pixel edge, a pale rim of light, a darker middle. */
export function blot(liquid: 'water' | 'oil'): T.CanvasTexture {
  let t = kept.get(liquid);
  if (t) return t;
  const seed = liquid === 'oil' ? 41 : 17;
  t = sheet(
    96,
    96,
    (c) => {
      c.clearRect(0, 0, 96, 96);
      const r = random(seed);
      const inks = liquid === 'oil' ? ['#17120d', '#231a10', '#3a2a16', '#7a5a2c', '#b08a4a'] : ['#26302f', '#2e3b3a', '#3a4a48', '#56696a', '#8c9f9a'];
      for (let y = 0; y < 96; y++)
        for (let x = 0; x < 96; x++) {
          const dx = (x - 47.5) / 47.5,
            dy = (y - 47.5) / 47.5,
            a = Math.atan2(dy, dx),
            edge = 0.84 + 0.1 * Math.sin(a * 3 + seed) + 0.06 * Math.sin(a * 7 + seed * 2) + 0.04 * Math.sin(a * 13),
            d = Math.hypot(dx, dy) / edge;
          if (d > 1) continue;
          // Broken bands of reflected sky, flattened like the surface they lie on.
          const sky = field(x / 96, y / 96, 3, 9, seed) * 0.65 + field(x / 96, y / 96, 9, 22, seed + 1) * 0.35;
          let k = d > 0.94 ? 0 : d > 0.88 ? 2 : sky > 0.66 ? 3 : sky > 0.54 ? 2 : 1;
          if (k === 3 && sky > 0.74) k = 4;
          if (r() < 0.03) k = Math.max(0, k - 1);
          c.fillStyle = inks[k];
          c.fillRect(x, y, 1, 1);
        }
    },
    seed,
  );
  kept.set(liquid, t);
  return t;
}
