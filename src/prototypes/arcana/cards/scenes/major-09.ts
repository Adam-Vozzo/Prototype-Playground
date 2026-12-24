/**
 * The Hermit. He has reached the top alone and holds his light out for whoever comes after.
 * Kept from Smith's card: the grey column of cloak against an empty blue-green dusk, bowed white-bearded
 * head, gold staff in the left hand, black lantern with a six-pointed star held out in the right, snow
 * under one slippered foot and low white peaks all round.
 */
import { hash, noise } from '../../engine/color';
import { poly, type P2 } from '../../engine/clay';
import { defineScene, held, keys, wave } from '../../engine/kit';
import { idle, level, person, SKIN, spot, type Pose } from '../../models/people';

const LOOP = 10, DRAWINGS = 60;
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The summit he stands on, falling away on all sides. */
const summit = (x: number, z: number) => {
  const r = Math.hypot(x - 8, z * 1.15), k = Math.round(Math.atan2(z, x) * 2.2) * 0.4;
  return 14 - smooth(26, 170, r) * 150 + 7 * (noise(x / 26 + k, z / 26) - 0.5) * smooth(10, 60, r);
};
const STAR: P2[] = Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6, r = i % 2 ? 3 : 5.6; return [Math.sin(a) * r, Math.cos(a) * r]; });

const POSE: Pose = {
  body: [4, 0, 0], head: [20, 6, 0], armR: [-124, 0, -8], foreR: [-8, 0, 0], handR: [44, 0, 0],
  armL: [-58, -24, 6], foreL: [-104, -8, 0], handL: [6, 0, 0], legR: [-9, 0, 0], shinR: [9, 0, 0],
};
const PLACE = { at: [14, 13, 0] as const, rot: [0, -68, 0] as const, scale: 2.52 };

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(1);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0x9fbcbc], [-0.05, 0x8db0b3], [0.12, 0x6f9aa3], [0.34, 0x5a8894], [0.62, 0x3a6278], [1, 0x23405c]], stars: 0.5, starColor: 0xf4f0da });
    k.light({ dir: [0.62, 0.7, 0.5], tones: [[0.30, 0.29, 0.46], [0.50, 0.50, 0.70], [0.98, 0.99, 1.0]], ink: 0.5, area: { r: 230, at: [0, 130, 0] }, fog: { color: 0x8db0b3, near: 700, far: 2600, max: 0.75 } });
    k.world({ eye: [-70, 150, 560], at: [-6, 176, 0], fit: [250, 350], yaw: 40, pitch: [-10, 36] });

    // Snow: the summit, and range after range below it.
    k.land({ rect: [-260, -230, 260, 230], cell: 8, texel: 0.5, height: summit, color: (x, z, h) => (h < -34 + 26 * noise(x / 19, z / 19) && noise(x / 30 + 7, z / 12) > 0.55 ? 0x8d8496 : 0xf1f3f4) });
    for (const [i, [z, y, a, s]] of ([[-330, -78, 62, 80], [-620, -150, 100, 140], [-1100, -262, 170, 240]] as const).entries())
      k.land({ rect: [-1700, z - 170, 1700, z + 170], cell: 20, texel: 2, shade: 0.75, height: (x, w) => { const d = Math.abs(w - z) / 170, n = Math.abs(((x / s + hash(Math.floor(x / s), i) * 0.4) % 1 + 1) % 1 - 0.5) * 2; return y - 120 + (120 + a * (0.35 + 0.65 * hash(Math.floor(x / s + 0.5), i + 4)) * n + 16 * noise(x / 24, w / 30)) * (1 - d ** 1.3); }, color: 0xeef2f5 });

    person(k, 'h', POSE, {
      ...PLACE, age: 'old', skin: SKIN.warm, face: { mood: 'sleep' },
      hair: { style: 'none', color: 0xf0eeea }, beard: { style: 'long', color: 0xf0eeea },
      top: { color: 0x8f8890, sleeves: 'wide', drop: 0.7, lining: 0x4a4254 }, skirt: { color: 0x8f8890, len: 60, flare: 0.35 },
      cloak: { color: 0xb3a8a8, lining: 0x5a5062, len: 90, open: 64, flare: 0.38, folds: 6, sway: [2.2, 0, 1.2] },
      hood: { color: 0xb3a8a8, up: true, lining: 0x3c3448 }, hands: { R: 'fist', L: 'fist' }, legs: { shoe: 'shoe', shoeColor: 0x6d6672 },
    });
    // The staff stands on the snow; his fist slides on it a little as he breathes.
