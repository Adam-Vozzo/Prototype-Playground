import type { Rng } from '../../core/rng';
import type { Rgb } from '../../core/types';
import { K, type Glows, type Mesher } from '../../paint/mesher';
import { LEAF } from '../../paint/surfaces/nature-atlas';
import type { Ground } from './touge-ground';
import { GREEN, HYDRANGEA, PLUME, limb, root, stand, tone } from './touge-plants';
import { INK, STONE, TIMBER, VERMILION, WARM, block, face, house, lantern, put, roof, type Spot } from './touge-props';

/** Small lit things beside a dark road, one at a time: what you remember of the drive. Each stands on level ground, facing the road (-b). */
export type Detail = 'vending' | 'stop' | 'foxes';
export const DETAILS: readonly Detail[] = ['vending', 'stop', 'foxes'];

export function* detail(what: Detail, m: Mesher, g: Glows, r: Rng, at: Spot): Generator<void, void> {
  const q = { ...at, heading: at.heading - at.side * 0.5 }; // turned to meet you as you come
  yield* (what === 'vending' ? vending : what === 'stop' ? busStop : foxes)(m, g, r, q);
}

type P3 = [number, number, number];
const ring = (q: Spot, a: number, b: number, pts: [number, number, number, number][]): number[][] => pts.map(([da, db, y, rad]) => [...put(q, a + da, b + db, y), rad]);

/** A cat sitting up, tail round its feet, looking at the road. About 0.55 m: a big cat, but you're passing at 100. */
export function cat(m: Mesher, q: Spot, a: number, b: number, y: number, color: Rgb, k = 1, turn = 0): void {
  m.use({ color, kind: K.PLASTER, seed: 0.3 });
  limb(m, ring(q, a, b, [[0, 0.05 * k, y - 0.02, 0.17 * k], [0, 0.04 * k, y + 0.14 * k, 0.175 * k], [0, -0.02 * k, y + 0.34 * k, 0.1 * k], [turn * 0.03, -0.05 * k, y + 0.4 * k, 0.09 * k]]), 6);
  limb(m, ring(q, a, b, [[turn * 0.03, -0.06 * k, y + 0.38 * k, 0.07 * k], [turn * 0.04, -0.07 * k, y + 0.45 * k, 0.125 * k], [turn * 0.04, -0.07 * k, y + 0.54 * k, 0.11 * k], [turn * 0.04, -0.07 * k, y + 0.58 * k, 0.03 * k]]), 6);
  for (const s of [-1, 1]) { const x = a + turn * 0.04 + s * 0.075 * k, z = b - 0.07 * k, h = y + 0.54 * k; face(m, q, [[x - 0.05 * k, z, h], [x + 0.05 * k, z, h], [x + s * 0.02 * k, z, h + 0.13 * k], [x + s * 0.02 * k, z, h + 0.13 * k]]); }
  limb(m, ring(q, a, b, [[0.12 * k, 0.16 * k, y + 0.03, 0.045 * k], [0.22 * k, 0, y + 0.03, 0.04 * k], [0.12 * k, -0.17 * k, y + 0.03, 0.03 * k]]), 4);
}

