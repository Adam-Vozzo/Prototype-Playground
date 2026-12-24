/**
 * Ten of Swords. The worst has happened, and is over. He lies face down on the shore and does not stir;
 * behind him the black sky lifts off a yellow morning. Kept from Smith's card: ten swords in a row down his
 * back, the red cloak over his legs, white sleeve, the hand that still makes the sign of blessing, his dark
 * head turned from us, calm water, low blue hills, bars of black cloud. No blood.
 */
import { hash, noise } from '../../engine/color';
import { facet, type Clay, type P2, type V3 } from '../../engine/clay';
import { defineScene, keys, wave } from '../../engine/kit';
import { drawnOn } from '../../models/drawn';
import { offer, person, SKIN, type Place, type Pose } from '../../models/people';
import { sword } from '../../models/regalia';

const LOOP = 12, DRAWINGS = 96, TILT = 5, EYE = 760, MID = 183;
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const S = Math.sin(TILT / 57.2958), C = Math.cos(TILT / 57.2958);
/** The point at depth z that shows at (x, y) of the picture. */
const at = (x: number, y: number, z: number): V3 => { const q = (y - MID) / EYE, Y = (EYE * q - q * z * C + z * S) / (C + q * S); return [(x * (EYE - z * C - Y * S)) / EYE, Y + MID, z]; };
/** The shore: rising a little away from us, then down into the sea. */
const sand = (x: number, z: number) => 46 - 0.05 * z + 5 * (noise(x / 60 + 2, z / 44) - 0.5) * smooth(20, 70, Math.abs(z + 5)) - 70 * smooth(-128, -200, z + 9 * noise(x / 40, 3));

const PLACE: Place = { at: [-26, 59.5, 0], rot: [90, 90, 0], scale: 2.2, seated: true };
let POSE: Pose = {
  hips: [0, -8, 0], head: [6, 66, 6], armL: [8, 0, 10], foreL: [-6, 0, 0], handR: [0, 118, 0],
  legL: [2, 0, 0], legR: [2, 0, 0], shinL: [4, 0, 0], shinR: [3, 0, 0], footL: [62, 0, 6], footR: [62, 0, -8],
};
// The hand lies on its edge with the palm to us, so that its sign can be read.
POSE = offer(POSE, PLACE, 'handR', [-21, 50, 64], { fingers: [-0.93, 0.34, 0.1], palm: [0.15, 0.2, 1], bend: [1, 0.1, 0.9] });
/** The sign of blessing: two fingers held out, a little apart, the other two folded into the palm under the thumb. */
const blessing = (c: Clay) => {
  const skin = SKIN.warm, dark = 0x8a4a3c;
  c.plate([[-5, 1.3, 3], [-2, 1.5, 3], [0.8, 1.6, 2.1]], skin, { n: 8, turn: 22.5 });
  for (const [z, open, l] of [[2.2, -7, 6.2], [0.7, 4, 6.9]]) c.at([-0.1, -4.5, z], [open, 0, 0], () => c.plate([[-l, 0.55, 0.6], [-l * 0.5, 0.9, 0.9], [0.4, 1, 0.95]], skin));
  for (const [z, l] of [[-0.95, 2.6], [-2.4, 2.1]]) c.tube([[-0.2, -4.4, z], [1.4, -5.6, z], [1.4 + l * 0.5, -4.4, z], [2.6, -2.8, z]], [1, 1, 0.95, 0.8], skin);
  c.tube([[0.4, -0.9, 2.6], [2.4, -2.2, 2.4], [3.5, -3.6, 0.9], [3.6, -4.3, -0.6]], [1.25, 1.1, 0.95, 0.75], skin);
  c.tint(() => { c.box(2.4, -4, -1.7, 6, 5, 0.55, 0, dark); c.box(2.4, -4, -0.05, 6, 5, 0.5, 0, dark); c.tube([[1.8, -3.4, 1.7], [3, -4.6, 0.3], [3.4, -5, -0.9]], 0.4, dark); });
};

/** Pommel and foot of each sword on the card, depth, turn about its own shaft. */
const SWORDS = [
  [-88, 249, -74, 76, 2, 48], [-69, 268, -58.6, 77, 3, 14], [-49, 282, -44.5, 77, -2, -6], [-32.4, 278, -29.4, 76, 4, 12], [-17, 277, -16, 77, 0, 38],
  [1.3, 285, -2, 79, 2, -8], [25.8, 288.6, 17.8, 77, 3, 10], [53, 241, 31, 78, 3, -8], [66, 283.5, 47, 78, -2, 20], [92, 255.4, 60, 76, -14, -20],
] as const;
const SIZE = 1.42;

