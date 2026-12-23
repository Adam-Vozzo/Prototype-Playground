/**
 * VI The Lovers. The angel opens wings and hands over them; light comes down through the cloud, and the two reach out for each other.
 * Kept from Smith's card: the great sun with its ring of rays, the angel in violet with red wings and a head of flames and
 * leaves, rosy cloud, the tree with the serpent and its fruit behind her, the tree of twelve flames behind him, the red
 * mountain between them; he looks at her, and she looks up. They are bare, as she drew them; her long hair and leaves from the two trees cover them.
 */
import { curve, facet, type Clay, type P2, type V3 } from '../../engine/clay';
import { hash, mix, noise } from '../../engine/color';
import { bump, defineScene, ease, held, keys, onCard, saw, wave } from '../../engine/kit';
import { coil, moveSerpent, SERPENT, serpent, type SerpentOpts } from '../../models/creatures';
import { drawnOn, facing as toward, inkOn } from '../../models/drawn';
import { faces, HERS, HIS, visage, type Features } from '../../models/visage';
import { cloud, ridge, tuft, turf } from '../../models/nature';
import { kite } from '../../models/places';
import { blend, carve, idle, level, person, reach, spot, strike, type Place, type Pose } from '../../models/people';
import { burnTree, flameTree, leaf, meadow, roundTree, SHAPE, spot as facing, tri } from '../../models/plants';
import { beatWings, wings } from '../../models/wings';

const LOOP = 12, DRAWINGS = 96, H = 341;
const on = (x: number, y: number, z: number): V3 => onCard(x, y, z, H);
const mix3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const LILAC = 0xb8aace, MAUVE = 0xa193bc, DUSK = 0x6b5989, DEEP = 0x443560, RAYS = 44;

// ---- the angel, risen out of the cloud to the hips
const ANGEL: Place = { at: on(0, 172, -96), scale: 2.24, seated: true };
const BLESS = reach(reach({ body: [-3, 0, 0], head: [9, 0, 0], handL: [0, -80, 10], handR: [0, 80, -10] } as Pose, ANGEL, 'handR', on(-86, 247, -84), { bend: [-0.5, -1, -0.2] }), ANGEL, 'handL', on(91, 252, -84), { bend: [0.5, -1, -0.2] });
/** Hands thrown up and open; the elbows stay under the mantle. */
const WIDE: Pose = { ...BLESS, head: [4, 0, 0], foreL: [BLESS.foreL![0] - 4, BLESS.foreL![1], BLESS.foreL![2] + 20], foreR: [BLESS.foreR![0] - 4, BLESS.foreR![1], BLESS.foreR![2] - 20], handL: [0, -80, 24], handR: [0, 80, -24] };

/** His robe, after the scan: long folds that run together into the cloud, and cloth bunched on his right shoulder that fans over the breast and slips under them on the other side. Each: line on the card, half its breadth, how far in front, the side in shadow, ticks of the pen where shadow meets light. */
const FOLDS: readonly (readonly ['long' | 'sweep' | 'flap', readonly P2[], number, number, 1 | -1, number])[] = [
  ['long', [[-69.6, 234.2], [-70.6, 221.2], [-68.6, 206.6], [-58.6, 192], [-42.6, 177.5], [-33.6, 167.7]], 6, 0, -1, 0],
  ['long', [[-59.1, 235.8], [-60.6, 221.2], [-58.1, 207.4], [-48.6, 193.7], [-32.6, 179.9], [-21.5, 168.6]], 7.4, 1, -1, 5],
  ['long', [[-50.1, 236.6], [-51.3, 222], [-47.8, 209.1], [-36.8, 195.3], [-19.5, 180.7], [-7.5, 168.6]], 4.4, 2, -1, 0],
  ['long', [[74.6, 230.1], [72.5, 218], [64.5, 203.4], [53.5, 191.2], [40.5, 179.1], [33.5, 167.7]], 6, 0, 1, 0],
  ['long', [[61.7, 234.2], [62.2, 219.6], [54.7, 205], [42.7, 192], [29.5, 179.9], [20.5, 167.7]], 7.6, 1, 1, 6],
  ['long', [[49.7, 235.8], [50.2, 221.2], [43.7, 206.6], [32.7, 193.7], [20.5, 181.5], [12.5, 168.6]], 4.2, 2, 1, 0],
  ['long', [[39.7, 236.6], [39.7, 222.8], [34.2, 209.1], [23.7, 196.1], [13.5, 183.9], [7.5, 172.6]], 6.8, 7.4, 1, 5],
  ['long', [[28.5, 237.4], [29, 225.2], [25.5, 212.3], [19.5, 200.1], [11.5, 185.6], [6.5, 172.6]], 4.6, 8.4, 1, 0],
  ['sweep', [[-37.1, 235], [-42.6, 223.6], [-43.1, 210.7], [-36.1, 196.1], [-22.5, 184.8], [-6.5, 177.5], [9.5, 175]], 4.6, 3.4, -1, 0],
  ['sweep', [[-30.1, 236.6], [-38.1, 225.2], [-39.1, 213.9], [-31.6, 201.8], [-17.5, 191.6], [-1.5, 186], [15.5, 185.6]], 6.4, 4.6, -1, 6],
  ['sweep', [[-22.5, 237.4], [-31.1, 226.9], [-31.6, 217.2], [-23.5, 207.4], [-10.5, 200.1], [4.5, 195.7], [19.5, 196.1]], 3.6, 5.8, -1, 0],
  ['flap', [[-15, 238.2], [-23.5, 229.3], [-25, 222], [-17.5, 215.1], [-4.5, 210.3], [9.5, 206.2], [24.5, 205]], 6.6, 7, -1, 5]];
/** Light, light, shadow, valley. And how broad each is along its way. */
const TONES = { long: [MAUVE, MAUVE, DUSK, DEEP], sweep: [MAUVE, MAUVE, DUSK, DEEP], flap: [LILAC, LILAC, DUSK, DEEP] };
const BREADTH = { long: (q: number) => 0.42 + 0.72 * Math.sin(Math.PI * Math.min(0.72, 0.1 + 0.9 * q)), sweep: (q: number) => 0.4 + 0.68 * Math.sin(Math.PI * Math.min(0.86, 0.95 * q)), flap: (q: number) => 0.55 + 0.55 * Math.sin(Math.PI * Math.min(0.8, q)) };
/** How far out his robe stands at x. */
const swell = (x: number) => -65 - 20 * (x / 75) ** 2;

