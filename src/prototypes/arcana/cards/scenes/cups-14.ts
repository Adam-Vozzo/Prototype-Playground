/**
 * King of Cups. His throne floats on the open sea and he has made up his mind not to notice. The swell lifts the stone and lets
 * it down, the ship behind him lies over and rights herself, a fish leaps past his ear; he sits as level as the drink in his
 * cup. Only the eyes go to the fish, and come back.
 * Kept from Smith's card: the bare pearl sky, the throne like a shell with rolled ends and its lotus pillar, the grey slab with
 * the sea running round it in bands of blue and olive; wide green crown with red cushions over a pale coif, blue robe, yellow
 * cape with its red lapel and scalloped red hem, the golden fish on his breast, the great cup held low, the short lotus
 * sceptre, shoes like fish scales, the ship with red sails at one edge and the fish at the other.
 */
import { type V3 } from '../../engine/clay';
import { hash } from '../../engine/color';
import { defineScene, ease, held, onCard, wave, type Kit } from '../../engine/kit';
import { cloth, pen, pin, type Wearer } from '../../models/cloth';
import { fish, moveFish } from '../../models/creatures';
import { crown } from '../../models/crowns';
import { birds, cloud, flapBirds } from '../../models/nature';
import { level, look, person, POSES, reach, strike, type Place, type Pose } from '../../models/people';
import { kite } from '../../models/places';
import { cup } from '../../models/regalia';
import { seaThrone } from '../../models/thrones';
import { sceptre } from '../../models/trappings';
import { ship } from '../../models/vehicles';

const LOOP = 12, DRAWINGS = 96, H = 341, TILT = 7, S = 2.75;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, H, TILT);
const BLUE = 0x86c8e0, BLUE_DARK = 0x3f7ea2, YELLOW = 0xcac850, OLIVE = 0x7e8436, RED = 0xdc3a2a, INK = 0x33303a, SKIN = 0xeeac88, COIF = 0xb4d3e2, GOLD = 0xf0cf62;
const STONE = { base: 0xb3a5ab, top: 0xcfc4c6, line: 0x6a5d6a, dark: 0x4a3f50 };
/** The slab: its front edge, and the height of its top. */
const EDGE = 60, FLOOR = at(0, 21, EDGE)[1];
const lay = (x: number, y: number): V3 => { let a = -300, b = 200; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (at(x, y, m)[1] < FLOOR) a = m; else b = m; } return [at(x, y, a)[0], FLOOR, a]; };

// ---- the sea: Smith's bands, each a small wave standing in front of the next; low round the slab, and beyond it great rollers
// whose crests are the skyline. One long swell runs through them all.
const P = 340, LAPS = 2, LEVEL = FLOOR - 15, PHASE = 0.3, NEAR = 38, FAR = 66;
const crest = (x: number, z: number): number => { const a = 6.28319 * (x / P + PHASE) + z * 0.012; return 1.5 * (0.5 + 0.5 * Math.cos(a)) ** 1.7 - 0.5; };
const far = (z: number): number => ease((-z - 100) / 90);
const roll = (x: number, z: number): number => {
  const q = far(z), back = q > 0 ? at(0, 40 + 34 * (1 - Math.exp((z + 100) / 170)), z)[1] : 0;
  return LEVEL + (back - LEVEL) * q + (4.5 + 13 * q * (1 - 0.5 * ease((-z - 420) / 300))) * crest(x, z);
};
/** Which band a depth lies in, and how far up its slope toward the back. */
const band = (z: number): [number, number] => { const v = z > -100 ? (220 - z) / NEAR : 320 / NEAR + (-100 - z) / FAR, i = Math.floor(v); return [i, v - i]; };
const sea = (x: number, z: number): number => {
  const [i, f] = band(z), a = 6.28319 * (x / P), up = f < 0.72 ? ease(f / 0.72) : 1 - ease((f - 0.72) / 0.28), g = ease((z - 62) / 20);
  return roll(x, z) + 6 * g + up * (4 + 4 * g + 9 * far(z) + (2.4 + 2 * g + 5 * far(z)) * (Math.sin(3 * a + 6.28 * hash(i, 11)) * 0.6 + Math.sin(2 * a + 6.28 * hash(i, 12)) * 0.6));
};
/** The swell at a place, at a moment. */
const swell = (x: number, z: number, t: number): number => roll(x - P * LAPS * t, z);
const BANDS = [[0x9ad2e4, 0x5a9fbe], [0x74bad4, 0x3f86a8], [0xabb552, 0x6e7a34], [0x86c6dc, 0x4a90b0], [0x5fa3c2, 0x34708f], [0x8d9a44, 0x57662e]] as const;
const water = (x: number, z: number): number => {
  const [i, f] = band(z), a = 6.28319 * (x / P), [body, line] = BANDS[[0, 1, 2, 3, 4, 0, 5, 1, 3, 2, 4][((i % 11) + 11) % 11]], w = 0.045 * Math.sin(2 * a + i * 2.3);
  // Two lines along every band, thinning out and coming back; a pale edge on top.
  if (Math.abs(f - 0.24 - w) < 0.06 * (0.6 + 0.6 * Math.sin(3 * a + i * 1.7)) || Math.abs(f - 0.46 + w) < 0.055 * (0.6 + 0.6 * Math.sin(2 * a + i * 4.1))) return line;
  return f > 0.62 && f < 0.76 && Math.sin(3 * a + i * 2.9) > -0.1 ? 0xe2f1f0 : body;
};

