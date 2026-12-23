/**
 * XII The Hanged Man. Hung by one foot from a living tree, quite at peace, with light round his head: he has
 * let go. The whole scene is one slow pendulum. Kept from Smith's card: T-shaped tree in leaf, red
 * hose, blue tunic, yellow shoes, free leg crossed behind to make a 4, hands behind his back, rayed halo,
 * empty pale sky.
 */
import { hash, noise } from '../../engine/color';
import type { Clay, P2, V3 } from '../../engine/clay';
import { defineScene, held, wave, type Kit } from '../../engine/kit';
import { cloud } from '../../models/nature';
import { idle, person, POSES, reach, SKIN, type Place, type Pose } from '../../models/people';

const LOOP = 12, DRAWINGS = 96, S = 2.14;
/** Everything hangs from the front of the beam. */
const PIN: V3 = [13, 312, -4], BARK = 0xa9633f, DARK = 0x5f3438, LEAF = [0x4f8a4c, 0x6ba354, 0x3a6d4a];
const PLACE: Place = { at: [-10, -14, 8], rot: [0, 0, 180], scale: S };
let POSE: Pose = { ...POSES.stand, legR: [0, 0, 0], shinR: [0, 0, 0], footR: [24, 0, 0], head: [-4, 0, 0] };
// Seen from below his own feet: left leg bent out and crossed behind the right, hands behind the small of his back.
POSE = reach(POSE, PLACE, 'footL', [14, -101, -15], { bend: [-1, 0.25, 0.7] });
POSE = { ...reach(POSE, PLACE, 'handL', [-17, -184, -17], { bend: [-1, -0.15, 0] }), footL: [30, 0, 0] };
POSE = reach(POSE, PLACE, 'handR', [-3, -187, -17], { bend: [1, -0.15, 0] });

