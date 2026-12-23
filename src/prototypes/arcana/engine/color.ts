/** Colour ramps shared by every card, plus little painters for pixel texture. Pure. */
import type { Paint } from './clay';

/** Dark → light. */
export type Ramp = readonly number[];

export const C = {
  ink: 0x1a1620, inkSoft: 0x3a3340, white: 0xf6f2e8, bone: 0xe8dcc4, black: 0x232029,
  yellow: 0xf5e04e, gold: 0xe2b53c, orange: 0xe2702f, red: 0xd0402b, crimson: 0x8f2230,
  sky: 0x8ccbe4, blue: 0x3f7fb5, teal: 0x5f9399, navy: 0x27406b, green: 0x7f9c40, leaf: 0x4f7a36,
  grey: 0xa89c98, mauve: 0xa58e95, brown: 0x9a6a38, skin: 0xe3a873,
} as const;

export const R = {
  ink: [0x120f17, 0x1f1b26, 0x332d3b, 0x4a4352],
  steel: [0x2a3040, 0x4c5a70, 0x7f94a8, 0xb4c8d4, 0xeaf4f6],
  silver: [0x5b5f6e, 0x8c93a0, 0xbcc3c9, 0xe6e9e6, 0xffffff],
  white: [0x9c95a3, 0xc6bfc4, 0xe6e0da, 0xf6f2e8, 0xffffff],
  bone: [0x8b7763, 0xb8a184, 0xd9c6a4, 0xeee2c6, 0xfbf5e2],
  stone: [0x4f4852, 0x716871, 0x958b8f, 0xb5aca9, 0xd3ccc5],
  sand: [0x9c6a36, 0xc58d43, 0xe0b45a, 0xf0d27c, 0xfae9a8],
  gold: [0x7a4a1c, 0xb27a24, 0xe0ae38, 0xf7d858, 0xfff3a6],
  yellow: [0xc08a22, 0xe0b430, 0xf5dc48, 0xfcef82, 0xfffac4],
  orange: [0x7c2c1a, 0xb04a22, 0xe0702e, 0xf39a48, 0xfac67a],
  red: [0x5a1420, 0x8f2026, 0xc8382a, 0xe35a3c, 0xf08a62],
  crimson: [0x3a0e1e, 0x64162a, 0x8f2338, 0xb23c4c, 0xd0626a],
  rose: [0x8a3448, 0xba5468, 0xdc8290, 0xf0b0b4, 0xfbdad6],
  purple: [0x2e2244, 0x4a3868, 0x6e5690, 0x967eb4, 0xc0acd2],
  mauve: [0x55434f, 0x7a6470, 0xa08892, 0xbfaab0, 0xdccdce],
  navy: [0x141c38, 0x1f3058, 0x305082, 0x4a76aa, 0x7aa4cc],
  blue: [0x1f3f70, 0x2f6298, 0x4a8cc0, 0x7cb8dc, 0xb4def0],
  sky: [0x4a8ab0, 0x6cb0d0, 0x8ccbe4, 0xb0e0f0, 0xdcf4fa],
  teal: [0x23454c, 0x3a656c, 0x5a8e94, 0x84b2b2, 0xb8d6d0],
  green: [0x2c4a26, 0x4a6e2e, 0x73943a, 0x9cb84e, 0xc8d878],
  leaf: [0x1c3a26, 0x2f5a32, 0x4c7e3c, 0x74a04a, 0xa4c464],
  olive: [0x45431f, 0x68652c, 0x8e8a3e, 0xb0ac58, 0xd2cc80],
  brown: [0x3c2418, 0x5e3a22, 0x865630, 0xae7a46, 0xd2a468],
  wood: [0x4a2c1a, 0x744624, 0xa06a34, 0xc48e4c, 0xe0b674],
  skin: [0x8a4e34, 0xb87448, 0xdc9e68, 0xf0be8a, 0xfadcb0],
  tan: [0x5e3422, 0x8a5232, 0xb47646, 0xd29a64, 0xeabe8c],
  dark: [0x3a2018, 0x5a3424, 0x7e4e34, 0xa06c4a, 0xc08e66],
  fire: [0xa8281c, 0xe0501e, 0xf88c28, 0xfcc83c, 0xfff6b0],
  water: [0x1e4c78, 0x2e74a4, 0x4ea0c4, 0x86ccdc, 0xdaf4f4],
  night: [0x0c1024, 0x161e3c, 0x243058, 0x384a7a, 0x5a70a0],
} satisfies Record<string, Ramp>;

