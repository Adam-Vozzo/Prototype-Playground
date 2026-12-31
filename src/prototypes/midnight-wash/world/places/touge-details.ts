import type { Rng } from '../../core/rng';
import type { Rgb } from '../../core/types';
import { K, type Glows, type Mesher } from '../../paint/mesher';
import { LEAF } from '../../paint/surfaces/nature-atlas';
import { GREEN, HYDRANGEA, limb, stand } from './touge-plants';
import { INK, STONE, TIMBER, VERMILION, WARM, block, face, lantern, put, roof, type Spot } from './touge-props';

/** Small lit things beside a dark road, one at a time: what you remember of the drive. Each stands on level ground, facing the road (-b). */
export type Detail = 'vending' | 'stop' | 'foxes';
export const DETAILS: readonly Detail[] = ['vending', 'stop', 'foxes'];

export function detail(what: Detail, m: Mesher, g: Glows, r: Rng, at: Spot): void {
  const q = { ...at, heading: at.heading - at.side * 0.5 }; // turned to meet you as you come
  if (what === 'vending') vending(m, g, r, q); else if (what === 'stop') busStop(m, g, r, q); else foxes(m, g, r, q);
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
function vending(m: Mesher, g: Glows, r: Rng, q: Spot): void {
  m.use({ color: [0.36, 0.35, 0.34], kind: K.CONCRETE, seed: 0.3 }); block(m, q, 0, 0.1, -0.7, 5.4, 1.7, 0.76);
  for (const [a, shell] of [[-0.62, [0.52, 0.06, 0.05]], [0.66, [0.62, 0.64, 0.64]]] as [number, Rgb][]) {
    m.use({ color: shell, kind: K.PLASTER, seed: 0.4 }); block(m, q, a, 0.3, 0.06, 1.12, 0.8, 1.9); const z = -0.12;
    m.use({ color: [0.92, 0.95, 1], kind: K.PLAIN, glow: 0.42 }); face(m, q, [[a - 0.48, z, 0.98], [a + 0.48, z, 0.98], [a + 0.48, z, 1.84], [a - 0.48, z, 1.84]]);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const x = a - 0.4 + i * 0.16, y = 1.02 + j * 0.28; m.use({ color: r.pick<Rgb>([[0.8, 0.1, 0.06], [0.08, 0.3, 0.6], [0.1, 0.45, 0.22], [0.85, 0.5, 0.06], [0.3, 0.14, 0.06]]), kind: K.PLAIN, glow: 0.3 }); face(m, q, [[x - 0.05, z - 0.02, y], [x + 0.05, z - 0.02, y], [x + 0.05, z - 0.02, y + 0.19], [x - 0.05, z - 0.02, y + 0.19]]); }
    m.use({ color: INK, kind: K.PLASTER }); face(m, q, [[a - 0.36, z, 0.24], [a + 0.3, z, 0.24], [a + 0.3, z, 0.48], [a - 0.36, z, 0.48]]); m.use({ color: [1, 0.35, 0.1], kind: K.PLAIN, glow: 0.8 }); face(m, q, [[a + 0.3, z - 0.01, 0.74], [a + 0.42, z - 0.01, 0.74], [a + 0.42, z - 0.01, 0.8], [a + 0.3, z - 0.01, 0.8]]);
    g.add(put(q, a, -0.5, 1.4), [0.2, 0.27, 0.34], 1.5, 0.8);
  }
  g.add(put(q, 0, -1, 0.9), [0.09, 0.13, 0.17], 3.4, 0);
  // A tin roof over them on two posts.
  m.use({ color: TIMBER, kind: K.WOOD, seed: 0.5 }); for (const a of [-1.7, 1.75]) block(m, q, a, -0.45, 0, 0.11, 0.11, 2.5); m.use({ color: [0.2, 0.27, 0.3], kind: K.METAL, seed: 0.4 }); face(m, q, [[-2.1, -0.85, 2.42], [2.1, -0.85, 2.42], [2.1, 1, 2.8], [-2.1, 1, 2.8]]);
  m.use({ color: [0.62, 0.42, 0.06], kind: K.PLASTER, seed: 0.4 }); block(m, q, 2.25, -0.2, 0.06, 0.5, 0.4, 0.34);
  cat(m, q, 2.25, -0.2, 0.4, [0.05, 0.05, 0.065], 1, -1); cat(m, q, -1.62, -0.42, 0.06, [0.72, 0.68, 0.6], 1.05, 1); cat(m, q, -2.15, -0.3, 0.06, [0.5, 0.24, 0.07], 0.85, 1);
}

