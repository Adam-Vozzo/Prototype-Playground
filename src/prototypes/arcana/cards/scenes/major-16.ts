/**
 * XVI The Tower. The instant of the strike, stretched out: every bolt throws the crown and the two who lived
 * under it into the air again, and they fall, and fall. Kept from Smith's card: grey tower on a fluted crag,
 * golden crown tipped off, golden arrow of lightning, three burning windows, the man in blue with the red
 * cape, the crowned woman in blue, the falling yods, black sky.
 */
import { hash, noise } from '../../engine/color';
import type { P2, V3 } from '../../engine/clay';
import { bump, defineScene, held, saw, wave } from '../../engine/kit';
import { bolt, burn, flame, yod } from '../../models/fire';
import { cloud } from '../../models/nature';
import { lay, person, POSES, reach, SKIN, strike, type Place, type Pose } from '../../models/people';
import { courses } from '../../models/places';

const LOOP = 9, DRAWINGS = 90, STONE = 0xb9abb0, SHADE = 0x9a8a98, LINE = 0x7d6a80, HIT = 0.06;
/** How far each falls between two strikes: up fast, down ever faster, as drawn at t = 0. */
const flung = (t: number, high: number): number => { const u = (t - HIT + 1) % 1; return u < 0.09 ? high * Math.sin((u / 0.09) * Math.PI * 0.5) : high * (1 - ((u - 0.09) / 0.91) ** 2); };

const HE: Place = { at: [-32, 214, 26], rot: lay([-0.42, -0.86, 0.3], [0.8, -0.3, 0.5]), scale: 1.12 };
const SHE: Place = { at: [10, 199, 20], rot: lay([0.55, -0.83, 0.1], [0.05, 0.25, 1]), scale: 1.12, sex: 'woman' };
const he = (a: number): Pose => {
  let p: Pose = { ...POSES.stand, body: [-10, 0, 0], head: [-30, 52, -10] };
  p = reach(p, HE, 'handR', [-100 - 4 * a, 84 + 6 * a, 46], { bend: [-1, 0.6, -0.4] }); p = reach(p, HE, 'handL', [-60 + 5 * a, 78 - 5 * a, 34], { bend: [1, 0.3, -0.2] });
  p = reach(p, HE, 'footR', [-74 + 3 * a, 194 + 5 * a, 30], { bend: [1, 0, 0.3] }); p = reach(p, HE, 'footL', [-54 - 3 * a, 212 - 5 * a, 16], { bend: [1, 0, 0.3] });
  return { ...p, footR: [38, 0, 0], footL: [34, 0, 0] };
};
const she = (a: number): Pose => {
  let p: Pose = { ...POSES.stand, body: [-6, 0, 4], head: [-8, 10, -8 + 4 * a] };
  p = reach(p, SHE, 'handR', [94 + 4 * a, 80 + 6 * a, 34], { bend: [1, 0.2, 0.2] }); p = reach(p, SHE, 'handL', [50 - 3 * a, 74 - 5 * a, 36], { bend: [-1, 0.2, 0.2] });
  p = reach(p, SHE, 'footR', [15, 195 + 4 * a, 14], { bend: [0.5, 0.3, 1] }); p = reach(p, SHE, 'footL', [1, 184 - 4 * a, 24], { bend: [-0.3, 0.1, 1] });
  return { ...p, footR: [36, 0, 0], footL: [36, 0, 0] };
};
const HE0 = he(0), SHE0 = she(0);

/** Half the width of the tower at a height over its foot. */
const FOOT = 82, TOP = 268, half = (y: number) => 34 - 7.5 * (y / (TOP - FOOT)) - 2.4 * Math.min(1, Math.max(0, (y - 20) / 12));
const BOLT: P2[] = [[90, 352], [90, 297], [56, 330], [67, 282], [38, 304], [3, 275]];
const YODS: readonly P2[] = [[83, 284], [77, 271], [93, 268], [64, 259], [83, 253], [63, 245], [97, 242], [46, 239], [82, 238], [46, 225], [-73, 210], [-80, 205], [-90, 199], [-100, 196], [-95, 181], [-101, 175], [-102, 157], [-101, 142], [-98, 128], [-96, 113], [-99, 101], [-75, 82]];

