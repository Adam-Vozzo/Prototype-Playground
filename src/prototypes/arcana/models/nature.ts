/**
 * NATURE: skies, land and everything that grows, for all 78 worlds.
 *
 * Every builder takes (k, name, options) and adds one or more parts to the Kit under `name`.
 * Shared options: `at rot scale parent group ink shadow pop` (as in kit.ts), `seed` for another
 * individual of the same kind, `res` voxels per unit. Sizes are in scene units before `scale`.
 */
import { defineScene, wave, type Kit, type NodeOpts, type Rig } from '../engine/kit';
import { fbm, hash, mix, noise } from '../engine/color';
import { curve, poly, type Clay, type P2, type V3 } from '../engine/clay';

export interface Base extends Pick<NodeOpts, 'at' | 'rot' | 'scale' | 'parent' | 'group' | 'ink' | 'shade' | 'shadow' | 'pop'> {
  seed?: number;
  res?: number;
}
/** Small seeded generator: rnd() 0…1, rnd(a, b) a…b. */
const rng = (seed: number) => {
  let s = (Math.floor(seed * 7919) ^ 0x9e3779b9) >>> 0;
  return (a = 0, b = 1): number => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return a + (b - a) * (((t ^ (t >>> 14)) >>> 0) / 4294967296);
  };
};
const node = (o: Base): NodeOpts => ({ at: o.at, rot: o.rot, scale: o.scale, parent: o.parent, group: o.group, shadow: o.shadow, pop: o.pop, ...(o.ink === undefined ? {} : { ink: o.ink }), ...(o.shade === undefined ? {} : { shade: o.shade }) });
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Colour between stops, in a few steps so faces still merge. */
const steps = (c: readonly number[], t: number, n = 10): number => { const u = (Math.round(clamp(t) * n) / n) * (c.length - 1), i = Math.min(c.length - 2, Math.floor(u)); return c.length < 2 ? c[0] : mix(c[i], c[i + 1], u - i); };

// ================================================================= clouds
export interface CloudOpts extends Base {
  kind?: 'cumulus' | 'streak' | 'bank' | 'scroll' | 'wisp' | 'torn';
  /** wisp: how many bars it is drawn from. */
  bars?: number;
  w?: number; h?: number; d?: number;
  /** Mirror left–right. */
  flip?: boolean;
  /** Belly → crown. */
  colors?: readonly number[];
}
interface Lobe { x: number; y: number; z: number; r: number }
/** Belly → crown. Fair-weather cloud, and the slate-bellied one of the storm cards. */
export const CLOUD = [0x8d88b0, 0xb0a8c4, 0xd3c8d0, 0xe9ded4, 0xf3e9da];
export const STORM_CLOUD = [0x5a617e, 0x858aa4, 0xb4b3c2, 0xdcd4d0, 0xf0e6d6];

/**
 * A heap of billows: a big smooth dome with a wreath of smaller ones strung along its rim, each with its own
 * smaller wreath. Every dome's face stays calm; detail gathers along the outlines, as on carved clouds.
 * `turn` = which way it grows, degrees from +x; `arc` = how far round the wreath goes.
 */
function heap(out: Lobe[], rnd: ReturnType<typeof rng>, p: Lobe, turn: number, arc: number, level: number, min: number): void {
  out.push(p);
  if (!level) return;
  let a = turn - arc / 2 + rnd(0, 12), last = 0, big = rnd() < 0.5;
  for (let i = 0; i < 12; i++) {
    const r = Math.max(min, p.r * (big ? rnd(0.46, 0.64) : rnd(0.24, 0.36)));
    if (i) a += (((last + r) * rnd(0.62, 0.78)) / p.r) * 57.3;
    if (a > turn + arc / 2) break;
    last = r; big = big ? rnd() < 0.35 : rnd() < 0.75;
    const e = p.r - r * rnd(0.2, 0.4), t = a / 57.3, z = rnd(-0.45, 0.25) * p.r, f = Math.sqrt(1 - Math.min(0.5, (z / p.r) ** 2));
    const c = { x: p.x + Math.cos(t) * e * f, y: p.y + Math.sin(t) * e * f, z: p.z + z, r };
    if (r > min * 1.7) heap(out, rnd, c, a * 0.75 + 90 * 0.25, 190, level - 1, min); else out.push(c);
  }
}
/** Adds lobes to the clay. Each is lightest on its crown and deepens where another billow stands in front of it. */
function lobesToClay(c: Clay, lobes: Lobe[], colors: readonly number[], h: number, sz: number): void {
  for (const l of lobes) {
    const front = lobes.filter((o) => o !== l && o.z + o.r * 0.6 > l.z + l.r * 0.6 && Math.hypot(o.x - l.x, o.y - l.y, o.z - l.z) < o.r + l.r * 1.7);
    c.ball(l.x, l.y, l.z * sz, [l.r * 1.06, l.r, l.r * sz], (x, y, z) => {
      if (Math.hypot(x - l.x, y - l.y, z / sz - l.z) < l.r * 0.8 - 1) return colors[1]; // never seen
      let occ = 0;
      for (const o of front) occ = Math.max(occ, 1 - (Math.hypot((x - o.x) / 1.06, y - o.y, z / sz - o.z) - o.r) / (l.r * 0.75));
      return steps(colors, 0.36 + 0.3 * clamp(y / h) + (0.36 * (y - l.y) - 0.14 * (x - l.x)) / l.r - 0.42 * clamp(occ) ** 1.6, 14);
    });
  }
}

/**
 * Inflates a flat outline into a plump carved relief: every limb of it gets a round cross-section as deep as
 * it is wide, so thin tips stay thin and broad parts swell. `deep` = depth ÷ width, `bow` bends it in z.
 * paint(x, y, z, edge) gets edge = 0 on the outline … 1 on the spine.
 */
