/**
 * The mountain: one heightfield that the snow shader, the physics and the forest all share.
 *
 * `s` is metres down the hill (world z = -s) and `x` is metres across it. The fine map holds the
 * 256 m wide strip you can reach at 1 m per texel. A coarse map carries the same function out to
 * the surrounding ridges. The sun's compass direction never changes, only its height, so each
 * texel also stores how high the sun must be to clear the ridges (and the trees) in front of it.
 * That gives long, soft shadows at any distance for the price of one texture read.
 */

export const FINISH = 2420;
export const FINE = { w: 256, n: 2816, x0: -128, s0: -200, d: 1 };
export const COARSE = { w: 256, n: 576, x0: -1024, s0: -1000, d: 8 };
/** Compass direction towards the sun as (x, s), unit length. It sits off the rider's left shoulder. */
export const SUN_X = -0.94;
export const SUN_S = Math.sqrt(1 - SUN_X * SUN_X);

// ---------- maths ----------
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const PERM = new Float32Array(65536);
{
  const r = rng(977);
  for (let i = 0; i < PERM.length; i++) PERM[i] = r() * 2 - 1;
}
/** Smooth value noise in -1..1. */
export function noise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  let u = x - xi;
  let v = y - yi;
  u = u * u * u * (u * (u * 6 - 15) + 10);
  v = v * v * v * (v * (v * 6 - 15) + 10);
  const a = (yi & 255) << 8;
  const b = ((yi + 1) & 255) << 8;
  const x0 = xi & 255;
  const x1 = (xi + 1) & 255;
  const p = PERM[a | x0];
  const q = PERM[b | x0];
  return p + (PERM[a | x1] - p) * u + (q + (PERM[b | x1] - q) * u - (p + (PERM[a | x1] - p) * u)) * v;
}
const fbm = (x: number, y: number) => noise(x, y) * 0.6 + noise(x * 2.07 + 31, y * 2.07 - 17) * 0.28 + noise(x * 4.3 - 9, y * 4.3 + 5) * 0.12;

// ---------- the line down ----------
/** Where one landscape gives way to the next. */
export const CANYON: [number, number] = [150, 560];
export const FOREST = 1380;
export const biome = (s: number) => {
  const ice = smooth(70, 190, s) * (1 - smooth(540, 680, s));
  const forest = smooth(FOREST - 260, FOREST + 120, s);
  return { ice, forest, bowl: Math.max(0, 1 - ice - forest) };
};

const GRADE: [number, number][] = [
  [-1000, 0.3], [-60, 0.22], [0, 0.1], [22, 0.16], [48, 0.36], [150, 0.3], [260, 0.24], [380, 0.3], [560, 0.27],
  [660, 0.36], [760, 0.3], [880, 0.37], [1000, 0.27], [1130, 0.36], [1260, 0.28], [1400, 0.33], [1540, 0.27],
  [1680, 0.34], [1800, 0.27], [1930, 0.32], [2060, 0.3], [2200, 0.29], [2330, 0.2], [2420, 0.08], [2500, 0.05], [4000, 0.06],
];
const baseTable = new Float32Array(4640);
{
  let k = 0;
  let h = 0;
  for (let i = 0; i < baseTable.length; i++) {
    const s = i - 1000;
    while (k < GRADE.length - 2 && s > GRADE[k + 1][0]) k++;
    baseTable[i] = h;
    h -= lerp(GRADE[k][1], GRADE[k + 1][1], smooth(GRADE[k][0], GRADE[k + 1][0], s));
  }
}
const base = (s: number) => {
  const i = clamp(s + 1000, 0, baseTable.length - 2);
  const j = i | 0;
  return lerp(baseTable[j], baseTable[j + 1], i - j);
};
/** Middle of the ridable line. */
export const centre = (s: number) => {
  const ramp = smooth(20, 260, s) * (1 - 0.6 * smooth(FINISH - 200, FINISH, s));
  return ramp * (25 * Math.sin(s / 168) + 11 * Math.sin(s / 77 + 1.3));
};
export const centreSlope = (s: number) => (centre(s + 2) - centre(s - 2)) / 4;
/** Half-width of the ridable line. */
export const halfWidth = (s: number) => {
  const b = biome(s);
  return b.ice * 9.5 + b.bowl * 25 + b.forest * (17 + 4 * Math.sin(s / 90));
};

