/**
 * Knight of Pentacles. The one who does not gallop. A great black horse and its rider stand at the edge of a ploughed field like a monument to themselves.
 * Once a loop the horse stamps: the ground shakes, the crows go up from the furrows, the coin leaps off his fingers, turns over in the air and
 * lands where it was. He has not moved.
 * Kept from Smith's card: yellow sky, black horse with red harness and feathered hooves, oak leaves on helm and bridle, steel under a dark coat with
 * red stripes, red gauntlets, orange cloth behind the leg, the coin balanced on an open hand, dark red furrows running up to two trees.
 */
import type { Clay, P2, V3 } from '../../engine/clay';
import { curve } from '../../engine/clay';
import { noise } from '../../engine/color';
import { defineScene, ease, held, keys, onCard, wave } from '../../engine/kit';
import { horse, rideHorse } from '../../models/horse';
import { knight } from '../../models/knight';
import { boulders, ridge, tuft, turf } from '../../models/nature';
import { reach, strike, type Pose } from '../../models/people';
import { roundTree } from '../../models/plants';
import { pentacle } from '../../models/regalia';
import { fitting, gorget, inSaddle, locks, onNeck, plateArm, sallet, SEAT, squire, STOCK, type Carry, type Ride } from '../../models/riders';

const LOOP = 10, DRAWINGS = 80, H = 341, TILT = 2, FLOOR = 0;
const on = (x: number, y: number, z: number): V3 => onCard(x, y, z, H, TILT);
const STEEL = 0x9cc6dc, RED = 0xc9343a, INK = 0x241a26, COAT = 0x3c1f2a, GLOVE = 0xc23a42, ORANGE = 0xe08a48, BROWN = 0x4a2c2c;

// ---- horse and rider
const RIDE: Ride = { at: [-41, FLOOR, 0], horse: 1.63, size: 1.34, seat: [5.4, 4] };
const NECK: Carry = { turn: 2, shift: [-2, -6], size: 0.95 }, HEAD = { turn: -27, size: 1.06 }, EARS = 64;
/** The open hand, and the coin that stands on it. */
const HAND = on(27, 221, 25), COIN = on(38, 243, 25), R = 20;
const LEGS: Pose = ([['footL', 1], ['footR', -1]] as const).reduce((p, [f, s]) => reach(p, SEAT, f, inSaddle(s < 0 ? [20, 89, 40] : [10, 93, -40], RIDE), { bend: [0.4 * s, 0.4, 0.9] }), { body: [2, 0, 0], head: [2, 0, 0], footL: [-30, 0, 0], footR: [-30, 0, 0] } as Pose);
/** `dip` lets the hand give under the coin. */
const sit = (breath: number, dip: number): Pose => ({ ...reach(reach({ ...LEGS, body: [2 - breath, 0, 0] }, SEAT, 'handR', inSaddle([HAND[0], HAND[1] - dip, HAND[2]], RIDE), { bend: [-0.45, -1, -0.25] }), SEAT, 'handL', inSaddle([0, 189, -8], RIDE), { grip: [0.5, 0.75, -0.1], bend: [0.8, -0.7, -0.6] }), handR: [34, 0, 0] });
const SITS = sit(0, 0);