/** Cheap stable hash 0…1. */
export function hash(x: number, y = 0, z = 0): number {
  let h = Math.imul(Math.floor(x) | 0, 374761393) ^ Math.imul(Math.floor(y) | 0, 668265263) ^ Math.imul(Math.floor(z) | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const sm = (t: number) => t * t * (3 - 2 * t);
/** Smooth value noise 0…1. */
export function noise(x: number, y = 0, z = 0): number {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = sm(x - X), v = sm(y - Y), w = sm(z - Z);
  const L = (a: number, b: number, t: number) => a + (b - a) * t;
  return L(
    L(L(hash(X, Y, Z), hash(X + 1, Y, Z), u), L(hash(X, Y + 1, Z), hash(X + 1, Y + 1, Z), u), v),
    L(L(hash(X, Y, Z + 1), hash(X + 1, Y, Z + 1), u), L(hash(X, Y + 1, Z + 1), hash(X + 1, Y + 1, Z + 1), u), v), w);
}
export const fbm = (x: number, y = 0, z = 0): number => noise(x, y, z) * 0.55 + noise(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise(x * 4.3, y * 4.3, z * 4.3) * 0.15;

/** Noise that repeats every `period` units along x, for ground that streams past. `size` = size of a patch. */
export const loopNoise = (x: number, z: number, period: number, size: number): number => {
  const a = (x / period) * 6.283185307, q = period / 6.283185307 / size;
  return fbm(Math.cos(a) * q + 90, Math.sin(a) * q + 90, z / size + 40);
};
/** Pick from a ramp with t 0…1. */
export const pick = (r: Ramp, t: number): number => r[Math.max(0, Math.min(r.length - 1, Math.floor(t * r.length)))];
export const mix = (a: number, b: number, t: number): number => {
  const f = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t) << s;
  return f(16) | f(8) | f(0);
};

// ---- painters: return a Paint. Coordinates are local to the shape.
/** Clumpy pixel texture around the middle of a ramp. */
export const mottle = (r: Ramp, scale = 4, mid = 0.55, spread = 0.5): Paint => (_x, _y, _z, x, y, z) =>
  pick(r, mid + (fbm(x / scale, y / scale, z / scale) - 0.5) * spread * 2);
/** Cloth: vertical ink folds that widen downward. y0/y1 = hem and shoulder in local coords. */
export const cloth = (r: Ramp, folds = 9, o: { ink?: number; phase?: number; cx?: number; cz?: number; depth?: number } = {}): Paint => (x, _y, z, wx, wy, wz) => {
  const a = Math.atan2(x - (o.cx ?? 0), z - (o.cz ?? 0));
  const s = Math.sin(a * folds + (o.phase ?? 0) + (noise(wy / 14, a * 2) - 0.5) * 2.4);
  const n = (hash(wx, wy, wz) - 0.5) * 0.08;
  const t = 0.52 + s * (o.depth ?? 0.3) + n;
  return s < -0.93 && noise(wy / 6, a * 5) > 0.35 ? (o.ink ?? r[0]) : pick(r, t);
};
/** Coursed masonry. */
export const bricks = (r: Ramp, w = 10, h = 6, mortar = r[0]): Paint => (_x, _y, _z, x, y, z) => {
  const row = Math.floor(y / h), k = x + z + (row & 1 ? w / 2 : 0), col = Math.floor(k / w);
  if (y - row * h < 1 || k - col * w < 1) return mortar;
  return pick(r, 0.45 + hash(col, row, 7) * 0.35 + (hash(x, y, z) - 0.5) * 0.12);
};
/** Wood grain running along y. */
export const grain = (r: Ramp, scale = 2): Paint => (x, y, z) => pick(r, 0.25 + noise(x * scale + 9, y / 9, z * scale) * 0.6);
/** Feathers: rows of overlapping scallops. */
export const feathers = (r: Ramp, w = 4, h = 5): Paint => (x, y) => {
  const row = Math.floor(y / h), u = (x / w + (row & 1 ? 0.5 : 0)) % 1, k = Math.abs(((u + 1) % 1) - 0.5) * 2, v = (y / h) % 1;
  return ((v + 1) % 1) < k * 0.5 ? r[0] : pick(r, 0.5 + ((v + 1) % 1) * 0.45);
};
/** Short engraved hatch lines, for the RWS ink look. */
export const hatch = (r: Ramp, base = 0.6, every = 4, ink = r[0]): Paint => (_x, _y, _z, x, y, z) => {
  const k = Math.floor(x + z * 0.7 + Math.floor(y / 5) * 2);
  return k % every === 0 && hash(k, Math.floor(y / 5)) > 0.45 ? ink : pick(r, base + (hash(x, y, z) - 0.5) * 0.12);
};
/** Repeat a small motif over a base painter (embroidery, roses on a robe). */
export const motif = (base: Paint, rows: string[], map: Record<string, number>, gapX: number, gapY: number): Paint => (x, y, z, wx, wy, wz) => {
  const w = rows[0].length, h = rows.length, ry = Math.floor(wy / gapY), a = Math.floor(wx + (ry & 1 ? gapX / 2 : 0));
  const u = ((a % gapX) + gapX) % gapX, v = ((Math.floor(wy) % gapY) + gapY) % gapY;
  const c = u < w && v < h ? map[rows[h - 1 - v][u]] : undefined;
  return c ?? (typeof base === 'number' ? base : base(x, y, z, wx, wy, wz));
};
/** Vertical gradient through a ramp between two local heights, with pixel dither. */
export const grad = (r: Ramp, y0: number, y1: number, lo = 0, hi = 0.99): Paint => (_x, y, _z, wx, wy) =>
  pick(r, lo + (hi - lo) * Math.max(0, Math.min(1, (y - y0) / (y1 - y0))) + (((Math.floor(wx) + Math.floor(wy)) & 1) - 0.5) * 0.1);
