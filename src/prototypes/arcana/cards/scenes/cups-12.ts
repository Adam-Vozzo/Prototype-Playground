/**
 * Knight of Cups. He comes at a walk, in no hurry, and carries something that must not spill. Once a loop the grey horse throws up its head, everything about
 * the two of them starts and flutters, and the cup in his hand does not move by a hair.
 * Kept from Smith's card: the arched grey horse with one knee raised, open helm with a wing blown back from it, wings at his heels, coat of blue
 * waves and red fish, the broad black rein, the cup held out level, a stream that winds away through yellow sand, orange rocks, a mauve hill with trees.
 */
import type { Clay, P2, V3 } from '../../engine/clay';
import { curve } from '../../engine/clay';
import { mix, noise } from '../../engine/color';
import { defineScene, ease, held, keys, onCard, wave } from '../../engine/kit';
import { fish, moveFish } from '../../models/creatures';
import { horse, rideHorse } from '../../models/horse';
import { knight } from '../../models/knight';
import { cloud, ridge, riverbed, tuft, winding } from '../../models/nature';
import { reach, strike, type Pose } from '../../models/people';
import { roundTree } from '../../models/plants';
import { cup } from '../../models/regalia';
import { fitting, gorget, inSaddle, locks, onNeck, paced, plateArm, sallet, SEAT, squire, STOCK, type Carry, type Ride } from '../../models/riders';
import { feather } from '../../models/wings';

const LOOP = 10, DRAWINGS = 80, H = 341, TILT = 2, P = 2, FLOOR = 3, WATER = 0.5;
const on = (x: number, y: number, z: number): V3 => onCard(x, y, z, H, TILT);
const STEEL = 0xa9cbda, GREY = 0xbdaeb4, BLUE = 0x5d9db4, RED = 0xc8322e, SKIN = 0xeba468, DEEP = 0x26303c;

// ---- horse and rider
const RIDE: Ride = { at: [-44, FLOOR, 0], horse: 1.65, size: 1.33, seat: [4.5, 5] };
/** Smith's horse has a short deep neck and tucks its chin. */
const NECK: Carry = { turn: -34, shift: [-11, -8.5], size: 0.9 }, HEAD = { turn: -4, size: 1.18 };
/** The step is caught where Smith drew it: near knee high, the hoof folded under. */
const START = 0.68;
/** Where the hand holds the cup: a place in the scene, not on the horse. */
const HAND = on(34, 219, 24), AT: Ride = { ...RIDE, move: paced(START) };
const LEGS: Pose = ([['footL', 1], ['footR', -1]] as const).reduce((p, [f, s]) => reach(p, SEAT, f, inSaddle([-13, 88, -40 * s], AT), { bend: [0.5 * s, 0.2, 0.9] }), { body: [1, 0, 0], head: [1, 0, 0], footL: [-34, 0, 0], footR: [-34, 0, 0] } as Pose);
/** `back` = how far he leans away as the horse throws up its head; `move` = where the trunk is. The cup hand stays where it was. */
const sit = (back: number, move: Ride['move']): Pose => reach(reach({ ...LEGS, body: [1 - 7 * back, 0, 0], head: [1 + 2 * back, 0, 0] }, SEAT, 'handR', inSaddle(HAND, { ...RIDE, move }), { grip: [0, 1, 0], bend: [-0.35, -1, -0.15] }), SEAT, 'handL', [5, 7 + 2 * back, 15 - 3 * back], { grip: [0.5, 0.75, -0.1], bend: [0.8, -0.7, -0.6] });
const SITS = sit(0, paced(START));

// ---- the coat: rows of waves, and red fish in them
const FISH = (u: number, v: number): number => { const b = Math.hypot(u / 5, (v + 0.02 * u * u) / 2.3) - 1, tail = Math.max(u + 3.6, -8.4 - u, Math.abs(v) - 0.5 + (u + 3.6) * 0.85, 0.9 - Math.abs(v) - (u + 8.4) * 0.9); return Math.min(b * 2.3, tail); };
/** `at` = fish as [x, y, heading in degrees, size]. */
const waves = (x: number, y: number, at: readonly (readonly number[])[]): number => {
  for (const [a, b, h, s = 1] of at) { const C = Math.cos(h / 57.3), Q = Math.sin(h / 57.3), u = ((x - a) * C + (y - b) * Q) / s, v = ((y - b) * C - (x - a) * Q) / s, d = FISH(u, v); if (d < 0) return Math.hypot(u - 3.2, v - 0.5) < 0.6 ? 0x3a1420 : RED; if (d < 0.9) return DEEP; }
  const q = (((y + 1.3 * Math.sin(x * 0.85 + 1.6 * Math.sin(y * 0.4)) + 60) / 5.4) % 1);
  return q < 0.3 ? DEEP : q < 0.62 ? BLUE : GREY;
};
/** The broad rein: blue ripples on black. */
const rein = (u: number, v: number): number => { if (u < 0.09 || u > 0.91) return DEEP; const q = u * 3.1 + 0.32 * Math.sin(v * 46 + (u > 0.5 ? 1.6 : 0)); return Math.abs(q - Math.floor(q) - 0.5) < 0.17 ? 0x6fb2bd : DEEP; };

