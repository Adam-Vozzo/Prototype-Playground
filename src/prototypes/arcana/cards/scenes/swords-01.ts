/**
 * Ace of Swords. The hand from the cloud drives a sword up through a crown, over bare peaks in a gale: a clear mind, and what it costs.
 * Every loop it draws the blade back and thrusts: the crown leaps on the steel and settles, palm and olive swing, a gleam runs up the
 * edge to the point. Kept from Smith's card: the fist seen from the back, the blue and white blade, the jewelled crown with the olive
 * branch at its left and the palm at its right, six yellow yods, white rays, the curled cloud at the left, violet and pale blue mountains.
 */
import type { P2, V3 } from '../../engine/clay';
import { noise } from '../../engine/color';
import { bump, defineScene, ease, held, keys, onCard, wave } from '../../engine/kit';
import { aceCloud, traced, type Billow } from '../../models/aces';
import { crown } from '../../models/crowns';
import { cloud, crag, ridge, riverbed, turf, winding } from '../../models/nature';
import { cloudHand, face4, radiate, sword } from '../../models/regalia';

const LOOP = 8, DRAWINGS = 64, H = 341, PX = 0.3014, px = traced(383, 1158, PX);
/** Smith's cloud, billow by billow: [x, y, radius, depth, turns of its curl, where that starts]. Past the left edge it is mine. */
const CLOUD: readonly Billow[] = ([
  [130, 500, 56, -8, 1.1, -110], [62, 512, 28, 0, 0.8, -60], [186, 560, 26, -20, null], [72, 592, 58, -14, 0, 60], [145, 635, 63, 4, 1.7, 40], [207, 700, 30, -16, 0, -40], [125, 712, 38, 12, 0.9, 150], [180, 744, 46, 8, 1, -80],
  [230, 790, 23, 2, 1.2, -60], [56, 730, 44, 0, null], [112, 826, 58, 27, 1.25, -70], [68, 884, 46, 23, 0, 200], [205, 905, 64, -14, 0, 250], [100, 946, 38, 9, 1.1, 60], [218, 948, 32, -20, 0, -60],
  [0, 560, 62, -6, 1.1, -60], [-20, 668, 72, 8, 1.2, 150], [14, 780, 66, 16, 0, 200], [-30, 860, 74, 20, 1, -80], [10, 942, 48, 4, null], [-90, 620, 58, -12, 0, 100], [-110, 740, 76, 0, 0.9, -40], [-100, 880, 60, 8, null], [-170, 800, 56, -10, 1.1, 60], [-60, 930, 40, -8, null],
  // Far behind the others: from the side you see that the forearm goes into the cloud.
  [4, 830, 92, -60, null], [112, 846, 84, -62, null],
] as const).map(([x, y, r, z, turns, from = 0]) => [...px(x, y), r * PX, z, turns, from]);
const YODS = [[300, 545, 42, 12], [250, 621, 38, 4], [303, 608, 46, 8], [480, 553, 41, 10], [463, 623, 47, 6], [540, 625, 37, 12]] as const;

