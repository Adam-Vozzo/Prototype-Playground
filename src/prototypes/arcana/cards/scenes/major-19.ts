/**
 * XIX The Sun. The sun shuts its eyes for a moment and opens them again; the child throws up its arms, one great wave runs through the red
 * banner to its tip, and the sunflowers turn round to look, one after another. Kept from Smith's card: the calm face with its straight and
 * wavy rays, the white horse, the grey garden wall, four sunflowers that look at the child and not at the sun, the wreath and the red
 * feather. Here the child wears a little tunic.
 */
import { curve, poly, type Clay, type P2, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave, type Kit } from '../../engine/kit';
import { wreath } from '../../models/crowns';
import { horse, PEARL, rideHorse } from '../../models/horse';
import { ridge, turf } from '../../models/nature';
import { carve, idle, person, reach, SKIN, spot as joint, strike, type Place, type Pose } from '../../models/people';
import { kite } from '../../models/places';
import { bush, flower, roundTree } from '../../models/plants';
import { shine, sun } from '../../models/weather';

const LOOP = 10, DRAWINGS = 80, TILT = -3;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, 341, TILT);

// ---- the horse stands three-quarters toward us; the picture shows it from the breast up, the world all of it
const SIZE = 1.72, YAW = -66, C = Math.cos(YAW / 57.2958), D = Math.sin(YAW / 57.2958);
/** From the horse's own measure into the scene, about its origin. */
const turnH = (p: V3): V3 => [(p[0] * C + p[2] * D) * SIZE, p[1] * SIZE, (-p[0] * D + p[2] * C) * SIZE];
const WITHERS = at(-4, 80, -20), w0 = turnH([24, 108, 0]), STAND: V3 = [WITHERS[0] - w0[0], WITHERS[1] - w0[1], WITHERS[2] - w0[2]], FLOOR = STAND[1];

// ---- the child, in the measure of the saddle: +z ahead, +x to its left
const SEAT: V3 = [-3, 2, 0], SMALL = 0.84, PLACE: Place = { at: [0, 0, 0], rot: [0, 0, 0], seated: true, age: 'child' };
/** A point of the scene as the child sees it. */
const near = (() => { const o = turnH([2 + SEAT[0], 104 + SEAT[1], SEAT[2]]); return ([x, y, z]: V3): V3 => { const a = x - STAND[0] - o[0], b = y - STAND[1] - o[1], c = z - STAND[2] - o[2], q = 1 / (SIZE * SMALL); return [(-a * D - c * C) * q, b * q, (a * C - c * D) * q]; }; })();
const FIST = at(42, 130, -14), PALM = at(-68, 90, 24), CHEER = at(-60, 142, 16), FOOT = at(-46, 34, 44);
/** `up` 0–1: both arms thrown up, the head back. */
const pose = (up: number, breath: number): Pose => {
  let p: Pose = { body: [1 - 8 * up + breath, -10, 8 - 7 * up], head: [2 - 12 * up, -12 + 10 * up, 6 - 6 * up] };
  const mix3 = (a: V3, b: V3): V3 => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * up) as unknown as V3;
  p = reach(p, PLACE, 'footR', near(FOOT), { bend: [-1, 0.5, 0.8] }); p = reach(p, PLACE, 'footL', [22, -34, 12], { bend: [1, 0.2, 0.6] });
  p = reach(p, PLACE, 'handR', near(mix3(PALM, CHEER)), { bend: [0, -1, -0.4] });
  return { ...reach(p, PLACE, 'handL', near([FIST[0], FIST[1] + 14 * up, FIST[2]]), { grip: [0.3, 1, 0], bend: [0.2, -1, -0.2] }), footL: [30, 0, 0], footR: [30, 0, 0] };
};
const POSE = pose(0, 0), HAND = (p: Pose): V3 => joint(p, PLACE, 'handL', [0, -4.6, 0]), H0 = HAND(POSE);
/** Seen from the saddle of the horse. */
const onSeat = ([x, y, z]: V3): V3 => [SEAT[0] + z * SMALL, SEAT[1] + y * SMALL, SEAT[2] - x * SMALL];
/** The skirt of the tunic, drawn over the thighs: a round the waist, v down to the hem. */
const tunic = (a: number, v: number): V3 => {
  const A = a * Math.PI * 2, x = Math.sin(A), z = Math.cos(A), s = Math.abs(x) ** 1.4, [kx, ky, kz] = joint(POSE, PLACE, x > 0 ? 'shinL' : 'shinR'), q = v ** 0.8, fold = 1 + 0.06 * v * Math.cos(A * 9), puff = 4.5 * Math.sin(Math.PI * Math.min(1, v * 1.1)) * Math.max(0, z + 0.3);
  const h: V3 = [x * (Math.abs(kx) * 1.02 + (x > 0 ? 4 : 9)), s * (ky * 1.12 + 1) - 12 * (1 - s), z * 14.5 + s * kz * 1.12 + 1.5];
  return [(x * 9.4 * (1 - q) + h[0] * q) * fold, 6.4 * (1 - q) + h[1] * q + puff * 0.35 * s, (z * 8.4 * (1 - q) + h[2] * q) * fold + puff];
};