function inflate(c: Clay, line: readonly P2[], o: { step: number; max: number; deep?: number; bow?: (x: number, y: number) => number; paint: (x: number, y: number, z: number, edge: number) => number }): void {
  const { step, max, deep = 0.8, bow = () => 0, paint } = o, xs = line.map((p) => p[0]), ys = line.map((p) => p[1]);
  const x0 = Math.min(...xs) - step * 2, y0 = Math.min(...ys) - step * 2, nx = Math.ceil((Math.max(...xs) - x0) / step) + 3, ny = Math.ceil((Math.max(...ys) - y0) / step) + 3, D = new Float32Array(nx * ny), W = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * step, y = y0 + j * step;
    let d = 1e18, s = 1;
    for (let q = 0, e = line.length - 1; q < line.length; e = q++) {
      const [ax, ay] = line[q], [bx, by] = line[e], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay, t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey || 1e-9)));
      d = Math.min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
      if (ay > y !== by > y && x < (ex * wy) / ey + ax) s = -s;
    }
    D[j * nx + i] = -s * Math.sqrt(d); // + inside
  }
  // Half-width of the limb each point belongs to: the biggest disc inside the outline that covers it.
  for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const m = j * nx + i, r = D[m];
    if (r <= 0 || r < Math.max(D[m - 1], D[m + 1], D[m - nx], D[m + nx]) - step * 0.35) continue;
    const e = Math.ceil(r / step) + 1;
    for (let b = Math.max(0, j - e); b <= Math.min(ny - 1, j + e); b++) for (let a = Math.max(0, i - e); a <= Math.min(nx - 1, i + e); a++) if (W[b * nx + a] < r && Math.hypot(a - i, b - j) * step <= r + step * 1.5) W[b * nx + a] = r;
  }
  for (let p = 0; p < 3; p++) { const S = W.slice(); for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const m = j * nx + i; W[m] = (S[m] * 2 + S[m - 1] + S[m + 1] + S[m - nx] + S[m + nx]) / 6; } }
  const at = (A: Float32Array, x: number, y: number) => {
    const u = clamp((x - x0) / step, 0, nx - 1.01), v = clamp((y - y0) / step, 0, ny - 1.01), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, m = j * nx + i;
    return (A[m] * (1 - f) + A[m + 1] * f) * (1 - g) + (A[m + nx] * (1 - f) + A[m + nx + 1] * f) * g;
  };
  const swell = (x: number, y: number) => { const w = at(W, x, y) + step * 0.3; return Math.min(w, max * (1 - Math.exp(-w / max)) * 1.3); }, B = max * deep;
  c.shape([x0, y0, -B * 2, x0 + nx * step, y0 + ny * step, B * 2], (x, y, z) => {
    const d = at(D, x, y), q = Math.abs(z - bow(x, y));
    if (d <= 0) return Math.hypot(d, Math.max(0, q - B)) + 0.01;
    const w = swell(x, y);
    return (Math.hypot(Math.max(0, 1 - d / w), q / (w * deep)) - 1) * w * deep * 0.6;
  }, (x, y, z) => { const w = swell(x, y); return paint(x, y, z, clamp(at(D, x, y) / w)); });
}
/** Smooth closed line through points. */
const loopLine = (p: readonly P2[], n = 5): P2[] => {
  const out: P2[] = [], N = p.length, q = (i: number) => p[(i + N) % N];
  for (let i = 0; i < N; i++) for (let j = 0; j < n; j++) {
    const f = j / n, g = (a: 0 | 1) => { const [A, B, C, D] = [q(i - 1)[a], q(i)[a], q(i + 1)[a], q(i + 2)[a]]; return 0.5 * (2 * B + (C - A) * f + (2 * A - 5 * B + 4 * C - D) * f * f + (3 * B - A - 3 * C + D) * f * f * f); };
    out.push([g(0), g(1)]);
  }
  return out;
};
/**
 * Outline of one comb of storm cloud, wind toward −x: a long ribbon whose upper edge is a row of breaking
 * crests, each swelling up and curling over its own hollow. `under` = how torn the lower edge is.
 */
