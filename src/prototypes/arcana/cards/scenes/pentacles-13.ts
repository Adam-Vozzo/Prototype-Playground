/**
 * Queen of Pentacles. She looks into her coin and turns it a little in both hands, and where its light falls the garden
 * grows toward her: flowers come up the bank, one after another, to the hem of her gown. The hare comes after them, sits down at her feet
 * and eats the nearest. She looks at it. It looks at her. It goes home, and she goes back to her coin.
 * Kept from Smith's card: the bower of roses against a yellow sky, the round-headed throne of mauve stone with its fruit and
 * the goat's head on the arm, the red gown over white sleeves, the green net of the veil and its end on the grass, the crown
 * with two red plumes, blue hills and two bends of water, orange earth, and the hare in the lower right corner.
 */
import { facet, type Clay, type V3 } from '../../engine/clay';
import { hash, mix, noise } from '../../engine/color';
import { bump, defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { cloth, pen } from '../../models/cloth';
import { moveRabbit, rabbit } from '../../models/creatures';
import { crown } from '../../models/crowns';
import { cloud } from '../../models/nature';
import { blend, idle, offer, person, POSES, strike, type Place, type Pose } from '../../models/people';
import { kite } from '../../models/places';
import { bush, flower, garland, roundTree, type Deck, type Greens } from '../../models/plants';
import { pentacle } from '../../models/regalia';
import { orchardThrone } from '../../models/thrones';

const LOOP = 12, DRAWINGS = 96, H = 341, LEAN = 6, S = 2.5;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, H, LEAN);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const table = (p: readonly (readonly [number, number])[], x: number) => { let i = 0; while (i < p.length - 2 && x > p[i + 1][0]) i++; const [a, b] = [p[i], p[i + 1]]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };
const RED = 0xd9382c, WINE = 0x611628, GREEN = 0x7fb368, NET = 0x2c5243, WHITE = 0xf5eff0, GOLD = 0xf0cf52;

// ---- the ground: her terrace, the bank before it, the valley behind. `lie` = on which height of the card it shows.
const FLOOR = at(0, 58, 22)[1], FOOT = at(0, 5, 108)[1];
const lie: readonly (readonly [number, number])[] = [[-1000, 154], [-760, 149], [-560, 139], [-400, 126], [-260, 111], [-150, 95], [-86, 81]];
const rise = (z: number) => (z > 108 ? FOOT - (z - 108) * 0.12 : z > 22 ? lerp(FLOOR, FOOT, (z - 22) / 86) : z > -80 ? FLOOR : at(0, table(lie, z), z)[1]);
const land = (x: number, z: number) => rise(z) + (z < -80 ? clamp((-80 - z) / 120) * 9 * (noise(x / 110, z / 70) - 0.5) : 1.6 * noise(x / 26, z / 20)) + 3 * clamp((x - 34) / 30) * clamp((z + 10) / 20) * clamp((60 - z) / 30);
/** The spot of the ground that shows at (x, y) of the card. */
const ground = (x: number, y: number): V3 => { let a = 300, b = -80; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (at(0, y, m)[1] > rise(m)) a = m; else b = m; } const p = at(x, y, a); return [p[0], land(p[0], a), a]; };

// ---- the Queen
const PLACE: Place = { at: [13, at(0, 153, -30)[1], -30], rot: [0, -52, 0], scale: S, seated: true, sex: 'woman' };
const COIN = at(-35.8, 176.6, 38);
const sit = (nod: number, turn: number, tilt: number): Pose => {
  let p: Pose = { ...POSES.sit, body: [11, 24, 2], head: [nod, turn, tilt], legL: [-90, 0, 8], legR: [-90, 0, -8], shinL: [86, 0, 0], shinR: [86, 0, 0], footL: [6, 22, 0], footR: [6, 14, 0] };
  p = offer(p, PLACE, 'handL', at(-15, 160.5, 44), { fingers: [-0.86, -0.3, 0.35], palm: [-0.35, 0.8, -0.3], bend: [1, -0.6, 0.3] });
  return offer(p, PLACE, 'handR', at(-57, 162, 30), { fingers: [0.35, -0.5, 0.6], palm: [0.6, 0.35, 0.2], bend: [-1, -0.5, -0.3] });
};
const POSE = sit(20, -13, 7), GLANCE = sit(17, 16, 2);

