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
const node = (o: Base): NodeOpts => ({ at: o.at, rot: o.rot, scale: o.scale, parent: o.parent, group: o.group, pop: o.pop, ...(o.shadow === undefined ? {} : { shadow: o.shadow }), ...(o.ink === undefined ? {} : { ink: o.ink }), ...(o.shade === undefined ? {} : { shade: o.shade }) });
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Colour between stops, in a few steps so faces still merge. */
const steps = (c: readonly number[], t: number, n = 10): number => { const u = (Math.round(clamp(t) * n) / n) * (c.length - 1), i = Math.min(c.length - 2, Math.floor(u)); return c.length < 2 ? c[0] : mix(c[i], c[i + 1], u - i); };

// ================================================================= clouds
export interface CloudOpts extends Base {
  kind?: 'heap' | 'hand' | 'bank' | 'ragged' | 'thunder' | 'wisp' | 'torn';
  w?: number; h?: number; d?: number;
  /** Mirror left–right. */
  flip?: boolean;
  /** [body, shade, drawn marks], or the name of a set in CLOUD. */
  colors?: readonly number[] | keyof typeof CLOUD;
  /** Which side the light comes from: −1 left (default), 1 right. */
  sun?: 1 | -1;
  /** heap, bank, thunder: layers of billows, one before the other; whole curled billows in front of them. */
  layers?: number; curls?: number;
  /** heap, bank, thunder: round underneath (it floats) or flat (it rests on something). */
  base?: 'round' | 'flat';
  /** bank: billows hang down from y = 0 instead of rising from it. */
  hang?: boolean;
  /** hand: how far the stack goes up and down from the wrist, in parts of h. */
  up?: number; down?: number;
  /** wisp: how many bars it is drawn from. */
  bars?: number;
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
/** Body, shade, drawn marks. */
export const CLOUD = {
  fair: [0xf1efee, 0xc3bccb, 0x9088a2],
  grey: [0xd2c6c5, 0xa99ba4, 0x6a5d70],
  storm: [0xb2adb8, 0x7f7c93, 0x55526c],
  rose: [0xf2e6e4, 0xe0a3aa, 0xb0586e],
  gold: [0xeee0c6, 0xcfae74, 0x86684a],
} satisfies Record<string, readonly number[]>;
const tone = (o: CloudOpts, d: keyof typeof CLOUD): readonly number[] => (typeof o.colors === 'string' ? CLOUD[o.colors] : o.colors ?? CLOUD[d]);
type P3 = readonly [number, number, number];

/** A brush stroke through points, [width at the start, in the middle, at the end]: true where it has left ink. */
export function stroke(pts: readonly P2[], w: P3): (x: number, y: number) => boolean {
  const n = pts.length - 1, W = Math.max(...w), at = (t: number) => (t < 0.5 ? w[0] + (w[1] - w[0]) * t * 2 : w[1] + (w[2] - w[1]) * (t * 2 - 1)) / 2;
  const [x0, x1, y0, y1] = ([0, 1] as const).flatMap((a) => [Math.min(...pts.map((p) => p[a])) - W, Math.max(...pts.map((p) => p[a])) + W]);
  return (x, y) => {
    if (x < x0 || x > x1 || y < y0 || y > y1) return false;
    for (let i = 0; i < n; i++) {
      const [ax, ay] = pts[i], ex = pts[i + 1][0] - ax, ey = pts[i + 1][1] - ay, t = clamp(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1e-9)), dx = x - ax - ex * t, dy = y - ay - ey * t, r = at((i + t) / n);
      if (dx * dx + dy * dy < r * r) return true;
    }
    return false;
  };
}
/** The line of a curl on a billow: it leaves the rim on the shaded side and winds in to an eye away from the sun. */
const curl = ([x, y, r]: P3, line: number, sun: number, turns: number) =>
  stroke(Array.from({ length: 29 }, (_, i) => { const t = i / 28, a = (sun < 0 ? -0.2 : 3.34) + sun * t * turns * 6.2832, R = r * (0.98 - (turns > 1 ? 0.82 : 0.6) * t ** 0.8); return [x + Math.cos(a) * R - sun * 0.12 * r * t, y + Math.sin(a) * R - 0.14 * r * t] as P2; }), [line * 0.8, line * 1.5, line * 0.7]);