/** Wind-built kickers. The snow ramps up over `len`, then falls away. */
export interface Lip { s: number; x: number; len: number; h: number; w: number }
export const LIPS: Lip[] = (
  [
    [330, 0, 12, 1.5, 4.5], [730, -4, 15, 2.0, 7], [905, 5, 14, 1.8, 7], [1090, -2, 19, 2.8, 8], [1300, 3, 15, 1.9, 7],
    [1545, -3, 14, 1.8, 6], [1745, 4, 15, 2.0, 6], [1985, 0, 20, 3.1, 7], [2170, -4, 14, 1.7, 6],
  ] as const
).map(([s, o, len, h, w]) => ({ s, x: centre(s) + o, len, h, w }));

/** The glacier face stands this far beyond the ridable line, and this tall. */
export const ICE_GAP = 4.2;
export const iceTop = (s: number) => 21 + 5 * noise(s / 41, 77) + 2.5 * noise(s / 13, 12);

const crest = (s: number) => lerp(6.2, 4.2, smooth(1500, 2150, s)) * (0.35 + 1.05 * smooth(-0.15, 0.4, noise(s / 38, 17.3))) * (1 - smooth(FINISH - 120, FINISH - 30, s));

/** Height of the untouched snow at any point. */
export function shape(x: number, s: number): number {
  const c = centre(s);
  const dx = x - c;
  const ad = Math.abs(dx);
  const b = biome(s);
  const w = halfWidth(s);
  const u = ad / w;
  const d = Math.max(0, ad - w);
  let h = base(s);
  // A shallow trough in the middle that climbs to soft banks.
  h += (0.55 * b.ice + 1.5 * b.bowl + 0.8 * b.forest) * Math.min(u * u, 1 + (u - 1) * 0.5);
  h += b.forest * smooth(0, 13, d) * (3.4 + 1.8 * noise(s / 47, dx > 0 ? 3.5 : 9.5));
  h += b.bowl * (smooth(0, 60, d) * 9 + d * 0.09);
  // A wandering ridge on the sun side lays broad shapes of shade across the run.
  if (dx < 0) h += b.forest * smooth(5, 27, d) * crest(s);
  // One tall glacier face on the sun side, low broken mounds on the other, so light rakes in.
  if (b.ice > 0) {
    if (dx < 0) h += b.ice * (smooth(0, 6, d) * 2.0 + smooth(ICE_GAP - 1, ICE_GAP + 3.5, d) * iceTop(s) * 0.92);
    else h += b.ice * (smooth(0, 11, d) * (1.8 + 1.5 * noise(s / 17, 41)) + smooth(6, 34, d) * (5 + 5 * noise(s / 38, x / 40)));
  }
  // Rolling ground, wind lips and drifts. Quiet where you ride, bold on the flanks.
  const off = smooth(0.55, 1.5, u);
  const quiet = 0.28 + 0.72 * off;
  h += fbm(x / 58, s / 74) * (4.2 * b.bowl + 3.4 * b.forest + 1.2 * b.ice) * quiet;
  const wx = x + noise(x / 31 + 7, s / 31) * 9;
  const ridge = 1 - Math.abs(noise(wx / 27 + s / 95, s / 61 - x / 120));
  h += ridge * ridge * ridge * (1.55 * b.bowl + 1.0 * b.forest + 0.4 * b.ice) * (0.35 + 0.65 * off);
  h += noise(x / 9.5, s / 12) * (0.14 + 0.62 * off * (b.forest + 0.4 * b.bowl));
  h += noise(x / 4.1 + 50, s / 4.6) * 0.17 * off;
  // Rollers to pump through.
  h += (1 - off) * b.bowl * 0.55 * Math.sin(s / 6.1) * smooth(0.1, 0.5, noise(s / 90, 71));
  // Valley sides and the ridges behind them.
  const side = Math.max(0, ad - 46);
  h += smooth(0, 420, side) * 95 + side * 0.07;
  const far = smooth(120, 620, ad);
  if (far > 0) {
    const r = 1 - Math.abs(fbm(x / 330 + 3, s / 360));
    h += far * (r * r * 190 - 60) + far * fbm(x / 90, s / 90) * 16;
  }
  for (const l of LIPS) {
    const t = (s - (l.s - l.len)) / l.len;
    if (t <= 0 || t > 1.12) continue;
    const across = 1 - smooth(l.w * 0.6, l.w * 1.35, Math.abs(x - l.x));
    if (across > 0) h += across * l.h * (t <= 1 ? t * t * (1.5 - 0.5 * t) : Math.max(0, 1 - (t - 1) / 0.12));
  }
  return h;
}

export interface Tree { x: number; s: number; y: number; h: number; r: number; kind: number; turn: number }
export interface Rock { x: number; s: number; y: number; r: number; turn: number }

