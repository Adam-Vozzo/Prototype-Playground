import type { Rgb } from '../../core/types';
import { K } from '../../paint/mesher';
import { cat, CLOTH } from '../parking-people';
import { pine } from '../places/coast';
import { signs } from '../signs';
import { DARK, GAP, moths, ROW, S, STEELY, TALL, W, type Kit, type Site } from './kit';

/**
 * Shiomi, on the Bayshore: a strip of tarmac on the sea wall with the bridge going out over it.
 * The bridge's own line: u metres out from the camera along its bearing, d to its right, h up. The deck passes overhead at the right of the picture.
 */
const SIN = Math.sin(0.72), COS = Math.cos(0.72), SEA = -3.4, DECK = 25, HALF = 8.5, SHORE = -11.4, T1 = 215, T2 = 640, TOP = 78, OFF = 15;
type V = [number, number, number];
const P = (u: number, d: number, h: number): V => [-6.4 + SIN * u + COS * (d + OFF), h, 9.2 - COS * u + SIN * (d + OFF)];
/** Height of the main cable. */
const cable = (u: number): number => { if (u > T1) { const v = (u - (T1 + T2) / 2) / ((T2 - T1) / 2); return v > 1 ? TOP - (u - T2) * 0.25 : DECK + 3 + (TOP - DECK - 3) * v * v; } const v = (T1 - u) / (T1 + 30); return TOP - (TOP - DECK) * Math.min(1, v * 1.04) ** 0.88; };
const VERMIL: Rgb = [0.62, 0.21, 0.13];

