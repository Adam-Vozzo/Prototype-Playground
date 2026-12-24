/**
 * Eight of Cups. At night, with the moon lowering its eyes, he leaves what he has built and climbs away.
 * His staff finds the next hold and he heaves himself half up; then he falters, looks round once more, and goes on.
 * Kept from Smith's card: the red cloak from behind, bowed over a staff; red boots; eight gold cups
 * stacked with a gap where one is missing; the eclipse with a sleeping face; still water among black
 * rocks, green mountains, tan stones like steps up the slope.
 */
import { hash, noise } from '../../engine/color';
import { facet, poly, type Clay, type P2, type V3 } from '../../engine/clay';
import { defineScene, held, keys, wave, type Kit } from '../../engine/kit';
import { cloud } from '../../models/nature';
import { person, reach, SKIN, spot, strike, type Place, type Pose } from '../../models/people';
import { cup, type CupOpts } from '../../models/regalia';

const LOOP = 10, DRAWINGS = 80, TILT = 4, SEA = 42;
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const RAD = Math.PI / 180, EYE = [183 + 760 * Math.sin(TILT * RAD), 760 * Math.cos(TILT * RAD)];
/** Where the line of sight through (X, Y) of the card's picture is at depth z … */
const on = (X: number, Y: number, z: number): V3 => {
  const py = 183 + (Y - 183) * Math.cos(TILT * RAD), pz = -(Y - 183) * Math.sin(TILT * RAD), t = (z - EYE[1]) / (pz - EYE[1]);
  return [X * t, EYE[0] + (py - EYE[0]) * t, z];
};
/** … and where it meets the water. */
const afloat = (X: number, Y: number): V3 => { const [a, b] = [on(X, Y, 0), on(X, Y, -100)], t = (a[1] - SEA) / (a[1] - b[1]); return [a[0] + (b[0] - a[0]) * t, SEA, -100 * t]; };
/** The deck's cup with a wider mouth, as this card has it: they stand rim to rim. */
const wideCup = (k: Kit, n: string, o: CupOpts, s: number) => cup({ clay: (name: string, q: object, draw: (c: Clay) => void) => k.clay(name, q, (c) => draw(new Proxy(c, {
  get: (t, p) => (p === 'sheet' ? (f: ((u: number, v: number) => V3) & { grid?: readonly [number, number] }, th: number, col: number) => t.sheet(Object.assign((u: number, v: number): V3 => { const [x, y, z] = f(u, v); return [x * s, y, z * s]; }, { grid: f.grid }), th, col) : ((v) => (typeof v === 'function' ? v.bind(t) : v))(t[p as keyof Clay])),
}))) } as unknown as Kit, n, o);

/** The headland he climbs: it rises to the right, and falls to the water toward us and to the left. */
const head = (x: number, z: number) => {
  const up = 68 + 0.29 * Math.max(0, Math.min(x, 170) - 30) + (0.22 + 0.2 * smooth(84, 130, x)) * Math.max(0, -z - 105) + 5 * (noise(x / 40, z / 30) - 0.5);
  return SEA - 24 + (up - SEA + 24) * smooth(-4, 20, x) * smooth(-86, -100, z) * (1 - smooth(-210, -350, z)) * (1 - 0.8 * smooth(190, 420, x));
};
/** The beach in front: a low bank with the cups at its foot. */
const beach = (x: number, z: number) => 8 + 39 * smooth(24, -36, z) - 60 * smooth(-40, -80, z) + 2.5 * (noise(x / 60, z / 40) - 0.5);

/** His footprints lead from the gap in the stack to the bank. */
const PRINTS = Array.from({ length: 6 }, (_, i) => { const u = i / 5, q = Math.atan2(150 * u ** 0.6, 190), o = i % 2 ? 6 : -6; return [30 + 190 * u + o * Math.sin(q), 88 - 94 * u ** 1.6 + o * Math.cos(q), q]; });
const print = (x: number, z: number) => PRINTS.some(([a, b, q]) => { const X = (x - a) * Math.cos(q) - (z - b) * Math.sin(q), Z = (x - a) * Math.sin(q) + (z - b) * Math.cos(q); return Math.hypot(X / 7, Z / 3.8) < 1 || Math.hypot((X + 11) / 3.4, Z / 3) < 1; });