/** Two drinks machines humming in the dark, a crate for a seat, and the cats who like the warm. */
function* vending(m: Mesher, g: Glows, r: Rng, q: Spot): Generator<void, void> {
  m.use({ color: [0.36, 0.35, 0.34], kind: K.CONCRETE, seed: 0.3 }); block(m, q, 0, 0.1, -0.7, 5.4, 1.7, 0.76);
  for (const [a, shell] of [[-0.62, [0.52, 0.06, 0.05]], [0.66, [0.62, 0.64, 0.64]]] as [number, Rgb][]) {
    m.use({ color: shell, kind: K.PLASTER, seed: 0.4 }); block(m, q, a, 0.3, 0.06, 1.12, 0.8, 1.9); const z = -0.12;
    m.use({ color: [0.92, 0.95, 1], kind: K.PLAIN, glow: 0.26 }); face(m, q, [[a - 0.48, z, 0.98], [a + 0.48, z, 0.98], [a + 0.48, z, 1.84], [a - 0.48, z, 1.84]]);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const x = a - 0.4 + i * 0.16, y = 1.02 + j * 0.28; m.use({ color: r.pick<Rgb>([[0.8, 0.1, 0.06], [0.08, 0.3, 0.6], [0.1, 0.45, 0.22], [0.85, 0.5, 0.06], [0.3, 0.14, 0.06]]), kind: K.PLAIN, glow: 0.2 }); face(m, q, [[x - 0.05, z - 0.02, y], [x + 0.05, z - 0.02, y], [x + 0.05, z - 0.02, y + 0.19], [x - 0.05, z - 0.02, y + 0.19]]); }
    m.use({ color: INK, kind: K.PLASTER }); face(m, q, [[a - 0.36, z, 0.24], [a + 0.3, z, 0.24], [a + 0.3, z, 0.48], [a - 0.36, z, 0.48]]); m.use({ color: [1, 0.35, 0.1], kind: K.PLAIN, glow: 0.8 }); face(m, q, [[a + 0.3, z - 0.01, 0.74], [a + 0.42, z - 0.01, 0.74], [a + 0.42, z - 0.01, 0.8], [a + 0.3, z - 0.01, 0.8]]);
    g.add(put(q, a, -0.5, 1.4), [0.1, 0.14, 0.19], 1.2, 0.8);
  }
  g.add(put(q, 0, -1, 0.9), [0.05, 0.075, 0.1], 3, 0);
  yield;
  // A tin roof over them on two posts.
  m.use({ color: TIMBER, kind: K.WOOD, seed: 0.5 }); for (const a of [-1.7, 1.75]) block(m, q, a, -0.45, 0, 0.11, 0.11, 2.5); m.use({ color: [0.2, 0.27, 0.3], kind: K.METAL, seed: 0.4 }); face(m, q, [[-2.1, -0.85, 2.42], [2.1, -0.85, 2.42], [2.1, 1, 2.8], [-2.1, 1, 2.8]]);
  m.use({ color: [0.62, 0.42, 0.06], kind: K.PLASTER, seed: 0.4 }); block(m, q, 2.25, -0.2, 0.06, 0.5, 0.4, 0.34);
  cat(m, q, 2.25, -0.2, 0.4, [0.05, 0.05, 0.065], 1, -1); cat(m, q, -1.62, -0.42, 0.06, [0.72, 0.68, 0.6], 1.05, 1); cat(m, q, -2.15, -0.3, 0.06, [0.5, 0.24, 0.07], 0.85, 1);
}

