import type { Rgb } from '../../core/types';
import { K } from '../../paint/mesher';
import { cat, CLOTH } from '../parking-people';
import { boat, pine, squid } from '../places/coast';
import { boulder, type Spot } from '../places/touge-props';
import { signs } from '../signs';
import { DARK, S, STEELY, W, type Kit, type Site } from './kit';

/** Isonari, on the coast road: a fishermen's diner on the quay, open when the boats are out. The basin wraps round behind it and to its right. */
const SEA = -1.7, EDGE = -16.6, END = 15.6, Q: Spot = { x: 0, y: SEA, z: 0, heading: Math.PI / 2, side: 1 };

function* build(k: Kit): Generator<void, void> {
  const { m, g, r, near, box, face, sign, round } = k, quay = W([0.36, 0.35, 0.36], K.CONCRETE, 0, 0.4), board = W([0.13, 0.3, 0.36], K.WOOD, 0, 0.35), white = W([0.72, 0.71, 0.65], K.WOOD, 0, 0.6);
  k.tar(-20, -7.6, END, 6, 1); k.tar(-20, 6, END + 14, 34, 14); k.tar(-62, -7.6, -20, 34, 14); k.tar(END, -1.2, END + 50, 34, 14); k.bays(-3, 4);
  yield; k.floor(quay, -22, EDGE, END, -7.6, 1.2); k.floor(quay, -62, EDGE, -22, -7.6, 12); k.floor(quay, END, -7.6, END + 0.01, -1.2, 1);
  // The quay's edge: a lip, tyres hung for the boats, iron bollards.
  yield; m.near(S(END), -10, -1).use(W([0.28, 0.27, 0.29], K.BLOCKS)); m.quad([END, 0, -1.2], [END, 0, EDGE], [END, SEA - 1, EDGE], [END, SEA - 1, -1.2]); m.quad([END + 50, 0, -1.2], [END, 0, -1.2], [END, SEA - 1, -1.2], [END + 50, SEA - 1, -1.2]);
  yield; for (let z = EDGE; z < -1.2; z += 2.2) box(W([0.62, 0.52, 0.16], K.CONCRETE, 0, 0.4), END - 0.2, 0, z + 1.1, 0.36, 0.2, 2.1); for (let x = END; x < END + 48; x += 2.2) box(W([0.62, 0.52, 0.16], K.CONCRETE, 0, 0.4), x + 1.1, 0, -1.0, 2.1, 0.2, 0.36);
  yield; for (const z of [-4, -9.4, -14]) { round(W([0.1, 0.1, 0.12], K.METAL), [[END - 0.75, 0, z, 0.15], [END - 0.75, 0.34, z, 0.13], [END - 0.75, 0.4, z, 0.22], [END - 0.75, 0.5, z, 0.2], [END - 0.75, 0.52, z, 0.02]], 9); }
  // Water: still in the basin, open beyond the breakwater.
  yield; m.use(W([0.1, 0.16, 0.24], K.SEA, 1)).near(S(0), 999, 0); for (const [a, b, p, q] of [[END - 0.1, 90, -1.1, -90], [-90, END - 0.1, EDGE + 0.1, -90], [-1500, 1500, -90, -500], [-1500, 1500, -500, -1500], [90, 1500, -1.1, -90], [-1500, -90, EDGE, -90]] as const) m.quad([a, SEA, p], [b, SEA, p], [b, SEA, q], [a, SEA, q]);

  // ── The diner: tarred boards painted sea-blue long ago, a tin roof, windows fogged by the kitchen.
  const x0 = 2.2, x1 = 11.2, Z = -10.6, B = -15.4, X = (x0 + x1) / 2;
  yield; box(board, X, 0, B, x1 - x0, 3.1, 0.2); for (const x of [x0, x1]) box(board, x, 0, (Z + B) / 2, 0.2, 3.1, Z - B); box(board, X, 2.35, Z, x1 - x0, 0.85, 0.16); box(board, X, 0, Z, x1 - x0, 0.85, 0.16); for (const [a, w] of [[x0 + 0.35, 0.7], [x0 + 4.15, 0.3], [x0 + 6.05, 0.3], [x1 - 0.35, 0.7]] as const) box(board, a, 0.85, Z, w, 1.5, 0.16);
  // Fogged panes with the people inside only shapes.
  const U = signs().uv('shop:steamy'); face(W([1, 1, 1], K.SIGN, 0.78), x0 + 0.7, 0.85, x0 + 4.0, 2.35, Z - 0.02, U); face(W([1, 1, 1], K.SIGN, 0.78, 0.4), x0 + 6.2, 0.85, x1 - 0.7, 2.35, Z - 0.02, [U[0], U[1], U[0] + (U[2] - U[0]) * 0.63, U[3]]); // the narrower window shows less of the same kitchen
  yield; for (const [a, b] of [[x0 + 0.7, x0 + 4.0], [x0 + 6.2, x1 - 0.7]] as const) { for (let i = 0; i <= 3; i++) box(white, a + ((b - a) * i) / 3, 0.85, Z + 0.06, 0.07, 1.5, 0.07); for (const y of [0.82, 1.7, 2.32]) box(white, (a + b) / 2, y, Z + 0.06, b - a, 0.06, 0.08); }
  // The door stands open; the light falls out of it.
  yield; box(W([0.05, 0.04, 0.05], K.PLAIN), x0 + 5.1, 0.02, Z, 1.7, 0.04, 0.2); face(W([1, 0.66, 0.32], K.PLASTER, 0.75), x0 + 4.3, 0.05, x0 + 5.9, 2.35, Z - 0.9); face(W([0.4, 0.22, 0.12], K.WOOD, 0.2), x0 + 4.3, 0.05, x0 + 5.9, 0.95, Z - 0.7);
  yield; k.noren('shop:diner', x0 + 4.28, x0 + 5.92, 2.34, 0.7, Z + 0.12, 2, 0.42);
  // Tin roof, one slope to the front, held down with stones and rope; a stove pipe.
  yield; m.near(S(X), Z, 3.3).use(W([0.36, 0.15, 0.1], K.CORRUGATED, 0, 0.4)); m.quad([x0 - 0.6, 2.98, Z + 1.35], [x1 + 0.6, 2.98, Z + 1.35], [x1 + 0.6, 4.3, B - 0.4], [x0 - 0.6, 4.3, B - 0.4]); box(DARK, X, 2.88, Z + 1.32, x1 - x0 + 1.2, 0.12, 0.07); for (const x of [x0 - 0.1, x0 + 4.1, x0 + 6.1, x1 + 0.1]) box(white, x, 0, Z + 1.2, 0.11, 2.95, 0.11);
  yield; for (const x of [x0, x1]) { m.near(S(x), -13, 3.5).use(board); m.quad([x, 3.0, Z], [x, 3.0, B], [x, 4.25, B], [x, 3.25, Z]); } for (let i = 0; i < 7; i++) { const x = x0 + 0.4 + i * 1.35; near(x, -12); m.use(W([0.3, 0.3, 0.32], K.STONE, 0, r.next())); boulder(m, r, x, 3.62 + (i % 2) * 0.12, Z - 1.5 - (i % 2) * 0.5, 0.2, 0.16, 0.2, false); }
  yield; round(W([0.3, 0.31, 0.33], K.METAL), [[x0 + 1.4, 3.6, -13.6, 0.13], [x0 + 1.4, 5.2, -13.6, 0.13]], 8); round(W([0.3, 0.31, 0.33], K.METAL), [[x0 + 1.4, 5.25, -13.6, 0.26], [x0 + 1.4, 5.4, -13.6, 0.05]], 8);
  // Its name across the whole front, and a fish in neon that can be seen from the boats.
  yield; box(W([0.1, 0.11, 0.14], K.WOOD), X, 3.12, Z + 1.0, 5.6, 0.98, 0.1); sign('pa:coast', X - 2.7, 3.18, X + 2.7, 4.04, Z + 1.06, 0.5); for (const a of [-2, 0, 2]) { round(DARK, [[X + a, 4.1, Z + 1.0, 0.02], [X + a, 4.34, Z + 1.35, 0.02]], 4); box(W([1, 0.85, 0.6], K.PLAIN, 1), X + a, 4.24, Z + 1.42, 0.2, 0.06, 0.12, 0, true); g.add([X + a, 4.2, Z + 1.45], [1, 0.66, 0.32], 0.8, 1); }
  yield; for (const a of [-1.5, 1.5]) round(STEELY, [[x1 - 1.6 + a, 3.4, -12.6, 0.05], [x1 - 1.6 + a, 6.6, -12.6, 0.05]], 5); for (const y of [4.7, 6.3]) round(STEELY, [[x1 - 3.1, y, -12.6, 0.035], [x1 - 0.1, y, -12.6, 0.035]], 4); m.near(S(x1), -12, 5.5); face(W([1, 1, 1], K.SIGN, 1), x1 - 3.4, 4.55, x1 + 0.2, 6.8, -12.5, signs().uv('neon:fish')); g.add([x1 - 1.6, 5.6, -12.3], [0.2, 0.75, 0.8], 3.6, 1);
  yield; for (let i = 0; i < 4; i++) k.paper(x0 + 0.9 + i * 1.0, 2.56, Z + 1.15, 1.1, i % 2 ? [1, 0.24, 0.12] : [1, 0.62, 0.3]); k.paper(x1 - 1.7, 2.56, Z + 1.15, 1.1); k.paper(x1 - 0.7, 2.56, Z + 1.15, 1.1, [1, 0.62, 0.3]); g.add([x0 + 5.1, 1.5, Z + 0.3], [1, 0.56, 0.22], 2.4, 1);
  // A door-side blackboard, beer crates for seats and a cable drum for a table.
  yield; box(DARK, x0 + 3.6, 0, Z + 1.0, 0.62, 1.0, 0.05); face(W([1, 1, 1], K.SIGN, 0.24), x0 + 3.33, 0.08, x0 + 3.87, 0.95, Z + 1.04, signs().uv('shop:catch'));
  const crate = (x: number, z: number, y: number, turn: number, c: Rgb): void => { box(W(c, K.PLASTER, 0, 0.5), x, y, z, 0.46, 0.36, 0.36, turn); box(DARK, x, y + 0.13, z + 0.185, 0.3, 0.1, 0.01, turn); };
  crate(8.55, -8.35, 0, 0.1, [0.62, 0.42, 0.06]); crate(10.25, -8.45, 0, -0.2, [0.55, 0.1, 0.08]); round(W([0.4, 0.27, 0.16], K.WOOD), [[9.4, 0, -8.5, 0.42], [9.4, 0.07, -8.5, 0.42], [9.4, 0.071, -8.5, 0.24], [9.4, 0.55, -8.5, 0.24], [9.4, 0.551, -8.5, 0.5], [9.4, 0.62, -8.5, 0.5], [9.4, 0.621, -8.5, 0.01]], 14);
  yield; for (const [a, b] of [[-0.2, 0.1], [0.2, -0.05]] as const) round(W([0.85, 0.82, 0.74], K.PLAIN, 0.12), [[9.4 + a, 0.63, -8.5 + b, 0.05], [9.4 + a, 0.72, -8.5 + b, 0.1], [9.4 + a, 0.721, -8.5 + b, 0.02]], 8); round(W([0.25, 0.14, 0.05], K.GLASS), [[9.42, 0.63, -8.72, 0.04], [9.42, 0.82, -8.72, 0.04], [9.42, 0.92, -8.72, 0.014], [9.42, 0.94, -8.72, 0.002]], 7);

  // ── A grill made from half an oil drum, going.
  yield; { const x = 12.9, z = -9.2; round(W([0.16, 0.12, 0.11], K.METAL), [[x - 0.61, 0.68, z, 0.02], [x - 0.6, 0.68, z, 0.28], [x + 0.6, 0.68, z, 0.28], [x + 0.61, 0.68, z, 0.02]], 10); for (const a of [-0.45, 0.45]) for (const b of [-0.2, 0.2]) box(DARK, x + a, 0, z + b, 0.05, 0.6, 0.05); box(W([1, 0.32, 0.07], K.PLAIN, 0.9), x, 0.86, z, 1.05, 0.05, 0.4); for (let i = 0; i < 9; i++) box(W([0.12, 0.1, 0.1], K.METAL), x - 0.52 + i * 0.13, 0.97, z, 0.018, 0.012, 0.56); for (let i = 0; i < 4; i++) round(W([0.72, 0.5, 0.34], K.PLASTER, 0.12), [[x - 0.4 + i * 0.27, 1.0, z - 0.2, 0.01], [x - 0.4 + i * 0.27, 1.01, z - 0.05, 0.06], [x - 0.4 + i * 0.27, 1.0, z + 0.14, 0.045], [x - 0.4 + i * 0.27, 1.0, z + 0.24, 0.07], [x - 0.4 + i * 0.27, 1.0, z + 0.25, 0.01]], 6); g.add([x, 1.0, z + 0.1], [1, 0.34, 0.08], 1.5, 1); }
  // Squid on a line, fish boxes, glass floats in their nets, a heap of net.
  squid(m, r, { ...Q, y: 0 }, 12.8, -13.2, 0, 4);
  yield; for (const [x, z, n, t] of [[1.2, -9.6, 4, 0.1], [0.35, -9.9, 3, -0.08], [1.0, -8.8, 1, 0.3], [14.2, -11.2, 3, 0.2]] as const) for (let i = 0; i < n; i++) box(W(i % 2 ? [0.76, 0.78, 0.76] : [0.2, 0.42, 0.6], K.PLASTER, 0, r.next()), x, i * 0.3, z, 0.8, 0.285, 0.5, t + i * 0.04);
  yield; for (let i = 0; i < 8; i++) { const x = x0 - 0.1 + (i % 4) * 0.24, y = 2.3 - (i >> 2) * 0.33 - (i % 2) * 0.1; round(W([0.12, 0.42, 0.36], K.GLASS, 0.06, i * 0.1), [[x, y - 0.14, Z + 0.3, 0.02], [x, y - 0.1, Z + 0.3, 0.1], [x, y, Z + 0.3, 0.14], [x, y + 0.1, Z + 0.3, 0.1], [x, y + 0.14, Z + 0.3, 0.02]], 8); }
  yield; for (let i = 0; i < 7; i++) { const a = i * 0.9; near(-1.6, -9.6); m.use(W(i % 2 ? [0.14, 0.3, 0.28] : [0.2, 0.2, 0.3], K.GRASS, 0, r.next())); boulder(m, r, -1.6 + Math.cos(a) * 0.7, 0.15, -9.6 + Math.sin(a) * 0.45, 0.6, 0.5, 0.5, false); } for (let i = 0; i < 6; i++) round(W([0.75, 0.3, 0.07], K.PLASTER), [[-2.3 + i * 0.28, 0.6 - Math.abs(i - 2.5) * 0.08, -9.3, 0.02], [-2.2 + i * 0.28, 0.62 - Math.abs(i - 2.5) * 0.08, -9.3, 0.1], [-2.08 + i * 0.28, 0.6 - Math.abs(i - 2.5) * 0.08, -9.3, 0.02]], 6);
  yield; k.machine(-3.9, -10.2, [0.12, 0.3, 0.62], false);

  // ── Boats tied up, and the way out past the red light.
  yield; for (const [a, b, s, turn] of [[19.4, -5.2, 1.05, 0.06], [20.2, -9.6, 1.15, -0.04], [19.6, -14.2, 1, 0.05], [28.6, -7.4, 1.1, 0.03], [29, -12.8, 0.95, -0.06], [9, -19.6, 1, 0.02]] as const) { near(a, 60); boat(m, g, r, { ...Q, heading: Math.PI / 2 + turn }, a, b, s, true); }
  yield; for (const [z, b] of [[-4, -5.2], [-9.4, -9.6], [-14, -14.2]] as const) round(W([0.5, 0.44, 0.34], K.PLAIN), [[END - 0.75, 0.4, z, 0.025], [END + 0.3, -0.35, (z + b) / 2, 0.025], [END + 1.0, -0.5, b, 0.025]], 4);
  yield; m.near(S(0), 999, 0).use(W([0.3, 0.29, 0.31], K.CONCRETE)); m.box(66, SEA - 1, -78, Math.PI / 2 - 0.12, 7, 4, 78, { top: true, bottom: false }); for (let i = 0; i < 40; i++) { m.use(W([0.34, 0.33, 0.35], K.CONCRETE, 0, r.next())); near(0, 200); boulder(m, r, 28 + i * 1.9, SEA + 0.3, -73.6 - i * 0.22 + r.range(-0.6, 0.6), 1.5, 1.7, 1.5, false); }
  yield; { const x = 40, z = -76; round(W([0.72, 0.1, 0.06], K.PLASTER, 0.05), [[x, 1.2, z, 1.7], [x, 2, z, 1.25], [x, 9, z, 0.95], [x, 9.1, z, 1.4], [x, 9.4, z, 1.4], [x, 9.41, z, 0.7]], 12); round(W([1, 0.3, 0.2], K.PLAIN, 1), [[x, 9.4, z, 0.6], [x, 10.7, z, 0.6]], 8); round(W([0.72, 0.1, 0.06], K.PLASTER), [[x, 10.7, z, 0.85], [x, 11.5, z, 0.1]], 10); }
  // The squid fleet, far out: a string of white-green lamps on the edge of the sea.
  yield; for (let i = 0; i < 7; i++) { const x = 90 + i * 95 + (i % 3) * 24, z = -1080 + (i % 2) * 130; g.add([x, 5, z], [0.75, 1, 0.86], 7.5, 1); g.add([x, 3, z], [0.24, 0.36, 0.32], 22, 0); }
  yield; for (const [x, z, h] of [[-12, -10, 9], [-17, -9.4, 11], [-22.5, -10.4, 10]] as const) { near(x, z); pine(m, r, x, 0, z, h, false, [2.4, 0.4], true, 1.2); }
  // One lamp on a pole by the quay, because somebody has to see the steps.
  yield; round(W([0.26, 0.2, 0.15], K.WOOD), [[14.7, 0, -6.6, 0.11], [14.7, 5.4, -6.6, 0.08]], 7); round(STEELY, [[14.7, 5.1, -6.6, 0.03], [14.2, 5.45, -6.4, 0.03], [13.7, 5.3, -6.2, 0.03]], 5); round(W([0.16, 0.3, 0.3], K.METAL), [[13.7, 5.34, -6.2, 0.05], [13.7, 5.16, -6.2, 0.3], [13.7, 5.15, -6.2, 0.02]], 10); round(W([1, 0.84, 0.55], K.PLAIN, 1), [[13.7, 5.16, -6.2, 0.05], [13.7, 5.06, -6.2, 0.11], [13.7, 4.98, -6.2, 0.02]], 8); g.add([13.7, 5.05, -6.1], [1, 0.66, 0.32], 2, 1);
}