function bridge(k: Kit): void {
  const { m, g, round } = k, near = (): void => { m.near(S(0), 99, 20); }, paint = W(VERMIL, K.WALL, 0, 0.3);
  near();
  for (let u = -40; u < 860; u += u < 200 ? 20 : 60) {
    const v = u + (u < 200 ? 20 : 60), Q = (b: ReturnType<typeof W>, a: [number, number], c: [number, number]): void => { m.use(b); m.quad(P(u, a[0], a[1]), P(v, a[0], a[1]), P(v, c[0], c[1]), P(u, c[0], c[1])); };
    Q(W([0.3, 0.32, 0.39], K.UNDERSIDE), [HALF, DECK - 2.4], [-HALF, DECK - 2.4]); Q(paint, [-HALF, DECK - 2.4], [-HALF, DECK + 0.6]); Q(paint, [HALF, DECK - 2.4], [HALF, DECK + 0.6]);
    // A walkway of lattice hung under it, near enough to read.
    if (u < 200) for (const d of [-HALF + 1.4, HALF - 1.4]) { m.use(paint); m.quad(P(u, d - 0.2, DECK - 4.2), P(v, d - 0.2, DECK - 4.2), P(v, d + 0.2, DECK - 3.8), P(u, d + 0.2, DECK - 3.8)); for (const [a, b] of [[0, 10], [10, 20]] as const) for (const [y0, y1] of a ? [[DECK - 2.4, DECK - 4]] : [[DECK - 4, DECK - 2.4]]) round(paint, [[...P(u + a, d, y0!), 0.13], [...P(u + b, d, y1!), 0.13]], 4); near(); }
  }
  for (const d of [-HALF, HALF]) {
    for (let u = 0; u < 850; u += u < 220 ? 14 : 28) { const v = u + (u < 220 ? 14 : 28), a = P(u, d, cable(u)), b = P(v, d, cable(v)); round(W([0.66, 0.26, 0.17], K.PLAIN, 0.05), [[...a, 0.42], [...b, 0.42]], 5); if (cable(u) > DECK + 3) round(W([0.6, 0.24, 0.16], K.PLAIN, 0.04), [[...P(u, d, DECK), 0.09], [...a, 0.09]], 3); g.add(a, [0.5, 0.78, 0.7], u < 220 ? 0.8 : 1.3, 0.5); g.add(P(u, d, DECK + 1.2), [1, 0.6, 0.28], u < 220 ? 0.9 : 1.5, 0.6); }
  }
  // The towers: two tapering legs and three beams, lit from below. The first one's feet stand in the water with a lamp on them.
  for (const u of [T1, T2]) {
    const leg = (d: number, y0: number, y1: number): void => { const w = (y: number): number => 2.5 - y * 0.012, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const, at = (i: number, y: number): V => P(u + C[i]![1] * w(y), d * (1 - y * 0.0007) + C[i]![0] * w(y) * 0.8, y); m.near(S(0), 99, y0); m.use(W(VERMIL, K.TOWER, 0.62, 0.2)); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; m.quad(at(i, y0), at(j, y0), at(j, y1), at(i, y1)); } };
    for (const d of [-HALF - 2, HALF + 2]) { for (const [a, b] of [[SEA, 22], [22, 48], [48, TOP]] as const) leg(d, a, b); const b = P(u, d, SEA - 1); m.use(W([0.5, 0.52, 0.53], K.CONCRETE)).box(b[0], b[1], b[2], 0.72, 9, 5, 12); const t = P(u, d, TOP); m.use(W([0.9, 0.1, 0.06], K.BLINK, 0, 0.4)).box(t[0], t[1], t[2], 0, 1, 1.2, 1); g.add([t[0], t[1] + 1, t[2]], [0.8, 0.09, 0.05], 3.4, 0.4); g.add(P(u, d * 0.8, 6), [0.3, 0.13, 0.06], 12, 0); }
    for (const [y, h] of [[DECK - 6.5, 3.6], [50, 3], [TOP - 4.5, 4]] as const) { const c = P(u, 0, y); m.use(W(VERMIL, K.TOWER, 0.62, 0.2)).box(c[0], c[1], c[2], 0.72, HALF * 2 + 2, h, 3, { bottom: true, top: true }); }
  }
  // The pier beside the lot: this is what "under the bridge" looks like from the ground.
  for (const d of [-5.4, 5.4]) { const b = P(58, d, SEA - 1); m.near(S(b[0]), 40, 8).use(W([0.44, 0.45, 0.48], K.CONCRETE, 0, 0.5)).box(b[0], b[1], b[2], 0.72, 2.8, DECK - 4.6 - SEA, 3.6); } { const b = P(58, 0, DECK - 6.4); m.use(W([0.44, 0.45, 0.48], K.CONCRETE, 0, 0.5)).box(b[0], b[1], b[2], 0.72, 17, 2.2, 4, { top: true, bottom: true }); }
}

