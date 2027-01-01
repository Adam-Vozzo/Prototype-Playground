import { K } from '../../paint/mesher';
import type { Rng } from '../../core/rng';
import type { Rgb } from '../../core/types';
import type { ChunkCtx } from '../chunk';
import { RAIL_H, railOut, seaLevel } from './coast-shore';
import { boat } from './coast';
import { limb, root } from './touge-plants';
import { INK, STONE, TIMBER, VERMILION, block, boulder, face, house, put, roof, type Spot } from './touge-props';

/** Things that stand once on a coast: a bathhouse, a boatyard, the station out on the water, a breakwater with its light. */
type Solid = ChunkCtx['solid'];
/** Old mercury light, green-white: nothing like the warm windows. */
const MERCURY: Rgb = [0.7, 1, 0.84], TUBE: Rgb = [0.86, 1, 0.94];
/** Rain and fog take most of a light before it reaches you, so what's out on the water burns brighter then. */
export const carry = (c: ChunkCtx): number => { const w = c.leg.spec.weather; return 1 + w.rain * 1.5 + w.fog * 1.8; };
const by = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];

/** A lamp on a pole, its arm reaching `arm` towards the road: a tin shade and one bulb. */
function lampPost(m: Solid, glows: ChunkCtx['glows'], q: Spot, a: number, b: number, y: number, h: number, arm: number, color: Rgb, size: number): void {
  m.use({ color: [0.16, 0.17, 0.18], kind: K.METAL, seed: 0.3 }); const p = put(q, a, b, y), e = put(q, a, b - arm, y + h); limb(m, [[...p, 0.09], [p[0], p[1] + h - 0.3, p[2], 0.06], [...e, 0.04]], 5);
  limb(m, [[e[0], e[1] + 0.05, e[2], 0.07], [e[0], e[1] - 0.2, e[2], 0.42]], 8); m.use({ color, kind: K.PLAIN, glow: 1 }); block(m, q, a, b - arm, y + h - 0.42, 0.3, 0.3, 0.24, true); glows.add([e[0], e[1] - 0.35, e[2]], color, size, 0.8);
}

/** The public bath, open till late: a broad gabled hall, blue half-curtains over the door, and a tall chimney with steam going up past the stars. */
export function* bathhouse(c: ChunkCtx, r: Rng, at: Spot): Generator<void, void> {
  const { solid: m, glows } = c, q: Spot = { ...at, heading: at.heading - at.side * 0.45 }, tiles: Rgb = [0.07, 0.15, 0.17], wall: Rgb = [0.24, 0.31, 0.32];
  house(m, glows, r, q, 0, 1.2, -0.05, 12, 7.6, { storeys: 2, lit: 0.22, roof: tiles, hip: 0, wall }); yield;
  house(m, glows, r, q, -0.6, -3.7, -0.05, 4.8, 2.6, { lit: 1, roof: tiles, hip: 0, wall }); yield;
  m.use({ color: [0.05, 0.1, 0.42], kind: K.PLASTER, glow: 0.22, seed: 0.3 }); for (let i = 0; i < 5; i++) face(m, q, [[-2.72 + i * 0.86, -5.12, 1.35], [-1.92 + i * 0.86, -5.12, 1.35], [-1.92 + i * 0.86, -5.12, 2.4], [-2.72 + i * 0.86, -5.12, 2.4]]);
  m.use({ color: [0.8, 0.76, 0.64], kind: K.PLAIN, glow: 0.35 }); face(m, q, [[3, -2.72, 3.2], [5.4, -2.72, 3.2], [5.4, -2.72, 4.3], [3, -2.72, 4.3]]);
  // On the board, three curls of steam over a bowl: the sign for a hot bath.
  m.use({ color: VERMILION, kind: K.PLASTER, glow: 0.3 }); for (const x of [3.8, 4.2, 4.6]) face(m, q, [[x - 0.05, -2.76, 3.72], [x + 0.05, -2.76, 3.72], [x + 0.11, -2.76, 4.14], [x + 0.01, -2.76, 4.14]]); face(m, q, [[3.7, -2.76, 3.36], [4.7, -2.76, 3.36], [4.95, -2.76, 3.62], [3.45, -2.76, 3.62]]);
  yield;
  // The chimney, lit from the yard below.
  const f = put(q, 4.6, 6.8, 0), up = (y: number, w: number): number[] => [f[0], f[1] + y, f[2], w]; m.use({ color: [0.5, 0.47, 0.42], kind: K.PLASTER, seed: 0.6, glow: 0.1 }); limb(m, [up(-0.6, 1), up(17, 0.62)], 10);
  m.use({ color: VERMILION, kind: K.PLASTER, seed: 0.4, glow: 0.12 }); for (const y of [12.4, 15]) limb(m, [up(y, 0.77 - (y - 12.4) * 0.022), up(y + 1.2, 0.74 - (y - 12.4) * 0.022)], 10); m.use({ color: INK, kind: K.METAL }); limb(m, [up(16.9, 0.72), up(17.25, 0.72), up(17.25, 0.5)], 10);
  glows.add(put(q, 4.4, 4.6, 8.4), [0.5, 0.27, 0.11], 7, 3); glows.add(put(q, -0.6, -5.4, 1.9), [0.4, 0.3, 0.16], 6, 3);
  for (let i = 0; i < 6; i++) glows.add([f[0] + i * i * 0.13, f[1] + 18 + i * 1.7, f[2] + i * 0.5], by([0.17, 0.18, 0.2], 1 - i * 0.12), 1.5 + i * 0.75, 3);
  yield; m.use({ color: [0.3, 0.2, 0.12], kind: K.WOOD, seed: 0.5 }); for (let i = 0; i < 3; i++) block(m, q, 7.4, 2.4 + i * 1.3, 0, 2, 1.1, 1.5 - i * 0.2);
}

