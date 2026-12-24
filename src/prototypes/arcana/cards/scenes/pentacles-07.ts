/**
 * Seven of Pentacles. The work is done and there is nothing to do but wait: he leans on his hoe, chin on
 * his hands, and counts. His eyes go down the vine from coin to coin, and each one shines back at him.
 * Kept from Smith's card: the heap of vine leaves with six coins, the seventh by his boot, orange
 * smock with a white collar and torn sleeves, blue arms and hose, turned-down boots, the ribbed hoe, purple hills,
 * blue leaves behind him, red earth, a plain pale sky.
 */
import { facet, type Clay, type V3 } from '../../engine/clay';
import { hash, mix, noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave, type Kit } from '../../engine/kit';
import { butterflies, flutter } from '../../models/creatures';
import { cloud } from '../../models/nature';
import { look, offer, person, reach, SKIN, spot, strike, type Place, type Pose } from '../../models/people';
import { kite } from '../../models/places';
import { leaf, lump, shift, spot as grow, tip } from '../../models/plants';
import { pentacle } from '../../models/regalia';

const LOOP = 12, DRAWINGS = 96, H = 366, LEAN = 3;
const ORANGE = 0xdd8638, BLUE = 0x6fb0c4, HOSE = 0x5f93a8, EDGE = 0x26352f, HAIR = 0x2c2028;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const at = (x: number, y: number, z: number) => onCard(x, y, z, H, LEAN);
const line = (p: readonly (readonly [number, number])[], x: number) => { let i = 0; while (i < p.length - 2 && x > p[i + 1][0]) i++; const [a, b] = [p[i], p[i + 1]]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };

// ---- the land: red earth, then low purple hills, one behind the other
const FLOOR = at(0, 31, 0)[1];
const soil = (x: number, z: number) => lerp(FLOOR + 2.4 * (noise(x / 46, z / 30 + 5) - 0.5) + 1.1 * Math.sin((z + 0.25 * x) / 4.4) * smooth(20, 60, Math.abs(z - 8) + 14), at(0, 58, z)[1], smooth(-60, -260, z));
const RIDGE = [[-900, 74], [-420, 86], [-260, 78], [-120, 84], [-20, 77], [18, 80], [41, 88], [58, 81], [84, 78], [104, 83], [170, 76], [280, 88], [420, 78], [900, 82]] as const;
const FOLDS = [[-700, 0, 0x9a8199], [-560, -10, 0x846a86], [-430, -19, 0x6f5673]] as const;