/** The last bus went hours ago: a wooden shelter with its bulb still on, and somebody's red umbrella. */
function* busStop(m: Mesher, g: Glows, r: Rng, q: Spot): Generator<void, void> {
  m.use({ color: STONE, kind: K.STONE, seed: 0.2 }); block(m, q, 0, 0.35, -0.7, 4.2, 2, 0.8);
  m.use({ color: [0.2, 0.125, 0.085], kind: K.WOOD, seed: 0.3 }); block(m, q, 0, 1.12, 0.1, 3.4, 0.1, 2.25); for (const a of [-1.66, 1.66]) { block(m, q, a, 0.72, 0.1, 0.1, 0.9, 2.2); block(m, q, a, -0.35, 0.1, 0.14, 0.14, 2.35); }
  m.use({ color: [0.34, 0.2, 0.12], kind: K.WOOD, seed: 0.6 }); block(m, q, 0, 0.8, 0.5, 3, 0.42, 0.08, true); for (const a of [-1.2, 1.2]) block(m, q, a, 0.8, 0.1, 0.09, 0.36, 0.4);
  roof(m, q, 0, 0.36, 2.42, 4.3, 2.5, 0.85, 0, [0.13, 0.17, 0.21]);
  yield;
  // A lamp-lit back wall with old enamel plates and a timetable.
  const plate = (a: number, y: number, w: number, h: number, color: Rgb, glow = 0): void => { m.use({ color, kind: K.PLASTER, seed: 0.7, glow }); face(m, q, [[a - w / 2, 1.05, y], [a + w / 2, 1.05, y], [a + w / 2, 1.05, y + h], [a - w / 2, 1.05, y + h]]); };
  plate(-0.95, 1.25, 0.56, 0.78, [0.72, 0.68, 0.56], 0.16); plate(-0.18, 1.42, 0.42, 0.6, [0.5, 0.08, 0.05], 0.12); plate(0.5, 1.3, 0.5, 0.36, [0.1, 0.2, 0.42], 0.12);
  m.use({ color: [1, 0.78, 0.45], kind: K.PLAIN, glow: 1 }); block(m, q, 0.1, 0.1, 2.02, 0.17, 0.17, 0.2, true); g.add(put(q, 0.1, 0.05, 2.1), [1, 0.64, 0.3], 1.5, 0.8); g.add(put(q, 0, 0.2, 1.3), [0.46, 0.25, 0.09], 2.8, 0);
  // The umbrella, leaning in the corner.
  m.use({ color: [0.75, 0.05, 0.05], kind: K.PLASTER, seed: 0.2 }); limb(m, ring(q, 1.2, 0.5, [[0, 0, 0.16, 0.015], [0.06, 0.05, 0.42, 0.075], [0.2, 0.2, 1.02, 0.03]]), 6); m.use({ color: TIMBER, kind: K.WOOD }); limb(m, ring(q, 1.2, 0.5, [[0.2, 0.2, 1, 0.018], [0.25, 0.26, 1.22, 0.018]]), 4);
  // The stop itself: a round sign on a pole.
  m.use({ color: [0.62, 0.62, 0.58], kind: K.METAL, seed: 0.3 }); const p = put(q, -2.7, -0.35, -0.5); limb(m, [[...p, 0.05], [p[0], p[1] + 2.7, p[2], 0.05]], 5); block(m, q, -2.7, -0.35, -0.5, 0.5, 0.5, 0.66);
  for (const [rad, z, color] of [[0.36, -0.42, [0.75, 0.73, 0.66]], [0.27, -0.44, [0.62, 0.09, 0.05]]] as [number, number, Rgb][]) { m.use({ color, kind: K.PLASTER, seed: 0.5, glow: 0.05 }); const c: P3 = [-2.7, z, 2.35]; for (let i = 0; i < 10; i++) { const t = (i / 10) * 6.283, u = ((i + 1) / 10) * 6.283; face(m, q, [c, [-2.7 + Math.cos(t) * rad, z, 2.35 + Math.sin(t) * rad], [-2.7 + Math.cos(u) * rad, z, 2.35 + Math.sin(u) * rad], c]); } }
  void r;
}

