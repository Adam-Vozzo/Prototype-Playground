/**
 * IV The Emperor. He has sat here so long that he is part of the stone. The hot wind of his desert leans on him, tears at beard
 * and mantle and pushes the sceptre over; it comes back harder; he does not give way. Then the fist lifts the sceptre and brings
 * it down on the rock, and the wind is gone: dust runs from the horns of the rams and light climbs his armour up to the crown.
 * Kept from Smith's card: four rams' heads on a grey throne, the closed crown with its round stones, a white beard to the
 * breast, ankh and golden orb, armour from the elbow and from the knee, a dark mantle wound over a red robe with the ram's
 * sign on his left shoulder, and behind him bare mountains, yellow on one side and orange on the other, with one thin river.
 */
import { facet, poly, type Clay, type V3 } from '../../engine/clay';
import { hash, mix } from '../../engine/color';
import { defineScene, ease, held, keys, onCard, wave, type Kit } from '../../engine/kit';
import { crown } from '../../models/crowns';
import { joints, level, look, offer, person, POSES, reach, strike, type Place, type Pose } from '../../models/people';
import { kite } from '../../models/places';
import { emperorThrone } from '../../models/thrones';
import { orb, sceptre } from '../../models/trappings';

const LOOP = 10, DRAWINGS = 80, H = 341, FLOOR = 33;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, H);
const RED = 0xd83a2c, FOLD = 0xa42626, DEEP = 0x7c1c2a, MANTLE = 0x8c2632, SHADOW = 0x611a2a, NIGHT = 0x2a1624, STEEL = 0x9fc6d8, DARK = 0x2b2f42, WHITE = 0xf3efea, SAND = 0xf6d79a;

// ---- the Emperor
const PLACE: Place = { at: [3, 142, -36], scale: 2.7, seated: true };
const SIT: Pose = { ...POSES.sit, head: [3, 0, 0], legR: [-82, 0, -4], shinR: [80, 0, 6], legL: [-80, 0, 16], shinL: [78, 0, -12], footL: [16, 13, 0], footR: [22, 4, 0] };
const PALM: V3 = at(70, 160, 16);
/** `up` lifts the fist off the stone. */
const grip = (p: Pose, up: number): Pose => reach(p, PLACE, 'handR', at(-75, 160 + up, 26), { grip: [-0.04, 1, 0], bend: [-0.4, -1, -0.5] });
const POSE = grip(offer(SIT, PLACE, 'handL', PALM, { fingers: [-0.45, 0.35, 1], palm: [0, 1, -0.3], bend: [0.7, -1, -0.4] }), 0);

/**
 * What the wind does to cloth and beard, drawing by drawing: how hard it blows, and where the ripple is. First the printed card,
 * then half a gust, then two drawings of a full one that take turns.
 */
type Blow = readonly [force: number, ripple: number];
const CALM: Blow = [0, 0], BLOWS: readonly Blow[] = [CALM, [0.5, 0.15], [1, 0], [1, 0.5]], ripple = (q: number) => Math.sin(q * 6.2832);

const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const along = (P: readonly V3[], w: number): V3 => { const i = Math.max(0, Math.min(P.length - 2, Math.floor(w))); return mix3(P[i], P[i + 1], w - i); };
/** How far a swag stands out: it swells on the way down and tucks in sharply under itself. */
const swell = (p: number) => (p < 0.8 ? Math.sin((p / 0.8) * 1.45) : (1 - p) / 0.2);

/**
 * The mantle, in body space: one heavy cloth wound round him. Each fold starts on his right shoulder, sinks across the
 * breast and climbs over his left forearm; behind, it closes round the back. Rows of five points from right to left.
 */
const WIND: readonly (readonly [number, readonly V3[]])[] = [
  [0, [[-6.6, 35, -1], [-4.4, 32.6, 4.4], [0, 31, 6.4], [4.4, 32.6, 4.4], [6.6, 35, -1]]],
  [0.28, [[-14.6, 33.4, -1], [-8.4, 29, 8], [2, 24, 10.8], [11, 25.6, 9.4], [17, 31.4, 0]]],
  [0.6, [[-19.6, 30.4, 1], [-12, 22.6, 10], [2, 15.4, 12], [14, 15.8, 12], [23, 20.6, 4]]],
  [0.86, [[-23, 26, 3], [-14.4, 16.4, 11.2], [1.4, 9.4, 13.6], [15, 9, 15.4], [26.6, 13.4, 8]]],
  [1, [[-23.8, 22.4, 3.4], [-15, 13, 11], [1.4, 6.2, 13.8], [15, 5.6, 16.2], [25.4, 8.6, 10]]],
];
/** Where each fold ends: broad ones and narrow ones, the last is the border. */
const ENDS = [0.1, 0.3, 0.42, 0.62, 0.82, 1], ROWS = [0, 0.05, 0.1, ...ENDS.slice(1).flatMap((b, i) => [0.4, 0.8, 1].map((p) => ENDS[i] + (b - ENDS[i]) * p))];
/** Which fold s lies in, and how far down it. */
const foldAt = (s: number): [number, number] => { let i = 0; while (i < ENDS.length - 2 && ENDS[i + 1] < s) i++; return [i, (s - ENDS[i]) / (ENDS[i + 1] - ENDS[i])]; };
const mantle = (e: number, s: number, full = 1, [b, f0]: Blow = CALM): V3 => {
  let i = 1; while (i < WIND.length - 1 && WIND[i][0] < s) i++;
  const t = (s - WIND[i - 1][0]) / (WIND[i][0] - WIND[i - 1][0]), w = e * 4, q = Math.min(3, Math.floor(w)), P = (j: number) => mix3(WIND[i - 1][1][j], WIND[i][1][j], t), [f, down] = foldAt(s), d = s < 0.1 ? 0 : swell(down) * [1.6, 1.1, 1.8, 1.7, 1.2][f] * Math.min(1, e * 5, (1 - e) * 5) * full;
  // A curve through the points, not a chain of straight pieces.
  const p0 = P(Math.max(0, q - 1)), p1 = P(q), p2 = P(q + 1), p3 = P(Math.min(4, q + 2)), u = w - q, c = (a: 0 | 1 | 2) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * u + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * u * u + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * u * u * u);
  // Pressed to his breast on the side the wind comes from, off his arm and flapping on the other. The collar holds.
  const g = b * s ** 1.2, lee = e ** 3, r = ripple(e * 1.4 + s * 0.3 - f0);
  return [c(0) + g * (1.4 + 6 * lee + 1.2 * lee * r), c(1) - 0.4 * d + g * (3.4 * lee + (0.5 + 1.8 * e * e) * r), c(2) + d + g * (1.5 * r - 0.8 * (1 - e) + 1.5 * lee)];
};
const mantleRow = (v: number) => { const w = v * (ROWS.length - 1), i = Math.min(ROWS.length - 2, Math.floor(w)); return ROWS[i] + (ROWS[i + 1] - ROWS[i]) * (w - i); };
/** The ram's sign: a long face between two curled horns. */
const FACE = poly([[-1.6, 1.6], [1.6, 1.6], [1.3, -2], [0.6, -4.9], [-0.6, -4.9], [-1.3, -2]]), sign = (x: number, y: number) => { const a = Math.abs(x), X = a - 3.1, Y = y + 0.1, r = Math.hypot(X, Y), t = Math.atan2(Y, X); return FACE(x, y) < 0 || (Math.abs(r - 2.35) < 0.62 && !(t < -1.9 || t > 2.3)) || (r < 2.6 && r > 1 && t < -1.4 && t > -2.3) || (y > 1.9 && y < 3.1 && a < 3.4 && y - 2.5 < 0.6 - 0.1 * a); };

