/**
 * Four of Cups. Three cups stand before him and he will not look up; a hand comes out of a cloud with a fourth,
 * holds it under his nose, shakes it a little, and he turns his face away. A leaf comes down on his hair; he lets that
 * be, too, until the wind takes it out of the picture.
 * Kept from Smith's card: the lad cross-legged on his knoll with folded arms and shaggy black hair, grey-green
 * jerkin over red, blue hose, dark boots, the scored tree with its bunches of leaves hanging into the
 * picture, the little tan cloud, three cups in a row in the grass, the bush and the far hill.
 */
import { facet, poly, curve, type Clay, type P2, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { aceCloud, type Billow } from '../../models/aces';
import { cloud, ridge } from '../../models/nature';
import { look, offer, person, reach, SKIN, spot, type Place, type Pose } from '../../models/people';
import { BARK_DARK, leaf, lump, meadow, spot as grow, stem } from '../../models/plants';
import { cloudHand, cup } from '../../models/regalia';

const LOOP = 12, DRAWINGS = 96, H = 366, TILT = 5;
const JERKIN = 0x97a47c, RED = 0xc8332c, HOSE = 0x5b9dbd, BOOT = 0x5e2c2a, HAIR = 0x2a2029, LEAVES = [0x90a864, 0x6f8f56, 0x4c6c48, 0x2f4a3c] as const;
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const on = (x: number, y: number, z: number): V3 => onCard(x, y, z, H, TILT);

// ---- his knoll, given by its skyline in the picture: [x, y]
const SKYLINE: readonly P2[] = [[-700, 40], [-420, 58], [-220, 78], [-104, 88], [-60, 92], [-34, 101], [-12, 116], [8, 132], [34, 139], [62, 136], [90, 122], [108, 118], [190, 102], [330, 78], [520, 56], [700, 40]];
const crest = (x: number) => { let i = 0; while (i < SKYLINE.length - 2 && x > SKYLINE[i + 1][0]) i++; const [a, b] = [SKYLINE[i], SKYLINE[i + 1]]; return a[1] + (b[1] - a[1]) * smooth(a[0], b[0], x); };
const FRONT = 92, BACK = -92;
/** Steep at our feet, flatter where he sits, and down again behind the tree. */
const knoll = (x: number, z: number): number => {
  const q = Math.max(BACK, Math.min(FRONT, z)), top = crest((x * 760) / (760 - q)), s = (FRONT - q) / (FRONT - BACK), y = on(0, -14 + (top + 14) * (1 - (1 - s) ** 1.7), q)[1];
  return y - 0.34 * Math.max(0, z - FRONT) - (z < BACK ? 0.0016 * (BACK - z) ** 2 + 0.12 * (BACK - z) : 0) + 1.4 * (noise(x / 40, z / 30) - 0.5);
};

// ---- the lad
const SIZE = 2.1, PLACE: Place = { at: on(45, 104, -4), rot: [0, 0, 0], scale: SIZE, seated: true };
/** Turns a foot so that its toe points along `toe` and its sole along `sole`. */
const point = (p: Pose, foot: 'footL' | 'footR', toe: V3, sole: V3): Pose => {
  let best = p, least = 1e9;
  const n = (v: V3): V3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; }, T = n(toe), S = n(sole);
  for (let x = -60; x <= 60; x += 12) for (let y = -80; y <= 80; y += 16) for (let z = -40; z <= 40; z += 20) {
    const q: Pose = { ...p, [foot]: [x, y, z] }, o = spot(q, PLACE, foot), a = spot(q, PLACE, foot, [0, 0, 1]), b = spot(q, PLACE, foot, [0, -1, 0]), d = [0, 1, 2].reduce((m, i) => m + ((a[i] - o[i]) / SIZE - T[i]) ** 2 + 0.4 * ((b[i] - o[i]) / SIZE - S[i]) ** 2, 0);
    if (d < least) { least = d; best = q; }
  }
  return best;
};
const POSE = ((): Pose => {
  let p: Pose = { body: [5, -3, 0], head: [15, -15, 5] };
  // Cross-legged: his right shin in front.
  p = reach(p, PLACE, 'footR', on(50, 72, 44), { bend: [-1, 0.25, 0.4] });
  p = reach(p, PLACE, 'footL', on(30, 80, 20), { bend: [1, 0.25, 0.5] });
  p = point(p, 'footR', [0.45, -0.8, 0.45], [-0.3, -0.5, 0.8]);
  p = point(p, 'footL', [-0.85, -0.4, 0.3], [0, -0.8, 0.6]);
  // Arms folded: his left hand tucked under the right elbow, the right hand on top.
  p = offer(p, PLACE, 'handL', on(24, 128, 24), { fingers: [-1, 0.1, 0.05], palm: [0, 0.1, -1], bend: [0.8, -1, 0.1] });
  return offer(p, PLACE, 'handR', on(61, 139, 34), { fingers: [1, 0.02, -0.1], palm: [0, -0.5, -1], bend: [-0.8, -1, 0.2] });
})();

