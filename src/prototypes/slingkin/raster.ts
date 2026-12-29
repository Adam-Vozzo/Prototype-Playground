import { rgb } from './stack';

export type Projected = { x: number; y: number; depth: number };

export function shade(colour: number, amount: number) {
  const r = Math.round((colour >> 16) * amount);
  const g = Math.round((colour >> 8 & 255) * amount);
  const b = Math.round((colour & 255) * amount);
  return rgb(r << 16 | g << 8 | b);
}

// Interpolate depth between intersections on each scanline, so overlapping
// ears, tails, snouts and face paint occlude correctly from every side.
export function polygon(points: Projected[], ink: number, pixels: Uint32Array, depth: Float32Array, plane: number) {
  let top = plane, bottom = 0;
  for (const p of points) { top = Math.min(top, p.y); bottom = Math.max(bottom, p.y); }
  for (let j = Math.max(0, Math.ceil(top)); j < Math.min(bottom, plane); j++) {
    let left = Infinity, right = -Infinity, a = 0, b = 0;
    for (let i = 0; i < points.length; i++) {
      const p = points[i], q = points[(i + 1) % points.length];
      if ((p.y <= j) === (q.y <= j)) continue;
      const t = (j - p.y) / (q.y - p.y);
      const x = p.x + t * (q.x - p.x), z = p.depth + t * (q.depth - p.depth);
      if (x < left) { left = x; a = z; }
      if (x > right) { right = x; b = z; }
    }
    const step = (b - a) / (right - left);
    for (let i = Math.max(0, Math.ceil(left)); i < Math.min(right, plane); i++) {
      const z = a + step * (i - left), pos = j * plane + i;
      if (z <= depth[pos]) continue;
      depth[pos] = z;
      pixels[pos] = ink;
    }
  }
}
