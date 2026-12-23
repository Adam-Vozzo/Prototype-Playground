/**
 * King of Pentacles. Whatever he touches ripens. He pats his coin once: the grapes printed on his robe swell, ring after ring, down to the hem;
 * the vines on the wall take it up, and every green bunch turns purple. It reaches his foot, and the stone boar under it opens an eye,
 * comes to life, and eats the nearest bunch. The King looks, and puts his foot down. Stone again. Then the ripe fruit falls.
 * Kept from Smith's card: the black throne with its two bulls' heads and the bulls on the posts, the robe of grapes, leaves and curling
 * blue lines that grows into the garden, the orange band of the cape, red hood, laurel and crown of roses, the coin on his knee,
 * the sceptre with its globe, one leg in armour, the grey wall, his castle with red and green roofs, the yellow sky.
 */
import { curve, facet, type Clay, type P2, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { bump, defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { cloth, pen, pin } from '../../models/cloth';
import { crown } from '../../models/crowns';
import { cloud } from '../../models/nature';
import { idle, level, offer, person, POSES, reach, strike, type Place, type Pose } from '../../models/people';
import { kite } from '../../models/places';
import { bush, flower, garland, grapes, roundTree, spot as grow, type Greens } from '../../models/plants';
import { pentacle } from '../../models/regalia';
import { bullThrone } from '../../models/thrones';
import { castle } from '../../models/towns';

const LOOP = 12, DRAWINGS = 96, H = 341, LEAN = 5, S = 2.52;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, H, LEAN);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const table = (p: readonly (readonly [number, number])[], x: number) => { let i = 0; while (i < p.length - 2 && x > p[i + 1][0]) i++; const [a, b] = [p[i], p[i + 1]]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]))); };
const ROBE = 0x33254c, SHADE = 0x231937, BLUE = 0x86bccd, LEAF = 0x93c456, DEEP = 0x5f9a50, WINE = 0xa03350, SWELL = 0xe0607c, BAND = 0xeda45e, RED = 0xcf3230, STEEL = 0xd5e6ee, STONE = 0xb7abb3, GOLD = 0xf0cf52;
const STEP = at(0, 52, 10)[1], GROUND = at(0, 4, 100)[1];

// ---- the King
const PLACE: Place = { at: [6, at(0, 150, -44)[1], -44], rot: [0, 0, 0], scale: S, seated: true };
const COIN = at(37.6, 159.6, 42), GRIP = at(-51.5, 153, 40), GLOBE = at(-54, 192, 38), SHAFT: V3 = [GLOBE[0] - GRIP[0], GLOBE[1] - GRIP[1], GLOBE[2] - GRIP[2]];
/** `up` lifts the hand off the coin, `foot` the foot in armour (card units), `turn` and `nod` his head, `lean` his weight. */
const sit = (up: number, foot: number, turn: number, nod: number, lean: number): Pose => {
  let p: Pose = { ...POSES.sit, body: [3 + lean, 0, 0], head: [nod, turn, 3], footL: [14, 52, 0] };
  p = reach(p, PLACE, 'footL', at(49, 57 + foot, 66), { bend: [0.16, 1, 0.8] }); p = { ...p, footL: [16, 50, 0] };
  p = reach(p, PLACE, 'footR', at(-24, 44, 34), { bend: [-0.2, 1, 0.8] });
  p = reach(p, PLACE, 'handR', GRIP, { grip: SHAFT, bend: [-1, -0.7, -0.4] });
  return offer(p, PLACE, 'handL', at(41 + up * 0.2, 189 + up, 38), { fingers: [-0.2, -0.75 + 0.03 * up, 0.6], palm: [-0.1, -0.5, -0.9], bend: [1, -0.6, -0.2] });
};
const POSE = sit(0, 0, 14, 13, 0);

