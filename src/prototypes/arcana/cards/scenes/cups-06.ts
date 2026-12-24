/**
 * Six of Cups. He smells the flower first, to show her how it is done, and has to sneeze. The five other cups shake
 * their flowers, the watchman on his round jumps and looks back; she laughs into her mitten. Then it is her turn to smell.
 * Kept from Smith's card: the old yellow court with its tower, gable and grey roofs; the boy in the red hood bent over
 * the cup; the little girl in shawl, spotted smock and white mittens; the cup on its stone with the saltire, the ivy,
 * the flags and steps at the left; four cups cut by the lower edge, a white star in each.
 */
import { facet, type Clay, type V3 } from '../../engine/clay';
import { hash, mix, noise } from '../../engine/color';
import { defineScene, held, keys, onCard, wave, type Rig } from '../../engine/kit';
import { plinth } from '../../models/furniture';
import { cloud } from '../../models/nature';
import { person, reach, SKIN, spot as place, strike, type Place, type Pose } from '../../models/people';
import { block, kite } from '../../models/places';
import { bush, leaf, lump, roundTree, SHAPE, spin, spot } from '../../models/plants';
import { cup } from '../../models/regalia';
import { house, plank, rampart, slot, tower, WALL } from '../../models/towns';

const LOOP = 14, DRAWINGS = 112, TILT = 8, FLOOR = 57, WALLS = -356, SNEEZE = 0.262;
const RED = 0xdb3b2c, BLUE = 0x78c0de, SHAWL = 0xe05238, SPOTTED = 0xe6cc74, SLATE = 0xa9a4b4, INK = 0x2e2438, Y = WALL.yellow, FLAG = 0xc9bcc4;
const on = (x: number, y: number, z: number) => onCard(x, y, z, 366, TILT), clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** The court: flat, sinking a little toward us; behind the houses the hill falls away. */
const land = (x: number, z: number): number => FLOOR - 19 * smooth(36, 108, z) + (z < -800 ? -0.9 * (-800 - z) : 0) + (z < WALLS ? 3 * noise(x / 90, z / 90) : 0);

// ---- the children
const BOY: Place = { at: [-27, FLOOR, 0], rot: [0, 82, 0], scale: 1.48, age: 'child' }, GIRL: Place = { at: [66, 34, 28], rot: [0, -62, 0], scale: 1.3, age: 'child' };
const CUP: V3 = on(23, 131, 10), HIGH = 67;
interface Now { /** The boy's back and head, degrees forward. */ bow: number; nod: number; /** The cup: aside, up, and how it leans toward her. */ cx: number; cy: number; lean: number; /** The girl: forward, head up (−) or down, mittens to her mouth 0–1. */ hers: number; chin: number; hide: number }
const act = ({ bow, nod, cx, cy, lean, hers, chin, hide }: Now) => {
  const at: V3 = [CUP[0] + cx, CUP[1] + cy, CUP[2]], C = Math.cos(lean / 57.3), D = Math.sin(lean / 57.3);
  let b: Pose = { hips: [6, 0, 0], body: [bow, 0, 0], head: [nod, -18, 0] };
  b = reach(b, BOY, 'footR', [-20, FLOOR + 6, 8], { bend: [1, 0, 0.1] }); b = reach(b, BOY, 'footL', [-40, FLOOR + 8, -10], { bend: [1, 0, 0] });
  b = reach(b, BOY, 'handR', at, { grip: [D, C, 0], bend: [-0.5, -1, 0.4] }); b = reach(b, BOY, 'handL', [at[0] - 7 + 20 * D, at[1] + 22, at[2] - 12], { grip: [0.4, 1, 0], bend: [-0.3, -1, -0.6] });
  let g: Pose = { body: [hers, 0, 0], head: [chin, 13, 0] };
  const mouth = place(g, GIRL, 'head', [-0.4, 4.6, 13.8]), low = [57 - 0.5 * hers, 112 - 0.2 * hers, 52];
  g = reach(g, GIRL, 'handL', low.map((v, i) => v + (mouth[i] - v) * hide) as unknown as V3, { bend: [0.8, -0.8 + 0.5 * hide, 0.5] }); g = reach(g, GIRL, 'handR', [50, 116 + 6 * hide, 38], { bend: [-0.4, -1, -0.2] });
  return { b: { ...b, footR: [4, 0, 0], footL: [16, 0, 0] } as Pose, g, at };
};
const REST: Now = { bow: 40, nod: -14, cx: 0, cy: 0, lean: 0, hers: -2, chin: -24, hide: 0 }, BUILT = act(REST);