const [sx, sy, sz] = spot(POSE, PLACE, 'handL', [0, -4.6, 0]);
    k.clay('staff', { at: [sx, sy, sz], rot: [0, 0, 4.6], group: 'staff', res: 0.8 }, (c) => c.plate([[8 - sy, 2.5, 2.5], [-120, 2.8, 2.8, 1], [0, 3, 3, -0.4], [40, 3.6, 3.6], [44, 2, 2]], 0xdcb23e, { n: 6 }));

    // Lantern: black iron, with the star burning in it. It hangs from his hand and swings.
    k.pivot('swing', { ...level('h', POSE, PLACE, 'handR', [0, -6.6, 0]), group: 'lamp' });
    k.clay('lantern', { parent: 'swing', res: 2, soft: 0.5, pop: true }, (c) => {
      const iron = 0x2c2838;
      c.ring(0, -2.4, 0, 2.2, 0.5, 'z', iron);
      c.plate([[-9.4, 9.2, 9.2], [-8.2, 9, 9], [-5.4, 3.2, 3.2], [-4.4, 1.4, 1.4]], iron, { n: 6 });
      c.plate([[-32, 8.6, 8.6], [-29.6, 8.6, 8.6]], iron, { n: 6 });
      // Five posts of six: none in front, where it would cut the star in two.
      for (const i of [0, 2, 3, 4, 5]) { const a = (i + 0.5) * (Math.PI / 3), x = Math.cos(a) * 7.6, z = Math.sin(a) * 7.6; c.limb([x, -30, z], [x, -9, z], 0.8, 0.8, iron); }
    });
    k.clay('star', { parent: 'swing', at: [0, -20, 0], ink: false, shadow: false, res: 2 }, (c) => c.glow(7, () => { c.prism(STAR, 'z', -0.9, 0.9, 0xffe27a); c.at([0, 0, 0], [0, 90, 0], () => c.prism(STAR, 'z', -0.9, 0.9, 0xffe27a)); }));
    // Its light: short flat rays, as Smith drew them.
    k.clay('rays', { parent: 'swing', at: [0, -20, -1], ink: false, shadow: false, res: 1.2 }, (c) => c.glow(5, () => {
      for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, r = i % 2 ? 20 : 16, x = Math.sin(a), y = Math.cos(a), ray = poly([[-0.75, 11], [0.75, 11], [0.2, r], [-0.2, r]]); c.shape([-21, -21, -1, 21, 21, 1], (X, Y, z) => Math.max(ray(X * y - Y * x, X * x + Y * y), Math.abs(z) - 0.8), 0xffdf7c); }
    }));
    const [lx, ly, lz] = spot(POSE, PLACE, 'handR', [0, -6, 0]);
    k.lamp({ at: [lx + 6, ly - 50, lz + 34], color: 0xffa040, radius: 165, power: 0.55 });

    k.particles({ count: 90, colors: [0xffffff, 0xdfe9f0], center: [0, 150, 0], box: [700, 420, 500], velocity: [58, -16, 6], sway: 16, size: 1.5 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    idle(r, 'h', t, { calm: 0.9, mood: 'sleep' });
    // Once a loop he lifts the light a little higher, and waits.
    const [up] = keys(t, [[0, 0], [0.36, 0], [0.5, 1], [0.7, 1], [0.9, 0]]);
    r.turn('h.armR', -5 * up, 0, 0); r.turn('h.head', -7 * up + 0.8 * wave(t, 2), 0, 0);
    r.turn('swing', 5 * up, 0, 5 * wave(t, 3, 0.1) * (0.6 + 0.4 * wave(t, 1)));
    r.scale('rays', 1 + 0.07 * wave(t, 5) + 0.1 * up); r.turn('rays', 0, 0, 10 * Math.round(wave(t, 5, 0.2)));
    r.lamp(0, 1 + 0.12 * wave(t, 5) + 0.35 * up);
    r.camera(5 * wave(time, 1), 3 * wave(time, 1, 0.3), -26 * up);
  },
  audio: { root: 'A2', scale: 'minor', space: 0.7, layers: [{ type: 'night', gain: 0.4 }, { type: 'wind', gain: 0.6, tone: 0.3 }, { type: 'drone', gain: 0.3, tone: 0.3 }], events: [{ type: 'creak', gain: 0.46, at: 0.38 }, { type: 'bell', gain: 0.25, every: 14 }] },
});
