/**
 * NATURE: clouds, mountains, rocks, ground, birds, wind-blown tree and grass. (Garden and field plants: plants.ts.)
 *
 * Models take (k, name, options), add parts under `name` and return it. Shared options: `at rot scale parent group ink shade
 * shadow pop` (as in kit.ts), `seed` for another individual, `res` voxels per unit. Sizes in scene units (a person is 120).
 *
 * Clouds: flat billows in three tones; [body, shade, marks] or a name in CLOUD (fair, grey, storm, rose, gold). ≤ 5k triangles.
 *   cloud 'heap'     billowing cloud; base 'flat' rests on something, `curls` 0 for a plain one. w 180
 *   cloud 'hand'     curled cloud a hand comes out of: origin = the wrist, arm toward +x (`flip` for −x)
 *   cloud 'bank'     long layered bank rising from y 0, or with `hang` hanging down from it (behind the pierced heart)
 *   cloud 'thunder'  dark heavy heap, lit along the top
 *   cloud 'ragged'   storm-torn layers with teeth blown to one side
 *   cloud 'torn'     the Knight of Swords' wind-torn cloud
 *   cloud 'wisp'     a few thin bars, high and far
 *   cloudBed         rows of heaps one before the other that carry cups, beasts, angels; returns where to stand things
 *   stroke           (pts, widths) → is (x, y) on this brush mark? For painted lines of your own
 * Far land: always lit the same way, no shadow, outline in its own colour, 1.5–2k triangles
 *   ridge            mountains in flat planes, `snow` 0–1, skyline `top(u)`; kind 'fells' for low broad ones; colours in ROCK
 *   hills            soft rolling hills as a strip of land; returns H(x, z) to stand things on
 * Rock near us
 *   boulders         a few stones lying together; `wet` dark tide band and `foam` line for rocks in water
 *   crag             rocky mount, island or sea crag: 2–3 masses with broken shoulders, one leaning; third colour = what grows on it
 *   cliff            level rock to stand on, upright pillars (Tower); third colour = its top, for grass
 * Ground paint and shape, for `color` and `height` of k.land. Paths and furrows near us need `texel` ≤ 1 for a clean edge
 *   turf             broad patches of 2–3 colours and a few strokes
 *   furrows          ploughed field
 *   winding          a line through [x, z, half width] points → distance outside its edge; for paths, rivers, shores
 *   withPath         lays a path along a winding line over other ground
 *   riverbed         sinks a height function along a winding line below water level; put k.water under it
 * Life
 *   birds, flapBirds gulls and crows far off, and their wings in tick
 *   windTree         tall thin tree bent by the wind
 *   tuft             a bunch of grass blades
 *
 * Studios: clouds hands storms · peaks rocks cliffs country · wind · as…: the thing as it stands on that card.
 */
import { defineScene, wave, type Kit, type NodeOpts, type Rig } from '../engine/kit';
import { hash, mix, noise } from '../engine/color';
import { curve, facet, poly, type Clay, type P2, type Paint, type V3 } from '../engine/clay';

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
 * into one outline and `fill` closes what lies between them. The light on each disc is that same disc moved toward the sun
 * by `drop` radii, so shade gathers under every billow; a layer in front casts a little more on the one behind.
 */
