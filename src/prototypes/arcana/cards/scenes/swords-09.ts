/**
 * Nine of Swords. She has woken in the dead of night and sits with her face in her hands, while everything she
 * is afraid of hangs over her in the dark. Kept from Smith's card: nine blue swords one above the other on
 * the black wall, white nightgown, the quilt of roses and signs of the zodiac, the carved bed with one man
 * striking down another, pink mattress, ochre pillow.
 */
import { facet, type P2, type V3 } from '../../engine/clay';
import { defineScene, held, keys, wave } from '../../engine/kit';
import { level, person, reach, SKIN, spot, type Place, type Pose } from '../../models/people';
import { carve, disc, slab, STONE, stroke, union, type Flat } from '../../models/places';
import { sword } from '../../models/regalia';

const LOOP = 10, DRAWINGS = 80, TILT = 6, EYE = 760, MID = 183, FLOOR = 24, BED = 81, SEAT = 91, FRONT = 44;
const S = Math.sin(TILT / 57.2958), C = Math.cos(TILT / 57.2958);
/** The point at depth z that shows at (x, y) of the picture. */
const at = (x: number, y: number, z: number): V3 => { const q = (y - MID) / EYE, Y = (EYE * q - q * z * C + z * S) / (C + q * S); return [(x * (EYE - z * C - Y * S)) / EYE, Y + MID, z]; };

// She faces right, turned a little to us, legs straight out under the quilt.
const TURN = 80, PLACE: Place & { sex: 'woman' } = { at: [-5, 101, 0], rot: [0, TURN, 0], scale: 2.3, seated: true, sex: 'woman' };
let POSE: Pose = { body: [11, 0, 0], head: [48, 0, 0], legL: [-79, 12, 0], legR: [-79, 8, 0], footL: [86, 0, 0], footR: [86, 0, 0] };
// Each palm lies on its own side of the face, fingers up over the brow into the hair.
for (const [h, f, to, turn] of [['handR', 'foreR', at(38, 176, 17), [-38, -76, 180]], ['handL', 'foreL', at(42, 176, -14), [-32, -104, 180]]] as const) for (let i = 0; i < 4; i++) {
  POSE = reach(POSE, PLACE, h, to, { bend: [0.15, -1, h === 'handR' ? 0.25 : -0.25] });
  POSE = { ...POSE, [h]: level('w', POSE, PLACE, f, [0, 0, 0], turn).rot };
}

/** The nine: [guard's x, y] on the picture. */
const SWORDS = [[-69.7, 337.5], [-77.4, 316], [-70.3, 292.7], [-78.6, 268.6], [-65.2, 246.5], [-76.8, 227.7], [-67.3, 205], [-75.6, 181.7], [-67, 156.4]] as const, WALL = -60, SIZE = 1.3;

