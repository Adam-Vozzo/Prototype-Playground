/**
 * 0 The Fool. Head in the sun, one foot already on its way over the edge, and never yet fallen. Kept
 * from Smith's card: yellow sky, white sun with its rays, flowered tunic with red-lined sleeves, wreath and
 * red feather, wand and wallet over his shoulder, white rose, little white dog, broken cliff, ice peaks.
 */
import { hash } from '../../engine/color';
import { facet, type Clay, type P2, type V3 } from '../../engine/clay';
import { defineScene, held, keys, wave } from '../../engine/kit';
import { dog, moveDog } from '../../models/beasts';
import { ridge } from '../../models/nature';
import { idle, level, person, POSES, reach, SKIN, strike, type Place, type Pose } from '../../models/people';

const LOOP = 8, DRAWINGS = 64, TOP = 46;
const PLACE: Place = { at: [2, TOP + 8, 0], rot: [0, -24, 0], scale: 1.98 };
/** The wand runs from his fist up behind his neck. */
const HAND: V3 = [-86, 209, 14], ALONG: V3 = [0.80, 0.52, -0.48], ROSE: V3 = [78, 229, 20];
/** `step`: his front foot, 0 planted, 1 out over nothing. `lean`: how far he sways back from it. */
const stand = (step: number, lift: number, lean: number, breath: number): Pose => {
  let p: Pose = { ...POSES.stand, hips: [0, 0, 0], body: [-5 - 4 * lean, 6, 5 + 3 * lean], head: [-20 + breath, -46, -4 - 4 * lean] };
  p = { ...reach(p, PLACE, 'footR', [-12 - 40 * step, TOP + 12 + 13 * lift, 14 + 6 * step], { bend: [-0.8, 0.2, 0.6] }), footR: [4 - 20 * lift * (0.25 + 0.75 * step), 0, 0] };
  p = { ...reach(p, PLACE, 'footL', [47, TOP + 30, -14], { bend: [-0.75, 0.1, 0.6] }), footL: [46, 0, 0] };
  p = reach(p, PLACE, 'handR', [HAND[0], HAND[1] + breath + 5 * lean, HAND[2]], { grip: ALONG, bend: [-0.2, -1, -0.4] });
  return reach(p, PLACE, 'handL', [ROSE[0], ROSE[1] + breath * 1.4 + 7 * lean, ROSE[2]], { grip: [-0.12, 1, 0.1], bend: [0.3, -1, -0.3] });
};
const POSE = stand(0, 0, 0, 0);