/** His hair, lock by lock: from the root [x, y, z] to the tip, and how thick. */
const LOCKS = [[1.4, 19, 1.6, -5, 12, 6.2, 2.4], [2, 19, 2.4, -2, 12.6, 7.4, 2.2], [2.4, 19, 2.4, 1.8, 13.2, 7.4, 2.1], [3, 18.6, 1.4, 5.6, 12.2, 5.6, 2.3], [-2.4, 18.6, 0, -7.4, 9.4, 3, 2.3], [-4, 16.4, -1, -6.8, 4.8, 1.8, 2.2], [4, 17.4, -0.6, 7.6, 9, 2.6, 2.3], [4.6, 15, -1.4, 6.8, 4.2, 1.4, 2.2], [-4.8, 13.6, -3.4, -7.4, 3, -3, 2.3], [5, 13.4, -3.4, 7.8, 2.6, -3.4, 2.3], [-4, 12, -7, -6.4, 0.8, -7, 2.5], [4, 12, -7, 6.8, 0.4, -7.4, 2.5], [0, 13, -8, 0.6, -0.6, -9.2, 3], [-1, 18.6, -3, -4.6, 17.4, -8.6, 2.2], [1.6, 18.2, -2, 5.8, 16, -6, 2], [0.6, 18.6, 0, -4.8, 16.6, 1, 2], [-1, 18.4, 0, 5.2, 16, 1.4, 2]] as const;

