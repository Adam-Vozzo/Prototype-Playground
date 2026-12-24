/**
 * V The Hierophant. He sits high between two pillars of a nave that has no end, and speaks a blessing. The hand
 * comes down, light falls from it, and two monks bow as it reaches them. Kept from Smith's card: the triple crown
 * with its gold ribbons, two fingers raised, the cross with three bars, red cape with its white band and three black crosses,
 * scrolled grey throne, carved capitals, the crossed keys on the carpet, and the monks from behind: one in roses, one
 * in lilies, both with the yellow yoke on their backs.
 */
import { facet, type Clay, type P2, type V3 } from '../../engine/clay';
import { bump, defineScene, ease, held, keys, onCard, saw, wave, type Kit, type Rig } from '../../engine/kit';
import { crown, rose } from '../../models/crowns';
import { idle, joints, level, look, offer, person, POSES, reach, SKIN, spot, strike, type Place, type Pose } from '../../models/people';
import { checkers, column, crossedKeys, kite } from '../../models/places';
import { hierophantThrone } from '../../models/thrones';
import { papalCross } from '../../models/trappings';

const LOOP = 10, DRAWINGS = 80, H = 341, FLOOR = -56, DAIS = 48;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, H);
const RED = 0xd8382c, FOLD = 0xa82424, DEEP = 0x8c2232, WHITE = 0xf6efe4, INK = 0x2a2030, BLUE = 0x5f8fae, GOLD = 0xf2cc4e, PALE = 0xc8c0bf;

// ---- the Hierophant
const PLACE: Place = { at: [0, 144, -38], scale: 2.6, seated: true };
const SIT: Pose = { ...POSES.sit, head: [2, 0, 0], legL: [-84, 0, 8], shinL: [93, 0, -8], legR: [-84, 0, -8], shinR: [93, 0, 8], footL: [-7, 10, 0], footR: [-7, -10, 0] };
let POSE = reach(SIT, PLACE, 'handL', at(60, 229, -4), { grip: [0.127, 1, 0], bend: [0.3, -1, 0.35] });
POSE = offer(POSE, PLACE, 'handR', [-63, 262, -8], { fingers: [0.1, 1, 0.05], palm: [0.55, 0.1, 1], bend: [-0.42, -1, 0.5] });
const J = joints(POSE), mid2 = (a: number, b: number, t: number) => a + (b - a) * t, mix3 = (a: V3, b: V3, t: number): V3 => [mid2(a[0], b[0], t), mid2(a[1], b[1], t), mid2(a[2], b[2], t)];
/** Along a list of points; `run` measures one by its length. */
const along = (P: readonly V3[], w: number): V3 => { const i = Math.max(0, Math.min(P.length - 2, Math.floor(w))); return mix3(P[i], P[i + 1], w - i); };
const run = (P: readonly V3[]) => { const c = [0]; for (let i = 1; i < P.length; i++) c.push(c[i - 1] + Math.hypot(...P[i].map((v, a) => v - P[i - 1][a]))); return { len: c[c.length - 1], at: (d: number): V3 => { let i = 1; while (i < P.length - 1 && c[i] < d) i++; return mix3(P[i - 1], P[i], (d - c[i - 1]) / (c[i] - c[i - 1])); } }; };
/** Blessing at rest (0) and at the end of the stroke (1). Only the forearm comes down; the elbow keeps still, the mantle hangs on it. */
const SHO = spot(POSE, PLACE, 'armR'), ELB = spot(POSE, PLACE, 'foreR'), UP = spot(POSE, PLACE, 'handR').map((v, i) => v - ELB[i]) as unknown as V3, FORE = Math.hypot(...UP);
const bless = (q: number): Pose => {
  const d = mix3([UP[0] / FORE, UP[1] / FORE, UP[2] / FORE], [0.04, 0.42, 0.9], q), l = FORE / Math.hypot(...d), h: V3 = [ELB[0] + d[0] * l, ELB[1] + d[1] * l, ELB[2] + d[2] * l];
  return offer(POSE, PLACE, 'handR', h, { fingers: [0.1, 1 - 0.55 * q, 0.05 + 0.95 * q], palm: [0.55, 0.1 - 0.9 * q, 1 - 0.4 * q], bend: [ELB[0] - (SHO[0] + h[0]) / 2, ELB[1] - (SHO[1] + h[1]) / 2, ELB[2] - (SHO[2] + h[2]) / 2] });
};

/*
 * The chasuble, in body space: one great cloth with a hole for the head, thrown over both arms. Its front hangs from
 * shoulder to shoulder in swags and runs out over the lap; its back falls from the forearms, so its dark lining frames him.
 */