const PLACE: Place = { at: [37, 69, -130], rot: [0, 138, 0], scale: 1.25 };
/** Soles on the ground, and on the first of the stones that lead up the slope. */
const sole = (x: number, z: number, y = 0): V3 => [x, head(x, z) + 6.6 + y, z];
const LOW = sole(22, -124), HIGH = sole(45, -146, 5), BACK = sole(37, -136);
const STAFF: V3 = [90, head(90, -140) - 2, -140], LEN = Math.hypot(...on(78, 190, -138).map((v, i) => v - STAFF[i]));
/** Up the slope, the way he faces, and where his staff finds its next hold. */
const AHEAD: V3 = [0.67, 0.42, -0.74], HOLD: V3 = [13, head(103, -154.4) - head(90, -140), -14.4];
interface Now { /** 1 = standing on the stone, 0 = stepped back down. */ up: number; /** 1 = turned back to the cups. */ look: number; lift: number; bow: number; lean: number; /** The staff: 0 = where it stands, 1 = at the next hold; and off the ground. */ on?: number; poke?: number; /** Weight over the front foot, and the other one off the ground. */ heave?: number }
const climb = ({ up, look, lift, bow, lean, on: next = 0, poke = 0, heave = 0 }: Now): { place: Place; pose: Pose; staff: V3; foot: V3 } => {
  const at = PLACE.at!, place: Place = { ...PLACE, at: [at[0] - 7 * (1 - up) + AHEAD[0] * 9 * heave, at[1] - 4 * (1 - up) + 7 * heave, at[2] + 5 * (1 - up) + AHEAD[2] * 9 * heave] };
  const foot: V3 = [HOLD[0] * next, HOLD[1] * next + 11 * poke, HOLD[2] * next], d: V3 = [0.03 - 0.1 * (1 - up) - (0.5 * foot[0]) / LEN, 1, 0.02 + 0.04 * (1 - up) - (0.5 * foot[2]) / LEN], l = Math.hypot(...d), staff: V3 = [d[0] / l, d[1] / l, d[2] / l];
  let p: Pose = { hips: [6 * up, 0, 0], body: [25 - 16 * look + lean, -34 * look, 0], head: [22 - 9 * look + bow, -74 * look, 0], armL: [-4, 0, 6], foreL: [-24, 0, 0], footL: [10, 0, 0] };
  const high: V3 = [0, 1, 2].map((i) => BACK[i] + (HIGH[i] - BACK[i]) * up + (i === 1 ? 12 * lift : 0)) as unknown as V3, h = Math.max(0, heave);
  p = reach(reach(p, place, 'footL', [LOW[0] + 9 * h, LOW[1] + 15 * h, LOW[2] - 9 * h]), place, 'footR', high);
  return { place, staff, foot, pose: reach(p, place, 'handR', [0, 1, 2].map((i) => STAFF[i] + foot[i] + staff[i] * LEN) as unknown as V3, { grip: staff, bend: [0.35, -0.5, 0.8] }) };
};
/** Elbow in the scene; shoulder and wrist as seen from it, in the body's own units. */
const arm = (place: Place, pose: Pose) => {
  const elbow = spot(pose, place, 'foreR'), rel = (p: V3): V3 => [(p[0] - elbow[0]) / place.scale!, (p[1] - elbow[1]) / place.scale!, (p[2] - elbow[2]) / place.scale!], a = rel(spot(pose, place, 'armR')), b = rel(spot(pose, place, 'foreR', [0, -15.5, 0]));
  return { elbow, a, b, yaw: Math.atan2(-(b[2] - a[2]), b[0] - a[0]) / RAD };
};
const REST = { up: 1, look: 0, lift: 0, bow: 0, lean: 0 }, POSE = climb(REST).pose, ARMS = ([REST, { ...REST, up: 0, look: 1 }]).map((q) => { const { place, pose } = climb(q); return arm(place, pose); });