const INK = 0x2d3444, GOLD = 0xf0b63c, RED = 0xd9422e;
/** The tunic: wheels of the sun and green leaves on near black. */
const motley = (x: number, y: number): number => {
  const S = 7.4, j = Math.floor(y / S), X = x / S + (j & 1) * 0.5, i = Math.floor(X), a = (X - i - 0.5) * S, b = (y / S - j - 0.5) * S, d = Math.hypot(a, b);
  if ((i + j * 2) % 3 === 0) return d < 1.2 ? RED : d < 3.1 ? GOLD : INK;
  const u = a * 0.8 + b * 0.6, v = -a * 0.6 + b * 0.8;
  return Math.abs(u) / 3 + Math.abs(v) / 1.5 < 1 ? 0x67a566 : INK;
};
/** A ledge: crisp outline seen from above, pale on top, dark strata down its side. */
const ledge = (c: Clay, out: readonly P2[], y0: number, y1: number, top: number, side: number) => c.prism(out, 'y', y0, y1, (x, y, z) => (y > y1 - 2.6 ? top : hash(Math.floor((x + z * 0.4) / 23), Math.floor(y / 9)) > 0.72 && ((y % 9) + 9) % 9 < 2 ? 0x5b3440 : side), 1.2);
const OCHRE = 0xd0a556, RUST = 0xb2653c, BROWN = 0x8f4f3a;

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(2);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.5, 0xf4e9a4], [-0.05, 0xf6e47e], [0.2, 0xf3dc5a], [0.6, 0xefcf49], [1, 0xe6b842]] });
    k.light({ dir: [0.62, 0.62, 0.55], tones: [[0.42, 0.30, 0.42], [0.66, 0.54, 0.62], [1, 1, 1]], ink: 0.55, area: { r: 190, at: [0, 150, 0] }, fog: { color: 0xd9e6d2, near: 900, far: 3600, max: 0.55 } });
    k.world({ eye: [-40, 150, 540], at: [2, 176, 0], fit: [240, 372], yaw: 40, pitch: [-14, 36] });

    // The white sun. Its rays go round by one ray's breadth in a loop.
    k.clay('sun', { at: [172, 470, -700], ink: false, shadow: false, res: 0.4 }, (c) => c.glow(7, () => c.shape([-48, -48, -2, 48, 48, 2], (x, y, z) => Math.max(Math.hypot(x, y) - 46, Math.abs(z) - 2), 0xfffbe8)));
    k.clay('rays', { at: [172, 470, -704], ink: false, shadow: false, res: 0.4 }, (c) => c.glow(2, () => { for (let i = 0; i < 26; i++) c.at([0, 0, 0], [0, 0, (i * 360) / 26], () => c.prism([[-2.4, 58], [2.4, 58], [1.4, i % 2 ? 126 : 104], [-1.4, i % 2 ? 126 : 104]], 'z', -1.5, 1.5, 0xb9812e)); }));

    // Ice peaks, climbing to the right as on the card, and a blue valley a very long way down.
    const ice = [0x8fc3dc, 0x6ba3c8], white = [0xfaf7f0, 0xd6e3ec];
    ridge(k, 'm0', { at: [70, -190, -760], w: 780, h: 400, d: 200, peaks: 7, seed: 5, colors: ice, snow: 0.55, snowColors: white, sun: 1, top: (u) => 0.62 + 0.62 * Math.max(0, u - 0.42) });
    ridge(k, 'm1', { at: [760, -260, -1050], w: 1100, h: 560, d: 260, peaks: 6, seed: 8, colors: ice, snow: 0.5, snowColors: white, sun: 1 });
    ridge(k, 'm2', { at: [-820, -300, -1200], w: 1200, h: 430, d: 260, peaks: 7, seed: 11, colors: ice, snow: 0.5, snowColors: white, sun: 1 });
    ridge(k, 'm3', { at: [-190, -420, -430], w: 620, h: 250, d: 150, peaks: 6, seed: 3, colors: [0x6f9fc0, 0x4f7da4], sun: 1 });
    ridge(k, 'm4', { at: [430, -430, -330], w: 520, h: 250, d: 150, peaks: 5, seed: 14, colors: [0x6f9fc0, 0x4f7da4], sun: 1 });
    k.land({ rect: [-2600, -2200, 2600, 900], cell: 100, texel: 8, shade: 0.5, height: () => -430, color: 0x86b8d0 });

    // The cliff: ledge under ledge, the top one reaching out furthest.
    k.clay('cliff', { res: 0.4, soft: 0.5, turn: 0.2 }, (c) => {
      ledge(c, [[-40, 34], [30, 58], [150, 84], [330, 40], [340, -190], [60, -190], [-20, -120], [-52, -40]], -330, -4, BROWN, BROWN);
      ledge(c, [[-52, 34], [-6, 58], [60, 62], [170, 92], [350, 60], [330, -170], [50, -170], [-30, -110], [-64, -30]], -4, 20, OCHRE, RUST);
      ledge(c, [[-72, 14], [-46, 44], [10, 52], [62, 70], [180, 84], [330, 40], [320, -150], [60, -160], [-40, -100], [-78, -40]], 20, 35, RUST, BROWN);
      ledge(c, [[-92, -14], [-80, 18], [-48, 32], [-8, 40], [40, 36], [66, 54], [200, 60], [310, 20], [300, -140], [50, -150], [-50, -90], [-88, -56]], 33, TOP, OCHRE, RUST);
      ledge(c, [[30, -34], [70, -30], [120, -8], [300, -40], [280, -130], [60, -140], [20, -70]], TOP - 2, TOP + 12, RUST, BROWN);
      // A standing stone on the right.
      ledge(c, [[104, -34], [132, -22], [166, -40], [160, -84], [120, -92], [98, -64]], TOP, TOP + 62, BROWN, 0x9a6a50); ledge(c, [[90, -30], [126, -10], [176, -30], [178, -90], [118, -104], [86, -66]], TOP + 60, TOP + 88, 0xc7a27e, 0xa9805f);
    });

    dog(k, 'dog', { kind: 'fool', pose: 'leap', at: [82, TOP - 2, 34], rot: [0, 176, 0], scale: 1.42 });
    person(k, 'p', POSE, {
      ...PLACE, age: 'young', skin: SKIN.fair, face: { mood: 'calm' }, hair: { style: 'curls', color: 0xe6b648 },
      top: { color: INK, paint: motley, sleeves: 'wide', drop: 1.25, sleevePaint: (u, v) => motley(u * 51.8 + 2, v * 26), lining: RED, cuff: 0xf3ede4, neck: 'round', trim: 0xf6f1e8, belt: 0xe8c878 },
      skirt: { color: INK, len: 27, flare: 1.9, folds: 8, sway: [3, 0, 2], hem: [3, -2], lining: RED, paint: (u, v) => motley(u * 88.8, 40 - v * 27) },
      legs: { color: 0xe9d7a6, shoe: 'cuffed', shoeColor: 0xf0c83c, sole: 0xf7dd72 }, hands: { L: 'fist', R: 'fist' },
    });
    // When he steps out, his hip presses against the skirt from inside: cloth there, never bare stocking.
    k.clay('hipL', { parent: 'p.legL', group: 'p.cloth', res: 1.4, soft: 0.5 }, (c) => c.plate([[-12, 5.8, 6.2], [-6, 6.4, 6.8], [-3.6, 6, 6.6]], INK, { n: 8 }));
    k.clay('wreath', { parent: 'p.skull', group: 'p', res: 2, soft: 0.3 }, (c) => { for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; c.at([Math.sin(a) * 7.2, 13 + (i % 2) * 1.2 + Math.cos(a) * 0.6, Math.cos(a) * 8.4 - 0.8], [0, (a * 180) / Math.PI + 90, i % 2 ? 28 : -28], () => c.prism([[-3.6, 0], [0, 1.9], [3.6, 0], [0, -1.9]], 'z', -1, 1, i % 3 ? 0x5d9a5a : 0x87bd70)); } });
    k.clay('feather', { parent: 'p.skull', at: [-3, 16, -4], rot: [26, 0, 0], group: 'feather', res: 1.6, turn: 0.3, wave: { from: [0, 0, 0], along: [0, 8, -26], amp: [2, 1.6, 0], cycles: 4, waves: 0.5 } }, (c) => c.sheet(facet((u, v) => { const s = v * 30, w = (u - 0.5) * 9 * Math.sin(Math.PI * Math.min(1, 0.16 + v * 0.86)) * (Math.round(v * 10) % 2 ? 1.18 : 0.9); return [Math.abs(u - 0.5) * 2, 3 + s * 0.95 - v * v * 13 + w * 0.8, -s * 0.72 + w * 0.5]; }, 4, 10), 1, (u) => (Math.abs(u - 0.5) < 0.13 ? 0x8d2530 : RED)));

    // Wand and wallet.
    k.pivot('grip', { parent: 'p.handR', at: [0, -4.6, 0], rot: [90, 0, 0] });
    k.clay('wand', { parent: 'grip', group: 'wand', res: 1.3 }, (c) => c.plate([[-9, 1.2, 1.2], [92, 1.5, 1.5], [95, 2.2, 2.2], [98, 1.2, 1.2]], 0x3a2a34, { n: 6 }));
    k.pivot('tie', { ...level('p', POSE, PLACE, 'handR', [0, -4.6, 90]), group: 'bag' });
    k.clay('bag', { parent: 'tie', group: 'bag', res: 1.7, soft: 0.6, scale: 1.15 }, (c) => {
      c.tube([[-3.4, -9, 0], [-2, -3, 1], [0, 1.6, 0], [2, -3, -1], [3.4, -9, 0]], 0.9, 0x7a3a2c); c.at([0, 0, 0], [0, 0, 24], () => c.box(0, 0, 0, 5, 2.4, 5, 0.5, 0xd68a4c));
      c.plate([[-23, 4.6, 3.2], [-21, 7, 4.6], [-13, 7.6, 4.8], [-8, 6, 3.8]], 0xbd6a3e, { n: 8 });
      c.prism([[-7.8, -8], [7.8, -8], [6, -14], [0, -17.6], [-6, -14]], 'z', 3.4, 5.6, 0xd68a4c); c.ball(0, -15.4, 5.6, 1.2, GOLD);
    });
    // The white rose.
    k.pivot('stem', level('p', POSE, PLACE, 'handL', [0, -4.6, 0], [0, 0, -4]));
    k.clay('rose', { parent: 'stem', group: 'rose', res: 2.2, soft: 0.4, pop: true }, (c) => {
      c.limb([0, -6, 0], [0, 12, 0], 0.7, 0.6, 0x4d7f4a);
      for (const [y, a] of [[4, -62], [6, 62]]) c.at([0, y, 0], [0, 0, a], () => c.prism([[0, 0.4], [-1.8, 3.6], [0, 7.4], [1.8, 3.6]], 'z', -0.5, 0.5, 0x67a566));
      // Five petals folded round a bud, their edges turned out.
      const petal = 0xfdf9f0, edge = 0xd9bcb8;
      c.plate([[11.4, 1.6, 1.6], [13.4, 4.4, 4.4], [17, 4.8, 4.8], [19.6, 3.2, 3.2]], petal, { n: 7 });
      for (let i = 0; i < 5; i++) c.at([0, 13, 0], [0, i * 72 + 20, 0], () => c.at([0, 0, 3.4], [22, 0, 0], () => { c.plate([[-1.6, 1.4, 0.8], [2, 3.6, 1.1], [4.6, 3, 0.8, 0, 0.6]], petal, { n: 6 }); c.tint(() => c.box(0, 5.2, 0.8, 4.6, 0.9, 3, 0, edge)); }));
      c.tint(() => c.ring(0, 19.4, 0, 1.7, 0.6, 'y', edge));
    });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    // The foot goes out over the drop, hangs there as if there were ground, and comes home.
    const [step, lift, lean] = keys(t, [[0, 0, 0, 0], [0.34, 0, 0, 0], [0.44, 0.1, 1, 0.5], [0.52, 1, 0.8, 1], [0.7, 0.96, 0.7, 0.9], [0.77, 0.6, 1, 0.6], [0.84, 0, 0.6, 0.25], [0.875, 0, 0, 0]]), breath = wave(t, 2);
    idle(r, 'p', t, { calm: 0.4, beats: 2 });
    strike(r, 'p', POSE, stand(step, lift, lean, 1.2 * breath));
    r.turn('p.skirt', -10 * lift, 0, -10 * step - 3 * lift);
    moveDog(r, 'dog', t, { kind: 'fool', pose: 'leap', act: 'bark', calls: 2, phase: 0.08 });
    r.turn('tie', 0, 0, 5 * wave(t, 2, 0.1) + 9 * wave(t, 1, 0.1) * lean);
    r.turn('rays', 0, 0, (time * 360) / 13);
    r.camera(4 * wave(time, 1), 2 * wave(time, 1, 0.3), 0);
  },
  audio: { root: 'G4', scale: 'major', space: 0.35, layers: [{ type: 'breeze', gain: 0.45 }, { type: 'birdsong', gain: 0.3 }, { type: 'harp', gain: 0.18 }], events: [{ type: 'dog', gain: 0.35, at: [0.2, 0.7] }, { type: 'footstep', gain: 0.3, at: 0.844 }, { type: 'chime', gain: 0.22, every: 9 }] },
});