/** Where shadows fall, drawn 400 towards the light: same shadows on tower and people, but none on the sea far below, where the edge of the area would cut them off dead straight. */
const SHADE_AT: V3 = [-168.6, 338.6, 321.2];

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(-1);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0x2b2338], [0, 0x2a2238], [0.2, 0x1b1629], [0.6, 0x120f1f], [1, 0x0c0a17]] });
    k.light({ dir: [-0.42, 0.42, 0.8], tones: [[0.30, 0.25, 0.42], [0.56, 0.48, 0.62], [1, 0.98, 0.98]], ink: 0.8, area: { r: 210, at: SHADE_AT }, fog: { color: 0x2a2238, near: 520, far: 1900, max: 0.85 } });
    k.world({ eye: [-46, 120, 540], at: [0, 186, 0], fit: [250, 350], yaw: 42, pitch: [-22, 34] });
    k.lamp({ at: [4, 286, -20], color: 0xffa84a, radius: 90, power: 0.6, flicker: 0.3 });

    // The tower, its corner toward us; the top burst open where the crown sat.
    k.clay('tower', { at: [0, FOOT, -52], rot: [0, -17, 0], res: 1.1, soft: 0.4 }, (c) => {
      const J = courses(23, 11, 4, 0.16), H = TOP - FOOT, rim = (x: number, z: number) => { const a = Math.atan2(z, x); return H - 9 * Math.max(0, noise(a * 1.7 + 4, 2.2) * 2.2 - 0.7) - 3.4 * hash(Math.floor(a * 3.2), 7); };
      const crack = (x: number, y: number) => Math.abs(x - 17 - 3.2 * ((((y / 13) % 2) + 2) % 2 < 1 ? (y / 13) % 1 : 1 - ((y / 13) % 1)) + y * 0.03) < 0.75 && y > 12 && y < 74;
      c.shape([-36, -4, -36, 36, H, 36], (x, y, z) => Math.max(Math.abs(x) - half(y), Math.abs(z) - half(y), y - rim(x, z), -4 - y), (x, y, z) => {
        const front = z > half(y) - 1.6, u = front ? x : z;
        return front && crack(x, y) ? 0x4b3a55 : J(u + 200, y + 3) ? LINE : noise(x / 16 + 3, y / 34, z / 16) > 0.7 ? 0xa899a4 : STONE;
      });
      c.cut(() => {
        c.box(0, H, 0, 38, 44, 38, 0, 0x5a3040);
        for (const [x, y, w, h] of [[-3, 154, 15, 27], [-13, 109, 12, 25], [9, 109, 12, 25]]) c.box(x, y + h / 2, 28, w, h, 30, 0, 0x1d1424);
      });
      // Sills, and a lintel over each window.
      for (const [x, y, w] of [[-3, 154, 15], [-13, 109, 12], [9, 109, 12]]) { const z = half(y); c.box(x, y - 1.2, z, w + 5, 3, 3.4, 0.3, 0xcbbdc0); }
    });
    // Fire inside, behind the window frames.
    k.pivot('front', { at: [0, FOOT, -52], rot: [0, -17, 0] });
    const inside: readonly (readonly [string, number, number, number, number, number, number])[] = [['w0', -4, 154, 26, 34, 0.5, 0], ['w1', -13, 114, 29, 32, 0.25, 0.04], ['w2', 9, 116, 29, 36, 0.1, 0.08]];
    for (const [n, x, y, z, h, lean] of inside) flame(k, n, { parent: 'front', group: n, at: [x, y, z], h, w: h * 0.5, lean, colors: [0xcf2f2c, 0xf07a34, 0xffe3a0] });
    // The roof on fire.
    flame(k, 'f0', { parent: 'front', group: 'f0', at: [-5, 176, 6], h: 58, w: 38, lean: -0.35, colors: [0xcf2f2c, 0xf58a30, 0xfff0b8] });
    flame(k, 'f1', { parent: 'front', group: 'f1', at: [15, 176, 8], h: 38, w: 26, lean: 0.5 });
    flame(k, 'f2', { parent: 'front', group: 'f2', at: [-21, 178, 12], h: 34, w: 24, lean: -0.9 });
    flame(k, 'f3', { parent: 'front', group: 'f3', at: [4, 172, -12], h: 62, w: 44, lean: 0.2, like: 'f0' });
    k.trail({ from: [-2, 292, -78], velocity: [9, 24, -10], count: 16, life: 4.5, size: 17, colors: [0x4a3c52, 0x5a4a60, 0x3a3046], spread: [10, 4, 8], shade: 0.6 });

    // Stones thrown out with the blast, one of them alight.
    k.clay('s0', { res: 1.4, soft: 0.3 }, (c) => c.at([0, 0, 0], [20, 30, 10], () => c.box(0, 0, 0, 10, 7, 8, 0.4, STONE)));
    for (let i = 1; i < 7; i++) k.copy(`s${i}`, 's0', { group: `s${i}`, scale: 0.5 + 0.5 * hash(i, 5) });
    flame(k, 'ember', { at: [44, 262, -20], h: 32, w: 25, lean: 1.3, rot: [0, 0, -38], colors: [0xe2502a, 0xf9a834, 0xffe98a] });

    // The crown.
    k.pivot('crown', { at: [-49, 312, -22], rot: [16, -12, 34], scale: 1.32, pop: true });
    k.clay('crown.s', { parent: 'crown', group: 'crown', res: 1.7, soft: 0.4, turn: 0.3 }, (c) => {
      const G = 0xf6cf3e, D = 0xc98a2a, R = 16.5;
      c.lathe(0, 0, 0, [[R, -12], [R + 1.4, -12], [R + 1.4, -5], [R, -5]], (_x: number, y: number) => (y < -10.6 || y > -6.4 ? 0xfbe27a : G));
      for (let i = 0; i < 8; i++) c.at([0, -8.5, 0], [0, i * 45, 0], () => c.ball(0, 0, R + 1.4, 1.7, i % 2 ? 0x4aa0c8 : 0xc8323a));
      // Four hoops up to the ball, with leaves along them.
      for (let i = 0; i < 4; i++) c.at([0, 0, 0], [0, i * 45, 0], () => c.tube([[R + 0.4, -6, 0], [R + 1.6, 4, 0], [R * 0.72, 12.4, 0], [0, 14.6, 0], [-R * 0.72, 12.4, 0], [-R - 1.6, 4, 0], [-R - 0.4, -6, 0]], [1.9, 2.1, 1.8, 1.6, 1.8, 2.1, 1.9], G));
      for (let i = 0; i < 8; i++) c.at([0, 0, 0], [0, i * 45, 0], () => { for (const [z, y, a] of [[R + 2.4, 4, 78], [R * 0.76, 13, 34]]) c.at([0, y, z], [a, 0, 0], () => c.prism([[-2.2, 0], [0, 4.6], [2.2, 0]], 'z', -0.7, 0.7, 0xfbe27a)); });
      for (let i = 0; i < 8; i++) c.at([0, -5, 0], [0, i * 45 + 22.5, 0], () => c.at([0, 0, R + 0.7], [6, 0, 0], () => c.prism([[-3.6, 0], [-1.4, 3], [0, 8], [1.4, 3], [3.6, 0]], 'z', -0.8, 0.8, D)));
      c.ball(0, 17.6, 0, 3.4, 0xfbe27a);
      c.shape([-R, -11, -R, R, -9, R], (x, y, z) => Math.max(Math.hypot(x, z) - R, Math.abs(y + 10) - 0.8), 0x3a2230);
    });
    bolt(k, 'bolt', BOLT, { at: [0, 0, -20], w: 9.5, head: 21, pop: true });
    k.copy('bolt2', 'bolt', { at: [0, 0, -21], scale: 1, rot: [0, 0, 0] });

    // The two of them.
    person(k, 'm', HE0, { ...HE, skin: SKIN.warm, face: { mood: 'cry' }, hair: { style: 'short', color: 0x33211f }, top: { color: 0x4fa9d2, sleeves: 'wide', drop: 0.35, neck: 'high' }, skirt: { color: 0x4fa9d2, len: 24, flare: 0.5, folds: 7, sway: [2, 0, 2] }, legs: { color: 0xeadfe2, shoe: 'boot', shoeColor: 0xb8505a }, hands: { L: 'open', R: 'open' }, cloak: { color: 0xd8352f, len: 54, open: 190, folds: 6, flare: 1.7, collar: 0xd8352f, hem: [-10, -30] }, pop: true });
    person(k, 'w', SHE0, { ...SHE, skin: SKIN.fair, face: { mood: 'cry' }, hair: { style: 'curls', color: 0xe8b83c }, top: { color: 0x57b0d8, sleeves: 'wide', drop: 0.4, neck: 'round' }, skirt: { color: 0x57b0d8, len: 54, flare: 0.25, folds: 8, hem: [-5, 3], paint: (u, v) => { const i = Math.floor(u * 16 + 0.5) % 16, a = Math.abs(u * 16 - Math.round(u * 16)); return a < 0.13 + 0.1 * v && v > 0.12 + 0.3 * hash(i, 3) ? 0x3a7fb0 : 0x57b0d8; } }, legs: { color: SKIN.fair, shoe: 'shoe', shoeColor: 0xc8323a }, hands: { L: 'open', R: 'open' }, pop: true });
    for (const [n, amp, len] of [['m.cloak', 11, 60], ['w.skirt', 4, 56]] as const) { const d = k.data.nodes.find((q) => q.name === n)!, u = 1 / d.unit; d.wave = { from: [0, 20 * u, 0], along: [0, -len * u, 0], amp: [amp * 0.7 * u, 0, amp * u], cycles: 9, waves: 0.8 }; }
    k.clay('wcrown', { parent: 'w.skull', group: 'wcrown', res: 2.4, soft: 0.4 }, (c) => { c.lathe(0, 15.2, -1, [[6.6, 0], [7.8, 0], [8.2, 3], [7, 3]], 0xf6cf3e); for (let i = 0; i < 8; i++) c.at([0, 18, -1], [0, i * 45, 0], () => c.at([0, 0, 7.6], [10, 0, 0], () => c.prism([[-2.4, 0], [0, 6.6], [2.4, 0]], 'z', -0.7, 0.7, 0xfbe27a))); });

    // The crag: split flutes, as if the rock itself had been struck before.
    k.clay('crag', { at: [2, 0, -52], res: 0.5, soft: 0.3 }, (c) => {
      for (let i = 0; i < 60; i++) {
        const row = i % 3, u = ((i * 0.618) % 1) * 2 - 1, x = u * (38 + row * 20), z = 4 + row * 18 + (hash(i, 3) - 0.5) * 10 - 34 * u * u, r = Math.abs(u), h = row === 0 ? FOOT + 6 - 14 * r + 16 * hash(i, 5) : row === 1 ? FOOT + 2 - 42 * r + 18 * hash(i, 6) : FOOT - 6 - 58 * r + 24 * hash(i, 7), w = 4 + 5.5 * hash(i, 8), q = 6 + 7 * hash(i, 9), p = (hash(i, 10) - 0.5) * w;
        c.at([x, 0, z], [0, (hash(i, 11) - 0.5) * 60 + u * 22, 0], () => c.prism([[-w - u * 6 - 12, -210], [-w - 3, -40], [-w * 0.8, h - q], [p, h + 5], [w * 0.7, h - q * 0.6], [w + 3, -40], [w - u * 6 + 12, -210]], 'z', -10, 10, [STONE, SHADE, 0x7f93a8, 0x6d6480, 0x54506e][Math.floor(hash(i, 12) * 4.99)]));
      }
      c.box(0, FOOT - 38, 0, 80, 74, 72, 0, SHADE);
    });
    // Below the picture: the sea at the foot of the rock.
    k.water({ y: -150, rect: [-1100, -1300, 1100, 520], colors: [0x232a4a, 0x2f3a5e, 0x8f9cc0], scale: 11, swell: 5, shine: 0.3 });
    for (const [i, [x, z, h]] of [[-330, -560, 190], [390, -700, 240], [-640, -900, 300]].entries()) k.clay(`far${i}`, { at: [x, -150, z], res: 0.2, soft: 0.3, back: false, ink: 'soft' }, (c) => { for (let j = 0; j < 9; j++) { const u = j / 4 - 1, H = h * (1 - 0.6 * Math.abs(u)) * (0.6 + 0.4 * hash(j, i + 2)), w = 20 + 10 * hash(j, i); c.at([u * h * 0.5, 0, -20 * Math.abs(u) + 24 * hash(j, i + 5)], [0, (hash(j, i + 7) - 0.5) * 60, 0], () => c.prism([[-w * 1.5, 0], [-w * 0.7, H * 0.8], [w * 0.2, H], [w * 0.8, H * 0.7], [w * 1.6, 0]], 'z', -18, 18, j % 2 ? 0x5a4c68 : 0x6c5c78)); } });

    // Clouds.
    const C = { colors: [0xc9bcc0, 0x9c8ea0, 0x6e617c] as const, curls: 0 };
    cloud(k, 'c0', { kind: 'heap', at: [22, 326, -200], w: 104, h: 74, seed: 3, ...C }); cloud(k, 'c1', { kind: 'heap', at: [-100, 238, -150], w: 128, h: 74, seed: 5, ...C }); cloud(k, 'c2', { kind: 'heap', at: [104, 184, -170], w: 140, h: 100, seed: 8, ...C }); cloud(k, 'c3', { kind: 'heap', at: [-90, 34, -120], w: 104, h: 78, seed: 11, ...C });
    for (const [i, [x, y, z, s, of]] of [[-300, 300, -330, 1.9, 1], [320, 330, -360, 2, 2], [-330, 80, -300, 1.7, 2], [330, 60, -260, 1.6, 1], [-120, 470, -300, 2, 2], [170, 480, -340, 2, 1], [560, 200, -500, 2.6, 1], [-600, 220, -520, 2.8, 2], [30, 560, -120, 1.8, 1]].entries()) k.copy(`d${i}`, `c${of}`, { at: [x, y, z], scale: s });

    yod(k, 'y0', { at: [...YODS[0], -4] as unknown as V3 });
    for (let i = 1; i < 44; i++) { const near = YODS[i], a = hash(i, 21) * 6.283, R = 130 + 120 * hash(i, 22); yod(k, `y${i}`, { like: 'y0', at: near ? [near[0], near[1], -6 - 26 * hash(i, 4)] : [Math.sin(a) * R, 60 + 320 * hash(i, 23), Math.cos(a) * R * 0.7 - 40], rot: [0, 0, (hash(i, 6) - 0.5) * 50] }); }
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), hit = (t - HIT + 1) % 1, jolt = Math.exp(-hit * 34);
    // The strike: gone for two drawings, back twice as big, then it only burns.
    r.show('bolt', !(t >= HIT - 0.034 && t < HIT - 0.001) && !(hit > 0.022 && hit < 0.034)); r.show('bolt2', hit < 0.022 || (hit > 0.044 && hit < 0.056));
    r.scale('bolt', 1); r.move('bolt2', 1.5, 2, 3);
    r.lamp(0, 1 + 5 * jolt + 0.25 * wave(t, 11));
    const shake = jolt * wave(t, 22); r.move('tower', 1.1 * shake, 0, 0);
    const kick = 26 * Math.exp(-Math.max(0, hit - 0.05) * 3.2) * Math.min(1, hit / 0.05) * (1 - hit);
    r.move('crown', -0.34 * kick, 0.9 * kick, 0.3 * kick); r.turn('crown', 10 * bump(t, HIT, 1.02), 0, kick * 1.1 + 2 * wave(t, 2));
    // They are thrown, and fall.
    const a = flung(t, 22), b = flung((t + 0.985) % 1, 18), m = he(0.5 * wave(t, 3) + 0.5 * wave(t, 5, 0.2)), w = she(0.5 * wave(t, 3, 0.4) + 0.5 * wave(t, 4, 0.7));
    r.move('m', -a * 0.18, a, a * 0.3); r.turn('m', 0, 0, a * 0.5); strike(r, 'm', HE0, m); r.move('w', b * 0.2, b, b * 0.3); r.turn('w', 0, 0, -b * 0.6); strike(r, 'w', SHE0, w);
    r.show('m.blink', false); r.show('w.blink', false);
    for (const [i, n] of ['f0', 'f1', 'f2', 'f3', 'w0', 'w1', 'w2', 'ember'].entries()) burn(r, n, t, { beats: 9, phase: i * 0.037, size: 1 + 0.45 * jolt * (i < 4 ? 1 : 0.4) });
    r.move('ember', kick * 0.5, kick * 0.7, 0);
    for (let i = 0; i < 7; i++) { const u = hit, side = i % 2 ? 1 : -1, go = 0.35 + 0.65 * hash(i, 31); r.move(`s${i}`, side * (24 + 70 * u * go), 262 + 60 * go * u * 2 - 460 * u * u * (0.6 + 0.5 * hash(i, 32)), -30 + 60 * u * hash(i, 33)); r.turn(`s${i}`, 720 * u * side, 0, 360 * u); r.show(`s${i}`, u < 0.86); }
    for (let i = 0; i < 44; i++) { const f = saw(t, 1, 0.3 + 0.4 * hash(i, 41)), s = Math.min(1, 9 * Math.min(f, 1 - f)); r.move(`y${i}`, 1.6 * wave(t, 2, hash(i, 42)), 30 - 60 * f, 0); r.scale(`y${i}`, Math.max(0.01, s * (0.85 + 0.3 * hash(i, 43)))); r.turn(`y${i}`, 0, 26 * wave(t, 2, hash(i, 44)), 14 * wave(t, 2, hash(i, 45))); }
    for (let i = 0; i < 4; i++) r.move(`c${i}`, 3 * wave(t, 1, i * 0.27), 0, 0);
    r.camera(3 * wave(time, 1) + 5 * shake, 2 * wave(time, 1, 0.3) + 4 * jolt * wave(t, 18), 0, 0.8 * shake);
  },
  audio: { root: 'C2', scale: 'phrygian', space: 0.7, layers: [{ type: 'storm', gain: 0.5 }, { type: 'fire', gain: 0.34 }, { type: 'drone', gain: 0.3 }], events: [{ type: 'thunder', gain: 0.8, at: HIT + 0.0055 }, { type: 'crack', gain: 0.3, at: HIT + 0.01 }] },
});