interface Slab { z: number; th: number; discs: readonly P3[]; fill?: readonly P2[]; drop?: number; /** Turns of the curl drawn on its first disc. */ curled?: number; /** 0–1: how far this layer is turned to its shade colour. */ dark?: number }
/**
 * A cloud from layers cut like thick board: flat faces, round rims. The discs [x, y, radius] of a layer run together
 * into one outline and `fill` closes what lies between them. The light is that same outline moved toward the sun by
 * `drop` radii, so shade gathers under every billow; a layer in front casts a little more on the one behind.
 */
function slabs(c: Clay, all: readonly Slab[], o: { colors: readonly number[]; sun: number; round: number; cast: number; line: number }): void {
  const { colors, sun, round: r, cast, line } = o;
  const form = (s: Slab) => {
    const f = s.fill && poly(s.fill), k = Math.max(...s.discs.map((q) => q[2])) * 0.7;
    return (x: number, y: number, m = 0) => { let d = f ? f(x - sun * m * k * 0.6, y - m * k) : 1e9; for (const [a, b, q] of s.discs) { const X = x - a - sun * m * q * 0.6, Y = y - b - m * q; d = Math.min(d, Math.sqrt(X * X + Y * Y) - q); } return d; };
  };
  const F = all.map(form);
  all.forEach(({ z, th, discs, fill = [], drop = 0.24, curled, dark = 0 }, i) => {
    const f = F[i], lit = mix(colors[0], colors[1], dark), dim = mix(colors[1], colors[2], dark * 0.6), xs = [...discs.flatMap((q) => [q[0] - q[2], q[0] + q[2]]), ...fill.map((q) => q[0])], ys = [...discs.flatMap((q) => [q[1] - q[2], q[1] + q[2]]), ...fill.map((q) => q[1])], over = F.filter((_, j) => all[j].z > z + 1), mark = curled ? curl(discs[0], line, sun, curled) : () => false;
    c.shape([Math.min(...xs), Math.min(...ys), z - th, Math.max(...xs), Math.max(...ys), z], (x, y, w) => {
      const q = f(x, y) + r, e = Math.abs(w - z + th / 2) - th / 2 + r;
      return (q > 0 && e > 0 ? Math.sqrt(q * q + e * e) : Math.max(q, e)) - r;
    }, (x, y) => (mark(x, y) ? colors[2] : f(x, y, drop) > 0 || over.some((g) => g(x + sun * cast * 0.4, y + cast * 0.2) < cast) ? dim : lit));
  });
}

