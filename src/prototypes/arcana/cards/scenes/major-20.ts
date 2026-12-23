/**
 * XX Judgement. The angel draws breath and blows, and the dead stand up in their coffins and open their arms.
 * Kept from Smith's card: the great angel with crimson wings and flames in the curls, the long trumpet with
 * its white flag and red cross, grey clouds, stone coffins afloat on a cold sea, man, woman and child before
 * and again far off, snow mountains. They wear the linen they were buried in.
 */
import type { V3 } from '../../engine/clay';
import { hash } from '../../engine/color';
import { bump, defineScene, ease, held, keys, onCard, wave, type Kit } from '../../engine/kit';
import { cloud, ridge } from '../../models/nature';
import { blend, idle, lay, person, reach, spot, strike, type Place, type Pose } from '../../models/people';
import { roundTree } from '../../models/plants';
import { trumpet } from '../../models/trappings';
import { beatWings, wings } from '../../models/wings';

const LOOP = 10, DRAWINGS = 80, H = 341, TILT = 1;
const on = (x: number, y: number, z: number): V3 => onCard(x, y, z, H, TILT);
const DEAD = 0xcdb9b2, LINEN = 0xe9e2e4, STONE = 0xb7a7ac;

// ---- the angel leans out of the cloud, blowing down on them
const BIG = 3.1;
const ANGEL: Place = { at: [-8, 194, -92], rot: [60, 0, 0], scale: BIG, seated: true };
const lean = (chest: number, up: number): Pose => ({ body: [-3 * chest, 0, 0], head: [-58 + 2 * chest - 5 * up, 7, 0] });
/** From his lips, down across the picture and out of it toward us. `up`: how far the bell is lifted. */
const horn = (up: number, chest = 0): { from: V3; axis: V3 } => { const m = spot(lean(chest, up), ANGEL, 'head', [0.2, 5.4, 9.6]), b: V3 = [21 + 4 * up, 142 + 34 * up, 62 + 26 * up], d: V3 = [m[0] - b[0], m[1] - b[1], m[2] - b[2]], l = Math.hypot(...d); return { from: m, axis: [d[0] / l, d[1] / l, d[2] / l] }; };
const LIPS = horn(0).from, LONG = Math.hypot(LIPS[0] - 21, LIPS[1] - 142, LIPS[2] - 62);
const blow = (up: number, chest: number): Pose => {
  const { from, axis } = horn(up, chest), at = (d: number): V3 => [from[0] - axis[0] * d, from[1] - axis[1] * d, from[2] - axis[2] * d];
  return reach(reach(lean(chest, up), ANGEL, 'handR', at(34), { grip: axis, bend: [-0.8, -0.8, -1.3] }), ANGEL, 'handL', at(94), { grip: axis, bend: [1, 0.1, 0] });
};
const BLOWS = blow(0, 0);

