/**
 * III The Empress. The wheat rolls toward her in long waves; she lifts her hand from her knee, and a butterfly comes down to it.
 * Kept from Smith's card: twelve stars over a laurel wreath, the globe sceptre beside her face, pearls and gold at her
 * neck, pomegranates on the white gown, red cushions and cloth, the heart with the sign of Venus, dark firs, the round
 * tree, a stream that falls into a pool, ripe wheat, a yellow sky.
 */
import { facet, type Clay, type V3 } from '../../engine/clay';
import { hash, noise } from '../../engine/color';
import { bump, defineScene, ease, held, keys, onCard, wave } from '../../engine/kit';
import { crown, glimmer } from '../../models/crowns';
import { butterflies } from '../../models/creatures';
import { boulders, cloud, ridge, riverbed, tuft, turf, winding } from '../../models/nature';
import { blend, idle, level, person, POSES, reach, spot, strike, type Place, type Pose } from '../../models/people';
import { cypress, roundTree, wheat } from '../../models/plants';
import { empressCouch } from '../../models/thrones';
import { sceptre } from '../../models/trappings';
import { pour, stream } from '../../models/weather';

const LOOP = 12, DRAWINGS = 96, H = 341, TILT = 4, BIG = 2.5;
const on = (x: number, y: number, z: number): V3 => onCard(x, y, z, H, TILT);
const FLOOR = on(0, 50, 24)[1], GOWN = 0xf5efe6;

const COUCH: V3 = [-16, FLOOR, -44], PLACE: Place = { at: [COUCH[0] + 5 * BIG, FLOOR + 45 * BIG, COUCH[2] - 5 * BIG], rot: [0, 16, 0], scale: BIG, seated: true, sex: 'woman' };
/** `lift`: her hand comes up off her knee, open, and she looks to it. */
const sit = (lift: number): Pose => {
  const p: Pose = { ...POSES.sit, body: [-7, -12, 8], head: [4 + 4 * lift, -4 + 26 * lift, -5 - 4 * lift], legL: [-82, 0, 14], shinL: [76, 0, -8], legR: [-84, 0, -4], shinR: [80, 0, 0] }, R = on(-41, 258, -30), L = on(66, 169, 14), up = on(70, 208, 20);
  const mix3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  return reach(reach(p, PLACE, 'handR', R, { grip: [-0.16, 1, 0.05], bend: [-1, -0.9, 0.3] }), PLACE, 'handL', mix3(L, up, lift), { bend: [1, -0.6, -0.2] });
};
const POSE = sit(0), LIFTED = sit(1), PERCH = spot(LIFTED, PLACE, 'handL', [0, -9.5, 2.5]);

/** Pomegranates strewn over white, in units of the cloth: red fruit split open, green behind. */
const fruit = (x: number, y: number): number => {
  const S = 9.4, row = Math.floor(y / S), X = x / S + (row & 1 ? 0.5 : 0), col = Math.floor(X), a = (X - col - 0.5) * S + (hash(col, row, 3) - 0.5) * 2, b = (y / S - row - 0.5) * S + (hash(col, row, 5) - 0.5) * 2, tilt = (hash(col, row, 7) - 0.5) * 2, A = a * Math.cos(tilt) + b * Math.sin(tilt), B = b * Math.cos(tilt) - a * Math.sin(tilt);
  if (Math.hypot(A, B) < 2.5) return Math.hypot(A * 1.7, B) < 1.5 ? 0xf0a05c : 0xc42f38;
  if (Math.hypot(A + 1.5, B + 1.3) < 2.7) return 0x4f8450;
  return B > 2 && B < 4.2 && Math.abs(A) < 0.5 + (B - 2) * 0.35 ? 0xc42f38 : GOWN;
};
/** The same on her lap. The cloth hangs from eleven threads, close together inside the knees and wide apart over them: how far each lies from the middle at waist, hip, knee, bend and floor, so that every fruit keeps its shape. */
const THREADS = [[0, 1.8, 3.7, 5.9, 8.2, 11.1], [0, 2.5, 5.2, 8.1, 13, 18.1], [0, 5.4, 11, 12.5, 23.8, 33.2], [0, 5.8, 11.8, 13.5, 24.9, 34.5], [0, 7.3, 15.8, 21.1, 27.1, 39]], DOWN = [0, 3, 30, 36.5, 69];
const onLap = (u: number, v: number): number => {
  const j = Math.min(3, Math.floor(v * 4)), t = v * 4 - j, e = Math.abs(u - 0.5) * 10, i = Math.min(4, Math.floor(e)), out = (r: readonly number[]) => r[i] + (r[i + 1] - r[i]) * (e - i), a = out(THREADS[j]), b = out(THREADS[j + 1]);
  // None in the crease under her blouse: seen so flat they are only streaks.
  const y = DOWN[j] + (DOWN[j + 1] - DOWN[j]) * t; return y < 9.4 ? GOWN : fruit((u < 0.5 ? -1 : 1) * (a + (b - a) * t) + 90, y);
};