function combOutline(w: number, h: number, rnd: ReturnType<typeof rng>, under: number): P2[] {
  const ph = rnd(0, 6), sway = (u: number) => h * 0.16 * Math.sin(u * 5 + ph), half = (u: number) => h * 0.5 * Math.min(1, (u + 0.05) / 0.26) ** 0.7 * Math.min(1, (1.04 - u) / 0.42) ** 0.75;
  const edge = (up: number, k: number, a: number, b: number) => {
    const p: P2[] = [];
    let u = 0.03, big = rnd() < 0.5;
    while (u < 0.9) {
      const s = Math.max(0.075, (big ? rnd(b * 0.75, b) : rnd(a, a * 1.7)) * (0.35 + 0.65 * (half(u) / (h * 0.5)))), v = Math.min(0.97, u + s), S = (v - u) * w, f = k * rnd(0.8, 1.2);
      big = big ? rnd() < 0.25 : rnd() < 0.6;
      const P = (q: number, n: number) => { const t = u + (v - u) * Math.min(q, 1); p.push([w * (0.5 - u) - S * q, up * (half(t) * 0.8 + n * S * f) + sway(t)]); };
      if (rnd() < 0.55) { P(0.14, -0.02); P(0.22, 0.17); P(0.36, 0.3); P(0.44, 0.29); P(0.54, 0.47); P(0.76, 0.62); } // a rounded back with a second billow on it
      else { P(0.1, -0.02); P(0.26, 0.08); P(0.42, 0.32); P(0.64, 0.56); } // a hollow back, like a breaking wave
      P(0.97, 0.63); P(1.15, 0.5); P(1.2, 0.3); P(1.09, 0.4); P(0.95, 0.36); P(0.88, 0.2); P(0.93, 0.03);
      u = v;
    }
    return p;
  };
  const top = edge(1, 0.6, 0.09, 0.3), low = edge(-1, 0.26 * under, 0.13, 0.24).reverse(), y = sway(1), y0 = sway(0);
  return loopLine([...top, [-w * 0.5, half(0.97) * 0.9 + y], [-w * 0.57, half(0.9) * 0.7 + y], [-w * 0.53, y - half(0.97) * 0.2], [-w * 0.6, y - half(0.9) * 0.2], [-w * 0.52, y - half(0.95)], ...low, [w * 0.46, y0 - h * 0.2], [w * 0.5, y0 - h * 0.12], [w * 0.55, y0 - h * 0.15], [w * 0.53, y0 - h * 0.02], [w * 0.5, y0 + h * 0.03], [w * 0.53, y0 + h * 0.1]], 3);
}
/** Storm bank torn by the wind: combs of breaking crests lying over each other, engraved along the wind. */
function streak(c: Clay, w: number, h: number, colors: readonly number[], rnd: ReturnType<typeof rng>, f = 1): void {
  const comb = (x: number, y: number, z: number, W: number, H: number, tone: number, under: number, r: number) => {
    const s = rnd(0, 99);
    c.at([x * f, y, z], r * f, () => inflate(c, combOutline(W, H, rnd, under).map(([a, b]) => [a * f, b] as P2), {
      step: w / 150, max: H * 0.36, deep: 0.7, bow: (a, b) => (noise(a / (W * 0.2) + s, b / H) - 0.5) * H * 0.3,
      paint: (a, b, _z, e) => steps(colors, 0.4 + tone + 1.05 * (b / H) - 0.06 * e + 0.3 * (noise(a / (W * 0.14) + s, b / (H * 0.07) + Math.sin(a / (W * 0.11) + s) * 1.3) - 0.5), 14),
    }));
  };
  comb(w * 0.1, h * 0.72, -h * 0.3, w * 0.62, h * 0.4, 0.05, 0.4, -2);
  comb(-w * 0.1, h * 0.56, -h * 0.12, w * 0.74, h * 0.42, 0.05, 0.4, 1);
  comb(w * 0.12, h * 0.4, h * 0.06, w * 0.7, h * 0.42, 0.08, 0.6, 2);
  comb(-w * 0.06, h * 0.22, h * 0.24, w * 0.76, h * 0.38, 0.1, 1, -1);
}

/**
 * A billow that rolls up like a nautilus shell. (x, y, z) = its eye, r = overall radius, `from` = the angle
 * (degrees) where the roll leaves the cloud, dir +1 winds counter-clockwise.
 */
function curl(c: Clay, x: number, y: number, z: number, r: number, from: number, dir: number, colors: readonly number[], turns = 1.3, tone = 0): void {
  const q = 0.28, K = 0.62, R0 = r / (1 + K), n = Math.round(turns * 14), P: V3[] = [], Rr: number[] = [];
  for (let i = -3; i <= n; i++) { const t = i / 14, a = from / 57.3 + dir * t * 6.2832, p = R0 * q ** t; P.push([x + Math.cos(a) * p, y + Math.sin(a) * p, z + (1 - Math.min(1, p / R0)) * R0 * 0.55 - (i < 0 ? -i * R0 * 0.12 : 0)]); Rr.push(p * K); }
  for (let i = 0; i < P.length - 1; i++) {
    const m = P[i], R = Rr[i];
    c.limb(m, P[i + 1], R, Rr[i + 1], (X, Y) => { const ax = m[0] - x, ay = m[1] - y, A = Math.hypot(ax, ay) || 1, out = ((X - m[0]) * ax + (Y - m[1]) * ay) / (A * R); return steps(colors, 0.5 + tone + 0.22 * out + (0.26 * (Y - m[1]) - 0.1 * (X - m[0])) / R, 14); });
  }
  const e = P[P.length - 1]; c.ball(x, y, e[2], Rr[Rr.length - 1] * 1.5, steps(colors, 0.8 + tone));
}

