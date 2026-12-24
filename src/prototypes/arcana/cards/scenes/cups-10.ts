/**
 * Ten of Cups. A man and a woman stand with their backs to us under the rainbow and lift their arms to it; the ten cups on it ring one after
 * the other, the light runs along the arch, and the two look at each other. Beside them two children join hands and whirl round. Kept from
 * Smith's card: red tunic and blue gown, the bare stage, the river that comes winding out of the hills, the house with the red roof among
 * its trees.
 */
import { curve, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { bump, defineScene, held, keys, onCard, wave } from '../../engine/kit';
import { turf, winding } from '../../models/nature';
import { idle, person, reach, SKIN, strike, type Place, type Pose } from '../../models/people';
import { roundTree } from '../../models/plants';
import { cup } from '../../models/regalia';
import { castle } from '../../models/towns';
import { rainbow, shimmer, star } from '../../models/weather';

const LOOP = 10, DRAWINGS = 80, TILT = -5;
const at = (x: number, y: number, z: number): V3 => onCard(x, y, z, 366, TILT);
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- the stage and the land beyond its edge
const FLOOR = at(0, 38, 0)[1], EDGE = -196, LIP = at(0, 66, EDGE)[1];
const stage = (x: number, z: number): number => FLOOR + (LIP - FLOOR) * smooth(-20, EDGE, z) + 0 * x;
/** Heights of the land seen in the picture: [z, y]. */
const RISE = [[-200, 58], [-300, 74], [-420, 86], [-560, 97], [-760, 107], [-1000, 111], [-1500, 113]].map(([z, y]) => [z, at(0, y, z)[1]]);
const land = (x: number, z: number): number => {
  let i = 0; while (i < RISE.length - 2 && z < RISE[i + 1][0]) i++;
  const [a, b] = [RISE[i], RISE[i + 1]], t = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))), bell = (X: number, Z: number, w: number, d: number) => Math.exp(-(((x - X) / w) ** 2) - ((z - Z) / d) ** 2);
  return a[1] + (b[1] - a[1]) * t + 34 * bell(-165, -600, 74, 90) + 12 * bell(-110, -470, 50, 50) + 40 * bell(120, -600, 90, 90) + 20 * bell(240, -520, 90, 90) + 20 * bell(-420, -560, 160, 150) + 26 * bell(460, -640, 160, 150) + (noise(x / 120 + 3, z / 90) - 0.5) * 9 * smooth(-210, -330, z);
};
const river = winding([[-520, -290, 56], [-300, -310, 48], [-170, -335, 36], [-110, -400, 26], [-20, -440, 20], [20, -500, 14], [76, -540, 10], [96, -600, 7], [190, -680, 5]]);

// ---- the couple, seen from behind
const MAN: Place = { at: at(-41, 38, 0), rot: [0, 176, 0], scale: 1 }, WIFE: Place = { at: at(-12, 38, -3), rot: [0, 186, 0], scale: 0.98, sex: 'woman' };
/** `up` 0–1: arms from the height of the shoulder to the sky. `to` 0–1: they turn their heads to each other. */
const him = (up: number, to: number, b: number): Pose => {
  let p: Pose = { body: [-2 - 3 * up + b, 0, 3], head: [-8 - 8 * up + 12 * to, 8 - 58 * to, 0], legL: [0, 0, 4], legR: [0, 0, -4], footL: [0, 14, 0], footR: [0, -14, 0] };
  p = reach(p, MAN, 'handL', at(-84, 120 + 32 * up, -8 + 4 * up), { bend: [-0.2, -1, 0.3] });
  return reach(p, MAN, 'handR', at(-8, 111, 9.5), { bend: [0.6, -0.5, 1] });
};
const her = (up: number, to: number, b: number): Pose => {
  let p: Pose = { body: [-2 - 3 * up - b, 0, 4], head: [-8 - 8 * up + 8 * to, -6 + 52 * to, 10 - 6 * to], legL: [0, 0, 3], legR: [0, 0, -3] };
  p = reach(p, WIFE, 'handR', at(30, 118 + 34 * up, -8 + 4 * up), { bend: [0.2, -1, 0.3] });
  return reach(p, WIFE, 'handL', at(-34, 116, -9), { bend: [-0.4, -0.6, -1] });
};
const HIM = him(1, 0, 0), HER = her(1, 0, 0);