/** Its front, seen flat: height, half width, depth at the edge, depth in the middle. The edge lies over the arm to the crook of the elbow, then falls straight. */
const LIP: Record<'L' | 'R', readonly (readonly [number, number, number])[]> = {
  R: [[35, 6.6, -0.6], [33, 13, -1], [32, 17, 5], [29.4, 19.2, 11.6], [20, 18.8, 15.6], [10, 18, 16.6], [-1, 16.2, 13.8]],
  L: [[35, 6.6, -0.6], [32.6, 13.2, -1], [27.6, 18.2, 4], [23.8, 19, 8.4], [17.4, 18.4, 12.4], [9, 17.8, 14.6], [-1, 16.2, 12.4]],
};
const BELLY: readonly (readonly [number, number])[] = [[35, 5], [29.4, 9], [22.6, 11.4], [12.6, 13.6], [6.6, 16.8], [-1, 16.8]];
const down = (R: readonly (readonly number[])[], y: number, q: number) => { let i = 1; while (i < R.length - 1 && R[i][0] > y) i++; return mid2(R[i - 1][q], R[i][q], Math.max(0, Math.min(1, (y - R[i - 1][0]) / (R[i][0] - R[i - 1][0])))); };
const YOKE = 0.3, SWAGS = 4, ROWS = [0, 0.05, 0.1, 0.17, 0.23, YOKE, ...Array.from({ length: SWAGS }, (_, i) => [0.42, 0.8, 1].map((p) => YOKE + ((1 - YOKE) * (i + p)) / SWAGS)).flat()];
/** How far a swag stands out: it swells on the way down and tucks in sharply under itself. */
const swell = (p: number) => (p < 0.8 ? Math.sin((p / 0.8) * 1.45) : (1 - p) / 0.2);
/** s runs from the neck to the waist. Every fold starts near a shoulder; the first are shallow, the last goes down the edges and round. */
const chest = (e: number, s: number, full = 1): V3 => {
  const th = (Math.abs(e) * Math.PI) / 2, R = LIP[e < 0 ? 'R' : 'L'], f = Math.max(0, (s - YOKE) / (1 - YOKE)), top = s < 0.1 ? mid2(R[0][0], R[1][0], s / 0.1) : s < YOKE ? mid2(R[1][0], R[2][0], (s - 0.1) / (YOKE - 0.1)) : mid2(R[2][0], R[3][0], f);
  const low = s < 0.1 ? mid2(33.6, 29.4, s / 0.1) : s < YOKE ? mid2(29.4, 22.8, (s - 0.1) / (YOKE - 0.1)) : 22.8 - 17.4 * f ** 0.8, q = 1 / (0.92 + 0.16 * Math.min(1, s / YOKE) * (1 - f) ** 2 + 2.2 * f ** 4), S = Math.sin(th) ** q, C = Math.max(0, Math.cos(th)) ** q;
  const y = top + (low - 5 * f ** 3 * S * S - top) * C, X = down(R, y, 1), x = S * mid2(down(R, top, 1), X, f), z = down(R, y, 2), k = Math.sqrt(Math.max(0, 1 - Math.min(1, x / X) ** 2)), n = f * SWAGS, i = Math.min(SWAGS - 1, Math.floor(n)), d = f <= 0 ? 0 : swell(n - i) * (1.5 + 0.35 * i) * Math.min(1, (1 - Math.abs(e)) / 0.4) * full;
  return [Math.sign(e) * x, y - 0.4 * d, z + (down(BELLY, y, 1) - z) * k + d];
};
/** A brush stroke from a to b on a flat drawing, thick at a. */
const dash = (x: number, y: number, [ax, ay, bx, by, w]: readonly number[]) => { const l = Math.hypot(bx - ax, by - ay), t = ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (l * l); return t > 0 && t < 1 && Math.abs((x - ax) * (by - ay) - (y - ay) * (bx - ax)) / l < w * (1 - t) * Math.min(1, t * 8); };
/** Folds of the lap drawn into the hollow between the knees: [distance from the middle, height] of both ends. */
const GATHER = [[9.6, 5.8, 2.2, -0.6, 0.9], [13.6, 3.4, 11, -1.6, 0.7]];
const PULLS = [[-19.5, 26, -8, 21.6, 0.8], [-19, 24, -9.5, 15.6, 0.9], [-18.6, 20, -13, 9.4, 0.8], [19, 21, 10.5, 14.4, 0.8], [18.6, 17, 14, 8.6, 0.7]];
const rowed = (R: readonly number[]) => (v: number) => { const w = v * (R.length - 1), i = Math.min(R.length - 2, Math.floor(w)); return mid2(R[i], R[i + 1], w - i); };
const chestRow = rowed(ROWS);
/** The same cloth over the knees: it sinks between them and hangs there in deeper and deeper loops. w: 0 waist, 3 edge of the knees, 4 tip. */
const KX = J.shinL[3], KY = J.shinL[7], KZ = J.shinL[11], LOOPS = 3, HANG = [0, 1, 2, 3, ...Array.from({ length: LOOPS }, (_, i) => [0.4, 0.78, 1].map((p) => 3 + (i + p) / LOOPS)).flat()], hangRow = rowed(HANG);
const loop = (e: number, w: number, full = 1): V3 => {
  const a = Math.abs(e), over = Math.exp(-(((a - 0.66) / 0.3) ** 2)), mid = Math.max(0, 1 - a / 0.6), y = KY + 7.4 * over - 1.6 * mid + 1.4, x = KX * 1.56 * e, deep = 19 * Math.sqrt(1 - e ** 4) + 0.8;
  if (w <= 3) return along([[e * 17.4, 6 - a, 12], [e * 16.8, 7.4 - 1.4 * mid, 20], [x, y, KZ - 1], [x, y - 2.6, KZ + 6.4 - 1.6 * mid]], w);
  const n = (w - 3) * LOOPS, i = Math.min(LOOPS - 1, Math.floor(n)), d = swell(n - i) * 2 * Math.sqrt(1 - a ** 3) * full;
  return [x * (1 - 0.1 * a * (w - 3)), y - 2.6 - deep * (w - 3) - 0.3 * d, KZ + 6.6 - 1.6 * mid * (4 - w) + d];
};
/** The long robe under it: over the knees, then down in heavy folds to a waving hem. e = −1 … 1 across, i = which fold. */
const robe = (e: number, v: number, i: number): V3 => {
  const m = i & 1 ? 1 : -1, a = Math.abs(e), over = Math.exp(-(((a - 0.5) / 0.26) ** 2)), mid = Math.max(0, 1 - a / 0.42), out = Math.max(0, (a - 0.72) / 0.28), b = e * 1.85, R = 1 + m * 0.1, big = Math.sin(i * 2.1), at = KZ - 6;
  return along([[e * 11, 4.6 - 2 * a, 7 - a * a * 6], [e * 16, 5.4 - 7 * out, 14 - 9 * out], [e * (KX + 10.6), KY + 5.2 * over - 2.4 * mid - 9 * out, KZ + 2 - 10 * out], [e * (KX + 11.6) + m * 0.3, KY - 4 + 3 * over - 3 * mid - 7 * out, KZ + 4.4 - mid * 4 - 11 * out + m * 0.6],
    [Math.sin(b) * 19.6 * R, -18, at + Math.cos(b) * 13.6 * R - 3 * mid], [Math.sin(b) * 20.4 * R, -28 + m * 0.4, at + Math.cos(b) * 14.6 * R], [Math.sin(b) * (21 + 1.6 * big) * (1 + m * 0.07), -31 + 0.8 * big + 1.2 * mid, at + Math.cos(b) * (15.6 + 1.6 * Math.sin(i * 1.7 + 1)) * (1 + m * 0.07)]], v * 6);
};
/** The back: along the top it lies over both arms and passes behind the forearms; its outer edges fall slanting to the seat. */
const FALL: readonly (readonly V3[])[] = [
  [[-28.4, 26.6, 9], [-29.2, 20, 9], [-27.6, 11, 9.6], [-23, 4, 11.4], [-18, 0, 13.6]], [[-24, 27.4, 7.6], [-25.4, 19, 5], [-24.6, 10, 5], [-21.6, 3, 7], [-17.6, -0.6, 10]], [[-17.4, 31.2, 5], [-20, 21, -1.6], [-20, 11, -2], [-19, 3, 0], [-16.6, -1, 4]], [[-13, 33, -1], [-15, 24, -7.4], [-15.6, 13, -7.6], [-15.4, 4, -6.6], [-14.6, -1, -4]],
  [[-5, 35.2, -4.6], [-7, 25, -10], [-7.6, 13, -10.6], [-7.6, 4, -10.4], [-7.4, -1, -9.6]], [[5, 35.2, -4.6], [7, 25, -10], [7.6, 13, -10.6], [7.6, 4, -10.4], [7.4, -1, -9.6]],
  [[13.4, 32.6, -1], [15, 24, -7.4], [15.6, 13, -7.6], [15.4, 4, -6.6], [14.6, -1, -4]], [[18.6, 27.6, 4], [19.6, 20, -2], [20, 11, -2.6], [19, 3, -0.6], [16.6, -1, 4]], [[22.4, 23.6, 3], [24, 17, 1.6], [24.4, 10, 2], [21.6, 3, 5.4], [17.4, -0.6, 9.6]], [[26.4, 22.6, 4.6], [27.4, 16, 4], [26.4, 9, 5], [22.8, 3.4, 8.6], [17.8, 0, 13]],
];
const back = (u: number, v: number, i: number): V3 => { const w = u * (FALL.length - 1), j = Math.min(FALL.length - 2, Math.floor(w)), p = mix3(along(FALL[j], v * 4), along(FALL[j + 1], v * 4), w - j), m = (i & 1 ? 1 : -1) * 0.9 * v ** 0.6; return [p[0], p[1], p[2] + m]; };