function torn(k: Kit, name: string, o: CloudOpts): string {
  const { seed = 1, w = 260, colors = [0xf1efee, 0xc3bccb] } = o, h = o.h ?? w * 0.34, rnd = rng(seed), f = o.flip ? -1 : 1, P: P2[] = [];
  // Over the top from the trailing end: a long quiet swell.
  const top = (u: number) => h * (0.62 + 0.3 * Math.sin(u * 2.6 + 0.4) + 0.05 * Math.sin(u * 9 + seed));
  for (let i = 0; i <= 5; i++) { const u = i / 5.6; P.push([w * (0.5 - u), top(u)]); }
  /** One tongue from here: out to a sharp tip, and back in under it. */
  const tongue = (x: number, y: number, dx: number, dy: number, back: number) => { P.push([x + dx * 0.45, y + dy * 0.28 + h * 0.02], [x + dx, y + dy], [x + dx, y + dy], [x + dx * 0.42 + back * 0.3, y + dy * 0.95 - h * 0.03]); };
  for (let i = 0, y = h * 0.66; i < 3; i++) { const L = w * rnd(0.09, 0.17) * (i === 1 ? 1.25 : 0.9); tongue(-w * 0.4 + i * w * 0.035, y, -L, -h * 0.05, 0); y -= h * 0.17; }
  // Along the belly: ragged hooks, big and small, thinning toward the tail.
  for (let x = -w * 0.27, i = 0; x < w * 0.36; i++) { const L = w * (i % 2 ? rnd(0.07, 0.1) : rnd(0.13, 0.19)), y = h * (0.2 + 0.16 * (x / w + 0.3)); tongue(x, y, -L * 0.8, -h * (i % 2 ? 0.1 : 0.2), L); x += L; P.push([x, h * (0.24 + 0.18 * (x / w + 0.3))]); }
  P.push([w * 0.5, h * 0.42], [w * 0.62, h * 0.5]);
  const line = loopLine(P.map(([x, y]) => [x * f, y] as P2), 4), edge = poly(line);
  return k.clay(name, { shade: 0.5, ink: 'soft', ...node(o), res: o.res ?? clamp(130 / w, 0.28, 1.2), soft: 1, back: false }, (c) => c.prism(line, 'z', -w * 0.03, w * 0.03, (x, y) => (edge(x - h * 0.05 * f, y - h * 0.13) > 0 ? colors[1] : colors[0]), 2));
}
function wisp(k: Kit, name: string, o: CloudOpts): string {
  const { seed = 1, w = 200, colors = [0xffffff], bars = 5 } = o, h = o.h ?? w * 0.22, rnd = rng(seed), f = o.flip ? -1 : 1;
  return k.clay(name, { shade: 0.42, ink: 'soft', ...node(o), res: o.res ?? clamp(110 / w, 0.3, 1.2), soft: 1.5, back: false }, (c) => c.soft(h * 0.06, () => {
    for (let j = 0; j < bars; j++) {
      // The belly bars are longest; each starts blunt and is drawn out thin by the wind.
      const v = bars > 1 ? j / (bars - 1) : 0, L = w * (1 - 0.62 * v ** 1.3) * rnd(0.72, 1), x = w * (0.5 - v * rnd(0.05, 0.4)) - rnd(0, 0.12) * w, y = h * (v * 0.86 + 0.07) + rnd(-0.03, 0.03) * h, R = (h / bars) * rnd(0.62, 0.86) * (j ? 1 : 0.7);
      const P: V3[] = [[x * f, y, 0], [(x - L * 0.22) * f, y + rnd(0, 0.03) * h, 0], [(x - L * 0.6) * f, y + rnd(0, 0.08) * h, 0], [(x - L) * f, y + rnd(0.02, 0.14) * h, 0]];
      c.tube(P, [R * 0.7, R * 1.1, R * 0.62, 0.15], colors[j % colors.length], 0.9);
    }
  }));
}
/**
 * Clouds, sculpted like stucco or cut like a woodblock. Origin: middle of the base (`scroll`: where the wrist comes out).
 *  cumulus  one great dome off centre with smaller heaps falling away; flat base. w 120, h 0.52 w.
 *  streak   storm bank torn by wind blowing toward −x, edges curling over into hooks. w 180, h 0.32 w. Mirror with `flip`.
 *  wisp     flat drawn cloud: long rounded bars run together, torn into points downwind (−x). w 200, h 0.22 w.
 *  torn     storm bank drawn flat, its leading end and belly ripped into tongues that point into the wind (−x). w 260, h 0.34 w.
 *  bank     long low layer with an even top, to stand on or lay behind hills. w 300, h 0.16 w.
 *  scroll   upright curling cloud for a hand to come out of toward +x. h 110. `flip` for a hand toward −x.
 */