// ---- faces
/** The angel's: seen straight on, light on one side, the lids lowered over the two below. */
const SERENE: Features = { head: HIS, skin: 0xf6cf9a, dim: 0xd39c80, brow: 0xa8602c, lips: 0xc06c5a, mouth: 0x84383a, half: true, shut: true };
const EVE_FACE: Features = { head: HERS, skin: 0xf4bf94, dim: 0xcf8d72, brow: 0xa8702e, lips: 0xd9816c, mouth: 0x8c3a40 }, ADAM_FACE: Features = { head: HIS, skin: 0xe8a878, dim: 0xb97558, brow: 0x7c4024, mouth: 0x7a3a34 };
/** The angel's hair, parted over the brow. */
const parted = (c: Clay): void => { c.mirror(() => c.tube([[-0.4, 16.6, 6], [2.6, 15.3, 6], [5.2, 12.2, 3.8], [6.1, 8.6, 0.8]], [1, 1.5, 1.4, 0.5], 0xd8622e, 0.6)); };

// ---- the two in the garden
const GROUND = 9, EVE: Place = { at: [-55, GROUND, 4], rot: [0, 14, 0], scale: 1.39, sex: 'woman' }, ADAM: Place = { at: [66, GROUND, 4], rot: [0, -14, 0], scale: 1.44 };
const eve = (u: number): Pose => { const p: Pose = { body: [-2, 2 + 8 * u, 0], head: [-23 + 21 * u, 26 + 34 * u, 3], legL: [0, 0, 0.6], legR: [0, 0, -0.4], footL: [0, 14, 0], footR: [0, -14, 0], handL: [0, -50, 0], handR: [0, 40, 0] }; return reach(reach(p, EVE, 'handR', mix3([-93, 88, 8], [-90, 90, 6], u), { bend: [-1, -0.4, -0.6] }), EVE, 'handL', mix3([-20, 103, 18], [-3, 111, 22], u), { bend: [0.2, -1, -0.5] }); };
const adam = (u: number): Pose => { const p: Pose = { body: [0, -2 - 8 * u, 0], head: [2 + 2 * u, -34 - 26 * u, 0], legL: [0, 0, 5], legR: [0, 0, -1], footL: [0, 24, -4], footR: [0, -10, 0], handL: [0, -40, 0], handR: [0, 50, 0] }; return reach(reach(p, ADAM, 'handL', mix3([101, 89, 8], [99, 90, 6], u), { bend: [1, -0.4, -0.6] }), ADAM, 'handR', mix3([32, 93, 16], [18, 108, 22], u), { bend: [-0.2, -1, -0.5] }); };
const [EVE0, EVE1, ADAM0, ADAM1] = [eve(0), eve(1), adam(0), adam(1)];

/** Bare as on the card: plain bodies in a calm outline and a few strokes, no more. Points of a stroke: degrees round from the side we see, height. */
const EVE_VIEW = toward(EVE0, EVE, 'body'), ADAM_VIEW = toward(ADAM0, ADAM, 'body');
const torso = (skin: number, rows: readonly (readonly number[])[], neck: number, view: number, strokes: readonly (readonly [number, ...P2[]])[]) => (c: Clay): void => {
  c.plate(rows, skin, { n: 10, turn: 18 }); c.plate([[28, neck, neck, 0, -0.8], [38, neck - 0.5, neck - 0.4, 0, -0.4]], skin, { n: 8 });
  for (const [w, ...p] of strokes) inkOn(c, 8.6, mix(skin, 0x7a3a34, 0.45), w, ...p.map(([a, y]): P2 => [view + a, y]));
};
const HER_BODY = torso(EVE_FACE.skin, [[-6, 8.4, 6.8], [2, 6.3, 5.6], [9, 6.6, 5.9], [19, 9, 6.6, 0, 0.4], [27, 9.7, 5.8, 0, -0.2], [31.4, 7.2, 4.9, 0, -0.6], [34, 3.7, 3.9, 0, -0.6]], 3.2, EVE_VIEW, [[0.42, [-9, 30.6], [-20, 29.9], [-32, 30.4]], [0.42, [9, 30.6], [20, 29.9], [32, 30.4]]]);
const HIS_BODY = torso(ADAM_FACE.skin, [[-6, 8.8, 6.8], [2, 7.6, 5.8], [9, 8.4, 6.2], [19, 10.4, 7.1, 0, 0.5], [27, 10.8, 6, 0, -0.2], [31.4, 7.8, 5.2, 0, -0.6], [34, 4, 4.1, 0, -0.6]], 3.7, ADAM_VIEW, [[0.5, [-34, 17.6], [-22, 16.2], [-10, 17]], [0.5, [34, 17.6], [22, 16.2], [10, 17]], [0.4, [0, 13], [0, 9], [0, 6]], [0.45, [-12, 30], [-24, 29.4], [-36, 30]], [0.45, [12, 30], [24, 29.4], [36, 30]]]);

const GOLD = 0xe8b04c, HONEY = 0xb0762e, FLAX = 0xf4cd72;
/**
 * A fall of loose hair: `rows` of points go down it, each from one edge to the other; `cuts` part it into locks, which end in points
 * `tips` below the last row. All of it ripples to one side and the other. `mid` = the middle it lies round, `light` = the lock with the light on it.
 */
