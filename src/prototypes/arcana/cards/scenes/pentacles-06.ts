/**
 * Six of Pentacles. The merchant who weighs what he gives. Coins drop from his fingers one at a time into the
 * hands of the man in ochre, whose head and hands follow every one; with each the scales sink a little to that side.
 * The other man looks up and lifts his hand. The merchant sees it, tosses the last coin across, and the beam comes level.
 * Kept from Smith's card: six coins in the grey sky, red cloak with its ragged black edge, white and blue striped tunic,
 * red sash, dark twisted hood and scarf, tan hose, the scales at his shoulder, the ochre and the blue cloak with its patch,
 * the bandaged head, the low hedge, the far castle, the bare mauve ground.
 */
import { facet, type Clay, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { birds, cloud, flapBirds } from '../../models/nature';
import { look, offer, person, reach, SKIN, spot, strike, type Place, type Pose } from '../../models/people';
import { kite } from '../../models/places';
import { bush, leaf, SHAPE, spot as grow } from '../../models/plants';
import { pentacle } from '../../models/regalia';
import { castle } from '../../models/towns';
import { scales, settle, weigh } from '../../models/trappings';

const LOOP = 12, DRAWINGS = 96, H = 366, LEAN = 3;
const RED = 0xc0392f, DEEP = 0x7c1e26, FRAY = 0x35141f, WINE = 0x7e2434, OCHRE = 0xc4ab58, BLUE = 0x6fb0c6, WHITE = 0xeee9e6, SKY = 0x7cb8d0, HOSE = 0xb39c5c, PEN = 0x4a2c34;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const mixV = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const at = (x: number, y: number, z: number) => onCard(x, y, z, H, LEAN);
const line = (p: readonly (readonly [number, number])[], x: number) => { let i = 0; while (i < p.length - 2 && x > p[i + 1][0]) i++; const [a, b] = [p[i], p[i + 1]]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };

// ---- the pavement, and the land behind its edge
const EDGE = -150, LAND = -420;
const ground = (_x: number, z: number) => (z > 0 ? at(0, 30.5, 0)[1] : lerp(at(0, 30.5, 0)[1], at(0, 74, EDGE)[1], smooth(0, EDGE, z)));

// ---- cloth that hangs round a body: height on the card, how far it reaches left and right, how deep it is
type Rows = readonly (readonly [number, number, number, number])[];
interface Gown { z: number; pleats: number; rows: number; amp: number; seed: number; /** The part of the way round it covers, from her front (0) to her left. */ from?: number; to?: number; bluff?: number }
const gown = (T: Rows, o: Gown) => {
  const { from = -Math.PI, to = Math.PI, bluff = 0.8 } = o, top = T[0][0], foot = T[T.length - 1][0], Y = (v: number) => lerp(top, foot, v);
  const cut = ([1, 2, 3] as const).map((i) => Array.from({ length: o.rows + 1 }, (_, j) => [-Y(j / o.rows), line(T.map((s) => [-s[0], s[i]] as const), -Y(j / o.rows))] as const)), side = (y: number, i: 1 | 2 | 3) => line(cut[i - 1], -y);
  const deep = (y: number) => o.amp * (0.12 + 0.88 * ((top - y) / (top - foot)) ** 1.6);
  const surf = (a: number, y: number, off = 0): V3 => {
    const L = side(y, 1), Q = side(y, 2), i = clamp((a - from) / (to - from)) * o.pleats, j = Math.floor(i), k = (q: number) => (q % 2 ? 1 : -1) * (0.35 + 0.65 * hash(q, o.seed)), f = lerp(k(j), k(j + 1), i - j) * deep(y) + off, C = Math.cos(a);
    const p = at((L + Q) / 2 + Math.sin(a) * ((Q - L) / 2 + f), y, o.z + Math.sign(C) * Math.abs(C) ** bluff * (side(y, 3) + f));
    return [p[0], Math.max(p[1], ground(p[0], p[2]) + 0.6), p[2]];
  };
  return { surf, sheet: facet((u, v) => surf(lerp(from, to, u), Y(v)), o.pleats, o.rows), pleat: (u: number) => Math.min(o.pleats - 1, Math.floor(u * o.pleats)),
    /** Just over the folds, at a spot of the card. */
    front: (x: number, y: number, off = 1): V3 => { const L = side(y, 1), Q = side(y, 2), S = Math.max(-0.97, Math.min(0.97, (x - (L + Q) / 2) / ((Q - L) / 2))); return at(x, y, o.z + Math.sqrt(1 - S * S) ** bluff * (side(y, 3) + deep(y) + off)); } };
};
/** A stroke of the pen on cloth: `S(across, along)`, thin at both ends. */
const pen = (c: Clay, S: (w: number, t: number) => V3, n: number, w = 0.8, col = PEN): void => { const q = (t: number) => w * Math.min(1, 0.25 + 5 * t, 0.25 + 5 * (1 - t)); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; kite(c, S(-q(a), a), S(q(a), a), S(-q(b), b), S(q(b), b), col); } };
/** The same between points of the card, laid on a gown. */
const draw = (c: Clay, g: ReturnType<typeof gown>, pts: readonly (readonly [number, number])[], w = 0.8, col = PEN): void => pen(c, (q, t) => { const u = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(u)), [a, b] = [pts[i], pts[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return g.front(lerp(a[0], b[0], u - i) + ((b[1] - a[1]) / d) * q, lerp(a[1], b[1], u - i) - ((b[0] - a[0]) / d) * q, 0.8); }, (pts.length - 1) * 3, w, col);

const CLOAK = gown([[247, 0, 22, 9], [240, -9, 32, 14], [231, -16.5, 44, 18], [219, -20.5, 53, 20], [200, -23, 58, 21], [172, -24, 57, 22], [140, -25, 53, 23], [112, -25, 49, 24], [91, -25, 46, 25]], { z: 0, pleats: 34, rows: 12, amp: 2.4, seed: 3, from: 0.02, to: 5.72 });
const TUNIC = gown([[238, -10, 26, 12], [225, -14, 38, 17], [195, -15, 40, 18], [157, -15, 38, 18], [130, -16, 40, 19], [101, -17, 42, 20]], { z: 0, pleats: 48, rows: 6, amp: 1.3, seed: 5 });
const SKIRT = gown([[110, -10, 36, 15], [79, -8.5, 32, 15]], { z: -1, pleats: 18, rows: 2, amp: 1.6, seed: 7 });
const LEFT = gown([[136, -79, -60, 10], [130, -90, -58, 21], [120, -99, -58, 28], [104, -108, -56, 31], [86, -113, -53, 32], [68, -117, -49, 32], [48, -119, -44.5, 32], [34, -120, -42, 31], [22, -119, -44, 30], [9, -116, -50, 27]], { z: 46, pleats: 22, rows: 12, amp: 3.6, seed: 11 });
const SHIRT = gown([[133, -76, -55, 8], [122, -84, -49.5, 14], [100, -88, -46.5, 16], [70, -86, -46, 16]], { z: 47, pleats: 14, rows: 4, amp: 1.4, seed: 19 });
const RIGHT = gown([[131, 57, 78, 11], [124, 50, 84, 24], [112, 47, 90, 31], [100, 46, 95, 34], [84, 40, 104, 35], [74, 32, 109, 35], [62, 28, 114, 35], [46, 27, 119, 35], [33, 32, 123, 35], [21, 46, 125, 35], [10, 50, 125, 34], [-2, 58, 124, 30]], { z: 74, pleats: 22, rows: 13, amp: 3.6, seed: 13 });

// ---- the three men
const M: Place = { at: at(13, 31, 0), rot: [0, -14, 0], scale: 2.04 }, FINGERS = at(-50, 156, 34), HOLD = at(72.5, 227, 26);
/** `rub` lets a coin go, `toss` throws the last (0…1…0), `turn` and `nod` his head, `weight` how the scales pull. */
const give = (rub: number, toss: number, turn: number, nod: number, breath: number): Pose => {
  let p: Pose = { hips: [0, 0, 0], body: [6 + 0.8 * breath, -2, 1], head: [nod, turn, 3], legR: [-4, 6, -3], shinR: [6, 0, 0], footR: [0, -30, 0], legL: [3, 0, 4], shinL: [4, 0, 0] };
  const w = mixV(at(-43, 164, 30), at(-39, 184, 42), toss);
  p = offer(p, M, 'handR', [w[0], w[1] - 0.8 * rub, w[2]], { fingers: [lerp(-0.62, -0.35, toss), lerp(-0.76, 0.75, toss), lerp(0.12, 0.25, toss)], palm: [lerp(0.78, 0.55, toss), lerp(-0.6, 0.4, toss), lerp(-0.05, 0.8, toss)], bend: [-0.4, -1, -0.5] });
  return reach(p, M, 'handL', [HOLD[0], HOLD[1] + breath, HOLD[2]], { grip: [0.15, 1, 0.1], bend: [0.6, -1, -0.1] });
};
/** Puts a man so that his face is where the card has it. */
const seat = (p: Pose, o: Place, face: V3): Place => { const q = spot(p, { ...o, at: [0, 0, 0] }, 'head', [0, 9, 1]); return { ...o, at: [face[0] - q[0], face[1] - q[1], face[2] - q[2]] }; };
const FACE_A = at(-69, 145, 46), FACE_B = at(68, 141.5, 73);
/** The man in ochre: `nod` follows the coin, `catches` dips his hands, `home` draws them to his chest. */
const plea = (nod: number, dip: number, home: number, breath: number): [Pose, Place] => {
  let p: Pose = { body: [10 + 5 * home, 0, 0], head: [nod, 6, 0], legL: [-80, 0, 8], shinL: [140, 0, 0], legR: [-80, 0, -8], shinR: [140, 0, 0] };
  const o = seat({ ...p, body: [10, 0, 0], head: [-8, 6, 0] }, { rot: [0, 76, 0], scale: 1.72, seated: true }, FACE_A), y = 0.8 * breath - 4 * dip;
  p = offer(p, o, 'handR', mixV(at(-36, 89 + y, 58), at(-45, 100, 56), home), { fingers: mixV([1, 0.02, 0.1], [0.5, 0.75, -0.3], home), palm: mixV([0, 1, 0.12], [-0.6, 0.4, -0.5], home), bend: [-0.3, -1, 0] });
  p = offer(p, o, 'handL', mixV(at(-35, 98 + y, 40), at(-45, 103, 46), home), { fingers: mixV([1, 0.12, 0.05], [0.5, 0.8, 0.2], home), palm: mixV([0, 1, -0.05], [-0.6, 0.3, 0.5], home), bend: [-0.2, -1, 0] });
  return [p, o];
};
/** The man in blue: `up` lifts his open hand from the merchant's knee, `home` closes it on his chest. */
const wait = (turn: number, nod: number, up: number, dip: number, home: number): [Pose, Place, V3] => {
  let p: Pose = { body: [8, 0, 0], head: [nod, turn, 0], legL: [-80, 0, 8], shinL: [140, 0, 0], legR: [-80, 0, -8], shinR: [140, 0, 0], armR: [0, 0, -4], foreR: [-20, 0, 0] };
  const o = seat({ ...p, head: [-26, 0, 0] }, { rot: [0, -98, 0], scale: 1.86, seated: true }, FACE_B), a = mixV(at(19, 72, 74), at(19, 99, 78), up), h = mixV([a[0], a[1] - 5 * dip, a[2]], at(43, 104, 80), home);
  p = offer(p, o, 'handL', h, { fingers: mixV(mixV([-1, -0.05, 0.05], [-0.95, 0.3, 0.1], up), [-0.3, 0.9, 0.2], home), palm: mixV([0.1, 1, 0.25], [0.8, 0.3, -0.5], home), bend: [0.5, -1, 0] });
  return [p, o, h];
};
const REST_M = give(0, 0, -26, 15, 0), [REST_A, AT_A] = plea(-8, 0, 0, 0), [REST_B, AT_B] = wait(0, -26, 0, 0, 0);
const PALMS = at(-31, 98, 49);

/** When a coin leaves his fingers, how long it falls, and when he throws the last. */
const DROPS = [0.905, 0.958, 0.011], FALL = 0.055, TOSS = 0.42, FLIGHT = 0.075;
const since = (t: number, a: number) => (t - a + 1) % 1;

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(LEAN);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xece0d8], [0.04, 0xe4d6d0], [0.25, 0xd6c8ca], [0.6, 0xbeb2c0], [1, 0xa09bb4]] });
    k.light({ dir: [-0.42, 0.74, 0.68], tones: 'day', ink: 0.55, area: { r: 235, at: [0, 130, 0] }, fog: { color: 0xe4d6d0, near: 1000, far: 2800, max: 0.35 } });
    k.world({ eye: [0, 200, 560], at: [0, 176, 0], fit: [240, 345], yaw: 36, pitch: [-7, 30] });

    // Bare mauve ground, worn in long streaks, with a low kerb; green land and a town behind it.
    k.land({ rect: [-900, EDGE, 900, 330], cell: 12, texel: 1, height: ground, color: (x, z) => { const n = noise(x / 80 + 3, z / 15); return n > 0.66 ? 0xc9b3b2 : n > 0.3 ? 0xbca4a6 : 0xb0979c; } });
    const top = at(0, 75.5, EDGE)[1];
    k.clay('kerb', { group: 'kerb', res: 1, turn: 0.2 }, (c) => { for (let i = 0; i < 14; i++) { const A = -909.4 + i * 130, B = A + 128.8; kite(c, [A, top - 9, EDGE + 1], [B, top - 9, EDGE + 1], [A, top + 1, EDGE + 1], [B, top + 1, EDGE + 1], 0x9c8590); kite(c, [A, top + 1, EDGE + 1], [B, top + 1, EDGE + 1], [A, top + 1, EDGE - 12], [B, top + 1, EDGE - 12], 0xd8c6c4); } });
    const far = (x: number, z: number) => at(0, 74 + 8 * noise((x * 760) / (760 - LAND) / 46, 3), Math.max(z, LAND))[1] - Math.max(0, LAND - z) * 0.5 - 40 * smooth(0, 240, z - LAND);
    k.land({ rect: [-1700, LAND - 90, 1700, LAND + 250], cell: 14, texel: 1.8, shade: 0.8, height: far, color: (x, z) => (noise(x / 130, z / 40) > 0.55 ? 0x93ac78 : 0x769668) });
    const put = (X: number, z: number): V3 => { const p = at(X, 76, z); return [p[0], far(p[0], z) - 2, z]; };
    ([[-46, 0, 26, 1], [-31, 14, 22, 2], [-16, 0, 30, 3], [-4, 10, 26, 4], [-64, 6, 30, 5], [-88, 0, 26, 6], [70, 8, 22, 7], [108, 6, 26, 8], [-124, 4, 34, 9], [142, 0, 34, 10], [-176, 0, 28, 11], [186, 6, 28, 12]] as const).forEach(([X, dz, h, seed], i) => { bush(k, `b${i}`, { at: put(X, LAND + 24 + dz), h, w: h * 1.9, far: true, seed, wind: 0.5, greens: [0x9dbb74, 0x76a05c, 0x568052, 0x38564a] }); });
    castle(k, 'town', 'pentacles-04L', { at: put(99, LAND - 20), scale: 1.25, ink: 'soft' });
    castle(k, 'town2', 'pentacles-04R', { at: put(-168, LAND - 20), scale: 0.95, ink: 'soft' });

    ([[-77, 328], [0, 327], [76.5, 328], [-77.3, 271.6], [77.5, 271.8], [-77.3, 215.5]] as const).forEach(([X, Y], i) => { const p = at(X, Y, -40); if (i) k.copy(`c${i}`, 'c0', { at: p, rot: [0, 0, ((i * 31) % 13) - 6], group: `c${i}` }); else pentacle(k, 'c0', { at: p, r: 22, group: 'c0' }); });

    // ---- the merchant
    const stripe = (x: number, _y: number, z: number) => [WHITE, SKY, WHITE, 0xb9d6de][Math.floor(((Math.atan2(x, z) / (2 * Math.PI) + 0.5) * 16) % 4)];
    person(k, 'm', REST_M, {
      ...M, age: 'young', skin: SKIN.fair, face: { mood: 'calm', gaze: true, brow: 0x3a2028, lips: 0xb8584a }, hair: { style: 'none', color: 0x3a2028 },
      top: { color: WHITE, sleeves: 'tight', neck: 'high', paint: stripe }, legs: { color: HOSE, shoe: 'shoe', shoeColor: HOSE, sole: 0x7c683c }, hands: { L: 'fist', R: 'open' }, apart: ['L', 'R'],
    });
    k.clay('tunic', { group: 'm', res: 1.2, turn: 0.25 }, (c) => {
      c.sheet(TUNIC.sheet, 1, (u) => { const i = TUNIC.pleat(u); return [WHITE, SKY, WHITE, WHITE, 0x5a92b2, 0xc6dbe0][i % 6]; });
      for (const [x, y0, y1] of [[-2, 226, 170], [5.4, 214, 164], [9, 150, 108], [0.6, 148, 112]] as const) draw(c, TUNIC, [[x, y1], [x, y0]], 0.55);
    });
    k.clay('sash', { group: 'm.sash', res: 1.4, turn: 0.2 }, (c) => { const S = (u: number, v: number) => TUNIC.surf(lerp(-1.6, 1.6, u), 162.5 - 8.5 * v, 1.8 + 1.4 * Math.sin(v * Math.PI)); c.sheet(facet(S, 20, 4), 1, (_u, v) => (v > 0.3 && v < 0.55 ? DEEP : RED)); });
    k.clay('breeches', { group: 'm', res: 1.2, turn: 0.25 }, (c) => { c.sheet(SKIRT.sheet, 1, (u, v) => (v > 0.86 ? DEEP : SKIRT.pleat(u) % 4 ? 0xa8322e : DEEP)); });
    // Bands and buckles at the knee.
    for (const q of ['L', 'R'] as const) k.clay(`garter${q}`, { parent: `m.shin${q}`, group: 'm', res: 2 }, (c) => { c.plate([[-3.6, 4.6, 5], [-0.6, 4.9, 5.3]], 0x6a4a34, { n: 8 }); c.plate([[-6.4, 4.4, 4.8], [-4.4, 4.5, 4.9]], 0x8a6a3c, { n: 8 }); });
    // The cloak: open in front, its edge worn to threads.
    k.clay('cloak', { group: 'm.cloak', res: 1.1, turn: 0.25 }, (c) => {
      c.sheet(CLOAK.sheet, 1.4, (u, _v, s) => (s > 0 ? 0xd9c79c : hash(CLOAK.pleat(u), 3) < 0.2 ? 0xa92f2c : RED));
      for (const p of [[[27, 226], [25, 200], [28, 172]], [[37, 214], [34, 184], [36, 150]], [[46, 208], [47, 186]], [[-15, 224], [-17, 206]], [[-14, 158], [-13.5, 104]], [[31, 140], [30, 98]], [[40, 128], [38.5, 96]], [[23, 160], [22, 120]]] as const) draw(c, CLOAK, p, 0.85, DEEP);
    });
    k.clay('fray', { group: 'm.cloak', res: 1.4, shadow: false }, (c) => {
      const tick = (p: V3, d: V3, l: number) => leaf(c, grow(p, d, [0, 0, 1]), SHAPE.slim, l, FRAY, { wide: 2, fold: 0 });
      for (let i = 0; i < 48; i++) { const Y = lerp(228, 92, i / 47) + hash(i, 1); for (const [a, e] of [[0.02, -1], [5.72, 1]] as const) { if (e < 0 && Y > 168) continue; tick(CLOAK.surf(a, Y, 1), [e * 0.9, -0.7 - 0.4 * hash(i, 2), 0.2], 4 + 2 * hash(i, 3)); } }
      for (let i = 0; i < 74; i++) { const a = lerp(0.04, 5.7, i / 73); tick(CLOAK.surf(a, 92.6, 0.4), [0.5 * (hash(i, 4) - 0.5), -1, 0.1], 4.4 + 2.4 * hash(i, 5)); }
    });
    // Where his arms come through: a loose edge of the same red.
    for (const q of ['L', 'R'] as const) k.clay(`slit${q}`, { parent: `m.arm${q}`, group: `m.slit${q}`, res: 1.6, turn: 0.2 }, (c) => {
      c.plate([[-17.5, 7, 7.4], [-10, 6.6, 7], [-1, 6, 6.4], [3.4, 3.4, 4.4]], RED, { n: 10 });
      for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.2832; leaf(c, grow([Math.sin(a) * 7, -17, Math.cos(a) * 7.4], [Math.sin(a) * 0.3, -1, Math.cos(a) * 0.3], [Math.sin(a), 0, Math.cos(a)]), SHAPE.slim, 3 + 1.4 * hash(i, 7), FRAY, { wide: 2, fold: 0 }); }
    });
    k.clay('back', { group: 'm.back', res: 1, turn: 0.2 }, (c) => c.sheet(facet((u, v) => at(lerp(46, line([[0, 46], [0.2, 63], [0.3, 69], [0.75, 70], [1, 56]], v), u), lerp(222, 140, v), -9 + 3 * Math.sin(u * 9)), 6, 5), 1.2, (u) => (Math.floor(u * 6) % 3 === 1 ? 0xa92f2c : RED)));
    for (const q of ['L', 'R'] as const) k.clay(`cuff${q}`, { parent: `m.fore${q}`, group: `m.arm${q}`, res: 2.4, soft: 0.5 }, (c) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.2832; c.ball(Math.sin(a) * 2.3, -14.6 + 0.5 * (i % 2), Math.cos(a) * 2.5, 1.7, i % 3 ? 0xf6f0ec : 0xdcd2d6); } });
    // The hand that gives: thumb and two fingers down, each by itself, the others drawn in behind them.
    k.clay('pinch', { parent: 'm.handR', group: 'm.armR', res: 3.4, soft: 0.45 }, (c) => {
      const F = SKIN.fair, seam = (p: readonly V3[], r = 0.24) => c.tint(() => c.tube([...p], p.map(() => r), 0x9a5a48));
      c.soft(0.5, () => { c.ball(-0.1, -2.4, 0, [1.9, 3.2, 2.7], F); c.tube([[1, -1, 1.6], [1.5, -3.2, 1.6]], [1.3, 1], F); });
      c.tube([[0.1, -3.8, 1.5], [-0.4, -7.2, 2.1], [0.7, -10.3, 1.9]], [1.25, 1.05, 0.65], F); c.tube([[-1, -3.8, 0.2], [-2.7, -7, 0.5], [-1.8, -10.4, 0.8]], [1.3, 1.1, 0.65], F);
      c.tube([[-0.6, -4.2, -1.4], [-1.8, -6.8, -1.3], [0.8, -8.2, -0.9], [2, -6.4, -0.7]], [1.15, 1.05, 0.9, 0.7], F); c.tube([[-0.4, -3.8, -2.5], [-1.1, -6, -2.5], [1.3, -6.6, -2.1], [1.8, -5, -1.9]], [0.95, 0.9, 0.8, 0.6], F);
      seam([[-0.95, -4, 2.2], [-1.2, -5.2, 2], [-1.6, -6.6, 1.7], [-1.7, -7.4, 1.6]], 0.6); seam([[-2.2, -5, -0.6], [-3.1, -6.8, -0.5]], 0.3);
    });
    k.clay('thumb', { parent: 'm.handR', at: [0.9, -1.8, 2.1], group: 'm.armR', res: 3.4, soft: 0.45 }, (c) => c.tube([[-0.2, 0.6, -0.8], [1.9, -2.4, 0.6], [2, -5, 0.6], [0.7, -7.4, 0.2]], [1.4, 1.25, 1.1, 0.7], SKIN.fair));
    k.lamp({ at: at(34, 250, 86), color: 0xffe9d0, radius: 62, power: 0.4 });
    // The hood wound round his head, and what is left of it round his neck and down the front.
    const rib = (x: number, y: number, z: number) => (Math.floor((Math.atan2(x, z) / 6.2832 + 0.5) * 22 + y * 0.06) % 2 ? WINE : 0x5c1828);
    k.clay('hair', { parent: 'm.skull', group: 'm.hair', res: 3, soft: 0.4 }, (c) => { c.ball(0, 11.6, -2.4, [6.2, 6.4, 6.2], 0x2c1a24); for (let i = 0; i < 11; i++) { const a = lerp(-1.5, 1.5, i / 10); c.limb([Math.sin(a) * 5.4, 16, Math.cos(a) * 6 - 0.4], [Math.sin(a + 0.12) * 5.9, 12.6 - 3 * Math.abs(a) ** 1.6, Math.cos(a) * 6.7 - 0.6], 1.2, 0.5, i % 3 ? 0x2c1a24 : 0x4a2c34); } });
    k.clay('hood', { parent: 'm.skull', group: 'm.hood', res: 2.4, soft: 0.8, turn: 0.1 }, (c) => c.at([0, 14.6, -1], [-10, 0, 4], () => {
      c.soft(1, () => { c.tube(Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * 6.2832; return [Math.sin(a) * 6.8, 0.8 + 0.7 * Math.sin(a * 2), Math.cos(a) * 7.2]; }), Array.from({ length: 13 }, (_, i) => 3 + 0.5 * Math.sin(i * 2)), rib); c.ball(0, 2.6, -0.6, [6.6, 4.6, 6.8], rib); });
      c.tube([[-5, 3.6, 3], [-4.6, 6.8, 1], [-1, 6.6, 0], [2, 7.2, -1]], [1.6, 2.2, 2, 1], rib); c.tube([[1, 4.8, 3], [3.4, 6, 0], [6.6, 4.6, -2]], [1.4, 2.4, 1.8], rib);
      // One end of it falls behind the ear.
      c.tube([[5.6, 3.6, 2.4], [7.6, 0, 1], [7.4, -7, 0.4], [6, -13.6, 1.4]], [2.6, 3, 2.9, 2.6], (x, y, z) => (Math.floor(z * 0.9 + x * 0.5 + 20 + y * 0.05) % 2 ? WINE : 0x5c1828));
    }));
    k.clay('scarf', { parent: 'm.body', group: 'm.scarf', res: 2, soft: 0.7, turn: 0.1 }, (c) => { for (const [y, r, w] of [[33.4, 7.6, 2.5], [36, 6.6, 2.1]] as const) c.tube(Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * 6.2832; return [Math.sin(a) * r, y - 1.2 * Math.cos(a) + 0.8 * Math.sin(a), 0.6 + Math.cos(a) * r]; }), Array.from({ length: 13 }, () => w), (x, q, z) => (Math.floor(Math.atan2(x, z) * 5 + q * 0.9 + 30) % 2 ? WINE : 0x5c1828)); });
    k.clay('tail', { group: 'm.tail', res: 1.6, turn: 0.2 }, (c) => {
      const S = (u: number, v: number) => { const Y = lerp(240, 144, v), X = line([[0, 25], [0.12, 23], [0.3, 17], [1, 14.4]], v) + (u - 0.5) * line([[0, 14], [0.2, 9.5], [1, 9]], v), p = CLOAK.front(X, Y, 2.4); return p; };
      c.sheet(facet(S, 5, 12), 1.4, (u) => (Math.floor(u * 5) % 2 ? WINE : 0x5c1828)); for (let i = 0; i < 6; i++) leaf(c, grow(S(i / 5, 1), [0.1 * (i - 2.5), -1, 0.1], [0, 0, 1]), SHAPE.slim, 6, FRAY, { wide: 2, fold: 0 });
    });
    k.pivot('hold', { at: HOLD });
    scales(k, 'scales', { parent: 'hold', scale: 1.46, drop: 23 });

    // ---- the man in ochre, and the man in blue
    const TAN = 0xd9a070;
    person(k, 'a', REST_A, { ...AT_A, age: 'grown', skin: TAN, face: { mood: 'calm', gaze: true, brow: 0x5a4030 }, hair: { style: 'none', color: 0x5a4030 }, top: { color: 0x4a3440, sleeves: 'tight', neck: 'round' }, legs: { color: 0x4a3440, shoe: 'none' }, hands: { L: 'palm', R: 'palm' }, apart: ['L', 'R'] });
    person(k, 'b', REST_B, { ...AT_B, age: 'young', skin: TAN, face: { mood: 'calm', gaze: true, brow: 0x9a6c34 }, hair: { style: 'none', color: 0xd9a94e }, top: { color: 0x39505e, sleeves: 'tight', neck: 'round' }, legs: { color: 0x39505e, shoe: 'none' }, hands: { L: 'palm', R: 'open' }, apart: ['L'] });
    k.clay('cap', { parent: 'a.skull', group: 'a.cap', res: 2.6, soft: 0.6 }, (c) => {
      c.ball(0, 11.4, -2.6, [6.6, 7.4, 6.9], 0xb0905c); c.cut(() => c.shape([-9, -2, 1.6, 9, 12.4, 14], (_x, y, z) => Math.max(y - 12.2, 1.8 - z), 0xb0905c));
      c.tube(Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * 6.2832; return [Math.sin(a) * 6, 13.4 - 1.6 * Math.cos(a) * -1 - 0.6, Math.cos(a) * 6.8 - 0.9]; }), Array.from({ length: 13 }, () => 1.5), 0xefe7dc); for (const x of [-3, -1, 1, 3]) c.limb([x, 6.4, -7.4], [x * 1.2, 1.6 - 0.4 * Math.abs(x), -7.6], 1.5, 0.6, 0x5a4030);
    });
    k.clay('mop', { parent: 'b.skull', group: 'b.hair', res: 3, soft: 0.4 }, (c) => {
      c.ball(0, 11, -2.2, [6.4, 7.6, 6.8], 0xc08a3a); c.cut(() => c.shape([-9, -2, 1.4, 9, 13, 14], (x, y, z) => Math.max(Math.hypot(x / 5.6, (y - 7) / 7) - 1, (1.6 - z) / 5) * 5, 0xc08a3a));
      for (let i = 0; i < 46; i++) { const v = 1 - ((i + 0.5) / 46) * 1.5, a = i * 2.39996, q = Math.sqrt(1 - v * v), x = Math.sin(a) * q * 6.6, z = -2.2 + Math.cos(a) * q * 7, y = 11 + v * 7.6; if (z > 1.4 && y < 14.4) continue; c.limb([x, y, z], [x * 1.12, y - 2.4 - 2 * hash(i, 3), z - 2.4 - 2 * hash(i, 5)], 1.5, 0.4, i % 4 ? 0xd9a94e : 0xf0cc78); }
    });
    const lying = { from: [0, 110, 0] as V3, along: [0, -120, 0] as V3, amp: [0.9, 0, 0.9] as V3, cycles: 2, waves: 0.5 };
    const shade = (c: Clay, g: ReturnType<typeof gown>, col: number, P: readonly (readonly (readonly [number, number])[])[]) => { for (const p of P) draw(c, g, p, 2.6, col); }, roll = (c: Clay, g: ReturnType<typeof gown>, y: number, r: number, col: number, dark: number) => c.tube(Array.from({ length: 15 }, (_, i) => { const p = g.surf((i / 14) * 6.2832, y, 1); return [p[0], p[1] + 1.5 * Math.sin(i * 1.7), p[2]] as V3; }), Array.from({ length: 15 }, (_, i) => r * (1 + 0.16 * Math.sin(i * 2.3))), (x, _y, z) => (Math.floor((x * 0.9 + z * 0.7) / 3.4 + 40) % 3 ? col : dark));
    k.clay('ochre', { group: 'a.cloak', res: 1, turn: 0.25, wave: lying }, (c) => {
      c.sheet(LEFT.sheet, 1.5, (u, _v, s) => (s > 0 ? 0x5a4636 : hash(LEFT.pleat(u), 11) < 0.3 ? 0xb0954a : OCHRE));
      shade(c, LEFT, 0xa3873f, [[[-68, 126], [-69, 104], [-66, 82], [-61, 60]], [[-90, 112], [-98, 88], [-101, 66]], [[-84, 66], [-79, 52], [-70, 44], [-64, 26]], [[-55, 58], [-50, 36]], [[-104, 48], [-106, 24]]]);
      for (const p of [[[-86, 124], [-94, 104], [-97, 86]], [[-65, 128], [-64, 104], [-61, 82], [-56, 60]], [[-76, 122], [-79, 98]], [[-88, 70], [-84, 57], [-75, 49], [-68, 30]], [[-104, 100], [-107, 74]], [[-53, 54], [-48.5, 34]], [[-60, 46], [-57, 24]], [[-94, 44], [-97, 18]]] as const) draw(c, LEFT, p, 0.85);
      for (let i = 0; i < 9; i++) draw(c, LEFT, [[-60.6 + i * 0.6, 126 - i * 6.4], [-57.6 + i * 0.75, 124.6 - i * 6.4]], 0.45);
      // Darned in three places.
      for (const [X, Y, n] of [[-98, 72, 4], [-60, 22, 6], [-98, 22, 6]] as const) for (let i = 0; i < n; i++) { draw(c, LEFT, [[X - 5, Y + (i - n / 2) * 2.3], [X + n * 1.6, Y + (i - n / 2) * 2.3 + 1]], 0.4); draw(c, LEFT, [[X - 4 + i * 2.6, Y - n], [X - 3.4 + i * 2.6, Y + n]], 0.4); }
    });
    k.clay('ochreroll', { group: 'a.roll', res: 1.6, soft: 0.6 }, (c) => roll(c, LEFT, 134, 3.2, OCHRE, 0xa3873f));
    // The dark shirt where it falls open.
    k.clay('shirt', { group: 'a.shirt', res: 1 }, (c) => c.sheet(SHIRT.sheet, 1, (u) => (SHIRT.pleat(u) % 3 ? 0x4a3440 : 0x36242f)));
    // His cloak falls open in front, and his arm comes out there: half the width of the gap at each height, in degrees round him.
    const FRONT = -1.5, gap = (y: number) => line([[56, 0], [62, 9], [70, 16], [100, 17], [112, 13], [122, 7], [131, 3]], y) / 57.2958;
    k.clay('blue', { group: 'b.cloak', res: 1, turn: 0.25, wave: lying }, (c) => {
      c.sheet(RIGHT.sheet, 1.5, (u, v, s) => (Math.abs((u * 2 - 1) * Math.PI - FRONT) < gap(lerp(131, -2, v)) ? -1 : s > 0 ? 0x35566a : hash(RIGHT.pleat(u), 13) < 0.3 ? 0x5e9fb8 : BLUE));
      for (const s of [1, -1]) c.sheet(facet((u, v) => { const y = lerp(55, 130, v); return RIGHT.surf(FRONT + s * (gap(y) + (3 * u - 0.8) / 34), y, 0.9); }, 1, 14), 1.4, 0x4d8aa4);
      shade(c, RIGHT, 0x4d8aa4, [[[60, 122], [56, 104], [51, 90], [44, 76], [40, 58]], [[90, 104], [96, 86], [99, 62]], [[70, 104], [66, 86], [58, 70], [54, 46]], [[36, 62], [35, 44]], [[56, 22], [70, 12], [86, 8]], [[84, 56], [80, 34]]]);
      for (const p of [[[57, 120], [53, 102], [48, 90], [41, 78]], [[86, 116], [93, 98], [97, 78]], [[67, 104], [62, 86], [54, 72]], [[36, 72], [33, 56], [34, 42]], [[43, 72], [40, 54]], [[50, 24], [62, 13], [78, 9]], [[88, 66], [84, 44]], [[76, 112], [81, 92]], [[104, 60], [107, 34]]] as const) draw(c, RIGHT, p, 0.85, 0x2c4658);
      for (let i = 0; i < 8; i++) draw(c, RIGHT, [[31 + i * 2.2, 71 + i * 1.6], [33 + i * 2.2, 67.4 + i * 1.6]], 0.45, 0x2c4658);
      // Its patch, sewn on askew, with a red one half under it.
      const patch = (P: readonly (readonly [number, number])[], col: number, off: number) => kite(c, RIGHT.front(...P[0], off), RIGHT.front(...P[1], off), RIGHT.front(...P[2], off), RIGHT.front(...P[3], off), col);
      patch([[62, 34], [67, 30], [64, 40], [69.6, 37]], 0xc0392f, 1.4); patch([[58, 27], [65, 28.4], [57, 38], [63.4, 39.4]], 0x2c4658, 1.8); patch([[59, 28.4], [64, 29.6], [58.2, 36.8], [62.6, 38]], 0xe8e2dc, 2.2);
    });
    k.clay('blueroll', { group: 'b.roll', res: 1.6, soft: 0.6 }, (c) => roll(c, RIGHT, 129, 3.4, BLUE, 0x4d8aa4));

    // The small coins, one pattern for all.
    const coin = (name: string, at: V3, parent?: string) => k.clay(name, { at, parent, group: `${name}.c`, res: 3 }, (c) => { c.at([0, 0, 0], [90, 0, 0], () => { c.plate([[-0.6, 3.2, 3.2], [0.6, 3.2, 3.2]], 0xf0bc3e, { n: 10 }); c.plate([[-0.8, 2.3, 2.3], [0.8, 2.3, 2.3]], 0xfadf80, { n: 10 }); }); });
    coin('bit', FINGERS); for (const i of [1, 2, 3]) k.copy(`bit${i}`, 'bit', { at: FINGERS, group: `bit${i}` });
    k.pivot('got', { at: PALMS }); for (const [i, [x, z, a]] of ([[-3, 3, 20], [2.4, 1.4, 60], [-0.6, -2.4, 0]] as const).entries()) k.copy(`got${i}`, 'bit', { parent: 'got', at: [x, 0.4 + i * 0.7, z], rot: [-78, a, 0], group: 'got' });

    // In front, outside the picture on the card: his bowl and his stick.
    const lie = (x: number, z: number, up = 0): V3 => [x, ground(x, z) + up, z];
    k.clay('bowl', { at: lie(-30, 196, 0), group: 'bowl', res: 1.6 }, (c) => { c.plate([[0, 4, 4], [2.4, 7.4, 7.4], [6.6, 9, 9]], 0x8a5a3a, { n: 12 }); c.cut(() => c.plate([[2, 5, 5], [7.4, 8, 8]], 0x4e2e28, { n: 12 })); });
    k.clay('stick', { group: 'stick', res: 1.4 }, (c) => c.tube([lie(-62, 176, 1.4), lie(-16, 212, 1.6), lie(22, 226, 1.5), lie(28, 222, 1.5), lie(27, 216, 1.5)], [1.3, 1.5, 1.6, 1.4, 1.1], 0x6e4a38));
    k.clay('grit', { group: 'grit', res: 1.4 }, (c) => { for (let i = 0; i < 12; i++) { const x = (hash(i, 51) - 0.5) * 300, z = 190 + 110 * hash(i, 52), r = 1.2 + 1.6 * hash(i, 53); c.ball(...lie(x, z, r * 0.2), [r * 1.5, r * 0.8, r * 1.1], i % 2 ? 0xa08a92 : 0x8a747e); } });

    for (const [i, [X, Y, z, w]] of [[-60, 446, -900, 420], [240, 404, -1100, 480], [-310, 380, -1000, 460]].entries()) cloud(k, `cl${i}`, { kind: 'wisp', at: at(X, Y, z), w, h: 60, seed: i + 41, colors: [0xf8eee8, 0xe6d8d6, 0xcdc0cc], ink: 'soft' });
    birds(k, 'birds', { at: at(176, 168, -700), n: 5, size: 14, spread: [120, 26, 40], color: 0x6a5a64, tips: 0x4a3c48, heading: 30, ink: false, seed: 9 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), breath = wave(t, 3), falls = DROPS.map((d) => since(t, d)), got = DROPS.map((d) => since(t, d + FALL) < 0.55);
    // His head: down to the one, over to the other, and back; his fingers part for every coin.
    const [turn, nod, toss] = keys(t, [[0, -26, 15, 0], [0.12, -26, 15, 0], [0.2, -22, 10, 0], [0.27, 27, 8, 0], [0.36, 27, 9, 0], [TOSS - 0.045, 27, 9, -0.25], [TOSS, 27, 5, 1], [TOSS + 0.05, 28, 10, 0.8], [0.58, 28, 12, 0], [0.7, 27, 9, 0], [0.8, -26, 13, 0], [1, -26, 15, 0]]);
    const rub = falls.reduce((s, u) => s + (u < 0.03 ? 1 : 0), 0);
    strike(r, 'm', REST_M, give(rub, toss, turn, nod, breath));
    // Every coin the one man gets pulls the scales his way; the last sets them right.
    const tip = -9 * (falls.reduce((s, u) => s + settle(since(t, 0) > 0.88 || t < TOSS + FLIGHT ? clamp((u - FALL) / 0.12) * (u < 0.6 ? 1 : 0) : 1), 0) / 3) * (t < 0.88 && t > TOSS + FLIGHT ? 1 - settle((t - TOSS - FLIGHT) / 0.3, 3) : 1);
    const flung = toss > 0.35; r.show('pinch', !flung); r.show('thumb', !flung); r.show('m.handR.s', flung); r.turn('thumb', 0, 0, 20 * Math.min(1, rub) + 16 * Math.max(0, toss));
    // Toward the man in blue his face would lie in the shade of the hood.
    r.lamp(0, clamp((turn + 6) / 28));
    r.move('hold', 0, breath, 0); weigh(r, 'scales', tip, 1.5 * wave(t, 4));
    // The man in ochre.
    const chase = falls.map((u) => (u < FALL ? u / FALL : -1)).reduce((a, b) => Math.max(a, b), -1), dip = falls.reduce((s, u) => s + (u > FALL && u < FALL + 0.045 ? Math.sin(((u - FALL) / 0.045) * Math.PI) : 0), 0);
    const [home, bowed] = keys(t, [[0, 0, 0], [0.12, 0, 0], [0.2, 1, 6], [0.27, 1, 20], [0.5, 1, 14], [0.62, 1, 4], [0.76, 0.2, -4], [0.82, 0, 0], [1, 0, 0]]);
    const [a] = plea(bowed + (t > 0.82 || t < 0.12 ? (chase >= 0 ? lerp(-14, 10, chase) : -10) : -4), dip, home, breath);
    strike(r, 'a', REST_A, a);
    // The man in blue, who has only been waiting.
    const [look2, up2, up, own] = keys(t, [[0, 0, -26, 0, 0], [0.16, 4, -22, 0, 0], [0.24, 0, -30, 0.35, 0], [0.33, 0, -32, 1, 0], [TOSS, 0, -34, 1, 0], [TOSS + FLIGHT, -4, -4, 1, 0], [0.55, -4, 4, 0.9, 0], [0.62, -8, 12, 0.7, 1], [0.76, -6, 6, 0.4, 1], [0.86, 0, -24, 0, 0], [1, 0, -26, 0, 0]]);
    const landed = t - TOSS - FLIGHT, dip2 = landed > 0 && landed < 0.05 ? Math.sin((landed / 0.05) * Math.PI) : 0, [b, , palm] = wait(look2, up2, up, dip2, own);
    strike(r, 'b', REST_B, b);
    for (const q of ['L', 'R']) for (const p of ['leg', 'shin', 'arm']) { r.show(`a.${p}${q}.s`, false); r.show(`b.${p}${q}.s`, false); } r.show('b.foreR.s', false); r.show('b.handR.s', false);
    // The coins themselves: three straight down, one over in a bow.
    r.move('got', 0, 0.8 * breath - 4 * dip - (home > 0.02 ? 6 : 0), 0); got.forEach((g, i) => r.show(`got${i}`, g && home < 0.3 && (t < 0.3 || t > 0.8)));
    ['bit', 'bit1', 'bit2'].forEach((n, i) => { const u = falls[i] / FALL; r.show(n, u < 1); if (u < 1) { r.move(n, lerp(0, PALMS[0] - FINGERS[0], u ** 1.2), lerp(0, PALMS[1] - FINGERS[1], u * u), lerp(0, PALMS[2] - FINGERS[2], u)); r.turn(n, 300 * u + 40 * i, 60 * i, 0); } });
    const f = (t - TOSS + 0.01) / FLIGHT, FROM = at(-38, 196, 48); r.show('bit3', (f > 0 && f < 1) || (landed > -0.01 && own < 0.6 && t < 0.63));
    const g = clamp(f), p3: V3 = [lerp(FROM[0], palm[0] - 2, g), lerp(FROM[1], palm[1] + 5, g) + 150 * g * (1 - g), lerp(FROM[2], palm[2], g) + 60 * g * (1 - g)];
    r.move('bit3', p3[0] - FINGERS[0], p3[1] - FINGERS[1], p3[2] - FINGERS[2]); r.turn('bit3', g < 1 ? 720 * g : -80, 20, 0);
    const wink = (n: string, at: readonly number[], to: -1 | 0 | 1) => { const shut = at.some((q) => Math.abs(t - q) < 0.007); r.show(`${n}.blink`, shut); r.show(`${n}.face`, !shut); look(r, n, to, shut); };
    wink('m', [0.13, 0.235, 0.51, 0.75], t > 0.18 && t < 0.26 ? 1 : 0); wink('a', [0.17, 0.4, 0.44, 0.7, 0.86], 0); wink('b', [0.1, 0.3, 0.57, 0.8], 0);
    flapBirds(r, 'birds', t, { n: 5, beats: 14, drift: 16 });
    for (let i = 0; i < 3; i++) r.move(`cl${i}`, (12 + i * 3) * wave(time, 1, i * 0.21), 0);
    r.camera(3 * wave(time, 1), 2 * wave(time, 2, 0.2), 0);
  },
  audio: { root: 'G3', scale: 'major', space: 0.35, layers: [{ type: 'breeze', gain: 0.35 }, { type: 'crowd', gain: 0.12 }, { type: 'pad', gain: 0.18, tone: 0.5 }], events: [{ type: 'coin', gain: 0.34, at: DROPS.map((d) => (d + FALL) % 1) }, { type: 'coin', gain: 0.16, at: TOSS - 0.012 }, { type: 'coin', gain: 0.4, at: TOSS + FLIGHT }, { type: 'creak', gain: 0.3, at: 0.52 }, { type: 'sigh', gain: 0.35, at: 0.6 }] },
});