export function cloud(k: Kit, name: string, o: CloudOpts = {}): string {
  if (o.kind === 'wisp') return wisp(k, name, o);
  if (o.kind === 'torn') return torn(k, name, o);
  const { seed = 1, kind = 'cumulus', colors = kind === 'streak' ? STORM_CLOUD : CLOUD } = o, rnd = rng(seed), f = o.flip ? -1 : 1;
  const part = (res: number, soft: number, draw: (c: Clay) => void) => k.clay(name, { ...node(o), res: o.res ?? res, soft }, (c) => {
    draw(c);
  });
  if (kind === 'streak') { const w = o.w ?? 180; return part(clamp(150 / w, 0.35, 1.4), 2, (c) => streak(c, w, o.h ?? w * 0.32, colors, rnd, f)); }
  if (kind === 'scroll') {
    const h = o.h ?? 110;
    return part(clamp(110 / h, 0.6, 1.6), 2, (c) => {
      const lobes: Lobe[] = [], L = (x: number, y: number, z: number, r: number): Lobe => ({ x: x * h * f, y: y * h, z: z * h, r: r * h }), min = h * 0.04;
      for (const [x, y, z, r, turn, lv] of [[-0.2, 0.25, -0.05, 0.17, 80, 2], [-0.27, 0.0, -0.04, 0.17, 178, 2], [-0.2, -0.25, -0.03, 0.14, 235, 1], [-0.08, -0.41, 0.0, 0.06, 270, 1]]) heap(lobes, rnd, L(x, y, z, r), f > 0 ? turn : 180 - turn, 210, lv, min);
      lobesToClay(c, lobes, colors, h, 0.8);
      const roll = (x: number, y: number, z: number, r: number, from: number, dir: number, tone = 0) => curl(c, x * h * f, y * h, z * h, r * h, f > 0 ? from : 180 - from, dir * f, colors, 1.3, tone);
      roll(-0.085, 0.165, 0.07, 0.125, 215, -1, 0.06); // over the wrist
      roll(-0.1, -0.145, 0.08, 0.14, 150, 1); // under it
      roll(-0.19, 0.4, 0.0, 0.1, 250, -1, 0.1);
      roll(-0.34, 0.14, 0.03, 0.095, 330, 1, 0.04);
      roll(-0.27, -0.13, 0.1, 0.085, 60, 1, 0);
      roll(-0.16, -0.36, 0.05, 0.08, 120, 1, -0.05);
    });
  }
  const bank = kind === 'bank', w = o.w ?? (bank ? 300 : 120), h = o.h ?? w * (bank ? 0.16 : 0.52), d = o.d ?? w * (bank ? 0.16 : 0.4), res = clamp((bank ? 170 : 100) / w, 0.35, 1.4);
  return part(res, 3, (c) => {
    const lean = (rnd() < 0.5 ? -1 : 1) * f, px = lean * rnd(0.08, 0.2) * w, lobes: Lobe[] = [], min = Math.max(w * (bank ? 0.016 : 0.032), 3.6 / res);
    const put = (x: number, y: number, z: number, r: number, turn: number, arc: number, level: number) => heap(lobes, rnd, { x, y, z, r }, turn, arc, level, min);
    if (bank) {
      const roll = (u: number) => noise(u * 4.2 + seed * 13) * 1.3 - 0.15;
      for (let row = 0; row < 3; row++) for (let u = -0.5 + rnd(0, 0.04); u < 0.5;) {
        const e = Math.min(1, (0.5 - Math.abs(u)) / 0.2 + 0.08) ** 0.6, m = clamp(roll(u + row * 0.31)), r = h * (0.16 + 0.36 * m * rnd(0.8, 1.1)) * (0.5 + 0.5 * e) * [1, 0.9, 0.8][row];
        put(u * w, Math.max(0, h * (0.35 + 0.65 * m) * e * [1, 0.66, 0.34][row] - r * 1.25), [-0.15, 0.12, 0.4][row] * d, r, 90 - u * 50, 200, r > h * 0.3 ? 2 : r > h * 0.17 ? 1 : 0);
        u += (r * rnd(1.2, 1.75)) / w;
      }
    } else {
      // One great dome off centre; the short side falls steeply, the long side trails off in ever smaller heaps.
      const R0 = h * rnd(0.31, 0.36), long = w * 0.5 + Math.abs(px), short = w * 0.5 - Math.abs(px);
      put(px, h * 0.96 - R0 * 1.28, -d * 0.12, R0, 90 - lean * 12, 235, 2);
      put(px + lean * short * 0.62, h * rnd(0.2, 0.3), -d * 0.02, h * rnd(0.18, 0.23), 90 - lean * 35, 200, 2);
      put(px - lean * long * 0.36, h * rnd(0.34, 0.42), -d * rnd(0.05, 0.2), h * rnd(0.21, 0.27), 90 + lean * 28, 210, 2);
      put(px - lean * long * 0.63, h * rnd(0.16, 0.22), 0, h * rnd(0.15, 0.19), 90 + lean * 35, 200, 1);
      put(px - lean * long * 0.85, h * 0.05, 0, h * rnd(0.1, 0.13), 90 + lean * 40, 190, 1);
      // In front: one big, then smaller, unevenly spaced.
      const q = px + lean * rnd(-0.05, 0.08) * w;
      put(q - lean * w * 0.16, h * rnd(0.08, 0.16), d * 0.42, h * rnd(0.25, 0.3), 90 + lean * 10, 210, 2);
      put(q + lean * w * 0.12, h * rnd(0.02, 0.08), d * 0.34, h * rnd(0.15, 0.19), 90 - lean * 30, 200, 1);
      put(q - lean * w * 0.42, h * rnd(0.0, 0.05), d * 0.3, h * rnd(0.12, 0.17), 90 + lean * 30, 200, 1);
    }
    c.ball(0, h * 0.06, 0, [w * 0.4, h * 0.3, d * 0.26], colors[1]);
    lobesToClay(c, lobes, colors, h, 0.8);
    c.soft(h * 0.05, () => c.cut(() => c.box(0, -h, 0, w * 3, h * 2, w * 3, 0, 0)));
    c.cut(() => c.box(0, 0, -d * 0.3 - w, w * 3, h * 4, w * 2, 0, 0));
  });
}

// ================================================================= hills and mountains far away
export interface RidgeOpts {
  /** Middle of the foot of the range. */
  at?: V3;
  w?: number; h?: number; d?: number;
  seed?: number;
  kind?: 'mountains' | 'hills' | 'crags';
  /** Foot → crest. */
  colors?: readonly number[];
  /** 0–1: how far down the snow reaches. */
  snow?: number;
  snowColor?: number;
  /** Peaks across the width. */
  peaks?: number;
  /** Colour the foot dissolves into (usually the fog colour), as in a woodblock print. */
  haze?: number;
}
/**
 * A chiselled range: peaks cut in flat planes that meet in sharp crests, fluted down their flanks like carved
 * drapery. Returns [height, rib 0 on a crest … 1 in a gully] at (x, z), both 0 in the middle of the foot.
 */
function range(o: RidgeOpts): (x: number, z: number) => [number, number] {
  const { w = 700, h = 90, d = 120, seed = 1, kind = 'mountains' } = o, rnd = rng(seed), hills = kind === 'hills', n = o.peaks ?? (hills ? 7 : 8), pk: { x: number; z: number; h: number; r: number; f: number[][]; k: number; ph: number }[] = [];
  const add = (x: number, z: number, H: number, steep: number, faces: number) => {
    const f: number[][] = [], a0 = rnd(0, 6.28);
    for (let i = 0; i < faces; i++) { const a = a0 + (i + rnd(-0.32, 0.32)) * (6.2832 / faces), s = steep * rnd(0.62, 1.45); f.push([Math.cos(a) * s, Math.sin(a) * s]); }
    pk.push({ x, z, h: H, r: (H + 12) / (steep * 0.4), f, k: Math.round(rnd(3, 6)), ph: rnd(0, 6.28) });
  };
  // One summit, off centre; the others fall away from it unevenly, each with its own spurs.
  const top = rnd() < 0.5 ? rnd(0.2, 0.36) : rnd(0.64, 0.8), st = kind === 'crags' ? 1.9 : hills ? 0.36 : 0.95;
  for (let i = 0; i < n; i++) {
    const u = i ? (i - 0.5 + rnd(-0.45, 0.45)) / (n - 1) : top, H = i ? h * (0.22 + 0.5 * rnd() ** 1.6 + 0.2 * Math.exp(-(((u - top) / 0.2) ** 2))) : h, x = (u - 0.5) * w, z = -d * (i ? rnd(0.3, 0.7) : 0.55);
    add(x, z, H, st * rnd(0.8, 1.2), 5);
    for (let j = 0; j < (hills ? 1 : 4); j++) add(x + rnd(-1, 1) * (H / st) * 0.8, z + rnd(-0.05, 0.5) * d * 0.8, H * rnd(0.3, 0.75), st * rnd(0.9, 1.3), 4);
  }
  return (x, z) => {
    const q = hills ? 40 : 18, wx = x + (noise(x / q + seed, z / q) - 0.5) * q * 0.6, wz = z + (noise(x / q, z / q + 40) - 0.5) * q * 0.6;
    let m = 0, m2 = 0, rib = 0;
    for (const p of pk) {
      const dx = wx - p.x, dz = wz - p.z;
      if (Math.abs(dx) > p.r || Math.abs(dz) > p.r) continue;
      let t = 0;
      for (const f of p.f) t = Math.max(t, dx * f[0] + dz * f[1]);
      if (p.h - t < m2) continue;
      const g = hills ? 0 : Math.abs(Math.sin(Math.atan2(dz, dx) * p.k + p.ph + t * 0.02)), v = p.h - t * (1 + 0.2 * g);
      if (v > m) { m2 = m; m = v; rib = g; } else if (v > m2) m2 = v;
    }
    if (hills) { const g = h * 0.35, e = Math.max(g - (m - m2), 0) / g; rib = e; m = h * 0.95 * (1 - Math.exp(-(m + e * e * g * 0.25) / (h * 0.55))); }
    return [m, rib];
  };
}
/**
 * A distant range as its own strip of land: crisp crest, modelled planes, no faces from the budget. A flat apron
 * runs forward from its foot, so set `at` a little below your ground. Lay several behind each other with fog between.
 */