/** The child's own face: a round brow and cheeks, a small nose, and three looks: at ease (0), laughing (1), eyes shut (2). */
const visage = (c: Clay, mood: 0 | 1 | 2): void => {
  const skin = SKIN.warm, dark = 0x40262e, at2 = (p: readonly P2[], col: number) => { const f = poly(p), X = p.map((q) => q[0]), Y = p.map((q) => q[1]); for (const e of [-1, 1]) c.shape([e > 0 ? Math.min(...X) : -Math.max(...X), Math.min(...Y), 1.5, e > 0 ? Math.max(...X) : -Math.min(...X), Math.max(...Y), 12], (a, b, z) => Math.max(f(a * e, b), 1.5 - z), col); };
  carve(c, [[4.8, 15.6], [6.4, 12.8], [6.5, 10.8], [6.0, 9.2], [6.2, 6.8], [6.6, 5.2], [6.4, 3.4], [5.7, 2.4], [5.6, 1.2], [4.2, 0.2], [0.2, 2], [-2.4, 3.4], [-6.8, 7], [-7.5, 12], [-5, 16.6], [0, 18.2], [3.2, 17.4]], [[0, 18.2], [3.4, 17.6], [5.3, 15], [5.8, 11], [5.7, 7.4], [4.7, 4.3], [2.7, 1.5], [1.2, 0.3], [0, 0.2]], [[0, 7.2], [2.2, 6.8], [4.2, 5.2], [5.5, 2.4], [5.8, -1], [5.2, -5], [2.6, -7.6], [0, -7.7]], skin);
  c.ball(0, 7.0, 6.7, [1.2, 1.0, 1.2], skin);
  c.tint(() => {
    c.shape([-1.4, 5.6, 6, 1.4, 6.6, 9], (x, y, z) => Math.max(Math.abs(x) - 1.2, y - 6.5, 5.7 - y, 6.2 - z), 0xd09468); at2([[3.1, 6.6], [4.2, 7.2], [5.3, 6.4], [4.6, 5], [3.4, 5.2]], 0xe59a78);
    at2([[1.4, 11.5], [2.8, 12.5], [4.6, 11.7], [4.5, 11.1], [2.8, 11.8], [1.5, 11]], 0xa86a30);
    if (mood === 2) at2([[1.3, 8.4], [2.6, 7.7], [4.3, 8.6], [4.2, 9.2], [2.6, 8.4], [1.4, 9]], dark);
    else { at2([[1.6, 8.3], [1.8, 9.4], [2.8, 9.8], [4, 9.2], [4.1, 8.4], [3.3, 7.8], [2.1, 7.8]], 0xfffaf0); for (const e of [-1, 1]) c.shape([e * 2.8 - 1.1, 7.2, 1.5, e * 2.8 + 1.1, 10.2, 12], (x, y) => Math.hypot((x - e * 2.8 + 0.1) / 0.8, (y - 8.8) / 1.15) - 1, dark); at2([[1.4, 9.1], [2.8, 10.2], [4.5, 9], [4.2, 8.9], [2.8, 9.6], [1.6, 8.8]], dark); }
    if (mood === 1) { at2([[0, 4.6], [2.1, 5.1], [1.6, 3.7], [0.8, 3.2], [0, 3.1]], 0x8a2c3a); at2([[0, 4.7], [1.9, 5.1], [1.6, 4.5], [0, 4.2]], 0xf6e6d8); } else at2([[0, 4.4], [1, 4.5], [1.9, 5.2], [2.1, 4.8], [1.1, 3.8], [0, 3.7]], 0xb0524e);
  });
};