const fall = (c: Clay, rows: readonly (readonly V3[])[], cuts: readonly number[], tips: readonly number[], o: { mid: (y: number) => V3; phase: number; light: number; amp?: number; beat?: number; from?: number }): void => {
  const { mid, phase, light, amp = 0.8, beat = 5.6, from = 0.1 } = o, N = rows.length - 1, sway = (v: number) => amp * Math.min(1, v * 2.2) * Math.sin(v * beat * 1.6 + phase);
  const flat = (u: number, v: number): V3 => { const q = curve(rows.map((r) => curve(r, Math.max(0, Math.min(1, u)) * (r.length - 1))), Math.min(1, v) * N), far = Math.max(0, v - 1); return [q[0] + sway(v), q[1] - far * 20, q[2]]; };
  const lie = (u: number, v: number, over: number): V3 => { const q = flat(u, v), m = mid(q[1]), d: V3 = [(q[0] - m[0]) * 0.8, q[1] - m[1], q[2] - m[2]], l = Math.hypot(...d) || 1; return [q[0] + (over * d[0]) / l, q[1] + (over * d[1]) / l, q[2] + (over * d[2]) / l]; };
  const swell = (u: number) => { const i = Math.max(0, cuts.findIndex((_, j) => u <= cuts[j + 1] + 1e-6)); return Math.sin(Math.PI * Math.max(0, Math.min(1, (u - cuts[i]) / (cuts[i + 1] - cuts[i])))); };
  const n = cuts.length - 1, U = cuts.slice(1).flatMap((b, i) => [0, 0.22, 0.5, 0.78].map((k) => cuts[i] + (b - cuts[i]) * k)).concat(1);
  c.sheet(Object.assign(facet((u, v) => { const x = Math.min(n * 4 - 1e-6, u * n * 4), i = Math.floor(x), w = U[i] + (U[i + 1] - U[i]) * (x - i), k = swell(w), q = lie(w, v, 0.1 + 0.9 * k ** 0.7); return [q[0], q[1] + (v > 0.98 ? 4 * (1 - k) : 0), q[2]]; }, n * 4, 12), { exact: true }), 1, GOLD);
  for (let i = 0; i < n; i++) {
    const m = (cuts[i] + cuts[i + 1]) / 2, e = flat(cuts[i], 0.9), f = flat(cuts[i + 1], 0.9), w = Math.hypot(e[0] - f[0], e[2] - f[2]) * 0.5, end = 1 + tips[i] / 20;
    c.tube([0.7, 0.86, 1, 1 + (end - 1) * 0.55, end].map((v) => lie(m + (0.5 - m) * 0.12 * (v - 0.7), v, 0.35)), [w * 0.7, w * 0.92, w * 0.74, w * 0.4, 0.1], GOLD, 0.55);
  }
  // Long strands drawn in the valleys between the locks, and one band of light.
  const line = (u: number, v0: number, v1: number, w: number, col: number, over: number): void => { c.sheet(Object.assign((q: number, v: number): V3 => { const t = v0 + (v1 - v0) * v, a = lie(u, t, over), r = (q - 0.5) * w * (0.45 + 0.55 * Math.sin(Math.PI * v)), b = lie(u + 0.02, t, over), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; return [a[0] + (r * (b[0] - a[0])) / l, a[1] + (r * (b[1] - a[1])) / l, a[2] + (r * (b[2] - a[2])) / l]; }, { grid: [1, 14] as const, exact: true }), 0.3, col); };
  for (let i = 1; i < n; i++) line(cuts[i], from + 0.07 * (i % 3), 1.02 - 0.09 * ((i * 2) % 3), 0.9, HONEY, 1.05);
  line((cuts[light] * 0.6 + cuts[light + 1] * 0.4), from + 0.08, 0.86, 1.3, FLAX, 1.75);
};
/** Eve's hair on her head: parted, swept back from the face behind the ears, so that neck and shoulders stay free. */
const herHair = (c: Clay): void => {
  carve(c, [[4.8, 15.4], [5.8, 15], [4.8, 17.4], [0.6, 18.8], [-5, 17.4], [-8, 13], [-8.2, 5], [-7, -3], [-4.4, -3], [-3, 3], [-0.6, 8.4], [2.2, 12.8]], [[0, 18.8], [3.4, 18], [5.6, 15.6], [6.3, 12], [6.2, 5], [4.6, -3], [0, -3]], [[0, 7.6], [3, 7.1], [4.9, 5], [6.3, 1.6], [6.4, -3], [5.2, -6.6], [2.6, -8.2], [0, -8.4]], GOLD);
  for (const s of [1, -1]) fall(c, ([
    [[0, 16.2, 5.4], [0, 18.9, 2.2], [0, 19, -2.6], [0, 16.8, -7]],
    [[3.4, 15.4, 5.2], [4.4, 16.8, 1.8], [4.2, 16.6, -3], [1.6, 15, -8]],
    [[5.9, 12, 3.2], [6.6, 12, 0], [6.4, 11.6, -4], [1.2, 11, -8.8]],
    [[6.3, 7.8, 0.4], [6.7, 7.2, -2.2], [6.2, 6.8, -5.4], [0.2, 6.6, -9]],
    [[5.6, 3.2, -2.4], [6, 2.4, -4.4], [5.2, 2.2, -6.8], [-0.4, 2, -8.8]],
    [[4.4, -0.6, -4], [4.8, -1.6, -5.6], [4, -2, -7.4], [-0.6, -2, -8.4]]] as V3[][]).map((r) => r.map(([x, y, z]): V3 => [s * x, y, z])), [0, 0.24, 0.5, 0.78, 1], [3.4, 5.6, 4.2, 6.2], { mid: () => [0, 9, -1], phase: s > 0 ? 0.6 : 2.4, light: s > 0 ? 2 : 1, amp: 0.45, beat: 6, from: 0.16 });
};
/** What falls below her neck stays with the body, so that no movement uncovers her: a heavy fall down each side of the breast, and the rest loose down her back. */
const tresses = (c: Clay): void => {
  const FRONT: V3[][] = [
    [[3, 37.4, -3], [3.4, 37.2, -3.8], [3.8, 36.8, -4.6], [4, 36.2, -5.4]],
    [[3.5, 35.2, -0.6], [4.4, 34.5, -0.8], [5.4, 33.8, -1], [6.2, 33, -1.2]],
    [[2.9, 31, 4.7], [4.2, 30.8, 4.5], [5.6, 30.2, 3.6], [6.8, 29.6, 2.2]],
    [[2.2, 26.4, 6.9], [4.2, 26.2, 6.7], [6.4, 25.6, 5.3], [8, 25.2, 2.6]],
    [[1.9, 21, 7.4], [4.1, 20.8, 7.3], [6.6, 20.4, 5.7], [8.5, 20.4, 1.6]],
    [[1.9, 15.4, 7.5], [4, 15, 7.3], [6.4, 14.8, 5.8], [8.4, 15, 1.7]],
    [[2.2, 11.8, 7.4], [4, 11, 7.2], [6.2, 11, 5.8], [8, 11.6, 2.3]]];
  for (const s of [1, -1]) fall(c, FRONT.map((r) => r.map(([x, y, z]): V3 => [s * x, y, z])), s > 0 ? [0, 0.34, 0.68, 1] : [0, 0.3, 0.62, 1], s > 0 ? [4.2, 8, 5.4] : [7.6, 3.4, 6.2], { mid: (y) => [0, Math.min(y, 29), 0], phase: s > 0 ? 3.3 : 2.7, light: s > 0 ? 0 : 1, amp: 0.8, beat: 7.2 });
  fall(c, ([
    [[-4, 38, -2.6], [-2.4, 38, -4.4], [0, 38, -5.2]], [[-5.2, 33.4, -4], [-2.8, 33.4, -5.6], [0, 33.4, -6.2]], [[-6.4, 28, -5.6], [-3.4, 28, -7], [0, 28, -7.4]],
    [[-7, 21, -6], [-3.6, 21, -7.6], [0, 21, -8]], [[-6.2, 14.4, -5.8], [-3.2, 13.4, -7.4], [0, 13.8, -7.8]]] as V3[][]).map((r) => [...r, ...r.slice(0, 2).reverse().map(([x, y, z]): V3 => [-x, y, z])]), [0, 0.16, 0.36, 0.52, 0.7, 0.86, 1], [3.6, 7.6, 5, 9, 6, 2.6], { mid: (y) => [0, y, 0], phase: 1.4, light: 3, amp: 1.2, beat: 7 });
};
/** Bare legs, slimmer than under cloth: a knee, a calf. */
const legs = (n: string, skin: number, w: number): Record<string, (c: Clay) => void> => Object.fromEntries((['L', 'R'] as const).flatMap((s) => [
  [`${n}.leg${s}.s`, (c: Clay) => { c.plate([[-30.4, 3 * w, 3.3 * w, 0, 0.3], [-26, 3.5 * w, 3.8 * w, 0, 0.4], [-16, 4.5 * w, 4.9 * w, 0, 0.4], [-5, 5.6 * w, 6 * w], [3, 5.1 * w, 5.6 * w]], skin, { n: 9 }); }],
  [`${n}.shin${s}.s`, (c: Clay) => { c.plate([[-29, 1.8 * w, 2.2 * w], [-20, 2.4 * w, 2.9 * w, 0, -0.5], [-9, 3.7 * w, 4.1 * w, (s === 'L' ? 0.3 : -0.3) * w, -0.9], [-2, 3.1 * w, 3.4 * w], [2.2, 2.9 * w, 3.1 * w, 0, 0.3]], skin, { n: 9 }); }]]));