/** Peaks cut like the woodblock: flutes run down from the crest, meadow lies on the shoulders. Each: [X, Y in the picture, depth, spread, flutes, turn]. */
const crag = (k: Kit, rect: [number, number, number, number], list: readonly (readonly number[])[], [dark, mid, green]: number[], meadow: number, wall = false) => {
  const peaks = list.map(([X, Y, z, r, n, ph]) => { const [x, y] = on(X, Y, z); return [x, z, y - SEA, r, n, ph]; });
  const at = (x: number, z: number): [number, number, number] => {
    let m = -1e9, rib = 0, v = 0;
    for (const [px, pz, h, r, n, ph] of peaks) {
      const dx = x - px, dz = (z - pz) * 1.2, d = Math.hypot(dx, dz) / r, a = Math.atan2(dz, dx), g = Math.abs(Math.sin(a * n + ph + d * 0.9)), low = h * (1 - 0.96 * d ** 0.9), cut = 0.5 + (g - 0.5) * smooth(-10, 60, low), y = h * (1 - d ** 0.9 * (0.86 + 0.2 * cut) - 0.08 * noise(x / 24, z / 24, ph)); // the flutes run out before the shore
      if (y > m) { m = y; rib = g; v = y / h; }
    }
    // The near mountain breaks off in two steps on its left, and leaves a channel of sea.
    if (wall) { const e = x + 26 * (noise(z / 46, 3) - 0.5) + 0.12 * (z + 600), w = 0.34 * smooth(-46, -28, e) + 0.66 * smooth(-10, 20, e); return [m * w - 40 * (1 - w), w < 0.98 ? 0 : rib, v]; }
    return [m, rib, v];
  };
  k.land({ rect, cell: 9, texel: 1.4, height: (x, z) => SEA - 6 + Math.max(-30, at(x, z)[0]), color: (x, z) => {
    const [, rib, v] = at(x, z), n = noise(x / 34, z / 34);
    return rib < 0.16 + smooth(meadow - 0.3, meadow + 0.3, v) - 0.3 * n ? dark : rib < 0.44 + 0.9 * smooth(meadow - 0.3, meadow + 0.35, v) - 0.3 * n ? mid : green;
  } });
};

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0x8fbcc4], [-0.08, 0x7fb0bc], [0.1, 0x669fb0], [0.36, 0x4d879d], [0.7, 0x35677f], [1, 0x244b66]], stars: 0.45, starColor: 0xf4f0da });
    k.light({ dir: [-0.56, 0.72, 0.42], tones: [[0.30, 0.28, 0.46], [0.54, 0.51, 0.70], [1, 1, 1]], ink: 0.55, area: { r: 230, at: [10, 110, -60] }, fog: { color: 0x7fb0bc, near: 1000, far: 3200, max: 0.6 } });
    k.world({ eye: [-30, 178, 560], at: [2, 184, -20], fit: [230, 366], yaw: 40, pitch: [-12, 34] });
    k.water({ y: SEA, rect: [-1900, -1250, 1900, -34], colors: [0x4f9fc0, 0x6cb8d4, 0xcfe9ee], scale: 6, swell: 1, shine: 0.18 });

    k.land({ rect: [-700, -100, 700, 330], cell: 7, height: beach, color: (x, z) => (print(x, z) ? 0x9c7a48 : noise(x / 90 + 3, z / 26) > 0.6 ? 0xd3b26c : 0xc6a25c) });
    k.land({ rect: [-30, -340, 700, -76], cell: 7, height: head, color: (x, z) => (noise(x / 46 + 8, z / 20) > 0.56 ? 0x82ad7e : 0x6d9c7c) });

    // Black-green mountains round the bay: a sunlit one on the left, a dark mass where he is going.
    crag(k, [-1100, -1000, 40, -640], [[-82, 207, -790, 168, 3, 0.4], [-52, 180, -770, 92, 3, 2], [-150, 196, -830, 230, 3, 1.4], [-240, 222, -810, 260, 4, 3], [-340, 190, -830, 260, 3, 1]], [0x26343f, 0x47683f, 0x6c9f42], 0.62);
    crag(k, [-420, -800, 1200, -400], [[64, 244, -600, 290, 4, 1.1], [90, 236, -630, 290, 3, 0.3], [34, 226, -590, 200, 3, 2.3], [14, 222, -575, 150, 3, 0.9], [170, 206, -620, 230, 4, 2.2], [270, 226, -600, 260, 4, 0.7], [390, 200, -620, 260, 4, 1.9]], [0x223039, 0x2f4d48, 0x477a55], 0.2, true);
    k.land({ rect: [-1900, -1250, 1900, -1120], cell: 16, texel: 2, height: (x, z) => SEA - 4 + 50 * noise(x / 90) * (1 - Math.abs(z + 1185) / 65), color: 0x3b5564 });

    // Black reefs in the bay, mauve rock under the headland, and tan stones leading up it.
    const rock = (n: string, p: V3, w: number, h: number, d: number, seed: number, cap: number, col: number) => k.clay(n, { at: p, res: 0.9, soft: 0.5, turn: 0.2 }, (c) => {
      for (let i = 0; i < 3; i++) { const u = i - 1, H = h * (i === 1 ? 1 : 0.5 + 0.3 * hash(seed, i)); c.at([u * w * 0.3, 0, (hash(seed, i + 5) - 0.5) * d * 0.4], [0, seed * 40 + i * 50, u * -4], () => c.plate([[-8, w * 0.26, d * 0.55], [H * 0.7, w * 0.22, d * 0.46], [H, w * 0.15, d * 0.3]], (_x, y) => (y > H * 0.66 ? cap : col), { n: 6 })); }
    });
    ([[-88, 121, 60, 9], [-58, 108, 74, 7], [-24, 114, 44, 6], [-86, 92, 54, 10], [-34, 90, 40, 8], [-170, 104, 90, 14], [-250, 120, 120, 18]] as const).forEach(([X, Y, w, h], i) => rock(`reef${i}`, afloat(X, Y), w, h, w * 0.4, i + 1, 0x3c5161, 0x25323f));
    k.clay('cliff', { group: 'cliff', res: 0.8, soft: 0.5, turn: 0.2 }, (c) => {
      for (const [x, w, H, z, tip] of [[2, 22, 56, -96, -8], [17, 26, 64, -92, 10], [40, 30, 70, -95, 7], [68, 32, 71, -90, 4], [97, 28, 76, -94, -3], [124, 34, 73, -90, 5], [160, 40, 66, -96, -6], [196, 34, 58, -92, 9]]) c.at([x, H, z], [0, tip, tip * 0.7], () => c.plate([[-60, w * 0.62, 18], [-8, w * 0.56, 14], [0, w * 0.46, 9]], (_x, y) => (y > -7 ? 0xcdb8bf : 0xb196a8), { n: 5, turn: 90 }));
    });
    const stone = (n: string, x: number, z: number, w: number, h: number, seed: number) => k.clay(n, { at: [x, head(x, z), z], rot: [0, seed * 37, 0], res: 1, soft: 0.5, turn: 0.2 }, (c) => c.plate([[-6, w * 0.5, w * 0.36], [h * 0.6, w * 0.52, w * 0.38], [h, w * 0.4, w * 0.27]], (_x, y) => (y > h * 0.62 ? 0xe3cb98 : 0xc7a873), { n: 7 }));
    stone('s0', 47, -148, 30, 5, 5); stone('s1', 121, -112, 34, 7, 2); stone('s2', 118, -150, 42, 9, 3); stone('s3', 126, -196, 32, 12, 4); stone('s4', 176, -176, 30, 11, 5); stone('s5', 230, -200, 40, 14, 6);

    // The eclipse: a face asleep before a brighter rim.
    const [mx, my, mz] = on(-54, 285, -985), ms = 2.24;
    k.pivot('moon', { at: [mx, my, mz], scale: ms, group: 'moon' });
    k.clay('rim', { parent: 'moon', ink: 'soft', shadow: false, res: 2 }, (c) => c.glow(5, () => c.shape([-24, -24, -3, 24, 24, -1], (x, y, z) => Math.max(Math.hypot(x, y) - 23.4, Math.abs(z + 2) - 1), 0xf0c044)));
    const face = (name: string, open: boolean) => k.clay(name, { parent: 'moon', at: [4.2, 0.6, 0], ink: 'soft', shadow: false, res: 2.4 }, (c) => c.glow(5, () => {
      const line = 0x4a3436;
      c.shape([-22, -22, -1, 22, 22, 1], (x, y, z) => Math.max(Math.hypot(x, y) - 20, Math.abs(z) - 1), (x, y) => (Math.hypot(x - 2.4, y) > 20 ? line : 0xfbe67e));
      const mark = (...p: number[]) => { const f = poly(Array.from({ length: p.length / 2 }, (_, i): P2 => [p[i * 2], p[i * 2 + 1]])); c.shape([-14, -14, -2, 14, 14, 2], (x, y) => f(x, y), line); };
      c.tint(() => {
        for (const s of [-1, 1]) {
          const X = (x: number) => 1.6 + s * x;
          mark(X(3), 6.4, X(4.6), 8.8, X(7.2), 9.8, X(9.6), 8.6, X(10.8), 6.2, X(9.2), 7.2, X(7), 8, X(4.8), 7.2);
          if (open) { mark(X(3), 3.8, X(5), 5.4, X(8), 5.4, X(10), 3.8, X(8), 4, X(5), 4); mark(X(5.2), 4.6, X(8), 4.6, X(7.6), 1.4, X(5.6), 1.4); } else { mark(X(3), 4, X(4.8), 3, X(8.2), 3, X(10.2), 4.2, X(8.8), 1.6, X(6.6), 0.9, X(4.4), 1.6); mark(X(7), 2, X(8.4), 2, X(9), -0.4); }
        }
        mark(-0.4, -3.4, 3.6, -3.4, 2.8, -5, 0.4, -5);
        mark(-3.6, -8.8, -0.6, -7.6, 1.6, -8.3, 3.8, -7.6, 6.8, -8.8, 3.8, -10, -0.6, -10); mark(0, -11.6, 3.2, -11.6, 2.4, -13, 0.8, -13);
      });
    }));
    face('asleep', false); face('awake', true);

    // Its light on the water, and thin cloud far above the picture.
    k.clay('glint0', { at: afloat(-47, 127), ink: false, shadow: false, res: 0.8 }, (c) => c.glow(3, () => c.box(0, 1, 0, 30, 0.8, 3.4, 0, 0xf6e08a)));
    ([[-41, 119, 0.8], [-50, 111, 0.7], [-43, 101, 0.62], [-47, 91, 0.5]] as const).forEach(([X, Y, s], i) => k.copy(`glint${i + 1}`, 'glint0', { at: afloat(X, Y), scale: s, ink: false, shadow: false }));
    ([[60, 470, 330, 3], [-150, 560, 420, 5], [210, 640, 380, 8]] as const).forEach(([X, Y, w, seed], i) => cloud(k, `wisp${i}`, { kind: 'wisp', at: on(X, Y, -900), w, h: w * 0.13, seed, bars: 4, colors: [0x6fa5b4, 0x6fa5b4, 0x6fa5b4], shadow: false }));

    // The cups: five, and three on their rims, with a gap where the next should be.
    const H = 57, W = 36.6, Z = 42, foot = on(0, 2.5, Z)[1];
    wideCup(k, 'cup0', { h: H, stand: true, res: 2, at: [-73, foot, Z] }, 1.36);
    [[-73 + W, 0], [0.4, 0], [W + 0.6, 0], [2 * W + 0.4, 0], [-73 + W / 2, 1], [-W / 2, 1], [1.5 * W + 0.6, 1]].forEach(([x, up], i) => k.copy(`cup${i + 1}`, 'cup0', { at: [x, foot + up * (H + 0.1), Z], group: `cup${i + 1}`, rot: [0, 14 * (i % 3), 0] }));

    person(k, 'm', POSE, {
      ...PLACE, skin: SKIN.fair, face: { mood: 'sad' }, hair: { style: 'short', color: 0xb9955a }, top: { color: 0xd8372c, sleeves: 'tight', neck: 'high' }, skirt: { color: 0xc92f2a, len: 22, wrap: true },
      cloak: { color: 0xd8372c, lining: 0x8e1f2e, len: 64, open: 150, flare: 1.5, folds: 4, hem: [0, 12], sway: [1.6, 0, 1.2],
        // One drawn fold off each shoulder.
        paint: (u, v) => ([[0.36, 0.2, 0.62], [0.66, 0.32, 0.86]].some(([a, p, q]) => v > p && v < q && Math.abs(u - a - 0.05 * (v - p)) < 0.011 * Math.sin((Math.PI * (v - p)) / (q - p)) ** 0.6) ? 0x93202c : 0xd8372c) }, legs: { color: 0xd8c39a, shoe: 'shoe', shoeColor: 0xc42b2a }, hands: { R: 'fist', L: 'fist' },
    });
    for (const s of ['L', 'R']) k.clay(`boot${s}`, { parent: `m.shin${s}`, group: 'm', res: 1.4, soft: 0.5 }, (c) => c.plate([[-29, 2.9, 3.3], [-20, 3.7, 4.2, 0, -0.5], [-15.5, 4.7, 5.2, 0, -0.6]], 0xc42b2a, { n: 8 }));
    // The cloth he has over that arm: one deep fold from shoulder to wrist.
    ARMS.forEach(({ elbow, a: A, b: B }, i) => k.clay(`drape${i}`, { at: elbow, scale: PLACE.scale, group: 'm.cloth', res: 1.4, turn: 0.25 }, (c) => { c.ball(A[0], A[1] - 0.6, A[2], 6.5, 0xd8372c); c.sheet(facet((u, v) => { // the ball shuts it at the shoulder
      const a = u * Math.PI * 2, s = v * 2, P = s < 1 ? A : B, w = Math.abs(1 - s), low = Math.max(0, -Math.cos(a)), R = [6.6, 5.6, 4][Math.round(s)], hang = [7, 15, 25, 21, 7][Math.round(v * 4)], L = Math.hypot(B[0] - A[0], B[2] - A[2]) || 1, o = Math.sin(a) * R * (1 - 0.55 * low);
      return [P[0] * w - ((B[2] - A[2]) / L) * o, P[1] * w + Math.cos(a) * (low ? 1 : R) - low ** 2 * hang, P[2] * w + ((B[0] - A[0]) / L) * o];
    }, 8, 4), 1.2, (_u, _v, side) => (side < 0 ? 0x8e1f2e : 0xd8372c)); }));
    k.clay('staff', { at: STAFF, group: 'staff', res: 1.4 }, (c) => c.plate([[0, 1.5, 1.5], [LEN, 2, 2], [LEN + 11, 2.3, 2.3]], 0xe2c27e, { n: 6 }));
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), now = t * LOOP, breath = wave(t, 4), cloth = wave(t, 3, 0.2), play = (rows: readonly (readonly number[])[]) => keys(t, rows.map(([s, ...v]) => [s / LOOP, ...v]));
    // In seconds. The staff finds a hold, he heaves himself half up, and his heart is not in it: he sinks, steps back down
    // and looks round at what he leaves. A long breath. Then he bows his head and climbs, and the staff comes down hard.
    const [up, look, lift, bow, lean] = play([
      [0, 1, 0, 0, 0, 0], [0.4, 1, 0, 0, 2, 1], [0.9, 1, 0, 0, -5, -3], [1.5, 1, 0, 0, -2, 4], [1.9, 1, 0, 0, 6, 9], [2.35, 1, 0, 0, 2, 8], [2.7, 1, 0, 0, 5, 10], [3.1, 1, 0, 0, 12, 7],
      [3.5, 0.95, 0, 0.1, 2, 0], [3.75, 0.4, 0.05, 1, -6, -4], [4, 0, 0.1, 0, -4, -2], [4.6, 0, 0.92, 0, -2, 0], [5, 0, 1, 0, 0, 0], [5.4, 0, 1, 0, -5, -4], [5.9, 0, 0.96, 0, 7, 5], [6.5, 0, 1.06, 0, 1, 1], [6.8, 0, 1.04, 0, 1, 1],
      [7.3, 0, 0.1, 0, 8, 4], [7.6, 0, 0, 0, 14, 11], [7.85, 0.4, 0, 1, 10, 14], [8.1, 1.04, 0, 0.1, 4, 8], [8.5, 1, 0, 0, -4, -5], [9, 1, 0, 0, 5, 4], [9.5, 1, 0, 0, 0, 0]]);
    const [next, poke, heave, drag, side] = play([
      [0, 0, 0, 0, 0, 0], [0.7, 0, 0, -0.15, 0, 0], [1.05, 0.35, 1, -0.05, -2, 0], [1.35, 1, 0.7, 0, -1, 0], [1.5, 1, 0, 0.1, 1, 0], [1.9, 1, 0, 0.2, 2, 0], [2.3, 1, 0, 0.95, 9, -3], [2.6, 1, 0, 0.8, 3, 1], [2.85, 1, 0, 0.9, -3, 2],
      [3.2, 1, 0.1, 0.1, -9, 3], [3.5, 0.5, 0.6, -0.1, -4, 0], [3.8, 0, 0, 0, -8, 2], [4.2, 0, 0, 0, 4, 7], [4.6, 0, 0, 0, 1, 9], [5.1, 0, 0, 0, 0, -3], [5.6, 0, 0, 0, 0, 1], [6.8, 0, 0, 0, 0, 0],
      [7.3, 0, 0, 0, -2, -7], [7.7, 0, 0, -0.1, -3, -3], [8.05, 0, 0.2, 0, 12, -2], [8.35, 0, 1.1, 0.15, 6, 0], [8.62, 0, 0, 0, -7, 1], [9, 0, 0, 0.12, 3, 0], [9.4, 0, 0, 0, -1, 0], [9.8, 0, 0, 0, 0, 0]]);
    const pose = climb({ up, look, lift, bow: bow + breath, lean: lean + 0.8 * breath, on: next, poke, heave }), at = PLACE.at!, to = pose.place.at!;
    r.move('m', to[0] - at[0], to[1] - at[1], to[2] - at[2]);
    strike(r, 'm', POSE, pose.pose);
    const { elbow, yaw } = arm(pose.place, pose.pose);
    ARMS.forEach((A, i) => { const n = `drape${i}`; r.show(n, look > 0.5 === !!i); r.move(n, elbow[0] - A.elbow[0], elbow[1] - A.elbow[1], elbow[2] - A.elbow[2]); r.turn(n, 0, yaw - A.yaw, 2 * cloth + 0.8 * drag); });
    r.move('staff', ...pose.foot); r.turn('staff', Math.atan2(pose.staff[2], pose.staff[1]) / RAD, 0, -Math.asin(pose.staff[0]) / RAD);
    r.turn('m.cloak', 1.5 * cloth + drag, 0, 1.2 * cloth + side); // it follows him, a little late
    for (let i = 0; i < 5; i++) r.scale(`glint${i}`, 0.8 + 0.25 * wave(t, 6 + (i % 2), i * 0.37));
    [0, 1, 2].forEach((i) => r.move(`wisp${i}`, 26 * wave(time, 1, i * 0.3), 0));
    // The moon opens its eyes while he looks back.
    const awake = now > 4.9 && now < 7.1;
    r.show('awake', awake); r.show('asleep', !awake);
    r.camera(4 * wave(time, 1), 2 * wave(time, 1, 0.3), -14 * look);
  },
  audio: { root: 'D3', scale: 'dorian', space: 0.6, layers: [{ type: 'night', gain: 0.45 }, { type: 'sea', gain: 0.3, rate: 0.6 }, { type: 'pad', gain: 0.2, tone: 0.3 }], events: [{ type: 'footstep', gain: 0.36, at: [4, 8.1].map((s) => s / LOOP) }, { type: 'knock', gain: 0.16, at: 1.5 / LOOP }, { type: 'knock', gain: 0.3, at: 8.62 / LOOP }, { type: 'owl', gain: 0.42, every: 17 }] },
});
