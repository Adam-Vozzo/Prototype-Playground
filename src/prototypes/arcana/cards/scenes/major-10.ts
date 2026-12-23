/**
 * X Wheel of Fortune. The wheel hangs in the sky; the red one puts his back into it, it lurches round a quarter and swings
 * to rest, a letter upright on top. Kept from Smith's card: TARO and the Name on the orange wheel, the blue sphinx with
 * its sword, the snake going down on the left, Anubis coming up on the right, four winged ones in yellow reading in the clouds.
 */
import type { P2, V3 } from '../../engine/clay';
import { defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { moveSerpent, serpent, type SerpentOpts } from '../../models/creatures';
import { anubis, guardian, moveAnubis, moveGuardian, moveSphinx, sphinx, type Who } from '../../models/guardians';
import { cloud } from '../../models/nature';
import { fortuneWheel } from '../../models/vehicles';

const LOOP = 12, DRAWINGS = 96, H = 341, R = 72, HUB: V3 = [-3, 154, 0];
/** One notch, a quarter of a turn: [part of the notch, degrees of the wheel, how hard he pushes, how far he has risen]. */
const NOTCH = [[0, 0, 0, 0], [0.1, -3, 0.5, -2], [0.17, -4, 0.9, -2.6], [0.3, 97, 1, 6], [0.38, 86, 0.5, 7], [0.46, 92, 0.2, 6.6], [0.54, 90, 0, 6], [0.95, 90, 0, 0.2], [1, 90, 0, 0]];
/**
 * The snake's line down the rim, tail first. Its bends grow longer and wider toward the head; `flow` counts the waves
 * that have run down it, `drop` lets the whole snake sink.
 */
const BENDS = 9.4;
const line = (flow = 0, drop = 0): V3[] => Array.from({ length: 97 }, (_, j) => {
  const i = (j / 96) * BENDS, s = (i / BENDS) ** 1.62, a = s < 0.66 ? 2.6 + 10.4 * Math.sin((Math.PI / 2) * (s / 0.66)) : 13 * Math.cos(((s - 0.66) / 0.34) * 1.4), w = Math.PI * i - 2 * Math.PI * flow;
  // The bends are fuller than a wave: they hang over a little, like a river's.
  const y = 194 - 99 * s - a * 0.22 * Math.sin(2 * w), edge = HUB[0] - Math.sqrt(R * R - (y - HUB[1]) ** 2);
  return [edge - 3.4 - a * 0.86 - 9 * s * s - a * Math.cos(w), y - drop, 7 + 1.5 * Math.sin(i)];
});
const SNAKE: SerpentOpts = { path: line(), r: 2.2, joints: 72, colors: [0xf4e268, 0xf4e268, 0xb03030] };
/** The four: where they sit on the card, depth, which way they face, size, the notch in which they turn their page. */
const FOUR: Record<Who, { p: P2; z: number; turn: number; tip?: number; s: number; page: number }> = {
  man: { p: [-77, 223], z: 6, turn: 58, s: 0.83, page: 0.11 }, eagle: { p: [62, 259], z: 0, turn: 205, s: 0.92, page: 0.36 },
  lion: { p: [66, 10], z: 22, turn: 198, s: 0.77, page: 0.61 }, bull: { p: [-72, 5], z: 22, turn: -16, s: 0.82, page: 0.86 },
};
const PALE = [0xdfd5d2, 0xc8bcc2, 0x8a7e8e];
const WHO = Object.keys(FOUR) as Who[];

export default defineScene({
  loop: LOOP,
  build(k) {
    k.hold(DRAWINGS);
    k.sky({ stops: [[-1, 0x5fa9cf], [-0.4, 0x86c6e0], [0.1, 0x93d2e8], [0.5, 0x7cc3e0], [1, 0x5aa6cf]] });
    k.light({ dir: [-0.42, 0.62, 0.66], tones: 'day', ink: 0.55, area: { r: 210, at: [0, 170, 0] }, fog: { color: 0xa9d8ea, near: 700, far: 2400, max: 0.55 } });
    k.world({ eye: [0, 170, 560], at: [0, 172, 0], fit: [214, 341], yaw: 40, pitch: [-30, 30] });

    fortuneWheel(k, 'wheel', { at: HUB, r: R });
    sphinx(k, 'sphinx', { at: [HUB[0] - 2, HUB[1] + R - 0.6, -5], pose: 'sit', skin: 0x74bfdc, scale: 1.13, round: 63 });
    anubis(k, 'anubis', { at: HUB, r: R });
    serpent(k, 'snake', SNAKE);
    for (const who of WHO) { const { p, z, turn, s } = FOUR[who]; guardian(k, who, { who, at: onCard(p[0], p[1], z, H), rot: [0, turn, 0], scale: s }); }

    // Clouds: two great masses above, two heaps below for the bull and the lion to lie on, and more of them wherever one looks.
    const puff = (n: string, x: number, y: number, z: number, w: number, h: number, seed: number, o: object = {}) => cloud(k, n, { kind: 'heap', colors: PALE, shade: 0.3, res: 0.5, at: onCard(x, y, z, H), w, h, d: 30, seed, ...o });
    puff('a0', -80, 206, -110, 150, 150, 3, { curls: 0 }); puff('a1', -44, 218, -40, 96, 52, 5, { curls: 1, res: 0.9 }); puff('a2', -108, 176, -60, 74, 60, 11, { curls: 0 });
    puff('b0', 70, 200, -110, 170, 156, 8, { flip: true, curls: 0 }); puff('b1', 74, 208, -36, 92, 54, 12, { curls: 0 });
    puff('d0', -84, -8, -26, 130, 104, 4, { flip: true, curls: 1 }); puff('d1', -60, -22, 30, 124, 32, 6, { kind: 'bank' }); puff('e0', 84, -8, -26, 130, 100, 9, { curls: 1 }); puff('e1', 58, -20, 30, 124, 34, 7, { kind: 'bank', flip: true });
    puff('f0', -96, 380, -160, 210, 190, 14, { curls: 1, res: 0.34 }); puff('f1', 120, 404, -190, 230, 170, 17, { curls: 1, res: 0.34, flip: true });
    const more = (n: string, of: string, at: V3, scale: number) => k.copy(n, of, { at, scale });
    more('g2', 'f0', [20, 500, -240], 1.3); more('h0', 'f1', [-90, -170, -150], 1.2); more('h1', 'f0', [110, -190, -120], 1.2); more('h2', 'f1', [0, -330, -60], 1.4);
    more('i0', 'f0', [-420, 60, -300], 1.7); more('i1', 'f1', [440, 90, -330], 1.7); more('i2', 'f1', [-360, 330, -420], 1.5); more('i3', 'f0', [390, 350, -400], 1.6); more('i4', 'f1', [-330, -130, -260], 1.5); more('i5', 'f0', [340, -140, -240], 1.5);
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), x = t * 4, n = Math.floor(x), [angle, push, rise] = keys(x - n, NOTCH);
    // Counter-clockwise: the snake's side goes down, his comes up.
    r.turn('wheel', 0, 0, n * 90 + angle); r.turn('anubis', 0, 0, rise); moveAnubis(r, 'anubis', t, { heave: push });
    moveSerpent(r, 'snake', t, SNAKE, { to: line(n + Math.min(1, Math.max(0, angle / 90)) * 0.7 + 0.3 * (x - n), 5 * Math.sin(Math.PI * Math.min(1, rise / 7 + 0.0001))) });
    moveSphinx(r, 'sphinx', t, { look: push > 0.4 ? 1 : 0 });
    for (const who of WHO) moveGuardian(r, who, who, t, { page: FOUR[who].page, phase: FOUR[who].page, aside: who === 'lion' ? 26 : -36 });
    r.camera(3 * wave(time, 1), 2 * wave(time, 1, 0.3), 0);
  },
  // Every notch: the axle groans, the wheel falls into its place; and each of the four turns a page.
  audio: { root: 'D4', scale: 'dorian', space: 0.6, layers: [{ type: 'clock', gain: 0.4 }, { type: 'shimmer', gain: 0.4 }, { type: 'breeze', gain: 0.45 }, { type: 'pad', gain: 0.2, tone: 0.4 }], events: [{ type: 'creak', gain: 0.42, at: [0.02, 0.27, 0.52, 0.77] }, { type: 'knock', gain: 0.4, at: [0.075, 0.325, 0.575, 0.825] }, { type: 'page', gain: 0.36, at: WHO.map((w) => FOUR[w].page + 0.03) }] },
});