function torn(k: Kit, name: string, o: CloudOpts): string {
  const { seed = 1, w = 260 } = o, colors = tone(o, 'fair'), h = o.h ?? w * 0.34, rnd = rng(seed), f = o.flip ? -1 : 1, P: P2[] = [];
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
  const { seed = 1, w = 200, bars = 5 } = o, colors = o.colors ? tone(o, 'fair') : [0xffffff], h = o.h ?? w * 0.22, rnd = rng(seed), f = o.flip ? -1 : 1;
  return k.clay(name, { shade: 0.42, ink: 'soft', ...node(o), res: o.res ?? clamp(110 / w, 0.3, 1.2), soft: 1.5, back: false }, (c) => c.soft(h * 0.06, () => {
    for (let j = 0; j < bars; j++) {
      // The belly bars are longest; each starts blunt and is drawn out thin by the wind.
      const v = bars > 1 ? j / (bars - 1) : 0, L = w * (1 - 0.62 * v ** 1.3) * rnd(0.72, 1), x = w * (0.5 - v * rnd(0.05, 0.4)) - rnd(0, 0.12) * w, y = h * (v * 0.86 + 0.07) + rnd(-0.03, 0.03) * h, R = (h / bars) * rnd(0.62, 0.86) * (j ? 1 : 0.7);
      const P: V3[] = [[x * f, y, 0], [(x - L * 0.22) * f, y + rnd(0, 0.03) * h, 0], [(x - L * 0.6) * f, y + rnd(0, 0.08) * h, 0], [(x - L) * f, y + rnd(0.02, 0.14) * h, 0]];
      c.tube(P, [R * 0.7, R * 1.1, R * 0.62, 0.15], colors[j % colors.length], 0.9);
    }
  }));
}
/** Billows heaped in layers: each light crest stands against the shade it casts on the layer behind; a few in front curl whole. */
function heap(k: Kit, name: string, o: CloudOpts): string {
  const { seed = 1, kind = 'heap', sun = -1, flip = false } = o, bank = kind === 'bank', thunder = kind === 'thunder', { w = bank ? 300 : 180, layers = thunder ? 3 : 2, curls = bank || thunder ? 0 : 2, hang = false, base = bank ? 'flat' : 'round' } = o, h = o.h ?? w * (bank ? 0.26 : 0.46), d = o.d ?? Math.min(w, h * 2.2) * 0.17;
  const colors = tone(o, thunder || bank ? 'storm' : 'fair'), rnd = rng(seed), f = flip ? -1 : 1, res = o.res ?? clamp((bank ? 200 : 125) / w, 0.28, 1.2), line = Math.max(1.1 / res, h * 0.018), gap = d / layers, peak = rnd(0.14, 0.3), all: Slab[] = [];
  for (let i = 0; i < layers; i++) {
    const at = i % 2 ? -peak * 1.6 : peak, W = w * (1 - 0.12 * (i % 2)), H = h * (1 - ((bank ? 1 : 0.8) * i) / layers), discs: P3[] = [], roll = rnd(0, 6);
    if (bank) {
      // It rolls on, big and small, thinning out at the ends.
      for (let x = -W / 2 + h * 0.1, big = rnd() < 0.5; x < W / 2 - h * 0.05; ) {
        const e = Math.min(1, 0.3 + (1 - Math.abs((2 * x) / W)) * 2.2), r = h * (big ? rnd(0.3, 0.42) : rnd(0.16, 0.22)) * e, y = Math.max(r * 0.8, H * e * (0.76 + 0.24 * Math.sin((x / h) * 1.1 + roll)) * (big ? 1 : 0.82));
        discs.push([x * f, y - r, r]); x += r * (big ? rnd(1.1, 1.4) : rnd(1.3, 1.6)); big = big ? rnd() < 0.25 : rnd() < 0.8;
      }
    } else {
      // One great billow, and others falling away on both sides.
      const top = (u: number) => H * (0.24 + 0.76 * Math.max(0, 1 - Math.abs(u - at) / (1 - Math.sign(u - at) * at)) ** (thunder ? 0.6 : 0.8));
      for (const s of [1, -1]) for (let u = at, j = 0; Math.abs(u) < 0.96 && j < 24; j++) {
        const y = top(u) * (j ? rnd(0.86, 1.08) : 1), r = Math.min(y * (j % 2 && !i ? rnd(0.24, 0.32) : i ? rnd(0.46, 0.6) : rnd(0.38, 0.46)), W * (j % 2 ? 0.1 : 0.17));
        if (j || s > 0) discs.push([(u * W * f) / 2, y - r, r]);
        u += (s * r * rnd(1.1, 1.45) * 2) / W;
      }
    }
    const L = Math.min(...discs.map((q) => q[0])), R = Math.max(...discs.map((q) => q[0])), body = [...discs].sort((a, b) => a[0] - b[0]).map((q) => [q[0], q[1]] as P2), low: P3[] = [], foot = hang ? -h * 0.5 : base === 'round' && i < layers - 1 ? h * 0.12 : 0;
    if (base === 'round' && !hang && i === layers - 1) for (let x = L; x < R; ) { const r = h * rnd(0.1, 0.17); low.push([Math.min(x + r * 0.7, R), r * 0.6, r]); x += r * 1.75; }
    all.push({ z: d * 0.5 - (layers - 1 - i) * gap - gap * 0.6, th: gap + 2, discs: [...discs, ...low], fill: [...body, [R, foot], [L, foot]], drop: 0.32, dark: thunder ? (0.75 * i) / (layers - 1) : 0 });
  }
  // They sit in twos, a small one at the shoulder of a big one.
  for (let i = 0, u = 0, s = 1, y = 0, z = d * 0.5; i < curls; i++) {
    const pairs = Math.ceil(curls / 2), r = h * (bank ? 1.3 : 1) * (i % 2 ? rnd(0.11, 0.14) : rnd(0.19, 0.24));
    if (i % 2) { u += (s * r * 1.9) / w; y += r * 0.9; z -= gap * 0.3; } else { u = (i / 2 + 0.5) / pairs - 0.5 + rnd(-0.13, 0.13); s = rnd() < 0.5 ? 1 : -1; y = r * rnd(0.75, 1.1); z = d * 0.5 + gap * 0.35; }
    all.push({ z, th: gap, discs: [[u * w * 0.9 * f, y, r]], curled: i % 2 ? 0.7 : 1.3, dark: thunder ? 0.75 : 0 });
  }
  if (hang) for (const s of all) Object.assign(s, { discs: s.discs.map(([x, y, r]) => [x, -y, r]), fill: s.fill?.map(([x, y]) => [x, -y]) });
  return k.clay(name, { shade: 0.5, ink: 'soft', shadow: false, ...node(o), res, soft: 1, back: false }, (c) => slabs(c, all, { colors, sun, line, cast: Math.max(h * 0.035, 2.4 / res), round: Math.min(2 / res, 3, gap * 0.3) }));
}