// ---- the quilt
const arc = (x: number, y: number, r: number, from: number, to: number, ry = r): P2[] => Array.from({ length: 9 }, (_, i) => { const a = (from + ((to - from) * i) / 8) / 57.3; return [x + Math.cos(a) * r, y + Math.sin(a) * ry]; });
/** The signs, drawn in a square from −1 to 1. */
const SIGNS: P2[][][] = [
  [arc(-0.42, 0.22, 0.38, 200, 0), arc(0.42, 0.22, 0.38, 180, -20), [[0, 0.22], [0, -0.75]]], // ram
  [arc(0, -0.28, 0.42, 0, 360), arc(0, 0.62, 0.5, 200, 340)], // bull
  [[[-0.6, 0.66], [0.6, 0.66]], [[-0.6, -0.66], [0.6, -0.66]], [[-0.28, 0.66], [-0.28, -0.66]], [[0.28, 0.66], [0.28, -0.66]]], // twins
  [arc(0.2, 0.3, 0.6, 20, 170, 0.36), arc(-0.34, 0.24, 0.2, 0, 360), arc(-0.2, -0.3, 0.6, 200, 350, 0.36), arc(0.34, -0.24, 0.2, 0, 360)], // crab
  [arc(-0.34, -0.28, 0.24, 0, 360), arc(0.08, 0.26, 0.4, 200, 0), [[0.48, 0.26], [0.3, -0.4], [0.42, -0.64], [0.64, -0.56]]], // lion
  [[[-0.62, 0.6], [-0.5, 0.5], [-0.5, -0.5]], arc(-0.26, 0.42, 0.24, 180, 0), [[-0.02, 0.42], [-0.02, -0.5]], arc(0.22, 0.42, 0.24, 180, 0), [[0.46, 0.42], [0.46, -0.6], [0.72, -0.44]]], // scorpion
  [[[-0.66, -0.56], [0.66, -0.56]], [[-0.66, -0.2], [-0.24, -0.2]], arc(0, 0.16, 0.42, 236, -56), [[0.24, -0.2], [0.66, -0.2]]], // scales
  [[[-0.6, -0.6], [0.62, 0.62]], [[0.06, 0.62], [0.62, 0.62], [0.62, 0.06]], [[-0.5, 0], [0, -0.5]]], // archer
  [[[-0.7, 0.1], [-0.36, 0.44], [-0.06, 0.12], [0.26, 0.44], [0.68, 0.1]], [[-0.7, -0.4], [-0.36, -0.06], [-0.06, -0.38], [0.26, -0.06], [0.68, -0.4]]], // water
  [arc(-0.86, 0, 0.5, -58, 58, 0.76), arc(0.86, 0, 0.5, 122, 238, 0.76), [[-0.5, 0], [0.5, 0]]], // fishes
  [arc(0, 0, 0.56, 0, 360), arc(0, 0, 0.08, 0, 360)], // sun
  [arc(-0.1, 0, 0.62, -75, 75), arc(-0.44, 0, 0.7, -58, 58)], // moon
];
const GLYPHS = SIGNS.map((s) => union(...s.map((p) => stroke(p, 0.2))));
const ROSE = disc(0, 0.14, 0.5), HEART = union(stroke(arc(0.02, 0.14, 0.24, -40, 220), 0.12), stroke(arc(-0.02, 0.2, 0.08, 0, 300), 0.1)), LEAVES = union(disc(-0.46, -0.56, 0.24, 0.13), disc(0.44, -0.6, 0.24, 0.13), stroke([[0, -0.3], [0.04, -0.78]], 0.12));
const SQ = 15.6;
/** Colour of the quilt, a squares along and b squares down. */
const patch = (a: number, b: number): number => {
  const i = Math.floor(a), j = Math.floor(b), x = (a - i) * 2 - 1, y = 1 - (b - j) * 2;
  if (Math.max(Math.abs(x), Math.abs(y)) > 0.92) return 0x2d3560;
  if ((i + j) % 2) return GLYPHS[(i * 5 + j * 7 + 90) % GLYPHS.length](x, y) < 0 ? 0x263a68 : 0x67bbdb;
  return HEART(x, y) < 0 ? 0x86202e : ROSE(x, y) < 0 ? 0xd63a34 : LEAVES(x, y) < 0 ? 0x4c8a4c : 0xf6ea9c;
};
/** Section across the bed at each seam of the quilt: [y, z], from the wall over her legs, over the edge, down to the floor. */
const OVER: P2[] = [[SEAT + 1, -42], [106, -30], [116, -17], [118, 0], [116.5, 16], [107, 31], [94, 43]];
const seam = (i: number, j: number): V3 => {
  const flat = Math.min(6, j), hang = Math.max(0, j - 6), low = Math.max(0, 1 - i * 0.12), n = Math.sin(i * 1.9 + 0.6);
  const x = 14 - 3.2 * flat + i * SQ - hang * 0.7 - (i === 0 ? hang ** 2 * 0.35 : 0), y = OVER[flat][0] - (flat < 5 ? i * 0.9 * (flat / 5) : 0) + (i === 0 && flat > 0 && flat < 6 ? -7 : 0) - hang * (SQ - 0.7);
  return [x, Math.max(FLOOR + 2, y - (i === 0 ? hang * 1.2 : 0)), OVER[flat][1] + (hang ? 4 + 2.2 * n * (0.4 + hang * 0.24) + hang * 0.8 + low * hang * 0.5 : 0)];
};