// ---- the tree. Bunches of leaves: [x, top, tip, half width, depth]; the first ones are the printed ones
type Bunch = readonly [number, number, number, number, number];
const BUNCHES: readonly Bunch[] = [[-53, 392, 326, 14, -22], [-27, 392, 341, 11, -30], [9, 384, 328, 10, -16], [45, 384, 316, 12, -10], [68, 392, 267, 16, -4], [97, 392, 296, 16, -24], [83, 392, 326, 13, -44], [131, 396, 288, 18, -30], [164, 410, 326, 18, -54], [-86, 404, 344, 14, -44], [-118, 410, 350, 16, -60], [-150, 420, 366, 16, -80]];
/** Out of the picture, up the crown: ring after ring, larger and plainer. */
const UPPER: readonly Bunch[] = Array.from({ length: 21 }, (_, i) => { const ring = i < 9 ? 0 : i < 16 ? 1 : 2, n = [9, 7, 5][ring], a = ((i - [0, 9, 16][ring] + 0.5) / n - 0.5) * 4.4, r = [150, 118, 62][ring] * (0.94 + 0.12 * hash(i, 3)), Y = [414, 474, 520][ring] + 12 * hash(i, 5); return [26 + Math.sin(a) * r, Y + 34, Y - 44, [27, 30, 32][ring], -60 + Math.cos(a) * r * 0.56] as const; });
/** Shingles of lobed leaves over a hanging lump. */
const OAK: readonly P2[] = [[0, 0], [0.24, 0.1], [0.38, 0.3], [0.27, 0.42], [0.36, 0.6], [0.2, 0.72], [0.2, 0.88], [0, 1]];
const bunch = (c: Clay, [X, top, tip, w, z]: Bunch, size: number, seed: number, from = 0.2): void => {
  const L = top - tip, rows = Math.max(2, Math.round(L / (size * 0.5))), R = (v: number) => w * (v < 0.35 ? 0.72 + 0.8 * v : 1 - 0.86 * ((v - 0.35) / 0.65) ** 1.5);
  lump(c, on(X, top - L * 0.44, z), [w * 0.82, L * 0.42, w * 0.8], LEAVES[3], 7, 4, seed);
  for (let j = rows; j >= 0; j--) {
    const v = (j / rows) * 0.86; if (v < from) continue; // the bunch above hides it
    const r = R(v), n = Math.max(3, Math.round((r * 4.4) / (size * 0.62)));
    for (let i = 0; i < n; i++) {
      const a = ((i + (j % 2) * 0.5) / n - 0.5) * 4.6 + 0.3 * (hash(i, j, seed) - 0.5), S = Math.sin(a), C = Math.cos(a), o = on(X + S * r * 0.92, top - v * L, z + C * r * 0.8), tone = 0.9 * hash(i, j, seed + 1) + 0.7 * S + 0.4 * v;
      leaf(c, grow([o[0], o[1], o[2]], [S * 0.55, -1, C * 0.3 + 0.05], [S * 0.8, 0.5, C + 0.35]), OAK, size * (0.85 + 0.35 * hash(i, j, seed + 2)), tone < 0.35 ? LEAVES[0] : tone < 1.05 ? LEAVES[1] : LEAVES[2], { edge: LEAVES[3], line: 0.9, fold: 0.2, droop: 0.14 });
    }
  }
};

/** One leaf comes off: down to his hair, and from there with the wind, past the cloud and behind the knoll. [x, y] in the picture, depth. */
const DOWN: readonly V3[] = [[67, 266, 10], [80, 250, 24], [58, 237, 30], [66, 224, 18]], AWAY: readonly V3[] = [[36, 236, 18], [6, 226, 44], [-34, 238, 56], [-84, 226, 40], [-160, 250, -20], [-260, 236, -120], [-360, 130, -230], [-420, 10, -300]];
const OFF = 0.39, LANDS = 0.5, GOES = 0.665, GONE = 0.86, crown = (p: Pose): V3 => spot(p, PLACE, 'head', [1.6, 21, 2]);