// ---- the children: they hold both hands and lean back
const BOY: Place = { at: [-17, 0, 0], rot: [0, 90, 0], scale: 0.61, age: 'child' }, GIRL: Place = { at: [17, 0, 0], rot: [0, -90, 0], scale: 0.54, age: 'child' };
/** How far a child is off its place: they lean apart in the whirl, and hop at every step. */
const off = (P: Place, u: number, lean: number): [number, number] => [(P === BOY ? -2 : 2) * lean, 4.2 * Math.abs(Math.sin(u * 6.2832))];
/** `u` where in the step (0–1), `lean` how hard they pull, `both` where the joined hands are. The knees stay low, under the skirts; the heels fly. */
const skip = (P: Place, u: number, lean: number, both: number): Pose => {
  const s = P === BOY ? 1 : -1, a = Math.sin(u * 6.2832), l = Math.max(0, a), r = Math.max(0, -a), [dx, dy] = off(P, u, lean);
  let p: Pose = { body: [-5 - 10 * lean, 0, 0], head: [2 + 6 * lean, 0, 5 * a], legL: [-12 - 12 * l + 14 * r, 0, 4], shinL: [16 + 58 * l + 8 * r, 0, 0], footL: [14 * l + 14, 0, 0], legR: [-12 - 12 * r + 14 * l, 0, -4], shinR: [16 + 58 * r + 8 * l, 0, 0], footR: [14 * r + 14, 0, 0] };
  for (const z of [-1, 1]) p = reach(p, P, z * s > 0 ? 'handR' : 'handL', [0.6 * -s - dx, 48 + both * z - dy, z * 6], { bend: [0, -1, z * 0.6] });
  return p;
};
/** Built with both knees up, so that the skirts leave them room. */
const room = (P: Place): Pose => ({ ...skip(P, 0, 0.2, 0), legL: [-26, 0, 6], legR: [-26, 0, -6], shinL: [30, 0, 0], shinR: [30, 0, 0] });
const BOYS = room(BOY), GIRLS = room(GIRL);