/**
 * Leaves from their trees round the hips, as they grow: a twig lies slantwise round them, low on the side `side`, and along it leaves of all
 * sizes point every way; a longer sprig hangs at that hip. A dark core under them closes every gap, underneath too. `r` = half its breadth and depth.
 */
interface Spray { r: P2; side: 1 | -1; broad: number; size: number; greens: readonly number[]; dark: number; bark: number; seed: number }
const spray = ({ r, side, broad, size, greens, dark, bark, seed }: Spray, gift: (c: Clay, on: (a: number, y: number, out: number) => V3) => void) => (c: Clay): void => {
  const RAD = Math.PI / 180, slant = 13, top = (a: number) => 2 - side * r[0] * Math.tan(slant * RAD) * Math.sin(a * RAD), on = (a: number, y: number, out: number): V3 => [Math.sin(a * RAD) * (r[0] + out), y, Math.cos(a * RAD) * (r[1] + out)];
  c.at([0, 0, 0], [0, 0, -side * 9], () => c.plate([[-8.6, r[0] * 1.04, r[1] * 1.02], [-3, r[0] * 1.07, r[1] * 1.06], [0.6, r[0] * 1.02, r[1] * 1.03], [3.2, r[0] * 0.86, r[1] * 0.94]], dark, { n: 14 }));
  c.plate([[-12.4, 2.6, r[1] * 0.74], [-9, 5, r[1] * 0.92], [-4, 7.6, r[1]], [-0.6, 8.2, r[1] * 0.96]], dark, { n: 10 });
  // A leaf at `a` degrees round from the front and height y, that points `turn` degrees away from straight down.
  let n = 0;
  const grow = (a: number, y: number, turn: number, s: number, out = 0): void => {
    const X = Math.sin(a * RAD), Z = Math.cos(a * RAD), d = Math.cos(turn * RAD), l = Math.sin(turn * RAD), up = 0.2 + 0.1 * (n % 3);
    leaf(c, facing(on(a, y, out), [X * up + Z * l, -d, Z * up - X * l], [X, 0.24 * d, Z]), SHAPE.leaf, size * s, greens[Math.floor(hash(n++, seed) * greens.length)], { wide: broad * (0.86 + 0.28 * hash(n, 5, seed)), fold: 0.18, droop: 0.08, line: 0.45, edge: dark });
  };
  // Low in front and behind, then the thick of it, then small ones that stand off the twig.
  for (const b of [0, 180]) for (const [a, y, turn, s] of [[21, -5, -20, 1.16], [-3, -6.2, 8, 0.98], [-25, -4.2, 32, 1.06], [40, -2.4, -54, 0.84], [-44, -1.4, 50, 0.78], [6, -1.6, -30, 0.8]]) grow(b + a, y, turn, s, 0.6 + 0.2 * (n % 4));
  for (const [a, y, turn, s] of [[62, -3.6, -16, 1.04], [84, -2.4, 28, 0.9], [112, -3.4, -10, 1.08], [138, -4.4, 26, 1], [-66, -3.2, 20, 1.02], [-92, -3.8, -14, 0.94], [-116, -2.8, 12, 1.06], [-140, -4.6, -24, 0.98]]) grow(a, y, turn, s, 1.2);
  for (let i = 0; i < 13; i++) { const a = ((i + 0.5 * (hash(i, 1, seed) - 0.5)) * 360) / 13; grow(a, top(a) - 0.4 - 1.6 * hash(i, 2, seed), (i & 1 ? 1 : -1) * (14 + 52 * hash(i, 3, seed)), 0.68 + 0.6 * hash(i, 4, seed), 1.5 + 0.4 * (i & 1)); }
  for (const [a, turn, s] of [[-64, 128, 0.6], [-14, -112, 0.7], [27, 146, 0.52], [96, -130, 0.62], [158, 118, 0.7], [214, -140, 0.56], [262, 120, 0.6]]) grow(a, top(a) + 0.3, turn, s, 0.6);
  // The twig goes once round, and its ends cross.
  const twig = (from: number, to: number, w: number, lift: number) => c.tube(Array.from({ length: 21 }, (_, i): V3 => { const t = i / 20, a = from + (to - from) * t, end = Math.max(0, t - 0.86) * 24; return on(a, top(a) + 0.5 * Math.sin(a * 0.07 + seed) + lift * t + end * 0.8, 0.7 + end * 0.5); }), [w, w, w, w * 0.8, w * 0.4], bark);
  twig(side * 78, side * -330, 0.62, 1.4);
  // The sprig: a thin stem over the thigh, leaves by turns on either side of it, and one at its end.
  for (const [a, len, k] of [[20, 18, 6], [60, 12, 4]]) {
    const A = side * a, y0 = top(A), P = (t: number): V3 => on(A + side * 9 * Math.sin(t * 2.6), y0 - len * t, 1 + 1.6 * Math.sin(t * 2.2));
    c.tube([0, 0.25, 0.5, 0.75, 1].map(P), [0.5, 0.46, 0.4, 0.34, 0.26], bark);
    for (let i = 1; i < k; i++) { const t = i / k; grow(A + side * 9 * Math.sin(t * 2.6), y0 - len * t, (i & 1 ? 1 : -1) * (74 - 26 * t), 0.72 - 0.2 * t, 1.3 + 1.6 * Math.sin(t * 2.2)); }
    grow(A + side * 9 * Math.sin(2.6), y0 - len + 0.6, side * 6, 0.62, 1 + 1.6 * Math.sin(2.2));
  }
  gift(c, on);
};
/** What her tree and his tree gave them: a small fruit, and a small flame in its cup of leaves. */
const fruit = (c: Clay, on: (a: number, y: number, out: number) => V3): void => { const [x, y, z] = on(-34, 1.2, 2.2); c.ball(x, y, z, 2.3, (_, v) => (v < y - 0.7 ? 0xd06a2a : 0xf08a3c)); c.tube([[x, y + 1.8, z], [x + 0.5, y + 3.6, z - 0.8]], [0.4, 0.3], 0x6b4630); };
const ember = (c: Clay, on: (a: number, y: number, out: number) => V3): void => {
  const TONGUE: P2[] = [[-0.16, 0], [-0.38, 0.16], [-0.36, 0.54], [-0.18, 0.4], [-0.08, 0.72], [0.06, 1], [0.12, 0.6], [0.2, 0.42], [0.36, 0.7], [0.37, 0.2], [0.16, 0]], o = on(32, 1.4, 1.9), X = Math.sin(0.56), Z = Math.cos(0.56);
  c.at(o, [0, 32, 0], () => { for (const [h, d, col] of [[7.6, 0.4, 0xd83c2a], [5, 0.8, 0xf68b2c], [2.8, 1.1, 0xffe07a]]) c.prism(TONGUE.map(([x, y]): P2 => [x * h, y * h]), 'z', -d, d, col); });
  for (const t of [1, -1]) leaf(c, facing([o[0] + X * 1.2, o[1] - 0.6, o[2] + Z * 1.2], [t * Z, 0.55, -t * X], [X, 0, Z]), SHAPE.leaf, 4.2, 0x41653c, { wide: 1.1, fold: 0.1, line: 0.4, edge: 0x26402f });
};