/** Red straps with black studs, painted on the horse itself: one over the croup, one behind the saddle, one along the flank. Coordinates of the standing horse. */
const straps = (c: Clay): void => {
  const stud = (u: number, d: number): number => (((u + 90) % 4.2) < 1.5 && Math.abs(d) < 0.8 ? INK : RED), X = (y: number) => -31.5 + (106 - y) * 0.14, Y = (x: number) => 76.6 + (x + 11) * 0.06;
  c.tint(() => {
    c.shape([-40, 66, -40, -20, 115, 40], (x, y) => Math.max(Math.abs(x - X(y)) - 1.7, 66 - y), (x, y) => stud(y, x - X(y)));
    c.shape([-18, 50, -40, -6, 115, 40], (x) => Math.abs(x + 11.4) - 1.7, (x, y) => stud(y, x + 11.4));
    c.shape([-60, 70, -40, -11, 82, 40], (x, y) => Math.max(Math.abs(y - Y(x)) - 1.8, x + 11), (x, y) => stud(x, y - Y(x)));
  });
};
/** Light combed through a black coat. */
const gleam = (c: Clay, at: readonly (readonly number[])[]): void => { c.tint(() => { for (const [x, y, l, a] of at) { const C = Math.cos(a / 57.3), S = Math.sin(a / 57.3); c.shape([x - l, y - l, -40, x + l, y + l, 40], (X, Y) => { const u = (X - x) * C + (Y - y) * S, v = (Y - y) * C - (X - x) * S; return Math.max(Math.abs(v) - 1.2 * (1 - (2 * u / l - 1) ** 2), -u, u - l); }, 0x6d677c); } }); };
/** Long hair over the hooves. */
const feathers = (c: Clay): void => { c.soft(0.5, () => { for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283, C = Math.cos(a), S = Math.sin(a), l = 1 + 0.16 * Math.sin(i * 2.4); c.tube([[C * 2.6, -5 - (i % 3) * 3, S * 2.8], [C * 5, -16, S * 5], [C * 7.4 - 0.6, -25 * l, S * 7.2], [C * 8.4 - 0.4, -31 * l, S * 8]], [1.6, 2.8, 2.6, 0.4], [0x2c2733, 0x4c4658, 0x393344][i % 3], 0.7); } }); };

/** An oak leaf, `s` long, growing along `a` degrees in the plane of the picture (0 = toward the nose, 90 = up), seen from side `x`. */
const LOBES: readonly P2[] = [[0, 0], [0.1, 0.1], [0.27, 0.14], [0.31, 0.25], [0.15, 0.33], [0.38, 0.42], [0.4, 0.55], [0.17, 0.6], [0.3, 0.7], [0.29, 0.82], [0.13, 0.84], [0.1, 0.96], [0, 1]];
const oak = (c: Clay, p: V3, a: number, s: number, x: number, col: number): void => { c.at(p, [0, -90, 0], () => c.at([0, 0, 0], [0, 0, a - 90], () => { const o = [...LOBES, ...LOBES.slice(1, -1).reverse().map(([u, v]): P2 => [-u, v])].map(([u, v]): P2 => [u * s * 1.15, v * s]); c.prism(o, 'z', -x * 0.45 - 0.45, -x * 0.45 + 0.45, col); c.tint(() => c.limb([0, s * 0.08, 0], [0, s * 0.8, 0], 0.34, 0.2, 0x34451f, 8)); })); };

// ---- the land, as heights on the card: a green knoll under him, the field behind it climbing to the right
/** Card height of the field's far edge. */
const brow = (x: number): number => 35 + 17 * ease((x + 30) / 125) - 14 * ease((x - 130) / 260) + 3 * noise(x / 70, 3) * ease((Math.abs(x) - 104) / 60);
const NEAR = -62, FAR = -250, card = (x: number, z: number) => (x * 760) / (760 - z);
const knoll = (x: number, z: number): number => FLOOR + 1.5 * (noise(x / 50, z / 40) - 0.5) + 5 * Math.exp(-(((x + 30) / 70) ** 2)) * ease((-z - 18) / 40) - 40 * ease((-z - 52 + Math.min(45, Math.max(0, Math.abs(x + 22) - 70) * 0.7)) / 40);
/** 0 at the near edge of the field, 1 at its brow. */
const up = (z: number) => (NEAR - z) / (NEAR - FAR);
const field = (x: number, z: number): number => { if (z > NEAR) return on(0, 8, NEAR)[1] - (z - NEAR) * 0.1; const v = up(z), X = card(x, z); return on(0, 8 + (brow(X) - 8) * Math.min(1, v), z)[1] - Math.max(0, v - 1) * 90; };
const earth = (x: number, z: number): number => {
  const X = card(x, z), v = up(z), pink = X > 58 + 22 * v + 8 * noise(z / 14, 2) && v < 0.5; if (pink) return noise(x / 24, z / 9) > 0.55 ? 0xe0a0a4 : 0xcf8890;
  const q = v * 7.5 + 0.35 * Math.sin(X / 34) + 0.2 * noise(X / 20, 5), f = q - Math.floor(q); return f < 0.34 ? 0x35141f : Math.floor(q) % 2 ? 0x94403f : 0x7c3438;
};
/** When the hoof lands, and where the crows were feeding (on the card). */
const STAMP = 0.445, CROWS: readonly (readonly [number, number])[] = [[72, 36], [84, 33], [58, 30], [93, 41]];

