/**
 * I The Magician. He draws a spark down out of the sky with the wand, lets it run through him and out at the
 * pointing finger, and where it touches the earth a lily opens.
 * Kept from Smith's card: one hand up and one hand down, the double-ended white wand, the lemniscate over his
 * head, white band, snake for a belt, red mantle over white; cup, coin, sword and staff on the carved table;
 * roses hanging above, roses and lilies below, the yellow air.
 */
import { facet, type V3 } from '../../engine/clay';
import { hash, mix } from '../../engine/color';
import { bump, defineScene, ease, held, keys, onCard, wave, type Kit } from '../../engine/kit';
import { table } from '../../models/furniture';
import { turf } from '../../models/nature';
import { idle, lay, level, person, POSES, reach, spot, strike, type Place, type Pose } from '../../models/people';
import { bush, flower, garland, nod, type Deck } from '../../models/plants';
import { cup, pentacle, sword, wand } from '../../models/regalia';

const LOOP = 10, DRAWINGS = 80, H = 341, TILT = 7, BACK = 15;
const on = (x: number, y: number, z: number): V3 => onCard(x, y, z, H, TILT);
const RED = 0xd3312b, WHITE = 0xf3efe6, SPARK = 0xfffbe0;

const TALL = 2.05, TOP = on(-11, 263, -34), PLACE: Place = { at: [TOP[0], BACK, -34], scale: TALL, rot: [0, 2, 0] };
/** `up`: the wand is lifted into the sky; `down`: the finger presses toward the earth. */
const stand = (up: number, down: number): Pose => {
  const p: Pose = { ...POSES.stand, body: [-1.5 * up, 0, 0], head: [3 - 9 * up + 9 * down, 4 + 8 * down - 8 * up, 0] }, R = on(-71, 291, -22), L = on(59, 150, -4);
  return reach(reach(p, PLACE, 'handR', [R[0] + 3 * up, R[1] + 10 * up, R[2]], { grip: [0.02, 1, 0], bend: [-1, -0.5, 0.1] }), PLACE, 'handL', [L[0], L[1] - 5 * down, L[2] + 2 * down], { bend: [1, 0.2, -0.5] });
};
const POSE = stand(0, 0);

/** The way the spark takes: wand, hand, arm, heart, arm, finger, earth. Points and the moment it passes. */
const TIP = on(-73, 326, -20), EARTH = on(71, 34, 52);
const WAY: readonly (readonly [number, V3])[] = (() => {
  const P = stand(1, 0.4), f = (p: V3, z = 13): V3 => [p[0], p[1], p[2] + z], tip = spot(P, PLACE, 'handL', [0, -11, 3]);
  return [[0.25, [TIP[0] + 3, TIP[1] + 10, TIP[2]]], [0.29, f(spot(P, PLACE, 'handR'), 10)], [0.33, f(spot(P, PLACE, 'foreR'))], [0.37, f(spot(P, PLACE, 'armR'))], [0.41, f(spot(P, PLACE, 'body', [0, 22, 8]), 6)], [0.45, f(spot(P, PLACE, 'armL'), 18)], [0.49, f(spot(P, PLACE, 'foreL'))], [0.53, f(tip, 3)], [0.58, [EARTH[0], EARTH[1], EARTH[2]]]];
})();
const along = (t: number): V3 => { const [, x, y, z] = [0, ...keys(Math.max(WAY[0][0], Math.min(t, 0.58)), WAY.map(([u, p]) => [u, ...p]))]; return [x, y, z]; };