// ---- the ground: one flat bank of sand and a stream that crosses it
/** Where a point of the card lies on the ground. */
const flat = (x: number, y: number): V3 => { let z = 90; while (z > -420 && on(x, y, z)[1] > FLOOR) z -= 1; return on(x, y, z); };
const bank = (x: number, y: number, w: number): [number, number, number] => { const p = flat(x, y); return [p[0], p[2], w * 1.35]; };
const stream = winding([[-420, -190, 14], bank(-120, 32, 12), bank(-62, 31, 9), bank(-46, 27.5, 9), bank(-58, 24, 9), bank(-20, 21.5, 9), bank(34, 18, 8), bank(62, 14, 8), bank(74, 10.5, 8), bank(62, 6.5, 10), bank(70, 0, 15), [112, 60, 22], [190, 130, 30], [330, 200, 40]]);
const lie = (x: number, z: number): number => FLOOR + 2.4 * (noise(x / 60, z / 40) - 0.5) * ease((Math.hypot(x + 30, z * 1.5) - 90) / 80) - Math.max(0, -z - 212) * 0.7 + 12 * ease((z - 60) / 200) * noise(x / 90, 4);
const land = riverbed(lie, stream, WATER, { depth: 5, bank: 6 });
const sand = (x: number, z: number): number => {
  const d = stream(x, z); if (d < 2.2) return 0x8f7a44;
  const i = Math.floor(x / 7), j = Math.floor(z / 9), a = x - i * 7 - 1 - 4 * noise(i * 3.7, j * 5.1), b = z - j * 9 - 1 - 5 * noise(i * 4.3 + 9, j * 2.9);
  if (z > -110 && a > 0 && a < 1.7 && b > 0 && b < 2.6 && noise(i * 7.7, j * 9.1 + 3) > 0.42) return 0x4e3f34;
  return noise(x / 80 + 4, z / 26) > 0.6 ? 0xf4e07a : 0xeccf5e;
};

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.2, 0xe4ece0], [0.02, 0xcfe6ea], [0.16, 0xa9d8e6], [1, 0x86c3da]] });
    k.light({ dir: [0.36, 0.62, 0.7], tones: 'day', area: { r: 200, at: [0, 130, 0] }, fog: { color: 0xcfe6ea, near: 900, far: 3000, max: 0.6 } });
    k.world({ eye: [-40, 130, 540], at: [4, 160, 0], fit: [262, 336], yaw: 40, pitch: [-10, 32] });

    k.land({ rect: [-640, -330, 640, 420], cell: 6, height: land, color: sand });
    k.water({ y: WATER, rect: [-640, -214, 640, 420], colors: [0x5fa9c2, 0x8cc8d6, 0xe8f5f0], scale: 5, swell: 0.3, shine: 0.2, flow: [1, 0.35] });
    // Mauve hills and a dark row of trees on the left, orange rock broken off sheer on the right.
    ridge(k, 'hill0', { at: [on(-62, 33, -240)[0], FLOOR - 4, -240], w: 330, h: 26, d: 46, peaks: 5, seed: 3, colors: [0x9a86a0, 0x7c6a8c], top: (u) => 0.42 + 0.58 * Math.exp(-(((u - 0.46) / 0.14) ** 2)) });
    ridge(k, 'hill1', { at: [420, -40, -430], w: 760, h: 96, d: 90, peaks: 7, seed: 8, colors: [0xa99ab4, 0x8c7ca0], top: (u) => 0.5 + 0.5 * u });
    ridge(k, 'hill2', { at: [-560, -40, -430], w: 800, h: 100, d: 90, peaks: 7, seed: 12, colors: [0xa99ab4, 0x8c7ca0], top: (u) => 1 - 0.5 * u });
    for (const [i, [x, h]] of [[-79, 15], [-68, 19], [-60, 16], [-50, 17], [-41, 20], [-32, 16], [-99, 17], [-128, 20]].entries()) { const p = on(x, 32, -196 - 6 * (i % 3)); roundTree(k, `t${i}`, { at: [p[0], land(p[0], p[2]) - 1, p[2]], h: h * 1.2, trunk: 0.3, seed: i, far: true, greens: [0x2f3a48, 0x3c4a58, 0x232c3a, 0x4a5a64] }); }
    // Three broken slabs, one behind the other: outlines in card units, then the cracks drawn into each.
    const slabs: [number, number, readonly (readonly [number, number])[], readonly (readonly number[])[]][] = [
      [-205, 0xe08a44, [[70, 12], [78, 70], [83, 83], [89, 86], [92, 94], [104, 97], [118, 93], [124, 80], [140, 78], [160, 66], [186, 60], [214, 40], [236, 12]], [[90, 85, 86, 56], [97, 95, 95, 62], [104, 92, 101, 70], [113, 90, 110, 60], [128, 76, 124, 50], [150, 68, 147, 44], [180, 56, 176, 36]]],
      [-186, 0xdb7f5e, [[48, 12], [53, 47], [58, 53], [63, 62], [70, 70], [78, 72], [82, 62], [93, 56], [104, 48], [122, 46], [142, 34], [158, 12]], [[66, 62, 63, 44], [73, 69, 71, 50], [79, 66, 78, 48], [92, 53, 90, 38], [112, 45, 109, 32]]],
      [-168, 0xcf7438, [[2, 14], [14, 27], [26, 33], [35, 43], [46, 49], [58, 42], [70, 42], [82, 34], [100, 31], [118, 22], [130, 12]], [[24, 29, 22, 22], [34, 38, 31, 26], [44, 44, 40, 30], [54, 40, 52, 28], [72, 39, 70, 27], [90, 31, 87, 23]]],
    ];
    for (const [i, [z, col, out, cracks]] of slabs.entries()) k.clay(`rock${i}`, { group: `rock${i}`, res: 0.45, turn: 0.2 }, (c) => {
      const p = out.map(([x, y]): P2 => { const q = on(x, y, z); return [q[0], q[1]]; });
      c.prism(p, 'z', z - 46, z - 8, col); c.prism(p.map(([x, y], j): P2 => [x + (j ? 4 : 8), y - (j && j < p.length - 1 ? 9 : 0)]), 'z', z - 20, z + 4, col);
      c.tint(() => { for (const [a, b, d, e] of cracks) c.limb([on(a, b, z)[0], on(a, b, z)[1], z], [on(d, e, z)[0], on(d, e, z)[1], z], 1.7, 0.8, 0x7a2f30, 12); });
    });
    for (const [i, [x, y, z, h]] of [[95, 95, -205, 14], [103, 97, -205, 17], [73, 39, -160, 12], [61, 27, -158, 10], [84, 28, -156, 12], [96, 40, -170, 11], [47, 23, -156, 9], [66, 62, -184, 10], [134, 34, -170, 14]].entries()) roundTree(k, `b${i}`, { at: on(x, y - 4, z), h, trunk: 0.12, seed: 20 + i, far: true, greens: [0x3a3a3c, 0x4e4a42, 0x2b2a32, 0x5c5a48] });

    // The horse.
    const coat = [0x8c7b86, 0xa3949c, 0xb5a7ad, 0xc5b7bb, 0xd6cacb] as const;
    const kit = fitting(k, { ...STOCK('k'), 'h.mane': false, 'h.reins': false,
      // The model's surcoat over the thighs gets the waves as well.
      ...Object.fromEntries(['L', 'R'].map((s) => [`k.leg${s}.s`, (c: Clay) => c.tint(() => c.shape([-14, -17, -14, 14, 5, 14], (x, y, z) => Math.max(8.2 - Math.hypot(x, z + 1), y - 4, -16.4 - y), (_x, y, z) => waves(z, y, [])))])) });
    horse(kit, 'h', { at: RIDE.at, scale: RIDE.horse, gait: 'walk', neck: 'arch', forelock: 'down', lips: 'closed', harness: 'plain', wind: 3, coat, mane: [0x2b2733, 0x4a4350, 0x8f828c, 0x5d5462, 0xb9abb0], tack: { strap: BLUE, bridle: BLUE, saddle: 0xc9bcc0, rim: BLUE, heart: 0, low: 62, breast: false } });
    // Its mane: long heavy locks that fall from the crest, light and dark by turns.
    locks(k, 'h', { colors: [0x4a4350, 0xa59aa2, 0x342e3a, 0x857a84, 0x4a4350, 0xb4a9b0], length: 1.62 });
    // The broad rein hangs from his hand to the bit, a narrow pale one lies along its upper edge.
    const neck = (x: number, y: number, z: number): V3 => onNeck([x, y, z], AT, { ...NECK, turn: NECK.turn + 2.4 * wave(START, 2, 0.2) - AT.move![2] });
    for (const s of [1, -1] as const) k.clay(`rein${s}`, { parent: 'h.neck', group: 'rein', res: 2 }, (c) => {
      const top: V3[] = [[2, 196, 14 * s], [16, 178, 25 * s], [30, 158, 25 * s], [45, 141, 11 * s]], low: V3[] = [[1, 176, 28 * s], [10, 152, 34 * s], [23, 130, 32 * s], [40, 114, 20 * s]];
      c.sheet((u, v) => { const a = curve(top, v * 3), b = curve(low, v * 3); return neck(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u + 3 * s * Math.sin(u * Math.PI)); }, 1.1, rein);
      c.tube(top.map(([x, y, z]) => neck(x, y + 2, z)), 0.8, 0xe9dfe0);
    });

    // The knight.
    knight(kit, 'k', SITS, { parent: 'h.seat', at: [RIDE.seat![0], RIDE.seat![1], 0], rot: [0, 90, 0], scale: RIDE.size, seated: true, group: 'k', steel: STEEL, cloth: GREY, charge: GREY, skin: SKIN, glove: SKIN, face: squire({ skin: SKIN, hair: 0x5a2c22, lips: 0xb0483e, curls: false, profile: true }), without: ['sword', 'cape', 'plume'], beats: 3 });
    sallet(k, 'k', { steel: STEEL, visor: { out: [[-7.4, 13.5], [-5.6, 15], [1.6, 23.6], [8.8, 18.6], [9.2, 16.2], [10.4, 14.8], [-1.6, 5], [-5.8, 5.6]], hinge: [-3.8, 9], wide: [9.3, 6], slits: [[[1, 16.6], [6.4, 22.4], 1]] }, rim: [[-13, -2.6], [10, 15.2]], guard: [-14.2, -2], chin: [-2, 2] });
    gorget(k, 'k', STEEL);
    plateArm(k, 'k', 'R', { steel: STEEL }); plateArm(k, 'k', 'L', { steel: STEEL });
    // The coat: close to the body, then long over the thigh, ending in a tail behind his leg.
    k.clay('coat', { parent: 'k.body', group: 'coat', res: 2.1 }, (c) => {
      const cut: V3[] = [[-5, 11.6, 9.6], [2, 10.2, 8.4], [10, 10.8, 9], [21, 12.8, 10], [28, 11.6, 8.6], [32, 7.4, 6.8]];
      c.sheet((u, v) => { const q = curve(cut, v * 5), a = (u * 2 - 1) * Math.PI; return [Math.sin(a) * q[1], q[0], Math.cos(a) * q[2]]; }, 1.2, (u, v) => { const y = curve(cut, v * 5)[0], x = (u * 2 - 1) * 33; return y > 30 ? RED : Math.abs(y - 1) < 0.9 ? DEEP : waves(x, y, [[-20.5, 7.6, 12, 0.8], [8, 18, 10, 1], [22, 9, 170, 1], [-2, 26, 190, 0.8]]); });
    });
    for (const [s, x] of [['R', -1], ['L', 1]] as const) k.clay(`skirt${s}`, { parent: 'k.hips', group: 'coat', res: 2.1, wave: { from: [0, -8, 0], along: [0, -30, -4], amp: [0.8, 0, 1.2], cycles: 3, waves: 0.6 } }, (c) => {
      // Rows from the belt down: [y, back edge, front edge, how far out].
      const cut = [[2, -8.8, 9, 10.6], [-5, -9.6, 14, 15.4], [-11, -10, 12.5, 17.8], [-18, -10.4, 4, 18.8], [-28, -10.8, 0.5, 19], [-38, -10.4, -4.5, 18.8]];
      const row = (v: number): number[] => { const q = Math.min(4.999, v * 5), i = Math.floor(q), f = q - i; return cut[i].map((a, j) => a + (cut[i + 1][j] - a) * f); };
      c.sheet((u, v) => { const [y, a, b, out] = row(v); return [x * (out - 3 * Math.abs(u * 2 - 1) ** 3 * (1 - v)), y, a + (b - a) * u]; }, 1.2, (u, v, side) => { const [y, a, b] = row(v); return side * x > 0 ? waves(a + (b - a) * u, y, [[-3.4, -11.6, 14, 0.78], [-2.4, -22, 24, 0.88], [-6, -32.5, 58, 0.66]]) : 0x7c2430; });
    });

    // Behind the leg hangs the red cloth of the saddle; the foot stands in a square blue stirrup.
    for (const [s, x] of [['R', -1], ['L', 1]] as const) {
      k.clay(`strip${s}`, { parent: 'k.hips', group: 'strip', res: 1.6 }, (c) => c.sheet((u, v) => [x * (16.6 + 1.2 * Math.sin(v * 3)), -8 - 35 * v, 0.5 + 8 * u + 2 * v], 1.1, (_u, v) => ((v * 22) % 1 < 0.28 ? 0x4a1822 : 0xa82a30)));
      k.clay(`stirrup${s}`, { parent: `k.foot${s}`, group: 'strip', at: [0, 0, 4.4], rot: [34, x * 52, 0], res: 2 }, (c) => c.tube([[-5.4, 5.4, 0], [5.4, 5.4, 0], [5.4, -6.6, 0], [-5.4, -6.6, 0], [-5.4, 5.4, 0]], 1, BLUE));
    }
    // Fingers round the stem.
    k.clay('grasp', { parent: 'k.handR', group: 'k', res: 2.4 }, (c) => { for (let i = 0; i < 4; i++) c.tube([[-3.4, -2.6, 2.7 - i * 1.7], [-3.7, -6, 2.8 - i * 1.7], [-1.6, -8.4, 2.6 - i * 1.6], [1.4, -7.8, 2.4 - i * 1.5]], [1, 1.05, 1, 0.8], i % 2 ? mix(SKIN, 0xc06a3a, 0.35) : SKIN); });

    // Wings: one pair blown back from the helm, one at each heel.
    const plumage = [0x7f9aa8, 0x5b7688, 0x8aa5b0, 0x607d90, 0x7f9aa8, 0x5b7688];
    const wing = (n: string, parent: string, at: V3, rot: V3, size: number, s: 1 | -1) => {
      k.pivot(n, { parent, at, rot });
      k.clay(`${n}.f`, { parent: n, group: n, res: s < 0 ? 1.8 : 1.2, shade: 0.45, wave: { from: [6, 0, 0], along: [22 * size, 0, 0], amp: [0, 0.9, 0.5], cycles: 6, waves: 0.5 } }, (c) => {
        for (const [i, [a, l]] of [[7, 21], [1, 27], [-3, 24], [-7, 19], [-12, 14.5], [-19, 10]].entries()) feather(c, 1, { p: [(1.6 + i * 0.5) * size, (3.6 - i * 1.2) * size], a, l: l * size, w: 1.75 * size, z: s * (1.1 - i * 0.34), tone: plumage[i], line: 0x1d2632, bend: -7 });
        // The shoulder of it, dotted with short down.
        c.tube([[0, 0, 0], [2.6 * size, 3 * size, 0.7 * s], [7 * size, 4 * size, 0.7 * s], [12 * size, 3.6 * size, 0.5 * s]], [1.9 * size, 2.3 * size, 1.7 * size, 0.5 * size], (x, y) => (Math.hypot(((x + 9) % 2.6) - 1.3, ((y + 9) % 2.2) - 1.1) < 0.5 ? 0xc3d4d8 : 0x55707f), 0.5);
        c.at([0, -0.4 * size, 0], [0, 0, 60], () => c.plate([[-2 * size, 1.5 * size, 1.5 * size], [1.2 * size, 1.9 * size, 1.9 * size]], RED, { n: 8 }));
      });
    };
    for (const [s, x] of [['R', -1], ['L', 1]] as const) {
      wing(`crest${s}`, 'k.skull', [x * 2.4, 17.4, -8.6], [0, 90 - x * 9, 8], 1, x as 1 | -1);
      wing(`heel${s}`, `k.foot${s}`, [x * 2.6, 0.4, -4], [0, 90 - x * 14, 24], 0.72, x as 1 | -1);
    }

    // The cup: it hangs on nothing but its place in the picture.
    k.pivot('grail', { at: HAND });
    cup(k, 'cup', { parent: 'grail', at: [0, 14, 0], h: 71, wide: 1.02, water: 0.85, res: 1.6, gold: 0xf2d64c });
    // Light that spills over instead of water.
    k.particles({ count: 12, colors: [0xfffbe0, 0xffe98a], center: [HAND[0], HAND[1] + 66, HAND[2]], box: [40, 34, 24], velocity: [0, 9, 0], sway: 5, size: 1.4, glow: 2, twinkle: true });

    // One of the fish from his coat, alive.
    k.pivot('pool', { at: [67, WATER + 25, 10] }); // where the stream is wide enough for the whole leap
    fish(k, 'fish', { parent: 'pool', scale: 0.62, colors: [0xd8433a, 0xb22c30, 0xf0a08a] });
    for (const [i, [x, z, s]] of [[-150, 40, 1.2], [-190, -30, 1], [130, -20, 1.1], [150, 30, 1.2], [-40, 90, 1]].entries()) tuft(k, `g${i}`, { at: [x, land(x, z) - 1, z], scale: s, color: 0x8c9a52, flip: i % 2 > 0 });
    for (const [i, [x, y, w]] of [[-190, 300, 120], [210, 320, 150], [60, 372, 130]].entries()) cloud(k, `wisp${i}`, { at: on(x, y, -520), w, h: 16, kind: 'wisp', seed: 4 + i });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), u = START + t * P + 0.03 * wave(t, P * 2, 0.27) - 0.03 * wave(0, P * 2, 0.27);
    // It dips its head, throws it up, shakes it, and thinks better of it.
    const [toss, shy] = keys(t, [[0, 0, 0], [0.4, 0, 0], [0.47, -0.45, 0.1], [0.53, 1, 1], [0.6, 0.55, 0.8], [0.66, 0.75, 0.5], [0.78, 0, 0.1], [0.84, 0, 0], [1, 0, 0]]);
    rideHorse(r, 'h', u / P, 'walk', { strides: P, step: 0 });
    r.scale('h.neck', NECK.size); r.scale('h.poll', HEAD.size); r.move('h.neck', NECK.shift[0], NECK.shift[1]);
    r.turn('h.neck', 0, 0, NECK.turn + 17 * toss); r.turn('h.poll', 0, 0, HEAD.turn + 19 * toss + 3 * shy * wave(t, 20));
    // Smith plants the standing leg well back, and folds the other lower than the parade step does.
    r.turn('h.f1l', 0, 0, -11); r.turn('h.f4l', 0, 0, 11); r.turn('h.f3r', 0, 0, 14 * Math.max(0, wave(t, P, 0.25)));
    r.move('k.head', 0, 1.2, 0);
    for (const s of ['l', 'r']) r.turn(`h.ear${s}`, 0, 0, 34 * shy + 5 * wave(t, 5, s === 'l' ? 0.3 : 0));
    r.turn('h.tail', 0, 0, -8 * shy * wave(t, 6) - 5 * wave(t, 2));
    strike(r, 'k', SITS, sit(0.25 * shy + 0.05 * wave(t, 4), paced(u)));
    r.turn('k.beak', 2.5 * wave(t, 8, 0.2) * (0.3 + shy), 0, 0); r.turn('k.head', -3 * shy, 0, 0);
    for (const [s, x] of [['R', -1], ['L', 1]] as const) {
      const beat = wave(t, 10, 0.1) * (0.25 + shy);
      r.turn(`crest${s}`, 0, -x * (4 * shy + 7 * beat), 3 * wave(t, 5) + 11 * shy + 6 * beat); r.turn(`heel${s}`, 0, -x * (5 * shy + 9 * wave(t, 10, 0.35) * (0.3 + shy)), 9 * shy + 6 * beat);
    }
    moveFish(r, 'fish', t, { act: 'leap', rise: 30, way: 40, from: 0.6, to: 0.72 });
    for (let i = 0; i < 3; i++) r.move(`wisp${i}`, 20 * wave(time, 1, i * 0.3), 0, 0);
    r.camera(4 * wave(time, 1), 1.5 * wave(time, 1, 0.3), -8 * shy);
  },
  audio: { root: 'G3', scale: 'major', space: 0.45, layers: [{ type: 'stream', gain: 0.5 }, { type: 'breeze', gain: 0.3 }, { type: 'harp', gain: 0.2 }], events: [{ type: 'hoof', gain: 0.35, at: [0.177, 0.427, 0.677, 0.927] }, { type: 'horse', gain: 0.3, at: 0.5 }, { type: 'splash', gain: 0.2, at: 0.6 }, { type: 'splash', gain: 0.34, at: 0.72 }] },
});