// ---- his clothes, cut to the picture
type Rows = readonly (readonly V3[])[];
const CAPE: Rows = [
  [[-14, 238, -46], [-10, 229, -24], [0, 222, -14], [9, 220, -12], [20, 224, -16], [29, 231, -26], [33, 240, -46]], [[-36, 220, -46], [-26, 216, -18], [-8, 211, -3], [8, 209, 1], [25, 213, -3], [39, 220, -20], [47, 224, -46]], [[-50, 203, -46], [-34, 196, -7], [-14, 192, 7], [6, 190.5, 11], [24, 197, 7], [41, 206, -8], [55, 213, -44]],
];
const BODY: Rows = [
  [[-44, 208, -46], [-28, 202, -13], [-10, 198, -3], [6, 196, 1], [24, 202, -3], [40, 208, -15], [52, 212, -46]], [[-46, 172, -46], [-30, 170, -11], [-12, 168, 1], [6, 168, 5], [24, 170, 1], [42, 172, -11], [55, 172, -44]], [[-50, 138, -36], [-32, 134, -3], [-12, 131, 11], [6, 129, 15], [26, 133, 11], [44, 136, 1], [60, 136, -34]],
];
const LAP: Rows = [
  [[-50, 148, -46], [-32, 148, -12], [-13, 147, -4], [6, 146, -2], [25, 147, -4], [44, 148, -12], [58, 146, -46]], [[-52, 122, 0], [-38, 124, 34], [-23, 123, 47], [4, 116, 36], [25, 126, 46], [44, 131, 48], [62, 122, 4]],
  [[-51, 92, 14], [-39, 94, 45], [-24, 94, 52], [3, 91, 47], [20, 95, 55], [32, 98, 62], [39, 99, 58]], [[-53, 58, 30], [-39, 56, 57], [-20, 56, 63], [1, 56, 63], [18, 58, 69], [30, 60, 74], [37, 63, 68]], [[-64, 30, 50], [-44, 22, 73], [-21, 20, 79], [0, 19.5, 82], [14, 21, 84], [26, 24, 84], [35, 30, 76]],
];
const FLAP: Rows = [[[43, 131, 30], [55, 129, 22], [64, 120, -6]], [[45, 102, 34], [56, 100, 24], [67, 94, 0]], [[51, 77, 34], [60, 75, 26], [69, 70, 4]], [[56, 57, 34], [63, 54, 28], [71, 50, 8]]];
const LINES = pen([
  { p: [[-19, 190], [-21.5, 164], [-26.5, 138]] }, { p: [[-10.3, 185], [-11.6, 159], [-9, 150], [-10, 136]], w: 0.55 }, { p: [[1, 189], [1.6, 160], [1, 139]] }, { p: [[9.6, 183], [11.4, 158], [10.8, 135]], w: 0.55 },
  { p: [[-22.8, 113], [-16, 116.6], [-10, 115.4], [10.8, 116], [28, 119], [37, 126.6], [48, 130], [59, 124], [64, 110]], w: 0.85 }, { p: [[10.8, 123], [30.7, 130.4], [44.4, 136], [56.8, 131.6]], w: 0.6 }, { p: [[-39, 119], [-37.7, 101.8], [-42.8, 81.3], [-46, 61], [-49, 42], [-55, 30]] },
  { p: [[-28, 103], [-27, 98.6], [-26.3, 81], [-28.6, 53], [-36.5, 36], [-44.3, 22]] }, { p: [[-15.3, 89], [-20.8, 70], [-22.4, 48], [-30, 32], [-38, 23]], w: 0.6 }, { p: [[-15.3, 81], [-9.8, 51.5], [-3.5, 34], [5.9, 21.7]], w: 0.85 },
  { p: [[-9.8, 108], [4.3, 94], [12.2, 78], [19.2, 75]], w: 0.7 }, { p: [[27.9, 112.7], [18.4, 83]], w: 0.7 }, { p: [[36, 99], [30.6, 78], [29.4, 54.6], [25, 34], [27, 25]], w: 0.8 }, { p: [[34, 122], [46.7, 112], [55, 92], [57.7, 70]], w: 0.8 }, { p: [[53, 122], [61, 104], [63, 83], [64, 60]], w: 0.6 },
  // Curls that belong to the vine.
  ...([[-13, 176, 1], [15, 168, -1], [-24, 152, 1], [20, 141, 1], [-6, 104, -1], [-4, 62, 1], [-34, 44, 1], [22, 64, -1], [-26, 208, 1], [16, 205, 1]] as const).map(([x, y, s]) => ({ p: [[x, y + 6], [x + 3 * s, y + 5], [x + 3.4 * s, y + 2], [x + 0.6 * s, y + 1.6], [x + 0.4 * s, y - 1.4], [x + 3.4 * s, y - 2], [x + 3 * s, y - 5.4], [x, y - 6]] as P2[], w: 0.42 })),
]);
const hem = (x: number) => table([[-50, 202.6], [-26, 194.4], [-1, 191.8], [20, 197.6], [37, 205.4], [55, 214]], x);

/** A drawing of the cloth's folds: how near it is to us at a spot of the card. */
const depth = (rows: Rows, nu: number, nv: number, fold: number) => {
  const q: V3[][] = Array.from({ length: nu + 1 }, (_, i) => Array.from({ length: nv + 1 }, (_, j) => { const u = i / nu, v = j / nv, p = curve(rows.map((r) => curve(r, u * (r.length - 1))), v * (rows.length - 1)); return [p[0], p[1], p[2] + (i & 1 ? 1 : -1) * fold * (0.25 + v) * (0.6 + 0.7 * hash(i, 4))] as V3; }));
  return (x: number, y: number): number => {
    let best = -1e9;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = q[i][j], b = q[i + 1][j], c = q[i][j + 1], d = q[i + 1][j + 1]; if (x < Math.min(a[0], c[0]) - 1 || x > Math.max(b[0], d[0]) + 1 || y > Math.max(a[1], b[1]) + 1 || y < Math.min(c[1], d[1]) - 1) continue;
      for (const [A, B, C] of (i + j) % 2 === 0 ? [[a, b, c], [d, c, b]] : [[b, a, d], [c, d, a]]) { const D = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]), s = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / D, t = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / D; if (s > -0.06 && t > -0.06 && 1 - s - t > -0.06) best = Math.max(best, s * A[2] + t * B[2] + (1 - s - t) * C[2]); } }
    return best;
  };
};
type Lay = (x: number, y: number, off: number) => V3;
const vine = (c: Clay, P: Lay, x: number, y: number, s: number, turn: number, col: number, vein: number): void => {
  const q = (a: number, r: number, off = 3.4) => P(x + Math.sin(a + turn) * r * s, y + Math.cos(a + turn) * r * s, off), O = P(x, y, 3.6);
  for (const [a, r] of [[0, 1], [1.15, 0.9], [-1.15, 0.9], [2.25, 0.72], [-2.25, 0.72]] as const) { kite(c, O, q(a + 0.55, 0.48), q(a - 0.55, 0.48), q(a, r), col); if (Math.abs(a) < 2) kite(c, q(a + 0.09, 0.12, 3.9), q(a - 0.09, 0.12, 3.9), q(a + 0.02, 0.7, 3.9), q(a - 0.02, 0.7, 3.9), vein); }
};
const berry = (c: Clay, P: Lay, x: number, y: number, r: number, col: number, off: number): void => { const q = (i: number) => P(x + Math.sin((i / 6) * 6.2832) * r, y + Math.cos((i / 6) * 6.2832) * r, off); kite(c, q(5), q(4), q(0), q(3), col); kite(c, q(0), q(3), q(1), q(2), col); };
const LEAVES: readonly (readonly [0 | 1 | 2 | 3, number, number, number, number])[] = [
  [0, -20, 220, 7, 0.4], [0, -30, 206, 7.4, -0.3], [0, 32, 226, 6, -0.5], [0, 34, 212, 6.2, 0.3], [1, 27, 187, 5.6, 0.5], [1, -2, 181, 7, 3.3], [1, -15, 146, 7, 0.6], [2, -30, 114, 7, 2.8], [2, -17, 110, 6, -0.7], [2, 25, 114, 7, 0.5], [2, 38, 116, 6, -0.4],
  [2, -19, 94, 7, 0.2], [2, 8, 96, 6, 2.7], [2, 27, 82, 5.6, 0.2], [2, 4, 69, 7.6, 2.9], [2, -42, 53, 6.4, 0.3], [2, 22, 47, 7, -0.6], [2, -20, 37, 6.6, 0.1], [2, 10, 30, 7, 2.8], [2, -47, 33, 5.4, 1.4], [3, 62, 114, 5, 2.6], [3, 60, 84, 5, 0.3],
];
const BUNCHES: readonly (readonly [0 | 1 | 2 | 3, number, number])[] = [[0, -6, 213], [0, 23, 211], [0, 41, 221], [0, -39, 213], [1, -33, 186], [1, -5, 166], [1, 17, 180], [1, -30, 153], [1, 18, 147], [2, -14, 131], [2, 11, 107], [2, 48, 122], [2, -35, 72], [2, 11, 53], [2, 15, 86], [2, -14, 60], [2, -44, 40], [2, -10, 26], [2, 33, 70], [2, -7, 84], [2, -40, 104], [3, 57, 100], [3, 65, 70]];
const ZONES = 9, PALM: P2 = [40, 184], zone = (x: number, y: number) => clamp(Math.floor(Math.hypot(x - PALM[0], y - PALM[1]) / 19), 0, ZONES - 1);