/** A boat pulled up for the winter under one lamp, nets hung out to dry beside it. */
export function* boatyard(c: ChunkCtx, r: Rng, q: Spot): Generator<void, void> {
  const { solid: m, glows } = c; m.use({ color: [0.3, 0.3, 0.29], kind: K.CONCRETE, seed: 0.4 }); block(m, q, 0, 0.2, -1, 25, 6.2, 1.06);
  m.use({ color: TIMBER, kind: K.WOOD, seed: 0.3 }); for (const a of [-8.2, -5.4, -2.6]) { block(m, q, a, 0.3, 0.06, 0.34, 2.7, 0.5); for (const b of [-1.05, 1.65]) block(m, q, a, b, 0.5, 0.2, 0.2, 1); }
  yield; boat(m, glows, r, { ...q, y: q.y + 0.86 }, -5.2, 0.3, 1.5, false, 0.07); yield;
  lampPost(m, glows, q, -0.6, 2.4, 0, 6.6, 2.4, MERCURY, 3); glows.add(put(q, -3.4, -1.2, 2.4), by(MERCURY, 0.24), 7.5, 3); glows.add(put(q, 3.4, -1, 1.8), by(MERCURY, 0.17), 6, 3); yield;
  // Nets over their rails, in heavy folds, floats along the hem.
  m.use({ color: TIMBER, kind: K.WOOD, seed: 0.6 }); for (const a of [1.8, 5.8, 9.8]) block(m, q, a, 0.6, 0, 0.13, 0.13, 3.1); block(m, q, 5.8, 0.6, 2.95, 8.8, 0.1, 0.1, true);
  for (const [a0, col] of [[2, [0.05, 0.24, 0.24]], [6, [0.3, 0.13, 0.05]]] as [number, Rgb][]) { yield; for (let i = 0; i < 9; i++) { const x = a0 + i * 0.41, w = 0.41, d = i % 2 ? 0.16 : -0.16, hem = (k: number): number => 0.75 + Math.sin(k * 0.9 + a0) * 0.28; m.use({ color: by(col, i % 2 ? 0.72 : 1.1), kind: K.PLASTER, seed: 0.2 + i * 0.07, glow: 0.1 }); face(m, q, [[x, 0.5 - d - 0.12, hem(i)], [x + w, 0.5 + d - 0.12, hem(i + 1)], [x + w, 0.55, 3], [x, 0.55, 3]]); if (i % 2) { m.use({ color: [0.55, 0.2, 0.04], kind: K.PLASTER }); block(m, q, x, 0.32, hem(i) - 0.1, 0.17, 0.17, 0.2, true); } } }
  yield; for (let i = 0; i < 6; i++) { m.use({ color: i % 3 ? [0.08, 0.3, 0.26] : [0.6, 0.2, 0.05], kind: K.PLASTER, seed: r.next() }); boulder(m, r, ...put(q, 0.4 + i * 0.62, -1.7 + (i % 2) * 0.4, 0.34), 0.32, 0.32, 0.32, false); }
  m.use({ color: [0.32, 0.24, 0.16], kind: K.WOOD, seed: 0.8 }); block(m, q, 5.4, -1.5, 0.06, 1, 0.6, 0.45); block(m, q, 6.7, -1.6, 0.06, 1, 0.6, 0.45); block(m, q, 5.9, -1.5, 0.5, 1, 0.6, 0.42);
}

