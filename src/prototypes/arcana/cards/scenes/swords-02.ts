/**
 * Two of Swords. Blindfolded, arms crossed over her heart, two long swords in perfect balance: a choice
 * held off. Only the sea behind her moves. Kept from Smith's card: white gown, bandage over the eyes,
 * the swords reaching past the picture on both sides, stone bench, quay, rocks in a still sea, far
 * shore, thin yellow moon.
 */
import { noise } from '../../engine/color';
import { defineScene, held, keys, wave } from '../../engine/kit';
import { POSES, SKIN, idle, person, reach, type Pose } from '../../models/people';
import { sword } from '../../models/regalia';

const LOOP = 10, DRAWINGS = 60, FLOOR = 64;
const PLACE = { at: [1, 138, 0] as const, scale: 2.12, seated: true, sex: 'woman' as const };
let POSE: Pose = { ...POSES.sit, head: [2, 0, 0], legL: [-80, 0, 9], shinL: [82, 0, -7], legR: [-80, 0, -9], shinR: [82, 0, 7] };
// Wrists cross on her breastbone; each hand holds its sword in front of the other shoulder.
POSE = reach(POSE, PLACE, 'handR', [19, 206, 30], { grip: [0.53, 0.85, 0.05], bend: [-0.5, -1, 0.1] });
POSE = reach(POSE, PLACE, 'handL', [-18, 206, 37], { grip: [-0.53, 0.85, 0.05], bend: [0.5, -1, 0.1] });

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(3);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xa9cfd2], [0.02, 0x9cc9cf], [0.2, 0x7fb4bf], [0.5, 0x558fa5], [1, 0x2c5876]], stars: 0.35 });
    k.light({ dir: [0.5, 0.72, 0.55], tones: [[0.33, 0.30, 0.48], [0.58, 0.54, 0.72], [1, 1, 1]], ink: 0.5, area: { r: 210, at: [0, 140, 0] }, fog: { color: 0x9cc9cf, near: 1000, far: 4200, max: 0.55 } });
    k.world({ eye: [0, 172, 560], at: [0, 186, 0], fit: [236, 366], yaw: 40, pitch: [-12, 34] });
    k.water({ y: 34, rect: [-2600, -3000, 2600, -58], colors: [0x4f9db4, 0x79bfca, 0xe6f3ee], scale: 7, swell: 1.6, shine: 0.25 });

    // The quay.
    k.clay('quay', { group: 'quay', res: 0.25 }, (c) => c.box(0, FLOOR - 60, 170, 1700, 120, 440, 0, 0xcdbdbb));
    k.clay('edge', { group: 'quay', res: 0.4 }, (c) => c.box(0, FLOOR - 57, -53, 1700, 120, 9, 0, 0xb3a4b0));
    k.clay('bench', { at: [1, FLOOR, -8], group: 'bench', res: 0.7 }, (c) => {
      c.box(0, 26, 0, 78, 52, 44, 0.5, 0xb9b0bb);
      c.plate([[46, 47, 29], [58, 47, 29], [66, 40, 24]], 0xc9c0c8, { n: 4, turn: 45, r: 0.5 });
    });

    // Rocks the tide goes round, and the far shore.
    const rock = (name: string, at: readonly [number, number, number], w: number, h: number, seed: number) => k.clay(name, { at, res: 0.45, soft: 0.5, turn: 0.2, back: false }, (c) => {
      for (let i = 0; i < 4; i++) { const u = (i - 1.5) / 1.5, H = h * (1 - Math.abs(u - 0.2 * Math.sin(seed)) * 0.62); c.at([u * w * 0.34, 0, i % 2 ? 7 : 0], [0, seed * 50 + i * 70, u * -9], () => c.plate([[-12, w * 0.22, 15], [H * 0.55, w * 0.17, 11], [H, w * 0.07, 4]], (_, y) => (y > H * 0.52 ? 0xb8683f : 0x6b4350), { n: 5 + (i % 2) })); }
    });
    rock('r0', [-168, 34, -620], 168, 56, 1); rock('r1', [246, 34, -980], 190, 60, 2); rock('r2', [-520, 34, -760], 200, 70, 3); rock('r3', [420, 34, -420], 150, 46, 4); rock('r4', [104, 32, -80], 60, 15, 5); rock('r5', [-250, 32, -96], 90, 22, 6);
    k.land({ rect: [-2400, -2900, 2400, -2300], cell: 30, texel: 4, shade: 0.7, height: (x, z) => 20 + (64 + 170 * noise(x / 420 + 3) ** 1.5 + 34 * noise(x / 90, 4)) * Math.max(0, 1 - Math.abs(z + 2600) / 300), color: (x) => (noise(x / 260 + 9) > 0.5 ? 0xb98aa0 : 0xc3a35f) });

    // The moon, thin and yellow.
    k.clay('moon', { at: [128, 470, -980], rot: [0, 0, 38], ink: 'soft', shadow: false, res: 0.6, scale: 1 }, (c) => c.glow(5, () => c.shape([-32, -32, -2, 32, 32, 2], (x, y, z) => Math.max(Math.hypot(x, y) - 31, 24.5 - Math.hypot(x + 11, y - 3), Math.abs(z) - 2), 0xf7dc6a)));

    person(k, 'w', POSE, {
      ...PLACE, skin: SKIN.warm, face: { mood: 'sleep' }, hair: { style: 'fringe', color: 0x2c2230 },
      top: { color: 0xece7e2, sleeves: 'tight', neck: 'round' }, skirt: { color: 0xece7e2, len: 62, flare: 0.5 }, hands: { L: 'fist', R: 'fist' }, legs: { shoe: 'shoe', shoeColor: 0xd9b95c },
    });
    k.clay('blind', { parent: 'w.skull', group: 'w', res: 3, soft: 0.5 }, (c) => c.plate([[7.8, 6.6, 7.8, 0, -0.5], [12.2, 6.9, 8.0, 0, -0.5]], 0xf4f1ec, { n: 12, turn: 15 }));
    for (const [n, s] of [['L', 1], ['R', -1]] as const) { k.pivot(`grip${n}`, { parent: `w.hand${n}`, at: [0, -4.6, 0], rot: [90, 0, 0] }); sword(k, `sword${n}`, { parent: `grip${n}`, rot: [0, 90 + s * 12, 0], size: 1.02, gold: 0xbfd0da, group: `sword${n}`, pop: true }); }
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
  audio: { root: 'E3', scale: 'minor', space: 0.6, layers: [{ type: 'sea', gain: 0.55, rate: 0.7 }, { type: 'night', gain: 0.3 }, { type: 'pad', gain: 0.2, tone: 0.3 }], events: [{ type: 'swordRing', gain: 0.14, every: 11 }] },
});
