/**
 * Ace of Wands. A hand comes out of a cloud and holds up a living staff over open country: the first push of a will.
 * Every loop it takes a firmer grip and thrusts the wand upward; the sprigs jump and eight leaves burst from the wood and drift
 * away on the wind. Kept from Smith's card: the great white fist with its thumb laid along the red staff, short white rays, the
 * curled cloud at the right, exactly eight loose leaves, the castle on its green hill, purple fells, the river and three trees.
 */
import type { P2, V3 } from '../../engine/clay';
import { bump, defineScene, ease, held, keys, onCard, wave } from '../../engine/kit';
import { aceCloud, type Billow } from '../../models/aces';
import { cloud, ridge, riverbed, ROCK, turf, winding, withPath } from '../../models/nature';
import { lump } from '../../models/plants';
import { blade, cloudHand, LEAF, radiate, wand } from '../../models/regalia';
import { castle } from '../../models/towns';

const LOOP = 8, DRAWINGS = 64, H = 341;
/** The moment of the thrust. */
const NOW = 0.68;
/** Where the eight leaves hang on the card, how deep, and how they lie. */
const LEAVES: readonly (readonly [x: number, y: number, z: number, roll: number])[] = [[-43.4, 274, 16, 18], [15.3, 261, 30, -12], [3, 247.6, -14, 64], [12.6, 233, 12, 98], [-47.3, 203.8, 40, 34], [-62.7, 192.6, -10, 24], [-45, 177.7, 24, -8], [1, 179, 34, 12]];

/** Three twigs, in the same pixels: where each leaves the wood, its bend and end, and its leaves [x, y, turn (0 = up), size]. */
const TWIGS: readonly { from: P2; via: P2; to: P2; leaves: readonly (readonly [number, number, number, number])[] }[] = [
  { from: [312, 134], via: [292, 118], to: [284, 88], leaves: [[283, 92, 22, 1], [286, 96, -48, 1.05], [292, 112, -96, 0.95], [290, 116, 132, 1]] },
  { from: [306, 412], via: [286, 382], to: [250, 346], leaves: [[252, 347, 84, 1.15], [266, 352, -8, 1.05], [258, 352, 146, 1]] },
  { from: [342, 500], via: [352, 478], to: [382, 454], leaves: [[376, 456, 24, 1.05], [386, 448, -22, 1.1], [380, 456, -112, 1.1]] },
];
/** The billows of Smith's cloud, in pixels of the scan: [x, y, radius, depth, turns of its curl, where that starts]. */
const CLOUD: readonly Billow[] = ([
  [496, 486, 50, -18, null], [532, 450, 48, -8, 1.2, -80], [508, 576, 28, -22, null], [572, 530, 59, 2, 1.1, -70], [640, 592, 42, -14, 0, -40], [668, 648, 27, -24, 0, -40], [618, 652, 46, -10, 0.6, -60], [546, 650, 60, 12, 1.2, -50], [672, 712, 34, -20, 0, -60],
  [590, 768, 68, 22, -0.9, 210], [545, 745, 30, 29, 1, -60], [552, 846, 47, 26, 0, 200], [640, 852, 82, 20, 0.75, 200], [612, 942, 42, -8, 0, -60], [526, 916, 48, 6, 0.8, -100], [452, 968, 58, -16, 0, 170], [502, 992, 58, 0, 1.15, 160], [560, 1000, 32, -20, 0, -50], [600, 800, 90, -20, 0],
] as const).map(([x, y, r, z, turns, from = 0]) => [(x - 384.5) * 0.2967, (1157 - y) * 0.2967, r * 0.2967, z, turns, from]);