/** They stand on the brow of a hill; behind it the land falls to a valley. */
const height = (x: number, z: number): number => {
  const back = ease(Math.max(0, Math.min(1, (-46 - z + 10 * Math.sin(x / 40)) / 110))), front = ease(Math.max(0, Math.min(1, (z - 24) / 90)));
  return GROUND - 78 * back - 12 * front + (1 - back) * (3 * Math.sin(x / 23 + 1.2) * Math.sin(z / 19) + 5 * noise(x / 40, z / 40) - 2);
};
const TREE: V3 = [-93, GROUND - 3, -44];
const SNAKE: SerpentOpts = { path: [...coil({ y0: 20, y1: 118, turns: 2.25, r: [9, 8.5], phase: 200, x: TREE[0], z: TREE[2] }), [-90, 134, -20], [-104, 146, -8], [-104, 163, -4], [-93, 170, 0], [-82, 164, 4]], r: 3, joints: 34, colors: SERPENT.green };

export default defineScene({
  loop: LOOP,
  build(k) {
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.2, 0xd6ecee], [0.03, 0xbfe2ea], [0.16, 0x93cde0], [0.5, 0x6db4d4], [1, 0x4a94c2]] });
    k.light({ dir: [-0.3, 0.72, 0.62], tones: 'day', ink: 0.6, area: { r: 230, at: [0, 150, 0] }, fog: { color: 0xc3e0ea, near: 700, far: 2400, max: 0.5 } });
    k.world({ eye: [0, 118, 560], at: [0, 172, 0], fit: [262, 346], yaw: 40, pitch: [-8, 34] });

    // The sun fills the top of heaven: a disc, a ring of air, and rays of two lengths.
    const Z = -900, F = 1 - Z / 760, R = 61 * F;
    k.pivot('sun', { at: on(0, 330, Z) });
    k.clay('disc', { parent: 'sun', group: 'sun', res: 0.1, ink: false, shadow: false }, (c) => c.glow(1, () => {
      const at = (r: number, a: number, z: number): V3 => [Math.sin(a) * r, Math.cos(a) * r, z], N = 72;
      for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, b = ((i + 1) / N) * Math.PI * 2, m = (a + b) / 2; tri(c, at(0, 0, 6), at(R, a, 6), at(R, b, 6), 0xfdf2b0); kite(c, at(R * 1.0, a, 0), at(R * 1.0, b, 0), at(R * 1.9, a, 0), at(R * 1.9, b, 0), 0xf2cb50); tri(c, at(R * 1.9, a, 0), at(R * (1.98 + 0.1 * (i & 1)), m, 0), at(R * 1.9, b, 0), 0xf2cb50); }
    }));
    for (const j of [0, 1]) k.clay(`rays${j}`, { parent: 'sun', group: 'sun', at: [0, 0, 3 + j], res: 0.1, ink: false, shadow: false }, (c) => c.glow(1, () => {
      const len = j ? 2.2 : 2.8, col = j ? 0xf9dd78 : 0xfbe894;
      for (let i = j; i < RAYS; i += 2) { const a = (i / RAYS) * Math.PI * 2, w = (Math.PI / RAYS) * 0.62, q = (r: number, b: number): V3 => [Math.sin(b) * r, Math.cos(b) * r, 0]; kite(c, q(R * 1.1, a - w), q(R * 1.1, a + w), q(R * len, a - w), q(R * len, a + w), col); tri(c, q(R * len, a - w), q(R * (len + 0.18), a), q(R * len, a + w), col); }
    }));

    // Far below, the red mountain and its valley.
    const grass = turf([0xa6bd58, 0x86a148, 0x68863f], { size: 40 }), low = turf([0x9cc08a, 0x86ae80, 0x74a07c], { size: 90 });
    k.land({ rect: [-1200, -1000, 1200, 560], cell: 18, height, color: (x, z, h) => (h < -30 ? low(x, z, h) : noise(x / 34, z / 6 + 40) > 0.66 && z > -40 && z < 60 ? 0x8a6a42 : grass(x, z, h)) });
    const top = on(-10, 85, -430), foot = -70, tall = top[1] - foot;
    k.clay('mountain', { at: [top[0], foot, -430], group: 'mountain', res: 0.42, soft: 0.4, back: false, shadow: false }, (c) => c.plate([[0, 176, 90], [tall * 0.16, 128, 70], [tall * 0.4, 78, 46], [tall * 0.68, 40, 26], [tall * 0.9, 17, 12], [tall, 7, 6]], (x, y, z) => {
      const hatch = Math.abs(((x * 0.8 + y * 1.3 + 6 * noise(x / 20, y / 20)) / 15) % 1) < 0.16 && noise(x / 30, y / 18 + 9) > 0.44; return y > tall * (0.8 + 0.1 * Math.sin(x / 5 + z)) ? 0xec7a66 : hatch ? 0x9a3350 : 0xc64a5c;
    }, { n: 11, turn: 9 }));
    ridge(k, 'red0', { at: [-330, foot - 4, -560], w: 620, h: 92, d: 100, kind: 'fells', peaks: 4, seed: 3, colors: [0xb85a70, 0x9a4a68] }); ridge(k, 'red1', { at: [330, foot - 4, -540], w: 620, h: 84, d: 100, kind: 'fells', peaks: 4, seed: 8, colors: [0xb85a70, 0x9a4a68] });
    ridge(k, 'far', { at: [0, foot - 4, -900], w: 2400, h: 128, d: 120, peaks: 13, seed: 5, colors: [0xa78ab4, 0x8a78a8] });
    for (const [i, [x, y, z, w]] of [[-190, -44, -330, 300], [210, -50, -350, 320], [20, -56, -300, 260]].entries()) cloud(k, `mist${i}`, { at: [x, y, z], w, h: 20, kind: 'wisp', res: 0.3, seed: 5 + i, colors: [0xe6f0ee, 0xcfe0e4, 0xb8d0da] });

    // The angel: arms bare to the elbow, a great mantle over them that falls into the cloud.
    person(drawnOn(k, { 'a.face': visage(SERENE), '+a.hair': parted }, { 'a.face': { turn: -0.7, shadow: false } }), 'a', BLESS, { ...ANGEL, skin: 0xf6cf9a, face: { mood: 'sleep', brow: 0xa8602c, lips: 0xc4604c }, hair: { style: 'bun', color: 0xd8622e }, top: { color: DUSK, sleeve: MAUVE, sleeves: 'rolled', neck: 'round' }, hands: { L: 'open', R: 'open' }, legs: { shoe: 'none' } });
    for (const n of k.data.nodes) if (/^a\.(leg|shin|foot|hips)/.test(n.name)) n.mesh = -1;
    const PLEATS = 30, mantle = (dark: number, light: number) => (u: number, v: number, side: 1 | -1): number => (side > 0 ? 0x4c3d68 : v < 0.05 ? 0xb6a8c8 : (u * PLEATS) % 1 < 0.5 ? light : dark);
    k.clay('mantle', { parent: 'a.body', group: 'a.mantle', res: 1.1, turn: 0.3, shadow: false }, (c) => c.sheet(facet((u, v) => {
      const i = Math.round(u * PLEATS), a = (i / PLEATS) * Math.PI * 2, sx = Math.sin(a), sz = Math.cos(a), wide = 33 - 7 * v, X = Math.sign(sx) * Math.abs(sx) ** 0.8, ridge = 33.6 - 1.2 * Math.abs(X) - 6.6 * Math.abs(X) ** 2.4, deep = 2.4 + 6 * Math.sin(Math.min(1, v * 2.2) * 1.57) - 0.4 * v, fold = (i & 1 ? 1 : -1) * 2.1 * Math.min(1, v * 3) * (0.6 + 0.4 * Math.sin(i * 1.9));
      // The folds start at the shoulders and run together toward the hips.
      return [X * wide + fold * 0.5, ridge * (1 - v) - 9 * v - 3 * Math.max(0, sz) * Math.sin(Math.PI * v) * (1 - Math.abs(X)), sz * deep + fold + (sz < 0 ? 3 : 0)];
    }, PLEATS, 5), 1.1, mantle(DEEP, 0x524270)));
    // Over it the folds, each a long soft roll in flat planes, and the smooth cloth of the breast between them.
    const hips = spot(BLESS, ANGEL, 'body'), local = (x: number, y: number, z: number): V3 => { const q = on(x, y, z); return [(q[0] - hips[0]) / ANGEL.scale!, (q[1] - hips[1]) / ANGEL.scale!, (q[2] - hips[2]) / ANGEL.scale!]; };
    k.pivot('robe', { parent: 'a.body', rot: level('a', BLESS, ANGEL, 'body').rot, group: 'a.robe' });
    k.clay('folds', { parent: 'robe', group: 'a.robe', res: 1, turn: 0.2, shadow: false }, (c) => {
      const S = [-1, -0.3, 0.34, 0.8, 1], n = 12;
      for (const [kind, line, wide, layer, dark, ticks] of FOLDS) {
        const P = line.map(([x, y]): V3 => [x, y, 0]), end = P.length - 1, long = kind === 'long', tones = TONES[kind];
        // Gathered at the shoulder, broad in the middle; the flat side catches the light, the steep one lies in shadow. Down in the cloud it falls back.
        const plane = facet((u, q): V3 => {
          const e = S[Math.round(u * 4)], m = curve(P, q * end), a = curve(P, Math.max(0, q - 0.03) * end), b = curve(P, Math.min(1, q + 0.03) * end), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = wide * dark * e * BREADTH[kind](q);
          const x = m[0] - (w * (b[1] - a[1])) / l, y = m[1] + (w * (b[0] - a[0])) / l, up = e < 0.34 ? 1 - ((0.34 - e) / 1.34) ** 2 : 1 - ((e - 0.34) / 0.66) ** 1.4;
          return local(x, y, swell(x) + 1.5 * layer + 0.42 * wide * up - (long ? 13 * Math.max(0, 1 - q / 0.12) ** 2 + 11 * ease(Math.max(0, Math.min(1, (192 - y) / 14))) : 0));
        }, 4, n);
        c.sheet(Object.assign(plane, { exact: true }), 0.8, (u, q) => tones[Math.max(!long && q > 0.88 ? 2 : 0, Math.min(3, Math.floor(u * 4)))]);
        // Ticks that bite from the shadow into the light, in one group, no two alike.
        for (let i = 0; i < ticks; i++) {
          const q = 0.24 + (0.44 * (i + 0.6 * hash(i, layer, wide))) / ticks, far = 0.42 - 0.34 * hash(i, layer, 2), h = 0.011 + 0.006 * hash(i, wide), at = (u: number, v: number): V3 => { const p = plane(0.56 + (far - 0.56) * v, q + 0.012 * v + (u - 0.5) * h * (1.6 - 1.1 * v)); return [p[0], p[1], p[2] + 0.5]; };
          c.sheet(Object.assign(at, { grid: [1, 3] as const, exact: true }), 0.3, tones[2]);
        }
      }
    });
    k.clay('breast', { parent: 'robe', group: 'a.robe', res: 1, turn: 0.2, shadow: false }, (c) => {
      const ROWS = [[[-13, 238], [-6.4, 233.6], [2, 232], [11, 233.6], [22, 238.6]], [[-25, 224], [-10, 222], [2, 221], [14, 222], [36, 225]], [[-26, 207], [-10, 206], [2, 206], [13, 206], [35, 208]]], at = (u: number, v: number, over = 0): V3 => { const m = curve(ROWS.map((r) => curve(r.map(([x, y]): V3 => [x, y, 0]), u * 4)), v * 2); return local(m[0], m[1], swell(m[0]) - 4 + 4 * v - 0.006 * (m[0] - 2) ** 2 + over); };
      c.sheet(Object.assign((u: number, v: number): V3 => at(u, v), { grid: [6, 4] as const, exact: true }), 0.8, 0x9c8eb7);
      // What lies in the dark between the folds.
      c.sheet(Object.assign((u: number, v: number): V3 => local(-32 + 64 * u, 207 - 26 * v, -66 - 12 * v), { grid: [1, 1] as const, exact: true }), 0.8, DEEP);
      // The hem of the neck, and a few creases that hang from it.
      c.sheet(Object.assign((u: number, v: number): V3 => at(u, 0.13 * v, 0.9), { grid: [10, 1] as const, exact: true }), 0.4, DUSK);
      for (const [u, b, w] of [[0.27, 0.34, 0.035], [0.36, 0.24, 0.025], [0.64, 0.26, 0.025], [0.74, 0.42, 0.035]] as const) c.sheet(Object.assign((q: number, v: number): V3 => at(u + (q - 0.5) * w * (1.3 - v), 0.1 + (b - 0.1) * v, 1.1), { grid: [1, 3] as const, exact: true }), 0.3, DUSK);
    });
    wings(k, 'w', { parent: 'a.body', at: [0, 27, -8], span: 226, fold: 0.42, colors: 'crimson', group: 'w', shadow: false });
    // A head of flames and leaves that sweep upward, in two sets that flicker by turns.
    for (let j = 0; j < 2; j++) k.clay(`flames${j}`, { parent: 'a.skull', group: 'a.flames', res: 2.4, soft: 0.5, turn: -0.4, shadow: false }, (c: Clay) => {
      for (let i = j; i < 13; i += 2) {
        const u = i / 6 - 1, a = u * 2.05, S = Math.sin(a), C = Math.cos(a), l = [8, 11, 9, 13, 10.5, 15, 12, 14, 10, 13.5, 9.5, 11, 7.5][i], green = i % 3 === 1, base: V3 = [S * 5.6, 10.6 + C * 6, i & 1 ? -1.4 : 1.6];
        const lean = (q: number): V3 => { const x = S * (1 - 0.25 * q), y = C * 0.9 + 0.35 + 0.5 * q, m = Math.hypot(x, y); return [x / m, y / m, i & 1 ? -0.15 : 0.12]; };
        leaf(c, facing(base, lean(0), [0, 0, 1]), SHAPE.oak, l, green ? 0x7fae6c : 0xe2502c, { wide: 1.15, fold: 0.22, line: 0.55, edge: green ? 0x3f7050 : 0x9a2a2c });
        leaf(c, facing([base[0], base[1], base[2] + 0.9], lean(0.4), [0, 0, 1]), SHAPE.leaf, l * 0.66, green ? 0xa9cc84 : 0xf58a3c, { wide: 0.95, fold: 0.1 });
        if (!green) leaf(c, facing([base[0], base[1], base[2] + 1.6], lean(0.6), [0, 0, 1]), SHAPE.leaf, l * 0.38, 0xfdd06a, { wide: 0.9, fold: 0 });
      }
    });

    // Rosy cloud, billow before billow; the angel's robe goes down into it.
    const ROSE = [0xf7f0ee, 0xdcc6d2, 0xc9788c] as const;
    cloud(k, 'c0', { at: on(-6, 150, -70), w: 150, h: 62, kind: 'heap', base: 'round', layers: 3, curls: 6, seed: 4, colors: ROSE }); cloud(k, 'c1', { at: on(-4, 122, -52), w: 96, h: 58, kind: 'heap', base: 'round', layers: 2, curls: 5, seed: 9, colors: ROSE });
    cloud(k, 'c2', { at: on(11, 103, -46), w: 36, h: 24, kind: 'heap', base: 'round', layers: 1, curls: 2, seed: 2, colors: ROSE }); cloud(k, 'c3', { at: on(-66, 160, -84), w: 80, h: 34, kind: 'heap', base: 'round', layers: 2, curls: 3, seed: 7, colors: ROSE }); cloud(k, 'c4', { at: on(62, 162, -84), w: 80, h: 34, kind: 'heap', base: 'round', layers: 2, curls: 3, seed: 12, colors: ROSE });

    // Two trees.
    roundTree(k, 'apple', { at: TREE, h: 204, w: 70, trunk: 0.66, seed: 5, fruit: [7, 0xf08a3c, 7], greens: [0x86ab4a, 0x5f8a40, 0x44693c, 0x263c30] }); serpent(k, 'snake', SNAKE);
    flameTree(k, 'fire', { at: [101, GROUND - 3, -42], rot: [0, 180, 0], h: 230, w: 72, size: 21, seed: 3, bark: 0x5a4636 });

    person(drawnOn(k, { 'e.body.s': HER_BODY, 'e.hair': herHair, ...legs('e', EVE_FACE.skin, 0.9), ...faces('e', EVE_FACE) }, { 'e.face': { turn: -0.25 }, 'e.blink': { turn: -0.25 }, 'e.hair': { res: 2.2, turn: -0.35, shadow: false } }), 'e', EVE0, { ...EVE, skin: EVE_FACE.skin, face: { mood: 'calm', gaze: true }, hair: { style: 'long', color: GOLD }, hands: { L: 'open', R: 'open' }, legs: { shoe: 'bare' } });
    k.clay('tress', { parent: 'e.body', group: 'e.hair', res: 1.8, turn: 0, shadow: false }, tresses); k.clay('spray', { parent: 'e.hips', group: 'spray', res: 1.4, turn: 0.2, shadow: false }, spray({ r: [10.4, 7.6], side: 1, broad: 1.25, size: 8, greens: [0x86ab4a, 0x6d9644, 0x55803e, 0x9abb58], dark: 0x2c4632, bark: 0x8a5c3c, seed: 3 }, fruit));
    person(drawnOn(k, { 'm.body.s': HIS_BODY, ...legs('m', ADAM_FACE.skin, 1), ...faces('m', ADAM_FACE) }, { 'm.body.s': { res: 3 } }), 'm', ADAM0, { ...ADAM, skin: ADAM_FACE.skin, face: { mood: 'calm', gaze: true }, hair: { style: 'curls', color: 0xb0592c }, hands: { L: 'open', R: 'open' }, legs: { shoe: 'bare' } });
    k.clay('sprig', { parent: 'm.hips', group: 'sprig', res: 1.4, turn: 0.2, shadow: false }, spray({ r: [11.1, 7.9], side: -1, broad: 0.95, size: 9, greens: [0x6d8f48, 0x567a42, 0x41653c, 0x7fa052], dark: 0x26402f, bark: 0x5a4636, seed: 8 }, ember));

    // The garden goes on to both sides.
    for (const [i, [x, z, s, m]] of [[-236, -30, 0.86, 1], [250, -36, 0.9, 0], [-350, -20, 1, 0], [372, -10, 0.95, 1], [-470, 60, 0.9, 1], [500, 70, 0.95, 0]].entries()) { if (m) k.again(`apple${i}`, 'apple', { at: [x, height(x, z) - 4, z], scale: s, rot: [0, 40 * i, 0] }); else roundTree(k, `tree${i}`, { at: [x, height(x, z) - 4, z], h: 176 * s, w: 92 * s, seed: 20 + i, greens: [0x9cb84e, 0x74974a, 0x527443, 0x2f4a34] }); }
    meadow(k, 'flowers', { rect: [-330, 14, 330, 210], n: 34, blades: 90, size: 9, colors: [0xf6f1e4, 0xe8584a, 0xf4cc58, 0xc98ad0], ground: height, keep: (x, z) => z > 36 || Math.abs(x) > 110 });
    for (let i = 0; i < 7; i++) { const x = -98 + i * 33 + 8 * hash(i, 1), z = -26 - 18 * hash(i, 2); tuft(k, `tuft${i}`, { at: [x, height(x, z), z], h: 15, seed: i, color: 0x7d9a44, flip: i % 2 > 0 }); }

    // Light, when it comes: three broad shafts from the cloud to the ground between them.
    for (const [i, bars] of [[[-27, 1.6], [-20, 0.7]], [[-4, 2.4], [3, 0.8]], [[17, 0.8], [24, 1.8]]].entries()) k.clay(`shaft${i}`, { at: [0, 14, -96], group: 'shaft', res: 0.5, ink: false, shadow: false }, (c) => c.glow(1, () => { for (const [x, w] of bars) kite(c, [x * 1.5 - w * 1.3, -40, 0], [x * 1.5 + w * 1.3, -40, 0], [x - w * 0.6, 130, 0], [x + w * 0.6, 130, 0], w > 1 ? 0xfdf4cc : 0xfbe6ac); }));
    k.particles({ count: 26, colors: [0xfff2b0, 0xf6b9a4], center: [2, 74, 6], box: [120, 130, 60], velocity: [0, -9, 0], sway: 6, size: 1.7, glow: 1 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), [open] = keys(t, [[0, 0], [0.12, 0], [0.34, 1], [0.66, 1], [0.92, 0]]), [near] = keys(t, [[0, 0], [0.26, 0], [0.46, 1], [0.7, 1], [0.94, 0]]);
    idle(r, 'a', t, { calm: 0.5, mood: 'sleep' }); strike(r, 'a', BLESS, blend(BLESS, WIDE, open)); beatWings(r, 'w', t, { beats: 1, amp: 5 });
    for (let j = 0; j < 2; j++) { r.turn(`flames${j}`, 0, 0, 3.5 * wave(t, 8, j * 0.5)); r.scale(`flames${j}`, 1 + 0.05 * wave(t, 12, j * 0.5)); }
    idle(r, 'e', t, { calm: 0.7, gaze: near > 0.5 ? 0 : 1, blinks: [0.2, 0.62] }); strike(r, 'e', EVE0, blend(EVE0, EVE1, near));
    idle(r, 'm', t, { calm: 0.7, phase: 0.4, gaze: near > 0.5 ? 0 : -1, blinks: [0.36, 0.86] }); strike(r, 'm', ADAM0, blend(ADAM0, ADAM1, near));
    burnTree(r, 'fire', t); moveSerpent(r, 'snake', t, SNAKE, { slide: -16 * bump(t, 0.3, 0.98), rear: 5 * wave(t, 2) });
    r.turn('rays0', 0, 0, saw(t, 2) * (720 / RAYS)); r.turn('rays1', 0, 0, saw(t, 2) * (720 / RAYS)); r.scale('rays0', 1 + 0.05 * wave(t, 3)); r.scale('rays1', 1 - 0.06 * wave(t, 3)); r.scale('disc', 1 + 0.025 * open);
    for (let i = 0; i < 5; i++) r.move(`c${i}`, 2.5 * wave(time, 1, i * 0.23), 1.8 * wave(time, 2, i * 0.31), 0);
    for (let i = 0; i < 3; i++) { r.move(`mist${i}`, 24 * wave(time, 1, i * 0.33), 0, 0); r.show(`shaft${i}`, open > 0.35 + i * 0.2); }
    r.camera(4 * wave(time, 1), 3 * wave(time, 1, 0.25) + 4 * open, 0);
  },
  audio: { root: 'D3', scale: 'lydian', space: 0.7, layers: [{ type: 'choir', gain: 0.4 }, { type: 'birdsong', gain: 0.35 }, { type: 'breeze', gain: 0.35 }, { type: 'fire', gain: 0.16 }, { type: 'harp', gain: 0.18 }], events: [{ type: 'whoosh', gain: 0.3, at: 0.197 }, { type: 'chime', gain: 0.35, at: 0.34 }, { type: 'dove', gain: 0.5, every: 14 }] },
});
