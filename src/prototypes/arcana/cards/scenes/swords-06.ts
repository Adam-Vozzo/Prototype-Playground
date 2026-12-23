/**
 * Six of Swords. A ferryman poles a woman and a child across. One stroke takes them out of the rough water;
 * for as long as the glide lasts the river lies still, and the child leans on her. Then the next rough patch comes.
 */
import { facet, type Clay, type P2, type V3 } from '../../engine/clay';
import { hash, mix } from '../../engine/color';
import { bump, defineScene, ease, held, keys, onCard, wave, type Kit } from '../../engine/kit';
import { lay, level, person, POSES, reach, spot, strike, type Place, type Pose } from '../../models/people';
import { sword } from '../../models/regalia';

const LOOP = 12, DRAWINGS = 96, TILT = 3, RAD = Math.PI / 180;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, 366, TILT);
/** Every line of Smith's hull runs to one point on the horizon, right of the card: this is that heading. */
const YAW = 61.8, HEAD: P2 = [Math.cos(YAW * RAD), -Math.sin(YAW * RAD)], WATER = 14.5, MIDDLE: V3 = [25, WATER, -86];
/** A place in the boat: forward from its middle, to its right, above the water. */
const aboard = (f: number, r: number, y: number): V3 => [MIDDLE[0] + f * HEAD[0] - r * HEAD[1], WATER + y, MIDDLE[2] + f * HEAD[1] + r * HEAD[0]];
const SEA = 0xa9d5e4, INK = 0x2c2430, ORANGE = 0xd9813c, RED = 0xc4482f, PLANK = 0xe29a4e, SLATE = 0x64859a, YELLOW = 0xdcbc52, RUST = 0xd2733a;

const MAN: Place = { at: [-56, 42, 59], rot: [0, 166, 0], scale: 1.85 };
// ================================================================= the pole
const FOOT = at(27.5, -11, 82), TOP = at(-58, 322, -28);
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], size = (a: V3) => Math.hypot(...a);
const LONG = size(sub(TOP, FOOT)), PERIOD = 700, ROUGH = 290;
const inBoat = (p: V3): V3 => { const x = p[0] - MIDDLE[0], z = p[2] - MIDDLE[2]; return [x * HEAD[0] + z * HEAD[1], -x * HEAD[1] + z * HEAD[0], p[1] - WATER]; };
/** How far the water has slipped back past the boat. The stroke gives it speed, then it glides. */
const slip = (t: number): number => {
  const K = [[0, 0, 600], [0.14, 95, 800], [0.4, 325, 800], [0.8, 595, 520], [1, 700, 600]]; let i = 0;
  while (i < K.length - 2 && K[i + 1][0] < t) i++;
  const [t0, a, m] = K[i], [t1, b, n] = K[i + 1], d = t1 - t0, u = (t - t0) / d;
  return a * (1 + 2 * u) * (1 - u) ** 2 + m * d * u * (1 - u) ** 2 + b * u * u * (3 - 2 * u) + n * d * u * u * (u - 1);
};
/** Foot of the pole in the boat's own measure, from where it stands on the card; and the way from its foot to its top. */
const F0 = inBoat(FOOT), UP0 = inBoat([MIDDLE[0] + TOP[0] - FOOT[0], WATER + TOP[1] - FOOT[1], MIDDLE[2] + TOP[2] - FOOT[2]]).map((v) => v / LONG);
/** Time · foot: forward, right, up · lean of the pole: forward, right · grips · body: bow, turn, bend to the right · head · hips: forward, up. */
const STROKE: readonly (readonly number[])[] = [
  [0, 0, 0, 0, UP0[0], UP0[1], 0.875, 0.36, 23, 0, 17, 26, 8, 0, 0],
  [0.14, -95, 20, 0, UP0[0] + 0.2, UP0[1] + 0.12, 0.7, 0.48, 30, -20, 10, 16, 2, 9, -5],
  [0.23, -100, 22, 12, UP0[0] + 0.22, UP0[1] + 0.12, 0.68, 0.48, 28, -22, 8, 20, 4, 9, -4],
  [0.36, 24, -2, 34, -0.04, -0.3, 0.68, 0.37, 6, -24, 3, 12, 2, -4, 7],
  [0.6, 30, -2, 38, -0.05, -0.29, 0.68, 0.37, 4, -24, 2, 4, 0, -4, 7],
  [0.73, 96, -14, 60, -0.2, -0.36, 0.62, 0.38, 16, -20, 10, 14, 4, 6, 5],
  [0.8, 105, 0, 0, -0.14, -0.33, 0.76, 0.42, 24, -12, 16, 20, 6, 10, -1],
];
/** Which way his elbows point, so that neither ever turns over between two drawings. */
const ELBOW_L = [[0, -0.9, -0.4, -0.5], [0.06, -0.9, 0.3, -0.35], [0.16, -0.9, 0.3, 0.25], [0.26, -0.9, 0.2, 0.2], [0.4, -0.9, -0.6, -0.5]], ELBOW_R = [[0, 0.8, -0.8, 0.1], [0.2, 0.8, -0.8, 0.1], [0.27, 0.9, 0.35, -0.1], [0.34, 0.9, 0.35, 0.3], [0.44, 0.8, -0.8, 0.1]];
interface Stroke { foot: V3; up: V3; pose: Pose; place: V3; /** Where it goes into the water. */ dip: V3 }
const strokes = new Map<number, Stroke>();
/** He at one moment: both hands on the pole, wherever it is. */
function stroke(t: number): Stroke {
  const key = Math.round(t * DRAWINGS), known = strokes.get(key);
  if (known) return known;
  const [f, rt, y, lf, lr, gl, gr, bow, turn, bend, nod, tip, go, high] = keys(t, STROKE);
  // While it stands on the bottom, the foot goes with the water.
  const df = t <= 0.14 ? -slip(t) : t >= 0.8 ? PERIOD - slip(t) : f, h = Math.sqrt(1 - lf * lf - lr * lr);
  const foot = aboard(F0[0] + df, F0[1] + rt, F0[2] + y), tip0 = aboard(lf, lr, h), up: V3 = [tip0[0] - MIDDLE[0], tip0[1] - WATER, tip0[2] - MIDDLE[2]], on = (g: number): V3 => [foot[0] + up[0] * g * LONG, foot[1] + up[1] * g * LONG, foot[2] + up[2] * g * LONG];
  const place: V3 = [MAN.at![0] + go * HEAD[0], MAN.at![1] + high, MAN.at![2] + go * HEAD[1]], man = { ...MAN, at: place };
  let pose: Pose = { ...POSES.stride, body: [bow, turn, bend], head: [nod, 0, tip] };
  // Both soles lie flat on their boards, toes to the bow.
  for (const [f, shin, to, toe] of [['footL', 'shinL', aboard(-213, 2, 38.5), 118], ['footR', 'shinR', aboard(-139, -22, 33.5), 124]] as const)
    for (let i = 0; i < 3; i++) { pose = reach(pose, man, f, to, { point: [0, -4, 0] }); pose = { ...pose, [f]: level('m', pose, man, shin, [0, 0, 0], [0, toe, 0]).rot }; }
  for (const [hand, arm, g, bend] of [['handL', 'armL', gl, keys(t, ELBOW_L) as unknown as V3], ['handR', 'armR', gr, keys(t, ELBOW_R) as unknown as V3]] as const) {
    const from = spot(pose, man, arm); let best = g, miss = 1e9;
    for (let d = -0.3; d <= 0.3; d += 0.01) { const q = size(sub(on(g + d), from)), m = Math.max(0, q - 72, 26 - q) * 10 + Math.abs(d) * 100; if (m < miss) { miss = m; best = g + d; } }
    pose = reach(pose, man, hand, on(best), { grip: up, bend });
  }
  const g = (WATER + 1.6 - foot[1]) / up[1], made = { foot, up, pose, place, dip: [foot[0] + up[0] * g, WATER + 1.6, foot[2] + up[2] * g] as V3 };
  strokes.set(key, made);
  return made;
}
const PRINT = stroke(0);
/** The drawing in which the end of the pole meets the water, and where. The rings stay there. */
const TAIL = 46, DIVE = (() => { let i = Math.round(0.73 * DRAWINGS); while (stroke(i / DRAWINGS).foot[1] - TAIL * stroke(i / DRAWINGS).up[1] > WATER) i++; return i / DRAWINGS; })(), HIT = stroke(DIVE).dip;

