/**
 * XIV Temperance. An angel pours the same water from cup to cup for ever, one foot on land and one in the
 * pool. Kept from Smith's card: red wings, sun disc on the brow and rays round the head, white robe with the
 * triangle in its square, irises, the path between two blue peaks to a crown of light.
 */
import { hash, noise } from '../../engine/color';
import type { P2, V3 } from '../../engine/clay';
import { defineScene, held, keys, wave } from '../../engine/kit';
import { boulders, hills, ridge, turf, tuft, winding, withPath } from '../../models/nature';
import { idle, person, POSES, reach, SKIN, spot, strike, type Place, type Pose } from '../../models/people';
import { cup } from '../../models/regalia';
import { beatWings, wings } from '../../models/wings';

const LOOP = 8, DRAWINGS = 64, WATER = 26, DROPS = 13, GLINTS = 4, H = 23.5;
const PLACE: Place = { at: [-4, 40, 0], scale: 2.24, sex: 'woman' };
const LOW: V3 = [0.80, 0.57, 0.18], HIGH: V3 = [-0.93, 0.32, 0.2];
/** `up`: how far she lifts the upper cup away from the lower one. */
const pour = (up: number, breath: number): Pose => {
  let p: Pose = { ...POSES.stand, body: [2 + breath * 0.8, 0, -1.5 * up], head: [9 - 3 * up, -6, 2] };
  p = { ...reach(p, PLACE, 'footR', [-7, 36, 22], { bend: [-0.2, 0.2, 1] }), footR: [14, 0, 0] };
  p = { ...reach(p, PLACE, 'footL', [38, 49, -4], { bend: [0.5, 0.2, 1] }), footL: [0, 24, 0] };
  p = reach(p, PLACE, 'handR', [-38 - 3 * up, 179 - 8 * up + breath, 46], { grip: LOW, bend: [-0.8, -0.5, -0.4] });
  return reach(p, PLACE, 'handL', [37 + 7 * up, 212 + 30 * up + breath, 46], { grip: HIGH, bend: [0.9, -0.3, -0.3] });
};
const POSE = pour(0, 0);
/** Where the water leaves one cup and enters the other. */
const lips = (p: Pose): [V3, V3] => { const a = spot(p, PLACE, 'handL', [0, -4.6, 0]), b = spot(p, PLACE, 'handR', [0, -4.6, 0]), f = H * 0.44 * 2.24; return [[a[0] + HIGH[0] * f, a[1] + HIGH[1] * f - 3, a[2] + HIGH[2] * f + 2], [b[0] + LOW[0] * f, b[1] + LOW[1] * f, b[2] + LOW[2] * f + 2]]; };