/** A little round-nosed van with its side open: hot coffee, until it gets light. */
function coffee(k: Kit, x: number, z: number): void {
  const { m, g, box, face, sign, round } = k, cream = W([0.82, 0.74, 0.56], K.METAL, 0, 0.3), teal = W([0.09, 0.36, 0.36], K.METAL, 0, 0.3), L = 2.15, D = 0.86;
  box(teal, x, 0.36, z, L * 2, 0.62, D * 2); box(cream, x - 0.35, 0.98, z - D + 0.05, L * 2 - 0.7, 1.12, 0.1); box(cream, x - L + 0.05, 0.98, z, 0.1, 1.12, D * 2); box(cream, x + 1.35, 0.98, z, 0.12, 1.12, D * 2); box(cream, x - 0.35, 2.06, z, L * 2 - 0.6, 0.12, D * 2 + 0.06, 0, true);
  // Cab: a sloping screen and a round nose on the right.
  m.near(S(x + 2), z, 1.4).use(W([0.05, 0.08, 0.12], K.GLASS)); m.quad([x + L + 0.02, 1.02, z + D - 0.08], [x + L + 0.02, 1.02, z - D + 0.08], [x + 1.55, 1.98, z - D + 0.12], [x + 1.55, 1.98, z + D - 0.12]);
  m.use(cream); m.quad([x + 1.4, 1.98, z + D], [x + 1.55, 1.98, z + D], [x + 1.55, 1.98, z - D], [x + 1.4, 1.98, z - D]); for (const s of [-1, 1]) { const q = z + s * D; m.quad([x + 1.4, 0.98, q], [x + L, 0.98, q], [x + 1.6, 1.6, q], [x + 1.4, 1.6, q]); m.quad([x + 1.4, 1.6, q], [x + 1.6, 1.6, q], [x + 1.55, 2.0, q], [x + 1.4, 2.0, q]); }
  round(W([0.8, 0.8, 0.76], K.METAL), [[x + L + 0.02, 0.72, z + 0.55, 0.17], [x + L + 0.1, 0.72, z + 0.55, 0.15], [x + L + 0.11, 0.72, z + 0.55, 0.01]]); box(W([0.7, 0.71, 0.72], K.METAL), x, 0.33, z, L * 2 + 0.24, 0.13, D * 2 + 0.1);
  for (const a of [-1.35, 1.45]) { round(W([0.03, 0.035, 0.04], K.PLAIN), [[x + a, 0.36, z + D + 0.004, 0.39], [x + a, 0.36, z + D + 0.012, 0.01]], 16); round(W([0.045, 0.045, 0.055], K.PLAIN), [[x + a, 0.31, z + D - 0.12, 0.31], [x + a, 0.31, z + D + 0.05, 0.31], [x + a, 0.31, z + D + 0.075, 0.27], [x + a, 0.31, z + D + 0.076, 0.15]], 14); round(W([0.78, 0.74, 0.62], K.METAL), [[x + a, 0.31, z + D + 0.077, 0.19], [x + a, 0.31, z + D + 0.09, 0.16], [x + a, 0.31, z + D + 0.095, 0.01]], 12); }
  // Inside: a lit wall, shelves of tins, the machine.
  face(W([0.98, 0.66, 0.32], K.PLASTER, 0.7), x - 2.0, 1.0, x + 1.3, 2.04, z - D + 0.12); for (const y of [1.5, 1.78]) { box(W([0.3, 0.18, 0.1], K.WOOD, 0.1), x - 0.9, y, z - 0.62, 2, 0.03, 0.2); for (let i = 0; i < 9; i++) box(W(k.r.pick([[0.75, 0.2, 0.1], [0.12, 0.35, 0.33], [0.8, 0.7, 0.45], [0.2, 0.12, 0.08]] as Rgb[]), K.PLAIN, 0.25), x - 1.8 + i * 0.22, y + 0.03, z - 0.62, 0.13, 0.13 + (i % 3) * 0.03, 0.13); }
  box(W([0.62, 0.63, 0.65], K.METAL, 0.14), x + 0.75, 1.02, z - 0.35, 0.62, 0.46, 0.5); box(W([0.66, 0.44, 0.25], K.WOOD, 0.1), x - 0.35, 0.98, z + D + 0.12, 3.3, 0.05, 0.42);
  for (const a of [-1.2, -0.9, 0.35]) round(W([0.9, 0.87, 0.78], K.PLAIN, 0.2), [[x + a, 1.03, z + D + 0.16, 0.035], [x + a, 1.12, z + D + 0.16, 0.048], [x + a, 1.121, z + D + 0.16, 0.01]], 7);
  // The side, propped open as a roof, with a striped hem and bulbs along it.
  m.near(S(x), z + 1.4, 2.2); for (let i = 0; i < 10; i++) { const a = x - 2 + i * 0.33, b = a + 0.33, c = i % 2 ? W([0.86, 0.82, 0.7], K.PLAIN, 0.16) : W([0.72, 0.16, 0.1], K.PLAIN, 0.16); m.use(c); m.quad([a, 2.36, z + D + 1.15], [b, 2.36, z + D + 1.15], [b, 2.1, z + D], [a, 2.1, z + D]); m.use({ ...c, sway: 0.06 }); m.quad([a, 2.16, z + D + 1.17], [b, 2.16, z + D + 1.17], [b, 2.36, z + D + 1.15], [a, 2.36, z + D + 1.15]); }
  for (let i = 0; i < 8; i++) { const a = x - 1.85 + i * 0.43, y = 2.1 - (i % 2) * 0.03; round(W([1, 0.82, 0.5], K.PLAIN, 1), [[a, y - 0.05, z + D + 1.1, 0.01], [a, y, z + D + 1.1, 0.04], [a, y + 0.05, z + D + 1.1, 0.01]], 5); g.add([a, y, z + D + 1.12], [1, 0.62, 0.26], 0.34, 0.8); }
  for (const a of [-2, 1.28]) round(DARK, [[x + a, 1.5, z + D, 0.02], [x + a, 2.34, z + D + 1.1, 0.02]], 4);
  for (const a of [-1.5, 0.5]) box(DARK, x + a, 2.18, z + 0.2, 0.06, 0.4, 0.06); box(DARK, x - 0.5, 2.52, z + 0.2, 2.9, 0.7, 0.1); sign('shop:coffee', x - 1.88, 2.56, x + 0.88, 3.18, z + 0.26, 0.85); g.add([x - 0.3, 1.6, z + 0.5], [0.95, 0.52, 0.2], 2.6, 1);
  // A board on the ground, two crates to sit on, a table that is a cable drum.
  box(DARK, x - 2.7, 0.15, z + 1.7, 0.62, 0.95, 0.05, -0.1); m.near(S(x - 2.7), z + 1.7, 0.6).use(W([1, 1, 1], K.SIGN, 0.2)); { const U = signs().uv('shop:board'); m.quad([x - 2.98, 0.2, z + 1.76], [x - 2.42, 0.2, z + 1.71], [x - 2.42, 1.06, z + 1.71], [x - 2.98, 1.06, z + 1.76], { uv: [...U] }); }
}