// ---- the vine: overlapping round heaps, given in the printed picture: x, y, depth, radius across, radius toward us
type Heap = readonly [number, number, number, number, number];
const VINE: readonly Heap[] = [[-80, 204, -54, 38, 40], [-62, 164, -52, 48, 50], [-54, 112, -48, 60, 58], [-60, 52, -40, 68, 66], [-130, 140, -60, 60, 50], [-150, 60, -46, 80, 62], [-214, 40, -50, 62, 50]];
const BLUES: readonly Heap[] = [[34, 34, -58, 24, 22], [58, 38, -70, 26, 22], [98, 40, -52, 26, 24], [134, 36, -60, 34, 26], [186, 30, -70, 36, 26]];
/** How far toward us the front of the heaps is at a spot of the picture; how near its rim (0 rim … 1 middle). */
const front = (V: readonly Heap[], x: number, y: number): [number, number] => { let z = -1e3, e = 0; for (const [X, Y, Z, r, d] of V) { const q = 1 - ((x - X) / r) ** 2 - ((y - Y) / r) ** 2; if (q > 0) { const s = Math.sqrt(q); z = Math.max(z, Z + d * s); e = Math.max(e, s); } } return [z, e]; };
type Greens = readonly [number, number, number];
/** Cover the heaps with big lobed leaves, like shingles, each hanging over the one below. */
function cover(k: Kit, n: string, V: readonly Heap[], size: number, col: Greens, inside: number, seed: number): void {
  k.clay(`${n}.heart`, { group: n, res: 0.6 }, (c) => { for (const [i, [X, Y, Z, r, d]] of V.entries()) lump(c, at(X, Y, Z), [r * 0.9, r * 0.9, d * 0.84], inside, 9, 5, i); });
  const all: [V3, V3, V3, number, number][] = [], step = size * 0.6;
  for (let j = 40; j >= 0; j--) for (let i = -30; i < 30; i++) {
    const X = (i + (j % 2) * 0.5 + 0.5 * (hash(i, j, seed) - 0.5)) * step * 1.12, Y = 4 + (j + 0.4 * (hash(j, i, seed) - 0.5)) * step * 0.86, [z, e] = front(V, X, Y);
    if (e < 0.2) continue;
    const g = (a: number, b: number) => { const [q, w] = front(V, X + a, Y + b); return w ? q : z - 9; }, nx = (g(-3, 0) - g(3, 0)) / 6, ny = (g(0, -3) - g(0, 3)) / 6, l = Math.hypot(nx, ny, 1), rim = 1 - smooth(0.3, 0.75, e), side = Math.hypot(nx, ny) || 1;
    all.push([at(X, Y, z), [(nx / side) * rim * 1.3 + 0.9 * (hash(i, j, seed + 1) - 0.5), (ny / side) * rim * 1.2 - 1 + rim * 0.4, 0], [nx / l, ny / l, 1 / l + 0.25], size * (0.86 + 0.34 * hash(i, j, seed + 2)), hash(i, j, seed + 3) * 0.8 + 0.25 * (Y / 250) - 0.3 * (nx / l)]);
  }
  // Round its right-hand end as well, where he stands: from the side the heap must not show its bare heart.
  if (n === 'vine') for (let j = 0; j < 13; j++) for (const [q, f] of [0.1, 0.6, 1.1].entries()) {
    const Y = 12 + j * 17 + 6 * (hash(j, q, 5) - 0.5), a = f + 0.2 * (j % 2), C = Math.cos(a), S = -Math.sin(a); let X = -1e3, Z = 0;
    for (const [x, y, z, r, d] of V) { const w = 1 - ((Y - y) / r) ** 2; if (w > 0 && x + r * Math.sqrt(w) * C > X) { X = x + r * Math.sqrt(w) * C; Z = z + d * Math.sqrt(w) * S; } }
    if (X > -200) all.push([at(X - 3 * C, Y, Z), [0, -1, 0.5 * (hash(j, q, 6) - 0.5)], [C, 0.25, S], size * (0.86 + 0.34 * hash(j, q, 7)), 0.7 * hash(j, q, 8)]);
  }
  for (const half of [0, 1]) k.clay(`${n}.leaves${half}`, { group: n, res: 1, turn: -0.35, shade: 0.75, wave: { from: [0, 0, 0], along: [90, 60, 0], amp: [1, 1.3, 1.6], cycles: 3, waves: 0.8, phase: half * 0.4 } }, (c) => all.forEach(([p, t, m, s, v], i) => { if (i % 2 === half) big(c, p, t, m, s, col[v > 0.66 ? 0 : v > 0.34 ? 1 : 2], i); }));
}
/** Half a vine leaf, one long: a deep notch at the stalk, then three round lobes. */
const VINE_LEAF = [[0, 0.1], [0.1, -0.02], [0.24, -0.09], [0.4, -0.06], [0.51, 0.06], [0.54, 0.2], [0.49, 0.32], [0.41, 0.39], [0.5, 0.46], [0.53, 0.58], [0.48, 0.7], [0.38, 0.77], [0.25, 0.77], [0.2, 0.87], [0.1, 0.96], [0, 1]] as const;
/** One leaf with its veins. */
function big(c: Clay, p: V3, t: V3, m: V3, s: number, col: number, i: number): void {
  const f = shift(tip(grow(p, t, m), 17 + 9 * hash(i, 5)), 0, -s * 0.42, s * 0.1), vein = mix(col, EDGE, 0.5);
  leaf(c, f, VINE_LEAF, s, col, { edge: EDGE, line: s * 0.034, fold: 0.16, droop: 0.18, wide: 1.02 });
  // Veins from the stalk into every lobe, lying on the leaf as it folds and droops.
  const on = (x: number, y: number): V3 => { const z = 0.7 - 0.16 * Math.abs(x) * s - 0.18 * s * y * Math.abs(y); return [0, 1, 2].map((q) => f.o[q] + f.x[q] * x * s + f.y[q] * y * s + f.z[q] * z) as unknown as V3; }, w = 0.016;
  for (const [X, Y] of [[0, 0.88], [0.4, 0.62], [-0.4, 0.62], [0.4, 0.13], [-0.4, 0.13]] as const) { const l = Math.hypot(X, Y - 0.1), nx = (Y - 0.1) / l, ny = -X / l, P = (q: number, e: number): V3 => on(X * q + nx * e, 0.1 + (Y - 0.1) * q + ny * e); for (const [q0, q1] of [[0, 0.36], [0.36, 0.7], [0.7, 1]] as const) kite(c, P(q0, w * (1.1 - q0 * 0.7)), P(q0, -w * (1.1 - q0 * 0.7)), P(q1, w * (1.1 - q1 * 0.7)), P(q1, -w * (1.1 - q1 * 0.7)), vein); }
}