export function ridge(k: Kit, _name: string, o: RidgeOpts = {}): void {
  const { w = 700, h = 90, d = 120, at = [0, 0, -700], kind = 'mountains', snow = 0, snowColor = 0xf6f0e6, seed = 1, haze } = o, H = range(o);
  const col = o.colors ?? (kind === 'hills' ? [0x3f5a4c, 0x5d7a5a, 0x93a672] : [0x2f3f60, 0x4d6690, 0x86a0bc]);
  k.land({
    rect: [at[0] - w / 2, at[2] - d, at[0] + w / 2, at[2] + d * 0.8], cell: Math.max(2.5, w / 250), texel: Math.max(1, w / 640), height: (x, z) => at[1] + H(x - at[0], z - at[2])[0] * smooth(at[2] + d * 0.8, at[2] + d * 0.1, z),
    color: (X, Z, Y) => {
      const x = X - at[0], z = Z - at[2], v = (Y - at[1]) / h, rib = H(x, z)[1];
      let c = steps(col, 0.1 + 0.62 * v + 0.42 * (0.62 - rib) + (noise(x / 34 + seed, z / 34) - 0.5) * 0.3, kind === 'hills' ? 5 : 8);
      // Snow lies on the ribs' shoulders and runs down the gullies in tongues.
      if (snow > 0 && v > 1 - snow * (0.62 + 0.55 * noise(x / 60 + seed, z / 60)) + 0.2 * Math.abs(rib * 2 - 1)) c = mix(snowColor, col[col.length - 1], 0.35 * smooth(0.55, 1, rib));
      return haze === undefined ? c : mix(haze, c, 0.1 + 0.9 * smooth(0, 0.5, v));
    },
  });
}

// ================================================================= birds and butterflies
export interface BirdsOpts extends Base { n?: number; color?: number; tips?: number; /** Width and height of the flock. */ spread?: [number, number, number]; /** Wingspan. */ size?: number; /** Heading, degrees: 0 = +x, 90 = away. */ heading?: number }
const N_BIRDS = 7;
/** A loose flock. Animate with `flapBirds(r, name, t)` (pass the same `n`). */
export function birds(k: Kit, name: string, o: BirdsOpts = {}): string {
  const { n = N_BIRDS, color = 0x2b2a3a, tips = 0x14131c, spread = [110, 50, 60], size = 16, heading = 60, seed = 1 } = o, rnd = rng(seed), res = o.res ?? 1.5;
  k.pivot(name, node(o));
  const S = size / 16, wing = (s: 1 | -1) => (c: Clay) => c.sheet((u, v) => {
    const q = Math.sin(u * 2.5), chord = (3.1 - 2.4 * u * u) * S;
    return [(0.9 + 1.3 * q - 3.4 * u * u) * S - v * chord, (1.9 * Math.sin(u * 3.0) - 0.8 * u) * S - v * v * 0.35 * S, s * u * 8 * S];
  }, (u) => (0.9 - 0.45 * u) * S, (u, v) => (u > 0.72 || v > 0.86 ? tips : color));
  for (let i = 0; i < n; i++) {
    // An open, uneven chevron: a leader and stragglers behind it.
    const side = i % 2 ? 1 : -1, row = Math.ceil(i / 2) / Math.max(1, Math.ceil((n - 1) / 2)), b = `${name}.${i}`;
    k.pivot(b, { parent: name, at: [(row * side * 0.5 + rnd(-0.07, 0.07)) * spread[0], (0.5 - row * rnd(0.6, 1.1) + (side > 0 ? 0.1 : 0)) * spread[1], rnd(-0.5, 0.5) * spread[2]], rot: [0, heading + rnd(-14, 14), rnd(-8, 12)], scale: rnd(0.7, 1.05) });
    const opt = { parent: b, ink: false, shadow: false } as const;
    if (i) { k.copy(`${b}.b`, `${name}.0.b`, opt); k.copy(`${b}.l`, `${name}.0.l`, opt); k.copy(`${b}.r`, `${name}.0.r`, opt); } else {
      k.clay(`${b}.b`, { ...opt, res }, (c) => { c.limb([-2.4 * S, 0, 0], [2.4 * S, 0.3 * S, 0], 0.75 * S, 0.95 * S, color); c.soft(1, () => c.ball(3.1 * S, 0.7 * S, 0, 0.85 * S, color)); c.limb([3.6 * S, 0.7 * S, 0], [4.6 * S, 0.5 * S, 0], 0.4 * S, 0.12 * S, tips); c.sheet((u, v) => [(-2.2 - 2.6 * u) * S, 0, (v - 0.5) * (1 + 2.2 * u) * S], 0.5 * S, tips); });
      k.clay(`${b}.l`, { ...opt, res }, wing(-1)); k.clay(`${b}.r`, { ...opt, res }, wing(1));
    }
  }
  return name;
}
/** Wing beats and a slow drift. `beats` whole flaps per loop; each bird rests on the glide now and then. */
export function flapBirds(r: Rig, name: string, t: number, o: { n?: number; beats?: number; drift?: number } = {}): void {
  const { n = N_BIRDS, beats = 10, drift = 5 } = o;
  for (let i = 0; i < n; i++) {
    const b = `${name}.${i}`, p = hash(i, 5), g = 0.35 + 0.65 * smooth(-0.5, 0.4, wave(t, 1, p * 3)), a = wave(t, beats + (i % 3) - 1, p), q = -8 + g * 34 * (a + 0.25 * wave(t, 2 * (beats + (i % 3) - 1), p * 2 + 0.2));
    r.turn(`${b}.r`, -q, 0, 0); r.turn(`${b}.l`, q, 0, 0);
    r.move(b, wave(t, 1, p) * drift, wave(t, 2, p * 5) * drift * 0.4 - a * g * 0.5);
  }
}