export interface Mountain {
  height: Float32Array;
  light: Float32Array;
  coarse: Float32Array;
  coarseLight: Float32Array;
  trees: Tree[];
  rocks: Rock[];
  /** Indices into `trees` for each 16 m band of s, starting at COARSE.s0. */
  bands: number[][];
}
export const BAND = 16;
export const bandOf = (s: number) => Math.max(0, Math.floor((s - COARSE.s0) / BAND));

let H: Float32Array;

/** Ground height, matching the bicubic surface the GPU draws. */
export function ground(x: number, s: number): number {
  const fx = clamp(x - FINE.x0, 1, FINE.w - 3);
  const fs = clamp(s - FINE.s0, 1, FINE.n - 3);
  const i = fx | 0;
  const j = fs | 0;
  const u = fx - i;
  const v = fs - j;
  const row = (o: number) => {
    const k = o * FINE.w + i;
    return cubic(H[k - 1], H[k], H[k + 1], H[k + 2], u);
  };
  return cubic(row(j - 1), row(j), row(j + 1), row(j + 2), v);
}
const cubic = (a: number, b: number, c: number, d: number, t: number) =>
  b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));

const bilinear = (m: Float32Array, g: typeof FINE, x: number, s: number) => {
  const fx = clamp((x - g.x0) / g.d, 0, g.w - 1.001);
  const fs = clamp((s - g.s0) / g.d, 0, g.n - 1.001);
  const i = fx | 0;
  const j = fs | 0;
  const u = fx - i;
  const v = fs - j;
  const k = j * g.w + i;
  return (m[k] * (1 - u) + m[k + 1] * u) * (1 - v) + (m[k + g.w] * (1 - u) + m[k + g.w + 1] * u) * v;
};

/** Normals (x, s slopes) plus the tangent of the sun height needed to clear terrain and trees. */
function lightMap(m: Float32Array, g: typeof FINE, canopy: Float32Array | null, wide: Float32Array | null): Float32Array {
  const out = new Float32Array(g.w * g.n * 4);
  const steps: number[] = [];
  for (let t = g.d * 1.5; t < (wide ? 190 : 900); t *= 1.17) steps.push(t);
  const xMin = g.x0 + 1;
  const xMax = g.x0 + (g.w - 2) * g.d;
  for (let j = 0; j < g.n; j++) {
    const j0 = Math.max(0, j - 1);
    const j1 = Math.min(g.n - 1, j + 1);
    const s = g.s0 + j * g.d;
    for (let i = 0; i < g.w; i++) {
      const i0 = Math.max(0, i - 1);
      const i1 = Math.min(g.w - 1, i + 1);
      const k = j * g.w + i;
      const h = m[k];
      const x = g.x0 + i * g.d;
      let tan = -1;
      let tree = -1;
      for (const t of steps) {
        const px = x + SUN_X * t;
        const ps = s + SUN_S * t;
        const inside = px > xMin && px < xMax;
        const y = inside || !wide ? bilinear(m, g, px, ps) : bilinear(wide, COARSE, px, ps);
        const a = (y - h) / t;
        if (a > tan) tan = a;
        if (canopy && inside && ps < g.s0 + g.n - 2) {
          const c = canopy[((ps - g.s0 + 0.5) | 0) * g.w + ((px - g.x0 + 0.5) | 0)];
          if (c > 0) tree = Math.max(tree, (y + c - h) / t);
        }
      }
      out[k * 4] = -(m[j * g.w + i1] - m[j * g.w + i0]) / ((i1 - i0) * g.d);
      out[k * 4 + 1] = -(m[j1 * g.w + i] - m[j0 * g.w + i]) / ((j1 - j0) * g.d);
      out[k * 4 + 2] = tan;
      out[k * 4 + 3] = Math.max(tan, tree);
    }
  }
  return out;
}

const pause = () => new Promise<void>((r) => setTimeout(r));

/** Build everything, yielding between stages so the page stays responsive. */
export async function buildMountain(signal: AbortSignal, onProgress: (p: number) => void): Promise<Mountain | null> {
  const fill = async (g: typeof FINE, from: number, to: number) => {
    const m = new Float32Array(g.w * g.n);
    for (let j = 0; j < g.n; j++) {
      for (let i = 0; i < g.w; i++) m[j * g.w + i] = shape(g.x0 + i * g.d, g.s0 + j * g.d);
      if (j % 128 === 127) {
        onProgress(lerp(from, to, j / g.n));
        await pause();
        if (signal.aborted) return null;
      }
    }
    return m;
  };
  const height = await fill(FINE, 0, 0.55);
  if (!height) return null;
  const coarse = await fill(COARSE, 0.55, 0.7);
  if (!coarse) return null;
  H = height;
  const { trees, bands } = plant(coarse);
  const rocks = scatterRocks();
  const canopy = new Float32Array(FINE.w * FINE.n);
  for (const t of trees) {
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const i = Math.round(t.x - FINE.x0 + a);
        const j = Math.round(t.s - FINE.s0 + b);
        if (i < 0 || j < 0 || i >= FINE.w || j >= FINE.n) continue;
        const k = j * FINE.w + i;
        canopy[k] = Math.max(canopy[k], t.h * (a || b ? 0.45 : 0.88));
      }
  }
  onProgress(0.75);
  await pause();
  const light = lightMap(height, FINE, canopy, coarse);
  onProgress(0.95);
  await pause();
  if (signal.aborted) return null;
  const coarseLight = lightMap(coarse, COARSE, null, null);
  onProgress(1);
  return { height, light, coarse, coarseLight, trees, rocks, bands };
}