// ---- Smith's pen, in the coordinates of the card
const LAP = pen([
  { p: [[-58, 146], [-58.5, 120], [-60, 96], [-61.5, 74]], w: 0, t: [4, 0] }, { p: [[-44, 145], [-46, 130], [-46.5, 100], [-48, 73]], w: 0.9, t: [-3.6, 0] },
  { p: [[-36.5, 148], [-40, 132], [-41.5, 110], [-43, 88], [-45, 73]], w: 1 }, { p: [[-26, 143], [-21, 130], [-20.6, 100], [-22, 80]], t: [-4.6, -0.6] }, { p: [[-17, 128], [-15.5, 104], [-13, 76]], w: 0.6 },
  { p: [[-20, 147], [-6, 145], [8, 150], [22, 157]], w: 0, t: [3, -8] }, { p: [[-6, 141], [8, 140], [20, 145], [31, 150]], w: 0, t: [2, -6] }, { p: [[-44, 76], [-38, 77.5], [-32, 75]], w: 0.8 }, { p: [[-34, 70], [-27, 72], [-19, 70]], w: 0.8 },
], 4);
const BODICE = pen([
  { p: [[3, 218], [2.4, 200], [2, 180]], w: 0, t: [7, 1.4] }, { p: [[17, 226], [13, 208], [8.4, 190]], w: 0.8 }, { p: [[24, 221], [20, 206], [14, 192]], w: 0, t: [5, -1] },
  { p: [[-25, 222], [-23, 206], [-17, 192]], w: 0, t: [5.6, 1.6] }, { p: [[-8.6, 194], [-8, 176]], w: 0, t: [7, 1.4] },
], 4);
const lapelL = (y: number) => table([[176, -10], [194, -10], [204, -8], [213, -10.4], [220, -13], [234, -18]], y), lapelR = (y: number) => table([[176, -0.6], [194, -0.4], [204, -2], [213, 0], [221, 1.6], [236, 15]], y);

/** The hare's corner, its place at her feet, and the way between. */
const HOME = ground(80, 13), NEAR = ground(19, 37), way = Math.hypot(HOME[0] - NEAR[0], HOME[2] - NEAR[2]), dy = HOME[1] - NEAR[1];