const PLAIN = -150, WATER = PLAIN - 2;
const LAKE = winding([[900, -520, 40], [430, -560, 44], [150, -600, 26], [-40, -560, 18], [-230, -470, 30], [-300, -330, 34], [-120, -190, 26], [90, -130, 34], [250, 40, 44], [240, 230, 50]]);
/** A high barren plain that sinks away with distance, and the violet mountain with one steep side. */
const ground = (x: number, z: number): number => {
  const X = x + 94, Z = z + 800, w = Math.hypot(X / (X < 0 ? 66 : 108), Z / 90), folds = 1 - Math.abs(2 * noise(x / 170 + 4, z / 110) - 1);
  return PLAIN - Math.max(0, -600 - z) * 0.17 + 70 * Math.exp(-(w ** 1.35)) + 30 * Math.max(0, folds - 0.5) * ease((z + 760) / 200) + 60 * ease((Math.abs(x) - 380) / 420);
};
const land = riverbed(ground, LAKE, WATER, { depth: 7, bank: 20 });
const PALE = [0xa9c4d4, 0x7f9fb8], FAR = [0xc6d2da, 0xa2b3c4], VIOLET = [0x8d6484, 0x634264], HIGH = [0xcdc1c5, 0xa99ba9, 0x7e7088];

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(0); k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xe0d6d2], [0, 0xdacfcd], [0.25, 0xcdc2c4], [0.6, 0xbeb3ba], [1, 0xaca2b0]] });
    k.light({ dir: [-0.62, 0.62, 0.48], tones: 'day', ink: 0.6, area: { r: 200, at: [0, 170, 0] }, fog: { color: 0xdacfcd, near: 1000, far: 3400, max: 0.42 } });
    k.world({ eye: [4, 180, 580], at: [0, 188, 0], fit: [216, 350], yaw: 40, pitch: [-34, 30] });

    // ---- bare country far below
    k.land({ rect: [-900, -1300, 900, 460], cell: 13, texel: 3, height: land, shade: 0.9, color: turf([0x866079, 0x74506c, 0x98788c], { size: 190, marks: 0.12, mark: 0x5b3c58, seed: 6 }) });
    k.water({ y: WATER, rect: [-900, -660, 900, 460], colors: [0x8fb4c8, 0xa9c8d6, 0xe6eff0], scale: 7, flow: [1.2, 0.1], shine: 0.25 });
    const sides = (u: number, low: number) => (low + (1 - low) * ease((Math.abs(u - 0.5) - 0.06) * 5)) * (0.74 + 0.26 * Math.sin(u * 53));
    ridge(k, 'far', { at: [0, -300, -1560], w: 3600, h: 190, peaks: 21, seed: 9, colors: FAR, top: (u) => sides(u, 0.26) });
    ridge(k, 'blue', { at: [60, -262, -1260], w: 2900, h: 150, peaks: 19, seed: 3, colors: PALE, top: (u) => sides(u, 0.28) });
    const [cx] = onCard(72, 0, -980, H); ridge(k, 'teeth', { at: [cx + 150, -232, -1000], w: 760, h: 92, d: 120, peaks: 9, seed: 5, colors: VIOLET, top: (u) => 0.5 + 0.5 * Math.max(0, 1 - Math.abs(u - 0.3) * 4) + 0.3 * Math.max(0, 1 - Math.abs(u - 0.8) * 5) });
    for (const [i, [x, z, h, seed, flip]] of ([[-330, -430, 90, 2, 0], [420, -380, 120, 4, 1], [-420, -60, 130, 5, 0], [330, -60, 74, 7, 1], [-170, 130, 60, 3, 0], [430, 240, 110, 6, 1]] as const).entries()) crag(k, `crag${i}`, { at: [x, ground(x, z) - 6, z], h, seed, flip: !!flip, colors: [0x8d6a88, 0x4f3553, 0xa58aa0], shade: 0.8 });

    // Mist torn off the ground, blowing past below us.
    const MIST = [0xc4b4c6, 0xb5a3ba];
    for (const [i, [x, y, z, w]] of ([[-150, -128, -330, 260], [180, -120, -170, 320], [-120, -118, 40, 300], [250, -116, 190, 280]] as const).entries()) cloud(k, `mist${i}`, { kind: 'wisp', at: [x, y, z], w, h: w * 0.07, bars: 3, seed: 11 + i, colors: MIST, flip: !!(i & 1) });

    // ---- the hand and the sword
    k.pivot('arm', { at: [0, 95, 0] });
    cloudHand(k, 'hand', { parent: 'arm', group: 'hand', pose: 'grip', from: 'left', thumb: 'over', shadow: false });
    // Its forearm, on into the cloud: the wrist must not end when you look at it from the side.
    k.clay('hand.fore', { parent: 'hand.skin', shade: 0.62, shadow: false, res: 1.6, soft: 2 }, (c) => c.plate([[-84, 14.5, 11.5, 0, -1], [-52, 17.4, 13.4, 0, -1], [-44, 15.4, 11.4, 0, -1]], 0xf6f0e6, { n: 16 }));
    sword(k, 'sword', { parent: 'arm', kind: 'ace', size: 2.65, shadow: false });
    // What runs up the steel, and the star at the point.
    k.clay('gleam', { parent: 'arm', group: 'sword', ink: false, shadow: false, res: 1.6 }, (c) => c.glow(5, () => { for (const [h, d] of [[13, 0], [3, 18]]) for (const s of [1, -1]) { const p = (x: number, y: number): V3 => [x * s, y + d + x * s * 0.7, 2.5 - x * 0.27]; face4(c, p(0, 0), p(7, 0), p(0, h), p(7, h), 0xffffff); } }));
    k.clay('glint', { parent: 'arm', at: [0, 236, 5], ink: false, shadow: false, res: 1.6, pop: true }, (c) => c.glow(8, () => { for (const [a, l] of [[0, 20], [90, 20], [45, 8], [-45, 8]]) c.at([0, 0, 0], [0, 0, a], () => { for (const s of [1, -1]) face4(c, [-1.7, 0, 0], [1.7, 0, 0], [0, s * l, 0], [0, s * l, 0], 0xffffff); }); }));
    aceCloud(k, 'cloud', CLOUD);

    crown(k, 'crown', { kind: 'ace', at: [2, 304, 0], scale: 1.08, lean: -18, shadow: false });
    // Smith's yods: slim flames pointed at both ends, all lying the same way.
    const side = (s: number): P2[] => Array.from({ length: 9 }, (_, i) => { const v = i / 8; return [0.9 * Math.sin(v * 6.283) + s * 3.9 * Math.sin(Math.PI * v) ** 1.25, 8.8 - 17.6 * v]; });
    YODS.forEach(([x, y, roll, z], i) => { const [X, Y] = px(x, y), o = { at: [X, Y, z] as V3, rot: [0, 0, roll] as V3, group: `y${i}`, shadow: false }; if (i) k.copy(`y${i}`, 'y0', o); else k.clay('y0', { ...o, res: 1.8, soft: 0.4 }, (c) => c.glow(4, () => c.prism([...side(1), ...side(-1).slice(1, -1).reverse()], 'z', -1.5, 1.5, 0xf4d84e))); });

    // ---- torn sky above
    cloud(k, 'c0', { kind: 'torn', at: [130, 520, -420], w: 420, seed: 3, colors: HIGH }); cloud(k, 'c1', { kind: 'torn', at: [-220, 700, -560], w: 460, seed: 5, colors: HIGH });
    cloud(k, 'c2', { kind: 'torn', at: [-560, 330, -760], w: 420, seed: 8, colors: HIGH }); cloud(k, 'c3', { kind: 'torn', at: [600, 350, -820], w: 460, seed: 6, colors: HIGH });
    cloud(k, 'c4', { kind: 'wisp', at: [60, 960, -700], w: 620, seed: 4, colors: HIGH });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    // Drawn back, thrust, held; the crown follows late and rocks on the blade.
    const [lift] = keys(t, [[0, 0], [0.54, 0], [0.65, -15], [0.69, 11], [0.73, 7], [0.8, 8], [0.96, 0], [1, 0]]);
    const [ride, rock, kick] = keys(t, [[0, 0, 0, 0], [0.56, 0, 0, 0], [0.67, -5, 1.5, 3], [0.705, 15, -5, -13], [0.75, 6, 3.5, 9], [0.8, 9, -2, -5], [0.86, 7, 1, 2], [0.97, 0, 0, 0], [1, 0, 0, 0]]);
    r.move('arm', 0, lift + 1 * wave(t, 1)); r.turn('arm', 0, 0, 0.35 * wave(t, 1, 0.2));
    r.move('cloud', 0.8 * wave(time, 1, 0.1), 1.4 * wave(time, 1, 0.05)); radiate(r, 'hand', time, 8);
    r.move('crown', 0, ride + 1 * wave(t, 1, -0.06)); r.turn('crown', 0, 0, rock + 0.7 * wave(t, 2, 0.1));
    r.turn('crown.palm', 0, 0, 3.4 * wave(t, 4) + 1.6 * wave(t, 7, 0.3) + kick); r.turn('crown.olive', 0, 0, 4 * wave(t, 4, 0.12) + 2 * wave(t, 7, 0.5) + kick * 1.2);
    for (const [id, p] of [['L', 0.1], ['R', 0.32]] as const) r.turn(`crown.chain${id}`, 0, 0, 8 * wave(t, 6, p) + kick * 1.6);
    // The gleam: once by itself, once with the thrust.
    const run = t > 0.7 ? (t - 0.7) / 0.1 : (t - 0.2) / 0.12, on = run > 0 && run < 1;
    r.show('gleam', on); if (on) r.move('gleam', 0, 42 + 160 * run);
    const star = bump(t, 0.79, 0.88) + 0.7 * bump(t, 0.31, 0.38); r.show('glint', star > 0.05); r.scale('glint', Math.max(0.05, star)); r.turn('glint', 0, 0, 25 * star);
    // The yods hang and tremble; the thrust sends them out, and they drift home.
    const [puff] = keys(time, [[0, 0], [0.67, 0], [0.73, 1], [0.8, 0.8], [1, 0]]);
    YODS.forEach(([x, y], i) => { const [X, Y] = px(x, y), dx = X - 2, dy = Y - 128, l = Math.hypot(dx, dy); r.move(`y${i}`, (dx / l) * 13 * puff + 1.4 * wave(time, 2, i * 0.3), (dy / l) * 13 * puff + 2.4 * wave(time, 1, i * 0.17) - 2.4 * wave(0, 1, i * 0.17)); r.turn(`y${i}`, 0, 0, 8 * wave(time, 2, i * 0.21) + 14 * puff * (dx > 0 ? -1 : 1)); });
    for (const [n, a, p] of [['c0', 34, 0], ['c1', 40, 0.3], ['c2', 30, 0.6], ['c3', 34, 0.1], ['c4', 40, 0.4]] as const) r.move(n, a * wave(time, 1, p), 0);
    for (let i = 0; i < 4; i++) r.move(`mist${i}`, 90 * wave(time, 1, i * 0.27), 3 * wave(time, 2, i * 0.4));
    r.camera(4 * wave(time, 1), 3 * wave(time, 1, 0.3), 0);
  },
  audio: { root: 'E3', scale: 'dorian', space: 0.5, layers: [{ type: 'gale', gain: 0.4 }, { type: 'wind', gain: 0.3 }, { type: 'pad', gain: 0.2, tone: 0.35 }, { type: 'shimmer', gain: 0.14 }], events: [{ type: 'whoosh', gain: 0.32, at: 0.62 }, { type: 'swordRing', gain: 0.45, at: 0.665 }, { type: 'chime', gain: 0.2, at: 0.71 }, { type: 'sparkle', gain: 0.16, at: [0.31, 0.79] }] },
});
