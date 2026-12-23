/**
 * Eight of Swords. Bound and blindfolded among eight swords, she tries her bonds, listens, and stands still
 * again. Nothing holds her feet, and the wraps are loose: that is the card. Kept from Smith's: grey sky, red
 * robe with grey bandages round her arms, bare feet, black hair the wind lifts, five swords to her left and
 * three to her right, the tide pools in the mud, mauve hills, and the castle on its crag she cannot see.
 */
import { facet, type V3 } from '../../engine/clay';
import { noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { cloud } from '../../models/nature';
import { person, reach, SKIN, type Place, type Pose } from '../../models/people';
import { sword } from '../../models/regalia';
import { castle } from '../../models/towns';

const LOOP = 12, DRAWINGS = 96, TILT = 3, FLOOR = 42, SEA = 40;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, 366, TILT);
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const PLACE: Place & { sex: 'woman' } = { at: [-18, FLOOR, 0], rot: [0, -4, 1.6], scale: 2.03, sex: 'woman' };
let POSE: Pose = { body: [2, 0, 0], head: [7, -12, 5], legL: [-1, 0, 2], legR: [1, 0, -2], footL: [0, 26, 0], footR: [0, -30, 0] };
// Her wrists are tied together in the small of her back.
for (const [h, s] of [['handR', -1], ['handL', 1]] as const) POSE = reach(POSE, PLACE, h, [-19 + s * 6, FLOOR + 62 * 2.03, -26], { bend: [s * 0.1, -0.4, -1] });

/** The eight, on the card: pommel [x, y], foot [x, y], depth, turn about the blade. */
const SWORDS = [
  [16, 252, 23, 54, -52, 12], [-95, 194, -87, 12.5, 112, 10], [-83, 242, -77, 54, -56, 40], [-63, 251, -59, 53, -50, 14],
  [39.5, 254, 41, 51, -46, -10], [62, 259.6, 61, 53, -56, 8], [83.5, 251.6, 79, 47, -34, -12], [96.5, 247, 93, 49, -40, 16],
] as const;
const SIZE = 1.5;

// ---- the robe: [height, half width, depth in front, depth behind], in her own units from the hip
type Ring = readonly [number, number, number, number];
const TOP: Ring[] = [[36.6, 4.4, 4.6, 4.8], [33.8, 10, 6.6, 6.4], [31, 13.4, 8.2, 7.6], [24, 13.9, 10, 8.6], [15, 13.4, 10.4, 9], [5, 12.2, 9.2, 9], [-7, 11.6, 9.2, 9.2]];
const SKIRT: Ring[] = [[6, 11.4, 8.6, 8.6], [-8, 11.7, 9.2, 9.2], [-24, 11.3, 9.6, 9.6], [-42, 11.8, 10, 10.4], [-53, 13.2, 11, 11.6], [-59.5, 15.4, 12.4, 13]];
const ring = (R: readonly Ring[], y: number): Ring => { let i = 0; while (i < R.length - 2 && R[i + 1][0] > y) i++; const a = R[i], b = R[i + 1], t = (y - a[0]) / (b[0] - a[0]); return [y, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t]; };
const round = ([y, w, f, b]: Ring, a: number, grow = 1): V3 => [Math.sin(a) * w * grow, y, Math.cos(a) * (Math.cos(a) > 0 ? f : b) * grow];
/** Pen strokes down the cloth, long and broken off. */
const crease = (f: number, v: number) => { const i = Math.floor(f), a = 0.1 + 0.3 * Math.abs(Math.sin(i * 2.3)), b = 0.72 + 0.28 * Math.sin(i * 1.3 + 2); return i % 2 === 0 && v > a && v < b && Math.abs(f - i - 0.5) < 0.2 * Math.min(1, (v - a) * 7, (b - v) * 7); };
/** Folds from the shoulders down into the first wrap: angle and height, from and to. */
const CHEST = [[-1.25, -1.12, 32, 24], [-0.92, -0.72, 33.4, 25], [-0.7, -0.4, 31, 24], [0.66, 0.36, 32.4, 24], [0.98, 0.78, 32.6, 24.4], [1.3, 1.16, 31, 24]] as const;
const RED = 0xdd4a2f, DEEP = 0x8d2529, WRAP = 0xc3b6b9, FOLD = 0x83737f;