/** Smith's strokes on his back, each thick where it starts: one fold from the armpit, two on the spine, three on the right flank. */
const HATCH: readonly (readonly number[])[] = [[-7.6, 16.6, -2.2, 8, 0.7], [-0.6, 14.2, 3.8, 11.4, 0.6], [-0.8, 10.6, 3.6, 7.8, 0.6], [-10, 12.8, -6.4, 11.4, 0.75], [-10, 10.3, -6, 9, 0.75], [-10, 7.9, -5.4, 6.7, 0.75]];
const NET = 0xa9572c, DEEP = 0x7a3a26;
const coat = (x: number, y: number, z: number): number => {
  if (z < 0) for (const [x0, y0, x1, y1, w] of HATCH) { const dx = x1 - x0, dy = y1 - y0, s = ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy); if (s > -0.06 && s < 1 && Math.hypot(x - x0 - dx * s, y - y0 - dy * s) < w * (1 - Math.max(0, s)) ** 0.6 + 0.12) return DEEP; }
  return ORANGE;
};
/** The checked cloth over his shoulders: a net of lines, darkest on the right shoulder as on the card. */
const net = (s: number, y: number, dark: boolean) => { const f = (v: number) => v - Math.floor(v); return f(s / 3.7) < 0.29 || f(y / 3.7) < 0.29 ? (dark ? DEEP : NET) : ORANGE; };
/** A torn hem: teeth of uneven length. */
const torn = (u: number, n: number, seed: number) => { const q = u * n, i = Math.floor(q), f = q - i, h = (j: number) => (j & 1 ? 1 : 0) * (1 + 1.5 * hash(j, seed)); return h(i) + (h(i + 1) - h(i)) * f; };
function yoke(k: Kit): void {
  // Neck, shoulders, down the back: height, half width, half depth. It stands clear of the coat, so its edge is drawn.
  const R = [[33.2, 5.4, 5], [31.4, 9, 6.6], [28.4, 11.8, 7.7], [24, 12.6, 8.8], [19, 12.5, 9.5], [12, 11.6, 9.3]], ring = (y: number) => { let i = 0; while (i < R.length - 2 && R[i + 1][0] > y) i++; const t = (R[i][0] - y) / (R[i][0] - R[i + 1][0]); return [1, 2].map((j) => R[i][j] + (R[i + 1][j] - R[i][j]) * t); };
  const turn = (u: number) => (1 - 2 * u) * 1.9, low = (u: number, v: number) => 33.2 + (21.6 - 6.4 * u - torn(u, 17, 3) - 33.2) * v;
  k.clay('yoke', { parent: 'm.body', group: 'yoke', res: 2.3 }, (c) => c.sheet((u, v) => {
    const y = low(u, v), [a, b] = ring(y), q = turn(u);
    return [Math.sin(q) * a, y, 0.3 - Math.cos(q) * b];
  }, 0.8, (u, v) => net(turn(u) * 11.5 + 0.6, low(u, v) + u * 4, u > 0.6)));
  for (const s of ['L', 'R']) k.clay(`cap${s}`, { parent: `m.arm${s}`, group: 'yoke', res: 2.3 }, (c) => {
    c.limb([0, 1.5, 0], [0, -5, 0], 6.4, 5.8, (x, y, z) => net(Math.atan2(x, z) * 6.4, y, s === 'R'));
    c.sheet((u, v) => { const a = u * Math.PI * 2, w = 6.1 + 0.8 * v; return [Math.sin(a) * w, -3 - v * (4.6 + torn(u, 14, s === 'R' ? 5 : 8)), Math.cos(a) * w]; }, 0.8, (u, v) => net(u * Math.PI * 2 * 6.4, -3 - v * 6, s === 'R'));
  });
}

