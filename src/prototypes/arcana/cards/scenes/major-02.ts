/**
 * II The High Priestess. She sits between the black pillar and the white one, before a veil she could
 * draw aside and does not. Behind it, the sea. Kept from Smith's card: B and J on their lotus pillars, the
 * veil with its palms and split pomegranates, horned crown with the full moon in it, equal-armed cross,
 * the TORA half hidden in her mantle, robe running out into water, crescent at her feet.
 */
import { noise } from '../../engine/color';
import { defineScene, held, keys, wave } from '../../engine/kit';
import { facet, type Clay, type P2, type V3 } from '../../engine/clay';
import { idle, person, POSES, reach, SKIN, type Place, type Pose } from '../../models/people';

const LOOP = 10, DRAWINGS = 80, BACK = -46, FLOOR = 20;
const PLACE: Place = { at: [0, FLOOR + 90, -8], scale: 2.52, seated: true, sex: 'woman' };
let POSE: Pose = { ...POSES.sit, head: [3, 0, 0], legL: [-82, 0, 11], shinL: [84, 0, -9], legR: [-82, 0, -11], shinR: [84, 0, 9] };
POSE = reach(POSE, PLACE, 'handL', [17, 141, 40], { grip: [1, 0.1, 0], bend: [0.6, -1, -0.2] });
POSE = reach(POSE, PLACE, 'handR', [-24, 142, 38], { grip: [1, 0.1, 0], bend: [-0.6, -1, -0.2] });

const INK = 0x2b2534, BONE = 0xd6cbcb, SKY = 0x86c8e4, DEEP = 0x4f93bf;
/** A letter from straight strokes on a 2 × 3 grid, `h` high. */
const stroke = (c: Clay, x: number, y: number, z: number, h: number, w: number, color: number, lines: readonly (readonly [number, number, number, number])[]) => {
  const u = h / 3;
  for (const [a, b, d, e] of lines) c.limb([x + a * u, y + b * u, z], [x + d * u, y + e * u, z], w, w, color);
};
const T = [[0, 3, 2, 3], [1, 0, 1, 3]] as const, O = [[0.4, 0, 1.6, 0], [0.4, 3, 1.6, 3], [0, 0.5, 0, 2.5], [2, 0.5, 2, 2.5]] as const, R = [[0, 0, 0, 3], [0, 3, 1.5, 3], [1.9, 2.6, 1.9, 1.9], [0, 1.5, 1.6, 1.5], [1, 1.5, 2, 0]] as const, A = [[0, 0, 1, 3], [1, 3, 2, 0], [0.4, 1, 1.6, 1]] as const;