function slabs(c: Clay, all: readonly Slab[], o: { colors: readonly number[]; sun: number; round: number; cast: number; line: number }): void {
  const { colors, sun, round: r, cast, line } = o;
  const form = (s: Slab) => {
    const f = s.fill && poly(s.fill), k = Math.max(...s.discs.map((q) => q[2])) * 0.7;
    return (x: number, y: number, m = 0) => { let d = f ? (m ? Math.max(f(x, y), f(x - sun * m * k * 0.6, y - m * k)) : f(x, y)) : 1e9; for (const [a, b, q] of s.discs) { const X = x - a, Y = y - b, U = X - sun * m * q * 0.6, V = Y - m * q; d = Math.min(d, Math.sqrt(m ? Math.max(X * X + Y * Y, U * U + V * V) : X * X + Y * Y) - q); } return d; };
  };
  const F = all.map(form);
  all.forEach(({ z, th, discs, fill = [], drop = 0.24, curled, dark = 0 }, i) => {
    const f = F[i], lit = mix(colors[0], colors[1], dark), dim = mix(colors[1], colors[2], dark * 0.6), xs = [...discs.flatMap((q) => [q[0] - q[2], q[0] + q[2]]), ...fill.map((q) => q[0])], ys = [...discs.flatMap((q) => [q[1] - q[2], q[1] + q[2]]), ...fill.map((q) => q[1])], over = F.filter((_, j) => all[j].z > z + 1), mark = curled ? curl(discs[0], line, sun, curled) : () => false;
    c.shape([Math.min(...xs), Math.min(...ys), z - th, Math.max(...xs), Math.max(...ys), z], (x, y, w) => {
      const q = f(x, y) + r, e = Math.abs(w - z + th / 2) - th / 2 + r;
      return (q > 0 && e > 0 ? Math.sqrt(q * q + e * e) : Math.max(q, e)) - r;
    }, (x, y, w) => {
      // Round the rim there is no drawing, only a sunny and a shaded side; or it would run down the edge in streaks.
      if (w < z - r * 1.4 && w > z - th + r * 1.4) return (f(x + 1, y) - f(x - 1, y)) * sun * 0.6 + f(x, y + 1) - f(x, y - 1) < 1.36 * drop ? dim : lit;
      return mark(x, y) ? colors[2] : f(x, y, drop) > 0 || over.some((g) => g(x + sun * cast * 0.4, y + cast * 0.2) < cast) ? dim : lit;
    });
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
  const { seed = 1, kind = 'heap', sun = -1, flip = false } = o, bank = kind === 'bank', thunder = kind === 'thunder', side = hash(Math.round(seed * 13), 5), { w = bank ? 300 : 180, layers = thunder ? 3 : 2, curls = bank || thunder || side < 0.28 ? 0 : 2, hang = false, base = bank ? 'flat' : 'round' } = o, h = o.h ?? w * (bank ? 0.26 : 0.46), d = o.d ?? Math.min(w, h * 2.2) * 0.17;
  const colors = tone(o, thunder || bank ? 'storm' : 'fair'), rnd = rng(seed), f = flip ? -1 : 1, res = o.res ?? clamp((bank ? 180 : 115) / w, 0.28, 1.2), line = Math.max(1.1 / res, h * 0.018), gap = d / layers, peak = rnd(0.14, 0.3), all: Slab[] = [];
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
      const top = (u: number) => H * (0.24 + 0.76 * Math.max(0, 1 - Math.abs(u - at) / (1 - Math.sign(u - at) * at)) ** 0.6);
      for (const s of [1, -1]) for (let u = at, j = 0; Math.abs(u) < 0.96 && j < 24; j++) {
        const y = top(u) * (j ? rnd(0.86, 1.08) : 1), r = Math.min(y * (j % 2 && !i ? rnd(0.24, 0.32) : i ? rnd(0.46, 0.6) : rnd(0.38, 0.46)), W * (j % 2 ? 0.1 : 0.17));
        if (j || s > 0) discs.push([(u * W * f) / 2, y - r, r]);
        u += (s * r * rnd(1.1, 1.45) * 2) / W;
      }
    }
    const L = Math.min(...discs.map((q) => q[0])), R = Math.max(...discs.map((q) => q[0])), body = [...discs].sort((a, b) => a[0] - b[0]).map((q) => [q[0], q[1]] as P2), low: P3[] = [], foot = hang ? -h * 0.5 : base === 'round' && i < layers - 1 ? h * 0.12 : 0;
    if (base === 'round' && !hang && i === layers - 1) for (let x = L; x < R; ) { const r = h * rnd(0.13, 0.2); low.push([Math.min(x + r * 0.7, R), r * 0.6, r]); x += r * 1.75; }
    all.push({ z: d * 0.5 - (layers - 1 - i) * gap - gap * 0.6, th: gap + 2, discs: [...discs, ...low], fill: [...body, [R, foot], [L, foot]], drop: 0.32, dark: thunder ? (0.75 * i) / (layers - 1) : 0 });
  }
  // They sit in twos, a small one at the shoulder of a big one: left, middle or right by the seed, and some clouds have none.
  for (let i = 0, u = 0, s = 1, y = 0, z = d * 0.5; i < curls; i++) {
    const pairs = Math.ceil(curls / 2), r = h * (bank ? 1.3 : 1) * (i % 2 ? rnd(0.11, 0.14) : rnd(0.19, 0.24));
    if (i % 2) { u += (s * r * 1.9) / w; y += r * 0.9; z -= gap * 0.3; } else { u = pairs > 1 ? (i / 2 + 0.5) / pairs - 0.5 + rnd(-0.13, 0.13) : (Math.floor(((side - 0.28) / 0.72) * 2.999) - 1) * 0.3 + rnd(-0.06, 0.06); s = rnd() < 0.5 ? 1 : -1; y = r * rnd(0.75, 1.1); z = d * 0.5 + gap * 0.35; }
    all.push({ z, th: gap, discs: [[u * w * 0.9 * f, y, r]], curled: i % 2 ? 0.7 : 1.3, dark: thunder ? 0.75 : 0 });
  }
  if (hang) for (const s of all) Object.assign(s, { discs: s.discs.map(([x, y, r]) => [x, -y, r]), fill: s.fill?.map(([x, y]) => [x, -y]) });
  return k.clay(name, { shade: 0.5, turn: -1, ink: 'soft', shadow: false, ...node(o), res, soft: 1, back: false }, (c) => slabs(c, all, { colors, sun, line, cast: Math.max(h * 0.035, 2.4 / res), round: 0.8 / res }));
}

/** The cloud a hand reaches out of (toward +x, wrist at the origin): a stack of billows, most of them curled, that parts at the wrist. */
function hand(k: Kit, name: string, o: CloudOpts): string {
  const { seed = 1, h = 110, up = 0.6, down = 0.42, sun = -1, flip = false } = o, colors = tone(o, 'grey'), f = flip ? -1 : 1, res = o.res ?? clamp(95 / h, 0.5, 1.6), line = Math.max(1.1 / res, h * 0.012), rnd = rng(seed), all: Slab[] = [];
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
  return k.clay(name, { shade: 0.5, turn: -1, ink: 'soft', shadow: false, ...node(o), res, soft: 1, back: false }, (c) => slabs(c, all, { colors, sun, line, cast: Math.max(h * 0.02, 2.2 / res), round: 0.8 / res }));
}