// ---- the dead: how they stand on the card, how they answer the call
const MAN: Place = { at: [-78, -66, 8], rot: [0, 122, 0], scale: 1.68 }, WOMAN: Place = { at: [80, -47, 0], rot: [0, -86, 0], scale: 1.68, sex: 'woman' }, CHILD: Place = { at: [-3, -44, 22], rot: [0, 180, 0], scale: 1.12, age: 'child' };
const manAt = (u: number): Pose => { const p: Pose = { body: [-6 - 6 * u, 0, 0], head: [-34 - 8 * u, -8, 0], legL: [0, 0, 3], legR: [0, 0, -3] }; return reach(reach(p, MAN, 'handL', [-42 + 14 * u, 93 + 48 * u, -6 - 14 * u], { bend: [0.3, -1, -0.6] }), MAN, 'handR', [-41 + 6 * u, 93 + 40 * u, 4 + 26 * u], { bend: [0.2, -1, 0.7] }); };
const womanAt = (u: number): Pose => { const p: Pose = { body: [-4 - 6 * u, 0, 0], head: [-16 - 14 * u, 6, 0], legL: [0, 0, 3], legR: [0, 0, -3] }; return reach(reach(p, WOMAN, 'handR', [22 + 4 * u, 116 + 40 * u, -14 - 12 * u], { bend: [0.1, -1, -0.6] }), WOMAN, 'handL', [20 + 4 * u, 119 + 34 * u, 10 + 18 * u], { bend: [0.1, -1, 0.5] }); };
const childAt = (u: number): Pose => { const p: Pose = { head: [-14 - 14 * u, 0, 0], legL: [0, 0, 4], legR: [0, 0, -4] }; return reach(reach(p, CHILD, 'handL', [-34 + 6 * u, 74 + 16 * u, 12], { bend: [-0.6, -1, 0.3] }), CHILD, 'handR', [29 - 6 * u, 71 + 18 * u, 12], { bend: [0.6, -1, 0.3] }); };
const [MAN0, WOMAN0, CHILD0] = [manAt(0), womanAt(0), childAt(0)];
/** Before the call comes: heads bowed, arms at rest. */
const REST: Pose = { body: [5, 0, 0], head: [20, 0, 0], armL: [-8, 0, 9], foreL: [-22, 0, 0], armR: [-8, 0, -9], foreR: [-22, 0, 0], legL: [0, 0, 3], legR: [0, 0, -3] };
/** Far off, the same three again. */
const FAR: readonly (readonly [string, number, number, number, number, number])[] = [['m', -20, 97, 0.78, 28, 18], ['c', 12, 88, 0.5, 10, 24], ['w', 30, 97, 0.74, -24, 10]];
const CALLED: Pose = { body: [-4, 0, 0], head: [-18, 0, 0], armL: [-28, 0, 128], foreL: [-18, 0, 0], armR: [-28, 0, -128], foreR: [-18, 0, 0], legL: [0, 0, 3], legR: [0, 0, -3] };