const RIVER = winding([[1300, -640, 18], [520, -600, 13], [240, -590, 10], [90, -590, 9], [30, -566, 9], [-60, -540, 10], [-300, -532, 13], [-470, -400, 20], [-390, -180, 26], [-140, -20, 26], [190, 70, 28], [420, 240, 32], [900, 420, 36]]);
const PLAIN = -110, WATER = PLAIN - 2;
/** A plain that sinks away with distance, so that the horizon lies as low as Smith drew it, and the castle's hill. */
const ground = (x: number, z: number): number => {
  const far = Math.max(0, -600 - z), hill = (cx: number, cz: number, h: number, s: number) => h * Math.exp(-(((x - cx) / s) ** 2 + ((z - cz) / (s * 1.1)) ** 2) / 2);
  return PLAIN - far * 0.17 + hill(-146, -830, 74, 62) + hill(-420, -900, 60, 120) + hill(520, -1000, 46, 150) + 5 * Math.sin(x / 90 + 1) * Math.sin(z / 120) + 30 * ease((Math.abs(x) - 420) / 500) * ease((z + 500) / 400);
};
const land = riverbed(ground, RIVER, WATER, { depth: 6, bank: 14 });

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(0); k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xe2d6cf], [0, 0xdccfca], [0.25, 0xcfc3c2], [0.6, 0xc2b6ba], [1, 0xb3a8b2]] });
    k.light({ dir: [-0.66, 0.54, 0.46], tones: 'day', ink: 0.6, area: { r: 160, at: [0, 165, 0] }, fog: { color: 0xdccfca, near: 900, far: 3200, max: 0.45 } });
    k.world({ eye: [6, 176, 560], at: [0, 178, 0], fit: [216, 340], yaw: 40, pitch: [-34, 30] });

    // ---- the country below
    const meadow = turf([0x8db252, 0xcfc25c, 0x6f9c4a], { size: 170, marks: 0.1, mark: 0x55803f, seed: 3 });
    k.land({ rect: [-900, -1340, 900, 440], cell: 12, texel: 2, height: land, shade: 0.8, color: withPath(meadow, RIVER, 0x4f8a9c, 0x55803f, 4) });
    k.water({ y: WATER, rect: [-900, -640, 900, 440], colors: [0x5f9fbe, 0x7db6cc, 0xd5e8ea], scale: 6, flow: [-0.8, 0.2], shine: 0.2 });
    // Far ranges: low behind the hand, climbing on both sides of the picture.
    ridge(k, 'blue', { at: [-300, -250, -1500], w: 3400, h: 160, peaks: 21, seed: 4, colors: ROCK.blue, top: (u) => (0.36 + 0.64 * ease((Math.abs(u - 0.58) - 0.12) * 4)) * (0.72 + 0.28 * Math.sin(u * 47)) });
    ridge(k, 'fells', { at: [500, -240, -1350], w: 2100, h: 92, peaks: 9, seed: 7, kind: 'fells', colors: ROCK.purple, top: (u) => 0.52 + 0.48 * ease((Math.abs(u - 0.3) - 0.14) * 4) });
    const top = onCard(-69.5, 46, -826, H); castle(k, 'castle', 'wands-01', { at: [top[0], ground(top[0], -826) - 16, -826], scale: 0.86, shade: 0.6 });
    for (const [i, [x, z, h, seed]] of ([[43, -562, 42, 1], [122, -548, 46, 2], [139, -575, 54, 5], [-210, -600, 40, 3], [-330, -470, 50, 4], [330, -480, 52, 6], [300, -430, 40, 1], [-250, -60, 56, 2], [260, -90, 60, 3], [330, 140, 62, 5], [-300, 120, 58, 6]] as const).entries()) {
      // Smith's trees: a round cut crown of three lumps on a bare stem.
      const n = `tree${i}`, flip = seed & 1 ? 1 : -1;
      if (i > 2) { k.copy(n, `tree${i % 3}`, { at: [x, land(x, z) - 1, z], scale: h / [42, 46, 54][i % 3], group: n }); continue; }
      k.clay(n, { at: [x, land(x, z) - 1, z], res: 1, turn: 0.1, shade: 0.8 }, (c) => {
        c.limb([0, 0, 0], [0, h * 0.5, 0], h * 0.045, h * 0.03, 0x5a3f42);
        for (const [X, Y, Z, r] of [[-0.13 * flip, 0.6, 0, 0.24], [0.15 * flip, 0.58, -0.04, 0.21], [0.02, 0.8, 0.02, 0.2]]) lump(c, [X * h, Y * h, Z * h], [r * h, r * h * 0.86, r * h], (ring, side) => (ring < 1 && side % 3 ? 0x5f9447 : 0x86b256), 8, 4, seed);
      });
    }

    // ---- the hand and its staff
    k.pivot('arm', { at: [-20, 107, 0] });
    cloudHand(k, 'hand', { parent: 'arm', group: 'hand', shadow: false, pose: 'grip', from: 'right', thumb: 'up' });
    wand(k, 'wand', { parent: 'arm', shadow: false, rot: [0, 0, -0.9], length: 259, thick: 7.7, grip: 66, seed: 1, leaves: 0, wood: 0xc6482c });
    TWIGS.forEach(({ from, via, to, leaves }, i) => {
      const u = (p: readonly number[], z = 0): V3 => [(p[0] - from[0]) * 0.2967, (from[1] - p[1]) * 0.2967, z];
      k.clay(`twig${i}`, { parent: 'wand', at: [(from[0] - 326 + (1015 - from[1]) * 0.016 - 8) * 0.2967, (1015 - from[1]) * 0.2967 - 66, 4], res: 1.8, turn: -0.4 }, (c) => {
        c.tube([u(from), u(via, 2), u(to, 3)], [1.5, 1.1, 0.8], 0x6e3130);
        leaves.forEach(([x, y, a, s], j) => c.at(u([x, y], 2.4 + j * 0.5), [12, (j - 1) * 14, a], () => blade(c, 13.4 * s, j === 2 ? 0x57943c : LEAF, 0.44)));
      });
    });
    aceCloud(k, 'cloud', CLOUD);
    LEAVES.forEach((_, i) => { for (const j of [0, 1]) { const n = `leaf${i}.${j}`; if (i || j) k.copy(n, 'leaf0.0', { group: n, pop: true }); else k.clay(n, { res: 1.6, turn: -0.4, pop: true }, (c) => { c.at([0, -5, 0], 0, () => blade(c, 12.4, LEAF, 0.46)); c.limb([0.4, -7.6, 0], [0, -4, 0], 0.7, 0.6, 0x3f6a3c); }); } });

    // ---- the sky goes on above
    const HIGH = [0xd3c7c8, 0xb0a2ad, 0x85788c];
    cloud(k, 'c0', { kind: 'heap', at: [-150, 478, -420], w: 300, seed: 3, colors: HIGH }); cloud(k, 'c1', { kind: 'heap', at: [210, 720, -520], w: 420, seed: 5, flip: true, colors: HIGH });
    cloud(k, 'c2', { kind: 'heap', at: [-560, 330, -700], w: 420, seed: 8, colors: HIGH }); cloud(k, 'c3', { kind: 'heap', at: [620, 300, -800], w: 460, seed: 6, colors: HIGH });
    cloud(k, 'c4', { kind: 'wisp', at: [-40, 980, -700], w: 620, seed: 4, colors: HIGH });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), [lift, jump] = keys(t, [[0, 0, 0], [0.55, 0, 0], [0.65, -6, -0.5], [0.69, 9, 1], [0.73, 7, 0.4], [0.78, 7.5, 0], [0.95, 0, 0], [1, 0, 0]]);
    r.move('arm', 0, lift + 1.2 * wave(t, 1)); r.turn('arm', 0, 0, 0.6 * wave(t, 1, 0.2) - lift * 0.12);
    r.move('cloud', 0.8 * wave(time, 1, 0.1), 1.5 * wave(time, 1, 0.05));
    for (let i = 0; i < 3; i++) { r.turn(`twig${i}`, 4 * wave(t, 3, i * 0.31), 0, 4 * wave(t, 3, i * 0.23 + 0.2) - 7 * jump * (i === 1 ? -1 : 1)); r.scale(`twig${i}`, 1 + 0.14 * jump); }
    radiate(r, 'hand', time, 8);
    // Each leaf lives a loop and more: it springs from the wood, hangs where Smith drew it, then falls away over the river.
    LEAVES.forEach(([x, y, z, roll], i) => { for (const j of [0, 1]) {
      const n = `leaf${i}.${j}`, late = i * 0.004, a = (((time - NOW - late) % 1) + 1) % 1 + j, out = 1 - (1 - Math.min(1, a / 0.14)) ** 3, d = Math.max(0, a - 0.55), fall = (430 * d * d) / (d + 0.14), rest = 1 - NOW;
      const swing = (q: number) => Math.sin(6.283 * (q * 2.5 + i * 0.37)), wide = 3 + 26 * ease(d * 2.4), from: V3 = [-18 + 4 * Math.sign(x + 18), y - 26, 4];
      r.move(n, from[0] + (x - from[0]) * out + wide * swing(a) - 3 * swing(rest) - 40 * d, from[1] + (y - from[1]) * out - 14 * (a - rest) - fall + 5 * bump(a, 0.05, 0.4), from[2] + (z - from[2]) * out + 30 * d);
      r.turn(n, 20 * swing(a + 0.2) * ease(a * 3), 26 * swing(a + 0.1), roll + (1 - out) * 200 + (6 + 40 * ease(d * 2)) * (swing(a + 0.1) - swing(rest + 0.1)));
      r.scale(n, Math.min(1, a / 0.05) * ease((1.75 - a) / 0.1));
    } });
    for (const [n, a, p] of [['c0', 10, 0], ['c1', 14, 0.3], ['c2', 12, 0.6], ['c3', 12, 0.1], ['c4', 18, 0.4]] as const) r.move(n, a * wave(time, 1, p), 0);
    r.camera(4 * wave(time, 1), 3 * wave(time, 1, 0.3), 0);
  },
  audio: { root: 'D3', scale: 'major', space: 0.45, layers: [{ type: 'breeze', gain: 0.5 }, { type: 'forest', gain: 0.18 }, { type: 'pad', gain: 0.24, tone: 0.6 }, { type: 'shimmer', gain: 0.16 }], events: [{ type: 'creak', gain: 0.12, at: 0.57 }, { type: 'whoosh', gain: 0.3, at: 0.63 }, { type: 'sparkle', gain: 0.26, at: 0.69 }] },
});