/** The cloud a hand reaches out of (toward +x, wrist at the origin): a stack of billows, most of them curled, that parts at the wrist. */
function hand(k: Kit, name: string, o: CloudOpts): string {
  const { seed = 1, h = 110, up = 0.6, down = 0.42, sun = -1, flip = false } = o, colors = tone(o, 'grey'), f = flip ? -1 : 1, res = o.res ?? clamp(110 / h, 0.6, 1.6), line = Math.max(1.1 / res, h * 0.012), rnd = rng(seed), all: Slab[] = [];
  const put = (x: number, y: number, z: number, r: number, curled?: number) => { const q: P3 = [x * h * f, y * h, r * h]; all.push({ z: z * h, th: h * 0.13, discs: [q], curled }); };
  put(-0.19, 0, -0.13, 0.17); put(-0.34, -0.02, 0.1, 0.15); // behind the wrist, and where the arm goes in
  for (const s of [1, -1]) {
    // From the wrist outward: great curled billows, each a little further back, with a smaller one at its shoulder or behind.
    let x = -0.13, y = 0.12, r = 0.14;
    for (let i = 0; i < 9; i++) {
      const z = 0.15 - i * 0.055 - (s > 0 ? 0.03 : 0), end = y + r > (s > 0 ? up : down);
      put(x, s * y, z, r, i % 3 === 2 ? 0.7 : 1.3);
      if (i % 2) put(x + r * 0.95, s * (y - r * 0.5), z - 0.06, r * rnd(0.45, 0.6)); else if (i || !end) put(x - r * 1.05, s * (y + r * rnd(0.4, 0.7)), z - 0.09, r * rnd(0.7, 0.9));
      if (end) { put(x - r * 0.3, s * (y + r * 0.85), z - 0.05, r * 0.55); break; }
      const n = rnd(0.12, 0.15) * (1 - 0.3 * y); y += r * 0.75 + n * 0.75; x = -0.2 + (i % 2 ? 0.045 : -0.045) + rnd(-0.02, 0.02); r = n;
    }
  }
  return k.clay(name, { shade: 0.5, ink: 'soft', shadow: false, ...node(o), res, soft: 1, back: false }, (c) => slabs(c, all, { colors, sun, line, cast: Math.max(h * 0.02, 2.2 / res), round: h * 0.022 }));
}

