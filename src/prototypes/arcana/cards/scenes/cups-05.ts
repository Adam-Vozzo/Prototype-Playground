/**
 * Five of Cups. Three cups lie spilled before him and he sees nothing else. The wine creeps toward his feet, a sob goes
 * through the black cloak; then his head comes round, very slowly, to the two that still stand behind him,
 * and gives up before it gets there.
 * Kept from Smith's card: the black cloak with its few white fold lines, bowed grey-streaked head, pale boots, the
 * tan floor with its hard edge, red and green spilled, the river, the bridge with two eyes, the yellow ruin
 * among dark trees, the bare mauve sky.
 */
import { facet, type Clay, type V3 } from '../../engine/clay';
import { noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { cloud, ridge, riverbed, winding } from '../../models/nature';
import { look, person, reach, SKIN, type Place, type Pose } from '../../models/people';
import { leaf, roundTree, SHAPE, spot as grow } from '../../models/plants';
import { cup } from '../../models/regalia';
import { bridge, castle } from '../../models/towns';
import { kite, STONE } from '../../models/places';

const LOOP = 14, DRAWINGS = 112, H = 366, TILT = 8;
const CLOAK = 0x2e2735, THREAD = 0xc2b4bf, HAIR = 0x2e2734, WINE = 0xae2530, DARK = [0x4d7550, 0x35594a, 0x26443f, 0x182c30] as const;
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const on = (x: number, y: number, z: number): V3 => onCard(x, y, z, H, TILT);
/** Where the picture's point (x, y) lies on level ground of height `level`. */
const lying = (x: number, y: number, level: number): V3 => { let a = -4000, b = 500; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (on(x, y, m)[1] > level) b = m; else a = m; } return on(x, y, a); };

// ---- the land
const FLOOR = on(0, 17, 0)[1], FIELD = FLOOR - 8, WATER = FIELD - 4, EDGE = lying(0, 58, FLOOR)[2], CREST = lying(0, 112, FIELD)[2];
/** The river as printed: [x, near bank, far bank]. It comes from under the bridge and leaves on the left. */
const BANKS = [[62, 95, 107], [36, 93, 104], [-16, 92, 102], [-65, 86, 98], [-104, 73, 88]] as const, BRIDGE = lying(68, 103, WATER), LEGS = 14;
const RIVER = winding([[BRIDGE[0] + 60, -900, 30], [BRIDGE[0] + 8, -620, 26], [BRIDGE[0], BRIDGE[2] + 8, 26], ...BANKS.map(([x, a, b]) => { const p = lying(x, a, WATER), q = lying(x, b, WATER); return [(p[0] + q[0]) / 2, (p[2] + q[2]) / 2, (p[2] - q[2]) * 0.42] as const; }), [-310, -232, 26], [-560, -270, 30], [-950, -300, 34]]);
const mound = (x: number, z: number) => 36 * smooth(62, 175, x) * smooth(-420, -330, z) * smooth(EDGE - 4, EDGE - 70, z) + 14 * Math.exp(-(((x + 120) / 90) ** 2) - ((z - CREST + 14) / 40) ** 2);
const meadow = (x: number, z: number) => FIELD + 3 * (noise(x / 70 + 2, z / 50) - 0.5) + mound(x, z) - 0.34 * Math.max(0, CREST - z), bed = riverbed(meadow, RIVER, WATER, { depth: 5, bank: 9 });
/** Behind the crest the land falls away, and the river's banks with it. */
const field = (x: number, z: number) => { const t = smooth(CREST, CREST - 40, z); return bed(x, z) * (1 - t) + (t && meadow(x, z) * t); };
const land = (x: number, z: number) => (z > EDGE ? FLOOR : z > EDGE - 5 ? FLOOR + ((FIELD - FLOOR) * (EDGE - z)) / 5 : field(x, z));