const leaf = (c: Clay, at: V3, turn: V3, s: number, color: number) => c.at(at, turn, () => c.prism([[0, 0], [2.6, 3.4], [2.3, 6.6], [0, 11], [-2.3, 6.6], [-2.6, 3.4]], 'z', -0.5, 0.5, color), s);
/** Leaves on a hanging spray, tip down. */
const spray = (k: Kit, name: string, at: V3, len: number, wide: number, seed: number, o: { rot?: V3; n?: number; up?: boolean } = {}) =>
  k.clay(name, { at, rot: o.rot, group: name, res: 0.85, turn: 0.3, wave: { from: [0, 0, 0], along: [0, o.up ? len : -len, 0], amp: [2.2, 0, 1.6], cycles: 2, waves: 0.7, phase: seed * 0.17 } }, (c) => {
    const n = o.n ?? Math.round(len / 2.6), dir = o.up ? 1 : -1;
    c.tube([[0, 0, 0], [wide * 0.1, dir * len * 0.4, 1], [-wide * 0.1, dir * len * 0.9, 0]], [1.5, 1, 0.6], DARK);
    for (let i = 0; i < n; i++) {
      const v = (i + 0.5) / n, side = i % 2 ? 1 : -1, w = wide * (1 - v * 0.62) * (0.35 + 0.65 * hash(i, seed)), z = (hash(i, seed + 3) - 0.35) * 13;
      leaf(c, [side * w * 0.72, dir * v * len, z], [(hash(i, seed + 5) - 0.5) * 50, (hash(i, seed + 6) - 0.5) * 70, side * (o.up ? -38 : -128) + (hash(i, seed + 8) - 0.5) * 50], 1 + 0.5 * hash(i, seed + 9), LEAF[Math.floor(hash(i, seed + 2) * 2.99)]);
    }
  });

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(0);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xeae0d6], [0, 0xe2d8d2], [0.25, 0xd5cbcb], [0.6, 0xbbb6c4], [1, 0x9a9bb6]] });
    k.light({ dir: [-0.5, 0.45, 0.75], tones: [[0.38, 0.30, 0.44], [0.62, 0.53, 0.66], [1, 1, 1]], ink: 0.55, area: { r: 230, at: [0, 170, 0] }, fog: { color: 0xe2d8d2, near: 620, far: 2200, max: 0.7 } });
    k.world({ eye: [-26, 150, 540], at: [0, 172, 0], fit: [236, 420], yaw: 40, pitch: [-14, 34] });

    // The living T: a trunk that leans away from him, a crossbeam still putting out leaves.
    k.clay('tree', { res: 0.62, soft: 1.8 }, (c) => {
      // A few long strokes down the bark.
      const bark = (x: number, y: number, z: number) => { const a = (Math.atan2(x, z) + Math.PI) * 1.9 + 0.5 * Math.sin(y / 40), i = Math.floor(a); return a - i < 0.17 && hash(i, Math.floor(y / 38 + hash(i, 3) * 5)) > 0.5 ? DARK : BARK; };
      c.tube([[-6, -150, -66], [-8, -60, -62], [-4, 40, -56], [-7, 150, -47], [-9, 250, -33], [-8, 312, -22]], [24, 17, 13.4, 12, 11.4, 9], (_x, _y, _z, x, y, z) => bark(x + 6, y, z + 42 + 0.09 * (240 - y)));
      c.tube([[-220, 332, -34], [-150, 318, -26], [-70, 317, -22], [0, 315, -20], [80, 318, -22], [160, 317, -26], [226, 336, -36]], [5, 7, 7.6, 7.6, 7.4, 6.4, 4], (_x, _y, _z, x, y) => (Math.abs(((x + 400) % 47) - 20) < 9 + 5 * Math.sin(x) && Math.abs(y - 313 + 2 * Math.sin(x * 0.2)) < 0.9 ? DARK : BARK));
      c.limb([-10, 280, -28], [-30, 314, -23], 5, 4, BARK); c.limb([-7, 280, -28], [14, 314, -23], 5, 4, BARK);
      // Knots, a sawn branch, the crown it still means to have.
      c.at([-18, 236, -26], [0, -50, 40], () => { c.limb([0, 0, 0], [0, 12, 0], 4.4, 3.4, BARK); c.tint(() => c.ball(0, 15.4, 0, 3.6, 0xdcb083)); });
      for (const [x, y, h, l] of [[-150, 322, 70, -16], [-60, 322, 46, 9], [64, 322, 58, -8], [150, 322, 84, 14]]) c.tube([[x, y - 6, -24], [x + l * 0.3, y + h * 0.5, -26], [x + l, y + h, -24]], [4, 2.8, 1.2], BARK);
      for (const [a, l] of [[-60, 90], [10, 80], [75, 96], [150, 76], [215, 84]]) { const A = (a * Math.PI) / 180; c.tube([[-6, -122, -66], [-6 + Math.sin(A) * l * 0.5, -142, -66 + Math.cos(A) * l * 0.5], [-6 + Math.sin(A) * l, -176, -66 + Math.cos(A) * l]], [16, 9, 4], BARK); }
    });
    // Foliage: heavy at both ends, as on the card, a few sprigs between.
    spray(k, 'l0', [-92, 314, -8], 84, 26, 1); spray(k, 'l1', [-112, 316, -26], 96, 28, 2); spray(k, 'l2', [91, 316, -8], 78, 25, 3); spray(k, 'l3', [114, 316, -24], 92, 28, 4);
    spray(k, 'l4', [-55, 310, -12], 17, 12, 5, { n: 5 }); spray(k, 'l5', [49, 311, -12], 20, 14, 6, { n: 6 }); spray(k, 'l6', [-17, 266, -24], 24, 13, 7, { n: 7, rot: [0, 0, -42] });
    spray(k, 'l7', [-76, 319, -16], 18, 16, 8, { n: 6, up: true }); spray(k, 'l8', [54, 320, -16], 18, 15, 9, { n: 6, up: true }); spray(k, 'l9', [95, 321, -16], 15, 17, 10, { n: 6, up: true });
    for (const [i, [x, h, l]] of [[-150, 84, -16], [-60, 60, 9], [64, 70, -8], [150, 96, 14]].entries()) spray(k, `u${i}`, [x + l * 0.4, 336, -24], h, 26, 12 + i, { up: true });
    for (const [i, [x, y]] of [[-168, 316], [-206, 324], [166, 314], [206, 322]].entries()) k.copy(`h${i}`, i % 2 ? 'l1' : 'l3', { at: [x, y, -28] });

    k.copy('e0', 'u0', { at: [-218, 332, -34], rot: [0, 0, 58] }); k.copy('e1', 'u3', { at: [222, 336, -36], rot: [0, 0, -58] });

    // Below the picture: the rock it grows on, above a quiet floor of cloud.
    k.land({ rect: [-300, -330, 300, 210], cell: 9, height: (x, z) => { const r = Math.hypot(x + 6, z + 62); return -136 - 0.0042 * r * r * (1 + 0.5 * noise(x / 40, z / 40)) + 9 * noise(x / 30, z / 30); }, color: (x, z, h) => (h < -196 + 30 * noise(x / 24, z / 24) ? 0x9c8a92 : noise(x / 34 + 5, z / 34) > 0.6 ? 0x93a760 : 0x7f9a58) });
    for (const [i, [x, y, z, w, h]] of [[-240, -350, -240, 420, 120], [250, -380, -330, 460, 130], [0, -370, 40, 460, 110], [-420, -380, 120, 420, 120], [430, -390, 60, 400, 110], [-60, -440, -700, 760, 170], [-760, -420, -620, 700, 170], [760, -440, -760, 720, 180]].entries())
      if (i < 3) cloud(k, `c${i}`, { kind: 'heap', at: [x, y, z], w, h, seed: 3 + i * 4, colors: [0xf3ece8, 0xd2c6ce, 0xa99cb0], curls: 0 }); else k.copy(`c${i}`, `c${i % 3}`, { at: [x, y, z], scale: w / 440 });

    // The rope: over the beam, round the ankle.
    k.pivot('hang', { at: PIN });
    k.clay('rope', { parent: 'hang', group: 'rope', res: 1.6 }, (c) => {
      const R = 0xe0cd94;
      for (const x of [-3.4, 0.6]) c.at([x, 3, -16], [0, 0, x], () => c.ring(0, 0, 0, 9.4, 1.5, 'x', R));
      for (const x of [-3, 1.4]) c.limb([x, 0, -8], [x * 0.7, -33, 4], 1.5, 1.5, R);
      for (const y of [-33, -36.6]) c.ring(0, y, 7, 7.4, 1.7, 'y', R);
      c.limb([5, -33, 13], [11, -46, 13], 1.3, 1, R);
    });
    person(k, 'm', POSE, {
      ...PLACE, parent: 'hang', group: 'm', age: 'young', skin: SKIN.fair, face: { mood: 'calm' }, hair: { style: 'short', color: 0xcdb679 },
      top: { color: 0x67b3da, sleeves: 'tight', neck: 'round', belt: 0x2f2836 }, skirt: { color: 0x67b3da, len: 11, wrap: true }, legs: { color: 0xd8352b, shoe: 'shoe', shoeColor: 0xe8d282 }, hands: { L: 'fist', R: 'fist' },
    });
    // His hair falls away from his face.
    k.clay('locks', { parent: 'm.skull', group: 'm', res: 1.9, soft: 0.5, wave: { from: [0, 14, 0], along: [0, 16, 0], amp: [1, 0, 0.6], cycles: 2, waves: 0.4 } }, (c) => {
      for (const [x, z, h, l] of [[-5.4, 2, 10, -1], [-3, 4.4, 14, -0.4], [0, 4.8, 17, 0.6], [3.2, 4.2, 13, 1], [5.4, 1.6, 9, 1.6], [-3.4, -3, 13, -1], [3, -3, 14, 0.6], [0, -1, 18, 0]]) c.at([x, 13, z], [0, 0, -l * 5], () => c.plate([[0, 2.5, 2.4], [h * 0.55, 2.2, 2], [h, 0.4, 0.4, l * 0.3]], 0xcdb679, { n: 5 }));
    });
    k.clay('halo', { parent: 'm.skull', at: [0, 8, -9], group: 'halo', res: 1.6, shadow: false }, (c) => c.glow(5, () => c.prism(Array.from({ length: 28 }, (_, i): P2 => { const a = (i / 28) * Math.PI * 2; return [Math.cos(a) * 12, Math.sin(a) * 12]; }), 'z', -0.8, 0.8, 0xfbe983)));
    for (const j of [0, 1]) k.clay(`rays${j}`, { parent: 'halo', group: 'halo', res: 1.6, shadow: false }, (c) => c.glow(3, () => { for (let i = 0; i < 16; i++) c.at([0, 0, 0], [0, 0, (i + j / 2) * 22.5], () => c.prism([[-1.15, 13.4], [1.15, 13.4], [0.5, j ? 17 : 18.6], [-0.5, j ? 17 : 18.6]], 'z', -0.7, 0.7, 0xe3ae3a)); }));
    k.lamp({ at: [2, 62, 18], color: 0xffeeb0, radius: 62, power: 0.3 });
    k.particles({ count: 5, colors: [LEAF[0], LEAF[1]], center: [0, 160, 30], box: [260, 420, 120], velocity: [6, -26, 0], sway: 14, size: 3 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), swing = wave(t, 1), lag = wave(t, 1, -0.05);
    // One slow swing, and he turns a little on the rope at each end of it.
    idle(r, 'm', t, { calm: 0.5, beats: 3 });
    r.turn('hang', 1.2 * wave(t, 1, 0.2), 9 * wave(t, 1, -0.12), 2.6 * swing);
    r.turn('m.head', 0, 0, 2.4 * lag); r.turn('m.legL', 0, 0, 1.6 * wave(t, 1, -0.08));
    r.scale('rays0', 1 + 0.07 * wave(t, 3)); r.scale('rays1', 1 - 0.07 * wave(t, 3)); r.lamp(0, 0.3 + 0.08 * wave(time, 3));
    for (let i = 0; i < 8; i++) r.move(`c${i}`, 16 * wave(time, 1, i * 0.3), 0, 0);
    r.camera(5 * wave(time, 1, 0.25), 2 * wave(time, 1), 0);
  },
  audio: { root: 'D3', scale: 'lydian', space: 0.75, layers: [{ type: 'breeze', gain: 0.3, rate: 0.7 }, { type: 'pad', gain: 0.3, tone: 0.4 }, { type: 'shimmer', gain: 0.12 }], events: [{ type: 'creak', gain: 0.34, at: [0.2, 0.7] }, { type: 'bell', gain: 0.14, every: 14 }] },
});