// ---- fruit that ripens: place on the card, length, moment
const FRUIT: readonly (readonly [number, number, number, number, number])[] = [[-91, 176, -84, 17, 0.3], [-79, 201, -86, 15, 0.34], [-100, 206, -86, 15, 0.36], [-99, 84, -24, 17, 0.27], [-90, 62, -10, 16, 0.25], [97, 128, -30, 18, 0.29], [92, 94, -14, 17, 0.26], [101, 62, 6, 17, 0.24], [91, 48, 86, 17, 0.4]];
const TREAT = FRUIT.length - 1, BOAR = [at(40, 12, 60)[0], GROUND, 60] as V3;

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(LEAN); k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xf6e7a0], [0, 0xf5e27c], [0.35, 0xf2da5a], [1, 0xe9c845]] });
    k.light({ dir: [-0.46, 0.66, 0.62], tones: [[0.42, 0.36, 0.52], [0.68, 0.62, 0.74], [1, 1, 1]], ink: 0.62, area: { r: 210, at: [0, 140, 0] }, fog: { color: 0xf2e0a0, near: 1000, far: 3000, max: 0.35 } });
    k.world({ eye: [-4, 178, 570], at: [0, 170, -10], fit: [236, 372], yaw: 36, pitch: [-8, 30] });

    // ---- a court of grey flags in the grass, the wall, and what lies behind it
    const path = (x: number, z: number) => Math.abs(x + 4 + 16 * (noise(z / 50, 3) - 0.5)) < 92 - Math.max(0, z - 130) * 0.05;
    k.land({ rect: [-900, -132, 900, 470], cell: 20, texel: 1.2, height: (x, z) => GROUND - Math.max(0, z - 120) * 0.05 + 1.2 * noise(x / 40, z / 40), color: (x, z) => {
      const n = noise(x / 70 + 3, z / 26);
      if (!path(x, z)) { const i = Math.floor(x / 8), j = Math.floor(z / 7); return hash(i, j, 2) > 0.8 && Math.hypot(x / 8 - i - 0.5, z / 7 - j - 0.5) < 0.2 ? 0x4d7a46 : n > 0.6 ? 0x9cbb58 : 0x7ea650; }
      const q = z / 34 + 0.12 * noise(x / 60, 2), r = Math.floor(q), o = x / (44 + 16 * hash(r, 9)) + hash(r, 3) + 0.06 * noise(z / 14, r), m = Math.floor(o), e = Math.min(q - r, r + 1 - q) * 34, f = Math.min(o - m, m + 1 - o) * 50;
      return Math.min(e, f) < 1.1 + 1.6 * noise(x / 15, z / 15) ? (hash(m, r, 7) > 0.6 ? 0x7ea650 : 0x8b7f8c) : [0xcdc2c4, 0xc3b7bc, 0xd6ccca][Math.floor(hash(r, m, 4) * 3)];
    } });
    k.land({ rect: [-1300, -1000, 1300, -134], cell: 20, texel: 2, height: (x, z) => at(0, table([[-1000, 172], [-560, 166], [-300, 152], [-134, 120]], z), z)[1] + 8 * noise(x / 120, z / 90), color: (x, z) => (Math.abs(z + 420 + 40 * Math.sin(x / 160)) < 60 && x < 160 ? 0x78bcd4 : noise(x / 90, z / 40) > 0.5 ? 0x9cbb58 : 0x86a850) });
    const W = -112, WY = at(0, 163, W)[1], WALL = 0xc9bfc4;
    k.clay('wall', { group: 'wall', res: 0.7 }, (c) => {
      c.slab([-900, GROUND - 6, W - 16], [900, WY - 9, W], [24, 1, 1], () => WALL); c.slab([-900, WY - 9, W - 20], [900, WY, W + 4], [30, 1, 1], (x, y) => (y > WY - 1 ? 0xefe6e6 : hash(Math.floor(x / 60), 3) > 0.7 ? 0xd4cacd : 0xddd3d6));
      for (let i = 0; i < 190; i++) { const x = (i - 95) * 7 + 3 * hash(i, 1), h = 8 + 34 * hash(i, 2) ** 2, y = WY - 10 - 6 * hash(i, 4); kite(c, [x, y - h, W + 0.6], [x + 1.1, y - h, W + 0.6], [x, y, W + 0.6], [x + 1.1, y, W + 0.6], 0x8e8391); }
    });
    const ridge = (n: string, z: number, top: readonly (readonly [number, number])[], foot: number, cols: readonly [number, number, number]) => k.clay(n, { group: n, res: 0.55, ink: 'soft', shadow: false }, (c) => {
      for (let i = 0; i < top.length - 1; i++) { const [a, b] = [top[i], top[i + 1]]; kite(c, at(a[0], foot, z + 90), at(b[0], foot, z + 90), at(a[0], a[1], z), at(b[0], b[1], z), b[1] < a[1] - 1.4 ? cols[1] : cols[0]);
        for (let j = 0; j < 2; j++) { const u = hash(i, j, 5), x = lerp(a[0], b[0], u), y = lerp(lerp(a[1], b[1], u), foot, 0.2 + 0.4 * hash(i, j, 7)), l = 7 + 9 * hash(i, j, 9); kite(c, at(x, y, z + 92), at(x + l, y - 2, z + 92), at(x, y + 1, z + 92), at(x + l, y - 1.2, z + 92), cols[2]); } }
    });
    ridge('hills', -980, [[-460, 176], [-380, 196], [-330, 184], [-270, 204], [-216, 188], [-170, 198], [-130, 186], [-98, 202], [-80, 196], [-64, 184], [-20, 178], [40, 186], [68, 200], [90, 190], [140, 180], [200, 196], [260, 184], [330, 202], [420, 180]], 164, [0x6db2cc, 0x559cbb, 0x2f5f80]);
    ridge('green', -760, [[-420, 168], [-330, 186], [-240, 176], [-160, 192], [-110, 212], [-92, 206], [-74, 186], [-40, 172]], 158, [0xa6c65e, 0x86aa50, 0x55803f]);
    castle(k, 'castle', 'pentacles-14', { at: at(85, 158, -300), scale: 1.12, ink: 'soft' });
    for (const [i, [x, y, z, w]] of [[-240, 580, -900, 460], [260, 660, -1000, 520], [-560, 430, -900, 460], [600, 470, -900, 480]].entries()) cloud(k, `wisp${i}`, { at: [x, y, z], w, h: w * 0.09, res: 0.16, kind: 'wisp', seed: 3 + i, flip: i % 2 > 0, colors: [0xfaf0b4, 0xf3e08c, 0xeccf6c] });
    ([[-270, -190, 180, 116, 3], [-420, -240, 200, 130, 5], [300, -200, 176, 112, 7], [450, -230, 190, 126, 9]] as const).forEach(([x, z, h, w, seed], i) => { roundTree(k, `tree${i}`, { at: [x, GROUND, z], h, w, trunk: 0.3, seed, far: true, greens: [0x9cbb58, 0x6b9850, 0x47744a, 0x2a4a3c], wind: 0.5 }); });

    // ---- his vines
    const G: Greens = [0xb2d160, 0x7fae54, 0x4d804c, 0x2d5040], wall = { shape: 'vine' as const, leaf: 15, r: 4, greens: G, wind: 0.5, loose: 1, cover: 0.8 };
    garland(k, 'wallL', [at(-114, 120, -90), at(-102, 158, -90), at(-88, 170, -88), at(-94, 192, -88), at(-82, 212, -90), at(-70, 204, -90), at(-72, 180, -88), at(-80, 160, -88)], { ...wall, thin: true, leaf: 17, seed: 4 });
    garland(k, 'wallL2', [at(-190, 150, -96), at(-150, 176, -92), at(-124, 168, -90), at(-106, 186, -90), at(-96, 212, -92)], { ...wall, thin: true, leaf: 16, seed: 6 });
    garland(k, 'wallR', [at(70, 158, -92), at(94, 164, -92), at(116, 156, -90), at(150, 172, -92), at(196, 158, -94)], { ...wall, leaf: 13, seed: 8 });
    k.clay('twig', { group: 'wallL', res: 1, turn: -0.2 }, (c) => { c.tube([at(-94, 200, -92), at(-90, 222, -90), at(-82, 232, -88), at(-79, 240, -88), at(-71, 239, -86)], [1.8, 1.5, 1.2, 1, 0.7], 0x4b3540); c.tube([at(-83, 230, -88), at(-76, 230, -86), at(-73, 233, -86)], [1, 0.8, 0.6], 0x4b3540); c.tube([at(-90, 221, -90), at(-96, 230, -88), at(-94, 235, -88)], [1.1, 0.9, 0.6], 0x4b3540); });
    const plot = (n: string, x: number, z: number, o: Parameters<typeof bush>[2]) => bush(k, n, { ...o, at: [at(x, 60, z)[0], GROUND - 2, z] });
    plot('left', -102, -34, { w: 66, h: 74, d: 26, leaf: 16, shape: 'vine', greens: G, seed: 5, wind: 0.5 }); plot('right', 104, -36, { w: 58, h: 98, d: 26, leaf: 24, shape: 'vine', greens: [0xc3da68, 0x93b958, 0x5c8f4c, 0x355a42], seed: 9, wind: 0.5 });
    k.again('left2', 'left', { at: [-190, GROUND - 2, -50], scale: 0.9 }); k.again('right2', 'right', { at: [196, GROUND - 2, -56], scale: 0.86 });
    garland(k, 'shoot', [at(100, 2, 74), at(95, 26, 70), at(99, 52, 62), at(91, 74, 56), at(96, 92, 50)], { ...wall, r: 2.4, leaf: 19, seed: 12, cover: 0.6 });
    ([[-99, 8, 24], [-91, 13, 30], [-103, 18, 26], [-86, 5, 22], [-95, 2, 28]] as const).forEach(([x, y, h], i) => { const z = 92 - i * 4 - y; const p = at(x, y, z); flower(k, `poppy${i}`, { at: [p[0], GROUND, z], kind: i % 2 ? 'rose' : 'poppy', r: 6, h, far: false, seed: i + 3, leaves: 3, face: [0.1, 0.5, 1], wind: 0.8 }); });

    // ---- the step and the throne of black stone
    k.clay('step', { group: 'step', res: 0.7 }, (c) => { const lip = 0x9b90a8; c.slab([-104, GROUND - 3, -104], [104, STEP - 4, 32], [8, 2, 5], (x, y, z) => (hash(Math.floor(x / 26), Math.floor(y / 9), Math.floor(z / 28)) > 0.6 ? 0x6e647e : 0x776c86)); c.slab([-108, STEP - 4, -108], [108, STEP, 36], [9, 1, 6], (_x, y) => (y > STEP - 1 ? 0x8d829a : lip)); });
    bullThrone(k, 'throne', { at: [-1, STEP - 15, -52], scale: 2.2, w: 78, stone: { base: 0x4b4463, top: 0x71698a, line: 0x8f87a6, dark: 0x2b2540 } });

    // ---- the King
    person(k, 'q', POSE, {
      ...PLACE, skin: 0xe8a676, face: { mood: 'calm', brow: 0x3a2328, lips: 0xb06050, gaze: true }, hair: { style: 'none', color: 0x4a2c20 },
      top: { color: ROBE, sleeves: 'wide', drop: 0.42, neck: 'high', lining: 0x5b4370, cuff: BLUE, sleevePaint: (u, v) => { const a = u * 7, n = Math.floor(a), b = v * 4 + hash(n, 3), m = Math.floor(b); return v > 0.95 ? BLUE : hash(n, m, 5) > 0.55 && Math.abs(((u * 63) % 1) - 0.5) < 0.24 && Math.abs(((v * 27) % 1) - 0.5) < 0.26 && Math.abs(a - n - 0.5) < 0.3 ? WINE : Math.abs(a - n - 0.06 * Math.sin(v * 9 + n)) < 0.035 ? BLUE : ROBE; } },
      hands: { R: 'fist', L: 'palm' }, legs: { color: ROBE, shoe: 'none' }, apart: ['L'],
    });
    crown(k, 'crown', { parent: 'q.skull', kind: 'kingPentacles', group: 'crown', y: 13, grow: 1.16, lean: 6 });
    k.clay('hood', { parent: 'q.skull', group: 'hood', res: 2, turn: 0.15 }, (c) => c.sheet(facet((u, v) => { const i = Math.round(u * 14), a = Math.PI + (i / 14 - 0.5) * lerp(4.4, 4.9, v), r = 1 + (i & 1 ? 0.04 : -0.03); return [Math.sin(a) * lerp(6.4, 8.4, Math.min(1, v * 2.2)) * r, 17 - 22 * v, -0.6 + Math.cos(a) * lerp(7, 8.6, Math.min(1, v * 2.2)) * r]; }, 14, 5), 1, (u, _v, side) => (side > 0 ? 0x7c1f2c : u < 0.06 || u > 0.94 ? 0x7c1f2c : RED)));
    k.clay('scarf', { parent: 'q.body', group: 'hood', res: 1.9, soft: 0.6, turn: 0.15 }, (c) => { for (const [y, rx, rz, w, dy, col] of [[37.4, 7.6, 7.2, 1.9, -2.2, 0xa82730], [34.8, 9.6, 8.8, 2.3, -2.6, RED], [32, 11, 10, 2.4, -3.2, 0xbb2b2e]] as const) c.tube(Array.from({ length: 17 }, (_, i): V3 => { const a = (i / 16) * 6.2832; return [Math.sin(a) * rx + 1, y + dy * Math.cos(a) + 0.5 * Math.sin(a * 3 + y), Math.cos(a) * rz]; }), w, (_x, b, z) => (Math.abs(b - y - 0.9 - dy * (z / rz)) < 0.32 && noise(_x / 5, y) > 0.35 ? 0x6a1522 : col)); });
    k.clay('tail', { ...level('q', POSE, PLACE, 'body', [0, 0, 0]), group: 'hood', res: 1.6, turn: 0.1 }, (c) => { const P = pin({ who: 'q', pose: POSE, place: PLACE, joint: 'body', at }), z = depth(CAPE, 22, 4, 1), q = ([X, Y]: P2, o = 4) => P(X, Y, z(X, Y) + o); kite(c, q([2, 204]), q([14, 204]), q([-7, 214], 5), q([21, 215], 5), 0x9c2430); kite(c, q([-7, 214], 5), q([21, 215], 5), q([-11, 224], 4), q([26, 226], 4), 0x9c2430); kite(c, q([5, 197]), q([10, 197]), q([2, 204]), q([14, 204]), 0x9c2430); for (const [a, b, d, e] of [[-4, 216, 5, 199], [17, 216, 10.4, 199], [4, 214, 7, 201]] as const) kite(c, q([a, b], 6.6), q([a + 1.2, b], 6.6), q([d, e], 4.8), q([d + 1.2, e], 4.8), 0x5c1220); });
    k.clay('lids', { parent: 'q.skull', group: 'q', res: 3.2, soft: 0.3, turn: 0.1 }, (c) => { for (const s of [1, -1]) { c.sheet((u, v) => { const x = lerp(1.1, 4.8, u); return [s * x, lerp(9.5, 8.1 + 1.4 * (u - 0.45) ** 2, v), (x < 2.8 ? 5.95 : lerp(5.95, 3.5, (x - 2.8) / 2)) + 0.25 * v]; }, 0.4, 0xdb976a); c.tube([[s * 1, 8.5, 6.2], [s * 2.2, 8, 6.35], [s * 3.4, 8, 5.8], [s * 5, 8.7, 3.8]], [0.26, 0.4, 0.4, 0.24], 0x2a1c28); } });

    const on = { who: 'q', pose: POSE, place: PLACE, at }, hips = { ...on, joint: 'hips' as const }, body = { ...on, joint: 'body' as const };
    const robe = (x: number, y: number) => (LINES(x, y) ? BLUE : noise(x / 9 + 4, y / 34) > 0.68 ? SHADE : ROBE);
    const cut = { nu: 26, nv: 5, fold: 1.5, res: 1.6, turn: 0.2, back: SHADE };
    cloth(k, 'gown', body, BODY, (x, y) => { const d = hem(x) - y; for (const X of [-24, -4, 13, 29]) if (d > 0 && Math.abs(x - X) < 2.7 && d < 8.6 - 0.25 * (x - X) ** 2) return BAND; return robe(x, y); }, cut);
    cloth(k, 'lap', hips, LAP, robe, { ...cut, nu: 30, nv: 10, fold: 1.9, res: 1.4, amp: [0.2, 0, 0.3] }); cloth(k, 'flap', hips, FLAP, robe, { ...cut, nu: 8, nv: 6 });
    cloth(k, 'cape', body, CAPE, (x, y) => { const d = y - hem(x); return d < 3.4 ? (d > 2.7 ? 0xb8703a : BAND) : robe(x, y); }, { ...cut, nu: 22, nv: 4, fold: 1 });
    // What is printed on them: leaves, and the bunches twice, as they are and swollen.
    const names = ['cape', 'gown', 'lap', 'flap'] as const, deep = [depth(CAPE, 22, 4, 1), depth(BODY, 26, 5, 1.5), depth(LAP, 30, 10, 1.9), depth(FLAP, 8, 6, 1.5)], pins = [pin(body), pin(body), pin(hips), pin(hips)];
    const lay = names.map((_, n): Lay => { let last = 0; return (x, y, off) => { const z = deep[n](x, y); if (z > -1e8) last = z; return pins[n](x, y, last + off); }; });
    names.forEach((n, j) => {
      k.clay(`${n}.leaves`, { parent: n, group: 'q', res: 2.4, shadow: false, ink: false, turn: -0.1 }, (c) => { for (const [m, x, y, s, a] of LEAVES) if (m === j) vine(c, lay[j], x, y, s, a, hash(x, y) > 0.35 ? LEAF : 0x7db35a, DEEP); });
      for (let z = 0; z < ZONES; z++) { const of = BUNCHES.filter(([m, x, y]) => m === j && zone(x, y) === z); if (of.length) for (const ripe of [0, 1]) k.clay(`${n}.${ripe}${z}`, { parent: n, group: 'q', res: 2.4, shadow: false, ink: false, turn: -0.1 }, (c) => { for (const [, x, y] of of) for (const [i, w] of [3, 4, 3, 2, 1].entries()) for (let m = 0; m < w; m++) { const X = x + (m - (w - 1) / 2) * 3 + 0.5 * (hash(x, i, m) - 0.5), Y = y + 5.6 - i * 2.8; berry(c, lay[j], X, Y, ripe ? 1.75 : 1.02, ripe ? (m & 1 ? SWELL : 0xc9486a) : WINE, 3.4); if (ripe) berry(c, lay[j], X - 0.5, Y + 0.6, 0.45, 0xffc6cc, 4); } }); }
    });

    // ---- one leg in armour
    const plates = (y: number, w: number) => { const q = ((y / w) % 1 + 1) % 1; return q < 0.16 ? 0x54708a : q > 0.7 ? 0xf6fcff : STEEL; };
    k.clay('greave', { parent: 'q.shinL', group: 'q', res: 1.8, soft: 0.4 }, (c) => c.plate([[-27, 3.2, 3.6], [-23, 3.4, 3.8], [-12, 4.6, 5, 0, -0.6], [-7, 4.4, 4.8, 0, -0.2]], (x, y, z) => (Math.abs(x) < 0.5 && z > 0 ? 0xf6fcff : y < -25.4 ? 0x54708a : STEEL), { n: 8 }));
    k.clay('sabaton', { parent: 'q.footL', group: 'q', res: 1.8, soft: 0.4 }, (c) => c.at([0, -2.2, 0], [90, 0, 0], () => c.plate([[-4.4, 2.6, 2.6], [-1, 3.6, 3.6], [4, 3.7, 3.2, 0, 0.3], [9, 2.9, 2.3, 0, 0.8], [15, 0.9, 0.8, 0, 1.5]], (_x, y) => plates(y + 9, 3.1), { n: 8 })));

    // ---- coin and sceptre
    pentacle(k, 'coin', { at: COIN, rot: [-5, 3, 0], r: 18.6, group: 'coin' });
    k.pivot('rod', { at: GRIP, rot: [Math.atan2(SHAFT[2], SHAFT[1]) * 57.3, 0, -Math.atan2(SHAFT[0], SHAFT[1]) * 57.3], group: 'rod' });
    k.clay('rod.s', { parent: 'rod', group: 'rod', res: 1.8, soft: 0.4, turn: -0.2 }, (c) => { const L = Math.hypot(...SHAFT) - 8; c.plate([[-20, 1.4, 1.4], [L - 4, 2.1, 2.1], [L - 2, 3.4, 3.4], [L, 3.4, 3.4], [L + 1, 2, 2]], (_x, y) => (y > L - 4 ? 0xc48a34 : 0xe0ae48), { n: 8 }); c.ball(0, L + 9, 0, 9.4, (x, y, z) => { const q = (x + 3) ** 2 + (y - L - 12.6) ** 2 + (z - 7) ** 2; return q < 9 ? 0xfffbe0 : GOLD; }); });
    k.lamp({ at: [COIN[0], COIN[1] + 8, COIN[2] + 36], color: 0xffe08a, radius: 90, power: 0.8 });

    // ---- fruit, once green and once ripe
    FRUIT.forEach(([x, y, z, s], i) => { k.pivot(`g${i}`, { at: at(x, y, z), group: `g${i}` });
      if (i === 0) { k.clay('g0.raw', { parent: 'g0', group: 'g0', res: 1.1, turn: -0.2 }, (c) => grapes(c, grow([0, 0, 0]), 17, 0xa9c65a)); k.clay('g0.ripe', { parent: 'g0', group: 'g0', res: 1.1, turn: -0.2 }, (c) => grapes(c, grow([0, 0, 0]), 17, 0x7d3568)); }
      else for (const q of ['raw', 'ripe']) k.copy(`g${i}.${q}`, `g0.${q}`, { parent: `g${i}`, group: `g${i}`, scale: s / 17 }); });

    // ---- the boar, a gate stone once
    k.pivot('boar', { at: BOAR, rot: [0, -26, 0], scale: 1.12, group: 'boar' }); boar(k);
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    // He pats the coin; later he looks at what is under his foot, and puts it down.
    const [up, foot, turn, nod, lean] = keys(t, [[0, 0, 0, 14, 13, 0], [0.06, 0, 0, 14, 13, 0], [0.1, 9, 0, 14, 11, -1], [0.135, -0.4, 0, 14, 15, 1.4], [0.18, 0, 0, 14, 13, 0], [0.49, 0, 0, 14, 13, 0], [0.54, 0, 8, 14, 13, -0.8], [0.64, 0, 8, 14, 13, -0.8], [0.675, 0, 7, 24, 19, 0], [0.72, 0, 12, 24, 19, -1.6], [0.745, 0, -0.6, 24, 21, 2.6], [0.78, 0, 0, 24, 19, 1], [0.85, 0, 0, 14, 13, 0]]);
    const open = t > 0.655 && t < 0.83, now = sit(up, foot, turn, nod, lean);
    idle(r, 'q', t, { calm: 0.6, blinks: [0.72], gaze: open ? 1 : 0 }); strike(r, 'q', POSE, now); r.show('lids', !open);
    r.turn('coin', 0, 0, 2 * bump(t, 0.13, 0.17) - 2 * bump(t, 0.15, 0.2)); r.lamp(0, 0.3 + 0.45 * bump(t, 0.125, 0.25));
    // The print swells ring after ring, and settles.
    for (const [j, n] of (['cape', 'gown', 'lap', 'flap'] as const).entries()) for (let z = 0; z < ZONES; z++) if (BUNCHES.some(([m, x, y]) => m === j && zone(x, y) === z)) { const a = 0.14 + 0.03 * z, on = t >= a && t < 0.78 + 0.018 * (ZONES - z); r.show(`${n}.1${z}`, on); r.show(`${n}.0${z}`, !on); }
    // The vines: green, ripe, fallen, green.
    FRUIT.forEach(([, , , , a], i) => {
      const drop = 0.83 + 0.1 * hash(i, 5), f = clamp((t - drop) / 0.05), again = clamp((t - drop - 0.07) / 0.05), ripe = t >= a && t < drop + 0.055 && i !== TREAT || (i === TREAT && t >= a && t < 0.62), raw = t < a || again > 0;
      const [s] = keys(t, [[0, 0.62], [a - 0.05, 0.62], [a, 0.82], [a + 0.03, 1.16], [a + 0.06, 1], [0.99, 1]]);
      r.show(`g${i}.raw`, raw); r.show(`g${i}.ripe`, ripe); r.scale(`g${i}`, Math.max(0.02, again > 0 ? 0.62 * again : s * (i === TREAT && t > 0.585 ? 0.62 : 1)));
      if (i === TREAT && t > 0.585 && t < 0.62) r.move(`g${i}`, -5, -9); if (f > 0 && again === 0) r.move(`g${i}`, 0, -150 * f * f); r.turn(`g${i}`, 0, 0, 4 * wave(t, 2, i * 0.2) + (i === TREAT ? 16 * bump(t, 0.57, 0.6) - 16 * bump(t, 0.605, 0.64) : 0));
    });
    // The boar wakes.
    const alive = t > 0.465 && t < 0.742, eye = t > 0.43 && t < 0.75, ear = bump(t, 0.445, 0.475) + bump(t, 0.485, 0.51) + bump(t, 0.68, 0.71);
    const [lift, yaw, chew] = keys(t, [[0, 0, 0, 0], [0.49, 0, 0, 0], [0.54, 1, 0, 0], [0.575, 1.1, 1, 0], [0.59, 0.8, 1, 1], [0.61, 1.15, 1, 0], [0.62, 0.9, 1, 1], [0.64, 1, 0.7, 0], [0.655, 1, 0.5, 1], [0.67, 1, 0.4, 0], [0.685, 1, 0.3, 1], [0.7, 1, 0.2, 0], [0.72, 1.6, 0, 0], [0.745, -0.1, 0, 0], [0.78, 0, 0, 0]]);
    r.turn('boar.head', 0, -10 * yaw, 9 * lift + 4 * chew); r.move('boar.head', 5 * yaw, 5 * lift, 0); r.turn('boar.jaw', 0, 0, -14 * chew);
    r.show('boar.live', alive); r.show('boar.still', !alive); r.show('boar.jaw.live', alive); r.show('boar.jaw.still', !alive); r.show('boar.eye', eye); r.show('boar.shut', !eye);
    for (const s of ['l', 'r']) { r.turn(`boar.ear${s}`, 0, 0, 26 * ear); r.show(`boar.ear${s}.live`, alive); r.show(`boar.ear${s}.still`, !alive); }
    for (let i = 0; i < 4; i++) r.move(`wisp${i}`, 20 * wave(time, 1, i * 0.23), 0, 0);
    r.camera(5 * wave(time, 1), 2 * wave(time, 1, 0.25) - 10 * bump(t, 0.42, 0.84), -16 * bump(t, 0.42, 0.84));
  },
  audio: { root: 'C3', scale: 'major', space: 0.3, layers: [{ type: 'harp', gain: 0.26 }, { type: 'bees', gain: 0.24 }, { type: 'birdsong', gain: 0.22 }, { type: 'breeze', gain: 0.22 }], events: [{ type: 'coin', gain: 0.3, at: 0.135 }, { type: 'sparkle', gain: 0.3, at: [0.2, 0.28, 0.36] }, { type: 'creak', gain: 0.7, at: 0.485 }, { type: 'knock', gain: 0.1, at: [0.59, 0.62] }, { type: 'thud', gain: 0.36, at: 0.745 }, { type: 'knock', gain: 0.2, at: 0.745 }, { type: 'footstep', gain: 0.32, at: [0.891, 0.911, 0.952, 0.978] }] },
});

