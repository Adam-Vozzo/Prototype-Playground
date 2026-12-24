/**
 * Two of Swords. Blindfolded, arms crossed over her heart, two long swords in perfect balance: a choice
 * held off. Only the sea behind her moves. Kept from Smith's card: white gown, bandage over the eyes,
 * the swords reaching past the picture on both sides, stone bench, quay, rocks in a still sea, black
 * rocks and black water in the corners by the quay, far shore, thin yellow moon.
 */
import type { V3 } from '../../engine/clay';
import { noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { cloth, pen } from '../../models/cloth';
import { POSES, SKIN, idle, person, type Pose } from '../../models/people';
import { sword } from '../../models/regalia';

const LOOP = 10, DRAWINGS = 60, FLOOR = 64;
const PLACE = { at: [1, 138, 0] as const, scale: 2.12, seated: true, sex: 'woman' as const };
let POSE: Pose = { ...POSES.sit, head: [2, 0, 0], legL: [-80, 0, 9], shinL: [82, 0, -7], legR: [-80, 0, -9], shinR: [82, 0, 7] };
// Wrists cross on her breastbone; each hand holds its sword in front of the other shoulder.
POSE = { ...POSE, armR: [-47.7, 74, -34.7], foreR: [-82.4, 0, 0], handR: [70.4, -4.3, 0], armL: [-52.2, -73.9, 42.6], foreL: [-72.5, 0, 0], handL: [64.1, 0, 0] };

// ---- the gown, drawn with Smith's folds: what is loose gathers at the waist, lies over the knees and falls straight to the shoes
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, 366, 3);
const WHITE = 0xece7e2, COOL = 0xcdc4d2, INK = 0x35283a;
const LINES = pen([
  // overfold and lap
  { p: [[-22, 145], [-16, 144.8], [-9.6, 141.6]], w: 0.6 },
  { p: [[17.6, 148], [13.4, 143], [7.4, 138.4]], w: 0.6 }, { p: [[-12, 145], [-6, 140.4], [-1.6, 137]], w: 0.6 }, { p: [[21, 143.6], [19.6, 140], [22, 138]], w: 0.6 },
  { p: [[-25, 135.4], [-18.5, 137], [-13, 138.4], [-7, 136.6], [-2.4, 134], [1, 132], [4, 132.8], [7, 135.4], [10, 136.6]] }, { p: [[-24, 131.4], [-20, 132.6], [-13, 132]] }, { p: [[-20, 128], [-15, 128.6], [-12, 127.4], [-9.6, 125.4]] },
  { p: [[-7, 124], [-2, 121.8], [4, 121], [8, 120.8], [13.4, 121.8]] }, { p: [[8, 127.6], [12, 130], [16, 133], [21, 134], [27, 134], [30, 131]] }, { p: [[20, 126.4], [23, 127], [27, 125], [29, 122], [30, 117]], w: 0.5 },
  { p: [[-17, 122.6], [-13.6, 121]] }, { p: [[-10.6, 119], [-9, 118]] },
  // from the knees down
  { p: [[-15.6, 115.4], [-11, 112.6], [-7.6, 107.4], [-4.6, 103], [-1.4, 96], [0.6, 91]], w: 0.8 }, { p: [[-6, 100], [-4, 92], [-2, 83], [0.6, 75], [4.6, 68.6]], w: 0.8 },
  { p: [[-1.6, 110], [-2, 104.4]], w: 0.6 }, { p: [[1.8, 109.8], [1.6, 103]], w: 0.6 }, { p: [[4.2, 109.4], [3.6, 97.4]], w: 0.6 }, { p: [[7.4, 112.6], [7.2, 109.4]], w: 0.6 }, { p: [[10.4, 102], [10.2, 91]], w: 0.6 },
  { p: [[29, 110], [27.4, 97], [24.6, 85], [22, 72.6]], w: 0.5 }, { p: [[-26, 109], [-24.8, 98], [-23.4, 88], [-21.6, 74], [-19.8, 61]], w: 0.6 }, { p: [[-14.6, 85], [-15, 81]], w: 0.6 },
  { p: [[-11, 67], [-7, 65], [-1, 64]] }, { p: [[8, 63.8], [12, 64]] }, { p: [[5, 59.4], [10, 59.2], [19, 61.2], [27, 63.6]], w: 0.6 },
]);
const HOLLOWS = pen([
  { p: [[-19, 125], [-12, 121], [-6, 117], [2, 115.4], [10, 117]], w: 2.6 }, { p: [[-6, 130], [1, 128], [8, 126]], w: 1.4 }, { p: [[-20, 110], [-18, 94], [-15, 76], [-11, 70]], w: 2.2 }, { p: [[1, 90], [3, 80], [7, 71]], w: 1.8 }, { p: [[-1, 104], [3, 101], [9, 98]], w: 1.4 }, { p: [[25, 108], [23, 95], [20, 82]], w: 1.3 }, { p: [[4, 139.6], [10, 143.6], [13.4, 148]], w: 1.2 }, { p: [[-13, 147.6], [-7, 143.4]], w: 1.2 },
]);
const gown = (x: number, y: number, u: number): number => (u > 0.12 && u < 0.88 && LINES(x, y) ? INK : HOLLOWS(x, y) ? COOL : WHITE);
const BLOUSE = pen([{ p: [[-2.4, 172], [-1.6, 163]], w: 0.6 }, { p: [[-7.8, 167], [-8.8, 153]], w: 0.6 }, { p: [[-11, 164], [-10.6, 160]], w: 0.6 }, { p: [[9, 166], [11, 156], [10, 149]], w: 0.6 }]), DIP = pen([{ p: [[-13, 168], [-13.4, 158], [-10, 150]], w: 1.5 }, { p: [[3, 160], [4, 150], [2, 143]], w: 1.4 }]);
const SLEEVES = pen([{ p: [[-25, 178], [-22, 184], [-17, 188]] }, { p: [[-22, 172], [-19.6, 179], [-14, 183]] }, { p: [[-17, 169.6], [-13, 174], [-8, 176]], w: 0.6 }, { p: [[27, 179], [24, 185], [19, 189]] }, { p: [[24, 172], [21, 179], [15, 183]] }, { p: [[18, 169.6], [14, 173.6], [9, 176]], w: 0.6 }]);
const LAP: readonly (readonly V3[])[] = [
  [[-19, 154, -14], [-18.6, 153, 14], [-7, 144.6, 27], [1, 137.6, 31], [9, 142.6, 27], [19, 154, 14], [20, 155, -14]], [[-23, 143, -13], [-23, 142, 16], [-9, 138.6, 33], [1, 134, 35], [11, 138.6, 33], [24.6, 143, 16], [24.6, 144, -13]],
  [[-26, 134, -12], [-27, 134, 34], [-14, 136, 50], [1, 130, 45], [17, 136, 50], [29.4, 136, 34], [25, 136, -12]], [[-24, 125, -10], [-30, 125, 50], [-19, 128, 65], [1, 121.5, 58], [22, 129, 65], [32, 126, 50], [25, 126, -10]],
  [[-23, 113, -8], [-30, 113, 57], [-19, 114, 73], [1, 111, 67], [23, 114, 74], [32.5, 114, 58], [25, 114, -8]], [[-23, 90, -6], [-29.4, 89, 58], [-18, 88, 73], [2, 86, 71], [24, 89, 74], [33.5, 90, 59], [26, 90, -6]], [[-22, 66, -4], [-28, 61, 60], [-16, 58, 75], [3, 55.6, 77], [24, 58.4, 77], [34.6, 60.6, 62], [27, 66, -4]],
];