const height = (x: number, z: number): number => {
  // The field in front, her garden behind it, and a rise with the wood on it, which the stream comes down from.
  const rise = ease(Math.max(0, Math.min(1, (-104 - z + 16 * Math.sin(x / 46)) / 92))), side = ease(Math.max(0, Math.min(1, (Math.abs(x) - 260) / 300)));
  return (z < 24 ? 30 : 30 * (1 - ease(Math.min(1, (z - 24) / 60)))) + rise * Math.max(z < -150 && x > 60 && x < 450 ? 131 : 0, (128 + 12 * Math.sin(x / 120 + 1) + 14 * noise(x / 90, z / 90)) * (1 - 0.5 * side));
};
const TOPS = 158, RIVER = winding([[360, -460, 20], [250, -360, 16], [130, -330, 13], [104, -270, 11], [152, -222, 11], [122, -176, 9], [116, -140, 9]]);
const POOL = winding([[110, -100, 26], [160, -78, 22], [250, -74, 18], [380, -50, 18], [640, -90, 20]]);
const bed = riverbed(riverbed(height, RIVER, TOPS, { depth: 6, bank: 12 }), POOL, 26, { depth: 6, bank: 12 });

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.2, 0xf9ec9c], [0.04, 0xf9e88a], [0.24, 0xf7df5e], [0.6, 0xf2d146], [1, 0xe8bb3a]] });
    k.light({ dir: [-0.4, 0.62, 0.68], tones: 'day', ink: 0.6, area: { r: 210, at: [0, 130, 0] }, fog: { color: 0xf3e48c, near: 760, far: 2600, max: 0.6 } });
    k.world({ eye: [-10, 128, 550], at: [0, 172, 0], fit: [262, 350], yaw: 40, pitch: [-6, 36] });

    const grass = turf([0x9db24e, 0x7f9a44, 0x647f42], { size: 46 });
    k.land({ rect: [-1100, -900, 1100, 560], cell: 20, height: bed, color: (x, z, h) => (z > 30 && z < 330 && h < 28 ? 0x9a5c34 : z >= 330 ? turf([0xd9ae4a, 0xc99a3e, 0xb58438], { size: 50 })(x, z, h) : grass(x, z, h)) });
    const WATER: [number, number, number] = [0x4f9fc4, 0x86c6da, 0xf0f8f4];
    // A sheet of water stands out of any ground that falls away, so it stops where the rise is still level; from there the stream itself runs to the edge.
    k.water({ y: TOPS, rect: [70, -500, 420, -204], colors: WATER, scale: 4, flow: [-0.6, 1] }); k.water({ y: 26, rect: [70, -146, 700, 0], colors: WATER, scale: 4, flow: [1, 0.2], ripples: [[111, -92]] });
    stream(k, 'fall', [[156, TOPS - 6, -226], [139, TOPS - 2, -202], [123, TOPS - 1, -176], [117, TOPS + 1, -152], [114, TOPS - 4, -130], [112, TOPS - 50, -112], [111, 26, -104]], { w: 19, end: 24, splash: 16, colors: [0x5fabcc, 0xd4f0f4, 0x3f86ae, 0xf4fbfa] });
    for (const [i, [x, z, w, h]] of [[82, -126, 34, 118], [148, -130, 40, 112], [70, -92, 22, 18], [156, -108, 30, 22], [200, -140, 60, 84]].entries()) boulders(k, `rock${i}`, { at: [x, 22, z], w, h, d: w * 0.8, n: 3, seed: 3 + i, colors: [0xa89a9e, 0x6f6070] });

    // The wood: dark firs, and one round tree in front of them.
    cypress(k, 'fir0', { at: [-98, height(-98, -230) - 4, -230], h: 172, w: 54, kind: 'fir', seed: 2, greens: [0x5c8650, 0x3a6448, 0x274a40, 0x1a2f34] }); cypress(k, 'fir1', { at: [96, height(96, -290) - 4, -290], h: 206, w: 58, kind: 'fir', seed: 6, greens: [0x5c8650, 0x3a6448, 0x274a40, 0x1a2f34] });
    for (const [i, [x, z, s, of]] of [[-142, -250, 1.08, 0], [-66, -300, 0.72, 1], [-176, -300, 1.05, 1], [52, -270, 0.72, 0], [142, -300, 1.04, 1], [178, -250, 0.98, 0], [-116, -330, 0.98, 1], [120, -262, 0.84, 0], [44, -340, 0.62, 1], [-240, -270, 1.1, 0], [-300, -330, 1.15, 1], [-370, -250, 1, 0], [262, -300, 1.12, 1], [330, -250, 1, 0], [410, -330, 1.15, 1], [-470, -330, 1.1, 1], [500, -270, 1.05, 0], [-580, -260, 1, 0], [600, -340, 1.1, 1]].entries()) k.again(`wood${i}`, `fir${of}`, { at: [x, bed(x, z) - 6, z], scale: s });
    roundTree(k, 'tree', { at: [76, height(76, -178) - 5, -178], h: 112, w: 58, seed: 4, greens: [0xb9bd62, 0x8f9c4c, 0x6a7c42, 0x3a4a34] }); k.again('tree1', 'tree', { at: [-230, height(-230, -180) - 5, -180], scale: 1.05 });
    ridge(k, 'far', { at: [0, 60, -860], w: 2400, h: 120, d: 100, kind: 'fells', peaks: 9, seed: 4, colors: [0xb9bd74, 0x9aa866] });

    for (const [i, [x, y, z, w]] of [[-190, 420, -800, 520], [260, 540, -820, 620], [-60, 700, -840, 560], [620, 330, -800, 480], [-720, 560, -820, 560]].entries()) cloud(k, `wisp${i}`, { at: [x, y, z], w, h: w * 0.11, res: 0.16, kind: 'wisp', seed: 3 + i, flip: i % 2 > 0, colors: [0xfbf0ac, 0xf7e48a, 0xf4dc70] });

    // Her seat on its stone, and the Empress.
    k.clay('slab', { at: [10, 0, -40], group: 'slab', res: 0.7, soft: 0.4 }, (c) => { c.plate([[14, 150, 76], [FLOOR - 4, 150, 76], [FLOOR, 146, 72]], (x, y, z) => (y > FLOOR - 1 ? (noise(x / 7, z / 5) > 0.78 ? 0xa598a0 : 0xc4b8b8) : y < FLOOR - 7 && Math.abs(noise(x / 16, y / 3) - 0.5) < 0.05 ? 0x7d6c7c : 0xb0a2a8), { n: 14, turn: 12 }); });
    empressCouch(k, 'couch', { at: COUCH, scale: BIG });
    person(k, 'e', POSE, {
      ...PLACE, skin: 0xf2b88a, face: { mood: 'calm', brow: 0xa8702c, lips: 0xc24a44, gaze: true }, hair: { style: 'long', color: 0xe6a63c },
      top: { color: GOWN, sleeves: 'wide', drop: 0.35, neck: 'round', lining: 0xc4b8c4, cuff: 0xe6dce2, paint: (x, y, z) => fruit(x + (z < 0 ? 40 : 0) + 60, y + 3), sleevePaint: (u, v) => (v > 0.93 ? 0xfffaf0 : v > 0.88 ? 0xb9adbd : fruit(u * 34 + 7, v * 27)) },
      skirt: { color: GOWN, len: 65, flare: 1, taut: 0.8, lining: 0xc4b8c4, paint: (u, v, side) => (side > 0 ? onLap(u, v) : 0xc4b8c4) }, hands: { L: 'open', R: 'fist' }, legs: { shoe: 'none' },
    });
    // The gown is cut wide: gathered under the collar, falling loose over the waist.
    k.clay('blouse', { parent: 'e.body', group: 'e', res: 2.1, turn: 0.3 }, (c) => c.sheet(facet((u, v) => {
      const i = Math.round(u * 26), a = ((i + 0.5) / 26) * Math.PI * 2, f = 1 + (i & 1 ? 0.07 : -0.05) * Math.min(1, v * 2.2), q = v < 0.3 ? v / 0.3 : 1, w = (v - 0.3) / 0.7;
      return [Math.sin(a) * f * (6.6 + 5.4 * q + (v > 0.3 ? 0.8 * Math.sin(Math.PI * w) : 0)), 33 - 5 * q - (v > 0.3 ? 25 * w : 0), 0.4 + Math.cos(a) * f * (6 + 3 * q + (v > 0.3 ? 1.2 * Math.sin(Math.PI * w) : 0))];
    }, 26, 5), 1, (u, v, side) => (side > 0 ? 0xc4b8c4 : fruit((u > 0.5 ? u - 1 : u) * 66 + 33, v * 32 + 4)))); // the pattern meets at her back, not in the middle of her breast
    // Loose waves over the straight fall of her hair, light where the sun is.
    k.clay('waves', { parent: 'e.skull', group: 'e.hair', res: 2.6, soft: 0.5, turn: 0.15 }, (c) => { for (const s of [1, -1]) for (const [x, z, len, w, light] of [[5.6, 5.2, 17, 1.7, 1], [7.6, 3, 24, 2.1, 0], [8.2, -0.6, 22, 2, 1], [7.4, -4, 26, 2.2, 0]] as const) {
      const p: V3[] = [[s * x * 0.55, 16.6, z * 0.8]]; for (let i = 0; i < 6; i++) p.push([s * (x + (i & 1 ? 1.5 : -0.5) * (0.5 + i * 0.16) + i * 0.35), 13 - (len * i) / 5, z + (i & 1 ? 0.7 : -0.3) + i * 0.35]);
      c.tube(p, [0.8, w * 0.8, w, w * 1.1, w, w * 0.8, 0.3], light ? 0xf4cc68 : 0xe6a63c);
    } });
    crown(k, 'crown', { parent: 'e.skull', kind: 'empress' });
    sceptre(k, 'rod', { ...level('e', POSE, PLACE, 'handR', [0, -4.6, 0], [0, 0, 8]), kind: 'globe', scale: 0.8, group: 'rod' });
    // Gold and pearls.
    k.clay('collar', { parent: 'e.body', group: 'collar', res: 2, soft: 0.4 }, (c: Clay) => {
      for (let i = 0; i < 11; i++) { const a = ((i - 5) / 11) * 4.2; c.ball(Math.sin(a) * 10.3, 31.4 - 1.6 * Math.cos(a), 0.6 + Math.cos(a) * 8.7, 1.75, 0xf0c244); c.ball(Math.sin(a) * 10.6, 31.4 - 1.6 * Math.cos(a), 0.6 + Math.cos(a) * 10, 0.7, 0xa86a2c); }
      for (let i = 0; i < 9; i++) { const a = ((i - 4) / 9) * 4; c.ball(Math.sin(a) * 6.4, 34.6 - 1.2 * Math.cos(a), Math.cos(a) * 6.4 + 0.8, 1.2, 0xfffaf0); }
    });

    // Ripe wheat, up to the edge of the stone and as far as one can look to either side.
    wheat(k, 'wheat', { at: [0, 14, 84], w: 216, d: 46, h: 46, rows: 5, seed: 3, ink: 'soft' });
    for (const [i, [x, y, z]] of [[-214, 14, 88], [214, 14, 88], [-424, 14, 84], [424, 14, 84], [-108, -3, 150], [108, -3, 150], [0, -5, 210], [-214, -5, 204], [214, -5, 204], [-108, -5, 268], [108, -5, 268]].entries()) k.again(`wheat${i}`, 'wheat', { at: [x, y, z], group: `wheat${i}` });
    for (let i = 0; i < 6; i++) tuft(k, `tuft${i}`, { at: [(i - 2.5) * 78 + 20 * hash(i, 1), bed((i - 2.5) * 78, -92), -92 - 14 * hash(i, 2)], h: 16, seed: i, color: 0x8ba24c });

    k.pivot('guest', { at: PERCH }); butterflies(k, 'fly', { parent: 'guest', n: 1, size: 15, colors: [0xf08a36, 0x5a2430] });
    butterflies(k, 'flies', { at: [-60, 96, 70], n: 4, spread: [200, 60, 60], size: 10 });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), [lift] = keys(t, [[0, 0], [0.2, 0], [0.32, 1.06], [0.37, 1], [0.66, 1], [0.8, 0]]);
    const far = ease(Math.max(0, Math.min(1, t < 0.5 ? (0.47 - t) / 0.4 : (t - 0.62) / 0.34)));
    idle(r, 'e', t, { calm: 0.8, gaze: lift > 0.25 ? 1 : 0 }); strike(r, 'e', POSE, blend(POSE, LIFTED, lift)); glimmer(r, 'crown', t, 6);
    // In from the right over the wheat, twice round her hand, and down; away again over her shoulder.
    const a = far * 9.4, out = t < 0.5 ? 1 : -1; r.move('guest', (150 * far * far * out) + 26 * far * Math.sin(a) * 2, 46 * far + 12 * Math.sin(a * 1.5) * far, 40 * far * Math.cos(a)); r.turn('guest', 0, 40 * Math.sin(a) * Math.min(1, far * 4), 0); r.show('guest', far < 0.985);
    const flap = far > 0.01 ? 38 * wave(t, 40) : 24 + 20 * wave(t, 10); r.turn('fly.0.r', -flap, 0, 0); r.turn('fly.0.l', flap, 0, 0);
    for (let i = 0; i < 4; i++) { const p = hash(i, 4), w = 34 * wave(t, 24 + i, p) * (0.5 + 0.5 * wave(t, 3, p)); r.turn(`flies.${i}.r`, -w, 0, 0); r.turn(`flies.${i}.l`, w, 0, 0); r.move(`flies.${i}`, 34 * wave(t, 1, p), 16 * wave(t, 2, p * 3), 20 * wave(t, 1, p + 0.25)); r.turn(`flies.${i}`, 0, 60 * wave(t, 1, p + 0.3), 0); }
    for (let i = 0; i < 5; i++) r.move(`wisp${i}`, 26 * wave(time, 1, i * 0.21), 0, 0);
    pour(r, 'fall', t, { beats: 14 });
    r.camera(5 * wave(time, 1), 3 * wave(time, 1, 0.25) + 5 * bump(t, 0.24, 0.8), 0);
  },
  audio: { root: 'F3', scale: 'major', space: 0.4, layers: [{ type: 'stream', gain: 0.45 }, { type: 'breeze', gain: 0.4 }, { type: 'birdsong', gain: 0.35 }, { type: 'harp', gain: 0.2 }, { type: 'bees', gain: 0.1 }], events: [{ type: 'dove', gain: 0.45, every: 13 }, { type: 'chime', gain: 0.16, at: 0.47 }] },
});
