/**
 * Ace of Pentacles. The hand from the cloud offers a gold coin over a garden, and the garden gate stands open. Every loop the coin turns
 * its face a little and one band of light glides across it; the lilies nod as if they had felt it.
 * Kept from Smith's card: the coin cupped by the open hand with its thumb laid over it, white rays, the curled cloud at the left, the rose
 * hedge with its arch, white lilies in the grass at both sides, the yellow path that leads through the gate toward blue mountains.
 */
import type { V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { bump, defineScene, held, keys, wave, type Kit } from '../../engine/kit';
import { aceCloud, traced, type Billow } from '../../models/aces';
import { cloud, ridge, turf, winding, withPath } from '../../models/nature';
import { hedgeGate } from '../../models/places';
import { bush, cypress, flower, meadow, nod, roundTree } from '../../models/plants';
import { cloudHand, face4, pentacle, radiate } from '../../models/regalia';

const LOOP = 8, DRAWINGS = 64, PX = 0.3, px = traced(382, 1160, PX);
/** Smith's cloud, billow by billow: [x, y, radius, depth, turns of its curl, where that starts]. Past the left edge it is mine. */
const CLOUD: readonly Billow[] = ([
  [134, 366, 107, -14, 0, 20], [70, 302, 30, -10, -1, 80], [128, 452, 77, -4, 0, 170], [60, 392, 28, 2, 0, 60], [164, 418, 30, 0, null], [55, 526, 31, 4, 0.9, 100],
  [100, 602, 57, 6, 0, 150], [167, 552, 63, 24, 1.5, 70], [180, 644, 66, 20, 1.3, 160], [132, 730, 77, 4, 0, 130], [242, 712, 50, 0, 0, -20], [214, 786, 38, 10, 0, 230],
  [-10, 440, 70, -8, 1, 40], [-40, 560, 78, 6, 1.2, 60], [10, 690, 66, 10, 0, 200], [-70, 680, 70, 0, 1, -40], [-120, 500, 66, -6, null], [-140, 620, 72, 2, 0, 120], [40, 800, 44, -4, null], [30, 330, 60, -16, null], [-60, 790, 46, -6, 1, 60],
  // Behind the gaps between them, or the sky shows through the cloud.
  [66, 618, 70, -14, null], [68, 535, 54, -14, null], [-75, 633, 48, -14, null], [0, 752, 54, -14, null], [110, 531, 42, -7, null],
] as const).map(([x, y, r, z, turns, from = 0]) => [...px(x, y), r * PX, z, turns, from]);

const LAWN = -76, GATE: V3 = [80, LAWN, -520];
/** From the lawn at our feet through the gate and down into the valley. */
const PATH = winding([[-20, 470, 30], [-34, 200, 28], [-14, 0, 26], [30, -190, 27], [62, -340, 26], [77, -440, 20], [80, -520, 13], [90, -640, 11], [116, -770, 10], [94, -910, 10], [132, -1080, 9], [122, -1240, 9], [160, -1460, 8]]);
/** A lawn on a height; behind the hedge the land goes down to the mountains. */
const ground = (x: number, z: number): number => {
  const d = Math.max(0, -575 - z), away = Math.max(0, Math.abs(x - 80) - 90);
  return LAWN - 0.155 * d + 34 * (noise(x / 210 + 3, z / 190) - 0.45) * Math.min(1, d / 200) * Math.min(1, away / 160) + 6 * (noise(x / 120, z / 120) - 0.5) * Math.min(1, away / 200);
};
const BLUE = [0x7dbbdd, 0x5593c0], FAR = [0xbfd3e0, 0x9db8cf], WARM = [0xf0e6dc, 0xd9cac8, 0xb5a5b2];
/** Smith's lilies, [x of the bloom in the scan, its height on the card, depth, lean, which of the three]; a cluster has one root. */
const LILIES = [[56, 1058, -352, -0.1, 0], [80, 1068, -360, 0.2, 2], [112, 1040, -350, -0.28, 1], [138, 1014, -356, 0.04, 0], [160, 1036, -348, 0.3, 2], [184, 1076, -344, 0.3, 1], [222, 1058, -354, -0.22, 2], [246, 1034, -358, 0.16, 0], [286, 1078, -350, -0.18, 1], [312, 1060, -356, 0.22, 2], [652, 1062, -352, -0.24, 1], [684, 1072, -348, 0.24, 0]] as const;
const HEIGHT = [52, 48, 44], STEEP = 11;

/** Another one of a flower made before, moved by itself. */
const again = (k: Kit, name: string, of: string, h: number, lean: number, at: V3, scale: number, turn = 0): void => {
  k.pivot(name, { at, scale, rot: [0, turn, 0], group: name }); k.copy(`${name}.stem`, `${of}.stem`, { parent: name, group: name });
  k.pivot(`${name}.head`, { parent: name, group: name, at: [h * lean, h, 0] }); k.copy(`${name}.bloom`, `${of}.bloom`, { parent: `${name}.head`, group: name });
};
const STEPS = 12, LEANS = [0.06, -0.22, 0.22];

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(0); k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xf0e4d4], [0, 0xeadccf], [0.2, 0xdccfca], [0.5, 0xcdc2c6], [1, 0xaeb0c8]] });
    k.light({ dir: [-0.6, 0.62, 0.5], tones: 'day', ink: 0.6, area: { r: 210, at: [0, 170, 0] }, fog: { color: 0xe6d9d0, near: 1500, far: 4200, max: 0.5 } });
    k.world({ eye: [6, 186, 580], at: [2, 176, 0], fit: [216, 350], yaw: 40, pitch: [-34, 30] });

    // ---- the garden
    k.land({ rect: [-900, -1500, 900, 460], cell: 13, texel: 3, height: ground, shade: 0.85, color: withPath(turf([0x7fb054, 0x6d9f4c, 0x9ac463], { size: 130, marks: 0.2, mark: 0x4a7c44, seed: 5 }), PATH, 0xe6c56c, 0xb88f4e, 3) });
    // The land goes on to both sides and down to the feet of the mountains. Seen only from above, or far to the left and right.
    const wide = turf([0x7fb054, 0x6d9f4c, 0x9ac463], { size: 260, seed: 5 }), plain = (x: number, z: number) => ground(x, Math.max(-1500, z)) - Math.max(0, -1500 - z) * 0.33;
    for (const rect of [[-3400, -1500, -896, 460], [896, -1500, 3400, 460], [-3400, -2460, 3400, -1497]] as [number, number, number, number][]) k.land({ rect, cell: 60, texel: 6, height: (x, z) => plain(x, z) - 0.4, shade: 0.85, color: wide });
    hedgeGate(k, 'gate', { at: GATE, w: 44, h: 86, low: 45, thick: 18, span: 1000, roses: 150, seed: 3 });
    const base = (['l0', 'l1', 'l2'] as const).map((n, i) => { flower(k, n, { kind: 'lily', at: [-240 + i * 30, LAWN, -200], h: HEIGHT[i], r: STEEP, lean: LEANS[i], seed: i + 2, face: i === 1 ? [-0.5, 0.45, 0.8] : [0.4, 0.5, 0.8], group: n }); return n; });
    LILIES.forEach(([x, y, z, , i], j) => { const f = 760 / (760 - z), [X, Y] = px(x, y), up = 170 - (170 - Y) / f - LAWN, s = up / HEIGHT[i]; again(k, `n${j}`, base[i], HEIGHT[i], LEANS[i], [(X / f) - HEIGHT[i] * LEANS[i] * s, LAWN, z], s); });
    // Beds along the path, below the picture: only seen from inside.
    const BEDS = [[-86, -44, 1], [-68, -66, 0.92], [-104, -72, 1.0], [64, -40, 1], [82, -66, 1.0], [100, -46, 0.9], [-150, -20, 1.1], [142, -10, 1.1], [160, -34, 1], [-172, -46, 0.95]] as const;
    BEDS.forEach(([x, z, s], j) => again(k, `m${j}`, base[j % 3], HEIGHT[j % 3], LEANS[j % 3], [x, LAWN, z], s, ((j * 23) % 60) - 30));
    meadow(k, 'grass', { rect: [-330, -500, 330, -60], n: 40, blades: 170, colors: [0x7fa6e0, 0xfffaf0, 0xf6cf52], size: 5.5, ground, keep: (x, z) => PATH(x, z) > 9 && (z < -330 || Math.abs(x) < 260) });
    for (const [i, [x, z, w, h]] of ([[-250, -130, 90, 46], [250, -150, 100, 48], [-330, -330, 110, 60], [330, -340, 120, 64], [-430, -512, 110, 62], [592, -512, 120, 66]] as const).entries()) bush(k, `rose${i}`, { at: [x, ground(x, z) - 2, z], w, h, seed: i + 3, deck: [['rose', 9, 8]] });
    // Trees behind the hedge, outside the picture.
    roundTree(k, 't0', { at: [-300, ground(-300, -640) - 4, -640], h: 170, w: 110, seed: 2, fruit: [9, 0xe2622e, 6] }); roundTree(k, 't1', { at: [390, ground(390, -660) - 4, -660], h: 180, w: 120, seed: 5, fruit: [9, 0xe2622e, 6] });
    cypress(k, 'y0', { at: [-222, ground(-222, -600) - 4, -600], h: 170, w: 34, seed: 1 }); for (const [i, [x, z, s]] of ([[262, -600, 1.05], [-420, -620, 1.2], [520, -640, 1.15]] as const).entries()) for (const p of ['trunk', 'crown', 'mass', 'leaves', 'body', 'core']) if (k.data.nodes.some((q) => q.name === `y0.${p}`)) k.copy(`y${i + 1}.${p}`, `y0.${p}`, { at: [x, ground(x, z) - 4, z], scale: s, group: `y${i + 1}` });
    // The valley's far side: one blue mountain seen through the gate.
    const cx = 47 / (760 / 2560) + 6;
    ridge(k, 'blue', { at: [cx - 38, -380, -1800], w: 360, h: 236, peaks: 4, seed: 6, colors: BLUE, top: (u) => 0.3 + 0.7 * Math.exp(-(((u - 0.63) / 0.17) ** 2)) });
    ridge(k, 'far', { at: [0, -520, -2400], w: 5200, h: 400, peaks: 23, seed: 8, colors: FAR, snow: 0.25, top: (u) => 0.4 + 0.6 * Math.min(1, Math.max(0, Math.abs(u - 0.5) - 0.1) * 6) });

    // ---- the hand and the coin
    k.pivot('arm', { at: [26, 172, 0] });
    cloudHand(k, 'hand', { parent: 'arm', group: 'hand', pose: 'offer', shadow: false });
    pentacle(k, 'coin', { parent: 'arm', group: 'coin', r: 51, hold: 'rim', shadow: false });
    // The light that glides over the gold: twelve drawings of one slanting band, each cut to the round of the coin.
    for (let j = 0; j < STEPS; j++) k.clay(`gleam${j}`, { parent: 'coin', group: 'coin', at: [0, 51, 0], rot: [0, 0, -28], ink: false, shadow: false, res: 1.6 }, (c) => c.glow(1, () => {
      // On the sunk field under the lines of the star, and on the raised rim.
      const R = 48.6, half = (r: number, q: number) => Math.sqrt(Math.max(0, r * r - q * q)), bar = (r: number, a: number, b: number, lo: number, s: number, z: number) => face4(c, [a, lo && s * half(lo, a), z], [b, lo && s * half(lo, b), z], [a, s * half(r, a), z], [b, s * half(r, b), z], 0xfff0ae);
      for (const [from, wide] of [[0, 14], [18, 4]]) for (let i = 0; i < 4; i++) {
        const q = -R - 16 + ((j + 0.5) * (2 * R + 20)) / STEPS + from + (wide * i) / 4, clip = (r: number, draw: (a: number, b: number) => void) => { const a = Math.max(-r, q), b = Math.min(r, q + wide / 4); if (b > a) draw(a, b); };
        for (const s of [1, -1]) { clip(43.4, (a, b) => bar(43.4, a, b, 0, s, 2.82)); clip(R, (a, b) => bar(R, a, b, 44.8, s, 3.95)); }
      }
    }));
    k.clay('glint', { parent: 'coin', at: [30, 90, 7], ink: false, shadow: false, res: 1.6 }, (c) => c.glow(8, () => { for (const [a, l] of [[0, 19], [90, 19], [45, 8], [-45, 8]]) c.at([0, 0, 0], [0, 0, a], () => { for (const s of [1, -1]) face4(c, [-1.7, 0, 0], [1.7, 0, 0], [0, s * l, 0], [0, s * l, 0], 0xffffff); }); }));
    aceCloud(k, 'cloud', CLOUD);

    cloud(k, 'c0', { kind: 'heap', at: [-420, 430, -1000], w: 340, seed: 6, colors: WARM }); cloud(k, 'c1', { kind: 'heap', at: [470, 380, -1000], w: 300, seed: 9, colors: WARM });
    cloud(k, 'c2', { kind: 'wisp', at: [90, 540, -800], w: 440, seed: 2, colors: WARM });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    // The coin turns away a hair, then shows its whole face as the light runs over it.
    const [yaw, up] = keys(t, [[0, 0, 0], [0.4, 0, 0], [0.52, -13, -2], [0.72, 11, 5], [0.8, 10, 5], [0.95, 0, 0], [1, 0, 0]]);
    r.move('arm', 0, up + 1 * wave(t, 1)); r.turn('arm', 0, 0, 0.5 * wave(t, 1, 0.2)); r.turn('coin', 0, yaw, 0);
    r.move('cloud', 0.8 * wave(time, 1, 0.1), 1.4 * wave(time, 1, 0.05)); radiate(r, 'hand', time, 8);
    const at = Math.floor(((time - 0.55) / 0.17) * STEPS); for (let j = 0; j < STEPS; j++) r.show(`gleam${j}`, j === at);
    const star = bump(t, 0.7, 0.82); r.show('glint', star > 0.05); r.scale('glint', Math.max(0.05, star)); r.turn('glint', 0, 0, 25 * star);
    // Lilies nod by themselves, and once together when the light has passed.
    const hush = (p: number) => bump(time, 0.68 + p, 0.9 + p);
    for (let j = 0; j < LILIES.length; j++) { nod(r, `n${j}`, time, { amp: 2.4, cycles: 2, phase: j * 0.21 }); r.turn(`n${j}`, 0, 0, 1.6 * wave(time, 2, j * 0.21) + 7 * hush(j * 0.006) * (j % 2 ? 1 : -1)); }
    for (let j = 0; j < 10; j++) nod(r, `m${j}`, time, { amp: 3, cycles: 2, phase: hash(j, 1, 1) }); for (let j = 0; j < 3; j++) nod(r, `l${j}`, time, { amp: 3, cycles: 2, phase: j * 0.3 });
    for (const [n, a, p] of [['c0', 20, 0], ['c1', 20, 0.3], ['c2', 26, 0.6]] as const) r.move(n, a * wave(time, 1, p), 0);
    r.camera(4 * wave(time, 1), 3 * wave(time, 1, 0.3), 0);
  },
  audio: { root: 'G3', scale: 'major', space: 0.4, layers: [{ type: 'birdsong', gain: 0.4 }, { type: 'breeze', gain: 0.26 }, { type: 'bees', gain: 0.1 }, { type: 'pad', gain: 0.2, tone: 0.55 }, { type: 'harp', gain: 0.14 }], events: [{ type: 'coin', gain: 0.32, at: 0.55 }, { type: 'sparkle', gain: 0.24, at: 0.72 }] },
});
