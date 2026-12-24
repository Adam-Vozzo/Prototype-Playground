/**
 * XIII Death. The white horse paces on without hurry; nobody is spared and nobody is hated. Once a loop he
 * turns his head and looks at you. Kept from Smith's card: black armour and a bare skull, the black banner
 * with its white rose, skulls and crossbones on the horse's neck, the fallen king with his crown in the
 * dust, the bishop who pleads, the maiden who looks away, the child with flowers who does not, the river
 * with its red sail, and the sun between two towers.
 */
import type { Clay, P2, V3 } from '../../engine/clay';
import { mix, noise } from '../../engine/color';
import { defineScene, ease, held, keys, onCard, wave } from '../../engine/kit';
import { crown, wreath } from '../../models/crowns';
import { horse, rideHorse } from '../../models/horse';
import { knight } from '../../models/knight';
import { boulders, ridge, tuft, turf } from '../../models/nature';
import { carve, idle, lay, level, person, reach, SKIN, strike, type Place, type Pose } from '../../models/people';
import { roundTree } from '../../models/plants';
import { twinTower } from '../../models/towns';
import { flag } from '../../models/trappings';

const LOOP = 10, DRAWINGS = 80, H = 341, TILT = 2, WATER = 16;
const on = (x: number, y: number, z: number): V3 => onCard(x, y, z, H, TILT);
const BONE = 0xe2b45c, BLACK = 0x2a2632, STEEL = 0x3a3a4c;
const land = (x: number, z: number) => 9 + 2 * noise(x / 50, z / 40) + Math.max(0, -z - 26) * 0.32 - Math.max(0, -z - 128) * 0.62 - Math.max(0, -z - 190) * 0.9;

// ---- Death himself: a rider's seat in the units of the horse's saddle
const S = 1.52, RIDE = { at: [-70, 10, 0] as V3, scale: 1.4 };
const SEAT: Place = { at: [0, 0, 0], rot: [0, 0, 0], seated: true };
const RIDER: Pose = ([['footL', 1], ['footR', -1]] as const).reduce((p, [f, s]) => reach(p, SEAT, f, [19 * s, -37, 15], { bend: [0.9 * s, 0.25, 0.7] }), { body: [2, 0, 0], head: [2, -16, 0], footL: [16, 0, 0], footR: [16, 0, 0] } as Pose);
/** Banner upright on his far side, the other hand on the reins. */
const sit = (lift: number): Pose => reach(reach(RIDER, SEAT, 'handL', [8, 25 + lift, 18], { grip: [0, 1, 0], bend: [0.6, -1, -0.4] }), SEAT, 'handR', [-7, 13.5, 17], { grip: [0.5, 0.75, -0.1], bend: [-0.8, -0.7, -0.6] });
const SITS = sit(0);