function hierophant(k: Kit): void {
  person(k, 'p', POSE, {
    ...PLACE, age: 'old', skin: SKIN.warm, face: { mood: 'stern', gaze: true, brow: 0x5a4648 }, hair: { style: 'none', color: 0xffffff },
    top: { color: WHITE, sleeves: 'tight', neck: 'none' }, hands: { L: 'fist', R: 'bless' }, legs: { color: DEEP, shoe: 'shoe', shoeColor: WHITE },
  });
  // The point of each elbow, rounded in the sleeve, so that the arm is seen to bend there and go in under the mantle.
  for (const q of ['L', 'R']) k.clay(`elbow${q}`, { parent: `p.fore${q}`, group: 'p', res: 2, turn: 0.1 }, (c) => c.limb([0, -1, 0], [0, 2.6, -0.8], 4.1, 2.9, WHITE));
  k.clay('collar', { parent: 'p.body', group: 'p', res: 1.8, soft: 0.5 }, (c) => c.plate([[31, 7.6, 7, 0, -0.4], [33.5, 6.8, 6.4, 0, -0.2], [35.6, 6.2, 6.2, 0, 0.6]], BLUE, { n: 10, turn: 18 }));
  const cloth = { group: 'cape', res: 1.6 }, lit = (side: 1 | -1, line: boolean) => (side > 0 ? DEEP : line ? FOLD : RED);
  // Front: white yoke, then the swags, each with its shadow drawn under it, and short pulls from the crook of the raised arm.
  k.clay('front', { ...cloth, parent: 'p.body', turn: 0.08 }, (c) => c.sheet(facet((u, v) => chest(u * 2 - 1, chestRow(v)), 16, ROWS.length - 1), 1.2, (u, v, side) => {
    const e = u * 2 - 1, s = chestRow(v), n = ((s - YOKE) / (1 - YOKE)) * SWAGS, p = n - Math.round(n), a = Math.abs(e), [x, y] = chest(e, s, 0);
    if (side < 0 && s > 0.17 && s < YOKE - 0.01) return Math.abs(s - 0.272) < 0.009 ? 0xc2ada4 : WHITE;
    return lit(side, PULLS.some((l) => dash(x, y, l)) || (n > 0.4 && n < SWAGS - 0.4 && p > -0.1 && p < 0.46 * (1 - (a / 0.86) ** 3)));
  }));
  k.clay('lap', { ...cloth, parent: 'p.hips', turn: 0.08 }, (c) => c.sheet(facet((u, v) => loop(u * 2 - 1, hangRow(v)), 14, HANG.length - 1), 1.2, (u, v, side) => {
    const e = u * 2 - 1, a = Math.abs(e), w = hangRow(v), n = (w - 3) * LOOPS, p = n - Math.round(n); return lit(side, (w > 1.2 && w < 3 && GATHER.some((l) => dash(a * 15, loop(a, w, 0)[1], l))) || (n > -0.3 && n < LOOPS - 0.3 && p > -0.1 && p < 0.42 * (1 - a ** 4)));
  }));
  k.clay('robe', { ...cloth, res: 1.1, parent: 'p.hips', turn: 0.26 }, (c) => c.sheet(facet((u, v) => robe(u * 2 - 1, v, Math.round(u * 24)), 24, 6), 1.3, (u, v, side) => { const q = u * 12, d = Math.abs(q - Math.round(q)); return lit(side, v > 0.42 && d < 0.3 * Math.sin((v - 0.42) * 5.4) * (0.7 + 0.3 * Math.sin(Math.round(q) * 2.4))); }));
  k.clay('back', { ...cloth, res: 1.1, parent: 'p.body', turn: 0.2 }, (c) => c.sheet(facet((u, v) => back(u, v, Math.round(u * 27)), 27, 5), 1.2, (_u, _v, side) => (side < 0 ? DEEP : RED)));
  // The long white band lies on all of it, three crosses measured along its length; its end hangs free over the knees.
  const A: V3[] = [chest(0, YOKE - 0.03), ...[0.42, 0.8, 1.42, 1.8, 2.42, 2.8, 3.42].map((i) => chest(0, YOKE + ((1 - YOKE) * i) / SWAGS)), ...[1.2, 2, 3].map((w): V3 => { const p = loop(0, w); return [0, Math.max(p[1], loop(0.16, w)[1]), Math.max(p[2], loop(0.16, w)[2])]; })].map(([x, y, z]): V3 => [x, y + 0.5, z + 0.8]), B: V3[] = [-0.2, 0.26, 0.6, 0.9].map((w) => loop(w < 0 ? 0.16 : 0, 3 + w)).map(([, y, z]): V3 => [0, y + 0.5, z + 1.1]);
  const a = run(A), b = run(B), whole = a.len + b.len, KNEE = B[0];
  const strip = (P: ReturnType<typeof run>, from: number, o: V3) => (c: Clay) => c.sheet((u, v) => { const p = P.at(v * P.len); return [(u - 0.5) * 4 - o[0], p[1] - o[1], p[2] - o[2]]; }, 0.7, (u, v) => {
    const x = (u - 0.5) * 4, y = from + v * P.len; for (const q of [0.13, 0.42, 0.76]) { const d = y - q * whole; if ((Math.abs(x) < 0.42 && d > -2 && d < 3) || (Math.abs(d) < 0.3 && Math.abs(x) < 1.5)) return INK; }
    return WHITE;
  });
  k.clay('band', { parent: 'p.hips', group: 'band', res: 2, turn: 0.05 }, strip(a, 0, [0, 0, 0]));
  k.clay('tail', { parent: 'p.hips', at: KNEE, group: 'band', res: 2, turn: 0.05 }, (c) => {
    strip(b, a.len, KNEE)(c); const e = b.at(b.len);
    c.at([0, e[1] - KNEE[1] - 1.2, e[2] - KNEE[2] + 0.3], [4, 0, 0], () => { c.prism(Array.from({ length: 12 }, (_, i): P2 => { const a = (i / 12) * 6.2832; return [Math.cos(a) * 3, Math.sin(a) * 3]; }), 'z', -0.5, 0.6, WHITE); c.tint(() => c.prism([[0, 1.7], [1.3, 0], [0, -1.7], [-1.3, 0]], 'z', -0.6, 0.8, INK)); });
  });
  // Hollow cheeks.
  k.clay('cheeks', { parent: 'p.skull', group: 'p', ink: false, shadow: false, res: 3.4 }, (c) => c.mirror(() => c.tube([[4.85, 7, 3.4], [4.1, 4.6, 4.1], [3.3, 2.6, 4.5]], [0.2, 0.62, 0.2], 0xa9684a)));
  // White under-veil beside the face, then the crown.
  k.clay('coif', { parent: 'p.skull', group: 'p.hair', res: 2, soft: 0.5 }, (c) => { c.plate([[-1.5, 6.6, 5.4, 0, -3.6], [6, 7.6, 7, 0, -2.6], [13, 7.6, 8, 0, -1.6]], WHITE, { n: 12, turn: 15 }); c.cut(() => c.box(0, 5, 6, 9.4, 24, 9, 0, WHITE)); });
  crown(k, 'crown', { kind: 'pope', parent: 'p.skull', lappets: 27, y: 12.8 });
  k.pivot('hold', { ...level('p', POSE, PLACE, 'handL', [0, -4.6, 0], [0, 0, -7.3]) });
  papalCross(k, 'cross', { parent: 'hold', at: [0, -7, 0], scale: 0.74, below: 31, group: 'cross', res: 3 });
  for (const q of ['L', 'R']) k.clay(`shoe${q}`, { parent: `p.foot${q}`, at: [0, -1.7, 9], rot: [-68, 0, 0], group: 'p', ink: false, shadow: false, res: 3 }, (c) => c.box(0, 0, 0, 0.8, 6.6, 1.2, 0, INK).box(0, 1, 0, 3, 1.4, 1.2, 0, INK));
  // Blue underrobe about the feet, in the scene since it stands on the step.
  k.clay('under', { group: 'under', res: 0.9, turn: 0.35 }, (c) => c.sheet(facet((u, v) => { const a = (u - 0.5) * 3.4, i = Math.round(u * 26), z = i & 1 ? 1 : -1, r = 1 + z * 0.06; return [Math.sin(a) * (42 + 9 * v) * r, DAIS + 30 - 29.4 * v, 4 + Math.cos(a) * (26 + 7 * v) * r]; }, 26, 2), 1.2, BLUE));
}

