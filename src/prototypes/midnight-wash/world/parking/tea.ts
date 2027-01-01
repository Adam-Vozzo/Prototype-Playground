import type { Rgb } from '../../core/types';
import { K } from '../../paint/mesher';
import { LEAF } from '../../paint/surfaces/nature-atlas';
import { cat, CLOTH } from '../parking-people';
import { broad, GREEN, limb, stand, sugi, tone } from '../places/touge-plants';
import { boulder, jizo, lantern, roof, STONE, torii, VERMILION, type Spot } from '../places/touge-props';
import { signs } from '../signs';
import { DARK, S, W, type Kit, type Site } from './kit';

/** Kirimi Pass: a thatched tea house where the road tops out, with no street lamps, only its own. */
const Q: Spot = { x: 0, y: 0, z: 0, heading: Math.PI / 2, side: 1 };
/** The hill behind: flat to z = -17, then up. */
const hill = (x: number, z: number): number => { const u = Math.max(0, -17 - z), side = Math.max(0, Math.abs(x - 6) - 30) * 0.12; return u * 0.46 + Math.sin(x * 0.21 + z * 0.13) * Math.min(1, u / 8) * 0.8 + side; };

function* build(k: Kit): Generator<void, void> {
  const { m, g, r, near, box, face, round } = k, timber = W([0.2, 0.125, 0.09], K.WOOD), honey = W([0.42, 0.26, 0.15], K.WOOD, 0, 0.5);
  k.tar(-18, -6.4, 24, 6, 1); k.tar(-18, 6, 24, 34, 14); k.tar(-60, -6.4, -18, 34, 14); k.tar(24, -6.4, 66, 34, 14); k.bays(-2, 4);
  // Trodden earth in front of the house, moss where nobody walks.
  yield; k.floor(W([0.2, 0.15, 0.1], K.SOIL, 0, 0.4), -20, -17, 30, -6.4, 1.2, 0.02); m.use(W([0.12, 0.15, 0.08], K.SOIL, 0, 0.3)).near(S(0), 60, 0); m.quad([-90, 0, -6.4], [-20, 0, -6.4], [-20, 0, -17], [-90, 0, -17]); m.quad([30, 0, -6.4], [90, 0, -6.4], [90, 0, -17], [30, 0, -17]);
  yield; for (let x = -90; x < 90; x += 6) for (const [a, b] of [[-17, -21], [-21, -27], [-27, -36], [-36, -50], [-50, -70]] as const) { const v = (u: number, z: number): [number, number, number] => [u, hill(u, z), z]; m.use(W([0.1, 0.13, 0.08], K.SOIL, 0, 0.3)).near(S(x), 40, 1); m.quad(v(x, a), v(x + 6, a), v(x + 6, b), v(x, b)); }
  // Stones along the edge of the tarmac.
  yield; for (let x = -20; x < 34; x += 0.95) { near(x, -6.6); m.use(W([0.4, 0.4, 0.4], K.STONE, 0, r.next())); boulder(m, r, x + r.range(-0.2, 0.2), 0, -6.5 + r.range(-0.12, 0.12), r.range(0.34, 0.5), r.range(0.13, 0.22), r.range(0.24, 0.32)); yield; }

  // ── The house: a raised floor open along the front, paper screens at the back and sides, a deep thatched roof on dark posts.
  const X = 9.4, L = 9.6, F = 0.5, Z0 = -10.2, Z1 = -14.8, x0 = X - L / 2, x1 = X + L / 2;
  yield; for (let x = x0; x <= x1 + 0.1; x += L / 4) for (const z of [Z0, Z1]) { near(x, z); m.use(W([0.3, 0.3, 0.31], K.STONE)); boulder(m, r, x, 0.05, z, 0.3, 0.16, 0.3, false); box(timber, x, 0.15, z, 0.19, 3, 0.19); }
  yield; box(honey, X, F - 0.12, (Z0 + Z1) / 2 + 0.1, L + 0.3, 0.12, Z0 - Z1 + 0.2, 0, true); for (let x = x0; x < x1; x += 0.8) box(DARK, x + 0.4, 0.1, Z0 - 0.3, 0.09, F - 0.2, 0.09);
  // A step along the front that everyone sits on.
  yield; box(W([0.46, 0.29, 0.17], K.WOOD, 0, 0.6), X, F - 0.07, Z0 + 0.45, L, 0.07, 0.72, 0, true); for (let x = x0 + 0.3; x < x1; x += 1.8) box(timber, x, 0.02, Z0 + 0.7, 0.1, F - 0.09, 0.1);
  yield; face(W([0.96, 0.62, 0.3], K.PLASTER, 0.52), x0 + 0.1, F, x1 - 0.1, 3.0, Z1 + 0.12); m.near(S(X), -12, 3).use(W([0.6, 0.36, 0.18], K.WOOD, 0.32)); m.quad([x0, 3.0, Z0], [x1, 3.0, Z0], [x1, 3.0, Z1], [x0, 3.0, Z1]);
  const shoji = (a: number, b: number, z: number, glow: number): void => { m.near(S(a), z, 1.5).use(W([0.3, 0.27, 0.25], K.SHOJI, glow, r.next())); m.quad([a, F, z], [b, F, z], [b, 2.45, z], [a, 2.45, z], { uv: [0, 0, b - a, 1.95] }); };
  yield; shoji(x0 + 0.1, x0 + 1.2, Z0 - 0.02, 0.8); shoji(x1 - 1.95, x1 - 0.1, Z0 - 0.02, 0.86); for (const a of [x0 + 2.6, x0 + 3.8, x0 + 5.0]) shoji(a, a + 1.12, Z1 + 0.2, 0.9);
  yield; box(timber, X, 2.45, Z0, L, 0.14, 0.14); box(timber, X, 3.05, Z0, L + 0.3, 0.18, 0.18); for (const x of [x0, x1]) { m.near(S(x), -12, 1.5).use(W([0.55, 0.5, 0.42], K.PLASTER)); m.quad([x, F, Z0], [x, F, Z1], [x, 3.1, Z1], [x, 3.1, Z0]); }
  // Tatami, a square hearth with a kettle on its hook, shelves of cups, a chest.
  yield; m.near(S(X), -12.4, 0.5).use(W([0.42, 0.4, 0.22], K.GRASS, 0.12)); m.quad([x0 + 0.2, F + 0.01, Z0 - 0.3], [x1 - 0.2, F + 0.01, Z0 - 0.3], [x1 - 0.2, F + 0.01, Z1 + 0.3], [x0 + 0.2, F + 0.01, Z1 + 0.3]);
  yield; { const x = X - 0.7, z = -11.8; box(W([0.1, 0.07, 0.06], K.WOOD), x, F, z, 1.1, 0.08, 1.1); box(W([1, 0.36, 0.1], K.PLAIN, 0.75), x, F + 0.03, z, 0.5, 0.07, 0.5); round(DARK, [[x, F + 0.72, z, 0.016], [x, 3, z, 0.016]], 4); round(W([0.05, 0.05, 0.06], K.METAL), [[x, F + 0.34, z, 0.07], [x, F + 0.38, z, 0.17], [x, F + 0.52, z, 0.18], [x, F + 0.6, z, 0.1], [x, F + 0.64, z, 0.02]], 10); round(W([0.05, 0.05, 0.06], K.METAL), [[x + 0.16, F + 0.48, z, 0.03], [x + 0.28, F + 0.58, z, 0.02]], 5); g.add([x, F + 0.2, z + 0.2], [1, 0.36, 0.1], 1.2, 1); }
  yield; for (const y of [1.4, 1.75, 2.1]) { box(timber, x1 - 3.1, y, Z1 + 0.28, 1.5, 0.04, 0.26); for (let i = 0; i < 6; i++) box(W(r.pick([[0.16, 0.3, 0.34], [0.75, 0.7, 0.58], [0.4, 0.2, 0.12]] as Rgb[]), K.PLAIN, 0.2), x1 - 3.7 + i * 0.23, y + 0.04, Z1 + 0.3, 0.11, 0.12, 0.11); }
  yield; k.noren('shop:dango', x0 + 2.0, x1 - 2.5, 2.44, 0.66, Z0 + 0.12, 4, 0.36); for (const x of [x0 + 1.6, x1 - 2.25]) k.paper(x, 2.55, Z0 + 0.7, 1.35, [1, 0.5, 0.2]);
  yield; near(X, -12.5); roof(m, Q, X, -12.4, 3.0, L + 2.6, 8.2, 3.7, 2.4, [0.42, 0.32, 0.19], K.FOLIAGE);
  // The hem of the thatch, cut thick, and bundles tied along the ridge.
  yield; for (const s of [-1, 1]) box(W([0.24, 0.18, 0.11], K.GRASS), X, 2.86, -12.4 + s * 4.05, L + 2.5, 0.3, 0.26, 0, true); for (let i = -3; i <= 3; i++) round(W([0.17, 0.13, 0.09], K.WOOD), [[X + i * 1.05, 6.5, -13.1, 0.09], [X + i * 1.05, 7.0, -12.4, 0.1], [X + i * 1.05, 6.5, -11.7, 0.09]], 5);
  yield; g.add([X - 0.5, 1.7, -11.5], [0.95, 0.5, 0.18], 4.2, 1); k.flag('shop:amazake', x1 + 0.5, -8.7, 0.02); { const x = x0 - 0.75, z = -8.9; box(DARK, x, 0.02, z, 0.5, 0.1, 0.5); box(DARK, x, 0.1, z, 0.1, 0.55, 0.1); box(W([1, 0.72, 0.4], K.PLAIN, 0.55), x, 0.65, z, 0.42, 0.62, 0.42); m.near(S(x), z, 1); face(W([1, 1, 1], K.SIGN, 0.6), x - 0.2, 0.68, x + 0.2, 1.24, z + 0.215, signs().uv('shop:tea')); box(DARK, x, 1.27, z, 0.6, 0.06, 0.6); g.add([x, 0.95, z + 0.25], [1, 0.56, 0.22], 1.1, 1); }
  // The name board over the step, carved.
  yield; box(timber, X, 2.62, Z0 + 0.16, 3.4, 0.42, 0.07); face(W([1, 1, 1], K.SIGN, 0.28), X - 1.62, 2.65, X + 1.62, 3.01, Z0 + 0.21, signs().uv('pa:touge'));

  // ── Outside: a red umbrella over benches spread with red felt.
  const bench = (x: number, z: number, turn: number): void => { box(W([0.6, 0.05, 0.045], K.PLASTER, 0, 0.5), x, 0.4, z, 1.9, 0.05, 0.78, turn); box(W([0.5, 0.04, 0.04], K.PLASTER, 0, 0.6), x, 0.25, z, 1.92, 0.15, 0.8, turn); for (const s of [-1, 1]) box(timber, x + Math.cos(turn) * s * 0.8, 0.02, z + Math.sin(turn) * s * 0.8, 0.09, 0.3, 0.6, turn); };
  yield; bench(6.1, -8.1, 0.06); bench(13.0, -8.0, -0.12);
  yield; { const x = 14.35, z = -8.4, n = 16, y = 2.5, R = 1.55; round(W([0.3, 0.2, 0.13], K.WOOD), [[x, 0, z, 0.045], [x, 3.0, z, 0.035]], 6); round(DARK, [[x, 0.02, z, 0.34], [x, 0.16, z, 0.26], [x, 0.17, z, 0.02]], 10); round(W(VERMILION, K.WOOD), [[x, 2.95, z, 0.07], [x, 3.12, z, 0.02]], 6);
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832, p = (t: number, rad: number, h: number): [number, number, number] => [x + Math.cos(t) * rad, h, z + Math.sin(t) * rad]; m.near(S(x), z, 2.6).use(W(i % 2 ? [0.7, 0.07, 0.05] : [0.62, 0.055, 0.045], K.PLASTER, 0.05, 0.4)); m.quad(p(a, R, y), p(b, R, y), p(b, 0.75, y + 0.36), p(a, 0.75, y + 0.36)); m.quad(p(a, 0.75, y + 0.36), p(b, 0.75, y + 0.36), p(b, 0.05, y + 0.5), p(a, 0.05, y + 0.5)); m.use(W([0.85, 0.74, 0.5], K.PLASTER, 0.08)); m.quad(p(a, R + 0.01, y - 0.04), p(b, R + 0.01, y - 0.04), p(b, R + 0.01, y + 0.02), p(a, R + 0.01, y + 0.02)); if (i % 2) round(W([0.5, 0.36, 0.2], K.WOOD), [[...p(a, R, y - 0.01), 0.012], [...p(a, 0.06, y + 0.46), 0.012]], 3); } }
  yield; for (const [x, z] of [[5.7, -8.05], [13.5, -7.95]] as const) { box(W([0.12, 0.05, 0.04], K.WOOD, 0.05), x, 0.45, z, 0.42, 0.03, 0.26); for (const a of [-0.1, 0.08]) round(W([0.2, 0.34, 0.24], K.PLAIN, 0.1), [[x + a, 0.48, z, 0.03], [x + a, 0.56, z, 0.045], [x + a, 0.565, z, 0.01]], 7); }

  // ── Water from the hill through a bamboo pipe into a hollowed stone; three jizo with a lamp of their own.
  yield; { const x = 16.8, z = -9.6; near(x, z); m.use(W(STONE, K.STONE, 0, 0.4)); boulder(m, r, x, 0.1, z, 0.85, 0.72, 0.62); m.near(S(x), z, 0.7).use(W([0.12, 0.2, 0.26], K.WATER)); m.quad([x - 0.45, 0.76, z + 0.3], [x + 0.45, 0.76, z + 0.3], [x + 0.45, 0.76, z - 0.3], [x - 0.45, 0.76, z - 0.3]); round(W([0.3, 0.36, 0.14], K.WOOD), [[x + 0.1, 0, z - 0.8, 0.05], [x + 0.1, 1.25, z - 0.8, 0.05]], 6); round(W([0.34, 0.4, 0.16], K.WOOD), [[x + 0.1, 1.2, z - 1.1, 0.045], [x + 0.05, 1.06, z - 0.2, 0.045]], 6); m.near(S(x), z, 1).use(W([0.5, 0.62, 0.7], K.FALL)); m.quad([x + 0.02, 0.76, z - 0.18], [x + 0.09, 0.76, z - 0.18], [x + 0.09, 1.05, z - 0.2], [x + 0.02, 1.05, z - 0.2]); }
  yield; for (const [x, s] of [[18.7, 0.72], [19.5, 0.86], [20.3, 0.66]] as const) { near(x, -10.4); jizo(m, Q, x, -10.4, 0.05, s); }
  yield; near(21.3, -10); lantern(m, g, Q, 21.4, -9.9, 0, 1.05);
  // Steps up to a gate in the trees.
  yield; for (let i = 0; i < 16; i++) { const z = -13 - i * 0.62, x = 25 + i * 0.06; near(x, z); box(W([0.3, 0.31, 0.32], K.STONE, 0, i * 0.13 % 1), x, -0.4, z, 3 - i * 0.03, 0.4 + 0.18 * (i + 1), 0.64); }
  yield; near(24.8, -12.4); torii(m, Q, 24.9, -12.3, 0, 3, 3.5); near(26, -23); torii(m, Q, 26, -23.4, 2.9, 2.4, 2.8); for (const s of [-1, 1]) { near(24.9 + s * 2.4, -12.2); lantern(m, g, Q, 24.9 + s * 2.4, -12.2, 0, 1.15); }

  // ── A maple over the roof, lit from under; then cedars, tier on tier.
  yield; near(16.4, -13.6); broad(m, r, 16.6, 0, -13.8, 9.5, [0.42, 0.09, 0.045], { cells: LEAF.MAPLE, lean: [-2.0, 1.8], near: true }); near(1.4, -13.6); broad(m, r, 0.6, 0, -14.2, 8.5, [0.42, 0.19, 0.05], { cells: LEAF.MAPLE, lean: [1.2, 1.4], near: true });
  yield; for (const [x, z, h] of [[-8, -11, 21], [-12.5, -14, 25], [-4, -17.5, 24], [3.6, -18.5, 22], [20.8, -16.5, 25], [30.5, -13.6, 23], [35, -10.8, 21], [13.6, -20, 24], [8, -21.5, 25], [28.6, -19.5, 26]] as const) { near(x, z); sugi(m, r, x, hill(x, z), z, h, true); }
  yield; for (let i = 0; i < 46; i++) { const x = -70 + i * 3.3 + r.range(-1.4, 1.4), z = r.range(-26, -46), y = hill(x, z); near(x, 60); sugi(m, r, x, y, z, r.range(18, 27), false); }
  yield; for (let i = 0; i < 70; i++) { const x = r.range(-24, 38), z = i < 24 ? r.range(-7.4, -9) : r.range(-15.6, -20); if (z > -10 && x > -3 && x < 28) continue; const w = r.range(0.4, 0.9); near(x, z); stand(m, x, hill(x, z) - 0.05, z, w, w * 0.9, r.pick(i % 3 ? LEAF.FERN : LEAF.SHRUB), tone(i % 3 ? GREEN.fern : GREEN.shrub, r), r.next(), 0.06); }
  yield; for (const [x, z] of [[22.6, -9.2], [27.9, -11.8], [15.4, -9.8], [3.4, -9.6], [22.9, -13]] as const) { near(x, z); stand(m, x, -0.05, z, 0.75, 0.62, r.pick(LEAF.HYDRANGEA), tone(GREEN.shrub, r), r.next(), 0.05, 0.5); }
  yield; for (let i = 0; i < 40; i++) { const x = r.range(2, 22), z = r.range(-9.6, -5.6), a = r.next() * 6; m.near(S(x), z, 0.03).use(W(r.chance(0.6) ? [0.5, 0.1, 0.04] : [0.5, 0.26, 0.05], K.PLASTER, 0, r.next())); const w = 0.07; m.quad([x + Math.cos(a) * w, 0.035, z + Math.sin(a) * w], [x - Math.sin(a) * w, 0.035, z + Math.cos(a) * w], [x - Math.cos(a) * w, 0.05, z - Math.sin(a) * w], [x + Math.sin(a) * w, 0.035, z - Math.cos(a) * w]); }
  yield; for (const [x, y, z, s] of MIST) g.add([x, y, z], [0.024, 0.04, 0.056], s * 1.7, 0);
  yield; near(0, 0); limb(m, [[x0 - 0.4, 0.3, -9.9, 0.2], [x0 - 0.4, 0.9, -9.9, 0.22], [x0 - 0.4, 0.95, -9.9, 0.05]], 9); // a water jar by the corner post
}