// ---- the mourner
const SIZE = 2.42, AT = on(27, 17, 0), PLACE: Place = { at: AT, rot: [0, -100, 0], scale: SIZE };
const POSE = ((): Pose => {
  let p: Pose = { body: [8, 0, 0], head: [58, 4, 0], armL: [-12, 0, -8], foreL: [-6, 0, 0], armR: [-12, 0, 8], foreR: [-6, 0, 0] };
  p = { ...reach(p, PLACE, 'footL', on(20, 27, 12), { bend: [-1, 0, 0.1] }), footL: [4, 4, 0] };
  return { ...reach(p, PLACE, 'footR', on(33, 28, -14), { bend: [-1, 0, 0.1] }), footR: [2, -8, 0] };
})();
/** Which ridges of the cloak carry a white thread, of 26 folds round from its front opening. */
const THREADS = [3, 5, 7, 9, 11, 15, 17, 19, 21, 23] as const;
/** The mass of his hair: middles and radii. */
const MOP: readonly (readonly [V3, V3])[] = [[[0, 11.4, -1.5], [6.9, 8.4, 7.9]], [[0, 6, -5.4], [5.4, 5, 4]], [[4.3, 9, -2.2], [2.9, 5.4, 5.4]], [[-4.3, 9, -2.2], [2.9, 5.4, 5.4]]];