// ---- the offer
const CUP = on(-21, 179, 26), q = 0.2984;
/** The little cloud, pixel by pixel from the scan. */
const CLOUD = ([[165, 588, 63, 2, -0.8, 200], [212, 590, 44, 6, 1.1, 60], [108, 552, 25, -3, 0, 150], [83, 640, 30, 1, 0, 200], [160, 650, 34, 4, 0, 230], [206, 640, 30, 9, -0.9, 0], [126, 600, 40, -5, null, 0], [202, 668, 36, 1, 0, 215]] as const).map(([x, y, r, z, t, f]): Billow => [(x - 313) * q, (655 - y) * q, r * q, z, t, f]);

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xcfe9ec], [-0.04, 0xa9dbe6], [0.12, 0x86cadd], [0.4, 0x68b6d2], [0.8, 0x4a98c2]] });
    k.light({ dir: [-0.55, 0.7, 0.62], tones: 'day', ink: 0.55, area: { r: 260, at: [20, 170, -10] }, fog: { color: 0xa9dbe6, near: 800, far: 2600, max: 0.6 } });
    k.world({ eye: [-10, 150, 600], at: [0, 186, 0], fit: [226, 366], yaw: 40, pitch: [-8, 32] });

    // ---- the grass: two flat greens, and Smith's short strokes in rows across the slope
    const grass = (x: number, z: number): number => {
      const u = x + 5 * Math.sin(z / 13), v = z / 7, j = Math.floor(v), i = Math.floor(u / 13 + (j % 2) * 0.5), a = (u / 13 + (j % 2) * 0.5 - i) * 13 - 3 - 5 * hash(i, j, 3), b = (v - j) * 7 - 3.4, base = noise(x / 60 + 3, z / 26 + 7) > 0.56 ? 0x93ac55 : 0x819d4c;
      return hash(i, j, 5) < 0.52 && Math.abs(z) < 150 && Math.abs(b + a * 0.12) < 0.85 && Math.abs(a) < 2.9 ? 0x567a42 : base;
    };
    k.land({ rect: [-620, -330, 620, 330], cell: 7, texel: 0.8, height: knoll, color: grass });
    // He sits high: a valley far below, and hills that rise on either side of the picture.
    k.land({ rect: [-2600, -1500, 2600, -330], cell: 26, texel: 3, shade: 0.7, height: (x, z) => -300 + 40 * noise(x / 330 + 1, z / 260 + 2), color: (x, z) => (noise(x / 170, z / 70) > 0.52 ? 0xa3bd72 : 0x86a866) });
    ridge(k, 'far', { at: [0, -300, -1460], w: 5200, h: 620, peaks: 17, seed: 4, colors: [0xb4b2ca, 0x8f8cae], top: (u) => 0.13 + 0.09 * smooth(0, -260, (u - 0.5) * 5200) + 0.78 * smooth(330, 1500, Math.abs((u - 0.5) * 5200 + 60)) });
    ridge(k, 'fells', { at: [0, -320, -1000], w: 4400, h: 420, peaks: 13, seed: 9, kind: 'fells', colors: [0x8fb06a, 0x6d9159], top: (u) => 0.1 + 0.8 * smooth(330, 1300, Math.abs((u - 0.5) * 4400 + 40)) });
    meadow(k, 'blades', { rect: [-190, -84, 200, 84], n: 0, blades: 90, size: 3.4, ground: knoll, seed: 4, greens: [0x6f9348, 0x587d41, 0x44683c, 0x2f4a3c], keep: (x, z) => Math.hypot(x - 45, z - 10) > 46 });

    // ---- the tree behind him
    const root = on(28.5, 118, -48), high = on(29, 420, -48);
    k.clay('trunk', { res: 1, turn: 0.3, group: 'trunk' }, (c) => {
      const P = (Y: number, dx = 0): V3 => [root[0] + dx, root[1] + (high[1] - root[1]) * Y, root[2]];
      stem(c, [P(-0.03), P(0.25, 0.8), P(0.6, -0.6), P(1, 0)], [21, 16, 15.2, 15, 15.6, 17], 0xd8b878, { n: 9, steps: 4, marks: BARK_DARK, seed: 3 });
      for (const [x, z, s] of [[-1, 0.5, 1], [1, 0.6, 1]] as const) stem(c, [P(0.06, x * 9), [root[0] + x * 21, root[1] + 4, root[2] + z * 14], [root[0] + x * 33 * s, knoll(root[0] + x * 33 * s, root[2] + z * 24) - 3, root[2] + z * 24]], [9, 7, 4], 0xd8b878, { n: 5 });
      for (const [X, top, , , z] of BUNCHES) stem(c, [P(0.78 + 0.1 * hash(X, 2)), on((X + 28) / 2, top + 4, (z - 48) / 2), on(X, top - 10, z)], [7, 4.5, 2], 0xb08a58, { n: 5 });
    });
    for (const half of [0, 1, 2]) k.clay(`leaves${half}`, { res: 1, turn: -0.4, group: 'leaves', back: false, shadow: half === 0, wave: { from: [0, 420, 0], along: [30, -150, 0], amp: [3, 1, 2.4], cycles: 2, waves: 0.7, phase: half * 0.33 } }, (c) => BUNCHES.forEach((b, i) => { if (i % 3 === half) bunch(c, b, 15.5, i + 1); }));
    // The rest of the crown, out of the picture.
    k.clay('crown', { res: 0.7, turn: -0.3, group: 'leaves', back: false, shadow: false }, (c) => { UPPER.forEach((b, i) => bunch(c, b, 27, i + 40, i < 16 ? 0.24 : 0)); lump(c, on(26, 470, -66), [134, 74, 70], LEAVES[3], 11, 5); lump(c, on(26, 408, -70), [70, 26, 40], LEAVES[3], 9, 3); });

    // ---- the lad
    const collar = (x: number, y: number) => Math.abs(x) - Math.max(0, y - 26.4) * 0.86;
    person(k, 'm', POSE, { ...PLACE, skin: SKIN.fair, face: { mood: 'sad', gaze: true }, hair: { style: 'none', color: HAIR }, top: { color: JERKIN, sleeve: RED, sleeves: 'tight', neck: 'none' }, legs: { color: HOSE, shoe: 'shoe', shoeColor: BOOT }, hands: { L: 'open', R: 'flat' }, apart: ['R'] });
    // A shaggy black mop, falling over one side of his brow.
    k.clay('hair', { parent: 'm.skull', group: 'm.hair', res: 3.2, turn: 0.2, soft: 0.5 }, (c) => {
      c.ball(0, 12.6, -1.8, [6.4, 7, 7], HAIR);
      c.cut(() => c.shape([-5.2, 1, 1.2, 5.2, 13.6, 12], (x, y, z) => Math.max(Math.hypot(x / 5.2, (y - 6.6) / 7) - 1, (1.4 - z) / 5) * 5, HAIR));
      /** Roots lie close to the head, and the fringe falls just clear of it: the crown keeps one round shape. */
      const near = (x: number, y: number, z: number, most: number): V3 => { const far = Math.hypot(x / 6.4, (y - 12.6) / 7, (z + 1.8) / 7), q = y > 13 ? Math.min(1, most / far) : 1; return [x * q, 12.6 + (y - 12.6) * q, -1.8 + (z + 1.8) * q]; };
      LOCKS.forEach(([x, y, z, X, Y, Z, w], i) => c.tube([near(x, y, z, 0.84), near((x + X) / 2 + Math.sign(X) * 1.3, (y + Y) / 2 + 1.1, (z + Z) / 2 + 0.6 * Math.sign(Z), i > 12 ? 0.84 : 1.04), [X, Y, Z]], [w * 0.7, w * 0.86, 0.3], i % 4 === 1 ? 0x46343e : HAIR, 0.7));
    });
    // Heavy lids: he looks down into himself.
    k.clay('lids', { parent: 'm.skull', group: 'm', res: 4, shadow: false }, (c) => {
      const lash = poly([[1, 8.2], [1.7, 9], [3.4, 9.2], [5, 8.4], [3.4, 8.5], [1.8, 8.3]]), lid = poly([[0.9, 8.4], [1.6, 9.8], [3.4, 10.1], [5.2, 9], [5, 8.5], [3.4, 8.7], [1.8, 8.5]]);
      c.shape([-5.4, 7.6, 1.4, 5.4, 10.3, 7], (x, y, z) => { const a = Math.abs(x), face = Math.min(5.9 - (y - 6) * 0.108, 5 - (a - 3.7) * 1.87); return Math.max(Math.min(lash(a, y), lid(a, y)), z - face - 0.34, face - 0.5 - z) * 0.8; }, (x, y) => (lash(Math.abs(x), y) < 0.05 ? 0x2a1420 : 0xe6b896));
    });
    // The jerkin: wide over the shoulders, open at the throat on a red shirt, tied down the front.
    k.clay('yoke', { parent: 'm.body', group: 'm', res: 2.4, turn: 0.2 }, (c) => {
      c.plate([[17.5, 18.4, 11, 0, 1.6], [22, 18.8, 12, 0, 1.2], [27.4, 17.6, 11.8, 0, 0.6], [31, 15.2, 10.4, 0, 0.2], [33.6, 9, 7.8, 0, -0.2], [35.4, 5.4, 5.6, 0, -0.2]], (x, y, z) => (z > 0 && collar(x, y) < 0 ? RED : z > 0 && collar(x, y) < 0.9 ? 0x59664e : JERKIN), { n: 12, turn: 15 });
      c.tint(() => { for (const [y, w] of [[26.2, 2], [23.6, 1.7], [21.2, 1.5]]) c.box(0, y, 12, w * 2, 0.6, 8, 0, 0x4b573f); c.box(0, 22, 12, 0.6, 9, 8, 0, 0x4b573f); });
      // Red collar, turned out at both sides.
      c.mirror(() => c.at([3.2, 33.4, 5.4], [-28, 26, -34], () => c.box(0, 0, 0, 2.8, 5.4, 0.9, 0.2, 0xb02a28)));
    });
    // Loose red sleeves, full at the elbow.
    for (const s of ['L', 'R'] as const) {
      const FOLD = 0x8e1f28, folds = (y0: number, y1: number, p: number) => (x: number, y: number, z: number): number => { const a = Math.atan2(x, z) / 6.2832 + 0.5, f = (a * 7 + p + 0.03 * y) % 1; return y > y0 && y < y1 && f < 0.17 ? FOLD : RED; };
      k.clay(`puff${s}`, { parent: `m.arm${s}`, group: 'm', res: 1.8, turn: 0.15 }, (c) => c.plate([[-22, 5.4, 5.6], [-17, 6.8, 6.9], [-10, 6.2, 6.4], [-2, 4.4, 4.8]], folds(-20, -11, s === 'L' ? 0.2 : 0.6), { n: 9 }));
      k.clay(`cuff${s}`, { parent: `m.fore${s}`, group: s === 'R' ? 'm.armR' : 'm', res: 1.8, turn: 0.15 }, (c) => { c.plate([[-14.6, 3.6, 3.8], [-9, 5.6, 5.8], [-2, 6.7, 6.8], [4, 5.2, 5.4]], folds(-12, -1, 0.35), { n: 9 }); c.plate([[-16.4, 3.5, 3.7], [-14, 3.8, 4]], 0xa52a28, { n: 9 }); });
    }
    // The skirt of the jerkin over his thighs, from knee to knee.
    const kL = spot(POSE, PLACE, 'shinL'), kR = spot(POSE, PLACE, 'shinR'), hL = spot(POSE, PLACE, 'legL'), hR = spot(POSE, PLACE, 'legR');
    k.clay('lap', { group: 'm', res: 1.1, turn: 0.2 }, (c) => c.sheet(facet((u, v) => {
      const e = u * 2 - 1, a = Math.abs(e), [A, K] = e < 0 ? [hR, kR] : [hL, kL], i = Math.round(u * 14), j = Math.round(v * 4), z = i & 1 ? 1 : -1, w = Math.max(0, (a - 0.1) / 0.9) * 0.98, P = [0, 1, 2].map((n) => A[n] + (K[n] - A[n]) * w), mid = (kL[0] + kR[0]) / 2, full = Math.sqrt(1 - a ** 4), sag = Math.max(0, 1 - a * 3);
      const X = P[0] + (a < 0.1 ? (mid - P[0]) * (1 - a * 10) * 0.9 : 0), [y, f] = [[17, 5], [15.5 - 4 * sag, 11 + 6 * sag], [11 - 5 * sag, 17 + 12 * sag], [3 - 5 * sag + z, 20 + 16 * sag + z], [-7 * full - 6 * sag + 1.4 * z, 21 + 18 * sag + 1.6 * z]][j];
      return [X + (j ? e * 1.5 : -e * 6 * a), P[1] + (j === 0 ? y - 6 * a : y * (0.55 + 0.45 * full) + 5 * (1 - full)), P[2] + (j === 0 ? 8 - 30 * a * a : f * (0.35 + 0.65 * full))];
    }, 14, 4), 1.6, (u, v, side) => (side > 0 ? 0x5b4a48 : v > 0.94 ? 0x5e5648 : [0.12, 0.24, 0.35, 0.64, 0.75, 0.87].some((f, i) => Math.abs(u - f - (0.5 - f) * 0.3 * (1 - v)) < 0.003 + 0.011 * v && v > 0.3 + 0.12 * (i % 3)) ? 0x5e5648 : Math.abs(u - 0.5) > 0.1 + 0.1 * v ? 0x9c8876 : JERKIN)));

    // ---- cups
    cup(k, 'c1', { stand: true, h: 62, wide: 0.92, at: [on(-89, 9, 66)[0], on(-89, 9, 66)[1], 66] });
    const stand = (x: number, z: number): V3 => [on(x, 9, z)[0], on(x, 9, z)[1], z];
    k.copy('c2', 'c1', { at: stand(-49, 67), rot: [0, 20, 0], group: 'c2' }); k.copy('c3', 'c1', { at: stand(3, 72), rot: [0, -14, 0], group: 'c3' });
    k.pivot('offer', { at: CUP });
    k.pivot('grip', { parent: 'offer' });
    cup(k, 'c4', { parent: 'grip', h: 78, wide: 0.9, water: 0.7, liquid: 0x9e2a3c, group: 'c4', pop: true });
    cloudHand(k, 'hand', { parent: 'grip', group: 'hand', pose: 'grip', from: 'left', thumb: 'over', skin: 0xf4dcb6, rays: false, scale: 0.33, at: [0, -6.4, 0] });
    aceCloud(k, 'cloud', CLOUD, { parent: 'offer', colors: [0xdccbc6, 0xc3a985, 0x4a3440], thick: 12, res: 1.05, shadow: false });

    // ---- far off, and high up
    k.clay('bush', { res: 1, turn: 0.1, shade: 0.8 }, (c) => { for (const [i, [X, Y, z, r]] of ([[-57, 100, -100, 9], [-46, 99, -108, 11], [-38, 104, -112, 9], [-52, 110, -104, 8], [-64, 95, -98, 6]] as const).entries()) lump(c, on(X, Y, z), [r, r * 0.9, r], (ring, side) => ((ring * 3 + side) % 4 ? 0x5f8a4c : 0x456b42), 8, 4, i); });
    ([[-190, 470, 340, 3], [230, 330, 300, 9], [-330, 330, 320, 7]] as const).forEach(([X, Y, w, seed], i) => cloud(k, `sky${i}`, { at: on(X, Y, -1000), w, h: w * 0.34, seed, colors: 'fair', curls: 0 }));
    k.clay('leaf', { res: 2, shadow: false, turn: -0.4 }, (c) => leaf(c, grow([0, -6, 0], [0, 1, 0], [0, 0, 1]), OAK, 13, LEAVES[0], { edge: LEAVES[3], line: 0.8, vein: LEAVES[2] }));
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), breath = wave(t, 3);
    // The cloud comes nearer and gives the cup a shake; he turns his face away and leaves it there; it waits, tries once more, and goes back.
    const [near, tip, away, sigh] = keys(t, [[0, 0, 0, 0, 0], [0.12, 0, 0, 0, 0], [0.17, -0.12, 0, 0, 0], [0.23, 1, 0, 0, 0], [0.25, 1, 1, 0, 0], [0.275, 1, -0.8, 0, 0], [0.3, 1, 0.7, 0, 0], [0.33, 1, 0, -0.08, 0], [0.365, 1, 0, 1.08, 0.7], [0.4, 0.94, 0, 1, 0], [0.55, 0.94, 0, 1, 0], [0.59, 1.14, 0.9, 1, 0], [0.62, 1.14, -0.7, 1.1, 0], [0.65, 1.14, 0, 1.12, 0.3], [0.72, 0.9, 0, 1.04, 0], [0.8, 0, 0, 0.95, 0], [0.86, 0, 0, 0, 1], [0.93, 0, 0, 0, 0]]);
    r.move('offer', 17 * near, 2.5 * near + 1.6 * wave(t, 2, 0.2), 6 * near); r.turn('grip', 0, 0, -9 * tip); r.move('grip', 1.5 * tip, 0, 0);
    r.turn('m.body', 1.2 * breath - 3 * sigh, 7 * away, -2 * away);
    r.turn('m.head', -0.8 * breath - 13 * away + 3 * sigh, 46 * away, -9 * away);
    for (const s of ['L', 'R'] as const) r.turn(`m.arm${s}`, -1.4 * sigh, 0, (s === 'L' ? 1 : -1) * (0.5 * breath + 1.6 * sigh));
    // Lids down over the cups; a look at the new one when it comes; eyes shut while he turns.
    const shut = [0.06, 0.345, 0.5, 0.835, 0.95].some((a) => Math.abs(t - a) < 0.012); r.show('m.blink', shut); r.show('m.face', !shut); r.show('lids', !shut && t > 0.36 ? away < 0.3 : !shut && !(t > 0.2 && t < 0.335)); look(r, 'm', t > 0.2 && t < 0.335 ? -1 : t > 0.56 && t < 0.66 ? -1 : away > 0.6 ? 1 : 0, shut);
    // The leaf: trembles on its twig, comes down in two swings, lies on his hair, is blown away; and a new one opens.
    const B = POSE.body as V3, N = POSE.head as V3, hair = crown({ ...POSE, body: [B[0] + 1.2 * breath - 3 * sigh, B[1] + 7 * away, B[2] - 2 * away], head: [N[0] - 0.8 * breath - 13 * away + 3 * sigh, N[1] + 46 * away, N[2] - 9 * away] }), fresh = t > GONE;
    const fall = (t - OFF) / (LANDS - OFF), fly = (t - GOES) / (GONE - GOES), hung = fall <= 0 || fresh, lies = fall >= 1 && fly <= 0, by = (P: readonly V3[], u: number) => curve(P, u * (P.length - 1));
    const at = hung ? on(...DOWN[0]) : lies ? hair : fall < 1 ? by([...DOWN.map((q) => on(...q)), hair], fall ** 1.15) : by([hair, ...AWAY.map((q) => on(...q))], Math.min(1, fly ** 1.2)), rock = Math.sin(fall * 9.4), tremble = t > 0.33 ? wave(t, 32) : 0.3 * wave(t, 5);
    r.move('leaf', ...at); r.scale('leaf', fresh ? 0.1 + 0.9 * smooth(GONE + 0.02, 0.97, t) : 1);
    if (hung) r.turn('leaf', 14, 0, 186 + 12 * tremble); else if (lies) r.turn('leaf', -38 + 6 * wave(t, 20), 0, 62 + 24 * away); else if (fall < 1) r.turn('leaf', -50 - 24 * rock, 40 * rock, 186 - 90 * fall); else r.turn('leaf', -34 * Math.cos(fly * 16), 40 * Math.sin(fly * 13), 80 + 620 * fly);
    [0, 1, 2].forEach((i) => r.move(`sky${i}`, 24 * wave(time, 1, i * 0.27), 3 * wave(time, 1, i * 0.4)));
    r.camera(4 * wave(time, 1), 2 * wave(time, 2, 0.3), 0);
  },
  audio: { root: 'D3', scale: 'dorian', space: 0.3, layers: [{ type: 'breeze', gain: 0.5 }, { type: 'pad', gain: 0.16, tone: 0.5 }], events: [{ type: 'glass', gain: 0.22, at: [0.26, 0.6] }, { type: 'sigh', gain: 0.35, at: 0.36 }, { type: 'sigh', gain: 0.34, at: 0.87 }] },
});