// ---- the tide pools, as they lie on the card: middle, half size
const POOLS = [[11, 40, 26, 3], [32, 31, 16, 5], [24, 22, 24, 7], [8, 15, 24, 3.4], [40, 2.5, 78, 5], [-40, 45.6, 17, 1.5], [64, 47.4, 40, 2.6], [-128, 20, 30, 7], [140, 24, 26, 8], [-60, -28, 60, 9], [70, -44, 60, 12], [-30, -86, 90, 14], [150, -90, 60, 16], [-170, -40, 50, 12]] as const;
/** Below zero in a pool. */
const pool = (x: number, z: number): number => {
  const a = TILT / 57.2958, c = Math.cos(a), s = Math.sin(a), h = FLOOR - 183, d = 760 - z * c - h * s, X = (x * 760) / d, Y = 183 + (760 * (h * c - z * s)) / d, U = X + 30 * (noise(Y / 4.2, 5) - 0.5), w = 0.55 * (noise(X / 19, Y / 5) - 0.5);
  return Math.min(...POOLS.map(([px, py, rx, ry]) => Math.hypot((U - px) / rx, (Y - py) / ry) - 1)) + w;
};

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xd9d1d5], [0.3, 0xd9d1d5], [0.7, 0xbdb4c2], [1, 0x9b92aa]] });
    k.light({ dir: [-0.66, 0.74, 0.56], tones: [[0.36, 0.30, 0.46], [0.62, 0.55, 0.68], [1, 1, 1]], ink: 0.6, area: { r: 210, at: [0, 120, 0] }, fog: { color: 0xd9d1d5, near: 820, far: 2000, max: 0.55 } });
    k.world({ eye: [-22, 214, 560], at: [0, 184, 0], fit: [236, 366], yaw: 38, pitch: [-8, 28] });

    // The shore at low tide: ochre mud in long bands, pools of sky between.
    k.land({ rect: [-560, -190, 560, 440], cell: 5, texel: 1.25, height: (x, z) => FLOOR + 2.4 * (noise(x / 60, z / 26) - 0.5) - 7 * smooth(0.14, -0.1, pool(x, z)) - 34 * smooth(-134, -190, z + 26 * (noise(x / 50, 7) - 0.5)), color: (x, z) => {
      const p = pool(x, z), n = noise(x / 74 + 3, z / 17), v = z + 24 * noise(x / 70, z / 50);
      if (p < 0.12 || (Math.abs(p - 0.4) < 0.075 && noise(x / 24, z / 24) > 0.42) || (Math.abs(p - 0.85) < 0.07 && noise(x / 30 + 5, z / 30) > 0.52)) return 0x7c4a3e;
      if ([-104, -76, -20, 12, 34, 66, 92, 150, 220, 300].some((q, i) => Math.abs(v - q) < 6 && Math.abs(v - q - (i % 3) * 4 * noise(x / 20, i)) < Math.min(1.5, 12 * (noise(x / 38 + i * 5, i) - 0.52)))) return 0x7c4a3e;
      return n > 0.62 ? 0xb8a35a : n > 0.36 ? 0xcf9152 : 0xb87446;
    } });
    k.water({ y: 21, rect: [-2400, -420, 2400, -130], colors: [0x6fb6d2, 0x92cde0, 0xe4f3f4], scale: 7, swell: 0.5, shine: 0.2 });
    k.water({ y: SEA, rect: [-700, -128, 700, 520], colors: [0x6fb6d2, 0x92cde0, 0xe4f3f4], scale: 5, swell: 1.3, shine: 0.12, ripples: [[8, 14], [-60, -22], [48, 74]] });
    // Mauve hills across the water.
    k.land({ rect: [-2400, -760, 2400, -306], cell: 16, texel: 2, shade: 0.6, height: (x, z) => 14 + (10 + 22 * noise(x / 80 + 5) ** 1.6 + 4 * noise(x / 26, 4)) * smooth(-306, -340, z) - 90 * smooth(-380, -760, z), color: (x, z) => (noise(x / 120, z / 14) > 0.55 ? 0x94707f : 0xb08d9a) });
    castle(k, 'castle', 'swords-08', { at: at(48, 76, -345), scale: 1.56 });

    // Eight swords, driven into the mud.
    SWORDS.forEach(([px, py, fx, fy, z, spin], i) => {
      const F = at(fx, fy, z), P = at(px, py, z), dx = P[0] - F[0], dy = P[1] - F[1], o = { parent: `s${i}`, at: [0, Math.hypot(dx, dy) - 6.6 * SIZE, 0] as V3, rot: [180, spin, 0] as V3 };
      k.pivot(`s${i}`, { at: F, rot: [0, 0, -Math.atan2(dx, dy) * 57.2958], group: `s${i}`, shade: 0.25 });
      if (i) k.copy(`s${i}.s`, 's0.s', o); else sword(k, 's0.s', { ...o, kind: 'plain', size: SIZE, long: 134, steel: 0x86c5e0, grip: 0xb9dcea });
    });

    person(k, 'w', POSE, { ...PLACE, skin: SKIN.warm, face: { mood: 'sad' }, hair: { style: 'locks', color: 0x231c28, light: 0x43384a, len: 1.1 }, top: { color: RED, sleeves: 'tight', neck: 'none' }, hands: { L: 'flat', R: 'flat' } });
    // Robe: the arms are inside it.
    const N = 30;
    k.clay('robe', { parent: 'w.body', group: 'w', res: 2, turn: 0.34 }, (c) => c.sheet(facet((u, v) => {
      const i = Math.round(u * N) % N, j = Math.round(v * 6), a = (i / N) * Math.PI * 2 + 0.02;
      return round(TOP[j], a, 1 + (i & 1 ? 1 : -1) * [0, 0.02, 0.035, 0.045, 0.05, 0.06, 0.07][j] * (0.7 + 0.5 * Math.sin(i * 2.1)));
    }, N, 6), 1.2, (u, v, side) => {
      const j = Math.min(5, Math.floor(v * 6)), y = TOP[j][0] + (TOP[j + 1][0] - TOP[j][0]) * (v * 6 - j), a = u * Math.PI * 2, x = Math.abs(Math.sin(a)) * ring(TOP, y)[1], V = (y - 24.6) * 0.47;
      if (side > 0) return DEEP;
      if (Math.cos(a) > 0 && x < V) return x > V - 0.7 ? DEEP : SKIN.warm;
      return crease(u * N, (31.5 - y) / 34) || CHEST.some(([a0, a1, y0, y1]) => { const q = (y0 - y) / (y0 - y1); return q > 0 && q < 1 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a)) - a0 - (a1 - a0) * q) < 0.05 * Math.min(1, 4 * q); }) ? DEEP : RED;
    }));
    k.clay('skirt', { parent: 'w.hips', group: 'w', res: 1.2, turn: 0.34, wave: { from: [0, -14, 0], along: [0, -46, 0], amp: [1.1, 0, 0.8], cycles: 1, waves: 0.5 } }, (c) => c.sheet(facet((u, v) => {
      const i = Math.round(u * N) % N, j = Math.round(v * 5), a = (i / N) * Math.PI * 2 + 0.02, p = round(SKIRT[j], a, 1 + (i & 1 ? 1 : -1) * [0.03, 0.05, 0.08, 0.1, 0.12, 0.13][j] * (0.75 + 0.45 * Math.sin(i * 2.1)));
      return [p[0] + [0, 0, 0.2, 0.8, 1.8, 3.4][j], p[1] + (j === 5 ? 1.2 * Math.sin(i * 1.9) + 3.4 * Math.max(0, Math.sin(a)) : 0), p[2]];
    }, N, 5), 1.2, (u, v, side) => (side > 0 ? 0x5e1a2a : crease(u * N + 1, v) || crease(u * N + 8, v * 0.9 + 0.1) ? DEEP : RED)));
    // The bandages: [height at her right, at her left, width]. Loose enough to slip.
    ([[23.4, 24.4, 3.3], [16.6, 17.8, 3.4], [13, 3.4, 5.6], [8.6, 0.6, 3], [-4.6, 2, 6.4]] as const).forEach(([a0, a1, h], n) => k.clay(`wrap${n}`, { parent: 'w.body', group: `wrap${n}`, res: 1.8, turn: 0.2 }, (c) => c.sheet(facet((u, v) => {
      const a = u * Math.PI * 2, y = (a0 + a1) / 2 + (Math.sin(a) * (a1 - a0)) / 2 - 1.1 * Math.cos(a) + (0.5 - v) * h, p = round(ring(TOP, y), a);
      const l = Math.hypot(p[0], p[2]), g = 1 + (1.1 + (n > 1 ? 0.5 : 0) + (v > 0.2 && v < 0.8 ? 0.35 : 0)) / l;
      return [p[0] * g, y, p[2] * g];
    }, 24, 3), 0.9, (u, v, side) => (side > 0 ? FOLD : h > 5 && Math.abs(v - 0.34 - 0.14 * Math.sin(u * 9 + n)) < 0.05 && Math.sin(u * 23 + n * 2) > -0.3 ? FOLD : WRAP))));
    // Blindfold, and the ends of the knots in the wind.
    k.clay('blind', { parent: 'w.skull', group: 'blind', res: 3, soft: 0.3 }, (c) => c.at([0.2, 10.6, -0.8], [-4, 0, 6], () => c.plate([[-3.2, 8.4, 8.8, 0, -0.2], [-0.4, 9.9, 9.8, 0.4, -0.5], [3, 10, 9.9, 0.4, -0.7]], (x, y, z) => (z > 0 && (Math.abs(y - 0.9 - 0.022 * (x - 2) ** 2) < 0.24 && x > -6 || Math.abs(y + 1.3 - 0.03 * (x + 1) ** 2) < 0.24 && x < 5) ? FOLD : 0xded5d6), { n: 14, turn: 12 })));
    const tail = (name: string, parent: string, p: V3, len: number, w: number, drop: number, color: number) => k.clay(name, { parent, at: p, group: name, res: 1.8, turn: 0.2, wave: { from: [0, 0, 0], along: [len, 0, 0], amp: [0, 2.2, 2.6], cycles: 4, waves: 0.9 } }, (c) => c.sheet(facet((u, v) => [u * len, (0.5 - v) * w * (0.8 + 0.5 * u) - drop * u * u, 1.6 * Math.sin(u * 5 + v)], 5, 1), 0.8, color));
    tail('knot0', 'w.body', [13.6, 17.6, -5], 13, 3, 5, WRAP); tail('knot1', 'w.body', [12.6, 15.6, -7], 10, 2.8, 8, 0xae9fa6);
    tail('knot2', 'w.skull', [8.4, 10.6, -4.6], 14, 2.6, 5, 0xded5d6);
    // Hair the wind has pulled loose.
    k.clay('blown', { parent: 'w.skull', group: 'w.hair', res: 2.4, soft: 0.5, turn: 0.2, wave: { from: [5, 6, -2], along: [16, -4, 0], amp: [0, 1.2, 1], cycles: 3, waves: 0.6 } }, (c) => {
      ([[7, 8, -2, 13, 6], [7, 6, -2, 16, 2.4], [6, 4, -3, 14, -1.4], [5, 3, -4, 10, -4.6]] as const).forEach(([x, y, z, len, y1], i) => c.tube([[x - 2, y + 2, z], [x + 2, y + 1, z], [x + len * 0.55, (y + y1) / 2 - 1.6, z + 1], [x + len, y1, z]], [1.6, 2.3, 1.6, 0.25], i % 2 ? 0x43384a : 0x231c28, 0.6));
    });
    // The mop above and below the band, bushy where the band squeezes it.
    k.clay('mop', { parent: 'w.skull', group: 'w.hair', res: 2.4, soft: 0.5, turn: 0.2 }, (c) => {
      ([[4.6, 2.4, -3, 3.2, 0], [-4.6, 2.4, -3, 3.2, 0], [-7.6, 6.4, 1, 2.5, 30], [-7.2, 3, 0, 2.2, -20], [7.6, 6, 0.4, 2.6, -30], [7, 2.6, -1, 2.3, 24], [-7, 14.8, 1, 2.7, 24], [-3.6, 17.4, 3.4, 2.9, 60], [1.4, 18.2, 3.2, 3, 96], [6, 16.4, 1.6, 2.9, 140], [8, 14.4, -2, 2.4, 160], [0, 19, -3, 3.4, 90], [-5, 17.6, -3.4, 3, 40]] as const).forEach(([x, y, z, s, a], i) => c.at([x, y, z], [0, 0, a], () => c.ball(0, 0, 0, [s * 0.86, s * 1.2, s], i % 3 === 1 ? 0x43384a : 0x231c28)));
    });

    // High above, where only a tall screen looks: a slow grey sky.
    cloud(k, 'c0', { kind: 'wisp', at: [-150, 590, -700], w: 420, h: 70, seed: 3, colors: [0xcfc6cf, 0xc2b8c5, 0xb0a5b6] });
    cloud(k, 'c1', { kind: 'wisp', at: [230, 740, -760], w: 520, h: 90, seed: 5, colors: [0xc6bcc8, 0xb7adbd, 0xa498ad] });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    // One pull: she gathers herself, draws her shoulders together and turns into the wraps. They tighten; one slips, and its loose end with it.
    // She stops, and lifts her head: the water. Nothing holds her feet. Then she lets her breath go, and stands still again.
    const [pull, slip, hear, sag] = keys(t, [[0, 0, 0, 0, 0], [0.052, 0, 0, 0, 0], [0.104, -0.6, 0, 0, 0], [0.156, -0.6, 0, 0, 0], [0.198, 1, 0, 0, 0], [0.302, 1, 0, 0, 0], [0.323, 1.35, 1, 0, 0], [0.417, 1.25, 1, 0, 0], [0.5, 0.25, 1, 0.5, 0], [0.552, 0.2, 1, 1, 0], [0.781, 0.2, 1, 1.2, 0], [0.834, -0.6, 0.4, 0.1, 1], [0.865, -0.6, 0.1, 0, 1], [0.938, 0, 0, 0, 0]]);
    const strain = smooth(0.18, 0.21, t) * smooth(0.43, 0.4, t), tremble = strain * 0.8 * Math.sin(t * DRAWINGS * 1.5708), breath = wave(t, 3) * (1 - 0.6 * strain), up = Math.max(0, pull);
    r.turn('w', 0, 0, -2.4 * pull);
    r.turn('w.body', 3.5 * up + 0.6 * breath + 3.5 * sag, 16 * pull + tremble, 8.5 * pull);
    // Under strain the upper wrap rides up at her left and the broad one is dragged the other way.
    r.turn('wrap0', 0, 0, 4 * up); r.move('wrap0', 1.65 * up, 0, 0); r.turn('wrap2', 0, 0, -3 * up); r.move('wrap2', -0.4 * up, 0, 0); r.turn('wrap4', -2.6 * up, 0, -5 * pull);
    r.turn('w.head', 6 * up + 0.8 * breath - 13 * hear + 6 * sag, -15 * pull + 30 * hear, -4 * pull - 7 * hear);
    // The wrap that gives: down at her left, where the knot is.
    r.turn('wrap1', 0, 0, -16 * slip); r.move('wrap1', -4.6 * slip, -2 * slip, 0); r.scale('wrap1', 1 + 0.05 * slip);
    for (const n of ['knot0', 'knot1']) r.move(n, 0.2 * slip, -5 * slip, 0); r.turn('knot0', 0, 0, -34 * slip); r.turn('knot1', 0, 0, -16 * slip);
    r.camera(4 * wave(time, 1), 2 * wave(time, 1, 0.3), -8 * hear);
  },
  audio: { root: 'D3', scale: 'minor', space: 0.6, layers: [{ type: 'wind', gain: 0.35, tone: 0.3 }, { type: 'sea', gain: 0.18, rate: 0.5 }, { type: 'drip', gain: 0.3 }, { type: 'pad', gain: 0.16, tone: 0.3 }], events: [{ type: 'creak', gain: 0.24, at: [0.178, 0.313] }, { type: 'splash', gain: 0.08, at: 0.425 }, { type: 'sigh', gain: 0.46, at: 0.792 }] },
});