/** Pen strokes down the cloth, some long and some broken off, as Smith drew them. */
const crease = (f: number, v: number) => { const i = Math.floor(f), a = 0.22 + 0.2 * Math.sin(i * 2.3), b = 0.8 + 0.2 * Math.sin(i * 1.3 + 2); return i % 2 === 0 && v > a && v < b && Math.abs(f - i - 0.5) < 0.17 * Math.min(1, (v - a) * 7, (b - v) * 7); };

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.5, 0x15121e], [0.5, 0x15121e]] });
    k.light({ dir: [-0.5, 0.76, 0.54], tones: [[0.30, 0.25, 0.46], [0.56, 0.50, 0.72], [0.98, 1, 1]], ink: 0.7, area: { r: 230, at: [20, 130, 0] } });
    k.world({ eye: [-46, 250, 560], at: [4, 178, 0], fit: [236, 366], yaw: 36, pitch: [-8, 26] });

    // The black room.
    k.clay('wall', { at: [0, 300, WALL - 8], ink: false, shadow: false, res: 0.1, back: false }, (c) => c.glow(1, () => c.box(0, 0, 0, 1700, 900, 20, 0, 0x15121e)));
    k.land({ rect: [-850, WALL - 10, 850, 640], cell: 40, height: () => FLOOR, color: (x, z) => (Math.abs(z - 118) < 0.9 || Math.abs(z - 196) < 0.9 || Math.abs(z - 290) < 0.9 || (z < 118 && Math.abs(x + 40) < 0.8) || (z > 118 && z < 196 && Math.abs(x - 76) < 0.8) || (z > 196 && Math.abs(x + 110) < 0.8) ? 0x85788a : 0xb3a6ae) });

    SWORDS.forEach(([x, y], i) => {
      const o = { at: at(x, y, WALL + 8), rot: [0, 0, -90] as V3, group: `s${i}` };
      k.pivot(`s${i}`, o);
      const p = { parent: `s${i}`, at: [0, -6.6 * SIZE, 0] as V3 };
      if (i) { k.copy(`s${i}.hilt`, 's0.hilt', p); k.copy(`s${i}.blade`, 's0.blade', p); k.copy(`s${i}.glint`, 's0.glint', { ...p, parent: `s${i}` }); return; }
      sword(k, 's0.hilt', { ...p, kind: 'plain', size: SIZE, steel: 0x5fb6dc, grip: 0x4a93bd, res: 2 });
      k.clay('s0.blade', { ...p, res: 2, soft: 0.5, turn: -0.6 }, (c) => c.at([0, 0, 0], 0, () => c.plate([[14, 4.1, 1.5], [203, 3.3, 1.3], [215, 0.2, 0.4]], (x, _y, z) => (Math.abs(x) < 0.5 ? 0x2b6690 : x * z < 0 ? 0x86cdea : 0x58aed6), { n: 4, turn: 45, r: 0 }).plate([[9, 6.6, 3.2], [18, 6.6, 3.2]], (_x, y) => (y < 12.4 || y > 17 ? 0x2f6a94 : 0x5fb6dc), { n: 4, turn: 0, r: 0 })));
      k.clay('s0.glint', { ...p, ink: false, shadow: false, res: 1.5 }, (c) => c.glow(4, () => c.prism([[-3.9, -9], [3.9, 1], [3.9, 14], [-3.9, 4]], 'z', 0.4, 2.6, 0xf4fbff)));
    });

    // Moonlight from a window we can't see, high on the wall.
    k.clay('moonlight', { at: [-40, 385, WALL + 3], scale: 0.8, ink: false, shadow: false, res: 0.4, back: false }, (c) => c.glow(1, () => { for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) c.prism([[0, 0], [24, -7], [30, 27], [6, 34]].map(([a, b]) => [a + x * 28 + y * 7, b - x * 8.2 + y * 39] as P2), 'z', -6, 1.4, 0x2c2746); }));

    // The bed: orange wood, the panel where one man strikes down another, a pink mattress.
    const wood = STONE.clay;
    k.clay('bed', { group: 'bed', res: 0.8 }, (c) => {
      c.box(50, (FLOOR + BED) / 2, -2, 370, BED - FLOOR, FRONT * 2, 0, 0xc9683c);
      c.box(50, BED - 8, FRONT - 1, 371, 1.6, 4, 0, 0x7a3230);
      c.box(-139, 100, -2, 12, 152, FRONT * 2 + 4, 0.6, 0xb4582f);
      c.box(239, 74, -2, 12, 100, FRONT * 2 + 4, 0.6, 0xb4582f);
    });
    k.clay('panel', { at: [-66, 48, FRONT], group: 'bed', res: 1.4 }, (c) => {
      const field: P2[] = [[-44, -17.5], [44, -17.5], [44, 17.5], [-44, 17.5]];
      slab(c, field, -1, 2.4, wood, { rim: 2.2, sink: 2, ground: 0x7a3430 });
      const line = (p: P2[], w: number): Flat => stroke(p, w);
      const victor = union(disc(16, 9.5, 2.9), line([[14.5, 5.5], [9, -2.5]], 6.4), line([[10, -4], [17.5, -8], [24, -14]], 4), line([[8.6, -4], [1.5, -7.5], [2, -14]], 4), line([[13, 4.5], [5, 6.5], [-1, 10]], 3), line([[-1, 10], [-20, 2]], 1.8));
      const fallen = union(disc(-19, -4.6, 2.8), line([[-22, -8], [-31, -11.5]], 6), line([[-31, -11], [-37, -4], [-41, -12.6]], 3.6), line([[-22, -6], [-12, -12.5]], 2.8));
      carve(c, union(victor, fallen), [-42, -15, 42, 14], 0, 2.2, wood);
    });
    k.clay('mattress', { group: 'mattress', res: 0.9 }, (c) => {
      c.box(52, SEAT - 5, -1, 370, 11, FRONT * 2 - 1, 2.4, (x, y, z) => (y > SEAT - 2.4 ? 0xe9d2d8 : z > FRONT - 4 && y < SEAT - 5 && (((x * 0.31) % 1) + 1) % 1 < 0.34 ? 0x8e3f5a : 0xcb7a90));
    });
    k.clay('pillow', { at: [-109, SEAT + 11, -4], rot: [0, 6, -14], group: 'pillow', res: 0.9, soft: 0.6, turn: 0.2 }, (c) => c.plate([[-13, 17, 28], [-6, 23, 36], [3, 24, 37], [10, 19, 30], [13, 11, 20]], 0xdc8f45, { n: 10, turn: 18, r: 1 }));

    person(k, 'w', POSE, { ...PLACE, skin: SKIN.warm, face: { mood: 'sleep' }, top: { color: 0xf1edf0, sleeves: 'none', neck: 'round' }, legs: { color: 0xf1edf0 }, hands: { R: 'open', L: 'open' } });
    // The near forearm and hand again as a figure of their own: so they are outlined against her neck and cheek.
    k.copy('near.fore', 'w.foreR.s', { parent: 'w.foreR', group: 'near' });
    k.copy('near.hand', 'w.handR.s', { parent: 'w.handR', group: 'near', scale: 0.88 });
    // Nightgown: long folds from the shoulders to the bed.
    k.clay('gown', { parent: 'w.body', group: 'w', res: 1.6, turn: 0.42 }, (c) => c.sheet(facet((u, v) => {
      const i = Math.round(u * 26) % 26, a = (u * 2 + 0.03) * Math.PI, j = Math.round(v * 5), R = [[36, 4.6, 5.2], [32.4, 10.6, 8.2], [26, 11.8, 9.8], [13, 11.4, 9.8], [0, 12, 10], [-13, 13, 11.2]][j], f = 1 + (i & 1 ? 1 : -1) * [0, 0.04, 0.09, 0.13, 0.15, 0.15][j] * (0.8 + 0.5 * Math.sin(i * 2.3)), z = Math.cos(a) * R[2] * f - [0.6, 1.6, 1.4, 0.6, 0.2, -0.4][j];
      return [Math.sin(a) * R[1] * f, R[0] + (j > 3 ? z * 0.4 * (j - 3) * 0.5 : 0), z];
    }, 26, 5), 1.2, (u, v, side) => (side > 0 ? 0x8f86a4 : crease(u * 26, v) ? 0x6d6288 : 0xf4f1f3)));
    for (const s of ['R', 'L'] as const) {
      // A wide sleeve that hangs open from the lifted arm.
      const A = spot(POSE, PLACE, `arm${s}`), B = spot(POSE, PLACE, `fore${s}`), D = [0, 1, 2].map((q) => (B[q] - A[q]) / 2.3);
      k.pivot(`sl${s}`, level('w', POSE, PLACE, `arm${s}`, [0, 0, 0]));
      k.clay(`sleeve${s}`, { parent: `sl${s}`, group: `sl${s}`, res: 1.6, turn: 0.4 }, (c) => c.sheet(facet((u, v) => {
        const i = Math.round(u * 18) % 18, j = Math.round(v * 4), a = -u * Math.PI * 2, [y, w, d] = [[4, 2.6, 2.4], [1.8, 5.2, 4.8], [-4, 5.8, 5.4], [-9.5, 6.2, 5.8], [s === 'R' ? -14 : -9, 6.4, 6.2]][j], f = 1 + (i & 1 ? 1 : -1) * [0, 0.04, 0.1, 0.15, 0.18][j], lean = Math.min(1, Math.max(0, -y / 15));
        return [D[0] * 0.26 * lean + Math.cos(a) * w * f * (s === 'R' ? 1 : 0.75), y - Math.cos(a) * 1.6 * lean - 0.8 * Math.sin(i * 2.7) * lean, D[2] * 0.8 * lean + Math.sin(a) * d * f + (s === 'R' ? 1 : -1)];
      }, 18, 4), 1.1, (u, v, side) => (side > 0 ? 0x5a5078 : crease(u * 18 + 7, v) ? 0x6d6288 : 0xf4f1f3)));
    }
    k.clay('hair', { parent: 'w.skull', group: 'hair', res: 2.8, soft: 0.5, turn: 0.2 }, (c) => {
      c.ball(0, 10.8, -1.6, [6.1, 8.2, 7.2], 0x5c4a30);
      for (let i = 0; i < 17; i++) {
        const a = i * 2.4 + 0.4, l = 0.85 + 0.22 * Math.sin(i * 1.7), X = Math.sin(a), Z = Math.cos(a), low = Z > 0.55 ? 12.4 : 3 + 3 * Math.sin(i * 2.9);
        c.tube([[X * 1.2, 18.4, -3 + Z * 1.4], [X * 4.6 + Z, 16.8, -1.6 + Z * 5.2], [X * 6.2 + Z, 11.6, -1.6 + Z * 7], [(X * 6.4 + Z * 1.6) * l, low + 1.6, (-1.6 + Z * 7.4) * l]], [1.2, 2, 2.1, 0.3], i % 3 ? 0x6b5636 : 0x8f7548, 0.6);
      }
    });

    // Quilt, in two halves so its drawing stays crisp.
    for (const [n, i0, w, res] of [['q0', 0, 7, 1.5], ['q1', 7, 7, 0.9]] as const) k.clay(n, { group: 'quilt', res, turn: 0.15 }, (c) => c.sheet(facet((u, v) => seam(i0 + Math.round(u * w), Math.round(v * 11)), w, 11), 1.6, (u, v, side) => (side > 0 ? 0x5a5078 : patch(i0 + u * w, v * 11))));
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    // She rocks forward on a sob, her shoulders shake, and she sinks back into stillness.
    const [bow, sob] = keys(t, [[0, 0, 0], [0.26, 0, 0], [0.36, 1, 1], [0.6, 1, 1], [0.74, 0.3, 0], [0.86, 0, 0]]);
    r.turn('w.body', 5 * bow + 0.9 * sob * Math.sin(t * DRAWINGS * 1.5708) + 0.8 * wave(t, 2), 0, 0.5 * sob * wave(t, 20));
    r.scale('w.handR', 1.3); r.scale('w.handL', 1.3);
    r.show('w.foreR.s', false); r.show('w.handR.s', false);
    // A cold gleam runs along the blades, one after another.
    SWORDS.forEach((_, i) => { const u = ((time * 1 - 0.05 - i * 0.045) % 1 + 1) % 1 / 0.2; r.show(`s${i}.glint`, u < 1); r.move(`s${i}.glint`, 0, Math.min(1, u) * 176 + 14); });
    r.camera(4 * wave(time, 1), 2 * wave(time, 1, 0.3), -16 * bow);
  },
  audio: { root: 'C2', scale: 'phrygian', space: 0.5, layers: [{ type: 'heartbeat', gain: 0.4, rate: 0.9 }, { type: 'clock', gain: 0.25 }, { type: 'drone', gain: 0.25, tone: 0.2 }, { type: 'night', gain: 0.12 }], events: [{ type: 'sigh', gain: 0.2, every: 10 }, { type: 'swordRing', gain: 0.1, every: 13 }] },
});