/** Long bars of storm cloud ripped along their length: teeth lean toward +x above and toward −x below. */
function ragged(k: Kit, name: string, o: CloudOpts): string {
  const { seed = 1, w = 260, sun = -1 } = o, h = o.h ?? w * 0.24, colors = tone(o, 'storm'), rnd = rng(seed), f = o.flip ? -1 : 1, res = o.res ?? clamp(140 / w, 0.28, 1.2);
  const half = (u: number) => h * 0.42 * (0.12 + 0.88 * Math.sin(Math.PI * clamp(0.04 + 0.92 * u)) ** 0.7), sway = rnd(0, 6), P: P2[] = [];
  for (const s of [1, -1]) for (let u = 0.02, big = rnd() < 0.5; u < 0.96; big = !big) {
    const L = Math.min(big ? rnd(0.16, 0.28) : rnd(0.08, 0.12), 1 - u), t = h * (big ? rnd(0.22, 0.36) : rnd(0.13, 0.2)), q = (a: number, y: number) => { const X = s * (u + L * a - 0.5); P.push([w * X, s * (half(clamp(u + L * a)) * 0.8 + t * y) + h * 0.12 * Math.sin(X * 6 + sway)]); };
    
    // Each tooth climbs in two steps to a sharp point, then drops back under it.
    const tip = 1.12 + 0.03 / L;
    q(0.14, 0); q(0.5, 0.22); q(0.7, 0.66); q(tip, 1); q(tip, 1); q(0.98, 0.3); q(1.02, 0.02);
    u += L; if (rnd() < 0.3) big = !big;
  }
  const line = loopLine(P.map(([x, y]) => [x * f, y] as P2), 3), edge = poly(line), marks = Array.from({ length: 3 }, (_, i) => { const x = w * (-0.3 + 0.2 * i + rnd(-0.04, 0.04)), y = h * rnd(-0.05, 0.2), l = w * rnd(0.1, 0.18); return stroke([[x * f, y], [(x + l) * f, y + h * 0.04]], [0, 1.8 / res, 0]); });
  return k.clay(name, { shade: 0.5, ink: 'soft', shadow: false, ...node(o), res, soft: 1, back: false }, (c) => c.prism(line, 'z', -w * 0.025, w * 0.025, (x, y) => (marks.some((m) => m(x, y)) || (y < h * 0.12 && edge(x + sun * h * 0.05, y - h * 0.15) > 0) ? colors[1] : colors[0]), 0.7 / res));
}

export function cloud(k: Kit, name: string, o: CloudOpts = {}): string {
  return (o.kind === 'wisp' ? wisp : o.kind === 'torn' ? torn : o.kind === 'hand' ? hand : o.kind === 'ragged' ? ragged : heap)(k, name, o);
}
/**
 * A bed of cloud to set things in: rows of cloud bank from back to front, each one lower. What stands between
 * two rows sinks into the one before it. Returns where that is: [y of the feet, z] behind each row.
 */
