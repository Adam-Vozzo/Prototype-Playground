/**
 * Page of Cups. He is about to drink when a fish looks out of his cup. Neither of them had expected company.
 * Kept from Smith's card: the blue tunic sown with water lilies on long stems, its red hem, the beaded armholes, rose
 * sleeves and hose, tan boots with a turned cuff, the blue hat with its ragged tuft and the long scarf that falls from
 * it across his chest, one hand on his hip, the rolling sea behind him and the bare grey sky.
 */
import { curve, facet, poly, type Clay, type P2, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { fish } from '../../models/creatures';
import { birds, cloud, flapBirds } from '../../models/nature';
import { look, person, reach, SKIN, spot, strike, type Place, type Pose } from '../../models/people';
import { kite } from '../../models/places';
import { cup } from '../../models/regalia';

const LOOP = 14, DRAWINGS = 112, H = 341, FLOOR = 20;
const BLUE = 0x76c0e0, BLUE_DARK = 0x3f86ac, ROSE = 0xe05c68, ROSE_DARK = 0xae3a4c, HOSE = 0xe06a70, SKINTONE = SKIN.warm, HAIR = 0x2b2130, INK = 0x35202e;
const on = (x: number, y: number, z: number) => onCard(x, y, z, H), clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const line = (p: readonly (readonly number[])[], x: number) => { let i = 0; while (i < p.length - 2 && x > p[i + 1][0]) i++; const [a, b] = [p[i], p[i + 1]]; return a[1] + (b[1] - a[1]) * clamp((x - a[0]) / (b[0] - a[0])); };

// ---- shore and sea
const beach = (x: number, z: number) => FLOOR + 1.6 * (noise(x / 110, z / 60) - 0.5) * smooth(20, 90, Math.abs(x) + Math.max(0, z)) - 7 * smooth(-52, -88, z) - 12 * smooth(-84, -130, z);
/** The swell runs along the shore, one wave length a loop; far out it drops away, so its crests are the skyline. */
const SWELL = 300, swell = (x: number, z: number) => {
  const u = (x / SWELL) * 6.28319, out = smooth(-90, -420, z);
  return 13.5 - 14 * smooth(-90, -540, z) - 0.006 * Math.max(0, -540 - z) ** 2 + (1.2 + 7.5 * out) * (Math.sin(u + z / 170) + 0.3 * Math.sin(2 * u + z / 90 + 1));
};
/** Smith's long lines on the water: [depth, how far they swing, phase, half width]. */
const LINES = [[-112, 7, 0.4, 2.4], [-146, 12, 1.1, 3.4], [-198, 18, 1.7, 5], [-270, 26, 2.4, 7.4], [-365, 34, 3.0, 10]] as const;

// ---- the page
const PLACE: Place = { at: [17, 17, 0], rot: [0, -5, 0], scale: 2.35, sex: 'woman' }, S = PLACE.scale!;
const CUP = on(-62, 208, 36), HOLD = 6;
const STAND: Pose = (() => {
  let p: Pose = { hips: [0, 0, 1.5], body: [1, 3, -4], head: [8, -30, 13] };
  p = reach(p, PLACE, 'footR', [-27, FLOOR + 13.6, 0], { bend: [-0.6, 0, 1] });
  p = reach(p, PLACE, 'footL', [29, FLOOR + 14, 16], { bend: [0.4, 0, 1] });
  p = reach({ ...p, handL: [-7, -18, 9] }, PLACE, 'handL', [35.8, 176, 20.5], { bend: [1, 0.05, -0.5], point: [0, -3.6, 0] }); // his palm on his hip
  return { ...p, footR: [2, -66, 0], footL: [-1, 36, 0] };
})();
interface Now { cup: V3; lean: number; back: number; nod: number; turn: number; tip: number }
/** One drawing: where the cup is, how he leans, and what his head does. */
const act = ({ cup: c, lean, back, nod, turn, tip }: Now): { pose: Pose; cup: V3 } => {
  const C: V3 = [CUP[0] + c[0], CUP[1] + c[1], CUP[2] + c[2]], p: Pose = { ...STAND, body: [1 + lean - back, 3 - 0.5 * lean, -4 + 0.6 * back + 0.9 * lean], head: [8 + nod, -30 + turn, 13 + tip] };
  return { cup: C, pose: reach(p, PLACE, 'handR', [C[0], C[1] - HOLD, C[2]], { grip: [0, 1, 0], bend: [-0.35, -1, -0.5] }) };
};
const REST: Now = { cup: [0, 0, 0], lean: 0, back: 0, nod: 0, turn: 0, tip: 0 }, POSE = act(REST).pose;

/** Where the scarf leaves the hat, and where it meets his collar. */
const fall = (p: Pose): [V3, V3] => [spot(p, PLACE, 'body', [8.6, 41, 2]), spot(p, PLACE, 'head', [5.6, 20.4, -0.4])];
const FALL = (() => { const [q, a] = fall(POSE); return { q, v: [(a[0] - q[0]) / S, (a[1] - q[1]) / S, (a[2] - q[2]) / S] as V3 }; })();
/** The middle of the fish, from the hand that holds the cup. */
const FISH: V3 = [2, 31, 0];

/** Cloth round the body, from rows [y, half width, half depth, forward], in folds. `on(angle, y)` is a point on it. */
const tube = (rows: readonly (readonly number[])[], n: number, fold: (i: number, j: number) => number = () => 1, drop: (a: number, j: number) => number = () => 0) => {
  const m = rows.length - 1, f = facet((u, v): V3 => { const i = Math.round(u * n) % n, j = Math.round(v * m), a = (i / n + 0.5) * 2 * Math.PI, [y, x, z, o = 0] = rows[j], q = fold(i, j); return [Math.sin(a) * x * q, y + drop(a, j), o + Math.cos(a) * z * q]; }, n, m);
  return { f, on: (a: number, y: number, up: number): V3 => {
    let j = 0; while (j < m - 1 && (rows[j + 1][0] - y) * Math.sign(rows[0][0] - rows[1][0]) > 0) j++;
    const p = f((((a / 360 + 0.5) % 1) + 1) % 1, (j + clamp((y - rows[j][0]) / (rows[j + 1][0] - rows[j][0]))) / m), q = (a * Math.PI) / 180;
    return [p[0] + Math.sin(q) * up, p[1], p[2] + Math.cos(q) * up];
  }, wide: (y: number) => { let j = 0; while (j < m - 1 && (rows[j + 1][0] - y) * Math.sign(rows[0][0] - rows[1][0]) > 0) j++; const t = clamp((y - rows[j][0]) / (rows[j + 1][0] - rows[j][0])); return rows[j][1] + (rows[j + 1][1] - rows[j][1]) * t; } };
};
const BODICE = tube([[34.6, 5.2, 5, -0.4], [32.4, 8.6, 6.8, -0.2], [29.6, 12.2, 8.6], [25, 13.6, 9.6, 0.2], [18, 12.8, 9.4, 0.4], [10, 11, 8.6, 0.3], [2, 10.2, 8.2]], 18);
const SKIRT = tube([[4, 10, 8], [-3, 13.4, 11.4], [-16.4, 18.6, 16.2], [-20, 19.6, 17]], 28, (i, j) => 1 + (i % 2 ? 0.035 : -0.035) * j ** 0.7, (a, j) => (j > 1 ? 4.6 * Math.sin(a) ** 2 + (j - 1) * 0.3 * Math.sin(a * 5) : 0));
/** Water lilies: [across as seen from the front, height, size, white?] with a stem down to the seam. */
const LILIES = {
  body: [[-4.8, 18, 4.7, 0], [2, 12.6, 4.8, 0], [6, 21.6, 4.2, 0], [-2.8, 7, 3.6, 0], [-10, 12.4, 4.1, 0], [8.6, 10.4, 3.8, 0]],
  skirt: [[-4.6, -3.4, 4.4, 1], [-10.4, -8.4, 4.5, 1], [-5.4, -13, 4, 0], [3.4, -8, 4.8, 1], [9, -3.2, 3.9, 0], [11.6, -11, 4.1, 0], [-15.4, -9.6, 3.6, 1]],
} as const;

export default defineScene({
  loop: LOOP,
  build(k) {
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xe9dfd6], [-0.06, 0xe6dcd6], [0.12, 0xdcd2d2], [0.4, 0xcbc3cd], [0.75, 0xaeabc2], [1, 0x9697b6]] });
    k.light({ dir: [-0.4, 0.78, 0.72], tones: 'day', ink: 0.6, area: { r: 210, at: [0, 130, 0] }, fog: { color: 0xe0d8d6, near: 1100, far: 3200, max: 0.4 } });
    k.world({ eye: [-14, 166, 560], at: [0, 176, 0], fit: [236, 345], yaw: 40, pitch: [-8, 34] });

    k.land({ rect: [-900, -134, 900, 340], cell: 8, texel: 1, height: beach, color: (x, z) => {
      const n = noise(x / 120 + 3, z / 26), cx = Math.floor(x / 26), cz = Math.floor(z / 15), u = x - cx * 26 - 14 * hash(cx, cz), v = z - cz * 15 - 9 * hash(cz, cx);
      if (z < -62 - 5 * noise(x / 60, 9)) return 0xbba768;
      return hash(cx, cz, 4) > 0.8 && u > 0 && u < 6 + 8 * hash(cx, cz, 5) && v > 0 && v < 1.6 ? 0xb8a562 : n > 0.62 ? 0xe2d69a : 0xd6c884;
    } });
    k.land({ rect: [-1600, -660, 1600, -84], cell: 13, texel: 1.6, shade: 0.12, height: swell, scroll: { period: SWELL, laps: 1 }, color: (x, z) => {
      const u = (x / SWELL) * 6.28319;
      for (const [d, sway, p, w] of LINES) { const e = Math.abs(z - d - sway * (Math.sin(u + p) + 0.35 * Math.sin(2 * u + p * 2))), q = w * (0.72 + 0.5 * Math.sin(u + p * 3)); if (e < q) return 0x2f6c86; }
      return Math.sin(u + z / 170 + 0.6) > 0.55 ? 0x74b4c6 : 0x5b9fb7;
    } });
    // The last of each wave, thin and white, slides up the sand and back.
    k.clay('foam', { res: 0.3, ink: false, shadow: false, turn: -1 }, (c) => c.sheet(facet((u, v) => { const x = (u - 0.5) * 1700, z = -83 - 13 * (1 - v) + v * (4.5 * Math.sin(x / 41) + 3 * Math.sin(x / 17 + 1)); return [x, beach(x, z) + 1.4, z]; }, 150, 1), 0.4, 0xf1ede0));

    // Above the picture, light clouds; out over the water, gulls.
    for (const [i, [X, Y, z, w]] of [[-70, 420, -900, 300], [150, 500, -1000, 380], [-330, 300, -1000, 360], [360, 250, -1000, 340]].entries()) cloud(k, `sky${i}`, { at: on(X, Y, z), w, h: w * 0.34, seed: i + 4, colors: [0xf1ebe8, 0xcfc6d2, 0xa79fb6] });
    birds(k, 'gulls', { at: on(150, 270, -420), n: 4, size: 20, spread: [120, 40, 60], color: 0xf4f0ec, tips: 0x5c5a72, heading: -24, seed: 3 });
    // A starfish and two shells.
    k.clay('star', { at: [-64, FLOOR + 0.6, 158], rot: [0, 20, 0], res: 1.4 }, (c) => { for (let i = 0; i < 5; i++) c.at([0, 0, 0], [0, i * 72, 0], () => c.limb([0, 0.6, 0], [0, 0.2, 9], 3, 0.9, 0xd9724e, 0.7)); });
    const shell = (n: string, p: V3, s: number, yaw: number) => k.clay(n, { at: p, scale: s, rot: [-62, yaw, 0], res: 2 }, (c) => { for (let i = -3; i <= 3; i++) c.limb([0, 0, 0], [Math.sin(i * 0.3) * 7, Math.cos(i * 0.3) * 7.4, 0], 0.5, 1.5, i % 2 ? 0xe9b9a4 : 0xf6e7d6, 0.7); });
    shell('shell0', [92, FLOOR + 1, 132], 1.1, 16); shell('shell1', [-150, FLOOR + 1, 60], 1.3, -30);

    // ---- the page
    person(k, 'm', POSE, {
      ...PLACE, age: 'young', skin: SKINTONE, face: { mood: 'glad', gaze: true, brow: HAIR, lips: 0xb8624f }, hair: { style: 'none', color: HAIR },
      top: { color: BLUE, sleeve: ROSE, sleeves: 'tight', neck: 'none' }, legs: { color: HOSE, shoe: 'cuffed', shoeColor: 0xecb468, sole: 0xc48b4e }, hands: { L: 'open', R: 'fist' }, apart: ['R'],
    });
    k.clay('tunic', { parent: 'm.body', group: 'm', res: 1.5, turn: 0.25 }, (c) => c.sheet(BODICE.f, 1, (u, v) => (v < 0.36 && Math.cos(u * 6.28319) < -0.35 ? SKINTONE : BLUE)));
    k.clay('skirt', { parent: 'm.hips', group: 'm', res: 1.3, turn: 0.3 }, (c) => c.sheet(SKIRT.f, 1.1, (_u, v, side) => (v > 0.667 ? 0xcf3a30 : side > 0 ? 0x35607e : BLUE)));
    k.clay('girdle', { parent: 'm.body', group: 'm', res: 2 }, (c) => { c.plate([[1.4, 11.2, 9.2], [4.8, 11, 9]], 0x2f2935, { n: 18, turn: 10 }); c.box(1.8, 3.1, 9.2, 3, 4, 1.4, 0.3, 0xe9c65a); c.box(1.8, 3.1, 9.9, 1.4, 2.2, 1, 0, 0x2f2935); });
    // Lilies, each on its own stem.
    const lily = (c: Clay, B: ReturnType<typeof tube>, a: number, y: number, s: number, white: boolean, foot: number, lift: number): void => {
      const P = (x: number, h: number, up: number) => B.on(a + (Math.asin(Math.max(-0.95, Math.min(0.95, (x * s) / B.wide(y)))) * 180) / Math.PI, y + h * s, lift + 0.02 + up), heart = white ? 0xf8efe8 : 0xcf3a4a, side = white ? 0xf1b4b2 : 0xf6b9b4;
      for (let q = y - 0.4 * s, i = 0; q > foot && i < 9; i++) { const n = Math.max(foot, q - 3.2), w = 0.3; const at = (x: number, h: number) => B.on(a + (x * 57.3) / B.wide(h), h, lift); kite(c, at(-w, n), at(w, n), at(-w, q), at(w, q), 0xe8d57c); q = n; }
      for (const e of [1, -1]) kite(c, P(0, -0.52, 0.05), P(0.5 * e, -0.5, 0.05), P(0.3 * e, 0.02, 0.05), P(0.86 * e, 0.46, 0.05), side);
      kite(c, P(0, -0.5, 0.2), P(-0.36, 0.06, 0.2), P(0.36, 0.06, 0.2), P(0, 0.84, 0.2), heart);
      kite(c, P(0, -0.42, 0.3), P(-0.13, -0.06, 0.3), P(0.13, -0.06, 0.3), P(0, 0.3, 0.3), white ? 0xe58a90 : 0x8e1f38);
    };
    const sow = (name: string, B: ReturnType<typeof tube>, list: readonly (readonly number[])[], parent: string, lift: number, foot: (y: number, i: number) => number) => k.clay(name, { parent, group: 'm.lily', res: 3, turn: -1, shadow: false }, (c) => {
      list.forEach(([x, y, s, w], i) => lily(c, B, (Math.asin(x / B.wide(y)) * 180) / Math.PI, y, s, !!w, foot(y, i), lift));
      // Round the back, the same garden.
      list.forEach(([, y, s, w], i) => lily(c, B, 100 + (160 / list.length) * (i + 0.5), y + (hash(i, 3) - 0.5) * 3, s, !!w, foot(y, i), lift));
      // On the skirt, the pleats as he drew them.
      if (B === SKIRT) for (let i = 0; i < 20; i++) { const a = i * 18 + 9 * hash(i, 1) - 4, end = -9 - 6 * hash(i, 2); for (let q = 1.4; q > end; q -= 3) { const n = Math.max(end, q - 3), w = (y: number) => 0.34 * Math.sin(Math.PI * clamp(0.25 + (0.75 * (1.4 - y)) / (1.4 - end))), at = (x: number, h: number) => B.on(a + (x * 57.3) / B.wide(h), h, lift - 0.15); kite(c, at(-w(n), n), at(w(n), n), at(-w(q), q), at(w(q), q), BLUE_DARK); } }
    });
    sow('lilies0', BODICE, LILIES.body, 'm.body', 0.62, () => 4.4); sow('lilies1', SKIRT, LILIES.skirt, 'm.hips', 1.05, (y) => Math.max(-16.2, y - 9));
    // Beaded armholes, full sleeves gathered over the forearm.
    for (const s of ['L', 'R'] as const) {
      const e = s === 'L' ? 1 : -1, ring = (i: number): V3 => { const a = (i / 16) * Math.PI * 2; return [e * (13 - 2.2 * Math.max(0, Math.cos(a)) + 0.6 * Math.max(0, -Math.cos(a))), 24.6 + 8.6 * Math.cos(a), 0.6 + 8.2 * Math.sin(a)]; };
      k.clay(`armhole${s}`, { parent: 'm.body', group: 'm', res: 1.8 }, (c) => { c.tube(Array.from({ length: 17 }, (_, i) => ring(i)), 1.5, 0x3a2f30); for (let i = 0; i < 16; i++) { const p = ring(i + 0.5); c.ball(p[0] + e * 0.7, p[1], p[2] + 0.8 * Math.sign(p[2]), 0.95, 0xe9c65a); } });
      const folds = (n: number, p: number, lo: number, hi: number, slant: number) => (x: number, y: number, z: number) => { const a = Math.atan2(x, z) / 6.28319 + 0.5, f = ((a * n + p + slant * y) % 1 + 1) % 1; return y > lo && y < hi && f < 0.13 ? ROSE_DARK : ROSE; };
      k.clay(`puff${s}`, { parent: `m.arm${s}`, group: 'm', res: 1.8, turn: 0.2 }, (c) => c.plate([[-22.6, 4.6, 4.8], [-19, 7.6, 7.8], [-12, 8.6, 8.6], [-4, 7.6, 7.8], [1.6, 5.4, 6], [3.4, 3, 3.6]], folds(5, s === 'L' ? 0.1 : 0.55, -19, -5, 0.02), { n: 9 }));
      k.clay(`fore${s}`, { parent: `m.fore${s}`, group: s === 'R' ? 'm.armR' : 'm', res: 1.8, turn: 0.2 }, (c) => { c.plate([[-15.6, 3.1, 3.3], [-10, 3.9, 4.2], [-3, 5, 5.2], [2, 4.6, 4.8]], (_x, y) => (((y % 2.6) + 2.6) % 2.6 < 0.7 && y < -3 ? ROSE_DARK : ROSE), { n: 8 }); c.plate([[-17.2, 3.4, 3.6], [-15.2, 3.8, 4]], ROSE_DARK, { n: 8 }); });
    }
    // Red collar round a bare throat.
    k.clay('collar', { parent: 'm.body', group: 'm', res: 2 }, (c) => c.plate([[31.4, 9.2, 8, 0, 0.6], [33.4, 7.6, 7, 0, 0.4], [35, 5.8, 5.6, 0, 0.2]], (_x, y) => (y > 32.2 ? 0xb8432c : SKINTONE), { n: 14 }));

    // Black hair at both ears; over it the hat.
    k.clay('hair', { parent: 'm.skull', group: 'm.hair', res: 2.8, turn: 0.2, soft: 0.6 }, (c) => {
      c.ball(0, 9.6, -3, [6.6, 7.6, 6.6], HAIR); c.cut(() => c.shape([-4.9, -3, 0.6, 4.9, 14, 12], (x, y, z) => Math.max(Math.hypot(x / 4.9, (y - 6) / 9) - 1, (0.8 - z) / 5) * 4.9, HAIR));
      for (const [x, y, z, X, Y, Z, w] of [[5.4, 12, 1, 7.6, 5.6, 2.4, 1.9], [6, 11, -1, 8.6, 3.6, 0, 2.1], [5.4, 9, -4, 7.8, 1.2, -3.4, 2.3], [-5.4, 12, 1, -7.8, 6.2, 2.6, 1.8], [-6, 11, -1.6, -8.4, 3.4, -0.4, 2], [-5, 8, -5, -6.8, 1, -5, 2.3], [0, 8, -8, 0.6, 0, -8.6, 2.8]] as const) c.tube([[x, y, z], [(x + X) / 2 + Math.sign(x) * 0.8, (y + Y) / 2, (z + Z) / 2], [X, Y, Z]], [w * 0.8, w, 0.3], HAIR, 0.75);
    });
    k.pivot('hat', { parent: 'm.skull', at: [0, 13.6, -0.8], rot: [-7, 0, 6], group: 'hat' });
    k.clay('crown', { parent: 'hat', res: 2, turn: 0.15, soft: 0.8 }, (c) => {
      c.plate([[-1.4, 8.8, 9.6], [1, 10.2, 10.9, -0.3], [4.2, 11.4, 11.7, -0.6], [7.2, 9.4, 9.6, 0], [9.4, 5.2, 5.6, 0.8]], BLUE, { n: 14 });
      c.tint(() => { for (let a = -70; a <= 70; a += 14) c.at([0, 0, 0], [0, a, 0], () => c.limb([0, -2, 11], [0.3, 0.9 + 0.9 * hash(a, 1), 11], 0.45, 0.35, 0x2b6288, 9)); });
      c.at([0.6, 4.6, 11.8], [-6, 4, 0], () => { c.plate([[-1.4, 0.4, 0.4], [0, 1.6, 0.8], [1.4, 0.4, 0.4]], BLUE_DARK, { n: 8 }); c.ball(0, 0, 0.6, 0.7, 0xe6f3f8); });
    });
    // The tuft: the torn end of the cloth, sticking out at the side.
    const RAG: readonly P2[][] = [[[1, -1], [-1.4, 4.4], [-3.6, 8.4], [-5.4, 9.4], [-6.2, 7.4], [-8, 7.6], [-8, 5.4], [-10, 4.4], [-9, 2.6], [-10.6, 0.8], [-8.4, -0.4], [-8.8, -2.4], [-5, -2.6], [-1, -3]], [[0.6, 0], [-3.4, -1.4], [-6, -6.4], [-9, -9], [-8.8, -11], [-6.8, -10.6], [-6.4, -12.8], [-4.6, -11], [-3.4, -6]], [[1, 0], [-1.6, -3], [-3.2, -9], [-4.8, -14], [-3.4, -15.8], [-1.8, -14.2], [-0.4, -15.4], [0.4, -12], [0.6, -6]]];
    RAG.forEach((p, i) => k.clay(`rag${i}`, { parent: 'hat', at: [-9.4, 4.4, 1 + i * 1.7], scale: 1.3, res: 2.4, turn: 0.1, soft: 0.5 }, (c) => { c.prism(p, 'z', -0.7, 0.7, i === 1 ? 0x66b2d6 : BLUE, 0.3); if (!i) c.tint(() => { c.limb([-2, 0.6, 0], [-7, 5.6, 0], 0.3, 0.3, BLUE_DARK, 9); c.limb([-2.4, -0.8, 0], [-8, 1.4, 0], 0.3, 0.3, BLUE_DARK, 9); }); }));

    // The scarf: from the crown down beside his face, across his chest and over the other shoulder.
    const band = (p: readonly V3[], w: readonly V3[], half: readonly number[]) => facet((u, v): V3 => { const a = curve(p, u * (p.length - 1)), b = curve(w, u * (w.length - 1)), l = Math.hypot(...b), q = u * (half.length - 1), i = Math.min(half.length - 2, Math.floor(q)), e = (v - 0.5) * 2 * (half[i] + (half[i + 1] - half[i]) * (q - i)); return [a[0] + (b[0] / l) * e, a[1] + (b[1] / l) * e, a[2] + (b[2] / l) * e]; }, 12, 2);
    const drawn = (_u: number, v: number, side: number) => (side > 0 && Math.abs(v - 0.6) < 0.06 ? BLUE_DARK : BLUE);
    k.clay('scarf', { parent: 'm.body', group: 'scarf', res: 2, turn: 0.15 }, (c) => c.sheet(band([[8.6, 41, 2], [8.4, 34, 6.4], [5, 27.4, 10.4], [-1.6, 23.8, 11.8], [-8, 26.2, 11], [-12.8, 31.6, 7], [-14.6, 33.4, 0.4], [-15, 28, -7]], [[1, 0.1, 0.2], [1, 0.5, 0.2], [0.6, 1, 0.3], [0, 1, 0.25], [-0.5, 1, 0.3], [-0.5, 0.8, 0.8], [-0.2, 0.2, 1], [0, 0.2, 1]], [2.6, 2.8, 3, 3.1, 3, 2.8, 2.8, 2.4]), 1.3, BLUE));
    k.clay('fall', { at: FALL.q, scale: S, group: 'scarf', res: 2, turn: 0.15 }, (c) => { const v = FALL.v; c.sheet(band([[0, -3, 0.6], [0.6, 3, 0], [v[0] + 4.4, v[1] * 0.6, v[2] * 0.6], [v[0] + 3.6, v[1] * 0.88, v[2]], [v[0] - 0.4, v[1], v[2]], [v[0] - 4, v[1] - 3.4, v[2]]], [[1, 0, 0.3], [1, 0, 0.2], [1, 0, 0], [0.8, 0.6, 0], [0.2, 1, 0], [0, 1, 0]], [2.6, 2.7, 2.9, 2.8, 2.6, 1.6]), 1.3, drawn); });

    // Taken aback: brows up, mouth open.
    k.clay('oh', { parent: 'm.skull', group: 'm', res: 4, shadow: false }, (c) => {
      const SIDE = [[-0.2, 4.6], [1.2, 5.8], [2.7, 5.4], [3.7, 6.2], [4.4, 6], [5.2, 6.3], [6.2, 5.7], [9.8, 5.5], [12, 6], [15, 5]], PLAN = [[0, 7], [1.9, 6.5], [3.6, 4.9], [5, 2.2], [5.4, -1]];
      const old = poly([[0.7, 10.6], [0.7, 12.6], [3.2, 13], [5.6, 12.4], [5.6, 10.8]]), brow = poly([[1.1, 12.2], [1.5, 13], [3.4, 13.9], [5.4, 12.9], [3.4, 13.1]]), mouth = (a: number, y: number) => (Math.hypot(a / 1.05, (y - 4) / 1.35) - 1) * 1.05, patch = (a: number, y: number) => (Math.hypot(a / 3.3, (y - 4.5) / 1.9) - 1) * 1.9;
      c.shape([-5.7, 2, 0.6, 5.7, 14.2, 8], (x, y, z) => { const a = Math.abs(x), f = Math.min(line(SIDE, y), line(PLAN, a)); return Math.max(Math.min(old(a, y), brow(a, y), patch(a, y), mouth(a, y)), z - f - 0.32, f - 0.5 - z) * 0.8; }, (x, y) => (mouth(Math.abs(x), y) < 0 ? 0x5a1e2a : brow(Math.abs(x), y) < 0.08 ? HAIR : SKINTONE));
    });

    // ---- the cup, and who lives in it
    k.pivot('cup', { at: CUP }); // the hand is HOLD below it
    cup(k, 'chalice', { parent: 'cup', at: [0, 1, 0], group: 'cup', h: 70, wide: 1.13, water: 0.8, liquid: 0x4c9cc0 });
    fish(k, 'fish', { parent: 'cup', group: 'fish', at: FISH, rot: [0, 0, 66], scale: 1.3, bend: 52, jaw: 10, colors: [0x2f5a72, 0x5f9ab4, 0xc4dcdc] });
    for (const s of [1, -1]) k.clay(`eye${s}`, { parent: 'fish.body', group: 'fish', at: [11.2, -0.3, 3.5 * s], res: 3.4, shadow: false }, (c) => { c.ball(0, 0, 0, [2.3, 2.3, 1], 0xf6efda); c.ball(0.7, 0.2, 0.5 * s, [1.2, 1.2, 1], INK); });
    for (let i = 0; i < 7; i++) k.clay(`drop${i}`, { at: CUP, ink: false, shadow: false, res: 2 }, (c) => c.plate([[-3, 0.4, 0.4], [-0.8, 2.1, 2.1], [0.8, 1.7, 1.7], [3.6, 0.3, 0.3]], i % 2 ? 0xd8eef4 : 0x4c9cc0, { n: 5 }));
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), breath = wave(t, 4);
    // It ducks. He brings the cup closer to see where it went. Up it shoots; both stare. It says something; he tips his head, and so does it. He smiles.
    const [cx, cy, cz, lean, back, nod, turn, tip] = keys(t, [
      [0, 0, 0, 0, 0, 0, 0, 0, 0], [0.13, 0, 0, 0, 0, 0, 0, 0, 0], [0.23, 9, 2, 4, 7, 0, 12, -4, 2], [0.325, 10, 3, 4, 10, 0, 17, -4, 4], [0.337, 10, 1, 4, 10, 0, 17, -4, 4],
      [0.365, -7, -3, 2, 0, 8, -15, 3, -10], [0.39, -5, -2, 2, 0, 7, -13, 3, -9], [0.55, -5, -2, 2, 0, 6.4, -12, 2, -8], [0.61, 2, 2, 2, 2, 1, -2, -2, -21], [0.73, 3, 2, 2, 2, 1, -1, -2, -21], [0.79, 2, 1, 1, 1, 0, 5, 0, -2], [0.82, 2, 1, 1, 1, 0, 0, 0, 0], [0.93, 0, 0, 0, 0, 0, 0, 0, 0]]);
    const now = act({ cup: [cx, cy + 0.6 * breath, cz], lean: lean + 0.5 * breath, back, nod, turn, tip }), off = now.cup.map((v, i) => v - CUP[i]);
    strike(r, 'm', POSE, now.pose); r.move('cup', off[0], off[1], off[2]);
    // The fish: how far it is out, how it leans, how wide its mouth is.
    const [up, bow, jaw, wide] = keys(t, [
      [0, 0, 0, 0, 0], [0.12, 0, 0, 0, 0], [0.135, 3, 0, 0, 0], [0.165, -26, 0, 0, 0], [0.325, -27, 0, 0, 0], [0.352, 25, 10, 24, 1], [0.375, 20, 6, 20, 1], [0.495, 20, 6, 20, 1],
      [0.51, 22, -4, -6, 0.6], [0.525, 21, -4, 24, 0.6], [0.54, 22, -4, -6, 0.6], [0.555, 21, -4, 22, 0.6], [0.58, 20, 0, 2, 0.3], [0.64, 20, 0, 2, 0.3], [0.68, 19, 26, 4, 0.3], [0.75, 19, 26, 4, 0.3], [0.79, 14, 2, 10, 0], [0.81, 17, 0, 0, 0], [0.88, 1, 0, 0, 0], [0.92, 0, 0, 0, 0]]);
    r.move('fish', 0.12 * up, up + 0.7 * wave(t, 5, 0.3)); r.turn('fish', 0, 0, bow); r.turn('fish.jaw', 0, 0, -jaw); r.scale('fish.stern', 0.62 + 0.38 * clamp(up / 20)); r.turn('fish.stern', 0, 16 * wave(t, 9), 0);
    // Down in the bowl there is nothing of it to see.
    for (const q of ['body', 'jaw', 'finr', 'finl']) r.show(`fish.${q}`, up > -19); r.show('fish.stern', up > -5); r.show('eye1', up > -19); r.show('eye-1', up > -19);
    for (const s of [1, -1]) { r.scale(`eye${s}`, 1 + 0.42 * wide); r.turn(`fish.fin${s > 0 ? 'r' : 'l'}`, 0, 0, 20 * wave(t, 12) * (0.3 + 0.7 * wide)); }
    for (let i = 0; i < 7; i++) {
      const q = (t - 0.342 - 0.004 * (i % 3)) / 0.06, s = q * 0.86, a = (i / 7) * 6.283 + 0.5; r.show(`drop${i}`, q > 0 && q < 1);
      r.move(`drop${i}`, Math.cos(a) * 40 * s, 38 + (58 + 22 * hash(i, 2)) * s - 108 * s * s, Math.sin(a) * 20 * s + 6);
    }
    // Even his hat jumps.
    r.move('hat', 0, 2.2 * keys(t, [[0, 0], [0.344, 0], [0.362, 1], [0.385, 0]])[0]); r.scale('m.handR.s', 1.2);
    const oh = t > 0.345 && t < 0.6, shut = [0.09, 0.565, 0.585, 0.8, 0.96].some((a) => Math.abs(t - a) < 0.008);
    r.show('oh', oh); r.show('m.blink', shut); r.show('m.face', !shut); look(r, 'm', -1, shut);
    // What hangs on him comes after him.
    const late = keys(((t - 0.012) % 1 + 1) % 1, [[0, 0], [0.33, 0], [0.365, 1], [0.4, -0.4], [0.44, 0.15], [0.48, 0]])[0];
    [0, 1, 2].forEach((i) => r.turn(`rag${i}`, 0, 0, 4 * wave(t, 3, i * 0.2) + (i ? -26 : 18) * late));
    const [q, a] = fall(now.pose), v = FALL.v, w: V3 = [(a[0] - q[0]) / S, (a[1] - q[1]) / S, (a[2] - q[2]) / S], g = Math.atan2(w[1], w[0]) - Math.atan2(v[1], v[0]);
    const y = v[0] * Math.sin(g) + v[1] * Math.cos(g);
    r.move('fall', q[0] - FALL.q[0], q[1] - FALL.q[1], q[2] - FALL.q[2]); r.turn('fall', ((Math.atan2(w[2], w[1]) - Math.atan2(v[2], y)) * 180) / Math.PI, 0, (g * 180) / Math.PI);
    r.turn('skirt', 0.8 * wave(t, 2, 0.1) + 1.4 * late, 0, 0.8 * wave(t, 2)); r.turn('lilies1', 0.8 * wave(t, 2, 0.1) + 1.4 * late, 0, 0.8 * wave(t, 2));
    const slide = wave(time, 2); r.move('foam', 0, 1.1 * slide, 5.5 * slide);
    flapBirds(r, 'gulls', t, { n: 4, beats: 10, drift: 14 });
    [0, 1, 2, 3].forEach((i) => r.move(`sky${i}`, 20 * wave(time, 1, i * 0.27), 0));
    r.camera(4 * wave(time, 1), 2 * wave(time, 2, 0.3), 0);
  },
  audio: { root: 'G3', scale: 'major', space: 0.3, layers: [{ type: 'sea', gain: 0.45, rate: 0.8 }, { type: 'harp', gain: 0.25 }], events: [{ type: 'splash', gain: 0.35, at: [0.15, 0.342] }, { type: 'fish', gain: 0.35, at: [0.515, 0.545] }, { type: 'laugh', gain: 0.38, at: 0.79 }] },
});