/** The cloak: from the small of his back over the legs, down to the sand on both sides. */
const RIBS = [[-150, 26, 21], [-120, 28, 23], [-90, 29, 25], [-60, 31, 27], [-39, 32, 27], [-14, 28.5, 25], [16, 31, 26], [40, 31, 26]] as const;
const rib = (x: number) => { let i = 0; while (i < RIBS.length - 2 && RIBS[i + 1][0] < x) i++; const a = RIBS[i], b = RIBS[i + 1], t = (x - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
const cloak = facet((u, v) => {
  // Ridge, long slope, gully: folds that run down from his back and sweep toward his feet.
  const i = Math.round(u * 24), j = Math.round(v * 6), z = [1, 0.15, -1][i % 3], big = 0.7 + 0.45 * Math.sin(i * 2.1 + 1);
  const x = -152 + u * 184 - [44, 32, 16, 30, 58, 82, 100][j] * (0.25 + 0.75 * u) + 6;
  const [h, w] = rib(x), far = 30 + 15 * Math.sin(Math.floor(i / 3) * 1.7 + 1), P = [[-w - 22, 1.5], [-w - 1, h * 0.55], [-w * 0.5, h + 2], [w * 0.7, h + 4 - 2.5 * u], [w + 8, h * 0.62], [w + 17, 4], [w + far, 1.4]][j];
  const out = z * big * [0.5, 2, 2, 2.6, 4, 3.6, 0.6][j], zz = P[0] + (v > 0.4 ? out : -out) * 0.7;
  return [x, Math.max(sand(x, zz) + 1, 46 + P[1] + out * 0.8), zz];
}, 24, 6);

/** Bars of cloud: [where on the picture x, y, size, which shape]. The lower ones have further to go. */
const BARS: number[][] = [];
for (let row = 0; row < 6; row++) for (let i = 0; i < 13; i++) BARS.push([-620 + i * 104 + 47 * (row % 2) + 26 * Math.sin(i * 2.7 + row), 184 + row * 11 + 4 * Math.sin(i * 1.9 + row * 2.3) - (row === 0 && i % 3 === 1 ? 13 : 0), 1 + 0.25 * Math.sin(i * 3.1 + row), (i * 5 + row * 2) % 3, row]);
for (let row = 0; row < 4; row++) for (let i = 0; i < 7; i++) BARS.push([-620 + i * 206 + 100 * (row % 2), 252 + row * 24, 2.4, (i + row) % 3, 5]);

const STREAKS = [[-84, 246, 66], [-70, 226, 40], [-20, 216, 56], [36, 230, 60], [84, 246, 74], [92, 212, 50], [30, 204, 40], [-96, 204, 44], [70, 360, 150], [-90, 400, 170], [40, 452, 190], [-140, 330, 120], [180, 300, 120], [-230, 270, 110], [260, 238, 120]] as const;
const GLINTS = [[-60, -640, 90], [70, -600, 120], [-10, -540, 66], [96, -470, 54], [-86, -450, 40], [30, -380, 36]] as const;

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xf7e878], [-0.11, 0xf5e167], [-0.07, 0xf0bd57], [-0.045, 0x9a5a5c], [-0.015, 0x2c2238], [0.05, 0x17131f]], stars: 0.5, starColor: 0x9a93b4 });
    k.light({ dir: [-0.47, 0.70, 0.54], tones: [[0.34, 0.26, 0.42], [0.60, 0.50, 0.64], [1, 1, 1]], ink: 0.6, area: { r: 210, at: [0, 90, 0] }, fog: { color: 0xf3dc7c, near: 1500, far: 3200, max: 0.35 } });
    k.world({ eye: [-34, 236, 560], at: [0, 182, 0], fit: [236, 366], yaw: 40, pitch: [-8, 30] });

    // Ochre sand in two quiet tones, and a few drawn lines where it folds.
    k.land({ rect: [-900, -230, 900, 520], cell: 9, texel: 1, height: sand, color: (x, z) => {
      const v = z + 26 * noise(x / 90, z / 60) + 0.05 * x, line = [-92, -58, 62, 84, 106, 168, 262, 350].some((q, i) => Math.abs(v - q - (i % 3) * 5 * noise(x / 24, i)) < Math.min(1.9, 14 * (noise(x / 62 + i * 5, i) - 0.5)));
      return line ? 0x8a5c3a : noise(x / 150 + 4, z / 52) > 0.6 ? 0xdcbc66 : 0xcfa955;
    } });
    k.water({ y: 24, rect: [-2600, -690, 2600, -140], colors: [0x4c90ac, 0x62a5bd, 0xa9d3dc], scale: 8, swell: 1, shine: 0.15 });
    // Dusk still lies on the far water.
    k.land({ rect: [-2400, -700, 2400, -560], cell: 40, texel: 3, ink: false, height: () => 26, color: (x, z) => (z < -634 + 30 * noise(x / 70, 2) - 12 * hash(Math.floor(x / 26)) ? 0x77809f : 0x4c90ac) });
    k.land({ rect: [-2400, -900, 2400, -680], cell: 14, texel: 2, shade: 0.5, height: (x, z) => 6 + (20 + 26 * noise(x / 130 + 3) ** 1.4 + 6 * noise(x / 40, 4)) * smooth(-684, -770, z), color: 0x8ecbe2 });

    // The black sky, drawn as bars, stands in a ring round the shore.
    const shapes: P2[][] = [
      [[-190, 6], [-120, 20], [-20, 30], [90, 26], [170, 14], [214, 4], [150, 2], [138, -8], [60, -10], [44, -20], [-40, -17], [-66, -8], [-130, -6]],
      [[-210, -6], [-150, 12], [-60, 26], [40, 30], [130, 22], [196, 8], [160, -2], [96, -4], [72, -14], [-10, -12], [-34, -22], [-96, -18], [-120, -8]],
      [[-170, 10], [-90, 24], [10, 28], [110, 24], [205, 0], [130, -4], [104, -16], [30, -14], [10, -6], [-60, -10], [-84, -18], [-150, -12], [-206, -2]],
    ];
    BARS.forEach(([x, y, s, q], i) => {
      const a = x / 560, R = 1700, e = Math.atan((y - MID) / EYE) - TILT / 57.2958, o = { at: [Math.sin(a) * R, 249 + R * Math.tan(e), 757 - Math.cos(a) * R] as V3, rot: [0, -a * 57.2958, 0] as V3, scale: s, group: 'bars' };
      const first = BARS.findIndex((b) => b[3] === q);
      if (first < i) k.copy(`b${i}`, `b${first}`, o);
      else k.clay(`b${i}`, { ...o, ink: false, shadow: false, res: 0.2, back: false }, (c) => c.glow(1, () => c.prism(shapes[q], 'z', -4, 4, 0x17131f)));
    });

    // Thin grey streaks in the black, as Smith cut them, and longer ones far overhead.
    STREAKS.forEach(([x, y, w], i) => k.clay(`h${i}`, { at: at(x, y, -880), ink: false, shadow: false, res: 0.6, back: false }, (c) => c.glow(1, () => c.prism([[-w, 0], [-w * 0.4, 2], [w * 0.6, 1.6], [w, 0], [w * 0.3, -2], [-w * 0.7, -1.6]], 'z', -1, 1, y > 260 ? 0x332a44 : 0x5c5268))));
    person(drawnOn(k, { 'm.handR.s': blessing }), 'm', POSE, {
      ...PLACE, skin: SKIN.warm, face: { mood: 'sleep' }, hair: { style: 'locks', color: 0x3a2226, light: 0x573234 },
      top: { color: 0xc4713a, sleeves: 'tight', sleeve: 0xeae4e2, cuff: 0xd3c8d0 }, legs: { color: 0xa85f36, shoe: 'boot', shoeColor: 0x6a3a34 }, hands: { R: 'bless', L: 'flat' },
    });
    k.clay('puff', { parent: 'm.armR', group: 'm', res: 1.8, soft: 0.5 }, (c) => c.plate([[-20, 4.0, 4.4], [-16, 6.0, 6.2], [-7, 6.2, 6.6], [-3, 5.2, 5.6]], 0xeae4e2, { n: 8 }).plate([[-5, 6.1, 6.5], [0, 5.8, 6.6], [4.6, 3, 4.6]], 0xc4713a, { n: 8 }));
    k.clay('hem', { parent: 'm.hips', group: 'm', res: 1.4, soft: 0.5 }, (c) => c.plate([[-20, 12.6, 7.6], [-3, 12.2, 8.4], [4.5, 10, 7.8], [13, 9, 6.8]], 0xc4713a, { n: 10, turn: 18 }));
    k.clay('collar', { parent: 'm.body', group: 'm', res: 2, soft: 0.5 }, (c) => c.plate([[31.6, 7.4, 6.2, 0, -0.6], [36.4, 5.4, 5.6, 0, -0.6]], 0xeae4e2, { n: 8 }));
    k.clay('cloak', { group: 'cloak', res: 0.8, turn: 0.58, wave: { from: [-60, 46, 40], along: [0, 0, 50], amp: [0, 3, 1.5], cycles: 3, waves: 0.4 } }, (c) => c.sheet(cloak, 1.6, (_u, _v, side) => (side > 0 ? 0x7e1f30 : 0xd9362b)));

    // The end of the cloak, a second layer in deep folds down the sand by his feet.
    k.clay('trail', { group: 'trail', res: 0.8, turn: 0.58 }, (c) => c.sheet(facet((u, v) => {
      const i = Math.round(u * 21), j = Math.round(v * 4), up = [1, 0.2, -0.8][i % 3] * [3, 5, 5.5, 4, 1][j], x = -170 + u * 122 - 20 * v + 3 * Math.sin(i * 1.9), z = 26 + v * (62 + 9 * Math.sin(Math.floor(i / 3) * 1.9 + 0.8) - 34 * u ** 3);
      return [x, sand(x, z) + 1.2 + Math.max(0, up + 3 * (1 - v)), z];
    }, 21, 4), 1.5, (_u, _v, side) => (side > 0 ? 0x7e1f30 : 0xc93230)));

    // One sword, long in the blade; the other nine are the same.
    const steel = 0x7fc0dc;
    SWORDS.forEach(([px, py, fx, fy, z, spin], i) => {
      const F = at(fx, fy, z), P = at(px, py, z), dx = P[0] - F[0], dy = P[1] - F[1], L = Math.hypot(dx, dy) - 6.6 * SIZE, o = { parent: `s${i}`, at: [0, L, 0] as V3, rot: [180, spin, 0] as V3 };
      k.pivot(`s${i}`, { at: F, rot: [0, 0, -Math.atan2(dx, dy) * 57.2958], group: `s${i}` });
      if (i) { k.copy(`s${i}.sword`, 's0.sword', o); return; }
      sword(k, 's0.sword', { ...o, kind: 'plain', size: SIZE, long: 165, steel, grip: 0x5d9dc0 });
    });
    // The morning on the water: a few long strokes under the gap.
    GLINTS.forEach(([x, z, w], i) => k.clay(`g${i}`, { at: [x, 25.4, z], ink: false, shadow: false, res: 0.4 }, (c) => c.glow(3, () => c.prism([[-w, 0], [-w * 0.3, 11], [w * 0.5, 9], [w, 0], [w * 0.2, -10], [-w * 0.6, -8]], 'y', -8, 0.8, 0xf7e27c))));
  },
  tick(r, t) {
    // Nothing moves but the light: the dark lifts, rests, and comes down again.
    const [up] = keys(t, [[0, 0], [0.08, 0], [0.5, 1], [0.68, 1], [0.98, 0]]);
    BARS.forEach(([x, , , , row], i) => r.move(`b${i}`, 10 * wave(t, 1, x * 0.002), up * (56 - row * 6)));
    GLINTS.forEach(([x], i) => { r.scale(`g${i}`, 0.45 + 0.55 * up); r.move(`g${i}`, 5 * wave(t, 2, i * 0.3 + x * 0.01), 0); });
    r.camera(5 * wave(t, 1), 6 * up, -14 * up);
  },
  audio: { root: 'D2', scale: 'minor', space: 0.7, layers: [{ type: 'sea', gain: 0.45, rate: 0.6 }, { type: 'drone', gain: 0.35, tone: 0.25 }, { type: 'pad', gain: 0.2, tone: 0.5 }], events: [{ type: 'crow', gain: 0.45, every: 12 }] },
});