// ---- the bower
const BOWER: Greens = [0x5b9450, 0x34684a, 0x214a40, 0x152f30];
const R = (u: number, v = 0, r = 7): Deck => ['rose', [u, v], r];

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(LEAN); k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xf6e7a0], [0, 0xf4e07a], [0.35, 0xf1d95c], [1, 0xe9c94a]] });
    k.light({ dir: [-0.5, 0.66, 0.6], tones: 'day', ink: 0.62, area: { r: 210, at: [0, 140, 0] }, fog: { color: 0xf2e0a0, near: 900, far: 2800, max: 0.35 } });
    k.world({ eye: [-6, 176, 570], at: [0, 172, -10], fit: [238, 380], yaw: 36, pitch: [-8, 30] });

    k.land({ rect: [-1000, -1000, 1000, 470], cell: 15, texel: 1.6, height: land, color: (x, z) => {
      const n = noise(x / 80 + 3, z / 26), y = table(lie, z);
      if (z > -84) { const g = noise(x / 60 + 9, z / 15 + 4); if (g > 0.6) return g > 0.7 ? 0x9fb652 : 0xb9bb58; const i = Math.floor(x / 7), j = Math.floor(z / 6); return hash(i, j, 2) > 0.74 && Math.hypot(x / 7 - i - 0.5, z / 6 - j - 0.5) < 0.2 ? 0xa5592f : n > 0.62 ? 0xe9a55c : 0xdd8c4a; }
      const w = x + 60 * noise(z / 60, 3), bend = 1.6 * Math.sin(x / 70);
      if (Math.abs(y + bend - 114) < 3.6 + clamp((-w - 60) / 200) * 1.6 && w < 60) return 0x78bcd4; if (Math.abs(y - bend - 130) < 3.4 && w < -40) return 0x78bcd4;
      return y > 119 && y < 126 ? (((y * 1.7) % 1) < 0.22 ? 0x6d8a4a : 0xa9bf5c) : n > 0.58 ? 0xc99a50 : y > 133 ? 0xd8a058 : 0xb7b45a;
    } });
    // Blue hills, drawn as one line with a few strokes of shadow.
    const ridge = (n: string, z: number, top: readonly (readonly [number, number])[], foot: number, cols: readonly [number, number, number]) => k.clay(n, { group: n, res: 0.55, ink: 'soft', shadow: false }, (c) => {
      for (let i = 0; i < top.length - 1; i++) { const [a, b] = [top[i], top[i + 1]]; kite(c, at(a[0], foot, z + 90), at(b[0], foot, z + 90), at(a[0], a[1], z), at(b[0], b[1], z), b[1] < a[1] - 1.4 ? cols[1] : cols[0]);
        for (let j = 0; j < 2; j++) { const u = hash(i, j, 5), x = lerp(a[0], b[0], u), y = lerp(lerp(a[1], b[1], u), foot, 0.2 + 0.4 * hash(i, j, 7)), l = 7 + 9 * hash(i, j, 9); kite(c, at(x, y, z + 92), at(x + l, y - 2, z + 92), at(x, y + 1, z + 92), at(x + l, y - 1.2, z + 92), cols[2]); } }
    });
    ridge('hills', -900, [[-420, 158], [-370, 176], [-330, 168], [-270, 182], [-226, 166], [-180, 172], [-140, 158], [-104, 165], [-96, 178], [-88, 181.5], [-80, 177], [-66, 171], [-40, 168], [0, 160], [44, 158], [78, 164], [92, 176], [100, 180], [112, 172], [140, 166], [190, 178], [240, 168], [300, 184], [350, 170], [420, 160]], 146, [0x6db2cc, 0x559cbb, 0x2f5f80]);
    for (const [i, [x, y, z, w]] of [[-240, 560, -900, 460], [260, 660, -1000, 520], [-560, 420, -900, 460], [600, 460, -900, 480]].entries()) cloud(k, `wisp${i}`, { at: [x, y, z], w, h: w * 0.09, res: 0.16, kind: 'wisp', seed: 3 + i, flip: i % 2 > 0, colors: [0xfaf0b4, 0xf3e08c, 0xeccf6c] });
    // The wood in autumn by the water, and bushes nearer by.
    const AUTUMN: Greens = [0xeba25a, 0xd2703c, 0xa94732, 0x5f2c30];
    ([[-84, 128, 24, 30, 2], [-68, 128, 22, 26, 3], [-101, 128, 16, 26, 4], [-126, 127, 24, 34, 5], [-160, 128, 20, 30, 6], [96, 128, 20, 30, 7], [132, 127, 26, 36, 8], [176, 128, 22, 34, 9]] as const).forEach(([x, y, h, w, seed], i) => { const p = ground(x, y), s = (760 - p[2]) / 760; bush(k, `wood${i}`, { at: [p[0], p[1] - 3, p[2]], h: h * s, w: w * s, d: 20, leaf: 11 * s, greens: AUTUMN, seed, far: true, wind: 0.4, res: 0.7 }); });
    // Her orchard, on both sides beyond the picture.
    ([[-250, -90, 150, 96, 3], [-390, -210, 190, 130, 5], [262, -70, 140, 92, 7], [400, -190, 180, 124, 9], [-520, -60, 170, 116, 4], [560, -330, 210, 150, 6], [-300, -420, 170, 130, 8]] as const).forEach(([x, z, h, w, seed], i) => { roundTree(k, `tree${i}`, { at: [x, land(x, z) - 2, z], h, w, trunk: 0.32, seed, far: true, greens: i % 3 === 1 ? AUTUMN : [0x9cbb58, 0x6b9850, 0x47744a, 0x2a4a3c], wind: 0.5 }); });
    const near = (n: string, x: number, y: number, z: number, o: Parameters<typeof bush>[2]) => { const p = at(x, y, z); bush(k, n, { ...o, at: [p[0], land(p[0], z) - 2, z] }); };
    near('gold', -90, 90, -150, { w: 66, h: 46, d: 26, leaf: 10, greens: [0xf0b264, 0xd98844, 0xb05a34, 0x6a3a2e], seed: 4, wind: 0.6 });
    near('red', -90, 60, -46, { w: 50, h: 46, d: 24, leaf: 13, shape: 'slim', greens: [0x97b557, 0x6c9150, 0x4a7046, 0x2c4638], deck: [['poppy', [-0.3, 38], 7.4], ['poppy', [6, 46], 8], ['poppy', [14, 34], 6.4], ['poppy', [-14, 28], 7], ['poppy', [16, 48], 5.6]], seed: 7 });
    near('rose', 102, 70, -78, { w: 60, h: 88, d: 30, leaf: 12, greens: [0xb6c95c, 0x86a850, 0x587f48, 0x33503c], deck: [['rose', [-12, 78], 7], ['rose', [-4, 62], 6], ['rose', [-18, 52], 5.6], ['rose', [4, 84], 5.4]], seed: 5 });
    near('ivy', 97, 60, -24, { w: 54, h: 34, d: 22, leaf: 17, shape: 'vine', greens: [0xc3d765, 0x93b754, 0x5f8a4a, 0x34553c], seed: 8 });

    // ---- the bower, one hoop behind the other
    const G = { r: 4.6, leaf: 12, greens: BOWER, wind: 0.7, loose: 1 }, T = { thin: true, leaf: 11.5, greens: BOWER, wind: 0.8, loose: 1 };
    garland(k, 'up', [at(-136, 30, -4), at(-128, 110, -6), at(-116, 190, -8), at(-107, 250, -8), at(-98, 296, -6), at(-84, 326, -4)], { ...G, seed: 3, deck: [R(0.97, 0, 8), R(0.82, 0.3, 7.4), R(0.9, -0.5, 8), R(0.4, 0.2, 6)] });
    garland(k, 'over', [at(-100, 316, -2), at(-60, 335, 0), at(-18, 328, 2), at(18, 334, 2), at(56, 327, 0), at(98, 318, -4)], { ...G, seed: 7, deck: [R(0.05, -0.2, 7.6), R(0.24, -0.5, 6), R(0.6, 0.1, 8)] });
    garland(k, 'down', [at(84, 330, -4), at(97, 296, -6), at(94, 240, -8), at(99, 180, -8), at(104, 110, -6), at(112, 40, -4)], { ...G, r: 3.6, seed: 9, deck: [R(0.12, 0.6, 6), R(0.5, 0.2, 6)] });
    garland(k, 'up.b', [at(-126, 200, 6), at(-104, 262, 4), at(-88, 300, 6), at(-70, 322, 6), at(-40, 340, 4)], { ...T, seed: 21 });
    garland(k, 'over.b', [at(-80, 324, 4), at(-66, 318, 6), at(-34, 336, 8), at(6, 322, 8), at(44, 338, 6), at(76, 318, 6), at(108, 330, 4)], { ...T, seed: 23, deck: [R(0.08, 0, 5.4), R(0.755, 0, 6), R(0.23, -0.9, 6.6), R(0.865, 0.5, 7.6)] });
    garland(k, 'down.b', [at(70, 334, 6), at(90, 312, 6), at(103, 270, 4), at(97, 214, 4), at(107, 160, 4)], { ...T, seed: 25, deck: [R(0.3, 0, 5.4)] });
    // Shoots that hang into the picture. Each springs from the middle of the hoop and hangs on that spot, so that it swings there and never comes off.
    ([[[-80, 326, -2], [-73, 306, 6], [-74, 292, 8]], [[-105, 258, -4], [-90, 263, 2], [-80, 257, 5], [-72, 260, 8]], [[-46, 333, 2], [-48, 314, 8], [-46, 304, 8]], [[3, 331, 2], [7, 316, 8], [14, 312, 8]], [[33, 331, 2], [34, 312, 8], [39, 304, 8]], [[60, 327, 0], [62, 310, 6], [59, 302, 8]], [[89, 318, -4], [82, 300, 6], [78, 290, 8]], [[95, 264, -6], [84, 254, 4], [80, 242, 6]], [[-110, 232, -6], [-97, 230, 1], [-90, 216, 5], [-93, 202, 6]], [[96, 218, -7], [88, 210, 4], [84, 200, 6]]] as V3[][]).forEach((p, i) => { const [x, y, z] = at(...p[0]); garland(k, `shoot${i}`, p.map((q): V3 => { const [a, b, c] = at(...q); return [a - x, b - y, c - z]; }), { at: [x, y, z], thin: true, leaf: 9, greens: BOWER, seed: i + 2, wind: 0.5, group: 'shoots' }); });
    for (const q of ['up', 'over', 'down']) k.again(`${q}1`, q, { at: [0, 16, -140], scale: 1.16, group: `${q}1` });

    // ---- the throne
    orchardThrone(k, 'throne', { at: [13, FLOOR - 1, -44], rot: [0, -42, 0], scale: 2.08, near: 1, seat: 36 });

    // ---- the Queen
    person(k, 'q', POSE, {
      ...PLACE, skin: 0xe8a070, face: { mood: 'glad', brow: 0x2c2028, lips: 0xb0483c, gaze: true }, hair: { style: 'none', color: 0x2a2230 },
      top: { color: RED, sleeves: 'none', neck: 'round', trim: GOLD },
      hands: { L: 'palm', R: 'palm', lines: false }, legs: { color: RED, shoe: 'none' },
    });
    crown(k, 'crown', { parent: 'q.skull', kind: 'queenPentacles', group: 'crown', y: 13.5, lean: 7, grow: 0.95 });
    // Black hair in two bands, and over it the green net of the veil.
    k.clay('hair', { parent: 'q.skull', group: 'q.hair', res: 2, soft: 0.5, turn: 0.15 }, (c) => {
      c.plate([[7, 6.6, 4.4, 0, -3.8], [11, 7.2, 7.2, 0, -1.4], [14, 6.6, 7.6, 0, -0.6]], 0x2a2230, { n: 12 });
      for (const s of [1, -1]) c.tube([[s * 1, 14.8, 6.2], [s * 4.4, 13, 4.6], [s * 6, 9, 1.8], [s * 6.4, 4, -0.4], [s * 6, -1, -2.4], [s * 5.6, -6, -3]], [0.7, 1.3, 1.7, 1.9, 1.8, 1], 0x2a2230);
    });
    // Her eyes are on the coin: lids lowered, until she looks up.
    k.clay('lids', { parent: 'q.skull', group: 'q', res: 3.2, soft: 0.3, turn: 0.1 }, (c) => { for (const s of [1, -1]) { c.sheet((u, v) => { const x = lerp(1.1, 4.8, u); return [s * x, lerp(9.5, 8.1 + 1.4 * (u - 0.45) ** 2, v), (x < 2.8 ? 5.75 : lerp(5.75, 3.3, (x - 2.8) / 2)) + 0.25 * v]; }, 0.4, 0xdc9468); c.tube([[s * 1, 8.5, 6.1], [s * 2.2, 8, 6.2], [s * 3.4, 8, 5.6], [s * 5, 8.7, 3.6]], [0.26, 0.4, 0.4, 0.24], 0x2a1c28); } });
    // The white sleeves are gathered in a gold band.
    for (const [q, s] of [['L', 1], ['R', -1]] as const) k.clay(`sleeve${q}`, { parent: `q.fore${q}`, group: 'q', res: 2, soft: 0.6, turn: 0.1 }, (c) => {
      const mark = (x: number, y: number, z: number) => { const a = (Math.atan2(x, z) / 6.2832 + 0.5) * 9, n = Math.floor(a); return Math.abs(a - n - 0.5) < 0.1 && ((y / 7 + hash(n, 4, s) * 3 + 9) % 1) < 0.6 ? 0x4a3f56 : WHITE; };
      c.plate([[-19, 2.8, 3], [-17, 3.8, 4.2, 0, -0.4], [-11, 5.2, 5.8, 0, -1.2], [-4, 5.8, 6.4, 0, -1.4], [3, 5.4, 5.8, 0, -0.6], [6, 3, 3]], mark, { n: 9 }); c.plate([[-20.4, 2.6, 2.9], [-18.6, 2.9, 3.2]], GOLD, { n: 9 });
    });
    for (const [q, s] of [['L', 1], ['R', -1]] as const) k.clay(`upper${q}`, { parent: `q.arm${q}`, group: 'q', res: 1.8, soft: 0.6, turn: 0.1 }, (c) => c.plate([[-23, 5, 5.4], [-19, 6.2, 6.6, s * 0.4], [-10, 5.7, 5.9, s * 0.3], [-4, 5, 5.2], [1, 4.4, 4.8], [4, 2.6, 3]], (x, y, z) => { if (y > -4.6) return y < -3.8 ? WINE : RED; const a = (Math.atan2(x, z) / 6.2832 + 0.5) * 8, n = Math.floor(a); return Math.abs(a - n - 0.5) < 0.1 && ((y / 8 + hash(n, 6, s) * 3 + 9) % 1) < 0.55 ? 0x4a3f56 : WHITE; }, { n: 9 }));
    for (const [i, [x, y, z, a]] of [[-41, 60.5, 56, -62], [-60, 68.5, 14, -66]].entries()) k.clay(`slipper${i}`, { at: at(x, y, z), rot: [8, a, 0], group: 'q', res: 1.4, soft: 0.5 }, (c) => c.profile([[-14, -3], [-10, 8], [2, 6], [12, 1], [17, -3]], (X, Z) => Math.abs(X) - 7 + Math.max(0, Z + 2) * 0.36, 0xc52f2a));
    const net = (x: number, y: number, edge: number): number => { if (edge < 0.9) return 0x8fc46c; const a = (x + y * 0.12) / 2.7, b = (y - x * 0.12) / 2.9; return Math.abs(a - Math.floor(a) - 0.5) < 0.27 && Math.abs(b - Math.floor(b) - 0.5) < 0.27 ? 0x6fa65e : NET; };
    k.clay('veil', { parent: 'q.skull', group: 'veil', res: 1.9, turn: 0.2 }, (c) => c.sheet(facet((u, v) => {
      const i = Math.round(u * 14), a = Math.PI + (i / 14 - 0.5) * lerp(4.3, 3.5, v), r = 1 + (i & 1 ? 0.05 : -0.05) * (0.3 + 1.6 * v);
      return [Math.sin(a) * (8 + 5.2 * v) * r, 14.8 - 27 * v, -1 + Math.cos(a) * (8.4 + 3.6 * v) * r - 3 * v];
    }, 14, 5), 0.9, (u, v, side) => (side > 0 ? 0x244638 : net(u * 62, v * 58, Math.min(u, 1 - u) * 62))));

    const on = { who: 'q', pose: POSE, place: PLACE, at }, hips = { ...on, joint: 'hips' as const }, body = { ...on, joint: 'body' as const };
    cloth(k, 'lap', hips, [
      [[-8, 168, -48], [-2, 172, -40], [4, 172, -32], [12, 170, -22], [20, 168, -12], [30, 160, -8], [35, 142, -18]],
      [[-34, 152, -34], [-28, 160, -26], [-20, 160, -14], [-8, 155, -2], [4, 158, 12], [16, 150, 16], [22, 136, 4]],
      [[-63, 142, -4], [-57, 151, 10], [-47, 152, 18], [-38, 145, 24], [-26, 151, 48], [-15, 146, 50], [-11, 134, 38]],
      [[-64, 112, -2], [-58, 112, 15], [-48, 111, 21], [-39, 109, 26], [-26, 110, 56], [-16, 108, 52], [-10, 106, 36]],
      [[-68, 70, -6], [-59, 66, 16], [-48, 67, 24], [-38, 68, 32], [-27, 62, 60], [-16, 65, 56], [-9, 71, 36]],
    ], (x, y) => (LAP(x, y) ? WINE : RED), { nu: 30, nv: 9, fold: 1.8, res: 1.6, turn: 0.2, back: 0x8c2430, amp: [0.2, 0, 0.3] });
    cloth(k, 'bodice', body, [
      [[-32, 214, -48], [-21, 229.5, -18], [-3, 230, -4], [14, 236, -4], [32, 220, -20]], [[-30, 212, -44], [-20, 212, -4], [-3, 212, 4], [14, 212, 6], [30, 212, -14]],
      [[-26, 194, -36], [-18, 194, 0], [-3, 194, 10], [14, 194, 10], [28, 194, -10]], [[-22, 168, -30], [-14, 166, 2], [0, 164, 14], [16, 164, 12], [30, 166, -10]],
    ], (x, y) => {
      const a = x - lapelL(y), b = lapelR(y) - x;
      if (y > 199 && a > 0 && b > 0) return a < 0.9 || b < 0.9 ? WINE : y > 210.6 && y < 215.4 ? (y > 214.4 || y < 211.6 ? WINE : RED) : Math.abs((((x + 50 + (y - 214) * 0.04 * x) / 3.2) % 1) - 0.5) < 0.12 && y > 217 ? 0x6b5f78 : WHITE;
      return Math.min(Math.abs(a), Math.abs(b)) < 0.7 && y < 199 && y > 176 ? WINE : BODICE(x, y) ? WINE : RED;
    }, { nu: 22, nv: 6, fold: 1, res: 2, turn: 0.12, back: 0x8c2430 });
    // The veil comes down behind her arm to the seat; its other end lies out over the edge and on the grass.
    cloth(k, 'mantle', body, [
      [[13, 240, -22], [20, 246, -34], [26, 248, -52]], [[33, 226, -6], [45, 222, -20], [52, 214, -44]], [[38, 198, -2], [51, 197, -16], [60, 192, -42]], [[38, 173, -4], [51, 173, -18], [62, 167, -44]], [[35, 150, -10], [47, 149, -22], [57, 147, -46]],
    ], (x, y) => { const l0 = table([[150, 45], [173, 50], [197, 50], [222, 41], [246, 17]], y); return Math.abs(x - l0) < 1.3 ? 0x9ccb70 : net(x, y, 9); }, { nu: 10, nv: 8, fold: 1.6, res: 1.9, back: 0x244638, group: 'veil' });
    const HEM = pen([{ p: [[-10, 131], [-11, 110], [-8, 92], [-5, 74]], w: 0, t: [3.4, 0.4] }, { p: [[2, 128], [-1, 110], [2, 90], [6, 72]], w: 0.6 }, { p: [[8, 88], [9, 74], [6, 60]], w: 0, t: [-3, 1] }], 4);
    cloth(k, 'end', hips, [[[-11, 135, 42], [0, 137, 34], [14, 138, 22], [26, 139, 8]], [[-13, 114, 44], [-5, 114, 40], [4, 114, 32], [9, 116, 24]], [[-12, 92, 46], [-4, 90, 42], [3, 90, 36], [8, 92, 28]], [[-9, 72, 50], [-1, 70, 46], [6, 71, 42], [11, 74, 34]], [[-15, 58, 60], [-6, 55, 56], [4, 57, 52], [12, 64, 42]]],
      (x, y) => (HEM(x, y) ? 0x2f5a44 : GREEN), { nu: 9, nv: 9, fold: 1.8, res: 1.8, back: 0x4d7d50, group: 'veil' });

    // ---- the coin on her knee
    k.pivot('hold', { at: [COIN[0], COIN[1] - 20, COIN[2]], rot: [-6, -6, 0], group: 'coin' });
    pentacle(k, 'coin', { parent: 'hold', at: [0, 20, 0], r: 21.8, group: 'coin' });
    k.lamp({ at: [COIN[0] - 6, COIN[1] + 6, COIN[2] + 34], color: 0xffe08a, radius: 110, power: 0.5 });

    // ---- the hare and the flowers
    k.pivot('run', { at: NEAR, rot: [0, Math.atan2(-(NEAR[2] - HOME[2]), NEAR[0] - HOME[0]) * 57.3, 0] });
    rabbit(k, 'hare', { parent: 'run', scale: 1.5, coat: 0xc05330, mark: 0x702a26 });
    for (const [i, [x, y, kind, h, r]] of BED.entries()) flower(k, `f${i}`, { at: ground(x, y), kind, h, r, seed: i + 2, leaves: 3, lean: 0.12 * (i % 2 ? 1 : -1), face: [0.1 * (i % 3 - 1), 0.5, 1], wind: 0.7, greens: [0xa3c05a, 0x6d9a50, 0x47744a, 0x274436] });
    grass(k.clay.bind(k));
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    // The coin turns in her hands, and its light runs over the grass.
    const [turn, nod] = keys(t, [[0, 0, 0], [0.05, 0, 0], [0.11, 1, 0.3], [0.17, -0.7, 0], [0.24, 0, 0], [0.8, 0, 0], [0.88, 0.5, 0.2], [0.95, 0, 0]]);
    r.turn('hold', -3 * nod, 9 * turn, 1.5 * turn); r.lamp(0, 0.35 + bump(t, 0.06, 0.2) + 0.5 * bump(t, 0.82, 0.95));
    for (const [i, [x, , , h]] of BED.entries()) {
      const eaten = i === SNACK, a = 0.13 + 0.22 * (1 - Math.abs(x + 4) / 100), [s] = keys(t, [[0, 0.001], [a, 0.001], [a + 0.05, 1.14], [a + 0.075, 1], [0.8 + 0.1 * hash(i, 3), 1], [0.9 + 0.08 * hash(i, 3), 0.001]]);
      const bite = eaten ? (t > 0.7 ? 0.001 : t > 0.6 ? 0.45 : t > 0.565 ? 0.7 : t > 0.53 ? 0.86 : 1) : 1;
      r.show(`f${i}`, s * bite > 0.02); r.scale(`f${i}`, Math.max(0.02, s * bite)); r.turn(`f${i}`, 0, 0, eaten ? 9 * bump(t, 0.52, 0.55) - 9 * bump(t, 0.555, 0.585) + 9 * bump(t, 0.59, 0.62) : 3 * wave(t, 2, h)); }
    // The hare.
    const u = keys(t, [[0, 0], [0.31, 0], [0.47, 1], [0.99, 1]])[0], v = keys(t, [[0, 0], [0.75, 0], [0.88, 1], [0.99, 1]])[0], about = keys(t, [[0, 0], [0.71, 0], [0.75, 1], [0.99, 1]])[0], home = keys(t, [[0, 0], [0.9, 0], [0.945, 1], [0.99, 1]])[0];
    if (t < 0.31 || home >= 0.999) { moveRabbit(r, 'hare', t); r.move('hare', -way, 0); r.move('run', 0, dy); }
    else if (t < 0.47) { moveRabbit(r, 'hare', t, { act: 'bound', u, way, hops: 3 }); r.move('run', 0, dy * (1 - u)); }
    else if (v === 0) { moveRabbit(r, 'hare', t, { phase: 0.12 }); r.turn('run', 0, 180 * about, 0); r.move('run', 0, 7 * Math.sin(about * Math.PI)); }
    else { r.turn('run', 0, 180, 0); r.move('run', 0, dy * v); if (v < 1) moveRabbit(r, 'hare', t, { act: 'bound', u: 1 + v, way, hops: 3 }); else { moveRabbit(r, 'hare', t); r.move('hare', way, 7 * Math.sin(home * Math.PI)); r.turn('hare', 0, 180 * home, 0); } }
    // The Queen: to the coin, to the hare, and back.
    const [see] = keys(t, [[0, 0], [0.6, 0], [0.655, 1], [0.74, 1], [0.82, 0]]);
    idle(r, 'q', t, { calm: 0.7, blinks: [0.24, 0.63, 0.8], gaze: t > 0.585 && t < 0.77 ? 1 : 0 }); strike(r, 'q', POSE, blend(POSE, GLANCE, see));
    for (let i = 0; i < 10; i++) r.turn(`shoot${i}`, 0, 0, 4 * wave(t, 2, i * 0.23));
    for (let i = 0; i < 4; i++) r.move(`wisp${i}`, 20 * wave(time, 1, i * 0.23), 0, 0);
    r.show('lids', see < 0.3); r.camera(5 * wave(time, 1), 2 * wave(time, 1, 0.25) - 12 * bump(t, 0.3, 0.8), -16 * bump(t, 0.3, 0.8));
  },
  audio: { root: 'D3', scale: 'major', space: 0.3, layers: [{ type: 'birdsong', gain: 0.4 }, { type: 'bees', gain: 0.2 }, { type: 'breeze', gain: 0.3 }, { type: 'pad', gain: 0.14, tone: 0.6 }], events: [{ type: 'chime', gain: 0.2, at: 0.1 }, { type: 'sparkle', gain: 0.24, at: [0.16, 0.24] }, { type: 'footstep', gain: 0.22, at: [0.359, 0.397, 0.438, 0.79, 0.82, 0.854] }] },
});
const BED: readonly (readonly [number, number, 'rose' | 'daisy' | 'poppy' | 'star', number, number])[] = [[-91, 20, 'poppy', 26, 6.4], [-82, 25, 'poppy', 18, 5], [-88, 33, 'daisy', 15, 4.4], [-57, 41, 'daisy', 20, 5.6], [-49, 35, 'star', 16, 5], [-28, 46, 'rose', 16, 5], [-21, 37, 'rose', 24, 6.6], [-13, 31, 'daisy', 15, 4.6], [3, 35, 'rose', 21, 6.4], [47, 20, 'star', 25, 6.4], [55, 26, 'star', 17, 5], [40, 28, 'poppy', 15, 4.6]];
const SNACK = 8;
/** Grass: short blades in a few patches, as Smith strokes them. */
function grass(clay: (n: string, o: object, f: (c: Clay) => void) => unknown): void {
  clay('grass', { group: 'grass', res: 1.4, shadow: false, ink: false }, (c) => {
    for (const [X, Y, w, d, n] of [[24, 49, 34, 7, 70], [70, 40, 40, 6, 60], [-84, 34, 24, 6, 50], [56, 8, 60, 8, 110], [-40, 46, 26, 5, 40], [-60, 4, 60, 5, 60]] as const) for (let i = 0; i < n; i++) {
      const [x, y, z] = ground(X + (hash(i, X, 1) - 0.5) * w, Y + (hash(i, X, 2) - 0.5) * d), h = 5 + 5 * hash(i, X, 3), q = (hash(i, X, 4) - 0.5) * 3, col = mix(0x5f8f4a, 0xb2c25c, hash(i, X, 5));
      kite(c, [x - 0.8, y - 0.6, z], [x + 0.8, y - 0.6, z], [x + q - 0.2, y + h, z + 0.4], [x + q + 0.2, y + h, z + 0.4], col);
    }
  });
}