// ---- the King
const HIPS = at(12, 142, -42), PLACE: Place = { at: HIPS, scale: S, seated: true, sex: 'man' };
const CUP = at(-28, 160, 30), ROD = at(74.5, 167, 6);
const POSE: Pose = (() => {
  let p: Pose = { ...POSES.sit, body: [3, 0, -3], head: [1, 15, 1] };
  const near = lay(4, 36), far = lay(52, 40);
  p = reach(p, PLACE, 'footR', [near[0], FLOOR + 16, near[2] - 6], { bend: [-0.1, 1, 1] }); p = reach(p, PLACE, 'footL', [far[0], FLOOR + 16, far[2] - 4], { bend: [0.2, 1, 1] });
  p = reach(p, PLACE, 'handR', CUP, { grip: [0, 1, 0], bend: [-0.8, -1, -0.3] }); return reach(p, PLACE, 'handL', ROD, { grip: [0, 1, 0], bend: [0.7, -1, -0.1] });
})();
const on: Omit<Wearer, 'joint'> = { who: 'p', pose: POSE, place: PLACE, at }, hips: Wearer = { ...on, joint: 'hips' }, body: Wearer = { ...on, joint: 'body' };

// ---- Smith's pen
const CHEST = pen([
  { p: [[1, 203], [3, 184], [6, 166], [14, 150]], t: [2.6, 0] }, { p: [[10, 203], [12, 186], [17, 168], [28, 154], [40, 148]] }, { p: [[18, 201], [21, 186], [27, 172], [36, 163]], t: [2.6, 0] }, { p: [[27, 196], [30, 184], [38, 174]] },
  { p: [[-2, 146], [10, 150], [30, 147], [46, 140]], t: [0.4, -3] },
]);
const LAP = pen([
  { p: [[-17, 127], [-10, 131], [4, 131], [14, 126], [18, 116], [17, 98]], w: 0.9 }, { p: [[-12, 125], [-15, 108], [-16, 84], [-18, 56]], t: [2.6, 0], w: 0.9 }, { p: [[56, 133], [44, 128], [35, 116], [29, 102], [21, 97], [23, 91], [28, 92]], w: 1 },
  { p: [[20, 122], [30, 124], [42, 130]] }, { p: [[24, 84], [28, 66], [31, 48]], t: [3, 0] }, { p: [[40, 90], [36, 74], [38, 58]] }, { p: [[57, 118], [55, 96], [60, 66], [66, 50]], t: [2.8, 0], w: 0.9 }, { p: [[-22, 112], [-25, 84], [-28, 58], [-36, 44]], t: [2.6, 0] }, { p: [[4, 100], [6, 78], [3, 56]] },
]);
const CAPE = pen([
  { p: [[-44, 208], [-55, 190], [-62, 168], [-66, 146], [-66, 112], [-68, 62]], t: [2.8, -0.6] }, { p: [[-52, 142], [-51, 112], [-52, 84], [-53, 64]], w: 0.9 }, { p: [[-41, 134], [-40, 104], [-42, 56]], t: [2.8, 0] }, { p: [[-50, 206], [-61, 184], [-70, 160], [-74, 138]], t: [2.6, -1] }, { p: [[-36, 206], [-45, 196], [-50, 184]] }, { p: [[-73, 116], [-74, 86], [-74, 62]], t: [2.6, 0] },
]);
const NECK = pen([{ p: [[-13, 233], [-2, 224], [12, 223], [24, 233]], w: 0.8 }, { p: [[-10, 226], [2, 218], [18, 218], [30, 228]] }, { p: [[24, 214], [34, 221], [40, 228]], t: [-1, -3] }, { p: [[-7, 216], [4, 211], [16, 212]] }]);