/** The station on the causeway: a strip of platform with the sea on both sides, one shelter, its tubes still burning for the last train. */
export function* platform(c: ChunkCtx, s: number, sea: -1 | 1): Generator<void, void> {
  const { solid: m, glows, leg } = c, up = carry(c), T = RAIL_H + 0.85, N = 16;
  const at = (a: number, b: number, y: number): [number, number, number] => { const f = leg.at(s + a), d = sea * (f.half + railOut(leg, s + a) + b); return [f.x + Math.cos(f.heading) * d, seaLevel(leg, s + a) + y, f.z + Math.sin(f.heading) * d]; };
  const spot = (a: number, b: number): Spot => { const f = leg.at(s + a), p = at(a, b, T); root(s + a, sea * (f.half + railOut(leg, s + a) + b), p[1] - f.y, p[1]); return { x: p[0], y: p[1], z: p[2], heading: f.heading, side: sea }; };
  const strip = (b0: number, y0: number, b1: number, y1: number): void => { for (let a = -N; a < N; a += 4) m.quad(at(a, b0, y0), at(a, b1, y1), at(a + 4, b1, y1), at(a + 4, b0, y0), { uv: [b0, s + a, b0 + Math.abs(b1 - b0) + Math.abs(y1 - y0), s + a + 4] }); };
  spot(0, -3.4); m.near(s, 60, 0); m.use({ color: [0.36, 0.36, 0.35], kind: K.CONCRETE, seed: 0.3 }); strip(-5.1, T, -1.75, T); strip(-5.1, -0.8, -5.1, T); strip(-1.75, T, -1.75, 1.2); for (const a of [-N, N]) m.quad(at(a, -5.1, -0.8), at(a, -1.75, -0.8), at(a, -1.75, T), at(a, -5.1, T));
  m.use({ color: [0.72, 0.6, 0.16], kind: K.PLASTER, seed: 0.3 }); strip(-2.5, T + 0.02, -2.2, T + 0.02); yield;
  const f = spot(0, -3.7); m.use({ color: [0.5, 0.5, 0.46], kind: K.WOOD, seed: 0.4 }); for (const a of [-4, 0, 4]) for (const b of [-0.9, 0.9]) block(m, f, a, b, 0, 0.16, 0.16, 2.9);
  m.use({ color: [0.1, 0.24, 0.26], kind: K.WOOD, seed: 0.5 }); block(m, f, 0, 0.75, 0.42, 7, 0.45, 0.09, true); block(m, f, 0, 1, 0.75, 7, 0.07, 0.42, true); yield;
  roof(m, f, 0, 0, 2.9, 10, 3.6, 0.75, 0, [0.16, 0.24, 0.24]); m.use({ color: TUBE, kind: K.PLAIN, glow: 1 }); for (const a of [-2.6, 2.6]) block(m, f, a, 0, 2.66, 2.6, 0.16, 0.13, true); yield;
  for (const a of [-2.6, 2.6]) { glows.add(put(f, a, -0.2, 2.6), by(TUBE, 0.9 * up), 3, 0.6); glows.add(put(f, a, -0.6, 1.4), by(TUBE, 0.36 * up), 6.5, 3); }
  // The name board, lit from inside.
  const n = spot(-9, -3.9); m.use({ color: [0.2, 0.22, 0.24], kind: K.METAL }); for (const a of [-1.4, 1.4]) block(m, n, a, 0, 0, 0.1, 0.1, 2.3); m.use({ color: [0.9, 0.95, 0.9], kind: K.PLAIN, glow: 0.6 }); block(m, n, 0, 0, 1.2, 2.8, 0.14, 1.05, true); m.use({ color: [0.06, 0.2, 0.45], kind: K.PLAIN, glow: 0.3 }); face(m, n, [[-1.4, -0.09, 1.38], [1.4, -0.09, 1.38], [1.4, -0.09, 1.56], [-1.4, -0.09, 1.56]]); m.use({ color: INK, kind: K.PLAIN }); for (const x of [-0.72, -0.24, 0.24, 0.72]) face(m, n, [[x - 0.15, -0.09, 1.7], [x + 0.15, -0.09, 1.7], [x + 0.15, -0.09, 2.04], [x - 0.15, -0.09, 2.04]]);
  glows.add(put(n, 0, -0.5, 1.7), by(TUBE, 0.26), 3, 3); yield;
  for (const a of [-14, 13]) { const q = spot(a, -4.6); lampPost(m, glows, q, 0, 0, 0, 5.2, -0.9, by(TUBE, up), 2.8); }
  const h = T + 2.6; for (const a of [-14, -8, -3, 3, 13]) glows.add(at(a, -4.4, h), by(TUBE, (a === -8 ? 0.4 : 0.7) * up), 3.4, 10 + h);
}