// ---- the banner, drawn by hand: a light wind, then the great wave
/** Its cloth in three pieces from the fist, each by its two edges: the broad sweep, the flame it turns up into, and the train that falls behind the horse. */
type Edges = readonly [readonly P2[], readonly P2[]];
const SWEEP: Edges = [[[-7, -4], [-37, -3], [-43, 20], [-43, 36], [-38, 51], [-27, 63], [-12, 71], [4, 76], [22, 79], [44, 84], [61, 94]], [[-2, -4], [-2, 6], [1, 15], [10, 20], [22, 19], [37, 21], [52, 32], [59, 47], [62, 62], [63, 76], [62, 88]]];
const FLAME: Edges = [[[20, 74], [17, 88], [18, 101], [24, 119], [31, 140], [36, 158], [41, 175], [47, 194]], [[60, 74], [63, 88], [62, 104], [62, 120], [57, 141], [51, 158], [47, 175], [48, 194]]];
const TRAIN: Edges = [[[-2, 2], [8, -24], [16, -56], [10, -98], [-6, -134], [-9, -156]], [[6, 4], [32, -28], [46, -60], [40, -100], [18, -138], [-7, -158]]];
const RED = 0xe85a30, FOLD = 0xbf3a30, LINE = 0x7c1f2c, U = [0, 0.29, 0.35, 0.65, 0.71, 1], Z = [-0.1, 0.12, -0.1, 0.14, -0.1, 0.1];
const CALM = 6, SURGE = 13;
/** `move` shifts the cloth at a height above the fist: aside, up, forward. */
const cloth = (c: Clay, E: Edges, rows: number, move: (y: number) => V3, z: number, seed: number): void => {
  const edge = E.map((e) => { const q = e.map(([x, y]): V3 => [x, y, 0]); return Array.from({ length: rows * 4 + 1 }, (_, j) => curve(q, (j / (rows * 4)) * (e.length - 1))); });
  const S = (u: number, v: number, lift = 0): V3 => {
    const w = Math.min(rows * 4 - 1e-6, Math.max(0, v * rows * 4)), j = Math.floor(w), f = w - j, [a, b] = edge.map((e) => [e[j][0] + (e[j + 1][0] - e[j][0]) * f, e[j][1] + (e[j + 1][1] - e[j][1]) * f]), n = U.findIndex((q) => q >= u - 1e-9) || 1, t = (u - U[n - 1]) / (U[n] - U[n - 1]);
    const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, d = move(y); return [x + d[0], y + d[1], z + (Z[n - 1] + (Z[n] - Z[n - 1]) * t) * Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.8 + d[2] + lift];
  };
  // Broad faces to the light, narrow ones turned away; a line along each fold, and short strokes across it, as the engraver shades red cloth.
  c.sheet(Object.assign((u: number, v: number) => { const i = Math.min(4, Math.floor(u * 5 + 1e-9)); return S(U[i] + (U[i + 1] - U[i]) * (u * 5 - i), v); }, { grid: [5, rows] as const, exact: true }), 1, (u) => (Math.floor(u * 5) & 1 ? FOLD : RED));
  for (const u of [0.35, 0.71]) for (let j = 0; j < rows; j++) { const g = (q: number) => 0.012 + 0.014 * Math.sin(Math.PI * q); kite(c, S(u, j / rows, 0.9), S(u + g(j / rows), j / rows, 0.9), S(u, (j + 1) / rows, 0.9), S(u + g((j + 1) / rows), (j + 1) / rows, 0.9), LINE); }
  const m = Math.round(rows * 2.1); for (const [i, u] of [0.02, 0.37, 0.73].entries()) for (let j = 1; j < m; j++) {
    const v = (j + 0.3 * hash(j, i, seed)) / m; if (noise(v * 7 + i * 3, seed) < 0.36) continue;
    const l = 0.06 + 0.13 * hash(j, i, seed + 2), h = 0.2 / m; kite(c, S(u, v - h, 0.9), S(u, v + h, 0.9), S(u + l, v + h * 1.6, 0.9), S(u + l, v + h, 0.9), LINE);
  }
};