// ---- the monks
/** Kneeling back on the heels, hands folded, face lifted to him. */
const PRAY: Pose = { body: [3, 0, 0], head: [-16, 0, 0], legL: [-76, 0, 10], shinL: [150, 0, 0], legR: [-76, 0, -10], shinR: [150, 0, 0], footL: [36, 0, 0], footR: [36, 0, 0] };
interface Monk { n: string; place: Place; robe: number; alb: number; dots: number }
const MONKS: Monk[] = [
  { n: 'a', place: { at: [-73, FLOOR + 24, 22], rot: [0, 170, 0], scale: 2.4, seated: true }, robe: 0x2f2838, alb: 0xe9e2da, dots: 0x5a3a2a },
  { n: 'b', place: { at: [79, FLOOR + 21, 22], rot: [0, 204, 0], scale: 2.4, seated: true }, robe: 0x2f7288, alb: 0xe9e2da, dots: 0x5a3a2a },
];
/** Chasuble from the neck to the heels, in body space; a = 0 is the middle of the back. */
const bell = (a: number, v: number, fold = 0): V3 => {
  const S = Math.sin(a), C = Math.cos(a), R: readonly (readonly [number, number, number])[] = [[5.2, 34.4, 5], [12.4, 31.4, 8.4], [16.4, 24, 11.4], [18.8, 8, 14], [21.6, -8.4, 18.6]];
  const w = v * 4, i = Math.min(3, Math.floor(w)), t = w - i, m = (j: number) => R[i][j] + (R[i + 1][j] - R[i][j]) * t, f = 1 + fold * (0.01 + 0.07 * v * v);
  return [m(0) * S * f, m(1), -m(2) * C * f];
};
function monk(k: Kit, m: Monk, i: number): void {
  const { n, place, robe } = m, hands: V3 = [0, 0, 0];
  let p = PRAY; const front = (x: number, y: number, z: number): V3 => { const a = (place.rot![1] * Math.PI) / 180, s = place.scale!, o = place.at!; return [o[0] + (x * Math.cos(a) + z * Math.sin(a)) * s, o[1] + y * s, o[2] + (z * Math.cos(a) - x * Math.sin(a)) * s]; };
  for (const [l, s] of [['handL', 1], ['handR', -1]] as const) p = offer(p, place, l, front(s * 0.9 + hands[0], 21, 14), { fingers: [0, 1, front(0, 0, 0)[2] > front(0, 0, 1)[2] ? -0.5 : 0.5], palm: [-s * Math.cos((place.rot![1] * Math.PI) / 180), 0, 0], bend: front(s * 8, -20, -4) });
  POSED[i] = p;
  person(k, n, p, { ...place, skin: 0xe3975f, face: { mood: 'calm' }, hair: { style: 'short', color: 0x2a2028 }, top: { color: m.alb, sleeves: 'tight', neck: 'high' }, legs: { color: m.alb, shoe: 'shoe', shoeColor: 0x4a3038 }, hands: { L: 'flat', R: 'flat' } });
  // Tonsure: a clean disc on the back of the crown, turned up to where his light comes from.
  k.clay(`${n}.tonsure`, { parent: `${n}.skull`, group: `${n}.top`, res: 3, soft: 0.5, turn: 0 }, (c) => c.at([0, 13.4, -5.2], [-52, 0, 0], () => c.plate([[0, 6, 6.6], [3.2, 5.4, 6], [4.6, 3.4, 4], [5, 1, 1.2]], 0xe58f58, { n: 14 })));
  k.clay(`${n}.collar`, { parent: `${n}.body`, group: n, res: 1.6, soft: 0.5 }, (c) => c.plate([[31.6, 8.6, 7.4, 0, -0.4], [34, 7.2, 6.6, 0, -0.4], [35.6, 6.8, 6.4, 0, -0.4]], WHITE, { n: 12, turn: 15 }));
  k.clay(`${n}.alb`, { parent: n, group: `${n}.alb`, res: 0.8, turn: 0.3 }, (c) => c.sheet(facet((u, v) => { const q = Math.round(u * 24) % 24, a = (u * 2 - 1) * Math.PI, z = q & 1 ? 1.05 : 0.95, w = v; return [Math.sin(a) * (11 + 7.6 * w) * z, 3 - 12.6 * w, (-Math.cos(a) * (11 + 12.4 * w)) * z]; }, 24, 2), 1.2, m.alb));
  k.clay(`${n}.robe`, { parent: `${n}.body`, group: `${n}.robe`, res: 1, turn: 0.22 }, (c) => c.sheet(facet((u, v) => { const q = Math.round(u * 24) % 24; return bell((u * 2 - 1) * Math.PI, v, Math.abs(u - 0.5) < 0.13 ? 0 : q & 1 ? 1 : -1); }, 24, 6), 1.2, (_u, _v, s) => (s > 0 ? robe : 0x1f1a2a)));
  // The yellow yoke: two arms from the shoulders meeting in one stem, with a stitched edge.
  const strip = (name: string, line: (v: number) => readonly [number, number], w: number, len: number) => k.clay(`${n}.${name}`, { parent: `${n}.body`, group: `${n}.robe`, res: 2, turn: 0.1, shadow: false }, (c) => c.sheet((u, v) => {
    const [a, y] = line(v), [b, z] = line(Math.min(1, v + 0.01)), p = bell(a, y), q = bell(b, z), g = bell(a + 0.02, y), t = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], x = [g[0] - p[0], g[1] - p[1], g[2] - p[2]];
    const N = [t[1] * x[2] - t[2] * x[1], t[2] * x[0] - t[0] * x[2], t[0] * x[1] - t[1] * x[0]], l = Math.hypot(...N) || 1, W = [t[1] * N[2] - t[2] * N[1], t[2] * N[0] - t[0] * N[2], t[0] * N[1] - t[1] * N[0]], h = Math.hypot(...W) || 1, o = N[2] > 0 ? -1 : 1, d = (u - 0.5) * w;
    return [p[0] + (W[0] / h) * d + (N[0] / l) * o * 0.7, p[1] + (W[1] / h) * d + (N[1] / l) * o * 0.7, p[2] + (W[2] / h) * d + (N[2] / l) * o * 0.7];
  }, 0.6, (u, v) => (Math.abs(Math.abs(u - 0.5) - 0.36) < 0.09 && (v * len) % 1.9 < 0.95 ? m.dots : GOLD)));
  for (const s of [-1, 1]) strip(`yoke${s > 0 ? 'L' : 'R'}`, (v) => [s * (0.86 - 0.8 * v), 0.1 + 0.42 * v], 4.2, 18);
  strip('stem', (v) => [0, 0.5 + 0.5 * v], 4.2, 20);
  // Roses on one, lilies on the other.
  k.clay(`${n}.flowers`, { parent: `${n}.body`, group: `${n}.robe`, res: 1.7, ink: false, shadow: false }, (c) => {
    for (const [x, v] of FLOWERS) for (const s of [-1, 1]) {
      const a = s * x, p = bell(a, v), q = bell(a, v + 0.04), lean = Math.atan2(Math.hypot(q[0], q[2]) - Math.hypot(p[0], p[2]), p[1] - q[1]) * 57.3;
      c.at([p[0] * 1.04, p[1], p[2] * 1.04], [-lean, 180 - a * 57.3, s * (x * 90)], () => {
        if (n === 'a') { for (const g of [30, 150, 270]) c.at([0, 0, 0.1], [0, 0, g], () => c.prism([[0, 2], [1.5, 3.9], [0, 6.2], [-1.5, 3.9]], 'z', -1.4, 0.35, 0x7d9a86)); rose(c, 3.3, 0xd8413c, 0xf0c24a, 0.4); }
        else { for (const g of [-42, 0, 42]) c.at([0, -1.6, 0.2], [0, 0, g], () => c.prism([[0, 0], [1.4, 3], [0, 6.6], [-1.4, 3]], 'z', -1.6, 0.4, WHITE)); c.prism([[-0.6, -4.4], [-0.6, -1], [0.6, -1], [0.6, -4.4]], 'z', -1.6, 0.4, 0x9cc7a0); }
      });
    }
  });
}
const POSED: Pose[] = [];
const FLOWERS: readonly (readonly [number, number])[] = [[0.5, 0.6], [0.95, 0.42], [1.4, 0.58], [0.42, 0.86], [0.9, 0.8], [1.9, 0.5], [1.85, 0.8], [2.5, 0.4], [2.5, 0.72]];