// ---- what is spilled: rounds that run together, [x, y, radius] in the picture
type Pool = readonly (readonly [number, number, number])[];
const RED: Pool = [[-118, 47, 16], [-103, 50, 10], [-106, 31, 11], [-99, 20, 10], [-116, 18, 14], [-92, 14, 6]], BETWEEN: Pool = [[-70, 54, 8], [-60, 53, 10], [-50, 52, 8]], GREEN: Pool = [[-60, 5, 7], [-51, 9.5, 8], [-41, 8, 7], [-47, 3, 9], [-34, 3, 6]];
/** The way the wine creeps, toward his boots. */
const CREEP: Pool = [[-41, 51, 6.5], [-32, 49.5, 6], [-25, 47, 6], [-19, 43, 5.6], [-15, 38.5, 5.8], [-13, 34, 5.2], [-10, 30, 5], [-6.5, 26.5, 4.6]];
/** On the floor, in scene units; `run` strings the rounds together into one tongue, fuller at its head. */
const rounds = (P: Pool, run = false): [number, number, number][] => {
  const Q = P.map(([x, y, r]): [number, number, number] => { const p = lying(x, y, FLOOR); return [p[0], p[2], r]; });
  return run ? Q.flatMap((p, i) => { const q = Q[i + 1]; if (!q) return [[p[0], p[1], p[2] * 1.15] as [number, number, number]]; const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 3); return Array.from({ length: n }, (_, j): [number, number, number] => { const t = j / n; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, (p[2] + (q[2] - p[2]) * t) * (0.62 + 0.16 * Math.sin((i + t) * 5))]; }); }) : Q;
};
const pool = (c: Clay, Q: readonly (readonly [number, number, number])[], col: number, shine: number, seed: number): void => {
  const xs = Q.flatMap(([x, , r]) => [x - r - 3, x + r + 3]), zs = Q.flatMap(([, z, r]) => [z - r - 3, z + r + 3]);
  const d = (x: number, z: number) => { let s = 0; for (const [a, b, r] of Q) s += Math.exp((r - Math.hypot(x - a, z - b)) / 2.2); return -2.2 * Math.log(s) + 2.6 * (noise(x / 5 + seed, z / 5) - 0.5); };
  c.shape([Math.min(...xs), FLOOR - 1, Math.min(...zs), Math.max(...xs), FLOOR + 1.1, Math.max(...zs)], (x, y, z) => Math.max(d(x, z) * 0.6, y - FLOOR - 1), (x, _y, z) => { const e = d(x, z); return e < -2.4 && e > -3.8 && noise(x / 9 + seed, z / 9 + 4) > 0.5 ? shine : col; });
};

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xd2beb4], [-0.05, 0xc8b3ab], [0.12, 0xb8a4a1], [0.4, 0xa3919a], [0.8, 0x83778c]] });
    k.light({ dir: [0.27, 0.8, 0.74], tones: 'day', ink: 0.6, area: { r: 240, at: [0, 130, -20] }, fog: { color: 0xc8b3ab, near: 1000, far: 2600, max: 0.7 } });
    k.world({ eye: [0, 170, 600], at: [0, 184, 0], fit: [226, 366], yaw: 40, pitch: [-8, 32] });

    // ---- the floor he stands on, the field, the river
    k.land({
      rect: [-640, -560, 640, 330], cell: 6, texel: 0.9, height: land, color: (x, z) => {
        if (z > EDGE) { const v = z / 17, j = Math.floor(v), q = Math.abs(v - j - 0.5) + 0.02 * Math.sin(x / 9); return z < EDGE + 3 ? 0x8a6c48 : q < 0.045 && noise(x / 26 + j * 3.7, j) > 0.7 ? 0xb8985a : noise(x / 70 + 6, z / 30) > 0.6 ? 0xdcc079 : 0xd3b56a; }
        const d = RIVER(x, z); return d < 2.6 ? 0x5d7a3c : noise(x / 54 + 1, z / 20 + 3) > 0.56 ? 0x9aab54 : 0x87994a;
      },
    });
    k.water({ y: WATER, rect: [-640, CREST + 6, 640, EDGE - 8], colors: [0x5aa9c6, 0x86c6da, 0x35688a], scale: 7, flow: [-1.6, 0.25], shine: 0.45 });
    k.land({ rect: [-2600, -1700, 2600, -560], cell: 26, texel: 3, shade: 0.7, height: (x, z) => -430 + 40 * noise(x / 300, z / 240), color: 0x9a9a68 });
    // Hills only where the picture ends.
    ridge(k, 'far', { at: [0, -420, -1500], w: 5200, h: 780, peaks: 13, seed: 6, kind: 'fells', colors: [0xab98a2, 0x92808f], top: (u) => 0.08 + 0.8 * smooth(330, 1500, Math.abs((u - 0.5) * 5200)) });

    // Its arches stand on straight legs, high enough to be seen over the cups.
    bridge(k, 'bridge', { at: [BRIDGE[0], WATER - 1 + LEGS, BRIDGE[2]], w: 104, h: 42 - LEGS, d: 26, shade: 0.7 });
    k.clay('bridge.legs', { parent: 'bridge', group: 'bridge', res: 1, shade: 0.7 }, (c) => {
      const S = STONE.grey; for (const [a, b] of [[-52, -31.2], [-4.2, 4.2], [31.2, 52]] as const) c.slab([a, -LEGS, -13], [b, 0, 13], [3, 1, 1], (x, _y, z) => (z > 12.9 || x < -51.9 || x > 51.9 ? S.base : S.line));
      for (const x of [-4.3, 0] as const) kite(c, [x, -LEGS, x ? 13 : 20], [x + 4.3, -LEGS, x ? 20 : 13], [x, 0, x ? 13 : 20], [x + 4.3, 0, x ? 20 : 13], S.base);
    });
    const hill = on(-71, 114, CREST + 6); castle(k, 'ruin', 'cups-05', { at: [hill[0], land(hill[0], hill[2]) - 3, hill[2]], scale: 1, shade: 0.8 });
    ([[-101, 147, 16, 36, 2], [-88, 139, -8, 26, 5], [-54, 137, -6, 22, 3], [-46, 128, 4, 16, 9], [-28, 135, 0, 25, 7], [-140, 138, 8, 34, 4], [-200, 132, 0, 40, 6], [130, 146, 20, 36, 3], [210, 150, 10, 44, 8]] as const).forEach(([X, top, dz, w, seed], i) => { const z = CREST - 2 + dz, p = on(X, top, z), g = land(p[0], z); roundTree(k, `tree${i}`, { at: [p[0], g - 2, z], h: p[1] - g + 2, w: w * 1.5, trunk: 0.12, far: true, seed, greens: DARK, wind: 0.6 }); });

    // ---- him
    person(k, 'm', POSE, { ...PLACE, skin: SKIN.warm, face: { mood: 'sad', gaze: true, brow: 0x2a2029 }, hair: { style: 'none', color: HAIR }, top: { color: CLOAK, sleeves: 'tight', neck: 'high' }, legs: { color: CLOAK, shoe: 'none' }, hands: { L: 'fist', R: 'fist' } });
    // Pale boots, laced.
    for (const f of ['L', 'R'] as const) k.clay(`boot${f}`, { parent: `m.foot${f}`, group: 'm', res: 2.6, soft: 0.4 }, (c) => {
      c.profile([[-3.2, -4], [-3, 9], [2.4, 9], [2.6, 1.6], [6, -0.6], [9.4, -2.2], [9.8, -4]], (x, z) => Math.abs(x) - 2.5 - Math.max(0, Math.min(3, z)) * 0.1 + Math.max(0, z - 5) * 0.26, 0xe6d6a4);
      c.plate([[-1, 2.6, 2.9, 0, -0.3], [9, 3.9, 4.3, 0, -0.3]], 0xe6d6a4, { n: 8 });
      c.tint(() => { for (const y of [1.4, 3.6, 5.8]) c.box(0, y, 2.4, 3, 0.55, 2.4, 0, 0x5d4636); c.box(0, -3.8, 3, 9, 0.8, 16, 0, 0x8a6c48); });
    });
    // Black hair with light in it, combed back and tied at the nape; the front has fallen over his brow.
    k.clay('hair', { parent: 'm.skull', group: 'm.hair', res: 3, turn: 0.2, soft: 0.6 }, (c) => {
      for (const [p, q] of MOP) c.ball(p[0], p[1], p[2], q, HAIR);
      c.cut(() => c.shape([-4.7, -3, 1, 4.7, 13.6, 12], (x, y, z) => Math.max(Math.hypot(x / 4.7, (y - 5) / 8.6) - 1, (1.2 - z) / 5) * 4.7, HAIR));
      for (const [x, X, Y, Z] of [[-1.6, -4.8, 8.6, 6.8], [-0.4, -2.8, 12.2, 8], [1.8, 1.2, 13, 8.4], [3.4, 5.2, 10, 6.6]] as const) c.tube([[x, 17.4, 2.6], [(x + X) / 2, 15.8, 6.6], [X, Y, Z]], [1.7, 1.9, 0.3], HAIR, 0.75);
      // The knot.
      c.mirror(() => c.at([1.7, 2.6, -9], [0, 0, 24], () => c.ball(0, 0, 0, [2, 1.2, 1.1], HAIR)));
      c.ball(0, 2.6, -9.2, 1.1, HAIR);
    });
    k.clay('strands', { parent: 'm.skull', group: 'm.hair', res: 3, turn: -1, shadow: false }, (c) => {
      // Combed from the brow over the crown to the knot.
      const O: V3 = [0, 10, -2], point = (over: number, side: number): V3 => {
        const D: V3 = [Math.sin(side), Math.cos(side) * Math.sin(over), Math.cos(side) * Math.cos(over)];
        const far = Math.max(...MOP.map(([p, q]) => { const o = [0, 1, 2].map((i) => (O[i] - p[i]) / q[i]), e = [0, 1, 2].map((i) => D[i] / q[i]), A = e[0] ** 2 + e[1] ** 2 + e[2] ** 2, B = o[0] * e[0] + o[1] * e[1] + o[2] * e[2], w = B * B - A * (o[0] ** 2 + o[1] ** 2 + o[2] ** 2 - 1); return w > 0 ? (Math.sqrt(w) - B) / A : 0; })) + 0.22;
        return [O[0] + D[0] * far, O[1] + D[1] * far, O[2] + D[2] * far];
      };
      for (const s of [1, -1]) for (const [side, from, to, w] of [[0.4, 0.8, 2.9, 0.9], [0.55, 1.2, 3.8, 1], [0.72, 0.4, 3.8, 1.1], [0.88, 0.5, 2.6, 0.8], [1.02, 0.9, 4, 1], [1.2, 0.3, 3.9, 0.8]] as const) {
        const P = Array.from({ length: 11 }, (_, i): [V3, V3] => { const t = i / 10, over = from + (to - from) * t, a = side * (1 - 0.4 * t * t) * s, h = (0.036 * w * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.07))) / Math.max(0.5, Math.abs(Math.cos(side))) ** 0.2; return [point(over, a - h), point(over, a + h)]; });
        for (let i = 0; i < 10; i++) kite(c, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], THREAD);
      }
    });
    // The cloak: shut in front, a few stiff folds from the shoulder to the hem, a white thread along each.
    const SWAY = { from: [0, 70, 0], along: [0, -60, 0], amp: [0.9, 0, 0.7], cycles: 2, waves: 0.6 } as const, shell = facet((u, v) => {
      const n = 26, i = Math.round(u * n) % n, j = Math.round(v * 7), a = u * Math.PI * 2, C = Math.cos(a), S = Math.sin(a), lift = 5 * Math.max(smooth(0.72, 0.95, C), smooth(-0.8, -0.95, C)) + 1.4 * (i & 1);
      const [y, zc, rz, rx, d] = [[96.4, 6, 4.8, 5.4, 0], [94.6, 5.6, 7.4, 9, 0.01], [92.4, 5.2, 9.8, 13, 0.015], [87, 4.9, 11, 15.4, 0.02], [70, 4.2, 12.2, 16, 0.03], [44, 4, 13.1, 16.6, 0.045], [26, 4.2, 13.4, 17, 0.06], [14.5 + lift, 3.9, 14, 17.4, 0.075]][j], f = 1 + (i & 1 ? d : -d);
      return [S * rx * f, y, zc + C * rz * f];
    }, 26, 7);
    k.clay('cloak', { parent: 'm', group: 'm.cloak', res: 0.62, turn: 0.18, wave: SWAY }, (c) => c.sheet(shell, 1.3, (_u, _v, side) => (side > 0 ? 0x5b3a4c : CLOAK)));
    k.clay('threads', { parent: 'cloak', group: 'm.cloak', res: 2, turn: -1, shadow: false, ink: false, wave: SWAY }, (c) => {
      /** A stroke on the cloth from v0 to v1, w wide, laid over the ridge of a fold. */
      const line = (u: number, v0: number, v1: number, w: number, col: number) => {
        // Bends just where the cloth bends, so the two sway as one.
        const V = [v0, ...Array.from({ length: 8 }, (_, i) => i / 7).filter((v) => v > v0 + 0.01 && v < v1 - 0.01), v1], n = V.length - 1, at = (x: number, v: number): V3 => { const p = shell(((x % 1) + 1) % 1, v) as V3, a = u * 6.2832; return [p[0] + Math.sin(a) * 0.86, p[1], p[2] + Math.cos(a) * 0.86]; };
        for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
          const [A, B, C, D] = [i, i + 1].flatMap((j) => { const v = V[j], t = (v - v0) / (v1 - v0), h = w * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.12))) * 0.0055; return [at(u, v), at(u + s * h, v)]; });
          // Light only on its outer face, so no thread shows from behind along the edge of the cloak.
          c.sheet(Object.assign((a: number, b: number): V3 => { const g = Math.min(1, a * 2), q = Math.min(1, b * 2); return [0, 1, 2].map((m) => (A[m] + (B[m] - A[m]) * g) * (1 - q) + (C[m] + (D[m] - C[m]) * g) * q) as unknown as V3; }, { grid: [-1e6, -1e6] as const }), 1e-9, (_a, _b, side) => (side === -s ? col : CLOAK));
        }
      };
      THREADS.forEach((q, i) => line(q / 26, i % 3 === 2 ? 0.2 : 0.13, [0.985, 0.8, 0.94][i % 3], 0.78, THREAD));
      line(0, 0.1, 1, 0.6, 0x120d17);
    });
    k.clay('collar', { parent: 'm', group: 'm.cloak', res: 1.8 }, (c) => { c.plate([[93.6, 7.2, 6.4, 0, 5.8], [97.4, 5.8, 5, 0, 6.2], [99, 5.2, 4.6, 0, 6.8]], 0x453b4d, { n: 9 }); });

    // ---- the cups: three lying, two standing
    const lie = (n: string, X: number, Y: number, yaw: number, roll = 0) => { const p = lying(X, Y, FLOOR + 15.4); cup(k, n, { h: 63, wide: 1.1, at: p, rot: [roll, yaw, 90], group: n }); };
    lie('a', -60, 65, -16); lie('b', -67, 44.5, 4); lie('c', -59, 26, 27);
    for (const [n, X, Y, yaw] of [['d', 68, 33, 12], ['e', 79, 6, -8]] as const) cup(k, n, { h: 62, wide: 1.12, stand: true, at: lying(X, Y, FLOOR), rot: [0, yaw, 0], group: n });
    const FLAT = { shadow: false, turn: -1 } as const;
    k.clay('red', { ...FLAT, res: 0.9 }, (c) => pool(c, rounds(RED), WINE, 0xd5525a, 1));
    k.clay('red2', { ...FLAT, res: 0.9 }, (c) => pool(c, rounds(BETWEEN), WINE, 0xd5525a, 2));
    k.clay('green', { ...FLAT, res: 0.9 }, (c) => pool(c, rounds(GREEN), 0x5fae88, 0xa2d8b4, 3));
    CREEP.forEach((_, i) => k.clay(`creep${i}`, { ...FLAT, group: 'red2', res: 0.9 }, (c) => pool(c, rounds([BETWEEN[2], ...CREEP.slice(0, i + 1)], true), WINE, 0xd5525a, 5)));
    // One wink of light on a lip behind his back.
    k.clay('wink', { ink: false, shadow: false, res: 1.6 }, (c) => c.glow(6, () => { for (let i = 0; i < 4; i++) leaf(c, grow([0, 0, 0], [Math.sin((i * Math.PI) / 2), Math.cos((i * Math.PI) / 2), 0], [0, 0, 1]), SHAPE.kite, i % 2 ? 7 : 11, 0xfffbe2, { wide: 0.7, fold: 0, droop: 0 }); }));

    ([[-150, 470, 460, 3], [230, 380, 420, 6], [60, 640, 520, 9], [-420, 330, 460, 5]] as const).forEach(([X, Y, w, seed], i) => cloud(k, `sky${i}`, { kind: 'wisp', at: on(X, Y, -1100), w, h: 60, seed, colors: [0xd8c8c0, 0xc4b1ae, 0xa7959c], ink: 'soft' }));
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), breath = wave(t, 4);
    // Two sobs; the head comes round and stops short; it drops again, lower than before; a last sob.
    const sob = [[0.07, 1], [0.115, 0.7], [0.8, 1], [0.845, 0.8], [0.9, 0.5]].reduce((m, [a, h]) => m + h * keys(t, [[0, 0], [a - 0.012, 0], [a + 0.006, 1], [a + 0.034, 0], [1, 0]])[0], 0);
    const [turn, raise] = keys(t, [[0, 0, 0], [0.19, 0, 0], [0.3, 0.3, 0.42], [0.36, 0.36, 0.5], [0.5, 0.94, 0.92], [0.56, 1, 1], [0.665, 1, 1], [0.69, 0.94, 0.8], [0.755, 0.04, -0.16], [0.79, 0, -0.16], [0.95, 0, 0]]);
    r.show('m.legL.s', false); r.show('m.legR.s', false); // under the cloak
    r.turn('m.head', -46 * raise - 5 * sob + 0.8 * breath, 72 * turn, 5 * turn);
    r.turn('m.body', 0.6 * breath + 2 * sob, 5 * turn, 0);
    r.turn('cloak', 0.25 * breath + 1.2 * sob - 0.8 * raise, 7 * turn, 0); r.move('cloak', 0, 0.35 * breath + 2.1 * sob, 0); r.move('collar', 0, 0.35 * breath + 2.1 * sob, 0);
    const shut = t < 0.2 || t > 0.7 || [0.41, 0.6].some((a) => Math.abs(t - a) < 0.01); r.show('m.blink', shut); r.show('m.face', !shut); look(r, 'm', t > 0.44 ? 1 : 0, shut);
    // Drawing after drawing the wine comes on, then the floor drinks it.
    const [g] = keys(t, [[0, -1], [0.05, -1], [0.7, CREEP.length - 1], [0.88, CREEP.length - 1], [0.975, -1]]), at = Math.round(g);
    CREEP.forEach((_, i) => r.show(`creep${i}`, i === at));
    const w = (t - 0.565) / 0.07; r.show('wink', w > 0 && w < 1); const p = lying(68, 33, FLOOR); r.move('wink', p[0] + 12.5, p[1] + 61, p[2] + 10); r.scale('wink', 0.4 + 0.8 * Math.sin(Math.PI * Math.max(0, Math.min(1, w)))); r.turn('wink', 0, 0, 45 * Math.floor(w * 4));
    [0, 1, 2, 3].forEach((i) => r.move(`sky${i}`, 26 * wave(time, 1, i * 0.27), 0));
    r.camera(4 * wave(time, 1), 1.6 * wave(time, 2, 0.3), 0);
  },
  audio: { root: 'A2', scale: 'minor', space: 0.45, layers: [{ type: 'stream', gain: 0.35 }, { type: 'strings', gain: 0.3 }, { type: 'wind', gain: 0.2 }], events: [{ type: 'sigh', gain: 0.35, at: [0.07, 0.8] }, { type: 'sparkle', gain: 0.2, at: 0.58 }] },
});