/** Cloth round a body: rows [y, half width, half depth, forward], n folds this deep at the hem. */
const round = (rows: readonly (readonly number[])[], n: number, deep: number) => { const m = rows.length - 1; return facet((u, v): V3 => { const i = Math.round(u * n) % n, j = Math.round(v * m), a = (i / n) * 2 * Math.PI, [y, x, z, o = 0] = rows[j], e = 1 + (i % 2 ? 1 : -1) * deep * (j / m) ** 0.8; return [-Math.sin(a) * x * e, y, o - Math.cos(a) * z * e]; }, n, m); };
/** Dark dots, thinly strewn. */
const dots = (x: number, y: number): number => { const S = 4.6, j = Math.floor(y / S), i = Math.floor(x / S + (j & 1) * 0.5), a = x - (i + 0.5 - (j & 1) * 0.5 + 0.4 * (hash(i, j) - 0.5)) * S, b = y - (j + 0.5 + 0.4 * (hash(j, i) - 0.5)) * S; return Math.hypot(a, b * 0.8) < 0.95 ? 0x5a4032 : SPOTTED; };
/** Short dashes on a slope or a wall: A–B along the foot, C over A. Never a pattern. */
const dashes = (c: Clay, A: V3, B: V3, C: V3, n: number, len: number, col: number, seed: number) => {
  const X = [0, 1, 2].map((i) => B[i] - A[i]), Z = [0, 1, 2].map((i) => C[i] - A[i]), l = len / Math.hypot(...X), h = 1.5 / Math.hypot(...Z);
  for (let i = 0; i < n; i++) { const u = hash(i, seed) * (1 - l), v = 0.06 + 0.86 * (Math.floor(hash(seed, i) * 11) / 11), p = (a: number, b: number): V3 => [A[0] + X[0] * a + Z[0] * b, A[1] + X[1] * a + Z[1] * b, A[2] + X[2] * a + Z[2] * b], w = l * (0.6 + 0.8 * hash(i, 9, seed)); kite(c, p(u, v), p(u + w, v), p(u, v + h), p(u + w, v + h), col); }
};

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT); k.hold(DRAWINGS);
    k.sky({ stops: [[-0.4, 0xd8ecec], [-0.05, 0xcbe6ec], [0.12, 0xaedbea], [0.4, 0x94cce4], [0.8, 0x70b2d6]] });
    k.light({ dir: [-0.36, 0.8, 0.62], tones: 'day', ink: 0.6, area: { r: 250, at: [0, 110, -20] }, fog: { color: 0xcbe6ec, near: 1500, far: 3600, max: 0.5 } });
    k.world({ eye: [0, 200, 600], at: [0, 178, 0], fit: [226, 366], yaw: 34, pitch: [-4, 30] });

    // ---- the court
    k.land({ rect: [-900, -1300, 900, 640], cell: 9, texel: 1, height: land, color: (x, z) => {
      if (z < WALLS - 60) return noise(x / 80, z / 60) > 0.5 ? 0x9fb35a : 0x88a24c;
      const cx = Math.floor(x / 13), cz = Math.floor(z / 9), u = x - cx * 13 - 10 * hash(cx, cz), v = z - cz * 9 - 6 * hash(cz, cx);
      if (hash(cx, cz, 4) > 0.55 && u > 0 && u < 2.4 + 5 * smooth(20, 110, z) && v > 0 && v < 1.7) return 0xae8c50;
      return noise(x / 90 + 4, z / 44) > 0.6 ? 0xe2c681 : 0xd9b86e;
    } });
    // The flags at the left, two steps up, and on to the tower.
    const flags = (x: number, y: number, z: number) => (y > 0 && hash(Math.floor((x + 900) / 31), Math.floor((z + 900) / 29)) > 0.7 ? 0xd9ced4 : FLAG);
    k.clay('flags', { res: 1, ink: false }, (c) => {
      c.slab([-460, FLOOR - 1, -115], [-82, FLOOR + 12, -62], [12, 1, 2], (x, y, z) => (z > -62.5 || x > -82.5 ? 0x8d7f90 : flags(x, y, z))); c.slab([-460, FLOOR - 1, -800], [-82, FLOOR + 26, -115], [12, 1, 23], (x, y, z) => (z > -115.5 || x > -82.5 ? 0x8d7f90 : flags(x, y, z)));
      // Joints: long ones across, short ones between.
      for (const [y, a, b] of [[FLOOR + 12.3, -115, -62], [FLOOR + 26.3, -800, -115]] as const) for (let z = b - 24, j = 0; z > a; z -= 24 + 0.09 * (b - z), j++) { kite(c, [-460, y, z], [-82, y, z], [-460, y, z - 1.8], [-82, y, z - 1.8], 0x8d7f90); for (let x = -100 - 14 * hash(j, 3), i = 0; x > -460; x -= 30 + 22 * hash(j, i++)) { const q = 24 + 0.09 * (b - z), s = 9 * (hash(i, j) - 0.5); kite(c, [x, y, z], [x + 2, y, z], [x + s, y, z - q], [x + 2 + s, y, z - q], 0x8d7f90); } }
    });

    // ---- the old house: gable, long slate roof, chimney; the tower behind it at the left
    k.clay('gable', { at: [0, FLOOR, WALLS], res: 1 }, (c) => {
      house(c, -4, -50, 74, 100, 150, 53, { S: Y, color: SLATE, along: 'z', eave: 0.06 });
      for (const s of [-1, 1]) { kite(c, [-4 + s * 41, 144, 2], [-4 + s * 36, 144, 2], [-4, 206, 2], [-4, 197, 2], 0xe4dbe2); slot(c, -4 + s * 4, 146, 0.8, 5.6, 21, INK, true); }
      plank(c, [-15, 1], [7, 1], 141, 143.4, Y.line); dashes(c, [-38, 6, 0.6], [30, 6, 0.6], [-38, 128, 0.6], 9, 9, Y.line, 3);
    });
    k.clay('hall', { at: [0, FLOOR, WALLS], res: 1 }, (c) => {
      house(c, 192, -72, 320, 90, 112, 74, { S: Y, color: SLATE, chimney: -0.22, eave: 0.04 });
      const z = -26, e = 112 - 5, Zf = 45 * 1.07, roof = (x: number, q: number): V3 => [x, e + (74 + 5) * q, -72 + Zf * (1 - q) + 0.8];
      dashes(c, roof(38, 0), roof(340, 0), roof(38, 1), 120, 12, 0x736c80, 5); dashes(c, roof(38, 0), roof(340, 0), roof(38, 1), 26, 20, 0xc4c0ce, 8);
      plank(c, [36, z], [352, z], 103, 107, INK);
      for (const x of [70, 148, 228, 306]) { for (const s of [-1, 1]) slot(c, x + s * 5.6, 60, z + 0.3, 8, 19); plank(c, [x - 14, z + 0.4], [x + 14, z + 0.4], 82, 84.4, Y.line); plank(c, [x - 13, z + 0.4], [x + 13, z + 0.4], 54, 56, Y.line); }
      for (const x of [106, 268]) { block(c, x, 0, z + 5, 15, 78, 12, Y); kite(c, [x - 8, 78, z + 12], [x + 8, 78, z + 12], [x - 8, 98, z + 0.5], [x + 8, 98, z + 0.5], 0x7fa3b8); }
      slot(c, 188, 0, z + 0.4, 26, 46, INK, true); dashes(c, [36, 4, z + 0.4], [340, 4, z + 0.4], [36, 98, z + 0.4], 26, 9, Y.line, 11);
    });
    k.clay('tower', { at: [-122, FLOOR + 20, -726], scale: 1.8, res: 0.7 }, (c) => {
      tower(c, 0, 0, 58, 107, { S: Y, turn: 44, win: [[-0.5, 0.74, 0.9], [0.9, 0.42, 0.7], [-0.7, 0.36, 0.9]] }); tower(c, 0, 0, 49, 109, { S: Y, top: 'cone', roof: 31, color: SLATE, eave: 1, turn: 44 });
      c.at([0, 0, 0], [0, 44, 0], () => { const D = mix(Y.base, 0xa9763c, 0.34); kite(c, [-29, 0, 29.15], [29, 0, 29.15], [-29, 102, 29.15], [29, 102, 29.15], D); kite(c, [-32, 102, 32], [32, 102, 32], [-32, 109, 32], [32, 109, 32], D); dashes(c, [-28, 6, 29.4], [28, 6, 29.4], [-28, 100, 29.4], 20, 6, Y.line, 7); }); c.at([0, 0, 0], [0, -46, 0], () => { dashes(c, [-28, 6, 29.4], [28, 6, 29.4], [-28, 100, 29.4], 16, 6, Y.line, 9); for (const [x, y] of [[-10, 80], [10, 34], [-8, 38]]) slot(c, x, y, 29.6, 6.6, 12, INK, y > 60); });
    });
    // What closes the court beyond the picture.
    k.clay('wall', { at: [0, FLOOR + 14, -640], res: 1 }, (c) => rampart(c, [[-1000, 60, 90], [-620, 20, 96], [-128, -40, 96]], Y, 14, 14));
    k.clay('wall2', { at: [0, FLOOR, -400], res: 1 }, (c) => rampart(c, [[350, 0, 70], [900, 60, 74]], Y, 0, 12));
    ([[-300, -720, 190, 170, 2], [-470, -740, 230, 200, 5], [-680, -720, 200, 190, 3], [420, -470, 170, 160, 7], [560, -500, 220, 200, 4], [760, -480, 190, 180, 9]] as const).forEach(([x, z, h, w, seed], i) => roundTree(k, `tree${i}`, { at: [x, FLOOR, z], h, w, trunk: 0.2, far: true, seed, wind: 0.5 }));
    for (const [i, [X, Yc, z, w]] of [[-170, 440, -1200, 420], [150, 520, -1300, 460], [-380, 330, -1300, 420], [400, 360, -1300, 440]].entries()) cloud(k, `sky${i}`, { at: on(X, Yc, z), w, h: w * 0.32, seed: i + 41, colors: [0xf7fbfa, 0xcfe3ea, 0x9fc4d6] });
    // Ivy on the wall, behind the stone, at his feet.
    ([['ivy0', -28, 143, -330, 50, 50, 2], ['ivy1', -24, 78, -40, 38, 34, 5], ['ivy2', 12, 73, -40, 40, 22, 8], ['ivy3', 92, 133, -350, 60, 24, 4], ['ivy4', -44, 134, -345, 34, 26, 6]] as const).forEach(([n, X, Yc, z, w, h, seed]) => { const p = on(X, Yc, z); bush(k, n, { at: [p[0], land(p[0], z) - 2, z], w, h, d: 12, leaf: 11, shape: 'vine', seed, wind: 0.5 }); });

    // ---- the cups and their flowers
    const posy = (n: string, seed: number, face: V3, x = 0) => {
      k.pivot(`${n}.posy`, { parent: n, at: [0, HIGH * 0.46, 0], group: `${n}.posy` });
      k.clay(`${n}.leaves`, { parent: `${n}.posy`, res: 1.6, turn: -0.2 }, (c) => {
        c.plate([[-1, 14, 14], [3, 12, 12], [6, 5, 5]], 0x24403a, { n: 9 });
        for (let i = 0; i < 15; i++) { const a = i * 2.4 + seed, r = i < 9 ? 11 : 5, up = i < 9 ? 0.35 + 0.7 * hash(i, seed) : 1.6, d: V3 = [Math.sin(a), up, Math.cos(a)]; leaf(c, spot([Math.sin(a) * r, 2 + (i < 9 ? 0 : 3), Math.cos(a) * r], d, [Math.sin(a) * 0.4, 0.6, Math.cos(a) * 0.4 + 0.7]), SHAPE.vine, 10 + 4 * hash(i, 2, seed), [0x6aa04c, 0x4b8344, 0x386a46][i % 3], { edge: 0x24403a, line: 0.8, droop: 0.5 }); }
      });
      k.pivot(`${n}.head`, { parent: `${n}.posy`, at: [x, 17, 9] });
      k.clay(`${n}.star`, { parent: `${n}.head`, group: `${n}.head`, res: 1.8, turn: -1, shadow: false }, (c) => {
        const f = spot([0, 0, 0], [0.12, 1, 0], face); for (let i = 0; i < 5; i++) leaf(c, spin(f, i * 72), SHAPE.kite, 12.5, 0xfffaf0, { wide: 1.75, fold: 0.1, droop: 0.12, edge: 0x4a3a50, line: 0.9 });
        lump(c, [face[0], face[1], 1.3], [3.6, 3.6, 1.4], 0x4a3a50, 8, 3); lump(c, [face[0] * 1.6, face[1] * 1.6, 2.2], [2.5, 2.5, 1.3], 0xf6d25a, 8, 3);
      });
    };
    cup(k, 'his', { at: CUP, h: HIGH, wide: 1.12, water: 0.86, liquid: 0x24403a }); posy('his', 1, [0.1, 0.2, 1], 3);
    const far = on(-64.5, 151, -88); cup(k, 'tall', { at: [far[0], FLOOR + 77, -88], stand: true, h: 76, wide: 1.2, water: 0.86, liquid: 0x24403a });
    k.again('tall.p', 'his.posy', { parent: 'tall', at: [0, 76 * 0.98, 0], scale: 1.12, rot: [0, 20, 0] });
    plinth(k, 'plinth', { at: [far[0], FLOOR, -88], rot: [0, 8, 0], w: 41, h: 64, scale: 1.2 });
    ([[-75.7, 0], [-32, 40], [23.6, -30], [78, 15]] as const).forEach(([X, turn], i) => { const p = on(X, 21, 122); k.again(`row${i}`, 'his', { at: [p[0], p[1], 122], rot: [0, turn, 0], scale: 0.86 }); });

    // ---- the boy
    person(k, 'b', BUILT.b, { ...BOY, skin: SKIN.fair, face: { mood: 'glad', brow: 0x6a3a24 }, hair: { style: 'none', color: 0x6a3a24 }, hood: { color: RED, up: true }, top: { color: BLUE, sleeves: 'tight', neck: 'none' }, legs: { color: 0xd8604a, shoe: 'boot', shoeColor: 0xb0683f }, hands: { L: 'fist', R: 'fist' }, apart: ['R'] });
    k.clay('b.cape', { parent: 'b.body', group: 'b.cape', res: 1.8, turn: 0.2 }, (c) => c.sheet(round([[37, 6.6, 6.8, 0.6], [33, 9.4, 8.6, 0.2], [28, 14.4, 11.4], [20, 17, 13.4], [13.5, 18.2, 14.4]], 18, 0.045), 1.2, (_u, _v, side) => (side > 0 ? 0x7c1f28 : RED)));
    k.clay('b.capR', { parent: 'b.armR', group: 'b.cape', res: 1.8, turn: 0.2 }, (c) => c.plate([[-10, 7.8, 8.6], [-3, 7.6, 8.2], [3, 5, 5.6]], RED, { n: 9 }));
    k.clay('b.coat', { parent: 'b.body', group: 'b', res: 1.8, turn: 0.2 }, (c) => c.plate([[-1, 9.8, 8.4], [8, 10.6, 9], [20, 12, 9.6], [27, 11, 8.8]], BLUE, { n: 12 }));
    k.clay('b.tunic', { parent: 'b.hips', group: 'b', res: 1.6, turn: 0.25 }, (c) => c.sheet(round([[7, 10.4, 9.6], [1, 12, 12.4], [-10, 16, 17], [-26, 20.4, 20.6]], 14, 0.11), 1.2, (_u, v, side) => (side > 0 ? 0x34607e : v > 0.95 ? 0x34607e : BLUE)));
    // His seat fills the back of the tunic when he bends.
    k.clay('b.seat', { parent: 'b.hips', group: 'b', res: 1.6, turn: 0.25 }, (c) => c.plate([[-3, 10.4, 10.2], [3, 10.4, 10], [8, 9.8, 9.2], [12, 7.4, 6.8], [14.5, 3, 2.6]], BLUE, { n: 14 }));
    for (const s of ['L', 'R'] as const) k.clay(`b.hose${s}`, { parent: `b.leg${s}`, group: 'b', res: 2 }, (c) => c.plate([[-32, 5, 5.4], [-28, 7, 7.4], [-14, 7, 7.4], [-8, 5, 5]], RED, { n: 9 }));

    // ---- the girl
    person(k, 'g', BUILT.g, { ...GIRL, skin: SKIN.fair, face: { mood: 'glad', brow: 0xb07a34, lips: 0xc4604e }, hair: { style: 'none', color: 0xf0c558 }, hood: { color: SHAWL, up: true }, top: { color: SPOTTED, sleeves: 'tight', neck: 'none' }, skirt: { color: 0x6fa9c6, len: 47, pleats: 11, flare: 1.1, lining: 0x34607e }, legs: { shoe: 'none' }, hands: { L: 'fist', R: 'fist', color: 0xf8f4f2, lines: false }, apart: ['L'] });
    k.clay('g.smock', { parent: 'g.body', group: 'g', res: 1.5, turn: 0.2 }, (c) => c.sheet(round([[33, 6.6, 6.4], [30, 11, 9], [22, 13.4, 11.4], [4, 15.6, 14], [-14, 18.6, 17], [-31, 21, 19.4]], 16, 0.05), 1.2, (u, v, side) => (side > 0 ? 0x8f6f3e : dots(u * 100, v * 64))));
    for (const s of ['L', 'R'] as const) { k.clay(`g.sleeve${s}`, { parent: `g.arm${s}`, group: s === 'L' ? 'g.armL' : 'g', res: 1.8 }, (c) => c.plate([[-20, 5, 5.2], [-12, 6.4, 6.6], [-3, 6, 6.4], [2, 4, 4.6]], (x, y, z) => dots(Math.atan2(x, z) * 6, y + 40), { n: 9 })); k.clay(`g.cuff${s}`, { parent: `g.fore${s}`, group: s === 'L' ? 'g.armL' : 'g', res: 1.8 }, (c) => { c.plate([[-13, 4.8, 5], [-6, 5.4, 5.6], [2, 5, 5.2]], (x, y, z) => dots(Math.atan2(x, z) * 6, y + 20), { n: 9 }); c.plate([[-19, 3.6, 3.8], [-13, 4.2, 4.4]], 0xf8f4f2, { n: 8 }); }); }
    // Blond curls round her face, out of the shawl.
    k.clay('g.curls', { parent: 'g.skull', group: 'g.hair', res: 2.2, turn: 0.2 }, (c) => c.mirror(() => { for (const [x, y, z, q] of [[1.6, 17.6, 6.6, 2.4], [4.6, 16, 5, 2.4], [7, 12.6, 3, 2.3], [7.4, 8.8, 2.6, 2.1]] as const) c.at([x, y, z], [x * 9, x * 13, 20], () => c.plate([[-q * 0.8, q * 0.6, q * 0.6], [0, q, q], [q * 0.8, q * 0.6, q * 0.6]], 0xf0c558, { n: 6 })); }));
    k.clay('g.shawl', { parent: 'g.body', group: 'g.shawl', res: 1.8, turn: 0.2 }, (c) => c.sheet(round([[39, 7.4, 7.6, 1.2], [35, 10.6, 9.8, 1], [29, 15, 12.4, 0.6], [22, 16.6, 14, 0.6]], 14, 0.05), 1.3, (_u, _v, side) => (side > 0 ? 0x8c2a28 : SHAWL)));
    for (const [n, x, z] of [['shoeL', 56, 44], ['shoeR', 47, 34]] as const) k.clay(n, { at: [x, FLOOR - 1, z], rot: [0, -66, 0], group: 'g', res: 1.8 }, (c) => c.soft(1, () => { c.ball(0, 2.6, 4, [4, 3.4, 9], RED); c.ball(0, 5, -2, [3.6, 4, 4], RED); }));

    // ---- the watchman, on his round
    const beat = on(-86, 148, -352); person(k, 'w', { armR: [-46, 0, -16], foreR: [-58, 0, 0], armL: [4, 0, 8], foreL: [-14, 0, 0] }, { at: [beat[0], FLOOR + 26, -352], rot: [0, 168, 0], scale: 0.62, skin: SKIN.warm, hair: { style: 'short', color: 0x2a1d28 }, top: { color: 0x9ccbe0, sleeves: 'puff', belt: 0x4a4a68 }, skirt: { color: 0x5f7fa0, len: 20, flare: 1.1 }, legs: { color: 0x8fb4cc, shoe: 'shoe', shoeColor: 0x4a4a68 }, hands: { L: 'fist', R: 'fist' } });
    k.clay('w.spear', { parent: 'w.handR', at: [0, -4.6, 0], rot: [104, 0, 0], group: 'w', res: 1.6 }, (c) => { c.limb([0, -58, 0], [0, 58, 0], 1, 1, 0x5a4032); c.sheet(facet((u, v): V3 => [(u - 0.5) * 8 * Math.sin(Math.PI * (0.1 + 0.9 * v)), 56 + 16 * v, 0], 2, 3), 1, 0xd0d4da); });
  },
  tick(r: Rig, time) {
    const t = held(time, DRAWINGS), S = SNEEZE, breath = wave(t, 4);
    const [bow, nod, cx, cy, lean] = keys(t, [[0, 40, -14, 0, 0, 0], [0.12, 42, -10, 0, 0, 0], [0.15, 40, -15, 0, -1, 0], [0.18, 39, -15, 0, -1, 0], [0.2, 32, -10, 1, -3, 0], [0.225, 29, -16, 1, -3, 0], [0.245, 22, -30, 2, -4, 0], [S - 0.004, 21, -32, 2, -4, 0], [S + 0.012, 52, 26, -2, -9, -7], [S + 0.05, 49, 20, -1, -7, -3], [0.4, 45, 4, 0, -4, 0], [0.47, 34, -12, 0, -2, 0], [0.55, 33, -12, 4, -10, 8], [0.6, 36, -10, 8, -14, 12], [0.8, 36, -10, 8, -14, 12], [0.9, 39, -14, 0, -1, 0], [1, 40, -14, 0, 0, 0]]);
    const [hers, chin, hide] = keys(t, [[0, -2, -24, 0], [S - 0.02, -1, -23, 0], [S, 0, -23, 0], [S + 0.018, -11, -16, 0.5], [0.33, -10, -14, 0.5], [0.4, -1, -8, 1], [0.54, 0, -8, 1], [0.6, 6, -6, 0.2], [0.655, 12, 12, 0], [0.78, 12, 12, 0], [0.86, 0, -14, 0], [0.93, -2, -24, 0], [1, -2, -24, 0]]);
    const giggle = t > 0.37 && t < 0.56 ? Math.sin((t - 0.37) * 2 * Math.PI * 34) * smooth(0.37, 0.39, t) * smooth(0.56, 0.52, t) : 0;
    const now = act({ bow: bow + 0.7 * breath, nod, cx, cy, lean, hers: hers + 2.4 * giggle, chin: chin + 2 * giggle, hide });
    strike(r, 'b', BUILT.b, now.b); strike(r, 'g', BUILT.g, now.g); r.turn('g.skirt', 0.75 * (hers + 2), 0, 0); // Her skirt goes with her coat.
    r.move('his', now.at[0] - CUP[0], now.at[1] - CUP[1], 0); r.turn('his', 0, 0, -lean);
    const eyes = (n: string, shut: boolean) => { r.show(`${n}.blink`, shut); r.show(`${n}.face`, !shut); };
    eyes('b', (t > 0.215 && t < 0.35) || [0.07, 0.44, 0.7, 0.93].some((a) => Math.abs(t - a) < 0.009)); eyes('g', (t > 0.655 && t < 0.775) || (t > S && t < S + 0.03) || (t > 0.4 && t < 0.52) || [0.04, 0.18, 0.88].some((a) => Math.abs(t - a) < 0.009));
    // The gust goes through the flowers: his first, then the row, then the one on the stone.
    const gust = (late: number) => { const u = (((t - S - late) % 1) + 1) % 1; return u > 0.3 ? 0 : Math.sin(u * 72) * Math.exp(-u * 15) * smooth(0, 0.006, u); };
    ([['his', 0.004, 1, 0], ['row2', 0.012, 1.1, 0.3], ['row1', 0.026, 0.8, 0.5], ['row3', 0.024, 0.8, 0.1], ['row0', 0.042, 0.6, 0.7], ['tall.p', 0.056, 0.45, 0.4]] as const).forEach(([n, late, q, ph], i) => { const g = gust(late) * q, s = (i % 2 ? 1 : -1) * 3 * wave(t, 2, ph), root = n === 'tall.p' ? n : `${n}.posy`; r.turn(root, 14 * g, 0, -10 * g); r.turn(n === 'tall.p' ? 'tall.p/his.head' : `${n}.head`, 26 * g + s, 12 * g, -22 * g + s); });
    // The watchman paces off, starts, looks round, comes back a little to see, and takes up his round again.
    const round = (t: number) => keys(t, [[0, 0, 0, 0, 1, 0], [S - 0.01, 36, 0, 0, 1, 0], [S + 0.006, 37, 9, 0, 0, 0], [S + 0.022, 37, 0, 20, 0, 60], [0.34, 37, 0, 150, 0, 20], [0.4, 37, 0, 168, 0, 0], [0.42, 37, 0, 168, 1, 0], [0.6, 6, 0, 168, 1, 0], [0.62, 4, 0, 168, 0, 0], [0.7, 4, 0, 168, 0, 14], [0.76, 4, 0, 20, 0, 0], [0.8, 0, 0, 0, 0, 0], [0.84, -8, 0, 0, 1, 0], [1, 0, 0, 0, 1, 0]]), [walk, jump, round_, legs, peer] = round(t), pace = Math.max(-1, Math.min(1, (round(Math.min(1, t + 0.004))[0] - round(Math.max(0, t - 0.004))[0]) / 1.2));
    // One full stride to every twenty he walks, whichever way he goes, so his feet hold the ground; small steps on the spot while he turns.
    const step = Math.sin((walk / 20) * 2 * Math.PI) * legs, turning = Math.sin(t * 2 * Math.PI * 28) * (1 - legs) * (smooth(0.28, 0.29, t) * smooth(0.39, 0.38, t) + smooth(0.7, 0.71, t) * smooth(0.81, 0.8, t)); r.move('w', walk * 0.1, jump, -walk); r.turn('w', 0, -round_, 0);
    for (const [s, e] of [['L', 1], ['R', -1]] as const) { const up = Math.max(0, turning * e, -0.7 * e * legs * pace * Math.cos((walk / 20) * 2 * Math.PI)); r.turn(`w.leg${s}`, 11 * step * e - 16 * up, 0, 0); r.turn(`w.shin${s}`, 14 * legs * (1 - e * step) + 30 * up, 0, 0); } r.turn('w.armL', -14 * step, 0, 0); r.turn('w.head', 0, -peer, 0);
    for (let i = 0; i < 4; i++) r.move(`sky${i}`, 24 * wave(time, 1, i * 0.27), 0);
    r.camera(4 * wave(time, 1), 2 * wave(time, 2, 0.3), 0);
  },
  audio: { root: 'F3', scale: 'major', space: 0.35, layers: [{ type: 'birdsong', gain: 0.3 }, { type: 'breeze', gain: 0.2 }, { type: 'musicbox', gain: 0.24 }], events: [{ type: 'sigh', gain: 0.6, at: 0.2 }, { type: 'whoosh', gain: 0.45, at: SNEEZE - 0.025 }, { type: 'laugh', gain: 0.2, at: 0.4 }, { type: 'dove', gain: 0.2, at: [0.1, 0.8] }] },
});