/** Pommels on the card, and how deep they stand. */
const SWORDS = [[8, 223, -150], [32, 229, -180], [60, 242, -236], [70, 256, -262], [84, 261, -290], [98.5, 256, -284]] as const;

const near = (p: P2, L: readonly P2[], w: number) => {
  for (let i = 0; i < L.length - 1; i++) {
    const [a, b] = [L[i], L[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
    if (Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t) < w) return true;
  }
  return false;
};
/** The rings, drawing by drawing: radius, half their line, how many pieces. */
const RINGS = [[13, 2.6, 4], [24, 2.6, 4], [35, 2.4, 5], [46, 2.1, 5], [56, 1.8, 6], [65, 1.5, 7]] as const;
/** Where a scene point shows on the card. */
const S = Math.sin(TILT * RAD), C = Math.cos(TILT * RAD);
const seen = (x: number, y: number, z: number): P2 => { const Y = y - 183, q = 760 / (760 - z * C - Y * S); return [x * q, 183 + (Y * C - z * S) * q]; };
/** A thin sheet of n × m flat squares, one colour each. */
const sheet = (c: Clay, f: (u: number, v: number) => V3, n: number, m: number, col: number | ((i: number, j: number) => number)) =>
  c.sheet(Object.assign(f, { grid: [n, m] as const, exact: true }), 1e-7, typeof col === 'number' ? col : (u, v) => col(Math.floor(u * n), Math.floor(v * m)));

// ================================================================= the boat, forward along +x, its right side toward +z
const STERN = -262, BOW = 440, clamp = (v: number) => Math.max(0, Math.min(1, v));
const half = (f: number) => 50 + 13 * clamp((f - STERN) / 130) ** 0.7 - 46 * clamp((f - 150) / (BOW - 150)) ** 1.9, rail = (f: number) => 38 + 44 * clamp((f - 120) / (BOW - 120)) ** 1.8;
function boat(k: Kit): void {
  k.pivot('hull', { parent: 'ride', rot: [0, YAW, 0], group: 'boat' });
  const F = (u: number) => STERN + (BOW - STERN) * u, N = 22;
  k.clay('hull.shell', { parent: 'hull', group: 'boat', res: 1, turn: 0.05 }, (c) => {
    for (const s of [1, -1]) {
      const row = [-6, 0.16, 0.62, 0.7, 1], side = (u: number, v: number): V3 => { const f = F(u), h = Math.min(3, Math.floor(v * 4)), low = h ? rail(f) * row[h] : -6, y = low + (rail(f) * row[h + 1] - low) * (v * 4 - h); return [f + (u > 0.97 ? y * 0.16 : 0), y, s * half(f) * (0.86 + 0.14 * clamp(y / rail(f)))]; };
      sheet(c, side, N, 4, (_i, j) => [0x6e2630, RED, 0x7a2a2c, mix(RED, PLANK, 0.25)][j]);
      // Nail heads and strokes under the rail, thinning toward the bow.
      for (let i = 0; i < 40; i++) { const u = 0.02 + i * 0.021, a = side(u, 0.5), h = 5 + 5 * hash(i, 3), z = a[2] + s * 0.4; if (hash(i, 8) < 0.8) sheet(c, (p, q) => [a[0] + p * 2.2, a[1] - 1 - q * h, z], 1, 1, 0x7a2a2c); }
      const inn = (u: number) => half(F(u)) - 6;
      sheet(c, (u, v) => [F(u), rail(F(u)), s * (v ? inn(u) : half(F(u)))], N, 1, PLANK);
      sheet(c, (u, v) => [F(u), rail(F(u)) + (12 - rail(F(u))) * v, s * inn(u) * (1 - 0.08 * v)], N, 2, (_i, j) => (j ? 0x3a1f28 : 0x6b2b2c));
    }
    sheet(c, (u, v) => { const s = u * 2 - 1, y = -6 + (rail(STERN) + 6) * v; return [STERN - 0.2, y, s * half(STERN) * (0.86 + 0.14 * v)]; }, 1, 2, (_i, j) => (j ? RED : 0x8c3230));
    sheet(c, (u, v) => [BOW + 13 * v, -6 + (rail(BOW) + 6) * v, (u * 2 - 1) * half(BOW)], 1, 1, RED);
  });
  k.clay('hull.floor', { parent: 'hull', group: 'boat', res: 1, turn: 0.05 }, (c) => {
    sheet(c, (u, v) => [F(u), 9, (v * 2 - 1) * (half(F(u)) - 7)], 12, 1, 0x3a1f28);
    for (let j = 0; j < 5; j++) sheet(c, (u, v) => { const f = -200 + 560 * u, w = (half(f) - 9) * 2; return [f, 11, -w / 2 + (w * (j + 0.05 + v * 0.88)) / 5]; }, 8, 1, mix(PLANK, 0x9a4a34, 0.42));
    const board = (f0: number, f1: number, y: number) => {
      const w = (f: number) => half(f) - 6;
      sheet(c, (u, v) => { const f = f0 + (f1 - f0) * u; return [f, y, (v * 2 - 1) * w(f)]; }, 1, 1, PLANK);
      for (const f of [f0, f1]) sheet(c, (u, v) => [f, y - 6 * v, (u * 2 - 1) * w(f)], 1, 1, 0x8c3a2c);
      for (const q of [-0.36, 0.3]) sheet(c, (u, v) => [f0 + 4 + (f1 - f0 - 10) * u, y + 0.3, q * w(f0) + v * 1.4], 1, 1, 0xb4613a);
    };
    board(STERN + 3, -186, 37); board(-156, -124, 32); board(-96, -56, 32); board(150, 186, 32);
  });
}

// ================================================================= the two who are carried
const CLOAK: readonly (readonly P2[])[] = [[[13, 110], [16, 117], [22, 121]], [[24, 118], [27, 128], [32, 135], [38, 139]], [[27, 117], [30, 126], [34, 132]], [[28, 60], [36, 63], [44, 71], [50, 82], [52, 92], [51, 100]], [[41, 66], [45, 74]], [[35, 122.5], [40, 124], [45, 122], [49, 119]], [[44, 124], [46, 131]], [[47, 124], [48.4, 130]], [[54, 90], [56, 78]], [[60, 74], [57, 66]]];
/** Orange on the left, yellow where the light comes through. */
const seam = (y: number) => { const L = [[40, 8], [50, 12], [62, 17], [78, 20], [92, 24], [104, 29], [114, 36], [124, 41], [150, 40]]; let i = 0; while (i < L.length - 2 && L[i + 1][0] < y) i++; return L[i][1] + ((L[i + 1][1] - L[i][1]) * (y - L[i][0])) / (L[i + 1][0] - L[i][0]); };
/** A shape wound from rings read off the card: height, left edge, right edge, half its depth, how far its middle leans away. */
const wound = (c: Clay, z: number, R: readonly (readonly number[])[], col: (x: number, y: number, z: number) => number) => c.plate(R.map(([y, a, b, d, off = 0]) => { const p = at(a, y, z + off), q = at(b, y, z + off); return [p[1], (q[0] - p[0]) / 2, d, (p[0] + q[0]) / 2, z + off]; }), col);

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-1, SEA], [-0.001, SEA], [0.001, 0xe2d8d2], [0.5, 0xc6c6ce]] });
    k.light({ dir: [0.5, 0.72, 0.5], ink: 0.92, area: { r: 340, at: [30, 80, -60] } });
    k.world({ eye: [0, 222, 760], at: [0, 178, 0], fit: [208, 366], yaw: 14, pitch: [6, 8] });
    k.water({ y: WATER, rect: [-3600, -4200, 3600, 700], colors: [SEA, 0xb6dde8, 0xeaf5f3], scale: 9, swell: 0.4, shine: 0.05, flow: [-1.2, 1] });

    // The far shore: low hills, a few round trees.
    k.clay('shore', { group: 'shore', res: 0.1, shadow: false, turn: -1 }, (c) => {
      const Z = -3200, hill = (x0: number, x1: number, h: number) => sheet(c, (u, v) => at(x0 + (x1 - x0) * u, 222.4 + h * Math.sin(u * Math.PI) ** 0.8 * v, Z), 14, 1, 0xa3c1cd);
      hill(-175, -42, 9); hill(2, 160, 16); hill(-390, -210, 13); hill(200, 460, 15);
      const tree = (x: number, y: number, h: number, w: number, n: number) => {
        for (const d of n > 1 ? [-0.28, 0.24] : [0]) { const a = at(x + d * w, y, Z + 6), b = at(x + d * w, y + h * 0.6, Z + 6); sheet(c, (u, v) => [a[0] + (u - 0.5) * 9, a[1] + (b[1] - a[1]) * v, a[2]], 1, 1, 0x3c4f60); }
        const puff = (u: number, v: number, q: number) => { const [px, py, pz] = at(x + u * w, y + h * v, Z + 12); c.ball(px, py, pz, [q * 5.2, q * 4.6, 14], 0x8fb2c1); };
        if (n === 1) puff(0, 0.7, w * 0.5); else { for (let i = 0; i < n; i++) puff((i + 0.5) / n - 0.5, 0.62 + 0.24 * Math.sin(((i + 0.5) / n) * Math.PI), (w / n) * 0.72); puff(0, 0.62, w * 0.26); }
      };
      tree(-88, 230, 16, 19, 4); tree(-72, 229, 6, 4, 1); tree(12.5, 226, 9, 6, 1); tree(25, 230, 21, 18, 4); tree(35, 233, 10, 5, 1); tree(53, 236, 11, 15, 3); tree(-150, 227, 14, 18, 3); tree(-300, 234, 15, 20, 4); tree(260, 232, 18, 22, 4); tree(300, 236, 10, 8, 1);
    });
    // A few strokes of wind under it.
    k.clay('dashes', { group: 'dashes', ink: false, shadow: false, turn: -1, res: 0.2 }, (c) => { for (let i = 0; i < 46; i++) { const row = i % 4, x = -420 + 860 * hash(i, 2), w = 7 + 16 * hash(i, 4), y = 220.4 - row * 2.6, Z = -2400; sheet(c, (u, v) => at(x + w * u, y - 0.7 * v, Z), 1, 1, 0x5f94ac); } });

    k.pivot('ride', { at: MIDDLE }); k.pivot('o', { parent: 'ride', at: [-MIDDLE[0], -MIDDLE[1], -MIDDLE[2]] });
    boat(k);
    SWORDS.forEach(([x, y, z], i) => { const p = at(x, y, z); sword(k, `s${i}`, { kind: 'plain', size: 1.62, long: i < 2 ? 112 : 150, steel: 0x8ccbe0, grip: 0x7fb2ca, shade: 0.45, shadow: false, parent: 'o', at: [p[0], p[1] - 13, p[2]], rot: [180, 0, 0], group: `s${i}` }); });
    person(k, 'm', PRINT.pose, {
      ...MAN, parent: 'o', group: 'm', hair: { style: 'curls', color: 0x2c2028 }, top: { color: ORANGE, sleeves: 'tight', sleeve: SLATE, paint: coat },
      legs: { color: 0x86a45a, shoe: 'cuffed', shoeColor: 0x6b3a30, sole: 0x4e2a28 }, hands: { L: 'fist', R: 'fist' },
    });
    // A strip of his belt over the skirt's gathers.
    k.clay('belt', { parent: 'm.hips', group: 'm', res: 2 }, (c) => c.plate([[1.4, 10.4, 9.2], [5.6, 10, 8.8]], INK, { n: 12 }));
    // The skirt of his tunic in stiff pleats.
    k.clay('skirt', { parent: 'm.hips', group: 'm', res: 2, turn: 0.05 }, (c) => c.sheet(facet((u, v) => {
      const i = Math.round(u * 36), g = i % 3, a = (i / 36) * Math.PI * 2, R = [[3.6, 9, 7.6], [0, 10.8, 9.8], [-9, 12.4, 12.2], [-22, 13.8, 14.4]][Math.round(v * 3)], k2 = 1 + (g === 2 ? -0.1 : 0.03) * (0.3 + v);
      return [Math.sin(a) * R[1] * k2 + 2.8 * v, R[0], Math.cos(a) * R[2] * k2 - 4.2 * v];
    }, 36, 3), 0.7, (u, v, s) => (s > 0 ? 0x7a3a26 : Math.floor(u * 36) % 3 === 1 && v > 0.2 ? 0xa9572c : ORANGE)));
    // Slim thighs that begin under the skirt.
    for (const s of ['L', 'R']) k.clay(`thigh${s}`, { parent: `m.leg${s}`, group: 'm', res: 2 }, (c) => c.limb([0, -8, 0], [0, -29, 0.3], 4.9, 3.7, 0x86a45a));
    yoke(k);
    k.clay('pole', { parent: 'o', at: PRINT.foot, rot: lay(PRINT.up, [0, 0, 1]), group: 'pole', res: 0.8 }, (c) => c.limb([0, -TAIL, 0], [0, LONG, 0], 3.2, 3.6, INK));

    // She and the child, each able to lean from where they sit.
    const base = (n: string, p: V3) => { k.pivot(n, { parent: 'o', at: p }); return k.pivot(`${n}.o`, { parent: n, at: [-p[0], -p[1], -p[2]] }); };
    const cloth = (x: number, y: number, z: number) => { const p = seen(x, y, z); return CLOAK.some((l) => near(p, l, 0.8)) ? 0x7c3a34 : p[0] < seam(p[1]) ? RUST : YELLOW; };
    k.clay('woman', { parent: base('w', at(32, 48, -92)), group: 'w', res: 1 }, (c) => wound(c, -92, [[44, 0, 64, 26], [54, -3, 66, 28], [62, -2, 65, 28], [70, -1, 61, 27], [80, 0.5, 56, 25], [96, 3, 53, 23], [108, 7, 52, 21], [116, 11, 51, 18], [121, 18, 47, 12, -2]], cloth));
    k.clay('hood', { parent: base('h', at(34, 112, -94)), group: 'w', res: 1 }, (c) => wound(c, -92, [[110, 14, 48, 14], [116, 12, 51, 18.6], [121, 15, 50.5, 17.6, -2], [127, 19, 51, 17, -4], [133, 23.5, 50.5, 15.5, -5], [138, 27.5, 47.5, 12, -5], [141, 31, 44, 8, -5], [143, 34.5, 41, 3, -5]], cloth));
    k.clay('child', { parent: base('kid', at(-11, 47, -76)), group: 'child', res: 1.2 }, (c) => {
      const lines: readonly (readonly P2[])[] = [[[-15, 86], [-11, 89], [-6, 90]], [[-14, 70], [-9, 70.5], [-4, 68]], [[-19, 66], [-14, 66]], [[-19, 64], [-18, 56], [-14, 49]], [[-21, 84], [-22, 72]]];
      wound(c, -74, [[46, -23, 0, 14], [58, -24.5, 1, 16], [70, -23, 1, 15], [82, -20, 0, 13], [89, -15.5, -1, 10], [93, -11, -3, 6]], (x, y, z) => (lines.some((l) => near(seen(x, y, z), l, 0.8)) ? 0x34505f : SLATE));
      const [x, y, z] = at(-6.5, 100, -76); c.ball(x, y - 5, z - 1, [6.4, 6, 6], 0xe8b088);
      c.shape([x - 10, y - 8, z - 10, x + 10, y + 11, z + 10], (X, Y, Z) => Math.max((Math.hypot((X - x) / 8.6, (Y - y) / 9.6, (Z - z) / 9) - 1) * 8, y - 4.5 + 1.2 * Math.sin(X * 1.3) - Y), (X) => (Math.abs(((X - x) % 4.6) - 1) < 0.5 ? 0x5a3024 : 0x7e4830));
    });
    // The hull in the water: flat dashes, level with the picture, shorter and paler the farther out.
    k.clay('mirror', { parent: 'hull', group: 'boat', ink: false, shadow: false, turn: -1, shade: 0, res: 1 }, (c) => {
      const X: P2 = [Math.cos(YAW * RAD), Math.sin(YAW * RAD)], dash = (f: number, r: number, len: number, w: number, m: number) => sheet(c, (u, v) => { const x = len * u, z = (v * 2 - 1) * w * Math.sin(Math.PI * u) ** 0.35; return [f + x * X[0] - z * X[1], 0.7, r + x * X[1] + z * X[0]]; }, 6, 1, mix(0xa8625a, SEA, m));
      for (let i = 0; i < 38; i++) { const f = -250 + i * 14.5, r = half(f) * 0.9, l = 13 + 17 * hash(i, 21); dash(f, r, l, 2.9, 0.34); if (i % 3) dash(f + 5, r + l + 3 + 6 * hash(i, 22), 7 + 9 * hash(i, 23), 2.2, 0.6); }
    });
    // Long bars of cloud, over and beside the card.
    k.clay('clouds', { group: 'clouds', ink: false, shadow: false, turn: -1, res: 0.1 }, (c) => {
      for (const [x, y, w, h] of [[-60, 392, 190, 9], [70, 408, 220, 7], [10, 424, 160, 10], [-250, 330, 170, 8], [-210, 342, 120, 7], [270, 306, 190, 8], [230, 318, 110, 6], [330, 372, 200, 9], [-330, 396, 180, 9]]) sheet(c, (u, v) => { const e = Math.sin(Math.PI * u) ** 0.35; return at(x + w * (u - 0.5) + (v - 0.5) * 14, y + h * (v - 0.5) * e + 1.2 * Math.sin(u * 9 + x), -3150); }, 18, 1, 0xeee7e1);
    });
    waves(k);
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), S = stroke(t), a = lay(PRINT.up, [0, 0, 1]), b = lay(S.up, [0, 0, 1]);
    r.show('m.legL.s', false); r.show('m.legR.s', false);
    strike(r, 'm', PRINT.pose, S.pose); r.move('m', S.place[0] - PRINT.place[0], S.place[1] - PRINT.place[1], S.place[2] - PRINT.place[2]);
    r.move('pole', S.foot[0] - PRINT.foot[0], S.foot[1] - PRINT.foot[1], S.foot[2] - PRINT.foot[2]); r.turn('pole', b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    // The rough water slips astern; then there is only the glide.
    const s = slip(time), rough = 1 - bump(time, 0.02, 0.98) ** 0.6;
    r.move('sea', -s * HEAD[0], 0, -s * HEAD[1]);
    r.turn('ride', 0.5 * rough * wave(time, 5), 0, 0.7 * rough * wave(time, 4, 0.1)); const go = 4 * keys(time, [[0, 0], [0.2, 1], [0.62, 0.2], [0.8, -0.6]])[0]; r.move('ride', go * HEAD[0], 1.2 * rough * wave(time, 4, 0.3) - 0.4, go * HEAD[1]);
const next = ease((t - 0.42) / 0.42); r.show('sea.1', next > 0); r.show('ink.1', next > 0.4); r.scale('next', Math.max(0.01, next));
    r.move('in', S.dip[0] - PRINT.dip[0], 0, S.dip[2] - PRINT.dip[2]);
    r.show('wake', t > 0.24 && t < 0.66);
    // The splash belongs to the water: the boat leaves it behind.
    const n = Math.round((((t - DIVE) % 1) + 1) % 1 * DRAWINGS), left = ((slip(time) - slip(DIVE)) % PERIOD + PERIOD) % PERIOD, on = Math.min(RINGS.length - 1, Math.floor(n / 3.5));
    r.move('hit', -left * HEAD[0], 0, -left * HEAD[1]);
    for (let i = 0; i < 4; i++) r.show(`crown${i}`, [0, 1, 1, 2, 2, 3, 3][n] === i);
    RINGS.forEach((_, i) => { r.show(`ring${i}`, i === on && n >= 1 && n < 21); r.scale(`ring${i}`, 1 + 0.06 * (n - i * 3.5)); });
    for (let i = 0; i < 9; i++) { const q = (n - 1 - (i % 3)) / (5 + 3 * hash(i, 5)), a = i * 0.698 + 0.4, l = 16 + 26 * hash(i, 6); r.show(`drop${i}`, q > 0 && q < 1); r.move(`drop${i}`, Math.cos(a) * l * q, 4 + (120 + 100 * hash(i, 7)) * q * (1 - q), Math.sin(a) * l * q); }
    // In the calm the child leans on her, and she bends to it.
    const [lean] = keys(t, [[0, 0], [0.34, 0], [0.44, 1], [0.7, 1], [0.86, 0]]), [bent] = keys(t, [[0, 0], [0.42, 0], [0.54, 1], [0.72, 1], [0.92, 0]]);
    r.turn('kid', 0, 0, -9 * lean); r.turn('h', 0, 0, 9 * bent); r.turn('w', 0, 0, 1.6 * bent + 0.5 * rough * wave(t, 4, 0.15));
  },
  audio: { layers: [{ type: 'stream', gain: 0.3 }, { type: 'breeze', gain: 0.1 }], events: [{ type: 'creak', gain: 0.33, at: [0.05, 0.86] }, { type: 'splash', gain: 0.34, at: DIVE }, { type: 'splash', gain: 0.19, at: 0.27 }] },
});