const J = joints(POSE);
/** The robe over his lap, from his right to his left: waist, hip, knees. It covers the right knee and is drawn back over the left one. */
const R: V3 = [J.shinR[3], J.shinR[7], J.shinR[11]], L: V3 = [J.shinL[3], J.shinL[7], J.shinL[11]], hump = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));
const lap = (u: number, v: number): V3 => {
  const x = R[0] - 9.5 + u * (L[0] - R[0] + 18), r = hump(x, R[0], 6.6), l = hump(x, L[0], x < L[0] ? 8.6 : 6.6), top = Math.max(r, l), q = Math.max(0, Math.min(1, (x - R[0]) / (L[0] - R[0]))), out = Math.max(0, (R[0] - 3 - x) / 6.5, (x - L[0] - 3) / 6), kz = R[2] + (L[2] - R[2]) * q, y = R[1] + (L[1] - R[1]) * q - 4.6 + 12.4 * top - 8 * Math.min(1, out), z = kz - 9 * Math.min(1, out) - 3 * (1 - top);
  return along([[-11 + 22 * u, 7, 7 - 5 * (2 * u - 1) ** 2], [x * 0.94, 5.4 + 2 * top - 5 * out, 14 - 7 * Math.min(1, out)], [x, y + 0.6, z - 5], [x, y - 1.6 - 1.4 * r, z + 2 + 4.6 * r], [x, y - 2 - 5.4 * r, z + 1 + 2.6 * r]], v * 4);
};
/** Between the knees it hangs in loops, one under the other; w = 0 is the edge of the lap, 1 the lowest hem. */
const LOOPS = 3, LOOPED = [0, ...Array.from({ length: LOOPS }, (_, i) => [0.4, 0.8, 1].map((p) => (i + p) / LOOPS)).flat()], loopRow = (v: number) => { const w = v * (LOOPED.length - 1), i = Math.min(LOOPED.length - 2, Math.floor(w)); return LOOPED[i] + (LOOPED[i + 1] - LOOPED[i]) * (w - i); };
const loop = (u: number, w: number): V3 => {
  const e = u * 2 - 1, x0 = R[0] + 0.5, x1 = L[0] - 1, c = 1 - e * e, n = w * LOOPS, d = swell(n - Math.min(LOOPS - 1, Math.floor(n))) * 2.2 * Math.sqrt(c), y0 = 1.5 + (R[1] + (L[1] - R[1]) * u) + 2 * e * e;
  return [x0 + (x1 - x0) * u + (e < 0 ? 1 : -2.4) * w * (1 - c), y0 - 2 - (4 + 21 * c) * w - 0.3 * d, R[2] + (L[2] - R[2]) * u + (e < 0 ? -3.4 : 1) * e + 0.4 - 4 * w * c + d];
};