export const harbour: Site = {
  lamps: 0, build,
  pools: [{ x: 7.3, y: 2.0, z: -9.2, c: [3.4, 1.6, 0.5], r: 4.2 }, { x: 3.6, y: 2.0, z: -9.2, c: [2.4, 1.15, 0.4], r: 3.2 }, { x: 12.9, y: 1.3, z: -8.7, c: [2.6, 0.9, 0.24], r: 2.4 }, { x: 13.7, y: 4.7, z: -6.0, c: [2.2, 1.35, 0.6], r: 4.6 }, { x: 19.5, y: 2.6, z: -7.2, c: [1.8, 1.05, 0.5], r: 5 }, { x: -3.9, y: 1.4, z: -9.2, c: [0.9, 1.3, 1.4], r: 2.2 }, { x: 0.6, y: 4, z: 3.6, c: [0.75, 0.55, 0.4], r: 5 }],
  people(who, P) {
    who(12.75, -10.0, 3.0, { top: CLOTH.white, legs: CLOTH.navy, hair: CLOTH.ink, hat: 'band', hatColor: CLOTH.rust, apron: CLOTH.navy, handL: [-0.22, 1.12, -0.4], handR: [0.28, 1.2, -0.34], turn: 0.2 }, 0);
    who(8.5, -8.35, 1.9, { sit: 0.36, top: CLOTH.rust, legs: CLOTH.khaki, hair: CLOTH.grey, hat: 'cap', hatColor: CLOTH.navy, lean: 0.14, handL: [-0.12, 0.76, -0.42], handR: [0.12, 0.98, -0.3] }, 0);
    who(10.3, -8.45, -1.75, { sit: 0.36, top: CLOTH.sage, legs: CLOTH.denim, hair: CLOTH.ink, lean: 0.06, handL: [-0.12, 0.74, -0.4], handR: [0.2, 0.74, -0.38], turn: -0.5 }, 0);
    who(7.0, -9.55, 2.85, { top: CLOTH.teal, legs: CLOTH.sand, skirt: true, hair: CLOTH.brown, hat: 'bun', apron: CLOTH.white, handL: [-0.13, 0.98, -0.28], handR: [0.13, 0.98, -0.28], turn: 0.35 }, 0);
    cat(P, 11.75, 0, -8.6, 1.9, [0.72, 0.36, 0.12]); cat(P, 13.7, 0, -8.2, -2.4, [0.82, 0.8, 0.74]); cat(P, 14.2, 0.9, -11.2, 2.7, [0.05, 0.055, 0.09]); cat(P, 0.35, 0.9, -9.9, 2.4, [0.4, 0.38, 0.4]);
  },
  steam: [[12.9, 1.05, -9.2, 1.1, 6], [3.6, 5.4, -13.6, 1.6, 5], [9.2, 0.74, -8.4, 0.3, 2]],
  friends: { who: [{ id: 'hako', who: 'nami' }, { id: 'suisei' }], at: [[-3.15, 0, -0.42]] },
  traffic: [['truck', -13, -4.6, 1.5, 4, 9.5, 2.4]],
  live: { // the harbour light: on for one, off for three; its shine on the water with it
    make(g) { g.add([0, 0, 0], [1, 0.14, 0.08], 5, 1); g.add([0, 0, 0], [0.4, 0.05, 0.03], 16, 0); },
    move(at, t) { const y = t % 4 < 1 ? 10 : -500; at.setXYZ(0, 40, y, -75); at.setXYZ(1, 40, y, -74); },
  },
  camera: { wide: [-6.4, 1.75, 9.2, 1.6, 2.5, -6, 41], tall: [-2.6, 1.9, 14.6, 4.6, 2.9, -12, 58] },
};