const shore = (x: number) => -112 + 118 / (1 + Math.exp((26 - x) / 9)) + 26 / (1 + Math.exp((150 - x) / 30)) + 7 * Math.sin(x / 27);
const land = (x: number, z: number) => { const d = shore(x) - z; return WATER - 9 + 21 * Math.min(1, Math.max(0, (d + 9) / 24)) + 5 * noise(x / 60, z / 50) * Math.min(1, Math.max(0, d / 60)); };
const PATH = winding([[-150, -90, 17], [-108, -150, 15], [-60, -250, 12], [-96, -390, 11], [-150, -560, 9], [-150, -820, 7]]);
const GRASS = turf([0x7f9e52, 0x9db35e, 0x67894a], { size: 90, marks: 0.16, mark: 0x4c6a40 });

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(2);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xe9e2da], [0, 0xe2d8d4], [0.25, 0xcfc6cb], [0.6, 0xa9a7bd], [1, 0x8288ab]] });
    k.light({ dir: [-0.5, 0.6, 0.65], tones: 'day', ink: 0.55, area: { r: 210, at: [0, 150, 0] }, fog: { color: 0xe2d8d4, near: 700, far: 2600, max: 0.55 } });
    k.world({ eye: [-30, 150, 540], at: [-2, 178, 0], fit: [250, 366], yaw: 40, pitch: [-10, 36] });

    // Pool and bank.
    k.water({ y: WATER, rect: [-900, -260, 900, 700], colors: [0x4a9fc6, 0x7cc0d8, 0xe9f5ef], scale: 5, swell: 0.8, shine: 0.22, ripples: [[-6, 26]] });
    k.land({ rect: [-700, -420, 700, 130], cell: 7, height: land, color: withPath((x, z, h) => (h < WATER + 5 ? 0xa98e68 : GRASS(x, z, h)), PATH, 0xd9b978, 0xa5834f) });
    hills(k, { at: [0, 36, -560], w: 2400, d: 360, h: 84, seed: 4, size: 260, paint: withPath(turf([0x86a358, 0xa3b867, 0x6c8c4e], { size: 150 }), PATH, 0xd9b978, 0xa5834f), top: (u) => 0.45 + 0.55 * Math.abs(u - 0.44) * 2.2 });
    ridge(k, 'peaks', { at: [-160, 20, -860], w: 330, h: 98, d: 70, peaks: 2, seed: 3, colors: [0x6fb4d8, 0x4a8ab8], top: () => 1 });
    ridge(k, 'far0', { at: [430, 10, -980], w: 760, h: 96, d: 90, peaks: 5, seed: 6, colors: [0x86bcd8, 0x679fc4] }); ridge(k, 'far1', { at: [-760, 10, -980], w: 800, h: 110, d: 90, peaks: 5, seed: 9, colors: [0x86bcd8, 0x679fc4] });

    // The crown of light at the end of the road.
    k.clay('dawn', { at: [-166, 112, -900], ink: false, shadow: false, res: 0.8 }, (c) => c.glow(6, () => { c.shape([-34, -22, -2, 34, 22, 2], (x, y, z) => Math.max((Math.hypot(x / 32, y / 19) - 1) * 19, Math.abs(z) - 1.6), 0xfae36e); }));
    for (const j of [0, 1]) k.clay(`beam${j}`, { at: [-166, 112, -903], ink: false, shadow: false, res: 0.8 }, (c) => c.glow(3, () => { for (let i = 0; i < 14; i++) c.at([0, 0, 0], [0, 0, (i + j / 2) * (360 / 14)], () => c.prism([[-1.7, 38], [1.7, 38], [0.9, j ? 62 : 74], [-0.9, j ? 62 : 74]], 'z', -1, 1, 0xd9a83a)); }));

    // Irises.
    const bed = (name: string, seed: number, n: number) => k.clay(name, { group: name, res: 0.9, turn: 0.35, back: false, shade: 0.5, wave: { from: [0, 10, 0], along: [0, 110, 0], amp: [4, 0, 2], cycles: 2, waves: 0.4, phase: seed * 0.21 } }, (c) => {
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1) - 0.5) * 92 + 6 * (hash(i, seed) - 0.5), z = (hash(i, seed + 1) - 0.5) * 34, h = 66 + 52 * hash(i, seed + 2), w = 3.4 + 1.8 * hash(i, seed + 3), b = (hash(i, seed + 4) - 0.5) * 22;
        c.at([x, 0, z], [0, (hash(i, seed + 5) - 0.5) * 50, 0], () => c.prism([[-w * 0.7, 0], [b * 0.35 - w, h * 0.5], [b * 0.75 - w * 0.7, h * 0.8], [b, h], [b * 0.7 + w * 0.6, h * 0.76], [b * 0.35 + w, h * 0.46], [w * 0.7, 0]], 'z', -0.7, 0.7, [0x4f8a4f, 0x6fa653, 0x3d7350][i % 3]));
      }
    });
    bed('i0', 1, 17); k.data.nodes[k.data.nodes.length - 1].at = [74, 30, -58];
    bed('i1', 2, 15); k.data.nodes[k.data.nodes.length - 1].at = [150, 30, -88];
    k.copy('i2', 'i0', { at: [236, 30, -62], scale: 0.92 }); k.copy('i3', 'i1', { at: [330, 30, -70] }); k.copy('i4', 'i0', { at: [-330, 30, -170] });
    const iris = (name: string, at: V3, s: number, stem: number) => { k.pivot(name, { at, scale: s }); k.clay(`${name}.f`, { parent: name, group: name, res: 1.6, turn: 0.3, shade: 0.4 }, (c) => {
      const Y = 0xf6d64c, D = 0xc9862e;
      c.limb([0, -stem, 0], [0, -3, 0], 1.4, 1.2, 0x5f9a50);
      for (const a of [-62, 0, 62]) c.at([0, 0, 1], [a ? 0 : -16, 0, a ? a * 1.9 : 180], () => { c.prism([[-1.4, 1], [-5.4, 8], [-3.6, 14], [0, 15.4], [3.6, 14], [5.4, 8], [1.4, 1]], 'z', -0.8, 0.8, Y); c.tint(() => c.prism([[-1, 2], [0, 9], [1, 2]], 'z', 0, 2, D)); });
      for (const [a, z] of [[-20, 0], [20, 0.6], [0, -2]]) c.at([0, 0, z], [0, 0, a], () => c.prism([[-1.4, 0], [-4.4, 7], [-1.8, 14], [1.4, 14.6], [4.4, 7], [1.4, 0]], 'z', -0.8, 0.8, 0xfae682));
    }); };
    iris('f0', [71, 139, -30], 0.92, 92); iris('f1', [53, 104, -22], 0.8, 66); iris('f2', [168, 134, -52], 0.92, 92);
    boulders(k, 's0', { at: [-62, WATER - 3, -106], w: 34, h: 15, n: 3, seed: 2, colors: [0xb39c86, 0x6d5a5e] }); boulders(k, 's1', { at: [66, WATER + 2, -4], w: 30, h: 15, n: 2, seed: 5, colors: [0xb8a27c, 0x6d5a5e] }); boulders(k, 's2', { at: [190, WATER - 2, 20], w: 46, h: 20, n: 3, seed: 8, colors: [0xb39c86, 0x6d5a5e] }); boulders(k, 's3', { at: [-260, WATER - 3, -84], w: 60, h: 26, n: 3, seed: 11, colors: [0xb39c86, 0x6d5a5e] });
    for (const [i, [x, z, h]] of [[88, 2, 1], [104, 14, 1.3], [128, 8, 1.1], [-130, -128, 1.4], [-20, -132, 1.1], [16, -108, 1.2]].entries()) tuft(k, `g${i}`, { at: [x, land(x, z) - 1, z], scale: h, color: 0x5d8a48, flip: i % 2 > 0 });

    person(k, 'a', POSE, {
      ...PLACE, age: 'young', skin: SKIN.warm, face: { mood: 'sleep' }, hair: { style: 'curls', color: 0xf0cb48 },
      top: { color: 0xf3efec, sleeves: 'wide', drop: 0.35, cuff: SKIN.warm, neck: 'round' }, skirt: { color: 0xf3efec, len: 48, flare: 0.95, folds: 11, sway: [1.6, 0, 1.2], paint: (u) => (Math.floor(u * 22 + 0.5) % 2 ? 0xf6f2ef : 0xdcd3dc) },
      legs: { shoe: 'bare' }, hands: { L: 'fist', R: 'fist' },
    });
    wings(k, 'w', { parent: 'a.body', at: [0, 27, -7.5], span: 236, fold: 0.42, colors: 'red', group: 'w' });
    // On her breast the triangle of fire within the square of earth; over it, the Name.
    k.clay('seal', { parent: 'a.body', at: [0, 17.6, 9.4], rot: [-7, 0, 0], group: 'seal', res: 2.4 }, (c) => { c.box(0, 0, 0, 9.4, 9.4, 1.8, 0, 0xfdfaf2); c.prism([[-3.4, -3], [0, 3.4], [3.4, -3]], 'z', 0.4, 1.8, 0xee8434); });
    k.clay('sun', { parent: 'a.skull', at: [0, 14.8, 8.2], rot: [-14, 0, 0], group: 'a', res: 2.4 }, (c) => c.glow(2, () => c.lathe(0, 0, 0, [[0, 0.8], [3.2, 0.8], [3.2, -0.8], [0, -0.8]], 0xffe98a)));
    k.clay('nimbus', { parent: 'a.skull', at: [0, 9, -10], group: 'nimbus', ink: false, res: 1.4, shadow: false }, (c) => c.glow(4, () => c.prism(Array.from({ length: 28 }, (_, i): P2 => { const a = (i / 28) * Math.PI * 2; return [Math.cos(a) * 13.4, Math.sin(a) * 13.4]; }), 'z', -0.6, 0.6, 0xfbf3da)));
    for (const j of [0, 1]) k.clay(`ray${j}`, { parent: 'nimbus', group: 'nimbus', ink: false, res: 1.8, shadow: false }, (c) => c.glow(2, () => { for (let i = 0; i < 16; i++) c.at([0, 0, 0], [0, 0, (i + j / 2) * 22.5], () => c.prism([[-0.75, 14.6], [0.75, 14.6], [0.45, j ? 18.6 : 22.6], [-0.45, j ? 18.6 : 22.6]], 'z', -0.5, 0.5, 0xd79a32)); }));

    for (const [n, side] of [['L', 158], ['R', 22]] as const) { k.pivot(`grip${n}`, { parent: `a.hand${n}`, at: [0, -4.6, 0], rot: [90, 0, 0] }); cup(k, `cup${n}`, { parent: `grip${n}`, rot: [0, side, 0], h: H, wide: 1.25, water: n === 'R' ? 0.8 : 0.5, group: `cup${n}`, pop: true }); }
    // The water: a chain of drops that overlap into one ribbon, and light running down it.
    k.clay('d0', { group: 'stream', res: 1.6, pop: true, shade: 0.6 }, (c) => c.plate([[-8.5, 1.2, 1.2], [-4, 2.9, 2.2], [4, 2.9, 2.2], [8.5, 1.2, 1.2]], 0x4aa3d8, { n: 6 }));
    for (let i = 1; i < DROPS; i++) k.copy(`d${i}`, 'd0', { group: 'stream', pop: true });
    k.clay('l0', { group: 'stream', res: 2, pop: true, shadow: false }, (c) => c.glow(1, () => c.plate([[-6, 0.4, 0.5], [0, 1.2, 0.8], [6, 0.4, 0.5]], 0xd9f1f6, { n: 4 })));
    for (let i = 1; i < GLINTS; i++) k.copy(`l${i}`, 'l0', { group: 'stream', pop: true });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), breath = wave(t, 2);
    // She draws the cups apart till the water sings between them, and lets them come together.
    const [up] = keys(t, [[0, 0], [0.3, 0], [0.46, 1.06], [0.52, 1], [0.72, 1], [0.88, 0]]), now = pour(up, breath), [A, B] = lips(now), sag = 3 + 6 * up;
    idle(r, 'a', t, { calm: 0.6, mood: 'sleep' }); strike(r, 'a', POSE, now); beatWings(r, 'w', t, { beats: 2, amp: 3 });
    /** A ribbon that waves as it falls; u 0 at the upper lip. */
    const at = (u: number): V3 => { const s = 3.4 * Math.sin(6.2832 * (u * 2 - 6 * t)) * Math.sin(Math.PI * u), dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy); return [A[0] + dx * u - (dy / l) * s, A[1] + dy * u + (dx / l) * s + sag * 4 * u * (1 - u), A[2] + (B[2] - A[2]) * u]; };
    const lay = (n: string, u: number, z: number) => { const p = at(u), q = at(u + 0.02), o = at(u - 0.02); r.move(n, p[0], p[1], p[2] + z); r.turn(n, 0, 0, (Math.atan2(q[1] - o[1], q[0] - o[0]) * 180) / Math.PI - 90); };
    for (let i = 0; i < DROPS; i++) lay(`d${i}`, (i + 0.3) / (DROPS - 0.4), 0);
    for (let i = 0; i < GLINTS; i++) lay(`l${i}`, 0.05 + 0.9 * ((i / GLINTS + 6 * t) % 1), 2.4);
    r.scale('beam0', 1 + 0.06 * wave(t, 3)); r.scale('beam1', 1 - 0.06 * wave(t, 3)); r.scale('ray0', 1 + 0.03 * breath); r.scale('ray1', 1 - 0.03 * breath);
    for (let i = 0; i < 3; i++) r.turn(`f${i}`, 0, 0, 2 * wave(t, 2, 0.2 + i * 0.3));
    r.camera(4 * wave(time, 1), 2 * wave(time, 1, 0.3), 0);
  },
  audio: { root: 'F4', scale: 'pentatonic', space: 0.55, layers: [{ type: 'stream', gain: 0.5 }, { type: 'harp', gain: 0.26 }, { type: 'birdsong', gain: 0.16 }], events: [{ type: 'chime', gain: 0.36, every: 8 }, { type: 'splash', gain: 0.08, every: 7 }] },
});