/** Plate for the lower leg, after the Knight's: a long greave, a cop on the bare knee, and a pointed shoe of seven lames. */
function greave(c: Clay, cop: boolean): void {
  c.metal(() => {
    c.plate([[-28, 2.9, 3.2], [-21, 3.5, 3.9], [-9, 4.9, 5.5, 0, -0.4], [-2, 4.6, 5]], STEEL, { turn: 30 });
    if (cop) c.at([0, 0.6, 0.6], [84, 0, 0], () => c.plate([[-4, 5.6, 5.9], [2.6, 5.8, 6], [6.6, 3.4, 3.8], [8, 0.8, 1.4]], STEEL, { n: 8, turn: 22.5 }));
  });
  c.tint(() => { c.at([0, -5.4, 3], [-8, 0, 0], () => c.box(0, 0, 0, 14, 0.8, 9, 0, DARK)); c.box(0, -14, 5.4, 0.7, 17, 3, 0, 0x5c7f98); });
}
function sabaton(c: Clay): void {
  c.metal(() => c.profile([[-4.6, -5.4], [-4.4, 2], [2.8, 2.8], [9, -0.8], [20, -4.6], [9, -5.6]], (x, z) => (Math.abs(x) - 3.9 + Math.max(0, z - 5) * 0.24) * 0.95, STEEL));
  c.tint(() => { for (let i = 0; i < 6; i++) c.at([0, 0, 3.4 + i * 2.5], [-14, 0, 0], () => c.box(0, 0, 0, 12, 16, 0.6, 0, 0x3f5672)); });
}
const LOCKS = [[-4.7, 1.5, -15], [4.7, 1.5, -13.4], [-2.5, 1.7, -22], [2.6, 1.7, -20], [0, 1.8, -27]] as const;
function emperor(k: Kit): void {
  person(k, 'p', POSE, {
    ...PLACE, age: 'old', skin: 0xe8a878, face: { mood: 'stern', gaze: true, brow: 0x6a5450 }, hair: { style: 'long', color: WHITE }, beard: { style: 'moustache', color: WHITE },
    top: { color: DEEP, sleeves: 'tight', neck: 'none' }, hands: { L: 'palm', R: 'fist' }, legs: { color: DEEP, shoe: 'none' },
  });
  crown(k, 'crown', { kind: 'emperor', parent: 'p.skull', grow: 1.12, y: 13.4 });
  // A beard of long locks, down over the mantle to the breast: five of them, each hanging over the next.
  k.pivot('chin', { parent: 'p.skull', at: [0, 1.4, 5] });
  for (const [i, [b, f]] of BLOWS.entries()) k.clay(`beard${i}`, { parent: 'chin', group: 'beard', res: 2.2, soft: 0.4, turn: 0.2 }, (c) => {
    // The wind lays it over to one side, more and more toward its tip.
    const lay = ([x, y, z]: V3): V3 => { const q = Math.max(0, -y) / 27; return [x + b * (11 * q ** 1.6 + 2 * q * ripple(0.9 * q - f)), y + b * 4 * q * q, z - b * 1.5 * q]; };
    c.plate(([[-22, 1.6, 0.8, 0, 11.6], [-14, 3.6, 1.8, 0, 9.6], [-7, 5, 2.4, 0, 5.6], [-1, 5.6, 3.2, 0, 1], [1.8, 5.2, 2.6, 0, -1.2]] as const).map(([y, w, d, x, z]) => { const p = lay([x, y, z]); return [p[1], w, d, p[0], p[2]]; }), WHITE, { n: 9 });
    for (const [x, w, y] of LOCKS) c.tube(([[x * 1.05, 0.6, 2.6 - Math.abs(x) * 0.3], [x * 1.2, y * 0.42, 7.4 - Math.abs(x) * 0.3], [x * 0.86, y * 0.8, 11.4 - Math.abs(x) * 0.3], [x * 0.5, y, 13 - Math.abs(x) * 0.3]] as V3[]).map(lay), [w * 0.8, w * 1.2, w, 0.3], WHITE);
    c.tint(() => { for (const [x, a, e] of [[-3.5, -3, -15], [-1.3, -5, -21], [1.3, -3, -19], [3.7, -4, -14]]) c.tube(([[x, a, 5], [x * 1.1, (a + e) / 2, 10.4], [x * 0.7, e, 13]] as V3[]).map(lay), [0.3, 0.8, 0.3], 0xb3a8bc); });
  });
  for (const s of ['L', 'R']) { k.clay(`greave${s}`, { parent: `p.shin${s}`, group: `leg${s}`, res: 1.8, soft: 0.5 }, (c) => greave(c, s === 'L')); k.clay(`shoe${s}`, { parent: `p.foot${s}`, group: `leg${s}`, res: 2, soft: 0.5 }, sabaton); }
  // Vambraces, with a flared cuff, and a cop on the right elbow.
  for (const s of ['L', 'R']) k.clay(`arm${s}`, { parent: `p.fore${s}`, group: `arm${s}`, res: 1.8, soft: 0.5 }, (c) => {
    c.metal(() => { c.plate([[-16.4, 3.1, 3.4], [-9, 3.9, 4.2], [0.6, 4.5, 4.7]], STEEL, { n: 7 }); c.plate([[-17.6, 4.3, 4.6], [-13.8, 3.2, 3.5]], STEEL, { n: 7 }); c.at([0, 0.6, -1.4], [90, 0, 0], () => c.plate([[-3.4, 5.2, 5.2], [1.4, 5.2, 5.2], [5.6, 0.8, 0.8]], STEEL, { n: 7 })); });
    c.tint(() => { for (const y of [-2.6, -11.6]) c.box(0, y, 0, 14, 0.8, 14, 0, DARK); });
  });
  const cloth = { parent: 'p.hips', group: 'robe', res: 1.5, turn: 0.16 };
  k.clay('lap', cloth, (c) => c.sheet(facet(lap, 18, 4), 1.3, (u, v, side) => { const a = (u - 0.54) / 0.34, w = v * 4; if (side > 0) return DEEP;
    // Curves from knee to knee, one under the other, and pulls that run from the belt out over the right knee.
    if (Math.abs(a) < 1 && [0.7, 1.25, 1.8, 2.4].some((q, i) => { const m = 1 - (a + 0.12 * Math.sin(i * 2.6)) ** 2; return m > 0 && Math.abs(w - q - 0.75 * m) < 0.13 * m; })) return FOLD;
    return [[0.09, 0.02, 1.1, 2.9], [0.2, 0.07, 0.9, 2.5]].some(([x, b, p, q]) => w > p && w < q && Math.abs(u - x - b * (w - p)) < 0.02 * Math.sin(((w - p) / (q - p)) * 3.14)) ? FOLD : RED;
  }));
  k.clay('loops', cloth, (c) => c.sheet(facet((u, v) => loop(u, loopRow(v)), 14, LOOPED.length - 1), 1.3, (u, v, side) => { const n = loopRow(v) * LOOPS, p = n - Math.round(n), e = Math.abs(u * 2 - 1); return side > 0 ? DEEP : n < LOOPS - 0.3 && p > -0.1 && p < 0.46 * (1 - e ** 3) ? FOLD : RED; }));
  // Down the right shin it hangs like a wide trouser leg.
  k.clay('leg', { ...cloth, parent: 'p.shinR', turn: 0.24 }, (c) => c.sheet(facet((u, v) => { const i = Math.round(u * 16) % 16, a = (u + 0.5) * 6.2832, f = 1 + (i & 1 ? 0.1 : -0.06) * v; return [Math.sin(a) * (4.6 + 3.2 * Math.min(1, v * 2.4)) * f, 1.6 - 19.6 * v + (i % 4 === 1 ? 0.9 : 0) * v, Math.cos(a) * (4.6 + 2.8 * Math.min(1, v * 2.4)) * f + 0.6]; }, 16, 3), 1.3, (u, v, side) => (side > 0 ? DEEP : v > 0.3 && Math.abs(((u * 8) % 1) - 0.5) < 0.3 * Math.sin((v - 0.3) * 4.4) ? FOLD : RED)));
  // Fingers closed round the shaft.
  k.clay('fingers', { parent: 'p.handR', group: 'armR', res: 3, soft: 0.5 }, (c) => { for (const z of [-2.7, -0.9, 0.9, 2.6]) c.tube([[-1.6, -6.4, z], [0.8, -7, z], [2.9, -5.6, z], [2.9, -3.6, z]], [0.95, 1, 1, 0.8], 0xe8a878); c.tint(() => { for (const z of [-1.8, 0, 1.75]) c.box(1.4, -5, z, 4.4, 6, 0.44, 0, 0x9a5a44); }); });
  // The skirt of it behind his legs, down from the seat in one long curve.
  k.clay('train', { group: 'train', res: 0.7, turn: 0.3 }, (c) => c.sheet(facet((u, v) => { const e = u * 2 - 1, i = Math.round(u * 14), m = i & 1 ? 1 : -1, top = 118, low = 60 + 40 * Math.abs(e) ** 2.4; return [5 + e * 50, top + (low - top) * v, 23 + 4 * v * (1 - e * e) + m * 1.5 * v]; }, 14, 3), 1.4, (_u, v, side) => (side > 0 ? DEEP : v > 0.93 ? RED : FOLD)));
  for (const [i, blow] of BLOWS.entries()) {
  k.pivot(`cape${i}`, { parent: 'p.body' }); const cape = { parent: `cape${i}`, group: 'mantle' };
  // The mantle: front in heavy swags, back in one fall.
  k.clay(`mantle${i}`, { ...cape, res: 1.6, turn: 0.1 }, (c) => c.sheet(facet((u, v) => mantle(u, mantleRow(v), 1, blow), 20, ROWS.length - 1), 1.3, (u, v, side) => {
    const s = mantleRow(v), [f, p] = foldAt(s), a = Math.abs(u * 2 - 1 - 0.14 * Math.sin(f * 2.3));
    if (side > 0) return NIGHT;
    // Its border: a broad dark band between two lines.
    if (f === 4) return p < 0.1 || p > 0.9 ? NIGHT : SHADOW;
    return f > 0 && s > 0.1 && p < 0.44 * (1 - a ** 3) ? SHADOW : f < 4 && p > 0.93 && a < 0.8 ? SHADOW : MANTLE;
  }));
  // The sign on his left shoulder, on a finer piece of the same surface.
  k.clay(`sign${i}`, { ...cape, res: 3.2, turn: 0.1, shadow: false }, (c) => c.sheet((u, v) => { const p = mantle(0.56 + 0.42 * u, 0.08 + 0.5 * v, 0.4, blow); return [p[0] + 0.3, p[1] + 0.3, p[2] + 1.5]; }, 0.5, (u, v) => { const [x, y] = mantle(0.56 + 0.42 * u, 0.08 + 0.5 * v, 0), X = x - 14.4, Y = y - 25.6, r = Math.hypot(X, Y); return r > 7.8 ? -1 : r > 7 || (r > 5.9 && r < 6.4) ? MANTLE : sign(X * 1.04, Y * 1.04) ? 0xe84a34 : NIGHT; }));
  k.clay(`back${i}`, { ...cape, res: 0.8, turn: 0.3 }, (c) => c.sheet(facet((u, v) => {
    const A = mantle(0, 0.05 + 0.95 * v, 1, blow), B = mantle(1, 0.05 + 0.95 * v, 1, blow), n = Math.round(u * 16), q = Math.sin(u * Math.PI), m = (n & 1 ? 1 : -1) * 0.9 * v; return [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u - q * v * 5, A[2] + (B[2] - A[2]) * u - q * (7 + 6 * Math.min(1, v * 2)) + m];
  }, 16, 4), 1.3, (_u, _v, side) => (side > 0 ? MANTLE : NIGHT)));
  }
  k.pivot('hold', { ...level('p', POSE, PLACE, 'handR', [0, -4.6, 0], [0, 0, 2.4]) });
  sceptre(k, 'sceptre', { parent: 'hold', kind: 'ankh', scale: 0.88, group: 'sceptre', res: 3 });
  k.pivot('palm', { ...level('p', POSE, PLACE, 'handL', [1.4, -4.4, 0.4]) });
  orb(k, 'orb', { parent: 'palm', r: 3.7, group: 'orb', res: 3 });
}