/** Strokes of black water along the quay: x, y on the card, half length. */
const BLACK = [[-92, 82, 70], [-70, 85, 60], [-60, 88.5, 44], [-96, 92, 60], [-66, 96, 46], [-104, 100, 40], [-82, 104, 34], [-150, 84, 90], [-160, 94, 70], [92, 81.5, 60], [70, 84.5, 40], [104, 87, 50], [82, 91, 34], [150, 84, 80]] as const;

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(3); k.low(110);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xa9cfd2], [0.02, 0x9cc9cf], [0.2, 0x7fb4bf], [0.5, 0x558fa5], [1, 0x2c5876]], stars: 0.35 });
    k.light({ dir: [0.5, 0.72, 0.55], tones: [[0.33, 0.30, 0.48], [0.58, 0.54, 0.72], [1, 1, 1]], ink: 0.5, area: { r: 210, at: [0, 140, 0] }, fog: { color: 0x9cc9cf, near: 1000, far: 4200, max: 0.55 } });
    k.world({ eye: [0, 172, 560], at: [0, 186, 0], fit: [236, 366], yaw: 40, pitch: [-12, 34] });
    k.water({ y: 34, rect: [-2600, -3000, 2600, -58], colors: [0x4f9db4, 0x79bfca, 0xe6f3ee], scale: 7, swell: 1.6, shine: 0.25 });

    // The quay.
    k.clay('quay', { group: 'quay', res: 0.25 }, (c) => c.slab([-850, FLOOR - 120, -50], [850, FLOOR, 390], [1, 1, 1], () => 0xcdbdbb));
    k.clay('edge', { group: 'quay', res: 0.4 }, (c) => c.box(0, FLOOR - 57, -53, 1700, 120, 9, 0, 0xb3a4b0));
    k.clay('bench', { at: [1, FLOOR, -8], group: 'bench', res: 0.7 }, (c) => {
      c.box(0, 26, 0, 78, 52, 44, 0.5, 0xb9b0bb);
      c.plate([[46, 47, 29], [58, 47, 29], [66, 40, 24]], 0xc9c0c8, { n: 4, turn: 45, r: 0.5 });
    });

    // Rocks the tide goes round, and the far shore.
    const rock = (name: string, at: readonly [number, number, number], w: number, h: number, seed: number, [top, foot]: readonly number[] = [0xb8683f, 0x6b4350]) => k.clay(name, { at, res: 0.45, soft: 0.5, turn: 0.2, back: false }, (c) => {
      for (let i = 0; i < 4; i++) { const u = (i - 1.5) / 1.5, H = h * (1 - Math.abs(u - 0.2 * Math.sin(seed)) * 0.62); c.at([u * w * 0.34, 0, i % 2 ? 7 : 0], [0, seed * 50 + i * 70, u * -9], () => c.plate([[-12, w * 0.22, 15], [H * 0.55, w * 0.17, 11], [H, w * 0.07, 4]], (_, y) => (y > H * 0.52 ? top : foot), { n: 5 + (i % 2) })); }
    });
    rock('r0', [-168, 34, -620], 168, 56, 1); rock('r1', [246, 34, -980], 190, 60, 2); rock('r2', [-520, 34, -760], 200, 70, 3); rock('r3', [420, 34, -420], 150, 46, 4); rock('r4', [104, 32, -80], 60, 15, 5); rock('r5', [-250, 32, -96], 90, 22, 6);
    // In the corners by the quay the rocks are black, and so is the water under them: [x on the card, how high they show there, depth, width], left to right.
    const black = [0x47525c, 0x262a3c];
    [[-150, 142, -250, 150], [-104, 128, -170, 86], [-72, 104, -130, 56], [-120, 104, -110, 70], [76, 97, -150, 24], [104, 101, -190, 52], [140, 108, -230, 84], [96, 88, -100, 26]].forEach(([x, y, z, w], i) => { const [X, Y] = at(x, y, z); rock(`n${i}`, [X, 32, z], w, Y - 32, i + 2, black); });
    BLACK.forEach(([x, y, w], i) => { let z = -240; while (at(x, y, z)[1] > 35.6) z -= 4; k.clay(`deep${i}`, { at: [at(x, y, z)[0], 35.6, z], ink: false, shadow: false, res: 0.4 }, (c) => c.prism([[-w, 0], [-w * 0.4, 9], [w * 0.5, 7], [w, 0], [w * 0.3, -8], [-w * 0.6, -6]], 'y', -4, 0.6, i % 3 ? 0x2f4a66 : 0x262a3c)); });
    k.land({ rect: [-2400, -2900, 2400, -2300], cell: 30, texel: 4, shade: 0.7, height: (x, z) => 20 + (64 + 170 * noise(x / 420 + 3) ** 1.5 + 34 * noise(x / 90, 4)) * Math.max(0, 1 - Math.abs(z + 2600) / 300), color: (x) => (noise(x / 260 + 9) > 0.5 ? 0xb98aa0 : 0xc3a35f) });

    // The moon, thin and yellow.
    k.clay('moon', { at: [128, 470, -980], rot: [0, 0, 38], ink: 'soft', shadow: false, res: 0.6, scale: 1 }, (c) => c.glow(5, () => c.shape([-32, -32, -2, 32, 32, 2], (x, y, z) => Math.max(Math.hypot(x, y) - 31, 24.5 - Math.hypot(x + 11, y - 3), Math.abs(z) - 2), 0xf7dc6a)));

    person(k, 'w', POSE, {
      ...PLACE, skin: SKIN.warm, face: { mood: 'sleep' }, hair: { style: 'fringe', color: 0x2c2230 },
      top: { color: WHITE, sleeves: 'tight', neck: 'round', paint: (x, y, z) => { const a = Math.atan2(x, z) / 6.2832 + 0.5; return y < -3 && y > -15.5 && [[0.12, -4, -11], [0.38, -7, -15], [0.63, -3, -10], [0.87, -8, -15]].some(([q, hi, lo]) => y < hi && y > lo && Math.abs(a - q - 0.006 * y) < 0.022) ? INK : WHITE; } },
      hands: { L: 'fist', R: 'fist' }, legs: { color: WHITE, shoe: 'none' },
    });
    // Pointed slippers, toes turned out, look out from under the hem.
    for (const [n, s] of [['L', 1], ['R', -1]] as const) k.clay(`slipper${n}`, { parent: `w.foot${n}`, group: 'w', rot: [0, s * 56, 0], res: 2.2, soft: 0.5, shade: 0.3 }, (c) => { c.profile([[0.6, -4.4], [1, -3], [2.4, 0.6], [4.2, 0.9], [6.4, -0.8], [9.4, -2.7], [12.4, -3.8], [12.4, -4.4]], (x, z) => Math.abs(x) - 2.7 + Math.max(0, z - 2) * 0.26, 0xdcc56c); c.plate([[-4.4, 2.4, 2.8], [-1, 3.2, 3.6], [2.6, 3.2, 3.5], [3.4, 2.4, 2.6]], 0xdcc56c, { n: 9 }); });
    // What shows of her shift between the folds is white too.
    for (const n of k.data.nodes) if (/^w\.(body|arm|fore)/.test(n.name)) n.shade = 0.6;
    const on = { who: 'w', pose: POSE, place: PLACE, at }, hips = { ...on, joint: 'hips' as const }, body = { ...on, joint: 'body' as const };
    cloth(k, 'gown', hips, LAP, (x, y, u) => gown(x, y, u), { nu: 26, nv: 13, fold: (u) => (u > 0.2 && u < 0.8 ? 1 : 0), back: 0x9c90ac, res: 1.6, th: 0.5, shade: 0.7 });
    cloth(k, 'blouse', body, [
      [[-19, 183, -12], [-17, 182, 11], [1, 181, 26], [18.5, 182, 11], [21, 183, -12]], [[-18.5, 161, -12], [-16, 160, 13], [1, 159, 25], [18.5, 160, 13], [20.5, 161, -12]],
      [[-20, 152, -12], [-18, 151, 13], [1, 146, 27], [19.6, 152, 13], [21, 153, -12]], [[-15, 146, -10], [-14, 144, 11], [1, 134, 25], [15, 146, 11], [16, 147, -10]],
    ], (x, y) => (BLOUSE(x, y) ? INK : DIP(x, y) ? COOL : WHITE), { nu: 16, nv: 5, fold: 1.2, back: 0x9c90ac, res: 1.8, shade: 0.35 });
    // Full sleeves: they hang from the upper arms in two bags and leave the wrists free.
    for (const s of [-1, 1] as const) cloth(k, `sleeve${s < 0 ? 'R' : 'L'}`, body, ([
      [[-24, 201, -8], [-23, 203, 8], [-16, 199, 20], [-8, 191, 31], [1.5, 185, 38]], [[-29.4, 190, -8], [-28.4, 190, 14], [-19, 186, 28], [-9, 182, 38], [1.5, 180, 42]],
      [[-28.4, 175, -8], [-26.4, 174, 16], [-18, 172.6, 30], [-9, 174.6, 38], [0.6, 178, 41]], [[-24, 168, -6], [-22, 165.4, 11], [-16, 167, 23], [-9, 171, 32], [0, 176.6, 37]],
    ] as V3[][]).map((r) => r.map(([x, y, z]): V3 => [1 + s * -x, y, z + (s > 0 ? 1 : 0)])), (x, y) => (SLEEVES(x, y) ? INK : WHITE), { nu: 10, nv: 5, fold: 0.9, back: 0x9c90ac, res: 1.8, shade: 0.6 });
    k.clay('blind', { parent: 'w.skull', group: 'w', res: 3, soft: 0.5 }, (c) => c.plate([[7.8, 6.6, 7.8, 0, -0.5], [12.2, 6.9, 8.0, 0, -0.5]], 0xf4f1ec, { n: 12, turn: 15 }));
    for (const [n, s] of [['L', 1], ['R', -1]] as const) { k.pivot(`grip${n}`, { parent: `w.hand${n}`, at: [0, -4.6, 0], rot: [90, 0, 0] }); sword(k, `sword${n}`, { parent: `grip${n}`, rot: [0, 90 + s * 12, 0], size: 1.02, gold: 0xbfd0da, group: `sword${n}`, pop: true });
      // Plain steel pommels, as on the card: no jewel in them.
      k.clay(`pommel${n}`, { parent: `sword${n}`, res: 1.6 }, (c) => c.metal(() => c.ball(0, -7.75, 0, [3.05, 3.05, 2.4], 0xbfd0da))); }
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    idle(r, 'w', t, { calm: 0.7, mood: 'sleep' });
    // The balance slips a little, and she finds it again.
    const [slip, chin] = keys(t, [[0, 0, 0], [0.3, 0, 0], [0.42, 1, 1], [0.5, -0.6, 1], [0.58, 0.3, 0.6], [0.7, 0, 0]]);
    r.turn('gripL', 0, 0, 1.2 * wave(t, 2) + 5 * slip); r.turn('gripR', 0, 0, -1.2 * wave(t, 2, 0.1) + 5 * slip);
    r.turn('w.head', 1.2 * wave(t, 2, 0.2) - 4 * chin, 0, 2.5 * slip);
    r.camera(4 * wave(time, 1), 2.5 * wave(time, 1, 0.3), 0);
  },
  audio: { root: 'E3', scale: 'minor', space: 0.6, layers: [{ type: 'sea', gain: 0.55, rate: 0.7 }, { type: 'night', gain: 0.3 }, { type: 'pad', gain: 0.2, tone: 0.3 }], events: [{ type: 'swordRing', gain: 0.12, at: [0.34, 0.44] }] },
});