/** Skull under the helm: great sockets, a wedge of nose, bare teeth. */
function skull(c: Clay): void {
  carve(c, [[4.6, 15], [6.4, 11.6], [5.6, 9.8], [6.4, 6.6], [6.2, 4.6], [6.8, 3.4], [6.6, -0.6], [4.6, -2], [0.6, 0.6], [-2, 4], [-6, 8], [-6, 14], [0, 17]], [[0, 17], [4.6, 15], [5.4, 11], [5.5, 6.8], [3.9, 4.6], [3.7, 1], [2.6, -1.8], [0, -2]], [[0, 7.2], [2.4, 6.6], [4.2, 4.8], [5.5, 1.6], [5, -5], [0, -7]], BONE);
  const dark = 0x2c1a26;
  c.cut(() => { c.mirror(() => { c.ball(2.5, 8.7, 6.8, [2.1, 1.9, 2.4], dark); c.at([5.2, 3.6, 3.6], [0, 0, 14], () => c.box(0, 0, 0, 2.2, 3.6, 4.4, 0.8, dark)); }); c.prism([[-1.1, 4.9], [0, 7.4], [1.1, 4.9]], 'z', 4.8, 9, dark); });
  c.tint(() => {
    c.mirror(() => { c.ball(2.5, 8.6, 6, [2.4, 2.1, 3], dark); c.box(4.9, 3.6, 3.6, 2.6, 3.6, 4.6, 0.6, mix(BONE, 0x6a3a30, 0.55)); });
    c.prism([[-1.5, 4.5], [0, 7.8], [1.5, 4.5]], 'z', 3.8, 9, dark);
    c.box(0, 1.6, 7, 6.2, 3.4, 6, 0, 0xf4e2ac); c.box(0, 1.6, 7, 6.4, 0.55, 7, 0, dark);
    for (const x of [-2.1, -0.7, 0.7, 2.1]) c.box(x, 1.6, 7, 0.4, 3.4, 7, 0, dark);
  });
}
/** Skulls and crossbones, turn about, along the band on the horse's neck. */
const bones = (u: number, v: number): number => {
  const i = Math.floor(v * 5), x = (v * 5 - i - 0.5) * 11, y = (u - 0.5) * 11, white = 0xf1ece6;
  if (i % 2) return Math.abs(Math.abs(x) * 0.8 - Math.abs(y)) < 1 && Math.abs(x) < 4 ? white : BLACK;
  if (Math.hypot(Math.abs(x) - 1.4, y + 0.2) < 1) return BLACK;
  return Math.hypot(x, y + 0.7) < 3.2 || (Math.abs(x) < 1.8 && y > 0 && y < 3.8) ? white : BLACK;
};