// ---- his land
/** Bare rock like candle wax: pillar beside pillar, all running together to one summit. `top` = skyline 0–1 over the width. */
function massif(k: Kit, name: string, o: { at: V3; w: number; h: number; d?: number; n?: number; seed: number; colors: readonly [number, number, number]; top: (u: number) => number; ink?: boolean }): void {
  const { w, h, d = h * 0.42, n = 12, seed, colors, top } = o, S = Math.max(w, h) / 50, X: number[] = [0];
  for (let i = 0; i < n; i++) X.push(X[i] + 0.6 + 0.8 * hash(i, seed)); const W = X[n];
  // Ridge lines stand forward, the clefts between them stay back. Broken planes under the summit, then straight down.
  const col = Array.from({ length: 2 * n + 1 }, (_, i): V3[] => {
    const j = i >> 1, ridge = i & 1, u = (ridge ? (X[j] + X[j + 1]) / 2 + 0.2 * (hash(i, seed + 2) - 0.5) : X[j]) / W, y = h * top(u) * (0.9 + 0.12 * hash(i, seed + 4)), z = d * (ridge ? 1 : 0.6), x = (u - 0.5) * w, jog = (q: number) => (hash(i, seed + q) - 0.5) * (w / n) * 0.7;
    // The outermost columns run back, so that no edge shows from the side.
    if (i === 0 || i === 2 * n) return [[x, y * 0.96, -d], [x, y * 0.8, -d], [x, y * 0.55, -d], [x, y * 0.3, -d], [x, -2, -d]];
    return [[x, y, 0], [x + jog(10), y * (0.86 + 0.05 * hash(i, seed + 12)), z * 0.36], [x + jog(14) * 0.8, y * (0.6 + 0.12 * hash(i, seed + 16)), z * 0.62], [x, y * 0.3, z * 0.82], [x * 1.02, -2, d * (0.9 + 0.2 * hash(i, seed + 8))]];
  });
  k.clay(name, { at: o.at, group: name, res: 2, soft: 0.5, turn: -1, shade: 0.4, shadow: false, ink: 'soft' }, (c) => c.sheet(facet((u, v) => { const q = along(col[Math.round(u * 2 * n)], v * 4); return [q[0] / S, q[1] / S, q[2] / S]; }, 2 * n, 4), 0.1, (u, v) => { const q = (u * n) % 1; return v > 0.3 && (q < 0.045 || q > 0.965) ? colors[2] : q < 0.5 ? colors[0] : colors[1]; }));
  k.data.nodes[k.data.nodes.length - 1].scale = S;
}