// ================================================================= trees
/** One flat tier of a wind-combed tree: a cushion drawn out into three points to leeward (−x). */
function pad(c: Clay, rnd: ReturnType<typeof rng>, p: V3, a: number, t: number, b: number, tilt: number, col: number, f: number): void {
  c.at(p, [0, 0, tilt], () => c.soft(t * 0.25, () => {
    c.ball(a * 0.12 * f, 0, 0, [a * 0.72, t * 0.42, b * 0.8], col);
    for (let i = 0; i < 3; i++) { const z = (i - 1) * b * 0.45; c.limb([a * 0.2 * f, t * rnd(-0.1, 0.15), z], [-a * rnd(0.95, 1.35) * f, t * rnd(-0.1, 0.5), z * 1.2], t * 0.3, 0.2, col); }
  }));
}
export interface WindTreeOpts extends Base { h?: number; /** How far the wind has bent it, 0–1.5. */ bend?: number; flip?: boolean; color?: number; bark?: number; /** Whole sways per loop, 0 = still. */ sway?: number; pads?: number }
/** Thin tree bent and combed by a lifetime of wind (toward −x; `flip` for +x). Stands on its origin. Sways by itself. */
export function windTree(k: Kit, name: string, o: WindTreeOpts = {}): string {
  const { h = 100, bend = 1, seed = 1, color = 0x2c4a46, bark = 0x3a2c34, sway = 2, pads = 5 } = o, rnd = rng(seed), f = o.flip ? -1 : 1, s = h / 100, X = (x: number) => x * f * s;
  const res = o.res ?? clamp(70 / h, 0.4, 1.6), T: V3[] = [[0, -3 * s, 0], [X(3), 14 * s, 0], [X(5 - 4 * bend), 36 * s, 1.5 * s], [X(2 - 13 * bend + rnd(-3, 3)), 62 * s, -1 * s], [X(-24 * bend), 86 * s, 0]];
  const on = (u: number) => curve(T, u * (T.length - 1)), sp: V3 = on(1);
  return k.clay(name, { ...node(o), res, soft: 2, wave: sway ? { from: [0, 0, 0], along: [0, h, 0], amp: [X(-5), -1.2 * s, 1.5 * s], cycles: sway, waves: 0.12, phase: hash(seed, 3) } : undefined }, (c) => {
    const wood = bark;
    c.tube(T, [3.1 * s, 2.3 * s, 1.9 * s, 1.4 * s, 0.8 * s], wood);
    c.soft(3 * s, () => { for (const [a, b] of [[8, 1], [-6, 4], [2, -6]]) c.limb([X(1), 3 * s, 0], [X(a), -2 * s, b * s], 2.2 * s, 0.8 * s, wood); });
    pad(c, rnd, [sp[0] + X(-7), sp[1] + 3 * s, 0], 23 * s, 11 * s, 15 * s, 8 * f, color, f);
    for (let i = 1; i < pads; i++) {
      const u = 0.5 + 0.4 * (i / pads) + rnd(-0.03, 0.03), p = on(1.42 - u - 0.02), lee = i % 3 !== 0, reach = (lee ? rnd(24, 36) : rnd(12, 18)) * (1.25 - 0.1 * i), side = lee ? -1 : 1, zz = rnd(-9, 9) * s, y = p[1] + rnd(5, 11) * s, e = [p[0] + X(side * reach), y, zz] as const;
      c.soft(1.5 * s, () => c.tube([p, [p[0] + X(side * reach * 0.45), p[1] + rnd(0, 3) * s, zz * 0.4], e], [1.5 * s, 1.1 * s, 0.6 * s], wood));
      pad(c, rnd, [e[0] + X(-3), e[1] + 2 * s, e[2]], (lee ? rnd(17, 23) : rnd(12, 15)) * s, rnd(7.5, 9.5) * s, rnd(10, 14) * s, (lee ? rnd(0, 10) : -4) * f, color, f);
    }
  });
}