// ---- the wall: courses of long stones, and here and there upright strokes hanging from a joint
const wall = (c: Clay, W: number, H: number): void => {
  const h = 16, len = 36, Q = (x0: number, y0: number, x1: number, y1: number, col: number, z = 0.35) => { const a = Math.max(-W / 2, x0), b = Math.min(W / 2, x1); if (b - a > 0.3) kite(c, [a, y0, 7 + z], [b, y0, 7 + z], [a, y1, 7 + z], [b, y1, 7 + z], col); };
  c.slab([-W / 2, 0, -7], [W / 2, H, 7], [1, 1, 1], () => 0xa59aa4); Q(-W / 2, H - 2, W / 2, H, 0xd9d0d0, 0.6);
  for (let j = 0; H - j * h > 0; j++) {
    const y1 = H - 2 - j * h, y0 = y1 - h, shift = ((j & 1) * 0.5 + 0.3 * hash(j, 3)) * len;
    for (let i = -1; i * len < W; i++) {
      const x0 = -W / 2 + i * len + shift, x1 = x0 + len, R = hash(i, j, 7);
      if (R > 0.72) Q(x0, y0, x1, y1, 0x968a96, 0.2);
      if (hash(i, j, 2) < 0.8) Q(x0, y0, x1 + 1, y0 + 1.3, 0x4c4254); Q(x0, y0 + 1.6, x0 + 1.3, y1 - 0.4, 0x4c4254);
      if (R < 0.62) for (let q = 1; q * 4 < len * (0.4 + 0.5 * hash(j, i, 5)); q++) Q(x0 + q * 4, y1 - 3 - 8 * hash(q, i + j * 7), x0 + q * 4 + 1.3, y1, 0x5c5162);
    }
  }
};

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT); k.hold(DRAWINGS);
    k.sky({ stops: [[-0.2, 0x5d9aa8], [0.06, 0x6fa9b6], [0.12, 0x84bfd0], [0.3, 0x97d0e4], [1, 0x4d9cc8]] });
    k.light({ dir: [-0.3, 0.72, 0.66], tones: 'day', ink: 0.7, area: { r: 230, at: [0, 60, 0] }, fog: { color: 0x86bcc8, near: 900, far: 2600, max: 0.5 } });
    k.world({ eye: [-40, 120, 640], at: [0, 106, 0], fit: [250, 430], yaw: 40, pitch: [-12, 26] });

    // The path before the wall, and the garden behind it.
    const grass = turf([0x93ad54, 0x7d9c4c, 0xa5bb62], { size: 60, marks: 0.16, mark: 0x55753f });
    k.land({ rect: [-700, -170, 700, 420], cell: 9, height: (x, z) => FLOOR + 3 * noise(x / 60, z / 50), color: (x, z, h) => (Math.abs(z - 30 + 16 * noise(x / 90, 2)) < 84 ? (noise(x / 18, z / 7) > 0.68 ? 0xd9bd86 : 0xe8d09c) : grass(x, z, h)) });
    k.land({ rect: [-900, -1300, 900, -184], cell: 26, texel: 3, height: (x, z) => at(0, 84, -200)[1] + 12 * noise(x / 170, z / 150), color: grass });
    const top = at(0, 118, -170)[1], tall = top - FLOOR + 8;
    k.clay('wall', { at: [0, FLOOR - 6, -178], res: 1, back: false }, (c) => wall(c, 360, tall));
    k.copy('wallL', 'wall', { at: [-360, FLOOR - 6, -178] }); k.copy('wallR', 'wall', { at: [360, FLOOR - 6, -178] });

    // The sun.
    sun(k, 'sun', { at: at(-0.6, 273, -330), r: 50 * (1090 / 760), reach: 4.6, face: 'open', rays: 'both' });

    // Sunflowers look over the wall.
    ([[-88, 174, 17], [-54.5, 166, 16], [-15, 168, 17], [89, 138, 16], [-128, 170, 16], [134, 160, 17], [176, 172, 16], [-170, 160, 17]] as const).forEach(([x, y, r], i) => {
      const P = at(x, y, -200), h = 78; flower(k, `s${i}`, { kind: 'sunflower', at: [P[0], P[1] - h, P[2]], h, r: r * 1.26, lean: i % 2 ? 0.05 : -0.05, seed: i, leaves: 4, face: [0.05, 0.12, 1] });
    });
    for (const [i, x] of [-150, 0, 150].entries()) bush(k, `b${i}`, { at: [x * 1.26, top - 16, -196], w: 190, h: 40, d: 14, form: 'hedge', shape: 'heart', leaf: 24, seed: i + 2, cover: 0.8 });

    // The horse of the library, with a quieter head (mouth and nostril in the grey of its mane, no crease under the eye) and a mane in a broader cut.
    const own = Object.create(k) as Kit;
    // Its forelock lies down on the forehead; blown back, it stands up between the ears like a third one.
    const forelock = (c: Clay): void => { c.soft(1, () => { for (const [z, l] of [[-2, 15], [0, 19], [2, 13]]) c.tube([[-2, 9, z * 0.8], [4, 10.6, z * 1.2], [l * 0.62, 10.4, z * 1.5], [l, 7.4 + (19 - l) * 0.25, z * 1.2]], [1.4, 2.2, 1.8, 0.3], z ? 0x776b7f : 0xb1a6b0); }); };
    own.clay = (n, o, draw) => k.clay(n, n === 'h.mane' ? { ...o, res: 0.76 } : o, n === 'h.lock' ? forelock : n !== 'h.head' ? draw : (c) => {
      draw(c);
      c.tint(() => {
        const HUSH = 0x8d7f8c; c.ball(29, -5.6, 0, [10, 3.6, 12], PEARL[3]); c.shape([33, -10, -11, 41, -2, 11], (x, y) => Math.hypot((x - 36) / 4, (y + 5.6) / 3.4) - 1, 0xc6b9ba);
        for (const s of [1, -1]) c.at([37.8, 1, 5.2 * s], [0, 0, 24], () => c.ball(0, 0, 0, [3, 2, 2.6], HUSH));
        c.shape([22, -7.4, -11, 37, -4.2, 11], (x, y) => Math.abs(y + 5.9 - 0.05 * (x - 30)) - 0.55, HUSH);
      });
      c.glow(1, () => c.tint(() => { c.shape([15.4, 0, -11, 26, 11, 11], (x, y, z) => Math.max(16.6 - x - 0.3 * Math.max(0, y - 6), 2.5 - Math.abs(z)), PEARL[3]); }));
    });
    horse(own, 'h', { at: STAND, rot: [0, YAW, 0], scale: SIZE, gait: 'walk', neck: 'proud', harness: 'none', coat: PEARL, mane: [0x5a4f66, 0x776b7f, 0x9b909e, 0xb1a6b0, 0xc6bcc3] });

    person(k, 'c', POSE, {
      parent: 'h.seat', at: SEAT, rot: [0, 90, 0], scale: SMALL, seated: true, age: 'child', group: 'c', skin: SKIN.warm, face: { mood: 'sleep' }, hair: { style: 'curls', color: 0xeeb044 },
      top: { color: 0xfbe9a8, sleeves: 'rolled', neck: 'round' }, legs: { shoe: 'bare' }, hands: { R: 'open', L: 'fist' },
    });
    for (const m of [0, 1, 2] as const) k.clay(`look${m}`, { parent: 'c.skull', group: 'c', res: 2.4, soft: 0.6 }, (c) => c.glow(1, () => visage(c, m)));
    k.clay('tunic', { parent: 'c.hips', group: 'c', res: 1.7, turn: 0.2 }, (c) => c.sheet(Object.assign(tunic, { grid: [36, 6] as const, exact: true }), 0.8, (_u, _v, side) => (side < 0 ? 0xfbe9a8 : 0xd8b878)));
    // A yellow sash holds it at the waist, and there is cloth under it on every side.
    k.clay('sash', { parent: 'c.hips', group: 'c', res: 1.6 }, (c) => { c.plate([[-1, 9.6, 8.6], [5.4, 10, 9]], 0xfbe9a8, { n: 10, turn: 18 }); c.plate([[5, 10.7, 9.7], [8, 10.5, 9.5]], 0xd99c3c, { n: 10, turn: 18 }); });
    wreath(k, 'wreath', { parent: 'c.skull', flower: 0xfff2c0, at: [0, 2, 0] });
    k.clay('feather', { parent: 'c.skull', at: [-1, 17, 0], group: 'feather', res: 2.4, turn: -0.4 }, (c) => {
      // One red plume, nodding over: barbs in pairs, cut flat.
      const q: V3[] = [[0, -3, 0], [-2.4, 5, 0], [-2, 13, 0.6], [2, 19, 1], [7, 19.4, 1.4], [9, 15.6, 1.6]], P = (u: number) => curve(q, u * 5), n = 15;
      for (let i = 0; i < n; i++) { const u = (i + 1.5) / (n + 1), a = P(Math.max(0, u - 0.1)), b = P(Math.min(1, u + 0.03)), e = P(Math.min(1, u + 0.09)), l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1, w = 3.7 * Math.sin(Math.PI * Math.min(1, 0.16 + u * 0.8)); for (const s of [1, -1]) { const nx = (-(e[1] - a[1]) / l) * s * w, ny = ((e[0] - a[0]) / l) * s * w; kite(c, a, b, [e[0] + nx, e[1] + ny, e[2] - 0.4], [e[0] + nx * 0.6 + (e[0] - b[0]) * 0.5, e[1] + ny * 0.6 + (e[1] - b[1]) * 0.5, e[2]], s > 0 ? 0xcf3f36 : 0x9c2630); } }
      c.tube(q, [0.7, 0.6, 0.5, 0.4, 0.3, 0.2], 0x6e1a28);
    });

    // The banner hangs from the fist, whatever the horse does.
    k.pivot('mast', { parent: 'h.seat', at: onSeat(H0), rot: [0, -YAW, 0], scale: 1 / SIZE });
    for (let i = 0; i < CALM + SURGE; i++) {
      const calm = i < CALM, q = (calm ? i : i - CALM) / CALM, p = -40 + (330 * (i - CALM)) / (SURGE - 1), bell = (y: number, m: number, w: number) => Math.exp(-(((y - m) / w) ** 2));
      const move = (y: number): V3 => { const h = Math.max(0, y) / 190, a = 6.2832 * (1.3 * h - q), g = calm ? 0 : Math.min(1, h * 2.4) * bell(y, p, 34), b = calm ? 0 : Math.min(1, h * 2.4) * bell(y, p - 62, 38); return [15 * Math.min(1, h * 2.4) + 3.6 * h * Math.sin(a) - 24 * g + 14 * b, 7 * g - 4 * b, 5 * h * Math.sin(a + 1.2) + 16 * g - 8 * b]; };
      k.clay(`red${i}`, { parent: 'mast', group: 'red', res: 1, turn: 0.15, shadow: false }, (c) => {
        cloth(c, SWEEP, 18, move, 0, 1); cloth(c, FLAME, 14, move, -5, 2);
        cloth(c, TRAIN, 12, (y) => { const h = Math.min(0, y) / 134, a = 6.2832 * (1.1 * h + q); return [3.4 * h * Math.sin(a), 0, 5 * h * Math.sin(a + 1)]; }, -6, 4);
      });
    }

    // Far off, over the wall.
    ridge(k, 'hills', { at: [0, at(0, 84, -1200)[1], -1200], w: 2600, h: 90, d: 120, peaks: 7, seed: 5, colors: [0x7fb0a8, 0x5f9698], top: (u) => 0.5 + 0.4 * Math.abs(u - 0.5) });
    for (const [i, [x, z, h]] of [[-330, -420, 90], [360, -460, 100], [-520, -560, 100], [560, -640, 110]].entries()) roundTree(k, `t${i}`, { at: [x, at(0, 92, z)[1], z], h: h * 1.7, seed: i });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), breath = 0.8 * wave(t, 4), [up] = keys(t, [[0, 0], [0.3, 0], [0.345, -0.18], [0.41, 1.08], [0.46, 1], [0.7, 1], [0.82, 0], [0.999, 0]]), now = pose(up, breath);
    const [walk] = keys(t, [[0, 0], [0.36, 0], [0.62, 2], [0.999, 2]]); rideHorse(r, 'h', walk % 1, 'walk', { strides: 1, step: 0 });
    // It carries its head low and turns it to us; when the child cheers it lifts it a little.
    r.turn('h.neck', 0, 3, -23 + 7 * up + 1.2 * wave(t, 2)); r.turn('h.poll', 0, 4, 3 - 4 * up);
    idle(r, 'c', t, { calm: 0.5, blinks: [], mood: 'sleep' }); r.show('c.face', false); const m = [0.13, 0.62, 0.9].some((b) => Math.abs(t - b) < 0.008) ? 2 : up > 0.5 ? 1 : 0; for (const i of [0, 1, 2]) r.show(`look${i}`, i === m); strike(r, 'c', POSE, now); r.scale('c.skull', 1.14);
    const a = HAND(now); r.move('mast', (a[2] - H0[2]) * SMALL, (a[1] - H0[1]) * SMALL, -(a[0] - H0[0]) * SMALL);
    const d = Math.floor(t * DRAWINGS + 0.01), first = Math.round(0.37 * DRAWINGS), shown = d >= first && d < first + SURGE ? CALM + d - first : ((d - (d >= first ? first + SURGE : 0)) % CALM + CALM) % CALM;
    for (let i = 0; i < CALM + SURGE; i++) r.show(`red${i}`, i === shown);
    // The flowers look round at the child, those nearest first.
    for (let i = 0; i < 8; i++) { const late = 0.012 * [3, 2, 0, 1, 5, 3, 5, 7][i], [n] = keys(t - late, [[0, 0], [0.4, 0], [0.43, -0.15], [0.5, 1.1], [0.55, 1], [0.76, 1], [0.88, 0]]), to = [34, 28, 16, -34, 38, -40, -44, 42][i]; r.turn(`s${i}`, 0, 0, 1.4 * wave(time, 2, i * 0.21)); r.turn(`s${i}.head`, 3 * wave(time, 2, i * 0.21 - 0.1) + 12 * n, to * n, 0); }
    shine(r, 'sun', time, { rays: 10, open: false }); r.show('sun.lids', t > 0.2 && t < 0.31);
    r.camera(4 * wave(time, 1), 2 * wave(time, 1, 0.3), 0);
  },
  audio: { root: 'D4', scale: 'major', space: 0.4, layers: [{ type: 'birdsong', gain: 0.3 }, { type: 'wind', gain: 0.14 }, { type: 'pad', gain: 0.18 }, { type: 'harp', gain: 0.2 }], events: [{ type: 'chime', gain: 0.18, at: 0.31 }, { type: 'whoosh', gain: 0.26, at: 0.35 }, { type: 'sparkle', gain: 0.2, at: 0.42 }, { type: 'hoof', gain: 0.22, at: [0.45, 0.5, 0.5375, 0.6125] }] },
});