/** A boar lying on the flags, its head on the ground: once in stone, and its head once more in bristles. */
function boar(k: Parameters<Parameters<typeof defineScene>[0]['build']>[0]): void {
  const rock = (x: number, y: number, z: number, hi = 0xd2c8cb) => (noise(x / 7 + 3, y / 7 + z / 9) > 0.66 ? 0x9c909c : y > 18 ? hi : STONE), base = { group: 'boar', res: 1.1, soft: 0.6 };
  k.clay('boar.body', { parent: 'boar', ...base }, (c) => {
    c.ball(-22, 13, -2, [26, 15, 15], (x, y, z) => rock(x, y, z)); c.ball(-2, 14, 0, [15, 15, 14], (x, y, z) => rock(x, y, z));
    for (let i = 0; i < 9; i++) c.at([-38 + i * 5, 27 + 2.4 * Math.sin(i * 0.5), -1], [0, 0, 24], () => c.plate([[-3, 2.6, 1.6], [6, 0.5, 0.4]], 0x8c808d, { n: 4 }));
    c.box(2, 3, 13, 20, 6, 7, 1.4, 0xa99da7); c.tint(() => { c.box(9, 3, 16, 0.9, 6, 3, 0, 0x554b5c); });
  });
  k.pivot('boar.head', { parent: 'boar', at: [8, 15, 2], group: 'boar' });
  const head = (c: Clay, col: (x: number, y: number, z: number) => number, nose: number, tusk: number) => {
    c.at([0, 0, 0], [0, 0, -90], () => c.plate([[-4, 8, 10, 0], [3, 10, 12, 0], [12, 8.6, 10.4, 1.4], [18, 6.2, 7.6, 3.4], [29, 4.8, 5.6, 5], [31, 4.6, 5.4, 5]], (x, y, z) => col(y, -x, z), { n: 8, turn: 22.5 }));
    c.at([31.4, -5, 0], [0, 0, -90], () => c.plate([[0, 5.6, 6.4], [2.4, 5, 5.8]], nose, { n: 10 })); c.tint(() => { for (const s of [1, -1]) c.ball(34, -4.6, s * 2.5, [1.6, 1.8, 1.2], 0x3a2430); });
    for (const s of [1, -1]) { c.tube([[21, -8, s * 6], [23, -6, s * 8.4], [22, -1, s * 9.2]], [1.5, 1.3, 0.3], tusk); c.at([9, 7, s * 8], [0, 0, -24], () => c.box(0, 0, 0, 9, 2.4, 3, 0.6, col(0, 30, 0))); }
  };
  k.clay('boar.still', { parent: 'boar.head', ...base }, (c) => head(c, (x, y, z) => rock(x, y + 14, z), 0xa99da7, 0xd8cfd2)); k.clay('boar.live', { parent: 'boar.head', ...base }, (c) => head(c, (x, y, z) => (y > 6.4 ? 0x54303a : noise(x / 3, y / 5 + z / 6) > 0.66 ? 0x7a4636 : 0x945a40), 0xe39a88, 0xfbf3e2));
  k.pivot('boar.jaw', { parent: 'boar.head', at: [10, -7, 0], group: 'boar' }); for (const [q, col] of [['still', 0xa99da7], ['live', 0x7a4636]] as const) k.clay(`boar.jaw.${q}`, { parent: 'boar.jaw', ...base }, (c) => c.at([0, -2, 0], [0, 0, -96], () => c.plate([[-4, 3, 6], [6, 3, 5.4], [17, 1.6, 3.4]], col, { n: 8 })));
  k.clay('boar.eye', { parent: 'boar.head', group: 'boar', res: 2.2 }, (c) => { for (const s of [1, -1]) { c.ball(12.4, 3.2, s * 9.2, [2.3, 2, 1.2], 0xffe06a); c.ball(13.2, 3.1, s * 10, [1, 1.2, 0.9], 0x2a1824); } }); k.clay('boar.shut', { parent: 'boar.head', group: 'boar', res: 2.2, ink: false }, (c) => { for (const s of [1, -1]) c.tube([[9.8, 3, s * 9.6], [12.4, 2, s * 9.9], [15, 2.8, s * 9.2]], 0.55, 0x4a4152); });
  for (const [q, s] of [['l', 1], ['r', -1]] as const) { k.pivot(`boar.ear${q}`, { parent: 'boar.head', at: [1, 9, s * 7], group: 'boar' }); for (const [v, col, dark] of [['still', 0xc3b8bd, 0x85798a], ['live', 0x8a4e3c, 0x54303a]] as const) k.clay(`boar.ear${q}.${v}`, { parent: `boar.ear${q}`, ...base, res: 1.6 }, (c) => c.at([0, 0, 0], [s * 34, 0, 18], () => c.plate([[-2, 1.6, 3], [3, 1.6, 4], [8, 1, 2.6], [12.6, 0.4, 0.4]], (x) => (x > 0.6 ? dark : col), { n: 6 }))); }
}