function* build(k: Kit): Generator<void, void> {
  const { m, g, r, box, round, sign } = k, pale = W([0.5, 0.49, 0.49], K.CONCRETE);
  k.tar(-22, -8.2, 24, 6, 1); k.tar(-22, 6, 24, 34, 14); k.tar(-64, -8.2, -22, 34, 14); k.tar(24, -8.2, 66, 34, 14); k.bays(-3, 5);
  yield; k.floor(W([0.42, 0.41, 0.43], K.CONCRETE, 0, 0.5), -24, SHORE, 24, -8.3, 1, 0.15); k.floor(W([0.42, 0.41, 0.43], K.CONCRETE, 0, 0.5), 24, SHORE, 66, -8.3, 14, 0.15); k.floor(W([0.42, 0.41, 0.43], K.CONCRETE, 0, 0.5), -64, SHORE, -24, -8.3, 14, 0.15);
  yield; for (let x = -24; x < 60; x += 2) box(pale, x + 1, 0, -8.2, 1.97, 0.16, 0.2);
  // The sea wall: knee-high concrete, and a rail polished by elbows.
  yield; for (let x = -64; x < 66; x += 4) box(W([0.46, 0.46, 0.47], K.CONCRETE, 0, 0.3), x + 2, 0.15, SHORE, 3.98, 0.5, 0.36); m.near(S(0), 40, 0).use(W([0.3, 0.31, 0.33], K.BLOCKS)); m.quad([66, 0.15, SHORE - 0.2], [-64, 0.15, SHORE - 0.2], [-64, SEA - 1, SHORE - 0.8], [66, SEA - 1, SHORE - 0.8]);
  yield; for (let x = -64; x < 66; x += 2) round(W([0.62, 0.66, 0.66], K.STEEL), [[x, 0.62, SHORE, 0.032], [x, 1.16, SHORE, 0.03]], 5); for (const [y, w] of [[0.9, 0.024], [1.17, 0.042]] as const) for (let x = -64; x < 66; x += 10) round(W([0.66, 0.7, 0.7], K.STEEL), [[x, y, SHORE, w], [x + 10, y, SHORE, w]], 6);
  // Water out to the end of the world.
  yield; m.use(W([0.1, 0.16, 0.24], K.SEA, 1)).near(S(0), 999, 0); for (const [a, b] of [[-1500, -300], [-300, 300], [300, 1500]] as const) for (const [p, q] of [[SHORE - 0.6, -120], [-120, -500], [-500, -1500]] as const) m.quad([a, SEA, p], [b, SEA, p], [b, SEA, q], [a, SEA, q]);
  yield; bridge(k); coffee(k, 10.2, -7.1);
  // Two machines against the rail, and the board that says where you are.
  yield; k.machine(16.3, -10.4, [0.12, 0.3, 0.62], false); k.machine(17.5, -10.4, [0.78, 0.12, 0.09], true); k.drum(W([0.5, 0.3, 0.1], K.METAL), 18.6, 0.15, -10.4, 0.3, 0.9);
  yield; for (const a of [-1.7, 1.7]) round(STEELY, [[13.4 + a, 0.15, -10.9, 0.07], [13.4 + a, 5.3, -10.9, 0.06]], 6); box(W([0.1, 0.2, 0.42], K.METAL), 13.4, 4.05, -10.86, 4.6, 1.35, 0.08); sign('pa:bayshore', 11.15, 4.09, 15.65, 5.35, -10.8, 0.55);
  // Benches facing the water, a coin telescope, bollards.
  yield; for (const x of [-9, 3.4]) { for (const f of [-0.16, 0, 0.16]) box(W([0.36, 0.22, 0.13], K.WOOD, 0, 0.4), x, 0.58, -10 + f, 1.9, 0.05, 0.13); for (const a of [-0.75, 0.75]) box(pale, x + a, 0.15, -10, 0.12, 0.43, 0.42); }
  yield; { const x = -1.2, z = -10.7; round(W([0.2, 0.42, 0.46], K.METAL), [[x, 0.15, z, 0.13], [x, 0.25, z, 0.06], [x, 1.2, z, 0.055]], 8); round(W([0.24, 0.5, 0.54], K.METAL), [[x - 0.1, 1.26, z + 0.3, 0.05], [x - 0.08, 1.28, z + 0.26, 0.11], [x + 0.08, 1.4, z - 0.28, 0.13], [x + 0.08, 1.4, z - 0.29, 0.02]], 9); }
  // Black pines at the ends, bent the way the wind goes.
  yield; for (const [x, z, h] of [[-13, -9.6, 9], [-17.5, -10, 11], [-23, -9.4, 8], [29, -9.8, 9.5], [35, -9.4, 11]] as const) { k.near(x, z); pine(m, r, x, 0.1, z, h, false, [2.2, 0.5], true, 1.2); }
  // A bulk carrier at anchor, only its lights and a long dark hull.
  yield; { const x = 60, z = -330; m.near(S(0), 999, 0); m.use(W([0.09, 0.08, 0.11], K.HULL)).box(x, SEA, z, 1.5, 12, 5, 110); m.use(W([0.16, 0.15, 0.17], K.PLASTER, 0.02)).box(x - 46, SEA + 5, z, 1.5, 10, 7, 9); for (const a of [-14, 12]) m.box(x + a, SEA + 5, z, 1.5, 1.4, 9, 1.4); for (const [a, y] of [[-46, 10], [-14, 11.5], [12, 11.5], [54, 4]] as const) g.add([x + a, y, z + 8], [1, 0.72, 0.4], 2.4, 1); }
}

