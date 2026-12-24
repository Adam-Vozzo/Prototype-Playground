/** Seeded chance and the tileable noise that paint, sky and light share. */
export function random(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    const t = Math.imul(s ^ (s >>> 13), 3266489917) >>> 0;
    return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
  };
}
/** Tileable value noise, 0..1. */
export function field(u: number, v: number, sx: number, sy: number, seed = 0) {
  const x = u * sx,
    y = v * sy,
    i = Math.floor(x),
    j = Math.floor(y);
  const at = (a: number, b: number) => {
    let h = Math.imul(((a % sx) + sx) % sx, 374761393) ^ Math.imul(((b % sy) + sy) % sy, 668265263) ^ Math.imul(seed + 11, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const f = x - i,
    g = y - j,
    s = f * f * (3 - 2 * f),
    t = g * g * (3 - 2 * g);
  return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
}
export const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const step = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