/** A breakwater out past the railway: two boats asleep behind it under one lamp, and the little red light at its end. */
export function* mole(c: ChunkCtx, r: Rng, f: Spot): Generator<void, void> {
  const { solid: m, glows } = c, up2 = carry(c), y = 1.7; m.use({ color: [0.33, 0.33, 0.33], kind: K.CONCRETE, seed: 0.3 }); block(m, f, 0, 0, -2, 46, 4, y + 2); block(m, f, 0, 1.7, y, 46, 0.6, 1);
  for (let i = 0; i < 12; i++) { if (i % 4 === 0) yield; m.use({ color: [0.2, 0.2, 0.22], kind: K.ROCK, seed: r.next() }); boulder(m, r, ...put(f, i < 9 ? -22 + i * 5.4 : (i - 10) * 3 + 24, i < 9 ? 3.8 : 0.5 + (i % 2), 0.2), 2, 1.5, 1.7, false); }
  yield; const t = put(f, 19, 0, 0), up = (h: number, w: number): number[] => [t[0], t[1] + h, t[2], w]; m.use({ color: STONE, kind: K.STONE, seed: 0.5 }); block(m, f, 19, 0, y, 3.4, 3.2, 0.9);
  m.use({ color: [0.58, 0.07, 0.04], kind: K.PLASTER, seed: 0.5 }); limb(m, [up(2.5, 1.05), up(9.4, 0.7)], 10); limb(m, [up(9.4, 0.75), up(9.5, 1.15), up(9.75, 1.15), up(9.75, 0.5)], 10); m.use({ color: [1, 0.16, 0.08], kind: K.PLAIN, glow: 1 }); limb(m, [up(9.75, 0.48), up(10.9, 0.48)], 8); m.use({ color: [0.58, 0.07, 0.04], kind: K.PLASTER }); limb(m, [up(10.9, 0.68), up(11.6, 0.05)], 8);
  glows.add(put(f, 19, 0, 10.3), by([1.1, 0.14, 0.07], up2), 5, 0); glows.add(put(f, 19, -2.4, 10.3), by([1, 0.13, 0.06], up2), 4.4, 20.3);
  yield; boat(m, glows, r, f, -9.5, -4.4, 1.7, true); yield; boat(m, glows, r, f, 3, -4.2, 1.4, false); yield;
  lampPost(m, glows, f, -3.4, 0.6, y, 6.2, 1.6, by([1, 0.74, 0.4], up2), 3.6); glows.add(put(f, -4, -2.4, 4), by([0.5, 0.31, 0.13], up2), 9, 3); for (const a of [-9, -3.4]) glows.add(put(f, a, -1.4, 7.8), by([0.95, 0.62, 0.28], up2), 3.6, 17.8);
}