const BEAMS: readonly (readonly [number, number])[] = [[-210, 44], [-70, 70], [96, 34], [205, 60]];
const MOTES = 18, FAR = 1500;

export default defineScene({
  loop: LOOP,
  build(k) {
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xb0a5aa], [0, PALE], [0.24, PALE], [0.5, 0xa79ca6], [0.8, 0x6e6280], [1, 0x4a4164]] });
    k.light({ dir: [-0.44, 0.62, 0.78], tones: [[0.34, 0.25, 0.38], [0.60, 0.50, 0.60], [1, 0.99, 0.97]], ink: 0.7, area: { r: 230, at: [0, 130, 0] }, fog: { color: PALE, near: 900, far: 1900, max: 1 } });
    k.world({ eye: [0, 160, 590], at: [0, 160, 0], fit: [250, 400], yaw: 38, pitch: [-14, 34] });
    k.lamp({ at: [-50, 214, 60], color: 0xffe08a, radius: 62, power: 0.5 });
    for (const s of [-1, 1]) k.lamp({ at: [s * 76, 104, 52], color: 0xffe08a, radius: 54, power: 0.5 });

    // The nave: near pair as printed, then the rest of the colonnade fading into the light.
    const grey = { base: 0xada0a4, top: 0xd2c7c6, line: 0x75646f, dark: 0x55485c };
    column(k, 'colR', { kind: 'cushion', stone: grey, at: [-91, DAIS, -92], r: 24.6, cap: 283, spread: 1.62, h: 590, res: 0.75 }); k.copy('colL', 'colR.shaft', { at: [91, DAIS, -92] });
    const CAP = 290, R = 25, A = 40, D = R * 2, TOP = FLOOR + CAP + 6;
    k.clay('far', { at: [-150, FLOOR, -300], res: 0.36, soft: 0.5 }, (c) => {
      c.box(0, 4, 0, 68, 8, 68, 0, grey.base); c.plate([[0, R, R], [CAP - 48, R, R]], grey.base, { n: 14 }); c.plate([[CAP - 56, 28, 28], [CAP - 49, 28, 28]], grey.top, { n: 14 });
      c.shape([-A, CAP - D, -A, A, CAP, A], (x, y, z) => Math.max(Math.abs(x) - A, Math.abs(z) - A, y - CAP, Math.hypot(x, z, y - CAP) - A * 1.415), grey.base);
      for (const z of [A - 3, -A]) c.tint(() => c.shape([-A, CAP - D, z, A, CAP - 4, z + 3], (x, y) => Math.hypot(x, y - CAP) - A * 0.78, grey.dark));
      c.box(0, CAP + 3, 0, 86, 6, 86, 0, grey.top);
    });
    // Stilted round arches carry the vault: one bay, turned and repeated.
    const bay = (name: string, w: number, foot: number, at: V3, rot?: V3) => k.clay(name, { at, rot, group: 'vault', shadow: false, shade: 0.7, res: 0.25, soft: 0.5 }, (c) => { const r = w / 2 - A + 2, h = 130; c.prism([[-w / 2, foot], [-r, foot], [-r, h], ...Array.from({ length: 13 }, (_, i): P2 => { const a = Math.PI - (i / 12) * Math.PI; return [Math.cos(a) * r, h + Math.sin(a) * r]; }), [r, foot], [w / 2, foot], [w / 2, 390], [-w / 2, 390]], 'z', -36, 36, grey.base); });
    let n = 0;
    bay('bay', 200, 0, [-150, TOP, -400], [0, 90, 0]); bay('chancel', 182, 126, [0, TOP, -92]); bay('span', 300, 126, [0, TOP, -300]); k.copy('span2', 'span', { at: [0, TOP, -500] });
    for (const s of [-1, 1]) {
      for (const [x, z] of [[150, -300], [150, -500], [150, -700], [150, -900], [330, -92], [330, 108], [330, 308], [330, -300], [330, -500], [530, -92]]) if (s > 0 || x !== 150 || z !== -300) k.copy(`f${n++}`, 'far', { at: [s * x, FLOOR, z] });
      for (const [x, z] of [[150, -400], [150, -600], [150, -800], [330, 8], [330, 208], [330, -196], [330, -400]]) if (s > 0 || x !== 150 || z !== -400) k.copy(`f${n++}`, 'bay', { at: [s * x, TOP, z], rot: [0, 90, 0] });
      if (s < 0) bay('side', 239, 0, [-210.5, TOP, -92]); else k.copy('side1', 'side', { at: [210.5, TOP, -92] }); k.copy(`f${n++}`, 'bay', { at: [s * 430, TOP, -92] });
    }
    k.clay('roof', { at: [0, TOP + 398, -60], group: 'vault', shadow: false, shade: 0.5, res: 0.1, soft: 0.5 }, (c) => c.box(0, 0, 0, 1500, 20, 960, 0, 0x9a8fa2));
    k.land({ rect: [-900, -1500, 900, 420], cell: 60, texel: 2, height: () => FLOOR, color: checkers(0xb9adb0, 0xa3969d, 60, 45) });
    // Daylight through windows out of sight: flat bands of it across the far haze.
    for (const [i, [x, w]] of BEAMS.entries()) k.clay(`beam${i}`, { at: [x, 0, -1000 - i * 4], ink: false, shadow: false, res: 0.25, back: false }, (c) => c.glow(7, () => kite(c, [-w, FLOOR, 0], [w, FLOOR, 0], [w - 420, 900, 0], [-w - 420, 900, 0], 0xd8d1cc)));

    // And the light that comes down with the blessing.
    for (const [i, w] of [42, 16].entries()) k.clay(`fall${i}`, { at: [128 + i * 128, FLOOR, -940 - i * 6], ink: false, shadow: false, res: 0.25, back: false }, (c) => c.glow(7, () => kite(c, [-w, 0, 0], [w, 0, 0], [w - FAR * 0.44, FAR, 0], [-w - (FAR - 500) * 0.44, FAR - 500, 0], 0xf9e7a8)));

    // The dais, a tongue of it running out between the monks, and the red carpet over the lot.
    const chess = (a: number, b: number) => ((Math.floor(a / 5.4) + Math.floor(b / 5.4)) & 1 ? 0xf0e8dc : INK), runner = (half: number) => (x: number, d: number): number => { const a = Math.abs(x); return a > half ? -1 : a > half - 5.4 ? chess(x + 400, d + 400) : a > half - 8 ? 0x8a1f2c : 0xc4342e; };
    const wide = runner(58), slim = runner(35);
    const STEPS = [[10, 80], [-12, 108], [-34, 136]], flat = (n: string, w: number, y: number, z0: number, z1: number, col: number) => k.clay(n, { group: 'dais', res: 0.4 }, (c) => c.slab([-w / 2, FLOOR, z0], [w / 2, y - 3, z1], [1, 1, 1], () => 0xb3a6a9).slab([-w / 2, y - 3, z0], [w / 2, y, z1], [1, 1, 1], () => col));
    flat('dais', 332, DAIS, -181, -27, grey.top); flat('tongue', 70, DAIS, -28, 79, 0xb3a6a9); STEPS.forEach(([y, z], i) => flat(`step${i}`, 70, y, z, z + 28, 0xb3a6a9));
    k.clay('rug', { group: 'dais', res: 1, soft: 0.5, ink: false }, (c) => c.sheet((u, v) => [(u - 0.5) * 116, DAIS + 0.4, -30 - 151 * v], 0.8, (u, v) => wide((u - 0.5) * 116, -30 - 151 * v)));
    // One length of carpet laid over the top and every step.
    const way = run([[0, DAIS, -28], [0, DAIS, 80], ...STEPS.flatMap(([y, z]): V3[] => [[0, y, z], [0, y, z + 28]]), [0, FLOOR, 164]].map(([x, y, z]): V3 => [x, y + 0.5, z + 0.5]));
    k.clay('carpet', { group: 'dais', res: 1, soft: 0.5, ink: false }, (c) => c.sheet((u, v) => { const p = way.at(v * way.len); return [(u - 0.5) * 70, p[1], p[2]]; }, 0.8, (u, v) => slim((u - 0.5) * 70, v * way.len)));
    crossedKeys(k, 'keys', { at: [2, 31, 82], rot: [-2, 0, 0], scale: 0.86, gold: 0xf8d758, res: 2 });
    k.clay('gleam', { at: [2, 31, 85], group: 'gleam', ink: false, shadow: false, res: 2 }, (c) => c.glow(6, () => c.prism(Array.from({ length: 8 }, (_, i): P2 => { const a = (i / 8) * 6.2832, r = i & 1 ? 1.1 : i % 4 ? 5 : 8; return [Math.cos(a) * r, Math.sin(a) * r]; }), 'z', 0, 0.8, 0xfffbe6)));

    hierophantThrone(k, 'throne', { at: [0, DAIS, -78], scale: 2.3, seat: 33, w: 44, armW: 6, arms: 0, base: [46, 0.5, 30], step: 2, stone: { base: 0x857a88, top: 0xb6aab0, line: 0x564a5e, dark: 0x3c3349 }, res: 1.6 });
    hierophant(k);
    MONKS.forEach((m, i) => monk(k, m, i));

    // The blessing as light: a loose fall of gold from his fingers to their heads.
    for (let i = 0; i < MOTES; i++) k.clay(`mote${i}`, { group: `mote${i}`, ink: false, shadow: false, res: 2 }, (c) => c.glow(5, () => c.prism([[0, 4.4], [1.5, 0], [0, -4.4], [-1.5, 0]], 'z', -0.5, 0.5, i % 3 ? 0xffe27a : 0xfff6cf)));
    k.particles({ count: 46, colors: [0xfff4d2, 0xf3e3b0], center: [0, 190, -40], box: [420, 380, 300], velocity: [3, -6, 0], sway: 6, size: 1, twinkle: true, glow: 0.6 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    // Hand: lifts a little, comes down, rests over them, goes back up. The monks answer one after the other.
    const [q, lift, eyes] = keys(t, [[0, 0, 0, 0], [0.24, 0, 0, 1], [0.33, 0, 1, 1], [0.46, 1, 0, 1], [0.66, 1, 0, 1], [0.8, 0, 0, 0], [1, 0, 0, 0]]);
    idle(r, 'p', t, { calm: 0.5, beats: 3 });
    const now = q || lift ? bless(q - 0.1 * lift) : POSE;
    strike(r, 'p', POSE, now);
    look(r, 'p', eyes > 0.5 ? (t < 0.55 ? -1 : 1) : 0);
    r.turn('p.head', 7 * q, 0, 0); r.turn('p.body', 1.6 * q + 0.35 * wave(t, 3), 0, 0);
    // The end of the band answers every move a little late.
    r.turn('tail', 2.4 * bump(t, 0.36, 0.52) + 1.8 * bump(t, 0.7, 0.86), 0, 5 * bump(t, 0.3, 0.46) - 6 * bump(t, 0.42, 0.6) + 3 * bump(t, 0.56, 0.7) + 5 * bump(t, 0.7, 0.86) - 3 * bump(t, 0.82, 0.96));
    for (const [i, m] of MONKS.entries()) {
      const late = i * 0.07, [b] = keys(t, [[0, 0], [0.44 + late, 0], [0.53 + late, 1], [0.74 + late, 1], [0.88 + late * 0.8, 0], [1, 0]]);
      r.turn(`${m.n}.body`, 11 * b + 0.8 * wave(t, 3, i * 0.4), 0, 0); r.turn(`${m.n}.head`, 34 * b, 0, 0);
    }
    glory(r, t);
    r.lamp(0, 0.1 + 0.8 * Math.max(0, lift * 0.4, q * (1 - ease((t - 0.62) / 0.14))));
    for (const i of [0, 1]) {
      r.lamp(1 + i, 0.6 * bump(t, 0.44 + i * 0.05, 0.84 + i * 0.05));
      const s = time - 0.012 * i, d = 760 * (1 - ease((s - 0.34) / 0.13)) - (FAR + 60) * ease((s - 0.68) / 0.26); r.move(`fall${i}`, -0.44 * d, d, 0);
    }
    for (let i = 0; i < BEAMS.length; i++) r.move(`beam${i}`, 16 * wave(time, 1, i * 0.3) + 5 * wave(time, 2, i * 0.4), 0, 0);
    r.camera(5 * wave(time, 1), 3 * wave(time, 1, 0.25), 0);
  },
  audio: { root: 'D2', scale: 'dorian', space: 1, layers: [{ type: 'organ', gain: 0.34, tone: 0.4 }, { type: 'choir', gain: 0.26, tone: 0.5 }], events: [{ type: 'bell', gain: 0.32, at: 0.46 }, { type: 'sparkle', gain: 0.16, at: [0.53, 0.6] }] },
});
function glory(r: Rig, t: number): void {
  const from = spot(POSE, PLACE, 'handR', [0, -9, 0]);
  for (let i = 0; i < MOTES; i++) {
    const side = i & 1, s = (t - 0.38 - (i >> 1) * 0.022 - side * 0.05) / 0.22, on = s > 0 && s < 1; r.show(`mote${i}`, on); if (!on) continue;
    const to = MONKS[side].place.at!, e = s * s, spread = (((i * 37) % 11) - 5) * 4.4;
    r.move(`mote${i}`, from[0] + 6 + (to[0] + spread - from[0]) * (0.3 * s + 0.7 * e), from[1] - 26 + (112 + ((i * 7) % 5) * 5 - from[1] + 26) * e, 40 + 6 * wave(s, 1, i / 7)); r.turn(`mote${i}`, 0, 0, 24 * wave(s, 1, i * 0.21)); r.scale(`mote${i}`, 0.5 + bump(s, -0.1, 1.1));
  }
  const s = saw(t, 1, -0.6) * 5; r.show('gleam', s < 1); r.move('gleam', -14 + 28 * s, 10 * Math.sin(s * 3.1), 0); r.scale('gleam', Math.max(0.1, bump(s, 0, 1)));
}