// ---- the coins, in the order he counts them: x, y, depth in front of the leaves
const COINS: V3[] = ([[-79, 213], [-45.6, 154], [-77.5, 113], [-19.4, 103.6], [-30, 63.5], [-82.5, 36.8]] as const).map(([x, y]) => at(x, y, Math.max(...[[0, 0], [16, 0], [-16, 0], [0, 16], [0, -16]].map(([a, b]) => front(VINE, x + a, y + b)[0]), y < 40 ? 48 : -99) + 9)).concat([at(44.7, 28.8, 70)]);
const R = 19;
/** When his eyes reach each of them. */
const COUNT = [0.2, 0.3, 0.37, 0.44, 0.51, 0.58, 0.68];

// ---- the man
const SIZE = 2.5, TOP = at(23, 242, 68), CHIN: V3 = at(9, 259, 62);
/** `up` lifts his head off his hands, `sigh` fills his chest, `turn` and `nod` send his head after his eyes, `sink` lets his knees go. */
const act = (up: number, sigh: number, turn: number, nod: number, sink: number, hips: V3): [Pose, Place] => {
  const place: Place = { at: [hips[0], hips[1] + 2.4 * sigh + 3 * up - sink, hips[2] - 4 * up], scale: SIZE };
  let p: Pose = { hips: [4, -12, -2], body: [25 - 9 * up - 3.5 * sigh, -9, 9 - 3 * up], head: [-5 + nod + 2 * sigh, -16 + turn, -20 + 9 * up] };
  p = reach(p, place, 'footR', at(-3, 40, -8), { bend: [-0.35, 0, 1] });
  p = reach(p, place, 'footL', at(65, 36, 6), { bend: [0.5, 0, 1] });
  // His right hand on the end of the hoe, his left laid over it, fingers hanging down on either side.
  p = offer(p, place, 'handR', [TOP[0] + 1, TOP[1] + 0.5, TOP[2] + 5], { fingers: [1, -0.62, 0.1], palm: [-0.3, -0.7, -0.7], bend: [-0.9, -1, 0.1] });
  p = offer(p, place, 'handL', [TOP[0] - 3, TOP[1] + 8, TOP[2] + 11], { fingers: [-1, -0.42, 0.1], palm: [0.2, -0.72, -0.7], bend: [1, -0.8, 0] });
  return [{ ...p, footR: [4, -62, 0], footL: [6, 30, 0] }, place];
};
/** Where his hips are when his chin rests on his hands. */
const HIPS = ((): V3 => { let h: V3 = [36, FLOOR - 6, 0]; for (let i = 0; i < 3; i++) { const c = spot(...act(0, 0, 0, 0, 0, h), 'head', [0, 0.8, 5.9]); h = [h[0] + CHIN[0] - c[0], h[1] + CHIN[1] - c[1], h[2] + CHIN[2] - c[2]]; } return h; })();
const [POSE, PLACE] = act(0, 0, 0, 0, 0, HIPS);

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(LEAN);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xf0e2da], [0.05, 0xe9dcd8], [0.3, 0xdcd0d3], [0.65, 0xc6bcc9], [1, 0xaaa5bd]] });
    k.light({ dir: [-0.3, 0.72, 0.74], tones: 'day', ink: 0.55, area: { r: 230, at: [0, 130, 0] }, fog: { color: 0xe9dcd8, near: 1100, far: 3000, max: 0.35 } });
    k.world({ eye: [-10, 172, 560], at: [2, 176, 0], fit: [238, 345], yaw: 38, pitch: [-8, 32] });

    k.land({ rect: [-1000, -330, 1000, 330], cell: 8, texel: 1, height: soil, color: (x, z) => {
      const n = noise(x / 70 + 3, z / 22 + x / 300), far = smooth(-90, -250, z);
      return far > 0.5 ? (n > 0.5 ? 0x8f7089 : 0x9c6f7e) : n > 0.62 ? 0xc27a78 : n > 0.3 ? 0xb4666c : 0xa1565f;
    } });
    for (const [i, [z, dy, col]] of FOLDS.entries()) k.land({ rect: [-1700, z - 60, 1700, z + 130], cell: 14, texel: 1.8, shade: 0.8, height: (x, q) => { const X = ((x + i * 190) * 760) / (760 - z), y = at(0, line(RIDGE, ((X + 900) % 1800 + 1800) % 1800 - 900) + dy, z)[1]; return y - Math.max(0, z - q) * 0.9 - 26 * smooth(0, 130, q - z) - 5 * Math.abs(((x / 61 + q / 90) % 1 + 1) % 1 - 0.5) * smooth(0, 20, q - z); }, color: (x, q) => (noise(x / 120 + i, q / 30) > 0.6 ? mix(col, 0xffffff, 0.12) : col) });

    cover(k, 'blue', BLUES, 26, [0xa6dbe6, 0x86c4d8, 0x68a6c2], 0x2f4a63, 7);
    cover(k, 'vine', VINE, 42, [0xa6cf88, 0x7ba56c, 0x587f5e], 0x24352e, 2);
    // Tendrils, wound like springs.
    const curl = (n: string, X: number, Y: number, z: number, s: number, way: number, col = 0x3c5a40) => k.clay(n, { at: at(X, Y, z), group: n, res: 1.6, wave: { from: [0, 0, 0], along: [0, 24, 0], amp: [1.6, 0, 1], cycles: 3, waves: 0.4, phase: hash(X, Y) } }, (c) => c.tube(Array.from({ length: 22 }, (_, i): V3 => { const v = i / 21, a = v * v * 15; return [way * s * (v * 15 + 3.4 * Math.sin(a)), s * (17 * Math.sin(v * 2.1) - 3.2 * (1 - Math.cos(a))), 1.5 * Math.cos(a)]; }), Array.from({ length: 22 }, (_, i) => 1 - 0.028 * i), col));
    curl('curl0', -98, 232, -30, 1, 1); curl('curl1', -26, 180, -34, 0.9, 1); curl('curl2', -4, 130, -30, 0.9, 1); curl('curl3', -60, 20, 62, 0.8, 1, 0x6b2f45); curl('curl4', 74, 16, 60, 0.7, -1, 0x6b2f45);
    // A few leaves run along the ground.
    k.clay('runner', { group: 'runner', res: 1, turn: -0.35 }, (c) => { for (const [i, [X, Y, z, s, a]] of ([[15, 10, 62, 25, -0.5], [87, 9, 66, 27, 0.6], [-40, 16, 50, 30, 0.7], [-54, 6, 70, 25, -0.3], [-20, 13, 40, 24, 0.9], [-136, 0, 80, 32, 0.4], [-116, 8, 72, 25, -0.5]] as const).entries()) big(c, [at(X, Y, z)[0], soil(at(X, Y, z)[0], z) + s * 0.34, z], [a, -0.7, 0.4], [0, 0.55, 1], s, [0xa6cf88, 0x7ba56c, 0x587f5e][i % 3], i); });

    // And one long shoot creeps out over the bare earth toward us.
    k.clay('shoot', { group: 'runner', res: 1, turn: -0.35 }, (c) => {
      const p = Array.from({ length: 9 }, (_, i): V3 => { const v = i / 8, x = -120 + 190 * v, z = 96 + 74 * v + 16 * Math.sin(v * 7); return [x, soil(x, z) + 1.4, z]; });
      c.tube(p, p.map((_, i) => 1.8 - 0.14 * i), 0x4f6f45);
      p.forEach(([x, y, z], i) => { if (i) big(c, [x, y + 3 + 2 * (i % 2), z + (i % 2 ? 9 : -9)], [0.5, 0, i % 2 ? 1 : -0.7], [0.1, 0.9, 0.5], 27 - i * 1.6, [0xa6cf88, 0x7ba56c, 0x587f5e][i % 3], i); });
    });

    COINS.forEach((p, i) => (i ? k.copy(`c${i}`, 'c0', { at: p, group: `c${i}` }) : pentacle(k, 'c0', { at: p, r: R })));
    k.clay('spark', { at: COINS[0], ink: false, shadow: false, res: 1 }, (c) => c.glow(5, () => { for (const a of [0, 90, 180, 270]) c.at([0, 0, 0], [0, 0, a], () => c.plate([[0, 1.6, 0.8], [3, 1, 0.8], [11, 0.4, 0.6]], 0xfffbe0, { n: 4, turn: 45, r: 0 })); }));

    person(k, 'm', POSE, {
      ...PLACE, age: 'young', skin: SKIN.warm, face: { mood: 'sad', gaze: true, brow: HAIR }, hair: { style: 'none', color: HAIR },
      top: { color: ORANGE, sleeve: BLUE, sleeves: 'tight', neck: 'round', trim: 0xf4efe4 },
      legs: { color: HOSE, shoe: 'cuffed', shoeColor: 0xb5622f, sole: 0xc8783c }, hands: { L: 'open', R: 'open' }, apart: ['L', 'R'], pop: true,
    });
    // His boots are not a pair: orange on the left foot, brown on the right. The brown one is drawn a hair larger over the other's shape.
    const boot = { group: 'm', res: 3.2, soft: 0.5 }, BROWN = 0x856439;
    k.clay('bootR', { ...boot, parent: 'm.shinR' }, (c) => { c.plate([[-29.2, 3.2, 3.6], [-17, 4.25, 4.65, 0, -0.5], [-10, 4.95, 5.35, 0, -0.6]], BROWN, { n: 8 }); c.plate([[-15.2, 5.6, 6, 0, -0.5], [-8.8, 5.2, 5.6, 0, -0.5]], 0x9f7d4a, { n: 8 }); });
    k.clay('shoeR', { ...boot, parent: 'm.footR' }, (c) => c.profile([[-4.5, -5.5], [-4.3, 2.7], [2.6, 3.2], [7.2, -1.4], [15.3, -4], [15.8, -5.5]], (x, z) => Math.abs(x) - 3.6 + Math.max(0, z - 4) * 0.2, BROWN));
    const cloth = { group: 'm', res: 2, soft: 0.6 }, DARK = 0x9a4f28;
    // The smock: cut wide, the shoulders hunched up to his ears, gathered at the waist, blousing over the cord and ballooning below it.
    k.clay('smock', { ...cloth, parent: 'm.body' }, (c) => {
      c.plate([[1.6, 10.6, 8.6], [5, 12, 10], [12, 12.2, 9.6], [21, 12.8, 9.2], [28.4, 13, 7.6, 0, -0.6], [33.4, 10.6, 5.2, 0, -2.6], [36, 7, 3.6, 0, -3]], ORANGE, { n: 10, turn: 18 });
      c.tint(() => { c.shape([-8, 27, 0, 8, 40, 14], (x, y) => Math.max(Math.hypot(x / 7, (y - 37) / 7.4) - 1, 0) * 7 - 0.01, 0xf4efe4); c.shape([-6, 28, 0, 6, 40, 14], (x, y) => (Math.hypot(x / 5.2, (y - 38) / 6.4) - 1) * 5, SKIN.warm); });
      c.tint(() => { for (const [x, h] of [[-8, 9], [-5.4, 14], [-2, 8], [2.4, 11], [5.2, 15], [8.4, 9]] as const) c.limb([x, 3, 10], [x * 1.05 + 0.6, h, 10], 0.42, 0.2, DARK, 3); });
    });
    k.clay('balloon', { parent: 'm.hips', group: 'm', res: 1.4, turn: 0.35, wave: { from: [0, 0, 0], along: [0, -24, 0], amp: [1.2, 0, 0.8], cycles: 3, waves: 0.4 } }, (c) => c.sheet(facet((u, v) => {
      const i = Math.round(u * 36) % 36, a = ((i + 0.5) / 36 + 0.5) * Math.PI * 2, q = line([[0, 10.4], [0.25, 13.6], [0.75, 16.6], [1, 15.4]], v) + (i % 2 ? 0.8 : -0.8) * (0.3 + 0.7 * v);
      return [Math.sin(a) * q, 5 - v * (25 + 1.1 * Math.sin(i * 1.9)), Math.cos(a) * q * 0.86];
    }, 36, 4), 1, (u, v, side) => (side > 0 ? 0x7a3d24 : (u * 18) % 1 < 0.16 && v > 0.04 && v < 0.35 + 0.6 * hash(Math.floor(u * 18), 9) ? DARK : (u * 18) % 1 < 0.5 ? 0xcb7430 : ORANGE)));
    k.clay('cord', { ...cloth, parent: 'm.body' }, (c) => c.plate([[0.6, 11, 9], [2.6, 11, 9]], DARK, { n: 10, turn: 18 }));
    for (const q of ['L', 'R'] as const) {
      // Torn off above the elbow; under it full blue sleeves, gathered at the wrist.
      k.clay(`cap${q}`, { ...cloth, parent: `m.arm${q}` }, (c) => {
        c.plate([[-9, 5.6, 6], [-4, 6, 6.4], [0.6, 5.8, 6], [4.4, 3.4, 4.2]], ORANGE, { n: 8 });
        c.sheet(facet((u, v) => { const i = Math.round(u * 14) % 14, a = (i / 14) * Math.PI * 2, e = 5.7 + 0.6 * v; return [Math.sin(a) * e, -8.6 - v * (i % 2 ? 1 : 3 + (i % 3) * 0.8), Math.cos(a) * e * 1.06]; }, 14, 1), 0.9, ORANGE);
        c.plate([[-20.6, 5.6, 6], [-15, 6.2, 6.6], [-8.4, 5, 5.4]], BLUE, { n: 8 });
      });
      k.clay(`puff${q}`, { ...cloth, group: `m.arm${q}`, parent: `m.fore${q}` }, (c) => { c.plate([[-14, 2.5, 2.8], [-12.4, 3, 3.3], [-7, 5.2, 5.6], [0, 6.2, 6.6], [3.4, 4.8, 5.2]], BLUE, { n: 8 }); c.tint(() => { for (const [x, y, l] of [[-3, -13.6, 5], [0.6, -14, 7], [3.2, -13.4, 4]] as const) { c.limb([x, y, 8], [x * 1.3, y + l, 8], 0.4, 0.2, 0x3f7690, 6); c.limb([x, y, -8], [x * 1.3, y + l, -8], 0.4, 0.2, 0x3f7690, 6); } }); });
    }
    // The lines between his fingers.
    for (const [q, e] of [['L', 1], ['R', -1]] as const) k.clay(`lines${q}`, { parent: `m.hand${q}`, group: `m.arm${q}`, res: 4, shadow: false }, (c) => { for (const i of [0, 1, 2]) { const z = 1.5 - i * 1.55, d = (0.9 - i) * -0.13; c.tube([[1.4 * e, -2.8 - 0.4 * i, z], [1.3 * e, -4.8, z + d], [0.75 * e, -6.7, z + d * 3]], [0.1, 0.24, 0.24], 0x9a5a48); } });
    // Black hair, pushed back off the brow, falling in points about the neck.
    k.clay('hair', { parent: 'm.skull', group: 'm.hair', res: 3.4, turn: 0.2, soft: 0.6 }, (c) => {
      c.ball(0, 12.4, -2, [6.4, 7, 6.8], HAIR);
      c.cut(() => c.shape([-5, 2, 1.4, 5, 14.6, 12], (x, y, z) => Math.max(Math.hypot(x / 5, (y - 8.6) / 6) - 1, (1.6 - z) / 5) * 5, HAIR));
      for (const [i, [x, y, z, X, Y, Z, w]] of ([[-1, 19, 2, -5.6, 14.4, 6, 2.2], [1.6, 19.4, 2, 1.4, 16, 7.4, 2.2], [3, 18.6, 1, 7, 13.4, 5, 2.2], [-4, 17.6, -1, -8.4, 10.6, 2.4, 2.2], [4.4, 17, -1, 8.6, 9.4, 1.4, 2.4], [-5.6, 13.6, -3, -8.6, 5.4, -1.6, 2.4], [5.8, 13, -3, 9.4, 4.4, -2.2, 2.4], [-4, 11, -7, -6.6, 1.8, -7, 2.4], [4, 11, -7, 7.4, 1, -7.6, 2.4], [0, 12, -8, 0.6, 0.4, -9.4, 2.8]] as const).entries())
        c.tube([[x, y, z], [(x + X) / 2 + Math.sign(X) * 0.9, (y + Y) / 2 + 0.9, (z + Z) / 2 + 0.4 * Math.sign(Z)], [X, Y, Z]], [w * 0.7, w * 0.84, 0.3], i % 4 === 1 ? 0x46343c : HAIR, 0.7);
    });

    // The hoe: a ribbed shaft down to an iron blade in the earth.
    const foot = at(20, 27, 26), D: V3 = [TOP[0] - foot[0], TOP[1] - foot[1], TOP[2] - foot[2]], L = Math.hypot(...D);
    k.clay('hoe', { at: foot, rot: [(Math.atan2(D[2], D[1]) * 180) / Math.PI, 0, (-Math.atan2(D[0], D[1]) * 180) / Math.PI], res: 2, pop: true, group: 'hoe' }, (c) => {
      c.plate([[0, 3.1, 3.1], [L - 2, 2.8, 2.8]], 0x8c3f33, { n: 7 });
      c.tint(() => { for (let y = 14; y < L - 8; y += 5) c.box(0, y, 0, 8, 1.1, 8, 0, 0x57262c); });
      c.plate([[-3, 4, 4], [10, 3.7, 3.7]], 0xc07a3c, { n: 7 });
    });
    k.clay('blade', { at: foot, rot: [0, 10, 0], res: 1.6, group: 'hoe' }, (c) => { c.at([-10, -4, 3], [0, 0, 26], () => { c.plate([[-3.4, 14, 4], [3.4, 13, 3]], 0x4a4452, { n: 4, turn: 45 }); c.tint(() => { for (let x = -12; x < 13; x += 4) c.box(x, 0, 0, 1.2, 9, 9, 0, 0x2c2833); }); }); });

    for (const [i, [X, Y, z, w]] of [[60, 420, -900, 420], [-190, 380, -1100, 480], [320, 330, -1000, 520], [-420, 300, -1000, 520]].entries()) cloud(k, `cl${i}`, { kind: 'wisp', at: at(X, Y, z), w, h: 60, seed: i + 8, colors: [0xf6ebe8, 0xe2d3d6, 0xcabccb], ink: 'soft' });
    butterflies(k, 'fly', { at: at(-38, 246, 6), n: 3, size: 16, spread: [64, 34, 20], colors: [0xfffbec, 0xe08a3a], shade: 0.3 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), breath = wave(t, 3);
    // He looks up, counts them down the vine one by one, then the one at his feet; a deep breath, and he lets himself down again.
    const [up, turn, nod, sigh, sink] = keys(t, [[0, 0, 0, 0, 0, 0], [0.12, 0, 0, 0, 0, 0], [0.18, 1, -8, -10, 0.2, 0], [0.24, 1, -8, -10, 0, 0], [0.31, 1, -3, 0, 0, 0], [0.38, 1, -12, 5, 0, 0], [0.45, 1, -1, 7, 0, 0], [0.52, 1, -4, 13, 0, 0], [0.58, 1, -12, 17, 0, 0], [0.66, 1, 20, 20, 0, 0], [0.73, 1, 20, 20, 0, 0], [0.8, 1, 2, 0, 1.3, 0], [0.87, 0, 0, 0, 0, 2.4], [0.92, 0, 0, 0, 0, 0]]);
    const [now, place] = act(up, sigh + 0.25 * breath, turn, nod, sink, HIPS);
    strike(r, 'm', POSE, now);
    r.move('m', place.at![0] - PLACE.at![0], place.at![1] - PLACE.at![1], place.at![2] - PLACE.at![2]);
    r.scale('m.skull', 0.92);
    const shut = [0.075, 0.148, 0.615, 0.84, 0.965].some((a) => Math.abs(t - a) < 0.008); r.show('m.blink', shut); r.show('m.face', !shut); look(r, 'm', t > 0.62 && t < 0.76 ? 0 : -1, shut);
    // Each coin turns and flashes when his eyes reach it.
    let hot = -1;
    COUNT.forEach((a, i) => { const s = clamp((t - a) / 0.07), on = Math.sin(Math.PI * s); if (s > 0.1 && s < 0.9) hot = i; r.turn(`c${i}`, 0, (i % 2 ? -1 : 1) * 34 * Math.sin(2 * Math.PI * s) + 3 * wave(t, 2, i * 0.17), 0); r.scale(`c${i}`, 1 + 0.07 * on); });
    r.show('spark', hot >= 0);
    if (hot >= 0) { const [x, y, z] = COINS[hot], o = COINS[0]; r.move('spark', x - o[0] + 12, y - o[1] + 12, z - o[2] + 8); r.turn('spark', 0, 0, 45 * (Math.floor(t * DRAWINGS) % 2)); }
    flutter(r, 'fly', t, { n: 3, beats: 60, drift: 16 });
    for (let i = 0; i < 4; i++) r.move(`cl${i}`, (12 + i * 3) * wave(time, 1, i * 0.21), 0);
    r.camera(4 * wave(time, 1), 2 * wave(time, 2, 0.2), 0);
  },
  audio: { root: 'D3', scale: 'dorian', space: 0.35, layers: [{ type: 'crickets', gain: 0.4 }, { type: 'breeze', gain: 0.45 }, { type: 'pad', gain: 0.18, tone: 0.5 }], events: [{ type: 'coin', gain: 0.3, at: COUNT.map((a) => a + 0.008) }, { type: 'sigh', gain: 0.46, at: 0.79 }, { type: 'creak', gain: 0.42, at: 0.87 }] },
});