/** The last bus went hours ago: a wooden shelter with its bulb still on, and somebody's red umbrella. */
function busStop(m: Mesher, g: Glows, r: Rng, q: Spot): void {
  m.use({ color: STONE, kind: K.STONE, seed: 0.2 }); block(m, q, 0, 0.35, -0.7, 4.2, 2, 0.8);
  m.use({ color: [0.2, 0.125, 0.085], kind: K.WOOD, seed: 0.3 }); block(m, q, 0, 1.12, 0.1, 3.4, 0.1, 2.25); for (const a of [-1.66, 1.66]) { block(m, q, a, 0.72, 0.1, 0.1, 0.9, 2.2); block(m, q, a, -0.35, 0.1, 0.14, 0.14, 2.35); }
  m.use({ color: [0.34, 0.2, 0.12], kind: K.WOOD, seed: 0.6 }); block(m, q, 0, 0.8, 0.5, 3, 0.42, 0.08, true); for (const a of [-1.2, 1.2]) block(m, q, a, 0.8, 0.1, 0.09, 0.36, 0.4);
  roof(m, q, 0, 0.36, 2.42, 4.3, 2.5, 0.85, 0, [0.13, 0.17, 0.21]);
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
function foxes(m: Mesher, g: Glows, r: Rng, q: Spot): void {
  m.use({ color: STONE, kind: K.STONE, seed: 0.6 }); block(m, q, 0, 0.6, -0.8, 4.4, 2.2, 0.86); block(m, q, 0, 1, 0, 1.7, 1.2, 0.62);
  m.use({ color: VERMILION, kind: K.WOOD, seed: 0.3 }); block(m, q, 0, 1.1, 0.6, 1, 0.8, 0.9); m.use({ color: WARM, kind: K.PLAIN, glow: 0.8 }); face(m, q, [[-0.32, 0.69, 0.72], [0.32, 0.69, 0.72], [0.32, 0.69, 1.32], [-0.32, 0.69, 1.32]]); m.use({ color: INK, kind: K.WOOD }); for (const a of [-0.16, 0, 0.16]) block(m, q, a, 0.68, 0.72, 0.03, 0.03, 0.6);
  roof(m, q, 0, 1.05, 1.5, 1.9, 1.7, 0.62, 0, [0.13, 0.19, 0.2]);
  for (const s of [-1, 1]) {
    const a = s * 1.35; m.use({ color: STONE, kind: K.STONE, seed: 0.4 }); block(m, q, a, 0.25, 0, 0.62, 0.62, 0.5); m.use({ color: [0.62, 0.6, 0.56], kind: K.PLASTER, seed: 0.2 }); const y = 0.5;
    limb(m, ring(q, a, 0.25, [[0, 0.1, y - 0.02, 0.2], [0, 0.08, y + 0.2, 0.19], [0, -0.05, y + 0.5, 0.115], [0, -0.08, y + 0.6, 0.1]]), 6); limb(m, ring(q, a, 0.25, [[0, 0.05, y + 0.62, 0.09], [0, -0.08, y + 0.68, 0.125], [0, -0.2, y + 0.65, 0.07], [0, -0.32, y + 0.62, 0.02]]), 6);
    for (const e of [-1, 1]) { const x = a + e * 0.075; face(m, q, [[x - 0.05, 0.2, y + 0.74], [x + 0.05, 0.2, y + 0.74], [x + e * 0.015, 0.2, y + 0.98], [x + e * 0.015, 0.2, y + 0.98]]); } limb(m, ring(q, a, 0.25, [[0, 0.22, y + 0.05, 0.07], [0, 0.36, y + 0.3, 0.12], [0, 0.32, y + 0.62, 0.02]]), 5);
    m.use({ color: [0.62, 0.045, 0.04], kind: K.PLASTER, seed: 0.5 }); limb(m, ring(q, a, 0.25, [[0, -0.03, y + 0.33, 0.2], [0, -0.07, y + 0.56, 0.12]]), 7);
    lantern(m, g, q, s * 2.35, -0.1, 0, 0.85); const c = put(q, s * 0.55, 0.52, 0.7); m.use({ color: [1, 0.75, 0.4], kind: K.PLAIN, glow: 1 }); block(m, q, s * 0.55, 0.52, 0.62, 0.05, 0.05, 0.13); g.add(c, [1, 0.5, 0.18], 0.45, 0.3);
  }
  g.add(put(q, 0, 0.3, 1), [0.5, 0.24, 0.08], 2.2, 0.2);
  for (const s of [-1, 1]) stand(m, ...put(q, s * 2.9, 0.9, -0.3), 0.95, 0.8, r.pick(LEAF.HYDRANGEA), GREEN.fern, r.next(), 0.1, HYDRANGEA);
}