/** An open coffin of thick stone, rim at y 0. */
const coffin = (k: Kit, n: string, w: number, d: number, at: V3, turn: number, h = 60): void => {
  k.clay(n, { at, rot: [0, turn, 0], group: n, res: 0.9, soft: 0.4 }, (c) => {
    const inside = (x: number, z: number) => Math.abs(x) < w / 2 - 7.5 && Math.abs(z) < d / 2 - 7.5;
    c.box(0, -h / 2, 0, w, h, d, 0.6, (x, y, z) => (inside(x, z) ? 0x2b2230 : y > -1.4 ? 0xd9ccce : y > -7 && y < -5.4 ? 0x7d6c7c : STONE));
    c.cut(() => c.box(0, 0, 0, w - 16, 44, d - 16, 0.4, 0x2b2230));
  });
};

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.2, 0xd5e9ee], [0.02, 0xbfe0ea], [0.2, 0x92cbe0], [0.6, 0x5fa9cc], [1, 0x3d83b0]] });
    k.light({ dir: [-0.34, 0.6, 0.72], tones: 'day', ink: 0.6, area: { r: 230, at: [0, 140, 0] }, fog: { color: 0xc8e2ea, near: 700, far: 2600, max: 0.5 } });
    k.world({ eye: [-14, 92, 540], at: [0, 166, 0], fit: [262, 344], yaw: 40, pitch: [-8, 36] });

    // A cold sea, and the mountains of ice.
    k.water({ y: 0, rect: [-1600, -1100, 1600, 700], colors: [0x3b82a8, 0x66a9c6, 0xeaf4f2], scale: 9, swell: 2, shine: 0.16 });
    ridge(k, 'ice', { at: [-40, -6, -1130], w: 1900, h: on(0, 141, -1130)[1] + 6, d: 160, peaks: 11, seed: 5, colors: [0x8cc6de, 0x5f9fc4], snow: 0.8, snowColors: [0xf7f6f4, 0xc7dcea], top: (u) => 0.78 + 0.22 * Math.sin(u * 23) ** 2 });
    ridge(k, 'ice2', { at: [900, -6, -1000], w: 1100, h: 210, d: 160, peaks: 6, seed: 9, colors: [0x8cc6de, 0x5f9fc4], snow: 0.7, snowColors: [0xf7f6f4, 0xc7dcea] }); k.copy('ice3', 'ice2', { at: [-1000, -6, -980], scale: 1.1 });
    for (const [i, [x, w]] of [[-150, 300], [205, 280]].entries()) { ridge(k, `isle${i}`, { at: [x, -3, -560 - 20 * i], w, h: 34, d: 60, kind: 'fells', peaks: 3, seed: 3 + i, colors: [0x5f8f86, 0x47736f] }); }
    for (const [i, [x, y, z, h]] of [[-98, 78, -520, 50], [-84, 78, -540, 36], [97, 76, -520, 48], [110, 76, -540, 40]].entries()) roundTree(k, `tree${i}`, { at: on(x, y, z), h, seed: i, greens: [0x4a7a72, 0x5f9484, 0x355c5e, 0x76a892] });

    // Coffins, their lids thrown off.
    coffin(k, 'k0', 88, 150, [-80, 16, -10], 14); coffin(k, 'k1', 96, 104, [-3, 15, 14], 0); coffin(k, 'k2', 92, 150, [78, 16, -14], -14);
    k.clay('lid0', { at: [-124, 6, -38], rot: [0, 14, 54], group: 'lid0', res: 0.9, soft: 0.4 }, (c) => c.box(0, 22, 0, 9, 84, 128, 1, (x) => (Math.abs(x) > 3.4 ? 0xc9babd : STONE))); k.copy('lid1', 'lid0', { at: [124, 6, -44], rot: [0, -14, -54] });
    coffin(k, 'k3', 78, 46, on(-20, 74, -330), 6, 40); coffin(k, 'k4', 104, 46, on(24, 74, -318), -5, 40);

    const shroud = { color: LINEN, neck: 'round', sleeves: 'none' } as const;
    person(k, 'm', MAN0, { ...MAN, skin: DEAD, face: { mood: 'glad' }, hair: { style: 'locks', color: 0x3a2a2a }, top: { ...shroud, belt: 0xb9aab4 }, skirt: { color: LINEN, len: 34, flare: 0.35, folds: 8, lining: 0xb4a4b4 }, hands: { L: 'flat', R: 'flat' }, legs: { shoe: 'bare' } });
    person(k, 'w', WOMAN0, { ...WOMAN, skin: DEAD, face: { mood: 'glad', lips: 0xb86a68 }, hair: { style: 'long', color: 0xeec84a }, top: { ...shroud, belt: 0xb9aab4 }, skirt: { color: LINEN, len: 50, flare: 0.3, folds: 9, lining: 0xb4a4b4 }, hands: { L: 'open', R: 'open' }, legs: { shoe: 'bare' } });
    person(k, 'c', CHILD0, { ...CHILD, skin: DEAD, face: { mood: 'glad' }, hair: { style: 'curls', color: 0x3a2a2a }, top: { ...shroud, belt: 0xb9aab4 }, skirt: { color: LINEN, len: 30, flare: 0.4, folds: 7, lining: 0xb4a4b4 }, hands: { L: 'open', R: 'open' }, legs: { shoe: 'bare' } });
    for (const [n, x, y, s, turn] of FAR) { const p = on(x, y, -326); person(k, `f${n}`, CALLED, { at: [p[0], p[1] - 88 * s, p[2]], rot: [0, turn, 0], scale: s, age: n === 'c' ? 'child' : 'grown', sex: n === 'w' ? 'woman' : 'man', skin: DEAD, face: { mood: 'glad', bold: 1.8 }, hair: { style: n === 'w' ? 'long' : 'short', color: 0x4a3530 }, top: shroud, skirt: { color: LINEN, len: 40, folds: 5 }, hands: { L: 'open', R: 'open' }, legs: { shoe: 'bare' } }); }

    // The angel.
    person(k, 'a', BLOWS, {
      ...ANGEL, age: 'young', skin: 0xe89a5c, face: { mood: 'stern', brow: 0x8a4a1c, lips: 0xb8483a }, hair: { style: 'curls', color: 0xf6d548 },
      top: { color: 0xa8cede, sleeves: 'wide', drop: 0.22, lining: 0x6f9cb8, neck: 'round', cuff: 0xe9f1f4 }, hands: { L: 'fist', R: 'fist' }, apart: ['L', 'R'],
    });
    // Tongues of fire in the curls.
    k.clay('blaze', { parent: 'a.skull', group: 'a.blaze', res: 1.8, turn: 0.2 }, (c) => { for (const [x, y, z, a, s] of [[7.4, 15.4, 0, -58, 0.95], [8.4, 10.4, -1, -86, 0.8], [4.6, 18, 0, -26, 0.75], [-6.6, 16.6, 0, 42, 0.75]]) c.at([x, y, z], [0, 0, a], () => { c.prism([[-2.6, -1.5], [-3, 2.6], [-0.8, 4.4], [-1, 8.6], [2, 5], [2.9, 1.4], [2, -1.5]], 'z', -1, 1.4, 0xe4532e); c.prism([[-1.2, -1], [-1.3, 1.8], [0.2, 4.6], [1.3, 1.4], [1, -1]], 'z', 0, 2, 0xf8a838); }, s); });
    k.pivot('back', { at: [-8, 240, -62], scale: 2.7 });
    wings(k, 'wing', { parent: 'back', span: 214, fold: 0.42, colors: 'crimson', group: 'wing', shadow: false });
    k.pivot('horn', { at: LIPS, rot: lay(horn(0).axis, [0, 0, 1]) });
    trumpet(k, 'trump', { parent: 'horn', length: LONG, group: 'trump', pop: true });

    // He throws no shadow on them.
    for (const n of k.data.nodes) if (/^(a|trump|horn|wing)\b/.test(n.name)) n.shadow = false;

    // The clouds he comes out of.
    const G = { colors: [0xc6b7bb, 0x97879a, 0x5f5168] as const, kind: 'heap' as const, shadow: false, curls: 3 };
    cloud(k, 'c0', { at: [-84, 176, -8], w: 118, h: 66, seed: 4, ...G }); cloud(k, 'c1', { at: [84, 184, -18], w: 116, h: 92, seed: 7, flip: true, ...G }); cloud(k, 'c2', { at: [-4, 170, -44], w: 176, h: 58, seed: 11, ...G });
    for (const [i, [x, y, z, s, of]] of [[-190, 214, -90, 1.5, 1], [200, 238, -110, 1.6, 0], [-60, 178, -150, 1.7, 0], [70, 186, -160, 1.7, 1], [-330, 250, -240, 2.2, 0], [350, 214, -260, 2.3, 1], [-150, 420, -330, 1.9, 1], [240, 470, -360, 2, 0], [30, 560, -300, 2.1, 1]].entries()) k.copy(`d${i}`, `c${of}`, { at: [x, y, z], scale: s });

    // The sound of it: strokes from the bell, and rings that go out over the water.
    k.pivot('mouth', { parent: 'horn', at: [0, -LONG - 4, 0] });
    for (const j of [0, 1]) k.clay(`note${j}`, { parent: 'mouth', group: `note${j}`, ink: false, shadow: false, res: 1.4, pop: true }, (c) => c.glow(4, () => { for (let i = 0; i < 6; i++) { const a = ((i + j / 2) / 6) * 360; c.at([0, 0, 0], [0, a, 0], () => c.limb([5, 0, 0], [j ? 11 : 9, j ? -22 : -15, 0], 0.7, 0.35, 0xfff3c4)); } }));
    k.clay('ring0', { group: 'ring0', ink: false, shadow: false, res: 2 }, (c) => c.glow(4, () => c.lathe(0, 0, 0, [[-0.5, 28.6], [0.5, 28.6], [0.5, 30], [-0.5, 30]], 0xfffbe6)));
    for (let i = 1; i < 4; i++) k.copy(`ring${i}`, 'ring0', { group: `ring${i}` });
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), breath = wave(t, 2, 0.1);
    // He breathes in and lowers it to them; then the blast, with the bell going up, and it dies away over the water.
    const [chest, up, call, rest] = keys(t, [[0, 0, 0, 0, 0], [0.1, 0, 0, 0, 0], [0.24, 0.3, -0.1, 0, 1], [0.36, 1, -0.18, 0, 1], [0.4, 1, -0.2, 0, 1], [0.46, 0, 1, 1, 0], [0.74, -0.2, 0.9, 1, 0], [0.94, 0, 0, 0, 0]]);
    const loud = t > 0.42 && t < 0.78 ? 1 : 0, shiver = loud * wave(t, 40);
    const { from, axis } = horn(up, chest), A = lay(axis, [0, 0, 1]), A0 = lay(horn(0).axis, [0, 0, 1]);
    strike(r, 'a', BLOWS, blow(up, chest)); r.show('a.blink', loud > 0); r.show('a.face', !loud);
    for (const s of ['L', 'R']) for (const j of ['leg', 'shin', 'foot']) r.show(`a.${j}${s}.s`, false);
    r.move('horn', from[0] - LIPS[0], from[1] - LIPS[1], from[2] - LIPS[2]); r.turn('horn', A[0] - A0[0], A[1] - A0[1], A[2] - A0[2] + 0.5 * shiver);
    beatWings(r, 'wing', t, { beats: 1, amp: 5 }); r.turn('back', -6 * call, 0, 0);
    for (const [i, n] of ['note0', 'note1'].entries()) { r.show(n, loud ? Math.floor(t * DRAWINGS) % 4 >> 1 === i : i === 0 && t < 0.16); r.scale(n, loud ? 1.5 : 1); }
    for (let i = 0; i < 4; i++) { const u = (t - 0.45 - i * 0.06) / 0.34; r.show(`ring${i}`, u > 0 && u < 1); r.move(`ring${i}`, 16, 8, 70); r.scale(`ring${i}`, 0.4 + 11 * u); }

    // The dead: bowed for a breath, then up, all at once.
    for (const [n, built, now, p] of [['m', MAN0, manAt, 0], ['w', WOMAN0, womanAt, 0.02], ['c', CHILD0, childAt, 0.045]] as const) {
      const [, , go, low] = keys(Math.max(0, t - p), [[0, 0, 0, 0, 0], [0.1, 0, 0, 0, 0], [0.24, 0, 0, 0, 1], [0.41, 0, 0, 0, 1], [0.48, 0, 0, 1.08, 0], [0.53, 0, 0, 1, 0], [0.76, 0, 0, 1, 0], [0.92, 0, 0, 0, 0]]);
      idle(r, n, t, { calm: 0.5, phase: p * 9 }); strike(r, n, built, blend(now(go), n === 'w' ? { ...REST, head: [6, 0, 0] } : REST, ease(low))); r.move(n, 0, 2 * breath - 7 * ease(low) + 5 * go, 0);
    }
    for (const [i, [n]] of FAR.entries()) { strike(r, `f${n}`, CALLED, blend(CALLED, REST, rest)); r.show(`f${n}.blink`, false); r.move(`f${n}`, 0, 1.4 * wave(t, 2, i * 0.3) - 3 * rest, 0); r.turn(`f${n}.armL`, 0, 0, 6 * wave(t, 2, i * 0.2)); r.turn(`f${n}.armR`, 0, 0, -6 * wave(t, 2, i * 0.2)); }
    // Stone afloat.
    for (let i = 0; i < 5; i++) { const n = `k${i}`, q = hash(i, 3); r.move(n, 0, 1.6 * wave(t, 2, q) + 1.4 * call * wave(t, 6, q), 0); r.turn(n, 1.1 * wave(t, 2, q + 0.2), 0, 1.4 * wave(t, 1, q)); }
    r.turn('lid0', 0, 0, 1.4 * wave(t, 2, 0.5)); r.turn('lid1', 0, 0, 1.4 * wave(t, 2, 0.1));
    for (let i = 0; i < 3; i++) r.move(`c${i}`, 2 * wave(t, 1, i * 0.3), 1.5 * wave(t, 1, i * 0.4), 0);
    r.camera(4 * wave(time, 1) + 0.6 * shiver, 3 * wave(time, 1, 0.3) + 7 * bump(t, 0.42, 0.9), 0);
  },
  audio: { root: 'D3', scale: 'mixolydian', space: 0.7, layers: [{ type: 'choir', gain: 0.4 }, { type: 'sea', gain: 0.3 }, { type: 'wind', gain: 0.2 }], events: [{ type: 'trumpet', gain: 0.6, at: [0.42, 0.6] }, { type: 'bell', gain: 0.22, every: 17 }] },
});