function king(k: Kit): void {
  person(k, 'p', POSE, { ...PLACE, skin: SKIN, face: { mood: 'calm', gaze: true, brow: 0x3a2a2c, lips: 0xb4574c }, hair: { style: 'none', color: 0x4a3030 }, top: { color: BLUE, sleeves: 'none', neck: 'none' }, hands: { L: 'fist', R: 'fist' }, legs: { color: BLUE, shoe: 'none' } });
  // Coif under the crown.
  k.clay('coif', { parent: 'p.skull', group: 'p.hair', res: 2.2, soft: 0.5 }, (c) => c.profile([[2.6, 14], [3, 11], [1.6, 8], [1.2, 2], [0.2, -0.6], [-3.4, -1.6], [-7, 0.2], [-8.6, 5], [-8.4, 11], [-6.8, 15.2], [-3, 17.4], [2, 16]], (x, z) => Math.abs(x) - 7.3 + Math.max(0, -z - 3) * 0.42, COIF));
  crown(k, 'crown', { kind: 'kingCups', parent: 'p.skull', grow: 0.98, y: 12.8 });
  // Wide sleeves, gathered into heavy folds at the wrist.
  for (const s of ['L', 'R'] as const) {
    k.clay(`sleeve${s}0`, { parent: `p.arm${s}`, group: 'sleeves', res: 1.5 }, (c) => c.limb([0, -1, 0], [0, -19, 0], 3.5, 5, BLUE));
    k.clay(`sleeve${s}1`, { parent: `p.fore${s}`, group: 'sleeves', res: 1.8, turn: 0.2 }, (c) => c.plate([[-15, 3.2, 3.6], [-14, 4.6, 5], [-10, 6, 6.4, 0, -0.8], [-4, 5.8, 6.2, 0, -0.8], [1.6, 4.8, 5], [3.6, 2.6, 2.6]], (x, y, z) => (y < -14.6 ? BLUE_DARK : y < -2 && Math.abs(((Math.atan2(x, z) * 1.6 + y * 0.09 + 9) % 1) - 0.5) < 0.1 ? BLUE_DARK : BLUE), { n: 9 }));
  }
  // Robe: over the breast to the waist, then across both knees and down.
  cloth(k, 'chest', body, [
    [[-34, 216, -52], [-12, 218, -14], [8, 217, -9], [30, 214, -11], [50, 206, -44]], [[-30, 184, -46], [-10, 183, -6], [12, 183, -1], [34, 180, -4], [54, 174, -40]], [[-28, 160, -38], [-10, 159, 2], [14, 157, 8], [38, 155, 4], [58, 152, -30]], [[-28, 140, -28], [-10, 137, 8], [16, 134, 15], [42, 134, 12], [64, 138, -18]],
  ], (x, y) => (CHEST(x, y) ? INK : BLUE), { nu: 18, nv: 6, fold: 1.8, back: BLUE_DARK, res: 1.7 });
  cloth(k, 'lap', hips, [
    [[-24, 140, -20], [-4, 141, 2], [18, 139, 6], [42, 140, 4], [64, 140, -16]], [[-25, 128, 8], [-4, 132, 42], [18, 124, 26], [42, 133, 42], [66, 128, 26]], [[-25, 98, 14], [-5, 98, 47], [19, 94, 28], [46, 98, 47], [69, 94, 24]], [[-42, 41, 2], [-16, 33, 32], [10, 43, 34], [35, 37, 34], [71, 45, 6]],
  ], (x, y) => (LAP(x, y) ? INK : BLUE), { nu: 20, nv: 9, fold: 1.7, back: BLUE_DARK, res: 1.8, turn: 0.3, amp: [0.4, 0, 0.3] });
  // Cape: one fall from his right shoulder to the stone, a red lapel, and the short side over his left arm.
  cloth(k, 'cape', body, [
    [[-30, 224, -70], [-33, 227, -56], [-26, 232, -34], [-16, 238, -30]], [[-48, 208, -74], [-56, 213, -52], [-42, 215, -18], [-20, 214, -4]], [[-60, 184, -78], [-70, 186, -34], [-58, 184, 2], [-42, 186, 6]], [[-74, 152, -76], [-83, 152, -8], [-70, 150, 13], [-52, 149, 15]], [[-68, 118, -80], [-82, 118, -4], [-62, 116, 16], [-31, 121, 19]], [[-68, 64, -80], [-82, 56, -6], [-60, 47, 14], [-31, 50, 20]],
  ], (x, y) => (CAPE(x, y) ? INK : YELLOW), { nu: 16, nv: 11, fold: 3.2, hem: 2, back: OLIVE, res: 1.4, group: 'cape', amp: [0.5, 0, 0.3] });
  // What lies on the shoulder between the cape and the collar.
  cloth(k, 'yoke', body, [
    [[-33, 221, -76], [-36, 223, -57], [-29, 228, -33], [-16, 234, -27]], [[-25, 226, -76], [-25, 229.5, -57], [-20, 233.5, -38], [-13, 235, -30]], [[-12, 228, -76], [-12, 232, -58], [-12, 235, -42], [-10, 235, -32]], [[1, 228, -76], [1, 231, -60], [-1, 233, -46], [-4, 234, -36]],
  ], () => YELLOW, { nu: 6, nv: 4, fold: 0, back: YELLOW, res: 2, group: 'cape' });
  cloth(k, 'lapel', body, [
    [[-38, 226, -28], [-28, 231, -19], [-16, 238, -20]], [[-30, 211, -4], [-20, 214, 3], [-8, 219, 3]], [[-21, 201, 6], [-12, 203, 9], [-3, 205, 7]], [[-12, 177, 12], [-5, 178, 14], [1, 177, 10]], [[-11, 139, 20], [-5, 143, 22], [-1, 150, 18]],
  ], (x, y) => (y > 216 && ((x + y * 0.5) / 3.2) % 1 > 0.62 && y > 226 + x * 0.1 ? INK : RED), { nu: 6, nv: 9, fold: 0.7, back: 0x8c2630, res: 2, group: 'lapel', turn: 0.1 });
  cloth(k, 'wing', body, [
    [[14, 212, -8], [34, 214, 2], [56, 213, -4], [66, 207, -44]], [[18, 202, 4], [38, 199, 13], [61, 198, 10], [71, 193, -40]], [[20, 194, 6], [40, 187, 15], [63, 178, 14], [73, 174, -36]],
  ], (x, y) => (y < 199.5 - (x - 18) * 0.42 ? RED : ((x * 0.7 + y) / 4) % 1 > 0.8 && y < 201 ? INK : YELLOW), { nu: 9, nv: 5, fold: 1, back: OLIVE, res: 2, group: 'cape', turn: 0.15 });
  const scallop = (x: number): number => 206 + 0.05 * (x - 10) + 1.7 * Math.abs(Math.sin((x - 2) * 0.33));
  cloth(k, 'collar', body, [
    [[-19, 240, -40], [-10, 238, -16], [6, 235, -8], [20, 237, -18], [27, 239, -34], [28, 240, -52]], [[-14, 226, -14], [-2, 222, 1], [14, 220, 5], [30, 222, 2], [48, 223, -12], [58, 219, -50]], [[-8, 206, 7], [4, 203, 11], [20, 203, 12], [36, 205, 12], [58, 210, 2], [67, 206, -46]],
  ], (x, y) => (y < scallop(x) + 3.4 ? (y > scallop(x) + 2.6 ? INK : RED) : NECK(x, y) ? INK : YELLOW), { nu: 18, nv: 7, fold: 0.9, back: OLIVE, res: 2.1, group: 'cape', turn: 0.12 });
  // The golden fish, head up, on its chain.
  const Q = pin(body);
  k.clay('amulet', { parent: 'collar', group: 'amulet', res: 3 }, (c) => {
    for (const [a, b] of [[[-14, 231, -2], [3, 215, 12]], [[27, 231, 0], [12, 215, 12]]] as const) for (let i = 0; i <= 7; i++) { const p = Q(a[0] + ((b[0] - a[0]) * i) / 7, a[1] + ((b[1] - a[1]) * i) / 7 - 2.4 * Math.sin((i / 7) * 3.14), a[2] + (b[2] - a[2]) * (i / 7) ** 0.7 + 2); c.ball(p[0], p[1], p[2], i & 1 ? 0.45 : 0.62, i & 1 ? 0x7a4c20 : GOLD); }
    c.at(Q(7.4, 205, 16.5), [-4, 0, 4], () => {
      c.plate([[-3, 0.6, 0.5], [-1.6, 1.3, 0.9], [0.6, 1.8, 1.2], [2.6, 1.5, 1.1], [3.8, 0.7, 0.7]], (x, y) => (y < 1.6 && ((y * 1.1 + Math.abs(x) * 0.5) % 1 + 1) % 1 < 0.3 ? 0xa8742c : GOLD), { n: 10 });
      c.prism([[0, -2.2], [1.6, -4.8], [0, -4], [-1.6, -4.8]], 'z', -0.5, 0.6, GOLD); for (const e of [1, -1]) c.prism([[e * 1.2, 1], [e * 2.7, -0.4], [e * 1.5, -0.8]], 'z', -0.4, 0.5, GOLD);
      c.tint(() => { for (const e of [1, -1]) c.ball(e * 0.7, 2.4, 1.1, 0.42, INK); });
    });
  });
  // What he holds.
  k.pivot('hold', { ...level('p', POSE, PLACE, 'handR', [0, -4.6, 0], [0, 0, 2]) }); cup(k, 'cup', { parent: 'hold', h: 23.5, wide: 1.15, water: 0.8, gold: GOLD, liquid: 0x5aa8c8, group: 'cup', res: 2.6 });
  k.pivot('rule', { ...level('p', POSE, PLACE, 'handL', [0, -4.6, 0], [0, 0, 2]) }); sceptre(k, 'sceptre', { parent: 'rule', kind: 'cup', scale: 0.8, gold: GOLD, group: 'sceptre', res: 3 });
}