export function cloudBed(k: Kit, name: string, o: CloudOpts & { rows?: number; /** How much lower each row lies. */ step?: number } = {}): [number, number][] {
  const { rows = 3, w = 300, d = 90, step = 14, seed = 1 } = o, h = o.h ?? w * 0.2, out: [number, number][] = [];
  k.pivot(name, node(o));
  for (let i = 0; i < rows; i++) {
    const z = rows > 1 ? d * (i / (rows - 1) - 0.5) : 0, at: V3 = [(i % 2 ? 0.07 : -0.05) * w, -i * step, z], n = `${name}.${i}`;
    if (i < 2) cloud(k, n, { colors: 'grey', curls: 3, ...o, kind: 'bank', w, h, d: Math.min(24, d / rows), seed: seed + i, parent: name, group: n, at, rot: undefined, scale: undefined }); else k.copy(n, `${name}.${i % 2}`, { parent: name, group: n, at });
    out.push([at[1] + h * 0.35, z - (rows > 1 ? d / (rows - 1) / 2 : 12)]);
  }
  return out;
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
const cardView = (k: Kit) => k.world({ eye: [0, 170.5, 760], at: [0, 170.5, 0], fit: [208, 341] });
export const clouds = scene((k) => {
  daySky(k);
  cloud(k, 'a', { seed: 1, at: [-100, 100, 0] });
  cloud(k, 'a2', { seed: 2, at: [100, 100, 0], w: 150, colors: 'gold' });
  cloud(k, 'a3', { seed: 3, at: [-100, 0, 0], w: 160, base: 'flat', layers: 3, colors: 'grey' });
  cloud(k, 'a4', { seed: 4, at: [100, 0, 0], colors: 'rose' });
});
const arm = (k: Kit, n: string, x: number, y: number, f: number, s = 1) => k.clay(n, { at: [x, y, 0] }, (c) => c.limb([-30 * f * s, 0, 0], [40 * f * s, 0, 0], 9 * s, 7 * s, 0xf2efe6));
export const hands = scene((k) => {
  daySky(k);
  k.sky({ stops: [[-1, 0xcfc2bd], [1, 0xd8cdc8]] });
  cloud(k, 'b', { kind: 'hand', at: [-110, 60, 0], up: 0.8, down: 0.3 }); arm(k, 'arm', -110, 60, 1);
  cloud(k, 'e', { kind: 'hand', flip: true, seed: 2, at: [110, 50, 0] }); arm(k, 'arm2', 110, 50, -1);
  cloud(k, 'g', { kind: 'hand', h: 80, up: 0.2, down: 0.15, seed: 3, colors: 'gold', at: [0, 40, 0] }); arm(k, 'arm3', 0, 40, 1, 0.7);
});
export const storms = scene((k) => {
  daySky(k);
  cloud(k, 'a', { kind: 'bank', hang: true, colors: 'grey', at: [-160, 190, 0] });
  cloud(k, 'b', { kind: 'bank', at: [-160, 0, 0], seed: 2 });
  cloud(k, 'c', { kind: 'thunder', at: [130, 110, 0] });
  cloud(k, 'd', { kind: 'ragged', at: [130, 40, 0], rot: [0, 0, 18], colors: 'grey' });
});
/** As on the cards, at card size: Ace of Wands, Wheel of Fortune, Seven of Cups, the Tower, Three and Five of Swords. */
export const asWands1 = scene((k) => {
  daySky(k); cardView(k); k.sky({ stops: [[-1, 0xd8ccc9], [1, 0xd8ccc9]] });
  cloud(k, 'b', { kind: 'hand', h: 150, at: [40, 118, 0], up: 0.75, down: 0.42, seed: 2, flip: true }); arm(k, 'arm', 40, 118, -1, 1.7);
});
export const asMajor10 = scene((k) => {
  daySky(k); cardView(k); k.sky({ stops: [[-1, 0x7fc4e0], [1, 0x6fb9da]] });
  cloud(k, 'a', { at: [-92, 215, -40], w: 190, h: 120, colors: 'grey', curls: 0, seed: 5 });
  cloud(k, 'b', { at: [96, 205, -40], w: 190, h: 130, colors: 'grey', curls: 0, seed: 2, flip: true });
  cloud(k, 'c', { at: [-86, -8, 20], w: 160, h: 80, colors: 'grey', curls: 1, seed: 3 });
  cloud(k, 'd', { at: [84, -8, 20], w: 170, h: 84, colors: 'grey', curls: 1, seed: 7, flip: true });
});
export const asCups7 = scene((k) => {
  daySky(k); cardView(k); k.sky({ stops: [[-1, 0x7fc4e0], [1, 0x6fb9da]] });
  const cup = (n: string, x: number, [y, z]: [number, number]) => k.clay(n, { at: [x, y, z], res: 1 }, (c) => c.plate([[0, 13, 13], [22, 4, 4], [27, 5, 5], [30, 5, 5], [54, 17, 17]], 0xe8c24a, { n: 8 }));
  const lo = cloudBed(k, 'lo', { at: [10, 100, 20], w: 260, h: 54, d: 80, step: 10, rows: 3 }), hi = cloudBed(k, 'hi', { at: [10, 205, -70], w: 270, h: 60, d: 60, rows: 2, step: 26, seed: 5 });
  [-76, -26, 26, 76].forEach((x, i) => cup(`c${i}`, x, [100 + lo[1][0], 20 + lo[1][1]])); [-60, 0, 60].forEach((x, i) => cup(`d${i}`, x, [205 + hi[1][0], -70 + hi[1][1]]));
});
export const asMajor16 = scene((k) => {
  daySky(k); cardView(k); k.sky({ stops: [[-1, 0x1c1a2c], [1, 0x14121f]] });
  cloud(k, 'a', { at: [-78, 200, -60], w: 150, h: 80, kind: 'thunder', seed: 3 });
  cloud(k, 'b', { at: [84, 160, -40], w: 150, h: 90, kind: 'thunder', seed: 6, flip: true });
  cloud(k, 'c', { at: [6, 290, -80], w: 90, kind: 'thunder', seed: 9, layers: 2 });
  cloud(k, 'd', { at: [-84, 10, 0], w: 130, h: 80, kind: 'thunder', seed: 4 });
});
export const asSwords3 = scene((k) => {
  daySky(k); cardView(k); k.sky({ stops: [[-1, 0xb9aaaa], [1, 0xc4b6b4]] });
  cloud(k, 'a', { at: [10, 345, -30], w: 330, h: 130, kind: 'bank', hang: true, seed: 3, colors: 'grey' });
});
export const asSwords5 = scene((k) => {
  daySky(k); cardView(k); k.sky({ stops: [[-1, 0xa9d8e6], [1, 0x7fc3dd]] });
  cloud(k, 'a', { at: [-10, 250, -100], w: 270, h: 76, kind: 'ragged', rot: [0, 0, 26], colors: 'grey' });
  cloud(k, 'b', { at: [-70, 130, -60], w: 180, h: 44, kind: 'ragged', rot: [0, 0, 22], seed: 4, colors: 'grey' });
  cloud(k, 'c', { at: [90, 150, -140], w: 120, h: 40, kind: 'ragged', rot: [0, 0, 24], seed: 6, colors: 'grey' });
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
  cloud(k, 'c1', { kind: 'torn', w: 420, seed: 3, at: [-60, 230, -520], rot: [0, 0, 9] });
  cloud(k, 'c2', { kind: 'torn', w: 340, seed: 5, at: [90, 130, -480], rot: [0, 0, 6] });
  cloud(k, 'c3', { kind: 'torn', w: 300, seed: 8, at: [-90, 90, -600], rot: [0, 0, 3] });
  cloud(k, 'c4', { w: 260, seed: 2, at: [120, 10, -760] });
  windTree(k, 't1', { at: [-74, 2, -60], h: 110 });
  windTree(k, 't2', { at: [-40, 0, -130], h: 90, seed: 2 });
  birds(k, 'f', { at: [60, 250, -200], seed: 3 });
  k.world({ eye: [0, 90, 430], at: [0, 130, 0], fit: [200, 380], yaw: 14 });
}, (r, t) => { flapBirds(r, 'f', t); });