/** Moonlit mist lying between the trunks, so the wood has a depth to it. */
const MIST = [[-10, 6, -26, 13], [4, 8, -32, 15], [18, 5, -25, 12], [27, 7, -30, 14], [38, 5, -24, 12]] as const;
const FLIES = 18;
export const tea: Site = {
  lamps: 0, build,
  pools: [{ x: 8.6, y: 1.9, z: -8.6, c: [3.8, 1.75, 0.5], r: 4.6 }, { x: 13.6, y: 1.8, z: -8.8, c: [2.4, 1.2, 0.4], r: 3.2 }, { x: 3.9, y: 1.1, z: -8.3, c: [1.8, 0.95, 0.35], r: 2.2 }, { x: 21.4, y: 1.3, z: -9.2, c: [2.0, 1.0, 0.36], r: 2.6 }, { x: 24.9, y: 1.5, z: -11.2, c: [2.2, 1.05, 0.36], r: 3.2 }, { x: 0.4, y: 3.4, z: 3.4, c: [0.7, 0.5, 0.36], r: 5 }],
  people(who, P) {
    who(9.9, -9.0, 2.9, { top: CLOTH.navy, legs: CLOTH.plum, skirt: true, hair: CLOTH.grey, hat: 'bun', apron: CLOTH.white, tall: 0.92, lean: 0.1, handL: [-0.17, 1.0, -0.32], handR: [0.17, 1.0, -0.32], turn: 0.25 }, 0.02);
    who(6.5, -7.93, 2.75, { sit: 0.42, top: CLOTH.sage, legs: CLOTH.khaki, hair: CLOTH.ink, pack: CLOTH.rust, handL: [-0.06, 0.92, -0.26], handR: [0.08, 0.94, -0.26] }, 0.02);
    who(12.6, -7.84, 3.5, { sit: 0.42, top: CLOTH.cream, legs: CLOTH.denim, hair: CLOTH.brown, long: true, handL: [-0.08, 0.8, -0.32], handR: [0.12, 1.02, -0.28], turn: -0.35 }, 0.02);
    who(11.5, -9.74, 2.7, { sit: 0.44, top: CLOTH.teal, legs: CLOTH.ink, hair: CLOTH.grey, hat: 'straw', hatColor: [0.6, 0.46, 0.22], lean: 0.12, handL: [-0.12, 0.78, -0.32], handR: [0.12, 0.78, -0.32] }, 0.04);
    cat(P, 13.45, 0.45, -8.15, 2.8, [0.05, 0.055, 0.09]); cat(P, 8.5, 0.02, -7.4, 2.2, [0.82, 0.8, 0.74]);
    // A tray of dumplings in the old woman's hands.
    P.use({ color: [0.3, 0.12, 0.07], kind: 3 as never, seed: 0.2 }).box(9.83, 0.95, -8.66, 0.24, 0.44, 0.03, 0.28, { top: true, bottom: true });
  },
  steam: [[8.7, 1.2, -11.7, 1, 5], [5.7, 0.62, -8.0, 0.3, 3], [9.4, 6.6, -12.2, 1.6, 4]],
  friends: { who: [{ id: 'hachi', who: 'morita' }, { id: 'hako' }], at: [[-3.15, 0, -0.42]] },
  traffic: [['kei', 17.6, -3.2, -1.2, 5, 3.4, 1.48]],
  live: { // fireflies, out over the damp ground
    make(g) { for (let i = 0; i < FLIES; i++) g.add([0, 0, 0], [0.62, 0.9, 0.24], 0.2, 1); },
    move(at, t) { for (let i = 0; i < FLIES; i++) { const k = i * 2.399, x = 3 + ((i * 7.3) % 27), z = -7.5 - ((i * 3.1) % 6), blink = Math.sin(t * 0.9 + k * 3) > -0.1 ? 0 : -40; at.setXYZ(i, x + Math.sin(t * 0.33 + k) * 1.5, blink + 0.7 + (i % 5) * 0.32 + Math.sin(t * 0.52 + k * 2) * 0.3, z + Math.cos(t * 0.27 + k) * 1.1); } },
  },
  camera: { wide: [-6.4, 1.75, 9.2, 2.2, 2.3, -6, 40], tall: [-1.8, 1.9, 14.6, 5.4, 2.7, -12, 58] },
};