/** Far enough back to be clear of the throne's own shadow. */
const SHIP: V3 = at(112, 80, -450), LEAPS = [{ n: 'f0', x: -97, y: 106, z: -128, way: 74, rise: 62, from: -0.085, to: 0.075, s: 1.25 }, { n: 'f1', x: 190, y: 90, z: -150, way: 96, rise: 74, from: 0.62, to: 0.78, s: 1.3 }, { n: 'f2', x: -101, y: 100, z: -150, way: 66, rise: 54, from: 0.41, to: 0.55, s: 1.15 }] as const;
const DROPS = 7;

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT); k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xeee4dc], [0, 0xe6dfdf], [0.2, 0xd6d3dc], [0.55, 0xb9bfd2], [1, 0x98a5c2]] });
    k.light({ dir: [-0.42, 0.66, 0.68], tones: 'day', ink: 0.65, area: { r: 240, at: [0, 140, 0] }, fog: { color: 0xe2dde0, near: 1000, far: 2300, max: 0.6 } });
    k.world({ eye: [0, 168, 580], at: [0, 168, 0], fit: [240, 372], yaw: 38, pitch: [-6, 32] });
    for (const [x0, x1] of [[-1700, -620], [-620, 620], [620, 1700]]) k.land({ rect: [x0 - P, -1000, x1, 470], ink: x0 === -620, cell: 7, texel: x0 === -620 ? 1 : 2, shade: 0.35, scroll: { period: P, laps: LAPS }, height: sea, color: water });
    for (const [i, [x, y, z, w]] of [[-250, 520, -1000, 560], [340, 430, -1000, 520], [-680, 380, -1050, 600], [760, 560, -1100, 640], [60, 720, -1100, 620]].entries()) cloud(k, `wisp${i}`, { at: [x, y, z], w, h: w * 0.08, res: 0.16, kind: 'wisp', seed: 21 + i, flip: i % 2 > 0, colors: [0xf6f1ee, 0xe2dfe6, 0xccccda] });
    birds(k, 'gulls', { at: [-210, 330, -420], n: 4, size: 24, spread: [130, 50, 60], color: 0xf8f5f0, tips: 0x5a6078, heading: 20, ink: false, seed: 5 });
    ship(k, 'ship', { kind: 'tall', at: SHIP, rot: [0, 8, 0], scale: 1.16, sail: 0xe8402e, hull: 0x7a3c34 }); ship(k, 'far', { kind: 'cog', at: [-420, 0, -560], rot: [0, 160, 0], scale: 0.8 });
    for (const f of LEAPS) fish(k, f.n, { at: at(f.x, f.y, f.z), scale: f.s, bend: 44, colors: [0x4a7896, 0xc4dbe2, 0xf6f4ec] });
    for (let i = 0; i < DROPS * 2 * LEAPS.length; i++) k.clay(`drop${i}`, { group: 'spray', ink: false, shadow: false, res: 1 }, (c) => { const s = 1.6 + 2 * hash(i, 5); kite(c, [-s, 0, 0], [0, -s, 0], [0, s, 0], [s, 0, 0], i % 3 ? 0xf6fafa : 0xb8dce8); });

    // ---- the raft of stone
    k.pivot('raft', { at: [11, FLOOR, -20] });
    const D = 2.5; seaThrone(k, 'throne', { parent: 'raft', at: [0, -9 * D, -24], scale: D, w: 66, seat: 38, seatW: 42, d: 28, base: [73, 9, 64], step: 27.6, stone: STONE, under: 0x3a3346, res: 1.7 });
    // The near one hangs over the edge, toward the water.
    for (const [n, x, y, turn, tip, out, up] of [['near', 6, 30, 2, 22, 18, 4.2], ['away', 56, 39, 62, 0, 0, 0.4]] as const) { const p = lay(x, y); k.clay(`shoe.${n}`, { parent: 'raft', at: [p[0] - 11, up, p[2] + 20 + out], rot: [tip, turn, 0], group: 'shoes', res: 1.5, soft: 0.5 }, (c) => c.profile([[-12 - out / 2, 0], [-12 - out / 2, 12], [-2, 14], [8, 11], [18, 6], [26, 2], [27, 0]], (x2, z) => Math.abs(x2) - 7.8 + Math.max(0, z - 5) * 0.3, (x2, y2, z) => { const w = z - y2 * 0.8, j = Math.floor(w / 3.6), u = x2 / 3.8 + (j & 1 ? 0.5 : 0); return Math.hypot(u - Math.floor(u) - 0.5, w / 3.6 - j - 0.5) < 0.34 ? 0x55602e : 0xc9bd4e; })); }
    k.clay('pits', { parent: 'raft', ink: false, shadow: false, res: 0.5 }, (c) => {
      const w = 73 * D * 0.5, mark = (x: number, y: number, z: number, l: number, m: number) => kite(c, [x - 0.7, y - l, z], [x + 0.7, y - l, z], [x - 0.7, y, z + m], [x + 0.7, y, z + m], STONE.line);
      for (let i = 0; i < 34; i++) mark(-w + 3 + (2 * w - 6) * hash(i, 41), -1.6, EDGE + 20.3, 3 + 6 * hash(i, 42), 0);
      for (let i = 0; i < 12; i++) { const x = -w + 3 + 11 * hash(i, 43), z = 78 - 90 * hash(i, 44), l = 3 + 4 * hash(i, 45); kite(c, [x, 0.3, z], [x + l, 0.3, z], [x, 0.3, z + 1.8], [x + l, 0.3, z + 1.8], STONE.line); }
    });
    // Foam where the water breaks on it; two drawings.
    const hx = 73 * D * 0.5, z0 = -80, z1 = EDGE + 20;
    for (const q of [0, 1]) k.clay(`foam${q}`, { parent: 'raft', at: [0, -11, 0], group: 'foam', ink: false, shadow: false, res: 0.6 }, (c) => {
      const n = 46, len = [z1 - z0, 2 * hx, z1 - z0], all = len[0] + len[1] + len[2];
      const edge = (s: number, out: number): V3 => (s < len[0] ? [-hx - out, 0, z0 + s] : s < len[0] + len[1] ? [-hx + s - len[0], 0, z1 + out] : [hx + out, 0, z1 - (s - len[0] - len[1])]);
      for (let i = 0; i < n; i++) { const s = ((i + 0.3 * hash(i, q)) / n) * all, l = 4 + 7 * hash(i, 3 + q), w = 1.2 + 2.4 * hash(i, 7 + q); kite(c, edge(Math.max(0, s - l), 0.4), edge(s, 0.4 - 0.2), edge(s, w), edge(Math.min(all, s + l), 0.8), 0xf4f8f6); }
    });
    king(k);
    k.particles({ count: 26, colors: [0xf6fafa, 0xc8e2ea], center: [0, LEVEL + 40, 30], box: [420, 70, 240], velocity: [16, 5, 0], sway: 7, size: 1.3, twinkle: true });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), X = 11, Z = -20, lift = swell(X, Z, t) - swell(X, Z, 0), lean = (u: number) => (swell(X + 70, Z, u) - swell(X - 70, Z, u)) / 140 * 40, pitch = 1.1 * wave(t, LAPS, 0.1) - 1.1 * wave(0, LAPS, 0.1);
    r.move('raft', 0, lift, 0); r.turn('raft', pitch, 0, lean(t) - lean(0));
    // He goes up and down with it, but no swell will ever tip him.
    r.move('p', 0, lift, 0); strike(r, 'p', POSE, POSE);
    const shut = [0.2, 0.47, 0.83].some((b) => Math.abs(t - b) < 0.011), gaze = t > 0.02 && t < 0.13 ? -1 : t > 0.68 && t < 0.79 ? 1 : 0; r.show('p.blink', shut); r.show('p.face', !shut); look(r, 'p', gaze, shut);
    r.turn('p.body', 0.4 * wave(t, 3), 0, 0); r.turn('p.head', -0.4 * wave(t, 3), 0, 0);
    r.turn('cape', 0, 0, 0.5 * wave(t, 2, 0.1)); r.turn('amulet', 0, 0, 0);
    for (const q of [0, 1]) r.show(`foam${q}`, Math.floor(t * 24) % 2 === q);
    r.move('ship', 0, swell(SHIP[0], SHIP[2], t) - SHIP[1] - 3, 0); r.turn('ship', 5 * wave(t, LAPS, 0.1), 0, -6 + 10 * wave(t, LAPS, 0.35));
    r.move('far', 40 * wave(time, 1), swell(-420, -560, t) - 2, 0); r.turn('far', 0, 0, 7 * wave(t, LAPS, 0.6));
    for (const [j, f] of LEAPS.entries()) {
      const u = f.from < 0 && t > 0.5 ? t - 1 : t; moveFish(r, f.n, u, { act: 'leap', way: f.way, rise: f.rise, from: f.from, to: f.to });
      // Spray where it comes out and where it goes in.
      for (const e of [0, 1]) for (let i = 0; i < DROPS; i++) {
        const n = `drop${j * 2 * DROPS + e * DROPS + i}`, b = e ? f.to : f.from, w = ((((t - b + 0.01) % 1) + 1) % 1) / 0.07; r.show(n, w < 1); if (w >= 1) continue;
        const [cx, , cz] = at(f.x, f.y, f.z), a = (i / (DROPS - 1) - 0.5) * 2; r.move(n, cx + (e ? 0.5 : -0.5) * f.way + a * (4 + 20 * w), swell(cx, cz, t) + (34 + 16 * hash(i, j, e)) * (1 - Math.abs(a) * 0.4) * 4 * w * (1 - w) + 2, cz + 6);
      }
    }
    for (let i = 0; i < 5; i++) r.move(`wisp${i}`, 24 * wave(time, 1, i * 0.21), 0, 0);
    flapBirds(r, 'gulls', time, { n: 4, beats: 10 });
    r.camera(3 * wave(time, 1), 3 * wave(time, LAPS, 0.2), 0, 1.2 * wave(time, LAPS, 0.4));
  },
  audio: { root: 'D2', scale: 'dorian', space: 0.4, layers: [{ type: 'sea', gain: 0.45 }, { type: 'drone', gain: 0.22, tone: 0.4 }, { type: 'wind', gain: 0.14 }], events: [{ type: 'splash', gain: 0.34, at: [0.075, 0.55, 0.78] }, { type: 'splash', gain: 0.27, at: [0.915, 0.41, 0.62] }, { type: 'creak', gain: 0.74, at: [0.3, 0.8] }] },
});