const MOTHS = 8, CARS = 14, LAMPS = [[-GAP / 2, TALL - 0.15, -ROW], [GAP / 2, TALL - 0.15, -ROW]] as const;
export const bay: Site = {
  lamps: 1, build,
  pools: [{ x: 9.8, y: 1.9, z: -5.4, c: [3.0, 1.45, 0.46], r: 3.4 }, { x: 16.9, y: 1.4, z: -9.4, c: [1.4, 1.6, 1.5], r: 2.6 }],
  people(who, P) {
    who(9.6, -7.2, Math.PI, { hidden: true, top: CLOTH.denim, hair: CLOTH.ink, apron: CLOTH.sand, hat: 'band', hatColor: CLOTH.rust, handL: [-0.16, 1.02, -0.4], handR: [0.2, 1.06, -0.42] }, 0.28);
    who(9.1, -4.75, 0.5, { top: CLOTH.sage, legs: CLOTH.khaki, hair: CLOTH.brown, long: true, handL: [-0.07, 1.06, -0.26], handR: [0.09, 1.08, -0.26], turn: 0.7 }, 0);
    // Two at the rail, watching the ships; one of them will say something soon.
    who(0.9, SHORE + 0.42, 0.18, { top: CLOTH.cream, legs: CLOTH.navy, hair: CLOTH.ink, lean: 0.2, handL: [-0.2, 1.05, -0.36], handR: [0.18, 1.05, -0.36], turn: 0.5 });
    who(1.55, SHORE + 0.42, -0.2, { top: CLOTH.plum, legs: CLOTH.denim, hair: CLOTH.brown, long: true, tall: 0.95, lean: 0.16, handL: [-0.18, 1.08, -0.38], handR: [0.2, 1.08, -0.38], turn: -0.6 });
    who(3.4, -9.95, 0.1, { sit: 0.46, top: CLOTH.teal, legs: CLOTH.khaki, hair: CLOTH.grey, hat: 'cap', hatColor: CLOTH.navy, handL: [-0.06, 0.8, -0.32], handR: [0.08, 0.8, -0.32] });
    cat(P, 12.2, 0.15, -8.9, 0.5, [0.72, 0.36, 0.12]); cat(P, 3.95, 0.63, -9.95, 2.6, [0.82, 0.8, 0.74]);
  },
  steam: [[10.95, 1.5, -7.4, 0.7, 4], [9.3, 1.14, -6.1, 0.35, 3]],
  friends: { who: [{ id: 'suisei' }, { id: 'raijin' }], at: [[-3.15, 0, -0.42]] },
  traffic: [['truck', 27, -2, -1.75, 4, 9.5, 2.4], ['taxi', -9.6, 0, -0.42, 7, 4.6, 1.72], ['van', 18.9, 0.2, -0.42, 0, 4.7, 1.7]],
  live: { // moths, and the traffic going over
    make(g) { for (let i = 0; i < MOTHS; i++) g.add([0, 0, 0], [0.9, 0.75, 0.45], 0.045, 0); for (let i = 0; i < CARS * 2; i++) g.add([0, 0, 0], i % 4 < 2 ? [1, 0.85, 0.58] : [0.85, 0.06, 0.03], i % 4 < 2 ? 1.1 : 0.7, 1); },
    move(at, t) { moths(at, t, MOTHS, LAMPS); for (let i = 0; i < CARS; i++) { const away = i % 2, u = ((((i * 61 + t * (away ? 25 : -28)) % 820) + 820) % 820) + 20, d = away ? -4 : 4; for (const e of [0, 1]) { const x = -6.4 + SIN * u + COS * (d + e * 1.2 + OFF), z = 9.2 - COS * u + SIN * (d + e * 1.2 + OFF); at.setXYZ(MOTHS + i * 2 + e, x, DECK + 1.3, z); } } },
  },
  camera: { wide: [-6.4, 1.75, 9.2, 1.9, 3.1, -6, 42], tall: [-2.6, 1.9, 14.6, 6.6, 3.6, -12, 62] },
};