/** Lotus pillar: drum base, shaft, a ring of petals, then the bell opening upward. */
const pillar = (c: Clay, body: number, line: number): void => {
  c.plate([[FLOOR, 29, 29], [FLOOR + 14, 29, 29], [FLOOR + 18, 25, 25], [FLOOR + 25, 25, 25], [FLOOR + 28, 21, 21]], body, { n: 16, r: 0.5 });
  c.plate([[FLOOR + 24, 19.5, 19.5], [272, 18, 18]], body, { n: 16 });
  c.plate([[268, 21, 21], [276, 23, 23], [300, 25, 25], [324, 35, 35], [344, 50, 50], [350, 54, 54], [354, 54, 54]], body, { n: 16 });
  for (let i = 0; i < 8; i++) c.at([0, 0, 0], [0, i * 45, 0], () => {
    const petal = (w: number, h: number): P2[] => [[-w * 0.6, 270], [-w, 280], [0, 270 + h], [w, 280], [w * 0.6, 270]];
    { c.prism(petal(9.5, 38), 'z', 21, 27, line); c.prism(petal(7.4, 32), 'z', 24, 28, body); c.prism(petal(4.2, 23), 'z', 25, 29, line); c.prism(petal(2.4, 16), 'z', 26, 30, body); }
  });
};
/** The veil hangs from its rod: everything on it moves with the same slow wave. */
const HANG = { from: [0, 0, 0] as V3, along: [0, -300, 0] as V3, amp: [2, 0, 8] as V3, cycles: 1, waves: 0.8 };
const hem = (x: number) => -8 + 7 * (Math.abs(x) / 58) ** 2; // the top edge sags between the pillars

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(2);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xc8e6ea], [0, 0xb4dfe9], [0.16, 0x86cae4], [0.4, 0x4d9bcb], [0.7, 0x2f6da6], [1, 0x204b82]], stars: 0.4, starColor: 0xfaf3d4 });
    k.light({ dir: [-0.5, 0.62, 0.7], tones: [[0.32, 0.30, 0.50], [0.58, 0.55, 0.76], [1, 1, 1]], ink: 0.6, area: { r: 210, at: [0, 150, 0] }, fog: { color: 0xb4dfe9, near: 900, far: 4200, max: 0.5 } });
    k.world({ eye: [0, 150, 560], at: [0, 176, 0], fit: [262, 372], yaw: 40, pitch: [-10, 36] });
    k.lamp({ at: [6, 76, 104], color: 0xffe9a0, radius: 74, power: 0.32 });

    // Terrace, and the sea on every side of it.
    k.land({ rect: [-420, -150, 420, 330], cell: 30, height: () => FLOOR, color: (x, z) => (Math.abs(x) > 400 || z < -134 || z > 312 ? 0xb99f86 : (Math.floor((x + 1200) / 60) + Math.floor((z + 1200) / 60)) % 2 ? 0xe9cf6a : 0xdfc05a) });
    k.clay('steps', { group: 'terrace', res: 0.25 }, (c) => { for (const [y, w, d, h, col] of [[1, 840, 480, 40, 0xc2b0b0], [37, 910, 550, 30, 0xb3a2a8], [64, 990, 630, 40, 0xa5949f]]) c.slab([-w / 2, FLOOR - y - h, 90 - d / 2], [w / 2, FLOOR - y, 90 + d / 2], [1, 1, 1], () => col); });
    k.water({ y: FLOOR - 46, rect: [-3400, -4400, 3400, 900], colors: [0x4c9cc0, 0x79bfd6, 0xecf6f0], scale: 9, swell: 1.4, shine: 0.3 });

    // Severity and mercy, then the rest of the colonnade.
    k.clay('boaz', { at: [-87, 0, BACK], res: 0.5, soft: 0.4 }, (c) => pillar(c, INK, 0x8d84a0)); k.clay('boaz.b', { parent: 'boaz', group: 'boaz', res: 1, soft: 0.4 }, (c) => { c.at([0, 170, 0], 0, () => { c.prism([[-9, 0], [-9, 31], [4, 31], [8, 28], [8, 19], [5, 16.4], [9, 13], [9, 3], [5, 0]], 'z', 14, 20.6, BONE); c.cut(() => c.prism([[-4, 18], [-4, 27], [2, 27], [3.6, 25], [3.6, 20], [2, 18]], 'z', 10, 30, INK).prism([[-4, 4], [-4, 14], [2.4, 14], [4.4, 12], [4.4, 6], [2.4, 4]], 'z', 10, 30, INK)); c.box(-1, 15, 16.6, 13, 27, 4, 0, INK); }); });
    k.clay('jachin', { at: [87, 0, BACK], res: 0.5, soft: 0.4 }, (c) => pillar(c, BONE, 0x74697e)); k.clay('jachin.j', { parent: 'jachin', group: 'jachin', res: 1, soft: 0.4 }, (c) => { c.prism([[-3, 201], [10, 201], [10, 197], [6.6, 197], [6.6, 177], [3, 171], [-5, 171], [-9, 176], [-9, 181], [-5, 181], [-4, 177.4], [-2, 176], [1, 176], [2.4, 178], [2.4, 197], [-3, 197]], 'z', 14, 20.8, INK); });
    k.clay('b', { at: [-222, 0, -112], res: 0.42 }, (c) => pillar(c, INK, 0x8d84a0)); k.clay('j', { at: [222, 0, -112], res: 0.42 }, (c) => pillar(c, BONE, 0x74697e));
    for (const [i, [x, z]] of [[-384, -60], [-384, 150], [-384, 330]].entries()) { k.copy(`b${i}`, i % 2 ? 'b' : 'j', { at: [x, 0, z] }); k.copy(`j${i}`, i % 2 ? 'j' : 'b', { at: [-x, 0, z] }); }

    // The veil.
    k.pivot('veil', { at: [0, 326, BACK] });
    k.clay('rod', { parent: 'veil', group: 'rod', res: 1 }, (c) => { c.limb([-72, 3, 0], [72, 3, 0], 2.4, 2.4, 0xe2b244); for (let i = 0; i < 9; i++) c.ring(-54 + i * 13.5, 0, 0, 4.4, 1.1, 'x', 0xe2b244); });
    k.clay('cloth', { parent: 'veil', res: 0.5, wave: HANG, turn: 0.25 }, (c) => c.sheet(facet((u, v) => { const x = (u - 0.5) * 120, i = Math.round(u * 24); return [x, hem(x) - v * (296 - FLOOR + hem(x)), (i % 2 ? 1.6 : -1.6) * (0.4 + v)]; }, 24, 20), 1.6, 0x5b5169));
    k.clay('fruit', { parent: 'veil', group: 'cloth', res: 1.2, soft: 0.4, wave: HANG, back: false }, (c) => {
      const pome = (x: number, y: number, s: number) => c.at([x, y, 4], 0, () => {
        c.prism(Array.from({ length: 16 }, (_, i): P2 => { const a = (i / 16) * Math.PI * 2; return [Math.cos(a) * 17, Math.sin(a) * 12.5]; }), 'z', -1, 2, 0xf0d458);
        c.prism([[-4, 11], [-1.4, 19], [1.4, 19], [4, 11]], 'z', -1, 2, 0xf0d458);
        c.prism([[0, 11], [6.4, 5], [8, -3], [4, -10], [-4, -10], [-8, -3], [-6.4, 5]], 'z', 0, 3, 0x8e2236);
        for (const [a, b] of [[0, 6], [-3.6, 1], [3.6, 1], [0, -4], [-4, -6.4], [4, -6.4]]) c.ball(a, b, 3, 2, 0xe05244);
      }, s);
      const palm = (x: number, y: number) => c.at([x, y, 4], 0, () => {
        c.prism([[-2.2, -34], [-1.8, 8], [1.8, 8], [2.2, -34]], 'z', -1, 1.6, 0xd9b04a);
        for (const s of [-1, 1]) for (const [a, l, d] of [[62, 17, -3], [28, 19, -6], [-6, 18, -9]]) { const A = (a * Math.PI) / 180, X = Math.cos(A) * l * s, Y = Math.sin(A) * l; c.prism([[0, 5], [X * 0.55 - Y * 0.16 * s, Y * 0.55 + 8], [X, Y + d + 4], [X * 0.6, Y * 0.5 + 0.5]], 'z', 0, 2.4, 0x6fae58); }
        c.prism([[-3, 6], [0, 21], [3, 6]], 'z', 0.4, 3, 0xf0d458);
      });
      for (let i = 0; i < 26; i++) { const x = ((i * 37) % 104) - 52, y = -22 - i * 10.4, a = (i * 2.4) % 3.1; c.at([x, y, 3], [0, 0, a * 57], () => c.prism([[-6, 0], [0, 2.6], [6, 0], [0, -2.6]], 'z', -1, 1, 0x3e3450)); }
      pome(0, -38, 1.06); for (const s of [-1, 1]) { pome(s * 46, -68, 0.94); pome(s * 47, -142, 0.94); pome(s * 47, -222, 0.94); palm(s * 40, -28); palm(s * 40, -104); palm(s * 47, -184); }
    });

    k.clay('seat', { at: [0, FLOOR, -14], res: 0.6 }, (c) => c.box(0, 42, 0, 112, 84, 56, 0.6, 0xb9aeb6).box(0, 4, 2, 122, 8, 62, 0.5, 0xa79ca8));
    person(k, 'p', POSE, {
      ...PLACE, skin: SKIN.warm, face: { mood: 'calm' }, hair: { style: 'short', color: 0x2c2230 },
      top: { color: 0xc9dfea, sleeves: 'tight', neck: 'round' }, skirt: { color: 0xeaf1f5, len: 60, flare: 0.8, folds: 8, paint: (u) => (u > 0.6 || u < 0.1 ? SKY : 0xeaf1f5) }, hands: { L: 'fist', R: 'fist' },
      cloak: { color: SKY, lining: DEEP, len: 78, open: 64, folds: 7, flare: 0.7, seat: 24 }, hood: { color: SKY, lining: 0x3c5f8c, up: true },
    });
    k.clay('cross', { parent: 'p.body', group: 'cross', res: 2 }, (c) => c.box(0, 18.6, 11.4, 2.4, 10.4, 1.8, 0, 0xfffdf6).box(0, 20, 11.4, 8, 2.4, 1.8, 0, 0xfffdf6));
    // Crown of Isis: the moon full, between waxing and waning.
    k.clay('crown', { parent: 'p.skull', group: 'crown', res: 2, soft: 0.5 }, (c) => {
      c.plate([[16.6, 9.0, 9.8, 0, -1.4], [19.6, 9.8, 10.4, 0, -1.4]], 0xdfe9ef, { n: 12, turn: 15 });
      c.mirror(() => c.tube([[6.6, 18.8, 4], [11, 21, 3.4], [14.4, 26, 2.6], [15, 32, 2.6]], [2.4, 2.4, 1.7, 0.5], 0xeef4f6));
      c.glow(2, () => c.ball(0, 27, 4, 5.8, 0xfbfdfb));
    });
    k.clay('tora', { at: [-6, 142, 40], rot: [0, 0, 5], group: 'tora', res: 2 }, (c) => {
      c.limb([-20, 0, 0], [22, 0, 0], 6.4, 6.4, 0xe6dccf); c.prism([[-20, 1], [16, 1], [12, -17], [-20, -13]], 'z', 3.4, 5.4, 0xe6dccf); c.ring(22, 0, 0, 4, 0.8, 'x', 0x7b6b70);
      [T, O, R, A].forEach((l, i) => stroke(c, -15 + i * 8, -3.4, 5.9, 7, 0.75, INK, l));
    });

    // Her robe runs down over the step and turns to water.
    k.clay('train', { group: 'p', res: 0.7, turn: 0.3, wave: { from: [4, 60, 40], along: [30, 0, 80], amp: [0, 2.6, 0], cycles: 2, waves: 2 } }, (c) => c.sheet(facet((u, v) => {
      const a = (u - 0.5) * 3.7, i = Math.round(u * 30), z = i % 2 ? 1 : -1, r = 34 + 52 * v + (6 + 9 * v) * Math.sin(u * 13 + 1) * v + 16 * v * u;
      return [6 + Math.sin(a) * r * 1.18, FLOOR + 3.6 + 32 * (1 - v) ** 2.4 + z * 2.2 * (1 - v * 0.6), 40 + Math.cos(a) * r * 0.78];
    }, 30, 9), 1.4, (u, v) => { const f = noise(u * 17, v * 1.4); return f > 0.62 ? 0xf0f6f8 : f < 0.34 ? DEEP : SKY; }));

    k.clay('moon', { at: [20, 67, 98], rot: [0, 0, 37], group: 'moon', res: 1.2, pop: true, shadow: false }, (c) => c.glow(4, () => c.shape([-36, -37, -3, 36, 36, 3], (x, y, z) => Math.max(Math.hypot(x, y) - 35, 30.4 - Math.hypot(x, y - 11), Math.abs(z) - 2.4), 0xf8dc62)));
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), breath = wave(t, 3);
    idle(r, 'p', t, { calm: 0.8, beats: 3 });
    // The veil lifts in a breath from the sea, and she looks up from the scroll at whoever is asking.
    const [air, look] = keys(t, [[0, 0, 0], [0.3, 0, 1], [0.42, 1, 1], [0.56, 0.35, 0], [0.7, 0.6, 0], [0.86, 0, 0]]);
    r.turn('veil', -7 * air, 0, 0);
    r.turn('p.head', 9 * look, 0, 0);
    r.move('moon', 0, 1.4 * breath, 0); r.lamp(0, 0.32 + 0.09 * wave(time, 2));
    r.camera(5 * wave(time, 1), 2 * wave(time, 1, 0.3), 0);
  },
  audio: { root: 'A2', scale: 'minor', space: 0.85, layers: [{ type: 'sea', gain: 0.4, rate: 0.6 }, { type: 'choir', gain: 0.28, tone: 0.4 }, { type: 'pad', gain: 0.2, tone: 0.3 }], events: [{ type: 'whoosh', gain: 0.24, at: 0.32 }, { type: 'chime', gain: 0.36, every: 10 }] },
});