function plant(coarse: Float32Array) {
  const r = rng(20261);
  const trees: Tree[] = [];
  const cells = new Map<number, Tree[]>();
  const key = (x: number, s: number) => Math.floor((s + 2000) / 4) * 4096 + Math.floor((x + 2000) / 4);
  const free = (x: number, s: number, gap: number) => {
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        for (const t of cells.get(key(x + a * 4, s + b * 4)) ?? []) if (Math.hypot(t.x - x, t.s - s) < gap) return false;
    return true;
  };
  const onLanding = (x: number, s: number) => LIPS.some((l) => s > l.s - 45 && s < l.s + 62 && Math.abs(x - l.x) < 11);
  const add = (x: number, s: number, h: number, kind: number) => {
    const y = Math.abs(x) < 122 && s > FINE.s0 + 2 && s < FINE.s0 + FINE.n - 4 ? ground(x, s) : bilinear(coarse, COARSE, x, s);
    const t = { x, s, y: y - 0.25, h, r: 0.28 + h * 0.017, kind, turn: r() * Math.PI * 2 };
    trees.push(t);
    const k = key(x, s);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k)!.push(t);
  };
  for (let s = -420; s < 3000; s += 1) {
    const b = biome(s);
    const c = centre(s);
    const w = halfWidth(s);
    // Clumps and glades: noise decides where the forest is thick.
    for (let n = 0; n < 3; n++) {
      const side = r() < 0.5 ? -1 : 1;
      const d = 1.5 + r() ** 1.55 * 120;
      const x = c + side * (w + d);
      const thick = smooth(-0.02, 0.34, noise(x / 24, s / 30) + 0.35 * noise(x / 9, s / 9));
      const p = b.forest * (0.015 + 0.9 * thick) + b.bowl * 0.16 * thick * smooth(12, 50, d) + (s < 60 ? 0.05 : 0);
      if (r() > p) continue;
      const h = (6 + 11 * r() ** 0.8) * (0.72 + 0.4 * thick) * (d < 7 ? 0.85 : 1);
      if (free(x, s, 1.5 + h * 0.055)) add(x, s, h, (r() * 4) | 0);
    }
    // Lone trees standing in the line, never on a landing.
    if (b.forest > 0.6 && s < FINISH - 90 && r() < 0.026) {
      const x = c + (r() * 2 - 1) * w * 0.85;
      if (Math.abs(x - c) > 4.5 && !onLanding(x, s) && free(x, s, 6)) add(x, s, 8 + r() * 7, (r() * 4) | 0);
    }
    // The far slopes.
    for (let n = 0; n < 4; n++) {
      const x = (r() * 2 - 1) * 640;
      if (Math.abs(x - c) < w + 100) continue;
      if (r() < 0.95 * smooth(0.12, 0.36, noise(x / 60, s / 70))) add(x, s, 9 + r() * 9, (r() * 4) | 0);
    }
  }
  const bands: number[][] = [];
  trees.forEach((t, i) => (bands[bandOf(t.s)] ??= []).push(i));
  for (let i = 0; i < bands.length; i++) bands[i] ??= [];
  return { trees, bands };
}

function scatterRocks(): Rock[] {
  const r = rng(515);
  const out: Rock[] = [];
  for (let s = 600; s < FINISH - 60; s += 9) {
    if (r() > 0.36) continue;
    const c = centre(s);
    const w = halfWidth(s);
    const edge = r() < 0.72;
    const x = edge ? c + (r() < 0.5 ? -1 : 1) * (w * 0.9 + r() * 16) : c + (r() * 2 - 1) * w * 0.8;
    if (!edge && LIPS.some((l) => s > l.s - 40 && s < l.s + 62)) continue;
    const size = edge ? 0.7 + r() * 1.7 : 0.5 + r() * 0.7;
    out.push({ x, s, y: ground(x, s) - size * 0.32, r: size, turn: r() * 6.28 });
  }
  return out;
}