/** His seat stands on a low rise; before it the ground falls away. */
const ground = (_x: number, z: number) => 20 - 17 * ease(Math.max(0, Math.min(1, (z + 70) / 90)));
const STREAKS = [[-330, 545, 330], [300, 640, 400], [-90, 760, 300], [430, 880, 380], [-520, 980, 420], [60, 1110, 360]] as const;
/** Front faces of the throne: arms, back, step. */
const PIT = [34.3, -57, 41.4];
/** Sand on the wind, in swarms: behind the throne at every height, before it only low over the step and his feet. */
const SWARMS = 20, NEAR = 7, CHIPS = 9, lane = (i: number): V3 => (i < NEAR ? [0, 36 + 11 * ((i * 3) % NEAR), 60 + 5 * i] : [0, 64 + 250 * ((((i - NEAR) * 5) % (SWARMS - NEAR)) / (SWARMS - NEAR)), -95 - 40 * hash(i, 53)]);
/** When the swarms set out in each of the two gusts, and how long one takes to cross. */
const GUSTS = [[0.045, 0.16], [0.375, 0.21]] as const, CROSS = 0.1;
/**
 * The light on his armour: a streak that climbs one shin, then the other, then both forearms. For each plate its shape as
 * `greave` and the vambrace have it, the joint it sits on, where on it the streak stands, and from which drawing after the blow.
 */
const PALE = 0xdcebf4, GREAVE = { rings: [[-28, 2.9, 3.2, 0], [-21, 3.5, 3.9, 0], [-9, 4.9, 5.5, -0.4], [-2, 4.6, 5, 0]], n: 8, turn: 30 }, BRACE = { rings: [[-16.4, 3.1, 3.4, 0], [-9, 3.9, 4.2, 0], [0.6, 4.5, 4.7, 0]], n: 7, turn: 0 };
const GLINTS = [{ on: 'shinR', plate: GREAVE, ys: [-25.4, -23.4, -21.4], from: 2 }, { on: 'shinL', plate: GREAVE, ys: [-24, -19.8, -15.6, -11.4, -7.4], from: 5 }, { on: 'foreR', plate: BRACE, ys: [-11, -6], from: 11 }, { on: 'foreL', plate: BRACE, ys: [-11, -6], from: 12 }] as const;
const KNEE = 10, CROWN = 13;
const GRAINS = 20, PUFFS = 4, HORNS: readonly V3[] = [[-72, 268, -56], [78, 268, -56], [-88, 124, 34], [94, 124, 34]];