/** The cups on the rainbow: x, y in the picture, how they lean. */
const CUPS = [[-85, 266, 40], [-70, 284, 33], [-51.5, 297, 21], [-31, 305.5, 12], [-10.5, 308, 1], [7.5, 308, -3], [26, 305.5, -14], [46, 299, -20], [65, 286, -30], [84, 270, -36]] as const;
const ARCH = -70;

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT); k.hold(DRAWINGS);
    k.sky({ stops: [[-0.2, 0xc9e6ea], [0.03, 0xbfe2ea], [0.2, 0xa6d8e8], [0.5, 0x8ecbe2], [1, 0x5fa9cf]] });
    k.light({ dir: [-0.45, 0.72, 0.6], tones: 'day', ink: 0.7, area: { r: 170, at: [0, 60, -20] }, fog: { color: 0xb4dbe2, near: 900, far: 2400, max: 0.55 } });
    k.world({ eye: [0, 110, 600], at: [0, 184, 0], fit: [250, 376], yaw: 40, pitch: [-14, 30] });

    // The stage: bare tan boards of earth, a dark line along its edge.
    k.land({ rect: [-800, EDGE - 4, 800, 640], cell: 9, height: (x, z) => (z < EDGE ? LIP - 14 : stage(x, z)), color: (x, z) => {
      if (z < EDGE + 2.4) return 0x54404a;
      const cx = Math.floor(x / 46), cz = Math.floor(z / 17), u = x - cx * 46 - 24 * hash(cx, cz), v = z - cz * 17 - 10 * hash(cz, cx);
      return hash(cx, cz, 4) > 0.55 && u > 0 && u < 6 + 14 * hash(cx, cz, 5) && v > 0 && v < 1.4 ? 0xb99258 : noise(x / 110 + 7, z / 34) > 0.62 ? 0xddb97c : 0xd4ad6c;
    } });
    const green = turf([0x86aa54, 0x6f964a, 0x96b85e], { size: 80, marks: 0.6, mark: 0x43603c });
    k.land({ rect: [-1200, -1500, 1200, EDGE - 3], cell: 14, texel: 1.4, height: (x, z) => land(x, z) - 5 * smooth(6, -4, river(x, z)), color: (x, z, h) => {
      const w = river(x, z); if (w < 0) return w > -1.6 ? 0x3f7596 : hash(Math.floor(x / 26), Math.floor(z / 7)) > 0.82 ? 0xd3ecf0 : 0x74b9d6;
      return w < 3 ? 0x4f6d44 : green(x, z, h);
    } });

    // Trees like clipped balls on the hills, and the house among them.
    ([[-85, -640, 62], [-66, -590, 44], [-99, -590, 48], [-52, -650, 34], [4, -620, 56], [27, -545, 62], [88, -545, 58], [101, -590, 50], [-160, -600, 60], [150, -590, 70], [-240, -640, 60], [215, -620, 64], [-330, -560, 70], [300, -560, 76]] as const).forEach(([x, z, h], i) => {
      const X = at(x, 110, z)[0]; roundTree(k, `t${i}`, { at: [X, land(X, z) - 3, z], h, w: h * (i === 4 ? 0.5 : 1.02), trunk: 0.2, seed: i, far: true, greens: [0x4f7a52, 0x3d6549, 0x6b8f58, 0x2a4640] });
    });
    const X = at(55, 112, -600)[0]; castle(k, 'house', 'cups-10', { at: [X, land(X, -590) - 1, -590], scale: 0.86 });

    // The rainbow and the ten cups.
    const mid = at(0, 196, ARCH - 8); rainbow(k, 'bow', { at: mid, r: 138 * (838 / 760), w: 52 * (838 / 760), tall: 1.04, strokes: 84, colors: [0xe26a78, 0xf0a0a8, 0xc3c6e6, 0xa2d39a, 0xf8e06c] });
    CUPS.forEach(([x, y, a], i) => { if (i) k.again(`cup${i}`, 'cup0', { at: at(x, y, ARCH), rot: [6, 0, a] }); else cup(k, 'cup0', { at: at(x, y, ARCH), rot: [6, 0, a], h: 41, wide: 0.98, res: 1.8, shadow: false }); });
    CUPS.forEach(([x, y, a], i) => { const p = at(x - Math.sin(a / 57.3) * 20 + 4, y + Math.cos(a / 57.3) * 20, ARCH + 16); if (i) k.again(`wink${i}`, 'wink0', { at: p }); else star(k, 'wink0', { at: p, r: 9, points: 4, inner: 0.24, colors: [0xffffff, 0xfff0b0] }); });

    // He: red tunic, blue hose rolled up over red cuffs, light shoes.
    const RED = 0xd9553c, BLUE = 0x6cadd2;
    person(k, 'm', HIM, {
      ...MAN, skin: SKIN.fair, face: { mood: 'glad' }, hair: { style: 'short', color: 0x33262c }, top: { color: RED, sleeves: 'tight', neck: 'round', cuff: 0xe9b04a, belt: 0x8c2f34 }, skirt: { color: RED, len: 27, folds: 7, flare: 0.55, paint: (u, v) => (v > 0.86 ? 0xe9b04a : [[0.445, 0.2], [0.495, 0.52], [0.55, 0.3]].some(([q, from]) => v > from && Math.abs(u - q) < 0.013 * (v - from + 0.12)) ? 0xa83a34 : RED) },
      legs: { color: BLUE, shoe: 'cuffed', shoeColor: 0xf0dcae, sole: 0xc23a34 }, hands: { L: 'open', R: 'open' }, apart: ['R'],
    });
    // She: a blue gown that falls into a dark red train.
    person(k, 'w', HER, {
      ...WIFE, skin: SKIN.fair, face: { mood: 'glad' }, hair: { style: 'bun', color: 0x3a2a30 }, top: { color: BLUE, sleeves: 'tight', neck: 'round', belt: 0x4b86b4 }, skirt: { color: BLUE, len: 60, pleats: 12, paint: (_u, v, side) => (side < 0 ? 0x4b6f94 : v > 0.82 ? 0x96303f : BLUE) }, hands: { L: 'open', R: 'open' },
    });
    k.clay('train', { parent: 'w.hips', group: 'w', res: 1.4, turn: 0.2 }, (c) => {
      // It lies out behind her on the ground, to our right.
      const back = [[-1, -19, -10.4], [-3, -40, -17.4], [-9, -55, -23], [-22, -60.6, -31], [-37, -61.4, -35]] as V3[];
      c.sheet(Object.assign((u: number, v: number): V3 => { const p = curve(back, v * 4), w = 7 + 9 * v - 5 * v ** 8, f = Math.round(u * 8) % 2 ? 1 : -1, a = (u - 0.5) * 2; const q = smooth(0.35, 0.8, v); return [p[0] + a * w * (0.92 - 0.5 * q), p[1] + 1 + f * 1.4 * v * (1 - 0.95 * v), p[2] + a * a * 5 * (1 - q) - a * w * 0.95 * q - f * 1.2 * (1 - v)]; }, { grid: [8, 10] as const, exact: true }), 0.8, (u, v) => (v > 0.46 + 0.05 * (Math.round(u * 8) % 2) ? (Math.floor(u * 8) % 2 ? 0x96303f : 0x7a2536) : Math.floor(u * 8) % 2 ? BLUE : 0x5a97c0));
    });

    // The children.
    const ring = at(61, 39, 4); k.pivot('ring', { at: ring, rot: [0, 9, 0] });
    person(k, 'b', BOYS, { ...BOY, parent: 'ring', skin: SKIN.fair, face: { mood: 'glad' }, hair: { style: 'short', color: 0x3a262a }, top: { color: RED, sleeves: 'tight', neck: 'round', belt: 0x8c2f34 }, skirt: { color: RED, len: 26, flare: 1.7 }, legs: { color: 0xf2e2b8, shoe: 'boot', shoeColor: 0xc98a4a }, hands: { L: 'fist', R: 'fist' } });
    person(k, 'g', GIRLS, { ...GIRL, parent: 'ring', skin: SKIN.fair, face: { mood: 'glad' }, hair: { style: 'bob', color: 0x4a2e2c }, top: { color: BLUE, sleeves: 'tight', neck: 'round', belt: 0x4b86b4 }, skirt: { color: BLUE, len: 36, flare: 1.7 }, legs: { color: 0x5a3a40, shoe: 'boot', shoeColor: 0x4a2f38 }, hands: { L: 'fist', R: 'fist' } });
    k.clay('g.under', { parent: 'g.hips', group: 'g', res: 1.6 }, (c) => c.plate([[-10, 11.4, 10, 0, 2.4], [-4, 11.4, 9.8, 0, 2], [0, 11, 8.6, 0, 1.4], [3.4, 9, 6.4, 0, 0.6]], BLUE, { n: 10 })); // keeps her knees behind the skirt
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), b = 0.8 * wave(t, 3);
    const [up] = keys(t, [[0, 1], [0.12, 1], [0.24, 0], [0.29, -0.12], [0.35, 1.12], [0.4, 1], [0.999, 1]]), [to] = keys(t, [[0, 0], [0.6, 0], [0.66, 1], [0.86, 1], [0.94, 0]]);
    for (const [n, built, now] of [['m', HIM, him(up, to, b)], ['w', HER, her(up, to, b)]] as const) { idle(r, n, t, { calm: 0.4, phase: n === 'm' ? 0 : 0.3 }); strike(r, n, built, now); }
    // The children skip on the spot, lean back, and whirl twice round.
    const [turn] = keys(t, [[0, 0], [0.4, 0], [0.45, -0.07], [0.74, 2.05], [0.79, 2], [0.999, 2]]), pull = bump(t, 0.4, 0.8), step = 12 * t;
    r.turn('ring', 0, -360 * turn, 0);
    for (const [n, P, built, q] of [['b', BOY, BOYS, 0.84], ['g', GIRL, GIRLS, 0.19]] as const) {
      const u = step + q, [dx, dy] = off(P, u, 0.2 + 0.8 * pull); idle(r, n, t, { calm: 0.3, phase: q }); strike(r, n, built, skip(P, u, 0.2 + 0.8 * pull, 2 * Math.sin(step * 6.2832)));
      r.move(n, dx, dy, 0);
    }
    // The cups ring from left to right.
    CUPS.forEach(([, , a], i) => { const u = Math.max(0, Math.min(1, (t - 0.37 - i * 0.021) / 0.16)), ring = Math.exp(-3.4 * u) * (1 - u), hop = Math.sin(Math.PI * Math.min(1, u * 2.2)), R = a / 57.3; r.turn(`cup${i}`, 0, 0, 13 * ring * Math.sin(u * 22) + 1.4 * wave(time, 2, i / 10)); r.move(`cup${i}`, -Math.sin(R) * 8 * hop, Math.cos(R) * 8 * hop, 0); const g = Math.sin(Math.PI * Math.max(0, Math.min(1, u * 1.7))); r.show(`wink${i}`, g > 0.05); r.scale(`wink${i}`, Math.max(0.05, g)); r.turn(`wink${i}`, 0, 0, 40 * u); });
    shimmer(r, 'bow', time, { beats: 8 });
    r.camera(4 * wave(time, 1), 2 * wave(time, 1, 0.3), 0);
  },
  audio: { root: 'F4', scale: 'major', space: 0.45, layers: [{ type: 'birdsong', gain: 0.32 }, { type: 'stream', gain: 0.12 }, { type: 'harp', gain: 0.24 }, { type: 'pad', gain: 0.16 }], events: [{ type: 'chime', gain: 0.2, at: [0.38, 0.44, 0.5, 0.56] }, { type: 'sparkle', gain: 0.28, at: 0.4 }, { type: 'laugh', gain: 0.24, at: 0.47 }] },
});