/** A clump of dry grass, combed toward −x (`flip` for +x). Stands on its origin. h 20. */
export function tuft(k: Kit, name: string, o: Base & { h?: number; color?: number; flip?: boolean } = {}): string {
  const { h = 20, seed = 1, color = 0xb87434 } = o, rnd = rng(seed), f = o.flip ? 1 : -1;
  return k.clay(name, { ...node(o), res: o.res ?? 1.2, soft: 1, wave: { from: [0, 0, 0], along: [0, h, 0], amp: [f * 3, -0.6, 0], cycles: 8, waves: 0.2, phase: hash(seed, 9) } }, (c) => {
    for (let i = 0; i < 9; i++) { const x = (i - 4) * h * 0.07, H = h * rnd(0.55, 1), z = rnd(-0.12, 0.12) * h; c.tube([[x, -1, z], [x + f * H * 0.12, H * 0.5, z], [x + f * H * 0.62, H * 0.92, z * 1.4]], [h * 0.055, h * 0.045, 0.15], color); }
  });
}

// ================================================================= studio scenes
type S = Parameters<typeof defineScene>[0];
const scene = (build: (k: Kit) => void, tick?: S['tick']) => defineScene({ loop: 8, build, tick, audio: { layers: [] } });
const daySky = (k: Kit) => {
  k.sky({ stops: [[-0.2, 0xd8d2c0], [0.02, 0xdfe2d4], [0.14, 0xa9cdd4], [0.34, 0x76aec8], [0.7, 0x457fa8], [1, 0x2b5d88]] });
  k.light({ dir: [-0.5, 0.75, 0.55], tones: 'day', area: { r: 200, at: [0, 60, 0] }, fog: { color: 0xdfe2d4, near: 1200, far: 2600, max: 0.5 } });
};
export const clouds = scene((k) => {
  daySky(k);
  cloud(k, 'a', { seed: 1, at: [-78, 94, 0] });
  cloud(k, 'b', { kind: 'scroll', at: [62, 122, 0] });
  cloud(k, 'e', { kind: 'scroll', flip: true, seed: 4, at: [62, 122, 0] });
  cloud(k, 'c', { kind: 'streak', w: 180, seed: 3, at: [-35, 22, 0] });
  cloud(k, 'd', { kind: 'bank', w: 260, seed: 5, at: [0, -32, 10] });
});
export const studio = clouds;
export const wind = scene((k) => {
  daySky(k);
  k.land({ rect: [-400, -300, 400, 200], color: 0xc9a06a });
  windTree(k, 'a', { at: [-70, 0, 0] });
  windTree(k, 'b', { at: [15, 0, 0], seed: 2, h: 120, bend: 0.7 });
  windTree(k, 'c', { at: [85, 0, 10], seed: 3, h: 80, flip: true, bend: 1.2 });
  birds(k, 'f', { at: [0, 150, 0], size: 22 });
}, (r, t) => { flapBirds(r, 'f', t); });
export const ridges = scene((k) => {
  daySky(k);
  k.light({ dir: [-0.5, 0.6, 0.5], tones: 'day', fog: { color: 0xdfe2d4, near: 700, far: 2300, max: 0.7 } });
  k.land({ rect: [-500, -500, 500, 300], color: 0x8b9a5c });
  ridge(k, 'a', { at: [0, -20, -1300], w: 1700, h: 260, d: 260, seed: 4, snow: 0.5 });
  ridge(k, 'b', { at: [-150, -20, -900], w: 1000, h: 130, d: 160, seed: 9, colors: [0x3c4a58, 0x566a72, 0x87988f] });
  ridge(k, 'd', { at: [260, -20, -760], w: 500, h: 170, d: 130, seed: 3, kind: 'crags', peaks: 4, colors: [0x3a3440, 0x62505a, 0xa08a80] });
  ridge(k, 'c', { at: [0, -20, -640], w: 1100, h: 50, seed: 7, kind: 'hills' });
});
export const stormPlace = scene((k) => {
  k.sky({ stops: [[-0.2, 0xb8c0bc], [0.02, 0xe0dcc8], [0.12, 0xb4c4c6], [0.3, 0x7fa3b4], [0.6, 0x4a7896], [1, 0x2c5072]] });
  k.light({ dir: [-0.5, 0.75, 0.55], tones: 'storm', area: { r: 260, at: [0, 60, -60] }, fog: { color: 0xd6d4c4, near: 420, far: 1700, max: 0.82 } });
  k.land({ rect: [-700, -760, 700, 260], cell: 6, texel: 1.2, height: (x, z) => 26 * noise(x / 120 + 3, z / 90) - 30 * smooth(0, -500, z) - 12, color: (x, z) => steps([0x8c3a24, 0xb8622c, 0xd9953c, 0xebbd62], fbm(x / 60, z / 26), 20) });
  ridge(k, 'far', { at: [0, -40, -1050], w: 1500, h: 130, seed: 4, colors: [0x54708a, 0x6d8aa0, 0x93aab6] });
  ridge(k, 'near', { at: [60, -40, -800], w: 1300, h: 70, seed: 7, kind: 'hills', colors: [0x46323c, 0x6b4148, 0x9a5a4a] });
  cloud(k, 'c1', { kind: 'streak', w: 420, seed: 3, at: [-60, 230, -520], rot: [0, 0, 9] });
  cloud(k, 'c2', { kind: 'streak', w: 340, seed: 5, at: [90, 130, -480], rot: [0, 0, 6] });
  cloud(k, 'c3', { kind: 'streak', w: 300, seed: 8, at: [-90, 90, -600], rot: [0, 0, 3] });
  cloud(k, 'c4', { w: 260, seed: 2, at: [120, 10, -760] });
  windTree(k, 't1', { at: [-74, 2, -60], h: 110 });
  windTree(k, 't2', { at: [-40, 0, -130], h: 90, seed: 2 });
  birds(k, 'f', { at: [60, 250, -200], seed: 3 });
  k.world({ eye: [0, 90, 430], at: [0, 130, 0], fit: [200, 380], yaw: 14 });
}, (r, t) => { flapBirds(r, 'f', t); });