// ---- those before him
const BISHOP: Place = { at: [73, land(73, -34), -34], rot: [0, -58, 0], scale: 1.22 };
const plead = (up: number): Pose => {
  const a = BISHOP.at!, p: Pose = { body: [5 - 3 * up, 0, 0], head: [-10 - 7 * up, 0, 0], legL: [0, 0, 3], legR: [0, 0, -3] }, hand: V3 = [a[0] - 31 - 2 * up, a[1] + 104 + 7 * up, a[2] + 17];
  return reach(reach(p, BISHOP, 'handL', [hand[0], hand[1], hand[2] + 2.6], { bend: [0.2, -1, 0.6] }), BISHOP, 'handR', [hand[0], hand[1], hand[2] - 2.6], { bend: [0.2, -1, -0.6] });
};
const PLEADS = plead(0);
const MAID: Place = { at: [88, -20, 14], rot: [0, -24, 0], scale: 0.92, sex: 'woman' };
const swoon = (d: number): Pose => ({ body: [10 + 3 * d, 8, -9 - 3 * d], head: [4 + 4 * d, 46, 14 + 4 * d], armR: [-14, 0, -12], foreR: [-14, 0, 0], armL: [-8, 0, 10], foreL: [-20, 0, 0], legL: [-14, 0, 5], shinL: [104, 0, 0], footL: [50, 0, 0], legR: [-10, 0, -5], shinR: [100, 0, 0], footR: [50, 0, 0] });
const CHILD: Place = { at: [52, -8, 30], rot: [0, -74, 0], scale: 0.72, age: 'child' };
/** Kneels up, holding the flowers out; `look` lifts his face to the rider. */
const offer = (up: number, look: number): Pose => {
  const p: Pose = { body: [4 - 4 * look, 0, 0], head: [-6 - 26 * look, -14, 0], legL: [-4, 0, 5], shinL: [94, 0, 0], footL: [50, 0, 0], legR: [-4, 0, -5], shinR: [94, 0, 0], footR: [50, 0, 0] };
  return reach(reach(p, CHILD, 'handR', [36, 42 + 8 * up, 32], { grip: [-0.25, 1, 0.1], bend: [0.2, -1, 0.3] }), CHILD, 'handL', [37, 39 + 8 * up, 27], { bend: [0.2, -1, -0.3] });
};
const OFFERS = offer(0, 0);
const KING = { head: [-86, 0, -20] as V3, feet: [12, 0, -104] as V3 };

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.2, 0xf2dcae], [0.02, 0xecd6b8], [0.08, 0xd9c7c0], [0.28, 0xbcaeb3], [1, 0x8d859c]] });
    k.light({ dir: [0.2, 0.62, 0.76], tones: 'day', ink: 0.7, area: { r: 200, at: [0, 130, 0] }, fog: { color: 0xd6cbc6, near: 700, far: 2600, max: 0.5 } });
    k.world({ eye: [-60, 128, 520], at: [2, 162, 0], fit: [262, 336], yaw: 40, pitch: [-10, 34] });

    // Dark grass under them, then bare tan ground that drops to the river.
    const grass = turf([0x5f7048, 0x76844f, 0x4c5c44], { size: 70, marks: 0.2, mark: 0x36403a }), tan = turf([0xd8b468, 0xe3c27a, 0xc49a56], { size: 80, marks: 0.1, mark: 0x9a7440 });
    k.land({ rect: [-620, -330, 620, 420], cell: 7, height: land, color: (x, z, h) => (z + 22 * noise(x / 46, 3) > -76 ? grass(x, z, h) : tan(x, z, h)) });
    k.water({ y: WATER, rect: [-1300, -900, 1300, -190], colors: [0x3f86a8, 0x5fa3bd, 0xd9ecea], scale: 6, swell: 0.6, shine: 0.12 });
    // A tan spit in the river, with trees.
    for (const [i, [x, y, z, w]] of [[-70, 82, -330, 150], [52, 88, -400, 120], [-250, 80, -360, 190], [320, 84, -350, 200]].entries()) ridge(k, `spit${i}`, { at: [on(x, y, z)[0], WATER - 2, z], w, h: 9, d: 34, peaks: 3, seed: 5 + i, colors: [0xd9b66c, 0xb18a50], top: () => 0.7 });

    // Blue cliffs beyond: a high plateau broken off sheer, and the light lies on the water that crosses it.
    const cliffs = (name: string, x0: number, x1: number, z: number, top: (u: number) => number, seed: number, col: number) => k.clay(name, { group: name, res: 0.25, back: false, shade: 0.7 }, (c) => {
      const n = Math.round((x1 - x0) / 34);
      for (let i = 0; i < n; i++) { const w = (x1 - x0) / n, a = x0 + w * i, t = WATER + top((i + 0.5) / n) * (0.9 + 0.2 * noise(i * 0.9, seed)), d = 40 * noise(i * 1.3, seed + 4), m = 8 * noise(i * 2.1, seed); c.prism([[a - 3, WATER - 8], [a + 2, t - m], [a + w * 0.4, t], [a + w - 1, t - 5], [a + w + 3, WATER - 8]], 'z', z - 90, z + d, i % 3 === 1 ? mix(col, 0x2a4a72, 0.34) : i % 3 ? col : mix(col, 0xffffff, 0.14)); }
    });
    cliffs('c0', -900, 40, -760, (u) => 34 + 40 * Math.sin(u * 7) ** 2 * u, 2, 0x5f98b4); cliffs('c1', 16, 360, -660, (u) => 128 - 70 * u * u, 7, 0x4e8db0); cliffs('c2', 330, 1000, -800, (u) => 50 + 46 * Math.sin(u * 6 + 1) ** 2 * (1 - u), 9, 0x5f98b4);
    // Dark woods along their edge.
    ridge(k, 'woods', { at: [168, 138, -720], w: 330, h: 26, d: 40, peaks: 9, seed: 12, colors: [0x35505a, 0x283c4a], top: () => 0.8 });
    ridge(k, 'far', { at: [0, 120, -1250], w: 2600, h: 64, d: 90, peaks: 9, seed: 4, colors: [0x7fa9be, 0x628ea8], top: (u) => 0.4 + Math.abs(u - 0.57) * 1.5 });

    // The sun between two towers.
    const P = on(83, 183, -1100);
    k.clay('sun', { at: P, ink: false, shadow: false, res: 1 }, (c) => c.glow(6, () => c.lathe(0, 0, 0, [[0, 0], [0.1, 0]], 0xffe98a) && c.prism(Array.from({ length: 30 }, (_, i): P2 => { const a = (i / 30) * Math.PI * 2; return [Math.cos(a) * 27, Math.sin(a) * 27]; }), 'z', -1, 1, 0xf7d23c)));
    k.clay('glory', { at: [P[0], P[1], P[2] - 6], ink: false, shadow: false, res: 0.7 }, (c) => c.glow(4, () => c.prism(Array.from({ length: 34 }, (_, i): P2 => { const a = (i / 34) * Math.PI * 2; return [Math.cos(a) * 58, Math.sin(a) * 58]; }), 'z', -1, 1, 0xf6e08a)));
    for (const j of [0, 1]) k.clay(`ray${j}`, { at: [P[0], P[1], P[2] - 3], ink: false, shadow: false, res: 0.5 }, (c) => c.glow(3, () => { for (let i = 0; i < 12; i++) c.at([0, 0, 0], [0, 0, (i + j / 2) * 30], () => c.prism([[-3, 33], [3, 33], [1.8, j ? 84 : 118], [-1.8, j ? 84 : 118]], 'z', -1, 1, 0xd9a22c)); }));
    for (const [i, x] of [67, 98].entries()) { const [X, Y] = on(x, 150, -930); twinTower(k, `tower${i}`, { at: [X, Y, -930], rot: [0, i ? -14 : 14, 0], h: 88, w: 26 }); }

    for (const [i, [x, y, z, h]] of [[-99, 62, -170, 17], [-90, 60, -160, 14], [-78, 63, -180, 16], [6, 82, -330, 38], [-150, 78, -330, 44], [150, 82, -330, 44], [172, 80, -320, 36]].entries()) roundTree(k, `t${i}`, { at: on(x, y, z), h, seed: i, greens: [0x3f5a4a, 0x55724f, 0x2e4440, 0x6d8755] });

    // The boat with the red sail.
    k.pivot('boat', { at: on(-83, 82, -430) });
    k.clay('boat.b', { parent: 'boat', group: 'boat', res: 1 }, (c) => {
      c.prism([[-20, 9], [-15, -1], [13, -1], [21, 10], [15, 8], [-13, 7]], 'z', -4, 4, 0x4a2f3c); c.limb([0, 6, 0], [0, 38, 0], 0.8, 0.6, 0x4a2f3c);
      c.sheet((u, v) => [-11 + 24 * u, 13 + 21 * v, 4 * Math.sin(Math.PI * u) + 1], 1, 0xc23a34);
    });

    // The rider.
    horse(k, 'h', { ...RIDE, gait: 'walk', harness: 'plain', neck: 'arch', forelock: 'down', lips: 'closed', tack: { strap: BLACK, bridle: BLACK, saddle: 0xc8606e, rim: 0x3a2f40, heart: 0, low: 66, breast: true, rein: bones } });
    knight(k, 'd', SITS, { parent: 'h.seat', at: [0, 5, 0], rot: [0, 90, 0], scale: S, seated: true, group: 'd', steel: STEEL, cloth: BLACK, charge: BLACK, plume: 0xa82a36, skin: BONE, glove: BONE, sleeve: STEEL, plumeLen: 32, plumeRot: [-26, 0, 0], without: ['sword', 'cape'], face: skull, beats: 2 });
    k.pivot('mast', level('d', SITS, SEAT, 'handL', [0, -4.6, 0], [0, -90, 0]));
    flag(k, 'banner', { parent: 'mast', kind: 'death', at: [0, 49, 0], rot: [0, 0, 0], scale: 1 / (RIDE.scale * S), staff: [6, 24], beats: 2, wind: 0.9, group: 'banner' });

    // The bishop, all in gold.
    const stuff = (x: number, y: number): number => { const a = Math.floor(x / 3.4), b = Math.floor(y / 3.4 + (a & 1) / 2), u = x / 3.4 - a - 0.5, v = y / 3.4 + (a & 1) / 2 - b - 0.5; return Math.hypot(u, v) < 0.24 ? ((a * 7 + b * 5) % 9 === 0 ? 0xcf3a34 : 0xa8702c) : 0xf6dc62; };
    person(k, 'b', PLEADS, {
      ...BISHOP, age: 'old', skin: SKIN.fair, face: { mood: 'sad', brow: 0xb8a890 }, hair: { style: 'short', color: 0xe6e0d8 },
      top: { color: 0xf0cc3c, sleeves: 'wide', drop: 0.4, lining: 0xc98a34, neck: 'high' }, skirt: { color: 0xf0cc3c, len: 60, flare: 0.62, pleats: 12, lining: 0xb87a30 }, hands: { L: 'flat', R: 'flat' },
      cloak: { color: 0xf0cc3c, lining: 0xc98a34, len: 88, open: 150, flare: 0.7, trim: 0xd49a34 },
    });
    k.clay('cope', { parent: 'b.body', group: 'b', res: 1.8 }, (c) => c.plate([[14, 19, 14.6, 0, -1], [24, 16.6, 12, 0, -1], [31, 10.6, 9.4, 0, -1], [36, 6.6, 6.6, 0, -1]], (x, y, z) => stuff(x + z, y), { n: 8, turn: 22.5 }));
    k.clay('mitre', { parent: 'b.skull', at: [0, 12.6, -0.8], rot: [-6, 0, 0], group: 'b.mitre', res: 2.2 }, (c) => {
      for (const z of [1, -1]) c.at([0, 0, z * 2.2], [z * 7, 0, 0], () => c.prism([[-7.8, 0], [-9, 9], [0, 24], [9, 9], [7.8, 0]], 'z', -4.6, 4.6, (x, y) => (y < 3.2 || Math.abs(x) < 1.3 ? 0xd89a30 : stuff(x + 9, y))));
      c.cut(() => c.prism([[-3.4, 26], [0, 8], [3.4, 26]], 'x', -12, 12, 0xb87a30));
    });

    // The maiden turns her face away.
    person(k, 'm', swoon(0), {
      ...MAID, age: 'young', skin: SKIN.fair, face: { mood: 'sleep', bold: 1.8 }, hair: { style: 'bun', color: 0x9a5a34 },
      top: { color: 0xc9bfc8, sleeves: 'wide', drop: 0.5, lining: 0x9b8fa4, neck: 'round' }, skirt: { color: 0xc9bfc8, len: 58, wrap: true, lining: 0x9b8fa4 }, legs: { shoe: 'bare' }, hands: { L: 'open', R: 'open' },
    });
    wreath(k, 'garland', { parent: 'm.skull', flower: 0xd8433c, at: [0, 2, 0] });
    // The child does not.
    person(k, 'c', OFFERS, {
      ...CHILD, skin: SKIN.warm, face: { mood: 'calm' }, hair: { style: 'short', color: 0x4a2c26 },
      top: { color: 0x3f8fb4, sleeves: 'rolled', belt: 0x2f4a66, neck: 'round' }, skirt: { color: 0x3f8fb4, len: 24, folds: 7 }, legs: { shoe: 'bare' }, hands: { R: 'fist', L: 'open' },
    });
    wreath(k, 'garland2', { parent: 'c.skull', flower: 0xd8433c });
    k.clay('posy', { parent: 'c.handR', at: [0, -4.6, 0], rot: [90, 0, 0], group: 'posy', res: 2.6 }, (c) => {
      for (const [x, y, z, col] of [[-3.4, 10, 0, 0xf4f0ea], [0.4, 13, 1, 0xf2c83e], [3.8, 9.6, 0.4, 0xf4f0ea], [-0.6, 8, 3, 0xe2604e], [1.4, 9, -3, 0xf4f0ea]] as const) { c.limb([0, -3, 0], [x, y, z], 0.5, 0.4, 0x5f8a4a); c.at([x, y, z], [30, 0, x * 8], () => { c.plate([[-1, 1.2, 1.2], [0.8, 2.9, 2.9], [1.2, 2.6, 2.6]], col, { n: 5 }); c.plate([[0.8, 1, 1], [1.9, 0.8, 0.8]], 0xb8742c, { n: 5 }); }); }
    });

    // The king is already down.
    const along: V3 = [KING.head[0] - KING.feet[0], 0, KING.head[2] - KING.feet[2]], long = Math.hypot(...along), foot: V3 = [KING.feet[0], land(KING.feet[0], KING.feet[2]) + 9, KING.feet[2]], dy = land(KING.head[0], KING.head[2]) + 8 - foot[1];
    const DOWN: Pose = { head: [-16, 24, 0], armL: [10, 0, 34], foreL: [-30, 0, 0], armR: [6, 0, -40], foreR: [-20, 0, 0], legL: [-6, 0, 5], shinL: [10, 0, 0], footL: [30, 16, 0], legR: [-4, 0, -6], shinR: [6, 0, 0], footR: [34, -18, 0] };
    person(k, 'k', DOWN, {
      at: foot, rot: lay([along[0], dy, along[2]], [0, 1, 0]), scale: long / 118, age: 'old', skin: 0xd9c4b0, face: { mood: 'sleep' }, hair: { style: 'short', color: 0xe2dcd6 }, beard: { style: 'long', color: 0xe2dcd6 },
      top: { color: 0x3a7da6, sleeves: 'wide', drop: 0.5, lining: 0x8c2f3c }, skirt: { color: 0x3a7da6, len: 54, wrap: true }, legs: { color: 0xb8323a, shoe: 'shoe', shoeColor: 0xc03038 },
    });
    // His ermine, and the blue robe spread under him.
    k.clay('ermine', { parent: 'k.body', group: 'k.fur', res: 1.5, turn: 0.2 }, (c) => c.soft(3, () => {
      const fur = (x: number, y: number, z: number): number => { const a = Math.floor((x + 40) / 6), b = Math.floor((y + z * 0.6) / 7 + (a & 1) / 2), u = (x + 40) / 6 - a - 0.5, v = (y + z * 0.6) / 7 + (a & 1) / 2 - b - 0.5; return Math.abs(u) < 0.13 && v > -0.3 && v < 0.3 ? 0x33283a : 0xf4efee; };
      c.plate([[-3, 19, 9.4, 0, -1], [8, 21, 10.8, 0, -1], [22, 19, 10.6, 0, -1], [31, 12, 9, 0, -1], [34, 7.6, 7.4, 0, -1]], fur, { n: 10 }); c.plate([[-12, 27, 3.6, 2, -9], [10, 30, 4.4, 2, -9], [28, 23, 4, 0, -9]], fur, { n: 9 });
    }));
    k.clay('train', { parent: 'k.hips', group: 'k.train', res: 1.1, turn: 0.2 }, (c) => c.sheet((u, v) => { const a = (u - 0.5) * 2, W = 24 + 14 * v; return [a * W + 5 * v, 4 - 60 * v, -7 + 5 * Math.cos(a * 5.4) * (0.4 + v * 0.6) - 3 * a * a]; }, 1.6, 0x33709a));

    // What he was: crown and crozier in the grass.
    k.pivot('lost', { at: [-47, land(-47, 26) + 4, 26], rot: [-14, 24, 20], scale: 1.5 });
    crown(k, 'crown', { kind: 'justice', parent: 'lost', y: 0 });
    k.clay('crozier', { at: [4, land(4, 10) + 9, 8], rot: [18, 0, 0], group: 'crozier', res: 1.8 }, (c) => {
      const gold = 0xeebf3e; c.tube(Array.from({ length: 15 }, (_, i): V3 => { const a = 1.2 - i * 0.62, q = 2 + i * 0.62; return [Math.cos(a) * q, Math.sin(a) * q, 0]; }), 1.3, gold);
      c.limb([10, 2, 0], [16, 6, 0], 1.5, 1.9, gold); c.limb([16, 6, 0], [60, 16, -8], 1.4, 1.2, gold);
    });

    for (const [i, [x, z, s]] of [[-92, 34, 1], [-14, 74, 0.8], [28, 96, 1], [104, 70, 1.1], [-66, 78, 0.9], [-128, 10, 1.2], [140, 20, 1.2], [116, -40, 1]].entries()) tuft(k, `g${i}`, { at: [x, land(x, z) - 1, z], scale: s * 0.8, color: 0x7f8f52, flip: i % 2 > 0 });
    boulders(k, 's0', { at: [-112, land(-112, 40) - 2, 40], w: 22, h: 9, n: 2, seed: 3, colors: [0x9a8c88, 0x5f5464] }); boulders(k, 's1', { at: [134, land(134, 60) - 2, 60], w: 30, h: 12, n: 3, seed: 6, colors: [0x9a8c88, 0x5f5464] });
    // Petals of the white rose come down over all of them alike.
    k.particles({ count: 16, colors: [0xf6f1ee], center: [10, 170, 20], box: [280, 330, 150], velocity: [22, -34, 0], size: 1.5, sway: 14 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), P = 2;
    // Slow school pace on the spot: the raised hoof hangs, then goes down like a verdict.
    const beat = t + (0.035 / P) * wave(t, P * 2, 0.27);
    rideHorse(r, 'h', beat + 0.78 / P, 'walk', { strides: P, step: 0 });
    // He looks round, straight at you, for as long as it takes; then rides on.
    const [look] = keys(t, [[0, 0], [0.38, 0], [0.5, 1], [0.74, 1], [0.86, 0]]), breath = wave(t, P * 2, 0.1);
    strike(r, 'd', SITS, sit(0.7 * breath)); r.turn('d.head', 3 * look, -46 * look, 0); r.turn('d.body', 0.8 * breath, -8 * look, 0); r.turn('d.visor', -5 * look, 0, 0);

    idle(r, 'b', t, { calm: 0.4, blinks: [0.2, 0.66] }); strike(r, 'b', PLEADS, plead(0.5 - 0.5 * wave(t, 2, 0.25)));
    const [faint] = keys(t, [[0, 0], [0.4, 0], [0.56, 1], [0.74, 1], [0.92, 0]]);
    strike(r, 'm', swoon(0), swoon(faint + 0.25 * wave(t, 2, 0.4) * (1 - faint)));
    const [face, gift] = keys(t, [[0, 0, 0], [0.12, 0, 0], [0.26, 1, 0], [0.46, 1, 1], [0.76, 1, 1], [0.92, 0, 0]]);
    idle(r, 'c', t, { calm: 0.3, blinks: [0.34, 0.8] }); strike(r, 'c', OFFERS, offer(ease(gift), face));

    r.move('boat', 9 * wave(time, 1), 0.8 * wave(time, 3)); r.turn('boat', 0, 0, 2.4 * wave(time, 2, 0.2));
    r.scale('ray0', 1 + 0.06 * wave(t, 2)); r.scale('ray1', 1 - 0.06 * wave(t, 2)); r.scale('glory', 1 + 0.03 * wave(t, 2, 0.2));
    r.camera(5 * wave(time, 1), 2 * wave(time, 1, 0.3), -14 * look);
  },
  audio: { root: 'C3', scale: 'dorian', space: 0.6, layers: [{ type: 'drone', gain: 0.32, tone: 0.3 }, { type: 'choir', gain: 0.2 }, { type: 'wind', gain: 0.3 }, { type: 'cloth', gain: 0.2 }], events: [{ type: 'bell', gain: 0.42, every: 10 }, { type: 'horse', gain: 0.45, every: 17 }, { type: 'hoof', gain: 0.35, at: [0.127, 0.377, 0.627, 0.877] }] },
});