/** Long bars of storm cloud ripped along their length: teeth lean toward +x above and toward −x below. */
function ragged(k: Kit, name: string, o: CloudOpts): string {
  const { seed = 1, w = 260, sun = -1 } = o, h = o.h ?? w * 0.24, colors = tone(o, 'storm'), rnd = rng(seed), f = o.flip ? -1 : 1, res = o.res ?? clamp(140 / w, 0.28, 1.2);
  const half = (u: number) => h * 0.42 * (0.42 + 0.58 * Math.sin(Math.PI * clamp(0.04 + 0.92 * u)) ** 0.7), sway = rnd(0, 6), P: P2[] = [], roll = (x: number) => h * 0.12 * Math.sin((x / w) * 6 + sway);
  for (const s of [1, -1]) {
   for (let u = 0.04, big = rnd() < 0.5; u < 0.84; big = !big) {
    const L = Math.min(big ? rnd(0.16, 0.28) : rnd(0.08, 0.12), 0.89 - u), t = h * (big ? rnd(0.22, 0.36) : rnd(0.13, 0.2)), q = (a: number, y: number) => { const X = s * (u + L * a - 0.5); P.push([w * X, s * (half(clamp(u + L * a)) * 0.8 + t * y) + h * 0.12 * Math.sin(X * 6 + sway)]); };
    
    // Each tooth climbs in two steps to a sharp point, then drops back under it.
    const tip = 1.12 + 0.03 / L;
    q(0.14, 0); q(0.5, 0.22); q(0.7, 0.66); q(tip, 1); q(tip, 1); q(0.98, 0.3); q(1.02, 0.02);
    u += L; if (rnd() < 0.3) big = !big;
   }
   // It ends broken off, in three splinters of different length, never in one point.
   const e = half(0.97), long = Math.floor(rnd(0, 2.99));
   for (let j = 0; j < 3; j++) { const y = e * (0.72 - 0.66 * j), out = w * (0.5 + (j === long ? rnd(0.07, 0.11) : rnd(0, 0.035))), X = s * out; P.push([s * w * 0.47, s * (y + e * 0.16) + roll(X)], [X, s * (y - e * 0.06) + roll(X)], [X, s * (y - e * 0.06) + roll(X)], [s * w * rnd(0.41, 0.45), s * (y - e * 0.26) + roll(X)]); }
  }
  // Scraps torn off it drift beside both ends.
  const scraps = [1, -1].map((s): P2[] => { const l = w * rnd(0.09, 0.14), x = s * w * rnd(0.5, 0.58), y = s * h * rnd(0.4, 0.5) + roll(s * w * 0.55), t = h * 0.07; return ([[-0.5, 0], [-0.1, 0.9], [0.2, 0.4], [0.5, 0.7], [0.5, 0.7], [0.16, -0.5], [-0.2, -0.3]] as const).map(([a, b]) => [(x + l * a) * f, y + t * b] as P2); });
  const line = loopLine(P.map(([x, y]) => [x * f, y] as P2), 3), edge = poly(line), marks = Array.from({ length: 3 }, (_, i) => { const x = w * (-0.3 + 0.2 * i + rnd(-0.04, 0.04)), y = h * rnd(-0.05, 0.2), l = w * rnd(0.1, 0.18); return stroke([[x * f, y], [(x + l) * f, y + h * 0.04]], [0, 1.8 / res, 0]); });
  return k.clay(name, { shade: 0.5, turn: -1, ink: 'soft', shadow: false, ...node(o), res, soft: 1, back: false }, (c) => { c.prism(line, 'z', -w * 0.025, w * 0.025, (x, y) => (marks.some((m) => m(x, y)) || (y < h * 0.12 && edge(x + sun * h * 0.05, y - h * 0.15) > 0) ? colors[1] : colors[0]), 0.7 / res); for (const q of scraps) c.prism(q, 'z', -w * 0.018, w * 0.018, colors[0], 0.5 / res); });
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

// ================================================================= mountains far away
export interface RidgeOpts extends Base {
  /** Width, height of the tallest peak, how far the foot comes forward. */
  w?: number; h?: number; d?: number;
  /** Tall steep `peaks`, or broad low `fells`. */
  kind?: 'peaks' | 'fells';
  /** How many peaks across the width. */
  peaks?: number;
  /** Skyline 0–1 along the width (u 0–1): where the range climbs and falls. */
  top?: (u: number) => number;
  /** [sunny side, shaded side] of the rock, and of the lowest slopes if they are another colour (grass, scree). */
  colors?: readonly number[];
  /** 0–1: how far down from each peak the snow lies; its two tones. */
  snow?: number; snowColors?: readonly number[];
  /** Which side the light comes from: −1 left (default), 1 right. */
  sun?: 1 | -1;
}
/** Pairs of rock colours, sunny and shaded, for `ridge`. */
export const ROCK = {
  blue: [0x7f9fc0, 0x55739c], purple: [0x8a6a8e, 0x5f4568], grey: [0xa79ca4, 0x776b7c], brown: [0xb98a58, 0x855a40], green: [0x84a05a, 0x55733f], dark: [0x5d566c, 0x3b3650], red: [0xa8584c, 0x7a3a42],
} satisfies Record<string, readonly number[]>;
/**
 * Mountains cut in flat planes: from every peak a spur comes down toward us, sunlit on one side and shaded on the
 * other, with a crisp cap of snow. 1.5k triangles; stand several behind each other, with fog between.
 * Origin: the middle of its foot, at the back; the foot reaches `d` forward. Set it a little below your ground.
 */
export function ridge(k: Kit, name: string, o: RidgeOpts = {}): string {
  const { seed = 1, w = 700, kind = 'peaks', sun = -1, snow = 0, snowColors = [0xf7f3ec, 0xb9cbe0] } = o, fells = kind === 'fells', h = o.h ?? w * (fells ? 0.09 : 0.18), d = o.d ?? h * 0.8, n = o.peaks ?? (fells ? 4 : 6), colors = o.colors ?? ROCK.blue, rnd = rng(seed), W = w / n;
  const high = rnd(0.25, 0.75), top = o.top ?? ((u: number) => 0.62 + 0.38 * Math.max(0, 1 - Math.abs(u - high) * 2.6)), sky: P2[] = [], X = (u: number) => (u - 0.5) * w;
  // Uneven widths, and saddles at all heights: some peaks stand free, others are only a shoulder of their neighbour.
  const cuts = Array.from({ length: n }, () => rnd(0.6, 1.5)), sum = cuts.reduce((p, q) => p + q), low = Array.from({ length: n + 1 }, () => (fells ? rnd(0.62, 0.84) : rnd(0.36, 0.74)));
  // Skyline: a saddle, a lesser tooth, the peak, a notch, and on to the next saddle; down to the ground at both ends.
  for (let i = 0, u = 0; i <= n; i++) {
    const at = (j: number, U: number) => (j % n ? h * top(clamp(U)) * low[j] : h * 0.02), s = at(i, u);
    sky.push([X(u), s]); if (i === n) break;
    const u2 = i === n - 1 ? 1 : u + cuts[i] / sum, m = u + (u2 - u) * rnd(0.32, 0.68), e = at(i + 1, u2), p = Math.max(h * (i ? rnd(0.8, 1.05) : 1) * top(m), s * 1.12, e * 1.12), left = rnd() < 0.5;
    sky.push([X(u + (m - u) * rnd(0.45, 0.65)), s + (p - s) * (left ? rnd(0.62, 0.75) : rnd(0.3, 0.42))], [X(m), p], [X(m + (u2 - m) * rnd(0.35, 0.5)), e + (p - e) * (left ? rnd(0.32, 0.42) : rnd(0.6, 0.74))]);
    u = u2;
  }
  /** From the skyline down: crest, snow line, a break in the slope, foot. Spurs come forward, gullies stay back; on fells the spurs run aslant, so that the shade lies in hollows. */
  const rows = sky.map(([x, y], i): V3[] => {
    const spur = i % 4 === 2 ? 1 : i % 4 === 0 ? 0 : 0.5, zig = (spur === 1 ? 0.12 : 0.05) * W * (rnd() < 0.5 ? -1 : 1), slide = fells && spur === 1 ? -sun * 0.3 * W : 0, out = (0.3 + 0.7 * spur) * d, line = Math.max(y * 0.2, y * (1 - Math.max(0.05, snow || 0.4) * (0.62 + 0.55 * spur + rnd(-0.14, 0.14))));
    return [[x, y, 0], [x + zig * 0.6 + slide * 0.3, line, 0.3 * out], [x - zig + slide * 0.7, line * 0.5, 0.62 * out], [x + zig * 0.5 + slide, -2, (0.75 + 0.25 * spur) * d]];
  });
  const N = 4 * n;
  // Modelled small and scaled up: big flat planes need few points.
  const S = w / 42;
  k.clay(name, { shade: 0.4, turn: -1, ink: 'soft', shadow: false, ...node(o), scale: 1, res: 2, soft: 0.5 }, (c) => c.sheet(facet((u, v) => { const q = rows[Math.round(u * N)][Math.round(v * 3)]; return [q[0] / S, q[1] / S, q[2] / S]; }, N, 3), 0.1, (u, v) => {
    const q = (sun < 0) === (u * n) % 1 < 0.5 ? 0 : 1, r = Math.floor(v * 3);
    return snow && !r ? snowColors[q] : r === 2 && colors.length > 2 ? colors[2 + q] : colors[q];
  }));
  k.data.nodes[k.data.nodes.length - 1].scale = S * (o.scale ?? 1);
  return name;
}

// ================================================================= rock
export interface RockOpts extends Base {
  w?: number; h?: number; d?: number;
  /** [stone, drawn cracks, what grows on or covers the top]. */
  colors?: readonly number[];
}
/** A stone cut by flat planes, [x, y, z] middle and half sizes. One edge comes toward us, so that it always shows a sunny and a shaded side. */
function gem(c: Clay, rnd: ReturnType<typeof rng>, [x, y, z]: V3, [a, b, e]: V3, col: Paint): void {
  const P: number[][] = [], edge = 1.57 + rnd(-0.35, 0.35), add = (t: number, up: number, m: number) => { const X = Math.cos(t), Z = Math.sin(t), l = Math.hypot(X, up, Z), n = [X / l, up / l, Z / l]; P.push([...n, Math.hypot(n[0] * a, n[1] * b, n[2] * e) * m]); };
  // Steep sides below, a second ring of slopes above, turned half a step; a tilted top.
  for (let i = 0; i < 5; i++) { add(edge + ((i + 0.5 + rnd(-0.12, 0.12)) / 5) * 6.2832, rnd(0.15, 0.35), rnd(0.8, 0.92)); if (i % 2 === 0) add(edge + ((i + rnd(-0.2, 0.2)) / 5) * 6.2832, rnd(1, 1.5), rnd(0.74, 0.84)); }
  add(rnd(0, 6), 5, rnd(0.8, 0.92));
  c.shape([x - a * 1.2, y - b, z - e * 1.2, x + a * 1.2, y + b, z + e * 1.2], (X, Y, Z) => { let m = y - b - Y; for (const p of P) m = Math.max(m, (X - x) * p[0] + (Y - y) * p[1] + (Z - z) * p[2] - p[3]); return m; }, col);
}
/** Boulders lying together: a big one and `n` − 1 smaller at its foot. Stands on its origin. w 40. `wet` = colour of a dark band up to that height, `foam` = a white line around it on the water. */
export function boulders(k: Kit, name: string, o: RockOpts & { n?: number; wet?: [height: number, color: number]; foam?: number } = {}): string {
  const { seed = 1, w = 40, h = w * 0.55, d = w * 0.7, n = 3, wet, foam } = o, [stone, , top] = o.colors ?? [0x9a8f98, 0x5a4f62], rnd = rng(seed), P: [V3, V3][] = [[[0, h * 0.18, 0], [w * 0.36, h * 0.82, d * 0.42]]];
  for (let i = 1, s = rnd() < 0.5 ? 1 : -1; i < n; i++, s = -s) { const r = w * rnd(0.13, 0.22) * (i < 3 ? 1.15 : 0.8); P.push([[s * w * rnd(0.3, 0.4), r * 0.2, d * rnd(0.12, 0.45)], [r, r * rnd(0.7, 1), r]]); }
  const paint: Paint = (x, y) => (wet && y < wet[0] + 0.8 * Math.sin(x * 0.4) ? wet[1] : top !== undefined && y > h * 0.62 + h * 0.08 * Math.sin(x * 0.5 + seed) ? top : stone);
  const N = k.clay(name, { turn: 0.45, ...node(o), res: o.res ?? clamp(70 / w, 0.5, 2), soft: 0.5 }, (c) => { for (const [p, r] of P) gem(c, rnd, p, r, paint); c.cut(() => c.box(0, -h, 0, w * 3, h * 2 - 2, w * 3, 0, 0)); });
  if (foam !== undefined) k.clay(`${name}.foam`, { parent: name, ink: false, shadow: false, res: 1 }, (c) => c.sheet((u, v) => {
    const a = u * 6.2832, q = 0.93 + 0.05 * Math.sin(a * 5 + seed) + 0.04 * Math.sin(a * 9);
    let r = 0; for (const [p, s] of P) for (let t = 0; t <= w; t += 0.5) if (((Math.cos(a) * t - p[0]) / s[0]) ** 2 + ((Math.sin(a) * t - p[2]) / s[2]) ** 2 < 1) r = Math.max(r, t);
    return [Math.cos(a) * (r * q + v * 3.2), 0.4, Math.sin(a) * (r * q + v * 3.2)];
  }, 0.3, foam));
  return N;
}
/**
 * A rocky mount, island or sea crag: two or three great masses of different height, each with broken shoulders on one
 * side and a sheer wall on the other; one of them leans. Stands on its origin. h 120, w 170. Colours: [stone, cracks,
 * what grows on ledges and the foot].
 */
export function crag(k: Kit, name: string, o: RockOpts & { /** How many masses, 1–4. */ n?: number; flip?: boolean } = {}): string {
  const { seed = 1, h = 120, w = h * 1.4, d = w * 0.5, n = 3, flip = false } = o, [stone, dark, green] = o.colors ?? [0x8f8494, 0x4b4458], rnd = rng(seed), f = flip ? -1 : 1, res = o.res ?? clamp(60 / h, 0.2, 1.2);
  return k.clay(name, { turn: 0.35, ...node(o), res, soft: 0.5 }, (c) => {
    // [middle, height, half width, which side is broken]: the tall one off centre, the others leaning on it.
    const M = ([[0.1, 1, 0.3, -1], [-0.24, 0.62, 0.27, -1], [0.36, 0.42, 0.2, 1], [-0.42, 0.28, 0.14, 1]] as const).slice(0, n);
    M.forEach(([u, v, q, s], i) => {
      const H = h * v * (i ? rnd(0.85, 1.12) : 1), R = w * q, Z = d * 0.42 * (q / 0.3), x0 = (u + rnd(-0.03, 0.03)) * w, z0 = [0, 0.16, 0.1, 0.24][i] * d, lean = (i ? rnd(-0.06, 0.06) : 0.2 * (rnd() < 0.35 ? -1 : 1)) * H, side = s as number;
      // Going up: at each shoulder the broken side steps in, the sheer side keeps its line.
      const rings: number[][] = [], ring = (y: number, r: number, cx: number) => rings.push([y, r, (Z * r) / R, (x0 + cx + lean * Math.max(0, y / H) ** 1.6) * f, z0 - (Z - (Z * r) / R) * 0.35]);
      let r = R, cx = 0, y = -2, S = i ? 1 + (i % 2) : 2;
      ring(y, r, cx);
      for (let j = 0; j < S; j++) {
        const y1 = H * ((j + 1) / (S + 1)) * rnd(0.86, 1.1), a = r * rnd(0.86, 0.92); cx -= side * (r - a) * 0.4; ring(y1, a, cx);
        const b = a * rnd(0.62, 0.74); cx -= side * (a - b); r = b; y = y1 + H * 0.035; ring(y, r, cx);
      }
      const t = r * rnd(0.4, 0.55); cx -= side * (r - t) * rnd(0.1, 0.5); ring(H * 0.95, t, cx); ring(H, t * 0.45, cx - side * t * 0.3);
      const steps = rings.slice(1, -2).map((p) => p[0]), X = rings[1][3], crack = stroke([[X + R * 0.2 * f, H * 0.62], [X + R * 0.12 * f, H * 0.4], [X + R * 0.24 * f, H * 0.16]], [0, 2.4 / res, 0]), over = h * 0.1 + rnd(0, 0.06) * h;
      c.plate(rings, (x, Y, z) => (green !== undefined && (Y < over + h * 0.03 * Math.sin(x * 0.12 + i) || steps.some((p, j) => j % 2 === 0 && Y > p - 0.4 / res && Y < p + H * 0.035)) ? green : z > z0 && crack(x, Y) ? dark : stone), { n: 5 + (i % 2), turn: rnd(0, 72), r: 0.3 / res });
    });
  });
}
/** Rock to stand on: upright pillars, like the crag under the Tower. Its top is level at y = 0 round the origin and it goes down from there. w 180, d 100, h 90. Colours: stone, darker stone, top. */
export function cliff(k: Kit, name: string, o: RockOpts = {}): string {
  const { seed = 1, w = 180, d = w * 0.55, h = w * 0.5 } = o, [stone, dark, top = stone] = o.colors ?? [0xa9a0aa, 0x7f8ea2], rnd = rng(seed), res = o.res ?? clamp(100 / w, 0.4, 1.2);
  return k.clay(name, { turn: 0.4, ...node(o), res, soft: 0.5 }, (c) => {
    /** An upright block from x0 to x1, its front broken along one edge into a sunny and a shaded face. */
    const block = (x0: number, x1: number, z0: number, z1: number, y1: number, col: number) => {
      const b = Math.min(14, (x1 - x0) * 0.32), at = rnd(0.35, 0.65);
      c.prism([[x0, z0], [x0, z1 - b * rnd(0.8, 1.1)], [x0 + (x1 - x0) * at, z1], [x1, z1 - b * rnd(0.8, 1.1)], [x1, z0]], 'y', -h, y1, top === col ? col : (_x, y) => (y > y1 - 1.6 / res ? top : col));
    };
    // The table you stand on, and pillars before and beside it, broken off at all heights.
    for (let i = 0, x0 = -w * 0.4; i < 3; i++) { const x1 = x0 + w * 0.8 * [0.3, 0.4, 0.3][i]; block(x0, x1 + 1, -d * 0.45, d * (0.3 + 0.06 * (i % 2)), 0, stone); x0 = x1; }
    for (let i = 0, n = 10, x0 = -w * 0.5; i < n; i++) {
      const x1 = x0 + (w / n) * (1 + 0.35 * (i % 2 ? -1 : 1)), side = Math.max(0, Math.abs(x0 + x1) / w - 0.55), Y = -h * clamp((i % 3 ? rnd(0.18, 0.6) : rnd(0.02, 0.12)) + side * 1.1, 0.02, 0.88);
      block(x0, x1 + 1, -d * 0.3, d * (0.5 - side * 0.5 - (i % 2 ? 0.1 : 0) + rnd(-0.02, 0.02)), Y, i % 3 === 1 ? dark : stone); x0 = x1;
    }
  });
}

// ================================================================= ground
/** Something painted on or cut into the ground: colour at (x, z). */
export type Ground = (x: number, z: number, h: number) => number;
/** Broad flat patches of two or three colours and a few short strokes: grass, sand, heath. `size` = size of a patch, `mark` = colour of the strokes, `marks` 0–1 how many. */
export function turf(colors: readonly number[], o: { size?: number; marks?: number; mark?: number; seed?: number } = {}): Ground {
  const { size = 120, marks = 0.2, mark, seed = 0 } = o, [a, b = a, d = a] = colors;
  return (x, z) => {
    if (mark !== undefined) { const cx = Math.floor(x / 30), cz = Math.floor(z / 14), u = x - cx * 30 - 3 - 8 * hash(cz, cx + 3), v = z - cz * 14 - 3 - 6 * hash(cx + 5, cz); if (hash(cx, cz, seed) < marks && u > 0 && u < 3 + 8 * hash(cx, cz + 9) && v > 0 && v < 1.3) return mark; }
    const n = noise(x / size + seed * 7, z / (size * 0.42) + 3) * 0.75 + noise((x / size) * 2.3 + 9, (z / (size * 0.42)) * 2.3 + seed) * 0.25;
    return n > 0.62 ? b : n < 0.33 ? d : a;
  };
}
/** Ploughed land: furrows `every` units apart running away at `angle` degrees (0 = straight away from us), bending a little with the ground. */
export const furrows = (colors: readonly number[], o: { every?: number; angle?: number; bend?: number } = {}): Ground => {
  const { every = 12, angle = 0, bend = 14 } = o, c = Math.cos(angle / 57.3), s = Math.sin(angle / 57.3);
  return (x, z) => { const u = (x * c + z * s + bend * Math.sin((z * c - x * s) / 90)) / every, q = u - Math.floor(u); return q < 0.42 ? colors[1] : colors[0]; };
};
/**
 * A winding line on the ground through [x, z, half width] points: how far (x, z) is outside its edge, negative on it. For paths,
 * streams, shores. `k.land` asks about a million times, so the ground is cut into squares, each of which remembers, from the first
 * time it is asked, the few pieces of the line that can be nearest anywhere in it. The answer is exact, however thin the path.
 */
export function winding(pts: readonly P3[]): (x: number, z: number) => number {
  const n = (pts.length - 1) * 8, Q = Array.from({ length: n + 1 }, (_, i) => curve(pts, (i / n) * (pts.length - 1)));
  const S = Array.from({ length: n }, (_, i) => { const [ax, az, r0] = Q[i], [bx, bz, r1] = Q[i + 1], ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez || 1e-9; return { ax, az, ex, ez, l2, r0, dr: r1 - r0, /** How much its answer can change per unit of ground. */ steep: 1 + Math.abs(r1 - r0) / Math.sqrt(l2) }; });
  type Piece = (typeof S)[number];
  const off = (s: Piece, x: number, z: number) => { const px = x - s.ax, pz = z - s.az; let t = (px * s.ex + pz * s.ez) / s.l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = px - s.ex * t, dz = pz - s.ez * t; return Math.sqrt(dx * dx + dz * dz) - s.r0 - s.dr * t; };
  const size = clamp((S.reduce((a, s) => a + Math.sqrt(s.l2), 0) / n) * 0.6, 6, 20), reach = size * 0.7072, squares = new Map<number, Piece[]>();
  let last = NaN, near: Piece[] = S;
  return (x, z) => {
    const i = Math.floor(x / size), j = Math.floor(z / size), key = i * 1e6 + j;
    if (key !== last) {
      last = key;
      const had = squares.get(key);
      if (had) near = had;
      else {
        const d = S.map((s) => off(s, (i + 0.5) * size, (j + 0.5) * size));
        let best = 1e9; for (let q = 0; q < n; q++) best = Math.min(best, d[q] + S[q].steep * reach);
        squares.set(key, near = S.filter((s, q) => d[q] - s.steep * reach <= best));
      }
    }
    let m = 1e9;
    for (const s of near) { const d = off(s, x, z); if (d < m) m = d; }
    return m;
  };
}
/** Lays a path of one colour along a winding line over other ground, with an edge of a second colour if you like. */
export const withPath = (g: Ground, line: (x: number, z: number) => number, color: number, edge?: number, width = 2): Ground => (x, z, h) => { const d = line(x, z); return d < 0 ? color : edge !== undefined && d < width ? edge : g(x, z, h); };
/** Cuts a river bed into ground: the height falls to `depth` under `level` along the line. Lay `k.water({ y: level, … })` under it all. */
export const riverbed = (height: (x: number, z: number) => number, line: (x: number, z: number) => number, level: number, o: { depth?: number; bank?: number } = {}) => (x: number, z: number): number => {
  const { depth = 5, bank = 12 } = o, d = line(x, z), h = height(x, z);
  return d <= -bank * 0.4 ? level - depth : d < bank ? level - depth + (Math.max(h, level + 1.5) - level + depth) * smooth(-bank * 0.4, bank, d) : h;
};
export interface HillsOpts {
  /** Middle of the strip, at the foot of the hills. */
  at?: V3; w?: number; d?: number; h?: number; seed?: number;
  /** Width of one hill. */
  size?: number;
  /** Height 0–1 along the width, to hold the hills low behind a figure or pile them up at one side. */
  top?: (u: number) => number;
  paint?: Ground | readonly number[];
  /** How dark they are in shade. */
  shade?: number;
}
/** Soft rolling hills: one strip of land, crest behind crest. Returns its height, so that things can stand on it: H(x, z). */
export function hills(k: Kit, o: HillsOpts = {}): (x: number, z: number) => number {
  const { at = [0, 0, -300], w = 1000, d = 220, h = 50, seed = 1, size = 190, top = () => 1, shade = 0.8 } = o, paint = o.paint ?? [0x8fa84e, 0xb0bd5c, 0x6f8c46], g = typeof paint === 'function' ? paint : turf(paint, { size: size * 0.6, seed });
  const H = (x: number, z: number): number => {
    const X = x - at[0], v = (z - at[2]) / d, u = X / size + seed * 5;
    // Three rows of round backs, each row lower and nearer, shifted sideways.
    let m = 0;
    for (let i = 0; i < 3; i++) { const q = noise(u + i * 7.3, seed + i * 3.1), c = -0.42 + i * 0.32, e = (v - c) / 0.34; m = Math.max(m, h * (1 - i * 0.27) * (0.3 + 0.7 * q) * Math.max(0, 1 - e * e)); }
    const e = smooth(0.5, 0.38, Math.abs(X / w)); // sinks away at both ends
    return at[1] + m * top(clamp(X / w + 0.5)) * e - h * 0.25 * (1 - e);
  };
  k.land({ rect: [at[0] - w / 2, at[2] - d / 2, at[0] + w / 2, at[2] + d / 2], cell: Math.max(4, w / 240), texel: Math.max(1, w / 1000), height: H, shade, color: g });
  return H;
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
export const peaks = scene((k) => {
  daySky(k);
  k.light({ dir: [-0.5, 0.6, 0.5], tones: 'day', fog: { color: 0xdfe2d4, near: 700, far: 2300, max: 0.6 } });
  k.land({ rect: [-900, -900, 900, 300], cell: 12, color: turf([0x8fa84e, 0xb0bd5c, 0x6f8c46], { mark: 0x4d6a38 }) });
  ridge(k, 'a', { at: [0, -5, -1300], w: 1700, h: 300, seed: 4, snow: 0.55, colors: ROCK.blue });
  ridge(k, 'b', { at: [-350, -5, -1000], w: 900, h: 130, seed: 9, colors: ROCK.purple });
  ridge(k, 'c', { at: [380, -5, -900], w: 800, h: 70, kind: 'fells', seed: 3, colors: ROCK.green });
  k.world({ eye: [0, 90, 500], at: [0, 110, 0], fit: [330, 250], yaw: 30 });
});
export const rocks = scene((k) => {
  daySky(k);
  k.water({ y: 0, rect: [-900, -900, 900, 300], colors: [0x3f7fa8, 0x5c9dbf, 0xdff0ee], scale: 6 });
  boulders(k, 'a', { at: [-120, 0, 40], w: 60, wet: [5, 0x4c4058], foam: 0xf0f6f2 });
  boulders(k, 'b', { at: [-40, 0, 60], w: 44, seed: 2, colors: [0xa8683c, 0x5a3430], wet: [4, 0x63383a], foam: 0xf0f6f2, n: 4 });
  boulders(k, 'c', { at: [30, 0, 70], w: 30, seed: 3, n: 2, colors: [0xb0a4a2, 0x5a4f62, 0x86a04c] });
  crag(k, 'd', { at: [110, 0, -60], colors: [0x7a8a86, 0x34504a, 0x6a8f5a] });
  crag(k, 'e', { at: [-60, 0, -160], seed: 2, h: 90, colors: [0x8f8494, 0x5a4f66, 0x7f9c4c] });
  k.world({ eye: [0, 90, 500], at: [0, 50, 0], fit: [330, 200], yaw: 30 });
});
export const cliffs = scene((k) => {
  daySky(k);
  cliff(k, 'a', { at: [-105, 90, 0] });
  cliff(k, 'b', { at: [105, 90, 0], seed: 2, colors: [0xb9793c, 0x8a5038, 0xdcae58] });
  cliff(k, 'c', { at: [-105, -30, 40], seed: 5, h: 60, colors: [0xa79ca4, 0x4b4658, 0x86a04c] });
  k.clay('man', { at: [-105, 90, 0] }, (c) => c.plate([[0, 9, 7], [60, 14, 9], [95, 10, 7], [98, 5, 5], [118, 7, 7]], 0xb23a34));
});
export const country = scene((k) => {
  daySky(k);
  k.light({ dir: [-0.5, 0.6, 0.5], tones: 'day', area: { r: 300, at: [0, 0, -50] }, fog: { color: 0xdfe2d4, near: 700, far: 2300, max: 0.6 } });
  const road = winding([[-150, 330, 26], [-110, 200, 20], [-40, 80, 13], [-90, -40, 9], [-140, -140, 6], [-100, -260, 4]]), brook = winding([[60, 330, 40], [120, 210, 28], [70, 90, 20], [130, -40, 13], [90, -150, 9], [130, -300, 6]]);
  const grass = turf([0x8fa84e, 0xb0bd5c, 0x6f8c46], { mark: 0x4d6a38 }), H = riverbed((x, z) => 8 * noise(x / 130, z / 110), brook, 0);
  k.water({ y: 0, rect: [-900, -500, 900, 330], colors: [0x3f8fb4, 0x62aecb, 0xe4f3f0], scale: 5 });
  k.land({ rect: [-700, -500, 700, 330], cell: 6, height: H, color: withPath(withPath(grass, road, 0xe3c173, 0x9d8440), brook, 0xc9a05a, 0x55713a, 5) });
  hills(k, { at: [-330, -4, -330], w: 760, h: 70, paint: furrows([0xb0653e, 0x8f4836], { every: 13, angle: 24 }) });
  hills(k, { at: [320, -4, -420], w: 900, h: 90, seed: 4 });
  boulders(k, 'r', { at: [36, 3, 130], w: 26 });
  ridge(k, 'b', { at: [0, -5, -1000], w: 1500, h: 170, seed: 5, colors: ROCK.blue, snow: 0.4 });
  k.world({ eye: [0, 90, 560], at: [0, 60, 0], fit: [330, 230], yaw: 30 });
});
/** As on the cards: the Fool, the Hermit, Eight of Cups, Two of Swords, the Tower's rock, Knight of Pentacles, Temperance. */
export const asMajor0 = scene((k) => {
  daySky(k); cardView(k); k.tilt(3); k.sky({ stops: [[-1, 0xf4dc4a], [1, 0xf4dc4a]] });
  k.light({ dir: [0.55, 0.7, 0.45], tones: 'day', area: { r: 200, at: [0, 60, 0] } });
  ridge(k, 'far', { at: [40, -10, -260], w: 460, h: 175, d: 90, peaks: 6, seed: 7, snow: 0.8, sun: 1, colors: [0x9cc4e0, 0x6fa3cc], snowColors: [0xfaf6ee, 0xc6dcec], top: (u) => 0.4 + 0.75 * smooth(0.3, 0.95, u) });
  ridge(k, 'low', { at: [-40, -20, -160], w: 340, h: 46, seed: 2, sun: 1, colors: [0x7fb0d6, 0x5a8cba] });
  cliff(k, 'c', { at: [22, 62, 0], w: 190, h: 90, seed: 2, colors: [0xb9793c, 0x8a5038, 0xdcae58] });
});
export const asMajor9 = scene((k) => {
  daySky(k); cardView(k); k.sky({ stops: [[-1, 0x5f8a92], [1, 0x547c86]] });
  ridge(k, 'a', { at: [0, -30, -60], w: 420, h: 66, d: 60, peaks: 5, seed: 3, snow: 1, snowColors: [0xf4f3ee, 0xb4c6d6], colors: [0xb4c6d6, 0x8ba3ba] });
  ridge(k, 'b', { at: [30, -26, 0], w: 300, h: 44, d: 50, peaks: 3, seed: 8, snow: 1, snowColors: [0xf4f3ee, 0xb4c6d6], colors: [0xb4c6d6, 0x8ba3ba], top: () => 1 });
});
export const asCups8 = scene((k) => {
  daySky(k); cardView(k); k.tilt(4); k.sky({ stops: [[-1, 0x5f8a96], [1, 0x557f8c]] });
  k.light({ dir: [-0.5, 0.7, 0.5], tones: 'dusk', area: { r: 240, at: [0, 60, -60] } });
  k.water({ y: 86, rect: [-600, -900, 600, 0], colors: [0x2f5f78, 0x4a86a2, 0xbfe0e4], scale: 6 });
  crag(k, 'a', { at: [-82, 84, -110], w: 190, h: 110, seed: 3, colors: [0x4c6a58, 0x26383a, 0x6da04c] });
  crag(k, 'b', { at: [78, 84, -80], w: 250, h: 150, seed: 6, colors: [0x46614e, 0x22303a, 0x5f8a4c] });
  hills(k, { at: [120, 74, 10], w: 300, d: 120, h: 34, size: 160, seed: 3, paint: [0x6f9a80, 0x87ac86, 0x5a8472] });
  boulders(k, 'r', { at: [88, 100, 30], w: 34, h: 16, seed: 5, colors: [0xd0b878, 0x7a6040] });
  boulders(k, 's', { at: [70, 86, -40], w: 40, h: 14, seed: 6, colors: [0x3a4652, 0x22303a], foam: 0xbfe0e4 });
});
export const asSwords2 = scene((k) => {
  daySky(k); cardView(k); k.tilt(3); k.sky({ stops: [[-1, 0x6b9aa8], [1, 0x5f8e9e]] });
  k.water({ y: 40, rect: [-900, -1500, 900, 40], colors: [0x4f94b4, 0x6cb0c8, 0xe0f0ee], scale: 7 });
  ridge(k, 'isle', { at: [60, 36, -900], w: 1300, h: 44, kind: 'fells', peaks: 5, seed: 5, colors: [0xb58a5c, 0x96687a] });
  boulders(k, 'a', { at: [-66, 40, -200], w: 90, h: 24, d: 50, n: 4, colors: [0xa8683c, 0x5a3430], wet: [5, 0x3a2430], foam: 0xe0f0ee });
  boulders(k, 'b', { at: [100, 40, -300], w: 70, h: 18, d: 40, seed: 4, n: 3, colors: [0xa8683c, 0x5a3430], foam: 0xe0f0ee });
});
export const asTower = scene((k) => {
  daySky(k); cardView(k); k.tilt(2); k.sky({ stops: [[-1, 0x1c1a2c], [1, 0x14121f]] });
  cliff(k, 'c', { at: [2, 78, 0], w: 150, d: 90, h: 100, seed: 4 });
  k.clay('t', { at: [2, 78, -6] }, (c) => c.plate([[0, 38, 30], [200, 30, 24]], 0xb8aeb2, { n: 4, turn: 45 }));
  cloud(k, 'a', { at: [-90, 220, -60], w: 140, h: 70, kind: 'thunder', seed: 3 });
  cloud(k, 'b', { at: [90, 170, -60], w: 140, h: 80, kind: 'thunder', seed: 9, flip: true });
});
export const asPentacles12 = scene((k) => {
  daySky(k); cardView(k); k.tilt(3); k.sky({ stops: [[-1, 0xf2d84a], [1, 0xf2d84a]] });
  k.land({ rect: [-400, -90, 400, 260], color: turf([0x6f9a48, 0x86ac50, 0x55803f], { mark: 0x3c5a34 }), height: (x, z) => 6 + 8 * noise(x / 90, z / 80) });
  hills(k, { at: [60, 0, -160], w: 700, d: 260, h: 62, size: 260, seed: 2, paint: furrows([0xb0584a, 0x8a3c40], { every: 11, angle: 62, bend: 26 }) });
  hills(k, { at: [-60, 0, -330], w: 1000, d: 140, h: 78, seed: 6, paint: [0x7fa64c, 0x97b858, 0x64904a] });
});
export const asMajor14 = scene((k) => {
  daySky(k); cardView(k); k.tilt(4); k.sky({ stops: [[-1, 0xcfc2bd], [1, 0xc9bbb6]] });
  const way = winding([[-60, 60, 15], [-84, 10, 10], [-52, -60, 7], [-70, -130, 5], [-46, -220, 3], [-56, -330, 1.5]]), pool = (x: number, z: number) => 70 + 10 * Math.sin(x / 40) - z;
  k.water({ y: 34, rect: [-500, 40, 500, 300], colors: [0x4f94b4, 0x6cb0c8, 0xe0f0ee], scale: 4 });
  k.land({ rect: [-500, -260, 500, 110], cell: 5, texel: 0.6, height: riverbed((x, z) => 40 + 14 * noise(x / 90 + 2, z / 70) + smooth(20, -260, z) * 70, pool, 34), color: withPath(turf([0x6f9a48, 0x8fb254, 0x55803f], { mark: 0x3c5a34 }), way, 0xd2a860, 0x55803f) });
  hills(k, { at: [0, 90, -330], w: 760, d: 200, h: 70, seed: 3, paint: withPath(turf([0x5f8c48, 0x7fa650, 0x4a7440]), way, 0xd2a860) });
  ridge(k, 'm', { at: [-60, 110, -520], w: 640, h: 110, seed: 4, colors: [0x7fb4d4, 0x5a90b8] });
  boulders(k, 'r', { at: [-66, 38, 62], w: 30, h: 13, colors: [0xc8b088, 0x6a5040] }); boulders(k, 's', { at: [-34, 37, 66], w: 20, h: 9, seed: 3 });
});