/** A hip-high shrine to the harvest god: a pair of stone foxes in red bibs, candles, and one small gate. */
function* foxes(m: Mesher, g: Glows, r: Rng, q: Spot): Generator<void, void> {
  m.use({ color: STONE, kind: K.STONE, seed: 0.6 }); block(m, q, 0, 0.6, -0.8, 4.4, 2.2, 0.86); block(m, q, 0, 1, 0, 1.7, 1.2, 0.62);
  m.use({ color: VERMILION, kind: K.WOOD, seed: 0.3 }); block(m, q, 0, 1.1, 0.6, 1, 0.8, 0.9); m.use({ color: WARM, kind: K.PLAIN, glow: 0.8 }); face(m, q, [[-0.32, 0.69, 0.72], [0.32, 0.69, 0.72], [0.32, 0.69, 1.32], [-0.32, 0.69, 1.32]]); m.use({ color: INK, kind: K.WOOD }); for (const a of [-0.16, 0, 0.16]) block(m, q, a, 0.68, 0.72, 0.03, 0.03, 0.6);
  roof(m, q, 0, 1.05, 1.5, 1.9, 1.7, 0.62, 0, [0.13, 0.19, 0.2]);
  for (const s of [-1, 1]) {
    yield; const a = s * 1.35; m.use({ color: STONE, kind: K.STONE, seed: 0.4 }); block(m, q, a, 0.25, 0, 0.62, 0.62, 0.5); m.use({ color: [0.62, 0.6, 0.56], kind: K.PLASTER, seed: 0.2 }); const y = 0.5;
    limb(m, ring(q, a, 0.25, [[0, 0.1, y - 0.02, 0.2], [0, 0.08, y + 0.2, 0.19], [0, -0.05, y + 0.5, 0.115], [0, -0.08, y + 0.6, 0.1]]), 6); limb(m, ring(q, a, 0.25, [[0, 0.05, y + 0.62, 0.09], [0, -0.08, y + 0.68, 0.125], [0, -0.2, y + 0.65, 0.07], [0, -0.32, y + 0.62, 0.02]]), 6);
    for (const e of [-1, 1]) { const x = a + e * 0.075; face(m, q, [[x - 0.05, 0.2, y + 0.74], [x + 0.05, 0.2, y + 0.74], [x + e * 0.015, 0.2, y + 0.98], [x + e * 0.015, 0.2, y + 0.98]]); } limb(m, ring(q, a, 0.25, [[0, 0.22, y + 0.05, 0.07], [0, 0.36, y + 0.3, 0.12], [0, 0.32, y + 0.62, 0.02]]), 5);
    m.use({ color: [0.62, 0.045, 0.04], kind: K.PLASTER, seed: 0.5 }); limb(m, ring(q, a, 0.25, [[0, -0.03, y + 0.33, 0.2], [0, -0.07, y + 0.56, 0.12]]), 7);
    lantern(m, g, q, s * 2.35, -0.1, 0, 0.85); const c = put(q, s * 0.55, 0.52, 0.7); m.use({ color: [1, 0.75, 0.4], kind: K.PLAIN, glow: 1 }); block(m, q, s * 0.55, 0.52, 0.62, 0.05, 0.05, 0.13); g.add(c, [1, 0.5, 0.18], 0.45, 0.3);
  }
  g.add(put(q, 0, 0.3, 1), [0.5, 0.24, 0.08], 2.2, 0.2);
  for (const s of [-1, 1]) stand(m, ...put(q, s * 2.9, 0.9, -0.3), 0.95, 0.8, r.pick(LEAF.HYDRANGEA), GREEN.fern, r.next(), 0.1, HYDRANGEA);
}

/**
 * The first strip of land between two branches, before there's room for trees: pampas and long grass, a low stone wall where the town begins,
 * and now and then a little truck somebody left for the night.
 */