export default defineScene({
  loop: LOOP,
  build(k) {
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.2, 0xf8c866], [0, 0xf7b14c], [0.07, 0xf38c3c], [0.18, 0xea6430], [0.4, 0xdc4a2a], [0.75, 0xbe362c], [1, 0x9c2c38]] });
    k.light({ dir: [-0.46, 0.62, 0.7], tones: 'day', ink: 0.75, area: { r: 230, at: [0, 140, 0] }, fog: { color: 0xf6a848, near: 640, far: 3000, max: 0.8 } });
    k.world({ eye: [0, 160, 590], at: [0, 165, 0], fit: [250, 400], yaw: 38, pitch: [-14, 34] });

    // Orange desert, and the one river that crosses it at the foot of the mountains.
    const river = (x: number, z: number) => Math.abs(z + 176 + 14 * Math.sin(x / 170) + 6 * Math.sin(x / 47)) - 15;
    k.land({ rect: [-1900, -2600, 1900, 760], cell: 80, texel: 2, height: ground, color: (x, z) => { const r = river(x, z); return r < 0 ? (r > -3.4 ? 0x9fd0d8 : 0x5d8fb4) : r < 5 ? 0xc98438 : Math.sin(z / 23 + 1.7 * Math.sin(x / 130) + 0.8 * Math.sin(x / 41)) > 0.72 ? 0xe9a04a : 0xf2b75a; } });
    const Y = [0xf4d160, 0xd9a03e, 0xa9702e] as const, O = [0xf3a044, 0xcf7030, 0x984424] as const, haze = (c: readonly [number, number, number], q: number): [number, number, number] => [mix(c[0], 0xf4a048, q), mix(c[1], 0xf4a048, q), mix(c[2], 0xf4a048, q)];
    const peak = (p: number, wide: number, low = 0.3) => (u: number) => Math.max(low * (1 - Math.abs(u * 2 - 1) ** 6), 1 - (Math.abs(u - p) / wide) ** 1.5);
    massif(k, 'west', { at: [-196, 18, -330], w: 330, h: 222, n: 13, seed: 3, colors: Y, top: peak(0.72, 0.62, 0.5) });
    massif(k, 'east', { at: [206, 18, -330], w: 330, h: 258, n: 13, seed: 8, colors: O, top: peak(0.3, 0.6, 0.45) });
    massif(k, 'westFar', { at: [-520, 18, -620], w: 620, h: 420, n: 15, seed: 12, colors: haze(O, 0.25), top: peak(0.45, 0.5, 0.4) });
    massif(k, 'eastFar', { at: [560, 18, -640], w: 640, h: 380, n: 14, seed: 17, colors: haze(Y, 0.3), top: peak(0.6, 0.5, 0.45) });
    massif(k, 'far', { at: [0, 18, -1250], w: 1500, h: 520, n: 18, seed: 23, colors: haze(O, 0.5), top: (u) => 0.55 + 0.25 * Math.sin(u * 9) + 0.18 * Math.sin(u * 23) });

    emperorThrone(k, 'throne', { at: [3, FLOOR - 28.8, -19], scale: 2.4, w: 65, seat: 38, arms: 43, back: 116, backW: 56, under: 0x30222e, base: [84, 12, 48], step: 9, res: 1.8 });
    // Pits and chisel marks, a few on every face.
    k.clay('pits', { ink: false, shadow: false, res: 0.5, back: false }, (c) => {
      const mark = (x: number, y: number, z: number, i: number) => { const l = hash(i, 31) < 0.4 ? 3.4 : 0.9; kite(c, [x - 0.7, y - l, z], [x + 0.7, y - l, z], [x + 0.7, y + l, z], [x - 0.7, y + l, z], 0x6f6072); };
      for (let i = 0; i < 26; i++) { const s = i & 1 ? 1 : -1; mark(3 + s * (56 + 16 * hash(i, 32)), FLOOR + 8 + 58 * hash(i, 33), PIT[0], i); }
      for (let i = 0; i < 22; i++) { const s = i & 1 ? 1 : -1; mark(3 + s * (54 + 9 * hash(i, 34)), 150 + 118 * hash(i, 35), PIT[1], i + 40); }
      for (let i = 0; i < 10; i++) mark(-42 + 90 * hash(i, 36), 270 + 8 * hash(i, 37), PIT[1], i + 70);
      for (let i = 0; i < 30; i++) mark(-92 + 190 * hash(i, 38), FLOOR - 24 + 18 * hash(i, 39), PIT[2], i + 90);
    });
    emperor(k);

    // Dust from the horns when the sceptre comes down, and the dust that is always in this wind.
    for (let i = 0; i < HORNS.length * GRAINS; i++) k.clay(`grain${i}`, { group: 'dust', ink: false, shadow: false, res: 2 }, (c) => c.glow(3, () => { const l = 2.4 + 3.6 * hash(i, 5), w = 1.2 + 1 * hash(i, 6); kite(c, [-w, -l, 0], [w, -l, 0], [w * 0.6, l, 0], [-w * 0.6, l, 0], i % 3 ? SAND : 0xfff0c8); }));
    for (let i = 0; i < HORNS.length * PUFFS; i++) k.clay(`puff${i}`, { group: 'dust', ink: false, shadow: false, res: 1 }, (c) => c.glow(2.4, () => { const w = 6 + 4 * hash(i, 7), col = i & 1 ? SAND : 0xf9dfac; kite(c, [-w, 0, 0], [w, 0, 0], [w * 0.7, 3.4, 0], [-w * 0.6, 4.2, 0], col); kite(c, [-w * 0.5, 4, 0.1], [w * 0.6, 3.2, 0.1], [w * 0.3, 6, 0.1], [-w * 0.2, 6.6, 0.1], col); }));
    // High streaks of dust, one thin layer over another.
    for (const [i, [x, y, w]] of STREAKS.entries()) k.clay(`streak${i}`, { at: [x, y, -1100 - i * 6], ink: false, shadow: false, res: 0.1, back: false }, (c) => c.glow(4, () => { kite(c, [-w, 0, 0], [w * 0.2, -13, 0], [-w * 0.3, 15, 0], [w, 4, 0], 0xe8683a); kite(c, [-w * 0.3, 16, 1], [w * 0.7, 12, 1], [w * 0.1, 27, 1], [w * 1.25, 24, 1], 0xe25a34); }));
    k.particles({ count: 90, colors: [0xffe2a0, 0xf8c878], center: [0, 120, 0], box: [520, 300, 420], velocity: [34, -3, 0], sway: 8, size: 1, glow: 0.4 });
    // One swarm: a few long strands that thin out at both ends, and grit flying with them.
    for (let i = 0; i < SWARMS; i++) k.clay(`swarm${i}`, { ink: false, shadow: false, res: 1, back: false }, (c) => c.glow(2.6, () => {
      for (let j = 0; j < 5; j++) { const l = 22 + 34 * hash(i, j, 41), w = 0.8 + 0.8 * hash(i, j, 42), x = (j - 2) * 34 + 30 * (hash(i, j, 43) - 0.5), y = 26 * (((j * 2) % 5) / 4 - 0.5) + 5 * hash(i, j, 44), b = 3 * (hash(i, j, 45) - 0.5), col = j % 2 ? SAND : 0xffefc4; kite(c, [x - l, y - b, 0], [x, y - w, 0], [x - l, y - b + 0.3, 0], [x + 6, y + w, 0], col); kite(c, [x, y - w, 0], [x + l, y + b, 0], [x + 6, y + w, 0], [x + l, y + b + 0.3, 0], col); }
      for (let j = 0; j < 16; j++) { const x = 210 * (hash(i, j, 46) - 0.5), y = 40 * (hash(i, j, 47) - 0.5), w = 1 + 2.2 * hash(i, j, 48), h = 0.7 + 0.5 * hash(i, j, 49); kite(c, [x - w, y - h, 0], [x + w, y - h * 0.6, 0], [x - w, y + h * 0.6, 0], [x + w, y + h, 0], j % 3 ? SAND : 0xffefc4); }
    }));
    for (let i = 0; i < CHIPS; i++) k.clay(`chip${i}`, { group: 'dust', ink: false, shadow: false, res: 1 }, (c) => c.glow(3, () => { const w = 1.6 + 1.2 * hash(i, 46); kite(c, [-w, -w, 0], [w, -w * 0.7, 0], [-w * 0.8, w * 0.8, 0], [w, w, 0], i % 2 ? SAND : 0xfff0c8); }));
    // One narrow streak, slanting, white only at its heart, and a hair of light behind it. They lie on the plate, on the side we see, and end before its edges.
    for (const { on, plate: { rings, n, turn }, ys } of GLINTS) for (const [i, y0] of ys.entries()) k.clay(`glint.${on}${i}`, { parent: `p.${on}`, group: 'glint', ink: false, shadow: false, res: 3 }, (c) => {
      const m = J[on], mid = Math.atan2(m[8], m[10]);
      const lie = (u: number, y: number, off: number): V3 => {
        const a = mid + (u - 0.5) * 1.5, X = Math.sin(a), Z = Math.cos(a); let i = 1; while (i < rings.length - 1 && rings[i][0] < y) i++;
        const [p, q] = [rings[i - 1], rings[i]], t = (y - p[0]) / (q[0] - p[0]), [w, d, z] = [1, 2, 3].map((j) => p[j] + (q[j] - p[j]) * t);
        let e = 0; for (let j = 0; j < n; j++) { const b = (turn / 180 + (j * 2) / n) * Math.PI; e = Math.max(e, (Math.cos(b) * X) / w + (Math.sin(b) * Z) / d); }
        return [X * (1 / e + off), y, Z * (1 / e + off) + z];
      };
      const streak = (y: number, half: number, u0: number, u1: number, off: number, col: number) => { const N = 8, h = (j: number) => half * Math.sin((Math.PI * j) / N) ** 0.7; for (let j = 0; j < N; j++) { const [u, U] = [u0 + ((u1 - u0) * j) / N, u0 + ((u1 - u0) * (j + 1)) / N], [v, V] = [y0 + y + (u - 0.5) * 4.4, y0 + y + (U - 0.5) * 4.4]; kite(c, lie(u, v - h(j), off), lie(U, V - h(j + 1), off), lie(u, v + h(j), off), lie(U, V + h(j + 1), off), col); } };
      c.glow(2, () => { streak(0, 1, 0, 1, 0.6, PALE); streak(-2.7, 0.42, 0.14, 0.8, 0.6, PALE); }); c.glow(5, () => streak(0, 0.45, 0.2, 0.84, 0.75, 0xffffff));
    });
    // Where it meets a round thing it flashes: on the knee, then on the crown.
    const star = (c: Clay, L: number) => c.glow(8, () => { for (const a of [0, 90]) c.at([0, 0, 0], [0, 0, a + 8], () => { const l = a ? L * 0.74 : L; kite(c, [-l, 0, 0], [0, -0.11 * L, 0], [0, 0.11 * L, 0], [l, 0, 0], 0xffffff); }); });
    k.clay('cop', { parent: 'p.shinL', at: [-1.4, 3, 10], ink: false, shadow: false, res: 3 }, (c) => star(c, 6.4));
    k.clay('star', { parent: 'crown', at: [0, 4.6, 10.4], ink: false, shadow: false, res: 3 }, (c) => star(c, 7.6));
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), HIT = 0.66, n0 = Math.round((t - HIT) * DRAWINGS);
    // Two gusts, the second harder and longer. It ends with the blow.
    const [g] = keys(t, [[0, 0], [0.05, 0], [0.1, 0.8], [0.23, 0.8], [0.29, 0], [0.37, 0], [0.42, 1], [0.64, 1], [0.675, 0], [1, 0]]), shake = g * wave(t, 20);
    // He looks into the wind, not away from it; once it is gone he looks after it.
    const gaze = (t > 0.06 && t < 0.24) || (t > 0.4 && t < 0.54) ? -1 : t > 0.8 && t < 0.92 ? 1 : 0, shut = [[0.24, 0.265], [0.44, 0.485], [0.79, 0.81], [0.915, 0.94]].some(([a, b]) => t >= a && t < b);
    r.show('p.blink', shut); r.show('p.face', !shut); look(r, 'p', gaze, shut);
    // The fist: pushed over, back upright, up, and down on the rock.
    const breath = wave(t, 3), [up, tip, yaw] = keys(t, [[0, 0, 0, 0], [0.05, 0, 0, 0], [0.11, 0, 5, -5], [0.22, 0, 4, -5], [0.27, 0, -1, 0], [0.3, 0, 0, 0], [0.37, 0, 0, 0], [0.43, 0, 9, -6], [0.54, 0, 8, -6], [0.575, 0, 0, 0], [0.615, 11, -4, 0], [0.645, 12, -4, 0], [HIT, 0, 0, 0], [0.8, 0, 0, 0], [0.84, 0, 0, 4], [0.9, 0, 0, 4], [0.94, 0, 0, 0], [1, 0, 0, 0]]);
    strike(r, 'p', POSE, up > 0.01 ? grip(POSE, up) : POSE);
    r.turn('p.body', 0.5 * breath, 0, 0); r.turn('p.head', -0.5 * breath + (n0 >= 0 && n0 < 2 ? 2 : 0), yaw, 0);
    r.turn('hold', 0, 0, -tip - (tip > 2 ? 1.4 * shake : 0));
    const blow = g < 0.15 ? 0 : g < 0.6 ? 1 : Math.round(t * DRAWINGS) % 3 ? 2 : 3, since = t - HIT - 0.01, rest = since > 0 && since < 0.2 ? -7 * Math.exp(-since * 16) * Math.sin(since * 60) : 0;
    for (let i = 0; i < BLOWS.length; i++) { r.show(`cape${i}`, i === blow); r.show(`beard${i}`, i === blow); }
    r.turn('chin', 0, 0, 1.4 * wave(t, 2) + 3 * g + 2 * shake + rest); r.turn('p.hair', 0, 0, 0.6 * wave(t, 2, 0.2) + 4 * g + 1.5 * shake + 0.3 * rest);
    r.turn('train', 0, 0, 0.6 * wave(t, 2, 0.35) + 1.5 * g + shake); r.turn('leg', 0, 0, 3 * g + 1.6 * shake);
    // The land shakes a little under the blow.
    const jolt = n0 >= 0 && n0 < 4 ? [-1.6, 0.8, -0.8, 0.4][n0] : 0; r.camera(3 * wave(time, 1), 2 * wave(time, 1, 0.25) + jolt, 0);
    for (let i = 0; i < SWARMS; i++) {
      const [x, y, z] = lane(i), n = `swarm${i}`, late = (i * 0.618) % 1, s = Math.max(...GUSTS.map(([a, d]) => { const u = (time - a - d * late) / CROSS; return u > 0 && u < 1 ? u : 0; })); r.show(n, s > 0); if (!s) continue;
      r.move(n, x - 330 + 660 * s, y + 9 * Math.sin(s * 5 + i), z); r.scale(n, Math.min(1, s * 7, (1 - s) * 7));
    }
    // Chips of stone and dust where the sceptre comes down.
    for (let i = 0; i < CHIPS; i++) { const s = (time - HIT) / (0.05 + 0.03 * hash(i, 61)), n = `chip${i}`, a = (i / (CHIPS - 1) - 0.5) * 2; r.show(n, s > 0 && s < 1); r.move(n, -76 + a * (12 + 26 * s), 139 + (30 - 16 * a * a) * 4 * s * (1 - s) * (0.7 + 0.6 * hash(i, 62)) - 20 * s * s, 40); }
    // Under the upper rams it falls on the arms of the throne, under the lower ones on the step.
    const land = (h: number): number => (h < 2 ? 137 : FLOOR), wind = 14;
    for (let i = 0; i < HORNS.length * GRAINS; i++) {
      const h = i % 4, q = HORNS[h], j = Math.floor(i / 4) / GRAINS, n = `grain${i}`, s = (time - HIT - 0.004 - 0.14 * j ** 1.5 - 0.012 * h) / 0.08; r.show(n, s > 0 && s < 1); if (s <= 0 || s >= 1) continue;
      r.move(n, q[0] + (hash(i, 1) - 0.5) * 11 + wind * s * s, q[1] + (land(h) - q[1]) * s * s, q[2] + (hash(i, 2) - 0.5) * 8); r.scale(n, 1.1 - 0.3 * s);
    }
    for (let i = 0; i < HORNS.length * PUFFS; i++) {
      const h = i % 4, q = HORNS[h], s = (t - HIT - 0.07 - 0.026 * Math.floor(i / 4) - 0.012 * h) / 0.11, n = `puff${i}`; r.show(n, s > 0 && s < 1); if (s <= 0 || s >= 1) continue;
      r.move(n, q[0] + wind + (hash(i, 3) - 0.5) * 16 + 18 * s, land(h) + 5 * s, q[2] + 6); r.scale(n, 0.25 + 1.1 * Math.sin(Math.sqrt(s) * Math.PI));
    }
    for (const [i, [x, y]] of STREAKS.entries()) r.move(`streak${i}`, x + (18 + 6 * i) * wave(time, 1, 0.13 * i), y, -1100 - i * 6);
    // Light climbs the armour, one plate after another, and flashes on the knee and on the crown.
    for (const { on, ys, from } of GLINTS) for (let i = 0; i < ys.length; i++) r.show(`glint.${on}${i}`, n0 === from + i);
    r.show('cop', n0 === KNEE || n0 === KNEE + 1);
    const q = n0 - CROWN; r.show('star', q >= 0 && q < 5); r.scale('star', [0.6, 1.25, 1, 0.8, 0.4][q] ?? 1); r.turn('star', 0, 0, q * 9);
  },
  audio: { root: 'D1', scale: 'phrygian', space: 0.7, layers: [{ type: 'drone', gain: 0.32, tone: 0.3 }, { type: 'wind', gain: 0.32, during: [[0.05, 0.29], [0.37, 0.66]] }, { type: 'cloth', gain: 0.2, during: [[0.05, 0.29], [0.37, 0.66]] }, { type: 'gale', gain: 0.42, during: [[0.37, 0.66]] }], events: [{ type: 'thud', gain: 0.45, at: 0.66 }, { type: 'hammer', gain: 0.9, at: 0.66 }, { type: 'sparkle', gain: 0.16, at: 0.803 }] },
});