export default defineScene({
  loop: LOOP,
  build(k) {
    k.tilt(TILT);
    k.hold(DRAWINGS);
    k.sky({ stops: [[-0.2, 0xf7ecae], [0.02, 0xf6e88e], [0.16, 0xf3de58], [1, 0xecd040]] });
    k.light({ dir: [0.36, 0.62, 0.7], tones: 'day', area: { r: 200, at: [0, 130, 0] }, fog: { color: 0xf3e48e, near: 1000, far: 3000, max: 0.5 } });
    k.world({ eye: [-30, 130, 540], at: [0, 158, 0], fit: [262, 336], yaw: 40, pitch: [-10, 32] });

    k.land({ rect: [-640, -130, 640, 420], cell: 6, height: knoll, color: turf([0x6f9a4a, 0x7fa854, 0x5b8644], { size: 80, mark: 0x35502f, marks: 0.24 }) });
    k.land({ rect: [-900, -330, 900, NEAR + 84], cell: 7, height: field, color: earth });
    ridge(k, 'hills', { at: [on(-70, 33, -330)[0], on(0, 30, -330)[1], -330], w: 330, h: 46, d: 50, peaks: 5, seed: 7, colors: [0x7fae5a, 0x5e8e4c], top: (u) => 0.4 + 0.6 * Math.exp(-(((u - 0.36) / 0.1) ** 2)) });
    ridge(k, 'far0', { at: [-560, on(0, 24, -480)[1], -480], w: 800, h: 70, d: 90, peaks: 7, seed: 4, colors: [0x8fb864, 0x6f9c56], top: (u) => 1 - 0.55 * u }); ridge(k, 'far1', { at: [560, on(0, 26, -480)[1], -480], w: 800, h: 70, d: 90, peaks: 7, seed: 9, colors: [0x8fb864, 0x6f9c56], top: (u) => 0.45 + 0.55 * u });
    for (const [i, [x, h]] of [[78, 17], [93, 20], [100, 15], [150, 22], [-150, 20], [-164, 15]].entries()) { const z = FAR + 4, X = on(x, 40, z)[0]; roundTree(k, `t${i}`, { at: [X, field(X, z) - 1, z], h: h * 1.15, w: h * 1.5, trunk: 0.1, seed: i, far: true, greens: [0x2f3f2c, 0x3b4f33, 0x222f25, 0x4c6340] }); }
    boulders(k, 'stone', { at: [-90, knoll(-90, 60) - 4, 60], w: 38, h: 13, n: 3, res: 0.6, seed: 5, colors: [0x4c4a52, 0x2e2c38] });
    for (const [i, [x, z, s]] of [[-86, 34, 1], [66, 12, 0.9], [112, 44, 1.2], [-150, -10, 1.2], [160, 10, 1.1]].entries()) tuft(k, `g${i}`, { at: [x, knoll(x, z) - 1, z], scale: s, color: 0x5f8a40, flip: i % 2 > 0 });

    // The horse: black, heavy, hung with red.
    const local = (x: number, y: number, f: (c: Clay) => void) => (c: Clay) => { c.at([-x, -y, 0], 0, () => f(c)); };
    // The model's surcoat ends at the hip here: bare steel from there on.
    const bare = (c: Clay) => { c.cut(() => c.shape([-14, -17, -14, 14, 5, 14], (x, y, z) => Math.max(7.6 - Math.hypot(x, z - 0.3), -16.6 - y, y - 4.6), STEEL)); c.metal(() => c.tint(() => c.box(0, -7, 0, 24, 19, 24, 0, STEEL))); };
    const kit = fitting(k, {
      ...STOCK('k'), 'h.mane': false, 'h.lock': false, 'h.reins': false, 'k.handR.s': false, 'k.legR.s': bare, 'k.legL.s': bare,
      'h.body': local(4, 84, (c) => { straps(c); gleam(c, [[41, 94, 14, -62], [47, 90, 15, -68], [37, 82, 13, -58], [43, 74, 11, -52], [52, 86, 12, -76]]); }),
      'h.rump': local(-12, 92, (c) => { straps(c); gleam(c, [[-38, 103, 15, -100], [-24, 103, 14, -95], [-20, 98, 15, -92], [-37, 86, 12, -98], [-26, 90, 12, -94], [-44, 98, 14, -104], [-50, 90, 13, -106]]); }),
      'h.h1r': local(-36, 84, straps), 'h.h1l': local(-36, 84, straps), 'h.f3r': feathers, 'h.f3l': feathers, 'h.h3r': feathers, 'h.h3l': feathers,
    });
    horse(kit, 'h', { at: RIDE.at, scale: RIDE.horse, gait: 'stand', harness: 'plain', wind: 2, coat: [0x14111a, 0x1c1824, 0x2a2532, 0x332d3b, 0x443e50], mane: [0x17131d, 0x2a2531, 0x393342, 0x4c4658, 0x6d677c], tack: { strap: RED, bridle: RED, saddle: 0x33252c, rim: 0xb48c4c, heart: 0, low: 93 } });
    locks(k, 'h', { colors: [0x2a2531, 0x5f5972, 0x332d3b, 0x2a2531, 0x8a849c, 0x3c3646], length: 1.05, neck: 'proud', cycles: 4 });
    // The strap behind the saddle hangs on below the belly and ends in a knot.
    for (const s of [1, -1] as const) { k.pivot(`strap${s}`, { parent: 'h.body', at: [-15.4, -14, 15.5 * s] }); k.clay(`strap${s}.s`, { parent: `strap${s}`, group: 'strap', res: 2 }, (c) => { c.box(0, -8, 0, 3.2, 20, 1, 0.2, (_x, y) => (((y + 90) % 4.2) < 1.5 ? INK : RED)); c.ball(0, -19, 0, [2.8, 1.8, 2], RED); for (const [x, y] of [[-2.4, -22], [2.2, -22], [0, -24.4], [0, -21.6]]) c.ball(x, y, 0, 1.7, INK); }); }
    // Broad red rein, notched with black, and a thin one above it.
    const neck = (x: number, y: number, z: number): V3 => onNeck([x, y, z], RIDE, NECK);
    for (const s of [1, -1] as const) k.clay(`rein${s}`, { parent: 'h.neck', group: 'rein', res: 2 }, (c) => {
      const top: V3[] = [[1, 189, 12 * s], [20, 182, 26 * s], [42, 173, 24 * s], [62, 161, 11 * s]], low: V3[] = [[2, 184, 14 * s], [18, 172, 30 * s], [38, 158, 27 * s], [58, 143, 13 * s]];
      c.sheet((u, v) => { const a = curve(top, v * 3), b = curve(low, v * 3), w = 0.45 + 0.55 * v; return neck(a[0] + (b[0] - a[0]) * u * w, a[1] + (b[1] - a[1]) * u * w, a[2] + (b[2] - a[2]) * u * w); }, 1.1, (u, v) => (u < 0.16 || u > 0.9 ? RED : ((v * 13) % 1) < 0.42 ? INK : RED));
      c.tube(([[1, 190, 12 * s], [24, 186, 22 * s], [46, 179, 18 * s], [66, 166, 10 * s]] as V3[]).map(([x, y, z]) => neck(x, y, z)), 0.7, RED); c.tube([neck(58, 143, 13 * s), neck(60, 138, 12 * s), neck(57, 134, 12 * s)], [1.4, 1, 0.5], INK);
    });

    // The knight.
    knight(kit, 'k', SITS, { parent: 'h.seat', at: [RIDE.seat![0], RIDE.seat![1], 0], rot: [0, 90, 0], scale: RIDE.size, seated: true, group: 'k', steel: STEEL, cloth: COAT, charge: COAT, skin: 0xe8a266, glove: GLOVE, face: squire({ skin: 0xe8a266, hair: 0x2c1c22, lips: 0xb0483e, curls: false, profile: true }), without: ['sword', 'cape', 'plume'], beats: 2 });
    sallet(k, 'k', { steel: STEEL, visor: { out: [[-7.4, 11.4], [-6.2, 14], [-1, 21], [4, 19.8], [9.4, 16.2], [10, 14.2], [9.2, 13.2], [-4.6, 5.6], [-7, 6.6]], hinge: [-5.2, 9], wide: [9.2, 6], slits: [[[-1.4, 13], [2.2, 19], 1], [[1.4, 13.4], [5.8, 17.8], 1.1]] }, rim: [[-13, -2.6], [9.8, 14.4]], guard: [-14.6, -2.2], chin: [-2.3, 2.4] });
    gorget(k, 'k', STEEL);
    plateArm(k, 'k', 'R', { steel: STEEL, shoulder: 'lames' }); plateArm(k, 'k', 'L', { steel: STEEL, shoulder: 'lames' });
    // The coat: near black, red stripes from neck to hem, a red belt.
    const stripe = (u: number): number => { const q = u - Math.floor(u); return q < 0.2 ? RED : q < 0.62 ? COAT : 0x2a1822; };
    k.clay('coat', { parent: 'k.body', group: 'coat', res: 1.9 }, (c) => {
      const cut: V3[] = [[-5, 11.8, 9.8], [2, 10.4, 8.6], [10, 11.2, 9.2], [21, 13, 10.2], [28, 11.8, 8.8], [32, 7.6, 7]];
      c.sheet((u, v) => { const q = curve(cut, v * 5), a = (u * 2 - 1) * Math.PI; return [Math.sin(a) * q[1], q[0], Math.cos(a) * q[2]]; }, 1.2, (u, v) => { const y = curve(cut, v * 5)[0]; return Math.abs(y - 2) < 1.3 ? RED : stripe(u * 16 + 0.12 * Math.sin(y * 0.6)); });
    });
    for (const [s, x] of [['R', -1], ['L', 1]] as const) {
      // Tail of the coat behind the thigh, orange cloth before it, and under that a fringe in two tabs.
      const hang = (n: string, rows: readonly (readonly number[])[], group: string, paint: (z: number, y: number) => number) => k.clay(`${n}${s}`, { parent: 'k.hips', group, res: 1.7, wave: { from: [0, -10, 0], along: [0, -36, 0], amp: [0.7, 0, 0.8], cycles: 2, waves: 0.5 } }, (c) => {
        const N = rows.length - 1, row = (v: number): number[] => { const q = Math.min(N - 1e-3, v * N), i = Math.floor(q), f = q - i; return rows[i].map((a, j) => a + (rows[i + 1][j] - a) * f); };
        c.sheet((u, v) => { const [y, a, b, out] = row(v); return [x * (out + 0.7 * Math.sin(u * 9)), y, a + (b - a) * u]; }, 1.2, (u, v) => { const [y, a, b] = row(v); return paint(a + (b - a) * u, y); });
      });
      hang('tail', [[3, -9.6, 7, 10.8], [-5, -10, 9, 16], [-12, -9.4, 5, 18.6], [-24, -7, 1.6, 19.4], [-36, -5, 1, 19.6], [-46, -3.4, 0.4, 19]], 'coat', (z, y) => { const q = (z * 0.36 + y * 0.03 + 9) % 1; return q < 0.24 ? 0x8c4a34 : q < 0.6 ? COAT : 0x2a1822; });
      hang('cloth', [[-9, -4, 11, 15], [-20, -3, 11.4, 17.8], [-32, -2, 10.6, 18.2], [-44, -1, 9.6, 18]], 'cloth', (z, y) => { const q = Math.sin(z * 1.25 + 0.5 * Math.sin(y * 0.16)), deep = ease((-y - 26) / 12); return q > 0.72 - 0.5 * deep ? BROWN : ORANGE; });
      for (const [i, z] of [-0.4, 5].entries()) hang(`tab${i}`, [[-42, z, z + 4.6, 17.2], [-55, z + 0.4, z + 4.4, 17]], 'cloth', (_z, y) => (((-y * 0.42) % 1) < 0.3 ? BROWN : 0xd98a56));
    }
    // Red gauntlets with studs, the right one open.
    for (const s of ['L', 'R'] as const) k.clay(`cuff${s}`, { parent: `k.fore${s}`, group: 'glove', res: 2 }, (c) => c.plate([[-18.4, 3.4, 3.7], [-15, 4.6, 4.9], [-9.6, 6, 6.3]], (x, y, z) => { const a = Math.atan2(x, z) * 3.2, i = Math.floor(y / 2.4), u = a + (i & 1) * 0.5; return Math.hypot((u - Math.floor(u) - 0.5) * 2, y / 2.4 - i - 0.5) < 0.3 ? 0x5e1a26 : GLOVE; }, { n: 10 }));
    k.clay('palm', { parent: 'k.handR', group: 'glove', res: 2.4 }, (c) => c.soft(0.8, () => {
      c.plate([[-7, 3.2, 1.5, 0, 0.1], [-4, 3.5, 1.8], [0.6, 2.4, 2.2]], GLOVE, { n: 8, turn: 22.5 });
      for (const [i, x] of [-2.5, -0.85, 0.8, 2.4].entries()) c.tube([[x, -6, 0], [x * 1.1, -9.4, -0.7 - i * 0.3], [x * 1.12, -12.4 + Math.abs(i - 1) * 0.8, 0.1 - i * 0.4]], [1.15, 1.05, 0.7], GLOVE);
      c.tube([[-2.4, -2, 0.8], [-4.2, -5, 2.4], [-4.2, -8, 4]], [1.4, 1.2, 0.8], GLOVE);
    }));
    // The coin.
    k.pivot('coin', { at: COIN }); pentacle(k, 'coin.p', { parent: 'coin', r: R, gold: 0xf7d648, line: 0x3a2024 });

    // Oak: a bunch on the helm, a sprig on the bridle.
    const OAK = [0x3f5a28, 0x5d7c34, 0x86883c, 0x9aac50];
    k.clay('plume', { parent: 'k.skull', group: 'oak', at: [0, 15.4, -9], res: 2.2, shade: 0.5, wave: { from: [0, 0, 0], along: [0, 6, -14], amp: [0.6, 0.5, 0], cycles: 4, waves: 0.4 } }, (c) => {
      c.at([0, -0.6, 0], [-40, 0, 0], () => c.metal(() => c.plate([[-2, 1.9, 1.9], [1.6, 1.5, 1.5]], 0xe8c050, { n: 8 })));
      for (let i = 0; i < 20; i++) { const s = i % 8 > 3 ? 1 : -1, a = 62 + ((i * 61) % 176), r = 0.6 + ((i * 5) % 7) * 0.95; oak(c, [s * (0.5 + (i % 4) * 1.3), 1.4 + Math.sin(a / 57.3) * r * 1.15, -1.6 + Math.cos(a / 57.3) * r * 1.35], a + 20 * Math.sin(i * 2.7), 6.4 + (i % 3) * 0.8, s, OAK[i % 4]); }
    });
    k.clay('sprig', { parent: 'h.poll', group: 'oak', at: [1, 8.4, 0], rot: [0, 90, 0], res: 2, shade: 0.5 }, (c) => { for (const [i, [a, x]] of [[92, 1.6], [58, 2.6], [128, 2.2], [88, -1.8], [54, -2.8], [132, -2.4]].entries()) oak(c, [-x, 0, 0], a, 12 - (i % 3), -Math.sign(x), OAK[i % 4]); c.ball(-2.6, 3, 2, 1.7, 0xb8743c); });

    // Crows in the furrows.
    CROWS.forEach(([x, y], i) => {
      const n = `crow${i}`; let z = NEAR - 4; while (z > FAR && on(x, y, z)[1] > field(on(x, y, z)[0], z)) z -= 2;
      const p = on(x, y, z); k.pivot(n, { at: [p[0], field(p[0], z) + 3.4, z], rot: [0, i % 2 ? 160 : 24, 0], scale: 1.15 });
      k.clay(`${n}.b`, { parent: n, group: 'crows', ink: false, shadow: false, res: 1.4 }, (c) => { c.limb([-3.6, -0.6, 0], [2.6, 0.8, 0], 1.3, 2, 0x2a2434); c.ball(4.2, 2.4, 0, 1.6, 0x2a2434); c.limb([5.4, 2.4, 0], [8, 1.8, 0], 0.7, 0.2, 0x4a4456); c.limb([-3.4, -0.6, 0], [-8, -1.8, 0], 1.3, 0.7, 0x1c1826, 0.5); });
      for (const s of [1, -1]) k.clay(`${n}.w${s}`, { parent: n, group: 'crows', at: [0.6, 1.2, 0.9 * s], ink: false, shadow: false, res: 1.4 }, (c) => c.sheet((u, v) => [2.6 - 5.4 * v - 3 * u * u, 0.4 * Math.sin(u * 3), s * u * 11], 0.8, (u) => (u > 0.7 ? 0x1c1826 : 0x2a2434)));
    });
    // What the hoof throws up.
    for (let i = 0; i < 8; i++) k.clay(`clod${i}`, { group: 'clod', res: 1.2, shadow: false }, (c) => c.plate([[-2, 1.6, 1.4], [0, 2.6, 2.2], [1.8, 1.2, 1.2]], i % 3 ? 0x5a3a2c : 0x3d2a26, { n: 5 }));
  },
  tick(r, time) {
    const t = held(time, DRAWINGS), breath = wave(t, 3);
    rideHorse(r, 'h', t, 'stand');
    r.scale('h.neck', NECK.size); r.scale('h.poll', HEAD.size); r.move('h.neck', NECK.shift[0], NECK.shift[1]);
    // The knee comes up slowly, hangs, and goes down like a hammer.
    const [lift, hit, coin] = keys(t, [[0, 0, 0, 0], [0.32, 0, 0, 0], [0.4, 1, 0, 0], [0.425, 1.08, 0, 0], [STAMP, 0, 1, 0], [0.48, 0, 0.35, 0.5], [0.52, 0, 0.12, 0.86], [0.56, 0, 0, 1], [1, 0, 0, 1]]);
    r.turn('h.f1r', 0, 0, 30 * lift); r.turn('h.f2r', 0, 0, 16 * lift); r.turn('h.f3r', 0, 0, -84 * lift); r.turn('h.f4r', 0, 0, -22 * lift);
    // Planted well back, like a horse on parade.
    for (const s of ['l', 'r']) { r.turn(`h.h1${s}`, 0, 0, -8); r.turn(`h.h4${s}`, 0, 0, 8); }
    r.turn('h.body', 0, 0, 0.7 * lift - 0.5 * hit); r.move('h.body', 0, 0.35 * breath - 0.9 * hit);
    r.turn('h.neck', 0, 0, NECK.turn + 0.9 * breath + 5 * lift - 5 * hit); r.turn('h.poll', 0, 0, HEAD.turn - 0.8 * breath - 7 * lift + 7 * hit);
    const [ear, ear2] = keys(t, [[0, 0, 0], [0.1, 0, 0], [0.13, 1, 0], [0.17, 0, 0], [0.4, 0.5, 0.8], [0.6, 0, 0], [0.8, 0, 0], [0.83, 0, 1], [0.87, 0, 0], [1, 0, 0]]); r.turn('h.earr', 0, 0, EARS - 30 * ear); r.turn('h.earl', 0, 0, EARS - 16 - 22 * ear2); r.scale('h.earr', 1.5); r.scale('h.earl', 1.5);
    r.turn('h.tail', 0, 0, 5 * wave(t, 1) + 4 * wave(t, 3)); r.turn('sprig', 0, 0, 3 * wave(t, 3) + 9 * hit * wave(t, 20));
    for (const s of [1, -1]) r.turn(`strap${s}`, 0, 0, 1.5 * wave(t, 2) + 7 * hit * wave(t, 20));
    // He rides it out without a glance. Only the oak on his helm shakes.
    strike(r, 'k', SITS, sit(0.5 * breath, 1.6 * hit)); r.turn('plume', 10 * hit * wave(t, 20) + 1.5 * wave(t, 3, 0.2), 0, 0);
    // The coin goes up, turns once, and is back.
    const air = Math.max(0, Math.min(1, (t - STAMP) / (0.56 - STAMP))); r.move('coin', 0, 30 * 4 * air * (1 - air) + 0.4 * breath); r.turn('coin', 0, 360 * coin, 0);
    // Crows: up at the stamp, away over the right edge, back from the left when all is quiet.
    CROWS.forEach((_, i) => {
      const n = `crow${i}`, [go] = keys(t, [[0, 0], [STAMP + 0.01 + i * 0.007, 0], [0.62 + i * 0.012, 1], [1, 1]]), [back] = keys(t, [[0, 0], [0.76 + i * 0.018, 0], [0.9 + i * 0.018, 1], [1, 1]]), fly = go > 0 && back < 1, side = i % 2 ? 160 : 24, out = 1 - back;
      const [x, y] = back > 0 ? [-260 * out, 90 * out ** 1.6] : [230 * go ** 1.3, 110 * go ** 0.8]; if (fly) { r.move(n, x, y, -20 * (back > 0 ? out : go)); r.turn(n, 0, 8 - side, back > 0 ? -14 * out : 22 * (1 - go)); }
      const flap = wave(t, 40, i * 0.3); for (const s of [1, -1]) r.turn(`${n}.w${s}`, fly ? -s * (12 + 38 * flap) : s * 62, fly ? 0 : s * 58, 0);
      if (!fly) r.turn(n, 0, 0, -26 * Math.max(0, wave(t, 5, i * 0.23)) ** 3);
    });
    for (let i = 0; i < 8; i++) { const u = (t - STAMP) / (0.09 + 0.01 * (i % 3)), ok = u > 0 && u < 1, a = -0.5 + (i / 7) * 4.1; r.show(`clod${i}`, ok); if (ok) { r.move(`clod${i}`, 26 + Math.cos(a) * (6 + 26 * u), 2 + 64 * u * (1 - u) * (0.6 + 0.5 * Math.sin(i * 2.3)), 22 + 10 * Math.sin(i * 1.7) * u); r.turn(`clod${i}`, 200 * u, 90 * i, 160 * u); r.scale(`clod${i}`, 1.3 - 0.4 * u); } }
    const [jolt] = keys(time, [[0, 0], [STAMP, 0], [STAMP + 0.012, 1], [0.5, 0], [1, 0]]); r.camera(3 * wave(time, 1), -3 * jolt * Math.cos(time * 400), 0, 0.5 * jolt);
  },
  audio: { root: 'D3', scale: 'major', space: 0.35, layers: [{ type: 'breeze', gain: 0.35 }, { type: 'crickets', gain: 0.3 }, { type: 'drone', gain: 0.16, tone: 0.3 }], events: [{ type: 'horse', gain: 0.7, at: 0.36 }, { type: 'thud', gain: 0.34, at: 0.445 }, { type: 'hoof', gain: 0.36, at: 0.445 }, { type: 'crow', gain: 0.25, at: 0.47 }, { type: 'coin', gain: 0.25, at: 0.56 }] },
});