// ================================================================= rough water, in bands: wind on the river
function waves(k: Kit): void {
  k.pivot('sea', { at: MIDDLE, rot: [0, YAW, 0] });
  const opts = { group: 'sea', ink: false, shadow: false, turn: -1, shade: 0.5, res: 0.5 } as const;
  const rough = (c: Clay, part: 0 | 1) => {
    // Wave behind wave: a dark line, a slate back, a pale face, every edge its own slow curve. They thin out to streaks at both ends.
    const edge = (i: number, f: number) => 68 * 1.036 ** i + 9.4 * (1.036 ** i - 1) / 0.036 + (Math.sin(f / 19 + i * 1.1) * 5 + Math.sin(f / 43 + i * 0.7) * 4.5 + Math.sin(f / 9.5 + i * 2.3) * 1.2) * (1 + i * 0.03);
    for (let i = 0; i < 20; i++) {
      const from = -250 + 60 * hash(i, 1) - i * 5, to = from + ROUGH + 80 - 70 * hash(i, 2), n = 56;
      const band = (a: (f: number) => number, b: (f: number) => number, f0: number, f1: number, y: number, col: number) => sheet(c, (u, v) => { const f = f0 + (f1 - f0) * u, m = (a(f) + b(f)) / 2, w = (b(f) - a(f)) / 2, e = Math.min(1, Math.min(u, 1 - u) * 5) ** 0.7; return [f, y + Math.sin(f / 19 + i * 1.1) * 1.2, m + (v * 2 - 1) * w * e]; }, n, 1, col);
      const lo = (f: number) => edge(i, f), hi = (f: number) => edge(i + 1, f), cut = 0.42 + 0.2 * hash(i, 4);
      if (part) band((f) => lo(f) - 0.9 - i * 0.03, (f) => lo(f) + 0.7 + i * 0.03, from + 8, to - 26, 2, 0x2c5d7c);
      if (part) continue;
      band(lo, (f) => lo(f) + (hi(f) - lo(f)) * cut, from, to, 1.2, i % 3 === 1 ? 0x7fb0c6 : 0x5f97b2);
      band((f) => lo(f) + (hi(f) - lo(f)) * cut, hi, from + 20, to - 14, 1.4, i % 4 === 2 ? 0xf1f7f4 : 0xc9e4ec);
    }
  };
  k.clay('sea.0', { parent: 'sea', ...opts }, (c) => rough(c, 0)); k.clay('ink.0', { parent: 'sea', ...opts }, (c) => rough(c, 1));
  for (const n of ['sea', 'ink']) k.copy(`${n}.-1`, `${n}.0`, { parent: 'sea', at: [-PERIOD, 0, 0], group: 'sea' });
  // The next rough patch rises as they come to it.
  k.pivot('next', { parent: 'sea', at: [PERIOD, 0, 62] }); for (const n of ['sea', 'ink']) k.copy(`${n}.1`, `${n}.0`, { parent: 'next', at: [0, 0, -62], group: 'sea' });
  // Long quiet lines on the river, all to one point on the far shore.
  k.clay('lines.0', { parent: 'sea', ...opts }, (c) => {
    for (let i = 0; i < 30; i++) { const left = i % 5 < 3, r = left ? -84 - 620 * hash(i, 1) ** 1.6 : 250 + 700 * hash(i, 1), f0 = PERIOD * hash(i, 2), len = 70 + 130 * hash(i, 3), w = 1.1 + Math.abs(r) * 0.0022; sheet(c, (u, v) => [f0 + len * u, 0.9, r + 3 * Math.sin(u * 5 + i) + (v * 2 - 1) * w * Math.sin(Math.PI * u) ** 0.5], 8, 1, i % 4 ? 0xc4e3ec : 0x8dc0d4); }
  });
  for (const i of [-2, -1, 1, 2]) k.copy(`lines.${i}`, 'lines.0', { parent: 'sea', at: [PERIOD * i, 0, 0], group: 'sea' });
  // Where the pole trails: a thread of wake.
  k.pivot('in', { at: PRINT.dip, rot: [0, YAW, 0] });
  k.clay('wake', { parent: 'in', ...opts }, (c) => { for (const s of [1, -1]) { sheet(c, (u, v) => [4 - 62 * u, 0.2, s * (4 + 13 * u ** 0.8) + (v * 2 - 1) * 1.2 * Math.sin(Math.PI * u) ** 0.5], 8, 1, 0xeef7f5); sheet(c, (u, v) => [-14 - 60 * u, 0.1, s * (13 + 11 * u) + (v * 2 - 1) * 0.9 * Math.sin(Math.PI * u) ** 0.5], 8, 1, 0x7fb4c9); } });
  // Where it goes in: water thrown up in four drawings, drops, and rings that widen, break and stay behind.
  k.pivot('hit', { at: HIT }); k.pivot('up', { parent: 'hit' });
  [[7, 12, 6, 2.6], [10, 30, 13, 3], [14, 36, 24, 2.6], [20, 17, 31, 2.1]].forEach(([r0, h, out, w], i) => k.clay(`crown${i}`, { parent: 'up', group: 'crown', ink: 'soft', shadow: false, turn: -0.3, shade: 0.35, res: 1.4 }, (c) => {
    for (let j = 0; j < 9; j++) { const a = j * 0.698 + 0.3 * hash(j, i), H = h * (0.55 + 0.6 * hash(j, 3)), O = out * (0.7 + 0.5 * hash(j, 4)), P = (q: number, y: number): V3 => [Math.cos(a) * q, y, Math.sin(a) * q]; c.tube([P(r0 * 0.6, -3), P(r0 * 0.8, H * 0.45), P(r0 * 0.6 + O * 0.6, H * 0.85), P(r0 * 0.6 + O, H * (i > 2 ? 0.6 : 1))], [w * 1.5, w * 1.2, w * 0.8, w * 0.35], j % 3 ? 0xf4faf8 : 0xcbe6ee); }
  }));
  for (let i = 0; i < 9; i++) k.clay(`drop${i}`, { parent: 'up', group: 'crown', ink: 'soft', shadow: false, turn: -1, res: 1.2 }, (c) => c.limb([0, -1.6, 0], [0, 1.8 + (i % 3) * 0.8, 0], 1.5 + (i % 3) * 0.35, 0.5, 0xf4faf8));
  // No ring inside the hull.
  const SIDE = inBoat(HIT)[1];
  RINGS.forEach(([R, w, gaps], i) => k.clay(`ring${i}`, { parent: 'hit', ...opts }, (c) => {
    const arc = (q0: number, q1: number, l: number, m: number, y: number, col: number) => sheet(c, (u, v) => { const q = q0 + (q1 - q0) * u, free = SIDE + 1.1 * l * Math.cos(q - Math.PI / 2 + YAW * RAD) > 68, L = l + (v * 2 - 1) * (free ? m : 0) * Math.sin(Math.PI * u) ** 0.5; return [Math.cos(q) * L, y, Math.sin(q) * L]; }, 14, 1, col);
    for (let j = 0; j < gaps; j++) { const q0 = (j / gaps) * Math.PI * 2 + i * 0.7, d = ((Math.PI * 2) / gaps) * (0.94 - i * 0.05); arc(q0, q0 + d, R, w * 1.5, 4.4, 0x3f7f9f); arc(q0 + 0.03, q0 + d - 0.03, R - w * 0.5, w, 4.8, 0xf4faf8); if (i > 1) arc(q0 + d * 0.5, q0 + d * 1.25, R * 0.62, w * 0.8, 4.6, 0xdff0f3); }
  }));
}