export function* gore(m: Mesher, g: Ground, r: Rng, from: number, to: number, side: -1 | 1): Generator<void, void> {
  const { leg } = g, twin = leg.twin, p = [0, 0, 0]; if (!twin || from > 190) return;
  /** On the paved deck near the gore, on the ground after it. */
  const on = (s: number, out: number): number => { const h = g.at(s, side, out, p), f = leg.at(s), y = f.y - f.bank * side * f.half + 0.01; if (s < 175 && p[1]! < y && g.limit(s, side) < 11) p[1] = y; root(s, side * (f.half + out), h, p[1]!); return p[1]!; };
  const at = (() => { if (!g.town || !r.chance(0.65)) return -1; for (let s = 60; s < 130; s += 2) if (g.limit(s, side) > 5.6) return s + 3; return -1; })();
  let n = 0;
  for (let s = Math.max(from, 44); s < Math.min(to, 185); s += 0.75) {
    if (++n % 24 === 0) yield; const lim = g.limit(s, side), k = r.range(0.75, 1.25), out = 0.95 + k * 0.5 + Math.pow(r.next(), 0.8) * (lim - 2.2 - k * 0.5), pick = r.next(); if (lim < 2.9 || (at > 0 && Math.abs(s - at) < 3.2)) continue; on(s, out);
    const [x, y, z] = p as [number, number, number], w = Math.min(1.05 * k, out - 0.25);
    if (pick < 0.42) stand(m, x, y - 0.1, z, w, 1.15 * k, r.pick(LEAF.SUSUKI), tone(GREEN.grass, r), r.next(), 0.45, PLUME); else if (pick < 0.8) stand(m, x, y - 0.12, z, w, 0.7 * k, r.pick(LEAF.TUFT), tone(GREEN.grass, r), r.next(), 0.35); else stand(m, x, y - 0.25, z, w, 0.62 * k, r.pick(pick < 0.93 ? LEAF.WEED : LEAF.FERN), tone(GREEN.shrub, r), r.next(), 0.15);
  }
  if (!g.town) return;
  yield;
  for (let s = Math.ceil(Math.max(from, 52) / 4) * 4; s < Math.min(to, 172); s += 4) {
    const a = g.limit(s, side) - 0.5, b = g.limit(s + 4, side) - 0.5; if (a < 2.6 || b < 2.6) continue;
    const y0 = on(s, a), A = [p[0]!, p[2]!], y1 = on(s + 4, b), B = [p[0]!, p[2]!], dx = B[0]! - A[0]!, dz = B[1]! - A[1]!, l = Math.hypot(dx, dz), ux = (dz / l) * 0.2, uz = (-dx / l) * 0.2, top = 0.62;
    m.use({ color: STONE, kind: K.STONE, seed: 0.35 }); const V = (e: number[], y: number, c: number): [number, number, number] => [e[0]! + ux * c, y, e[1]! + uz * c];
    m.quad(V(A, y0 - 0.6, -1), V(B, y1 - 0.6, -1), V(B, y1 + top, -1), V(A, y0 + top, -1)); m.quad(V(B, y1 - 0.6, 1), V(A, y0 - 0.6, 1), V(A, y0 + top, 1), V(B, y1 + top, 1)); m.quad(V(A, y0 + top, -1), V(B, y1 + top, -1), V(B, y1 + top, 1), V(A, y0 + top, 1));
  }
  if (at >= from && at < to) { yield; const out = Math.min(3, g.limit(at, side) - 2.2); on(at, out); truck(m, { x: p[0]!, y: p[1]!, z: p[2]!, heading: leg.at(at).heading - side * 0.07, side }, r); }
}
/** A kei truck, white gone chalky, a tarpaulin roped over the bed. 3.3 m long: a toy of a thing. */
export function truck(m: Mesher, q: Spot, r: Rng): void {
  const white: Rgb = [0.5, 0.51, 0.5], dark: Rgb = [0.035, 0.04, 0.055];
  m.use({ color: white, kind: K.PLASTER, seed: 0.4 }); block(m, q, 1.05, 0, 0.34, 1.15, 1.4, 0.72, true); // cab, below the windows
  for (const s of [-1, 1]) face(m, q, [[0.5, s * 0.68, 1.04], [1.6, s * 0.7, 1.04], [1.36, s * 0.6, 1.72], [0.5, s * 0.62, 1.72]]); // sides, then roof and back
  face(m, q, [[0.48, -0.62, 1.74], [1.38, -0.62, 1.74], [1.38, 0.62, 1.74], [0.48, 0.62, 1.74]]); face(m, q, [[0.48, -0.69, 0.6], [0.48, 0.69, 0.6], [0.48, 0.62, 1.74], [0.48, -0.62, 1.74]]);
  m.use({ color: dark, kind: K.PLASTER, seed: 0.2 }); face(m, q, [[1.61, -0.62, 1.08], [1.61, 0.62, 1.08], [1.39, 0.55, 1.66], [1.39, -0.55, 1.66]]); face(m, q, [[0.47, -0.5, 1.12], [0.47, 0.5, 1.12], [0.47, 0.48, 1.6], [0.47, -0.48, 1.6]]);
  for (const s of [-1, 1]) face(m, q, [[0.66, s * 0.7, 1.1], [1.46, s * 0.72, 1.1], [1.28, s * 0.64, 1.62], [0.66, s * 0.65, 1.62]]);
  m.use({ color: white, kind: K.PLASTER, seed: 0.6 }); block(m, q, -0.6, 0, 0.55, 2.0, 1.42, 0.12, true); for (const s of [-1, 1]) block(m, q, -0.6, s * 0.69, 0.62, 2.0, 0.05, 0.3); block(m, q, -1.58, 0, 0.62, 0.05, 1.42, 0.3);
  const tarp = r.pick<Rgb>([[0.07, 0.2, 0.36], [0.1, 0.24, 0.18], [0.42, 0.24, 0.07]]); m.use({ color: tarp, kind: K.PLASTER, seed: 0.8 });
  const T: [number, number, number][][] = [-1.54, -0.9, -0.2, 0.4].map((a, i) => { const h = [0.98, 1.36, 1.28, 1.05][i]!; return [[a, -0.7, 0.92], [a, -0.3, h], [a, 0.34, h - 0.05], [a, 0.7, 0.92]]; });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) face(m, q, [T[i]![j]!, T[i + 1]![j]!, T[i + 1]![j + 1]!, T[i]![j + 1]!]);
  m.use({ color: dark, kind: K.PLASTER }); for (const a of [1.12, -0.98]) for (const s of [-1, 1]) { const c = put(q, a, s * 0.6, 0.26), e = put(q, a, s * 0.72, 0.26); limb(m, [[...c, 0.01], [...c, 0.27], [...e, 0.27], [...e, 0.01]], 9); }
  m.use({ color: [0.5, 0.05, 0.04], kind: K.REFLECT }); for (const s of [-1, 1]) block(m, q, -1.62, s * 0.55, 0.46, 0.03, 0.16, 0.09);
}
/** An inn that hasn't gone to bed: every window warm, red lanterns under the eaves, a truck in the yard. Turned to meet you as you come. */
export function* inn(m: Mesher, glows: Glows, r: Rng, at: Spot): Generator<void, void> {
  const q: Spot = { ...at, heading: at.heading - at.side * 0.55 };
  house(m, glows, r, q, 0, 0, -0.05, 11, 6.4, { storeys: 2, lit: 0.85, shop: true, roof: [0.1, 0.13, 0.17], hip: 1.5, wall: TIMBER });
  yield; house(m, glows, r, q, 8.3, 1, -0.05, 5, 5, { lit: 0.4, roof: [0.1, 0.13, 0.17], hip: 0 });
  yield;
  for (let i = 0; i < 6; i++) { const a = -4.6 + i * 1.84; m.use({ color: [0.85, 0.1, 0.04], kind: K.PLASTER, glow: 0.55 }); const l = put(q, a, -4.1, 1.95); limb(m, [[...l, 0.1], [l[0], l[1] + 0.1, l[2], 0.21], [l[0], l[1] + 0.42, l[2], 0.21], [l[0], l[1] + 0.52, l[2], 0.1]], 6); glows.add([l[0], l[1] + 0.25, l[2]], [0.5, 0.1, 0.035], 0.9, 3); }
  // Half-curtains over the door.
  m.use({ color: [0.1, 0.13, 0.32], kind: K.PLASTER, seed: r.next() }); for (let k = 0; k < 4; k++) face(m, q, [[-1.7 + k * 0.85, -3.55, 1.7], [-0.9 + k * 0.85, -3.55, 1.7], [-0.9 + k * 0.85, -3.55, 2.45], [-1.7 + k * 0.85, -3.55, 2.45]]);
  glows.add(put(q, 0, -5, 1.8), [0.42, 0.21, 0.075], 7, 3); // the whole front, warm on the air
  yield; truck(m, { ...put3(q, -8, -1.4), heading: q.heading + 0.5, side: q.side }, r);
  for (let k = 0; k < 7; k++) { const a = r.range(-6, 6); stand(m, ...put(q, a, -3.6, -0.35), 0.6, 0.5, r.pick([...LEAF.WEED, ...LEAF.HYDRANGEA]), tone(GREEN.fern, r), r.next(), 0.1, HYDRANGEA); }
}
const put3 = (q: Spot, a: number, b: number): { x: number; y: number; z: number } => { const [x, y, z] = put(q, a, b, 0); return { x, y, z }; };