/** The same plant again: its parts are shared, only its place is its own. */
const again = (k: Kit, n: string, of: string, at: V3, scale = 1, turn = 0, parts = ['mass', 'leaves', 'deck']): void => { k.pivot(n, { at, scale, rot: [0, turn, 0] }); for (const q of parts) k.copy(`${n}.${q}`, `${of}.${q}`, { parent: n }); };
/** A star of light with four points. */
const star = (k: Kit, n: string, at: V3, r: number, like?: string) => (like ? k.copy(n, like, { at }) : k.clay(n, { at, group: n, ink: false, shadow: false, res: 1.6, pop: true }, (c) => c.glow(4, () => c.prism(Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4, q = i & 1 ? r * 0.17 : i % 4 ? r * 0.7 : r; return [Math.sin(a) * q, Math.cos(a) * q] as const; }), 'z', -0.4, 0.4, SPARK))));

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.3, 0xf7e78e], [0, 0xf8e780], [0.2, 0xf6df5c], [0.6, 0xf2d03e], [1, 0xe9b930]] });
    k.light({ dir: [-0.42, 0.62, 0.68], tones: 'day', ink: 0.6, area: { r: 210, at: [0, 140, 0] }, fog: { color: 0xf6e47c, near: 660, far: 1500, max: 0.86 } });
    k.world({ eye: [-10, 128, 540], at: [0, 172, 0], fit: [262, 350], yaw: 40, pitch: [-8, 36] });
    k.lamp({ at: [EARTH[0], EARTH[1] + 16, EARTH[2] + 16], color: 0xfff1a8, radius: 70, power: 0.5 });
    k.lamp({ at: [TIP[0], TIP[1], TIP[2] + 24], color: 0xfff1a8, radius: 80, power: 0.5 });

    // A garden without an end, in yellow air.
    const height = (x: number, z: number) => (z < 0 ? BACK : BACK * (1 - ease(Math.min(1, z / 90)))) + (z < -160 ? 10 * Math.sin(x / 130 + 1) * Math.sin(z / 170) * Math.min(1, (-160 - z) / 200) : 0);
    k.land({ rect: [-1500, -1500, 1500, 520], cell: 22, height, color: turf([0xc3c04e, 0xaab246, 0x8ea043], { size: 60 }) });
    const deck = (roses: number, lilies: number, r = 8.5): Deck[] => [['rose', roses, r, 0xd8342c], ['lily', lilies, r * 1.25]];
    bush(k, 'hedge', { at: [-330, height(-330, -230), -230], w: 190, h: 74, d: 44, leaf: 15, seed: 5, form: 'hedge', far: true, deck: deck(9, 4, 9) });
    for (const [i, [x, z, s]] of [[330, -250, 1], [-150, -520, 1], [110, -560, 1.1], [420, -540, 1.2], [-480, -540, 1.2], [-20, -860, 1.3], [-420, -900, 1.4], [380, -900, 1.4], [-430, 60, 1], [440, 60, 1.05]].entries()) again(k, `hedge${i}`, 'hedge', [x, height(x, z) - 3, z], s, Math.abs(x) > 425 && z > 0 ? (x > 0 ? -72 : 72) : (hash(i, 2) - 0.5) * 20);

    // The bower: laths, and roses wound over them.
    const POLE = 0xc99a4a, W = 119, Z = 26, HIGH = 352;
    k.clay('lath', { group: 'lath', res: 0.8, soft: 0.3, shadow: false }, (c) => {
      for (const s of [-1, 1]) for (const z of [Z, Z - 38]) c.box(s * W, HIGH / 2, z, 7, HIGH, 7, 0.4, POLE);
      for (const z of [Z, Z - 38]) c.box(0, HIGH + 1, z, W * 2 + 34, 5, 5, 0.3, POLE);
      for (let i = 0; i < 9; i++) c.box(-W + (i * W) / 4, HIGH + 5.6, Z - 19, 4, 4, 62, 0.3, mix(POLE, 0xffffff, 0.12));
      for (const s of [-1, 1]) for (let y = 40; y < HIGH - 20; y += 46) c.box(s * W, y, Z - 19, 3, 3, 40, 0.2, POLE);
    });
    const R = (u: number, v: number, r = 8.6): Deck => ['rose', [u, v], r, 0xd8342c], hang = { r: 11, leaf: 13, loose: 1.2, wind: 0.7 };
    garland(k, 'left', [on(-92, 246, 32), on(-93, 285, 33), on(-97, 325, 32), on(-86, 346, 32), on(-58, 345, 33)], { ...hang, seed: 3, deck: [R(0.03, 0, 6), R(0.24, 0.1), R(0.46, -0.3), R(0.7, -0.4), R(0.98, 0.2)] });
    garland(k, 'mid', [on(-62, 349, 34), on(-34, 338, 36), on(0, 348, 34), on(34, 344, 34), on(70, 340, 34)], { ...hang, r: 9, seed: 7, deck: [R(0.22, -0.2, 9.4), R(0.86, -0.3, 8)] });
    garland(k, 'right', [on(62, 347, 32), on(88, 338, 33), on(92, 300, 34), on(89, 262, 34), on(89, 212, 34)], { ...hang, seed: 9, deck: [R(0.17, 0.4), R(0.5, -0.1, 9.4), R(0.88, 0, 5)] });
    garland(k, 'poleL', [[-W, 6, Z + 4], [-W - 4, 90, Z + 5], [-W + 3, 180, Z + 5], [-W - 2, 270, Z + 4], [-W, 350, Z + 4]], { ...hang, r: 9, seed: 12, deck: [['rose', 7, 8, 0xd8342c]] }); again(k, 'poleR', 'poleL', [W * 2, 0, 0], 1, 0, ['core', 'leaves', 'deck']);
    garland(k, 'roof', [[-W - 10, HIGH + 8, Z - 38], [-40, HIGH + 12, Z - 30], [40, HIGH + 10, Z - 40], [W + 10, HIGH + 9, Z - 34]], { ...hang, r: 13, seed: 14, deck: [['rose', 6, 8, 0xd8342c]] });

    // The Magician.
    person(k, 'm', POSE, {
      ...PLACE, skin: 0xf0b48a, face: { mood: 'calm', lips: 0xc4604c }, hair: { style: 'bob', color: 0x2a2028 },
      top: { color: WHITE, sleeves: 'wide', drop: 0.62, sleeve: RED, lining: WHITE, cuff: WHITE, neck: 'round' }, skirt: { color: WHITE, len: 60, flare: 0.25, folds: 7, lining: 0xc9c2cc },
      cloak: { color: RED, lining: 0x8f1f2c, len: 84, open: 62, folds: 7, flare: 0.5 }, hands: { R: 'fist', L: 'point' },
    });
    // The raised sleeve has slid back to the shoulder and hangs straight down.
    const el = spot(POSE, PLACE, 'foreR'), sh = spot(POSE, PLACE, 'armR');
    k.clay('slip', { group: 'm.cloak', res: 0.9, turn: 0.3, wave: { from: sh, along: [0, -150, 0], amp: [2.4, 0, 2], cycles: 2, waves: 0.7 } }, (c) => c.sheet(facet((u, v) => {
      const top: V3 = [el[0] + (sh[0] + 9 - el[0]) * u - 4 * (1 - u), el[1] + (sh[1] + 5 - el[1]) * u + 5, el[2] + (sh[2] - el[2]) * u + 9], low: V3 = [sh[0] - 21 + 24 * u, BACK + 96 - 34 * u, sh[2] + 11], e = v ** 0.72;
      return [top[0] + (low[0] - top[0]) * e, top[1] + (low[1] - top[1]) * v, top[2] + (low[2] - top[2]) * e + 5 * Math.sin(u * 15.7) * Math.min(1, v * 2.4)];
    }, 10, 9), 1.4, (_u, _v, side) => (side > 0 ? RED : 0x8f1f2c)));
    k.clay('cuff', { parent: 'm.foreR', group: 'm.foreR', res: 1.8 }, (c) => c.limb([0, 3, 0], [0, -7, 0], 6.4, 5.2, RED));
    k.clay('band', { parent: 'm.skull', group: 'band', res: 2.4 }, (c) => c.plate([[12.3, 7.6, 8.9, 0, -0.9], [14.5, 7.6, 8.9, 0, -0.9]], WHITE, { n: 16 }));
    // The snake that holds its own tail.
    k.clay('snake', { parent: 'm.body', group: 'snake', res: 2.2, soft: 0.3 }, (c) => { c.plate([[-1.2, 12.4, 9.2, 0, 0], [2.2, 12.2, 9, 0, 0]], (x) => (Math.floor(x / 1.6) & 1 ? 0x3f86a2 : 0x6fb6c8), { n: 20 }); c.limb([-3.4, 1.4, 9.6], [4.6, -0.6, 10.2], 1.7, 1.2, 0x5aa2ba); c.limb([-4.6, 1.8, 9.6], [-2, 1.2, 10], 2.1, 1.7, 0x3f86a2); c.limb([4.4, -0.6, 10], [8, -5.4, 9], 1.1, 0.4, 0x5aa2ba); c.ball(-4.4, 2.8, 11.2, 0.5, 0x1f2030); });
    // White, and the same at both ends: as above, so below.
    k.clay('rod', { ...level('m', POSE, PLACE, 'handR', [0, -4.6, 0], [0, 0, 1]), group: 'rod', res: 2.6, soft: 0.3 }, (c) => { c.limb([0, -12, 0], [0, 14, 0], 1.55, 1.55, WHITE); for (const s of [-1, 1]) { const y = s < 0 ? -12 : 14; c.lathe(0, 0, 0, ([[0, 2.3], [1.2, 2.3], [2, 1.5], [3, 2.1], [4.6, 1.8], [6.6, 0.2]] as const).map(([a, r]) => [y + s * a, r]), WHITE); } });

    // Endless: a ribbon of ink over his head, and a bead of light that never stops going round it.
    const O = on(-10, 271, -20); k.pivot('ever', { at: O });
    k.clay('loop8', { parent: 'ever', group: 'loop8', res: 1.6, ink: false }, (c) => { const at = (i: number): V3 => { const a = (i / 40) * 6.28319; return [20 * Math.sin(a), 7.6 * Math.sin(2 * a), 2.4 * Math.cos(a)]; }; for (let i = 0; i < 40; i++) { const w = 1.05 + 0.75 * Math.abs(Math.sin((i / 40) * 6.28319)); c.limb(at(i), at(i + 1), w, w, 0x33242e); } });
    k.clay('bead0', { parent: 'ever', group: 'bead0', ink: false, shadow: false, res: 2, pop: true }, (c) => c.glow(4, () => c.ball(0, 0, 0, 3.2, SPARK))); for (let i = 1; i < 5; i++) k.copy(`bead${i}`, 'bead0', { parent: 'ever', scale: 1 - i * 0.16 });

    // The table and the four tools.
    const S = 1.66, DESK: V3 = [-82, BACK - 2, 12]; table(k, 'desk', { at: DESK, scale: S, w: 90, h: 55, d: 40, rot: [0, -12, 0] });
    const Y = BACK - 2 + 55 * S, T = (x: number, y: number, z: number): V3 => { const a = (-12 * Math.PI) / 180; return [DESK[0] + x * Math.cos(a) + z * Math.sin(a), Y + y, DESK[2] - x * Math.sin(a) + z * Math.cos(a)]; };
    cup(k, 'cup', { at: T(20, 0, 2), stand: true, h: 66 });
    k.clay('rest', { at: T(-9, 0, -4), rot: [0, 6, 0], group: 'rest', res: 1 }, (c) => c.prism([[-9, 0], [13, 0], [-9, 13]], 'x', -11, 11, 0x8d2a34));
    pentacle(k, 'coin', { at: T(-9, 12.5, 3), rot: [-58, 6, 0], r: 17 });
    const flat = (x: number, z: number): V3 => lay([x, 0, z], [0, 1, 0.42]);
    sword(k, 'blade', { at: T(76, 3.2, -14), rot: flat(-1, -0.12), kind: 'plain', size: 0.92, grip: 0x4b8fae });
    wand(k, 'staff', { at: T(20, 3.4, 26), rot: lay([1, 0.01, 0.17], [0, 0.5, 1]), length: 150, thick: 3.3, leaves: 1, seed: 4, wood: 0xd59a45 });

    // Roses and lilies.
    const L = (x: number, y: number, r = 11): Deck => ['lily', [x, y], r], Q = (x: number, y: number, r = 9): Deck => ['rose', [x, y], r, 0xd8342c];
    bush(k, 'bedL', { at: [-74, -8, 66], w: 92, h: 64, d: 34, leaf: 12, seed: 2, deck: [L(-10, 58, 12), Q(12, 32), Q(-34, 22, 7), Q(38, 14, 8)] });
    bush(k, 'bedM', { at: [4, -8, 58], w: 78, h: 92, d: 36, leaf: 12, seed: 8, deck: [Q(-6, 78, 10.5), L(24, 60, 13), L(14, 34, 11), Q(-26, 40, 8), Q(10, 12, 8)] });
    bush(k, 'bedR', { at: [80, -8, 60], w: 84, h: 58, d: 34, leaf: 12, seed: 6, deck: [Q(-16, 46, 9.5), Q(28, 30, 7), ['rose', 2, 7, 0xd8342c]] });
    for (const [i, [x, z, s, of]] of [[-176, 40, 1, 1], [172, 34, 0.95, 0], [-250, 90, 1.1, 0], [246, 96, 1.15, 1]].entries()) again(k, `bed${i}`, of ? 'bedM' : 'bedL', [x, height(x, z) - 8, z], s, x > 0 ? -24 : 24);
    flower(k, 'gift', { at: [EARTH[0], EARTH[1] - 6, EARTH[2] + 6], kind: 'lily', h: 26, r: 15, leaves: 0, face: [-0.1, 0.5, 1] });

    // Light.
    k.clay('spark0', { group: 'spark0', ink: false, shadow: false, res: 2, pop: true }, (c) => { c.glow(3, () => c.ball(0, 0, 0, 6, 0xffc52e)); c.glow(4, () => c.ball(0, 0, 3.4, 4.4, SPARK)); }); for (let i = 1; i < 12; i++) k.copy(`spark${i}`, 'spark0', { group: `spark${i}` });
    star(k, 'high', [TIP[0] + 1, TIP[1] - 3, TIP[2] + 34], 22); star(k, 'low', [EARTH[0], EARTH[1] + 18, EARTH[2] + 24], 30, 'high');
    for (const [n, p] of [['g0', T(12, 63, 16)], ['g1', T(-16, 22, 14)], ['g2', T(34, 9, -4)], ['g3', T(78, 9, 30)]] as const) star(k, n, p, 11, 'high');
  },
  tick(r, time) {
    const t = held(time, DRAWINGS);
    // The wand goes up to it; the finger sends it down.
    const [up, down] = keys(t, [[0, 0, 0], [0.08, -0.15, 0], [0.2, 1, 0], [0.34, 0.85, 0.1], [0.46, 0.5, 0.3], [0.54, 0.3, 1.15], [0.6, 0.25, 1], [0.72, 0.1, 0.8], [0.92, 0, 0]]);
    r.show('m.sleeveR', false); idle(r, 'm', t, { calm: 0.7 }); strike(r, 'm', POSE, stand(up, down));
    r.turn('m.cloak', 0.7 * wave(t, 2, 0.2), 0, 0.8 * wave(t, 2));
    r.move('high', 3 * up, 10 * up, 0); r.scale('high', 0.05 + 1.1 * bump(t, 0.12, 0.31) * (0.8 + 0.2 * wave(t, 20))); r.show('high', t > 0.12 && t < 0.31); r.lamp(1, 2.2 * bump(t, 0.1, 0.36));
    for (let i = 0; i < 12; i++) { const u = t - i * 0.0075, on = u > WAY[0][0] && t < 0.6; r.show(`spark${i}`, on); if (on) { const p = along(u); r.move(`spark${i}`, p[0], p[1], p[2]); r.scale(`spark${i}`, (1.3 - i * 0.095) * (1 + 0.12 * wave(t, 40, i * 0.3))); } }
    const lit = t > 0.57 ? Math.max(0, 1 - (t - 0.57) / 0.12) : 0; r.show('low', lit > 0); r.scale('low', 0.3 + 1.1 * lit); r.turn('low', 0, 0, 40 * (1 - lit)); r.lamp(0, 3 * lit + 0.6 * bump(t, 0.56, 0.98));
    // The lily it wakes: open in three breaths, and folded away again before the next.
    const [open] = keys(t, [[0, 0.02], [0.565, 0.02], [0.61, 1.16], [0.65, 0.95], [0.69, 1], [0.86, 1], [0.97, 0.02]]); r.scale('gift', Math.max(0.02, open)); r.show('gift', open > 0.05); nod(r, 'gift', t, { cycles: 2 });
    for (let i = 0; i < 4; i++) { const a = 0.62 + i * 0.075, g = bump(t, a, a + 0.09); r.show(`g${i}`, g > 0.02); r.scale(`g${i}`, 0.1 + g); r.turn(`g${i}`, 0, 0, 50 * (t - a) * 10); }
    // Round and round.
    r.turn('ever', 0, 7 * wave(t, 1), 2.5 * wave(t, 2, 0.2)); r.move('ever', 0, 1.6 * wave(t, 2) + 5 * up, 0);
    for (let i = 0; i < 5; i++) { const a = (2 * t - i * 0.016) * 6.28319; r.move(`bead${i}`, 20 * Math.sin(a), 7.6 * Math.sin(2 * a), 2.4 * Math.cos(a)); }
    r.camera(5 * wave(time, 1), 3 * wave(time, 1, 0.25) + 8 * bump(t, 0.1, 0.34) - 6 * bump(t, 0.48, 0.74), 0);
  },
  audio: { root: 'G3', scale: 'lydian', space: 0.6, layers: [{ type: 'shimmer', gain: 0.4 }, { type: 'pad', gain: 0.3 }, { type: 'birdsong', gain: 0.12 }, { type: 'breeze', gain: 0.15 }], events: [{ type: 'chime', gain: 0.4, at: 0.23 }, { type: 'sparkle', gain: 0.5, at: 0.57 }, { type: 'bell', gain: 0.08, every: 15 }] },
});
