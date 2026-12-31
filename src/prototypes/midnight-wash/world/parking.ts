import * as THREE from 'three';
import { makeCar, makeTraffic, type CarModel } from '../cars/cars';
import type { Leg } from '../core/leg';
import { Rng } from '../core/rng';
import type { Rgb, TrafficCar } from '../core/types';
import { celMaterial, glowMaterial, NOISE, shadowMaterial, shared, worldMaterial } from '../paint/materials';
import { Glows, K, Mesher, type Brush } from '../paint/mesher';
import { LEAF } from '../paint/surfaces/nature-atlas';
import { newCar } from '../sim/sim';
import { cat, CLOTH, person } from './parking-people';
import { broad, GREEN, limb, root as foot, stand } from './places/touge-plants';
import { roof, type Spot } from './places/touge-props';
import { signs, type Uv } from './signs';

/** A rest area at night, standing on its own at the world's origin. Show `root` instead of the road; call `update` after View.update has set the mood. */
export interface Parking {
  readonly root: THREE.Object3D;
  /** A slow drift round the place, for behind the shop. Writes into and returns the same object. `aspect` below 1 frames it for a phone held upright. */
  camera(t: number, aspect: number): { position: THREE.Vector3; look: THREE.Vector3; fov: number };
  /** Where the player's car stands: put the car's root here. `heading` as in road space (0 looks down -Z). s and d are its place under the lamps: give them to CarModel.update. */
  readonly playerSpot: { position: THREE.Vector3; heading: number; s: number; d: number };
  update(dt: number): void;
  dispose(): void;
}

/** The lamps stand in two rows, z = ±ROW, every GAP metres, so the road's own lamp shader lights the place: s = x + GAP * 6.5, d = z. */
const GAP = 22, ROW = 9, TALL = 7, SLANT = -0.42;
const S = (x: number): number => x + GAP * 6.5;
const W = (color: Rgb, kind?: Brush['kind'], glow = 0, seed = 0.2): Brush => ({ color, kind, glow, seed });

/** Lights that aren't street lamps. Their pools are soaked into the pigment of whatever is near, once. */
interface Pool { x: number; y: number; z: number; c: Rgb; r: number }
const POOLS: Pool[] = [
  { x: -1.6, y: 2.0, z: -11.6, c: [3.4, 1.5, 0.42], r: 4.2 }, { x: 5.2, y: 1.9, z: -11.6, c: [2.0, 1.25, 0.6], r: 3.4 },
  { x: 11.9, y: 1.4, z: -11.7, c: [1.5, 1.75, 1.45], r: 3.2 }, { x: -8.6, y: 1.9, z: -10.2, c: [0.9, 1.6, 0.8], r: 1.9 },
];

function build(m: Mesher, g: Glows, r: Rng): void {
  const near = (x: number, z: number): void => foot(S(x), z, 0, 0), T = signs();
  const box = (b: Brush, x: number, y: number, z: number, w: number, h: number, l: number, turn = 0, bottom = false): void => { m.near(S(x), z, y + h / 2).use(b).box(x, y, z, turn, w, h, l, { top: true, bottom }); };
  /** An upright panel facing +z (towards the camera), or lying flat if `flat`. */
  const face = (b: Brush, x0: number, y0: number, x1: number, y1: number, z: number, uv?: Uv): void => { m.near(S((x0 + x1) / 2), z, (y0 + y1) / 2).use(b); m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], { uv: uv ? [...uv] : [x0, y0, x1, y1] }); };
  const sign = (key: string, x0: number, y0: number, x1: number, y1: number, z: number, glow: number): void => face(W([1, 1, 1], K.SIGN, glow), x0, y0, x1, y1, z, T.uv(key));

  // ── The ground: a fine grid near the lights so their pools have somewhere to lie, coarse beyond.
  const tar = (x0: number, z0: number, x1: number, z1: number, n: number): void => {
    m.use(W([0.2, 0.2, 0.255], K.ASPHALT, 0, 0.71));
    for (let x = x0; x < x1 - 0.01; x += n) for (let z = z0; z < z1 - 0.01; z += n) { const a = Math.min(x1, x + n), b = Math.min(z1, z + n), R = (u: number, v: number): [number, number, number] => [S(u), v, 0]; m.quad([x, 0, b], [a, 0, b], [a, 0, z], [x, 0, z], { uv: [60, x, 60, a], roads: [R(x, b), R(a, b), R(a, z), R(x, z)] }); }
  };
  tar(-18, -8.2, 22, 6, 1); tar(-18, 6, 22, 34, 14); tar(-60, -8.2, -18, 34, 14); tar(22, -8.2, 64, 34, 14);
  // Pavement and kerb.
  m.use(W([0.42, 0.4, 0.42], K.CONCRETE, 0, 0.5)); for (let x = -18; x < 22; x++) for (let z = -13.2; z < -8.3; z += 1.225) { const R = (u: number, v: number): [number, number, number] => [S(u), v, 0.15]; m.quad([x, 0.15, z + 1.225], [x + 1, 0.15, z + 1.225], [x + 1, 0.15, z], [x, 0.15, z], { roads: [R(x, z + 1.225), R(x + 1, z + 1.225), R(x + 1, z), R(x, z)] }); }
  for (let x = -18; x < 22; x += 2) box(W([0.5, 0.49, 0.49], K.CONCRETE), x + 1, 0, -8.2, 1.97, 0.16, 0.2);
  // Slanted bays, the paint a little worn.
  const c = Math.cos(SLANT), n = Math.sin(SLANT); m.use(W([0.8, 0.8, 0.77], K.MARKING));
  for (let i = -3; i <= 5; i++) { const x = i * 3.15 - 1.55, w = 0.06, at = (a: number, l: number): [number, number, number] => [x + c * a + n * l, 0.012, n * a - c * l]; m.near(S(x), 0, 0); m.quad(at(-w, -2.9), at(w, -2.9), at(w, 2.9), at(-w, 2.9)); if (i < 5) { const q = (a: number, l: number): [number, number, number] => at(a, l); m.quad(q(0, 2.84), q(3.15 * c, 2.84 + 3.15 * -n * -1), q(3.15 * c, 2.96 + 3.15 * n * -1 * -1), q(0, 2.96)); box(W([0.52, 0.51, 0.5], K.CONCRETE), ...bump(at(1.45, 2.3)), 1.7, 0.11, 0.18, SLANT); } }

  // ── The rest house: low, deep-eaved, a noodle counter open to the night on its left, a small shop on its right.
  const Z = -13.2, timber = W([0.2, 0.125, 0.09], K.WOOD), plaster = W([0.62, 0.55, 0.45], K.PLASTER), dark = W([0.09, 0.07, 0.08], K.WOOD);
  box(plaster, 1.5, 0.15, -17.9, 14.2, 3, 4.2); box(plaster, -5.35, 0.15, -14.6, 0.5, 3, 2.8); box(timber, 2.1, 0.15, -14.6, 0.5, 3, 2.8); box(plaster, 8.4, 0.15, -14.6, 0.4, 3, 2.8);
  // Inside the counter: lamplit wall, shelves of bowls, hand-written menus.
  face(W([0.95, 0.6, 0.27], K.PLASTER, 0.62), -5.1, 0.9, 1.85, 3.05, -15.75); face(W([0.7, 0.4, 0.17], K.PLAIN, 0.5), -5.1, 2.95, 1.85, 3.0, -14.5);
  m.near(S(-1.6), -14, 3).use(W([0.8, 0.5, 0.24], K.PLAIN, 0.45)); m.quad([-5.1, 3.04, -13.2], [1.85, 3.04, -13.2], [1.85, 3.04, -15.75], [-5.1, 3.04, -15.75]);
  for (const y of [1.55, 1.95]) { box(timber, -1.6, y, -15.6, 6.4, 0.05, 0.28); for (let x = -4.6; x < 1.5; x += 0.33) if (r.chance(0.8)) box(W(r.pick([[0.75, 0.72, 0.62], [0.24, 0.32, 0.5], [0.55, 0.2, 0.13]] as Rgb[]), K.PLAIN, 0.22, r.next()), x, y + 0.05, -15.58, 0.2, 0.09 + r.next() * 0.09, 0.2); }
  (['menu', 'menu3', 'menu2', 'menu'] as const).forEach((k, i) => sign(`shop:${k}`, -4.7 + i * 1.62, 2.4, -3.24 + i * 1.62, 2.73, -15.66, 0.55));
  box(W([0.34, 0.2, 0.12], K.WOOD), -1.62, 0.15, -13.0, 6.9, 0.92, 0.24); box(W([0.62, 0.4, 0.22], K.WOOD, 0.08), -1.62, 1.07, -12.86, 7.0, 0.07, 0.62);
  for (const [x, col] of [[-3.7, [0.82, 0.78, 0.68]], [-2.2, [0.2, 0.28, 0.5]], [0.2, [0.82, 0.78, 0.68]]] as [number, Rgb][]) { m.use(W(col, K.PLAIN, 0.15, 0.7)); near(x, -12.8); limb(m, [[x, 1.14, -12.8, 0.05], [x, 1.18, -12.8, 0.1], [x, 1.26, -12.8, 0.125], [x, 1.27, -12.8, 0.1]], 8); }
  // Stock pots on the range.
  for (const x of [-3.1, -2.4]) { m.use(W([0.5, 0.5, 0.52], K.METAL, 0.08, 0.6)); near(x, -14.6); limb(m, [[x, 0.95, -14.6, 0.27], [x, 1.42, -14.6, 0.27], [x, 1.43, -14.6, 0.05]], 9); }
  // Noren: five cloths, one word each side of the gaps.
  const [u0, v0, u1, v1] = T.uv('shop:soba'); for (let i = 0; i < 5; i++) { const a = -4.55 + i * 1.2, b = a + 1.14, f = (k: number): number => u0 + ((u1 - u0) * k) / 5; m.near(S(a), -12.75, 2.3).use({ color: [1, 1, 1], kind: K.SIGN, glow: 0.34, seed: 0.1 * i, sway: 0.12 }); m.quad([a, 1.74, -12.74], [b, 1.74, -12.7], [b, 2.58, -12.76], [a, 2.58, -12.76], { uv: [f(i), v0, f(i + 1), v1] }); }
  box(dark, -1.6, 2.58, -12.76, 6.3, 0.05, 0.05); for (const x of [-4.95, 1.85]) box(timber, x, 0.15, -12.75, 0.17, 3, 0.17);
  for (let i = 0; i < 4; i++) { const x = -4.1 + i * 1.55; box(W([0.45, 0.13, 0.1], K.PLASTER, 0, 0.4), x, 0.73, -12.15, 0.34, 0.09, 0.34); box(dark, x, 0.15, -12.15, 0.07, 0.6, 0.07); }
  // The shop: glass over lit shelves.
  face(W([0.86, 0.86, 0.72], K.PLAIN, 0.42), 2.4, 0.3, 8.2, 2.75, -15.4); m.near(S(5), -14, 0.2).use(W([0.55, 0.52, 0.45], K.CONCRETE, 0.16)); m.quad([2.4, 0.16, -13.2], [8.2, 0.16, -13.2], [8.2, 0.16, -15.4], [2.4, 0.16, -15.4]);
  const can = T.uv('shop:can'); for (let i = 0; i < 4; i++) face(W([1, 1, 1], K.SIGN, 0.4, i * 0.2), 2.6 + i * 1.42, 0.5, 3.9 + i * 1.42, 2.1, -15.3, can);
  box(W([0.36, 0.45, 0.4], K.PLAIN, 0.2), 6.8, 0.15, -14.4, 1.5, 0.95, 0.6);
  for (const x of [2.4, 3.85, 5.3, 6.75, 8.2]) box(W([0.36, 0.38, 0.4], K.METAL), x, 0.15, Z + 0.05, 0.08, 2.7, 0.08); for (const y of [0.15, 2.15, 2.8]) box(W([0.36, 0.38, 0.4], K.METAL), 5.3, y, Z + 0.05, 5.86, 0.08, 0.08);
  sign('shop:pa', 2.7, 3.36, 7.9, 3.95, -11.75, 0.6); box(dark, 5.3, 3.3, -11.86, 5.4, 0.72, 0.16); for (const x of [3.4, 7.2]) box(dark, x, 3.3, -12.3, 0.08, 0.08, 0.9);
  const q: Spot = { x: 0, y: 0, z: 0, heading: Math.PI / 2, side: 1 }; near(1.5, -16); roof(m, q, 1.5, -16.2, 3.2, 16.6, 8.6, 2.5, 2.6, [0.13, 0.165, 0.215]);
  for (let x = -6; x < 9.3; x += 0.75) box(dark, x, 3.02, -12.3, 0.09, 0.13, 1.3);
  // Paper lanterns under the eave.
  for (let i = 0; i < 5; i++) { const x = -4.6 + i * 1.5; near(x, -12.05); m.use(W([1, 0.2, 0.1], K.PLAIN, 0.62, 0.3)); limb(m, [[x, 2.62, -12.05, 0.08], [x, 2.67, -12.05, 0.15], [x, 2.8, -12.05, 0.185], [x, 2.93, -12.05, 0.15], [x, 2.98, -12.05, 0.08]], 8); box(dark, x, 2.98, -12.05, 0.13, 0.04, 0.13); g.add([x, 2.8, -11.95], [1, 0.26, 0.1], 0.62, 0.8); }
  for (const x of [-6.35, -7.1]) { near(x, -11.3); m.use(dark); limb(m, [[x, 0.15, -11.3, 0.03], [x, 2.9, -11.3, 0.02]], 4); m.near(S(x), -11.3, 1.8).use({ color: [1, 1, 1], kind: K.SIGN, glow: 0.16, sway: 0.16 }); const U = T.uv('shop:tall'); m.quad([x + 0.03, 0.75, -11.28], [x + 0.62, 0.75, -11.24], [x + 0.62, 2.8, -11.28], [x + 0.03, 2.8, -11.28], { uv: [...U] }); }
  g.add([-1.6, 2.3, -13.4], [0.95, 0.5, 0.18], 3.4, 1); g.add([5.3, 2, -13.6], [0.42, 0.36, 0.22], 3, 1);

  // ── Drinks machines, humming.
  const skins: [Rgb, string][] = [[[0.78, 0.12, 0.09], 'hot'], [[0.12, 0.3, 0.62], 'drinks'], [[0.82, 0.83, 0.8], 'drinks'], [[0.12, 0.42, 0.28], 'hot']];
  skins.forEach(([col, k], i) => {
    const x = 10.1 + i * 1.2, z = -12.75; box(W(col, K.METAL, 0.06, i * 0.23), x, 0.15, z, 1.06, 1.86, 0.78);
    const f = z + 0.4; face(W([1, 1, 1], K.SIGN, 0.95, i * 0.23), x - 0.44, 0.86, x + 0.44, 1.72, f, can); sign(`shop:${k}`, x - 0.44, 1.76, x + 0.44, 1.95, f, 0.85);
    face(W([0.05, 0.06, 0.08], K.PLAIN), x - 0.36, 0.34, x + 0.2, 0.6, f); face(W([0.7, 0.72, 0.7], K.METAL, 0.12), x + 0.28, 0.42, x + 0.42, 0.74, f); g.add([x, 1.35, f + 0.15], k === 'hot' ? [0.62, 0.46, 0.34] : [0.38, 0.52, 0.56], 1.05, 1);
  });
  box(W([0.24, 0.27, 0.3], K.METAL), 11.9, 2.35, -12.9, 5.4, 0.1, 1.7); for (const x of [9.35, 14.45]) box(W([0.24, 0.27, 0.3], K.METAL), x, 0.15, -12.2, 0.08, 2.2, 0.08);
  for (const [x, col] of [[15.2, [0.12, 0.32, 0.55]], [15.85, [0.5, 0.3, 0.1]]] as [number, Rgb][]) { near(x, -12.5); m.use(W(col, K.METAL, 0, x % 1)); limb(m, [[x, 0.15, -12.5, 0.27], [x, 0.95, -12.5, 0.3], [x, 1.05, -12.5, 0.16]], 9); }

  // ── A telephone box with its green phone.
  { const x = -8.6, z = -11; for (const a of [-0.45, 0.45]) for (const b of [-0.45, 0.45]) box(W([0.58, 0.6, 0.6], K.METAL), x + a, 0.15, z + b, 0.06, 2.2, 0.06);
    box(W([0.75, 0.16, 0.12], K.METAL, 0.1), x, 2.3, z, 1.06, 0.24, 1.06); box(W([0.9, 1, 0.86], K.PLAIN, 0.7), x, 2.24, z, 0.8, 0.05, 0.8, 0, true); box(W([0.2, 0.6, 0.32], K.PLAIN, 0.3), x, 1.05, z - 0.3, 0.32, 0.42, 0.2); box(W([0.4, 0.42, 0.42], K.METAL, 0.1), x, 0.95, z - 0.28, 0.7, 0.05, 0.34);
    face(W([0.5, 0.72, 0.6], K.PLAIN, 0.14), x - 0.42, 0.3, x + 0.42, 2.24, z - 0.44); g.add([x, 1.9, z + 0.2], [0.42, 0.62, 0.42], 1.6, 1); }

  // ── The big camphor, older than the road, with a bench round it.
  near(-15, -15.5); broad(m, r, -14.6, 0.2, -15.6, 17, GREEN.camphor, { lean: [2.4, 2.4], near: true });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; box(W([0.36, 0.35, 0.36], K.STONE, 0, i * 0.1), -14.6 + Math.cos(a) * 2.1, 0, -15.6 + Math.sin(a) * 2.1, 1.25, 0.55, 0.5, a + Math.PI / 2); }
  for (const y of [0.55, 0.9]) box(W([0.32, 0.19, 0.12], K.WOOD), -11.2, y, y > 0.6 ? -12.35 : -12.05, 2.1, y > 0.6 ? 0.3 : 0.07, y > 0.6 ? 0.05 : 0.45); for (const x of [-12, -10.4]) box(dark, x, 0.15, -12.05, 0.07, 0.42, 0.4);
  for (let i = 0; i < 26; i++) { const x = r.range(-34, -17.5), z = r.range(-20, -9.6); near(x, z); stand(m, x, 0, z, r.range(0.5, 1.1), r.range(0.4, 0.9), r.pick(LEAF.SHRUB), [0.1, 0.17, 0.08], r.next(), 0.06); }

  // ── Behind it all: a bank of trees and the expressway, still going.
  m.use(W([0.1, 0.16, 0.1], K.VERGE)); m.near(S(0), 99, 0); m.quad([-90, -0.3, -24], [90, -0.3, -24], [90, 5.2, -36], [-90, 5.2, -36]); m.quad([-90, 0, -8.2], [-18, 0, -8.2], [-18, 0, -24], [-90, 0, -24]); m.quad([22, 0, -8.2], [90, 0, -8.2], [90, 0, -24], [22, 0, -24]); m.quad([-18, 0.02, -13.2], [22, 0.02, -13.2], [22, 0.02, -24], [-18, 0.02, -24]);
  const H = 10.4; near(0, 95);
  for (let x = -90; x < 90; x += 18) { near(x + 9, 95); box(W([0.33, 0.35, 0.42], K.UNDERSIDE), x + 9, H - 1.5, -38, 17.9, 1.5, 6.4, 0, true); box(W([0.46, 0.46, 0.5], K.PARAPET), x + 9, H, -35, 17.9, 0.95, 0.3); box(W([0.36, 0.38, 0.44], K.CONCRETE), x + 9, -1, -38, 2, H - 0.6, 2.6); box(W([0.36, 0.38, 0.44], K.CONCRETE), x + 9, H - 2.7, -38, 2.2, 1.25, 6); }
  for (let x = -76; x < 80; x += 19) { near(x, 90); m.use(W([0.34, 0.38, 0.43], K.STEEL)); limb(m, [[x, H, -35.1, 0.12], [x, H + 6.6, -35.1, 0.07], [x, H + 7.4, -35.8, 0.06], [x, H + 7.6, -37.4, 0.05]], 5); box(W([1, 0.8, 0.5], K.PLAIN, 1), x, H + 7.4, -37.6, 0.3, 0.08, 0.8, 0, true); g.add([x, H + 7.35, -37.6], [1, 0.58, 0.26], 1.7, 1); g.add([x + 9, H + 0.1, -34.7], [1, 0.45, 0.16], 0.5, 1); }
  for (let i = 0; i < 38; i++) { const x = -78 + i * 4.2 + r.range(-1.5, 1.5), z = r.range(-31, -25), h = r.range(2.2, 4.6) + (Math.abs(x) > 24 ? 2.5 : 0); foot(S(x), 95, 0, 0); stand(m, x, (-z - 24) * 0.42, z, h, h, r.pick(LEAF.TREE), i % 3 ? [0.07, 0.13, 0.08] : [0.1, 0.16, 0.07], r.next(), 0.1); }
  for (const [x, z] of [[21.5, -15], [25, -12], [28.5, -17], [33, -13], [-24, -17], [-29, -13], [-35, -18]] as const) { near(x, z); broad(m, r, x, 0, z, r.range(8, 12), [0.09, 0.16, 0.08], { near: true }); }

  // ── Lamps where the shader thinks they are, and the sign that brought you in.
  for (const x of [-GAP * 1.5, -GAP / 2, GAP / 2, GAP * 1.5]) for (const s of [-1, 1]) {
    const z = s * ROW, b = z - 1.4; near(x, z); m.use(W([0.2, 0.24, 0.25], K.STEEL)); limb(m, [[x, 0, b, 0.1], [x, TALL - 0.5, b, 0.06], [x, TALL + 0.25, b + 0.25, 0.05], [x, TALL + 0.4, b + 0.9, 0.04], [x, TALL + 0.2, z, 0.04]], 5);
    limb(m, [[x, TALL + 0.24, z, 0.05], [x, TALL, z, 0.28]], 8); box(W([1, 0.86, 0.6], K.PLAIN, 1), x, TALL - 0.1, z, 0.26, 0.12, 0.26, 0, true); g.add([x, TALL - 0.05, z], [1, 0.62, 0.3], 1.5, 1);
  }
}
const bump = (p: [number, number, number]): [number, number, number] => [p[0], 0, p[2]];

/** Soak the pools of light into the vertex pigment. The night is blue, so lit pigment is pushed warm enough to beat it. */
function soak(geo: THREE.BufferGeometry): void {
  const p = geo.getAttribute('position'), n = geo.getAttribute('normal'), t = geo.getAttribute('aTint'), info = geo.getAttribute('aInfo'), a = t.array as Uint8Array;
  for (let i = 0; i < p.count; i++) {
    if (info.getX(i) > 0.3) continue;
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let R = 1, G = 1, B = 1;
    for (const l of POOLS) { const dx = l.x - x, dy = l.y - y, dz = l.z - z, r2 = dx * dx + dy * dy + dz * dz; if (r2 > 150) continue; const d = Math.sqrt(r2) || 1, k = Math.max(0.12, (n.getX(i) * dx + n.getY(i) * dy + n.getZ(i) * dz) / d + 0.15) / (1 + r2 / (l.r * l.r)) * (r2 > 90 ? (150 - r2) / 60 : 1); R += l.c[0] * k * 1.6; G += l.c[1] * k * 1.6; B += l.c[2] * k * 1.6; }
    a[i * 4] = Math.min(235, a[i * 4]! * R); a[i * 4 + 1] = Math.min(225, a[i * 4 + 1]! * G); a[i * 4 + 2] = Math.min(215, a[i * 4 + 2]! * B);
  }
}

const quadGlows = (quad: THREE.PlaneGeometry, g: Glows): THREE.InstancedBufferGeometry => {
  const o = new THREE.InstancedBufferGeometry(); o.index = quad.index; o.setAttribute('position', quad.getAttribute('position'));
  o.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(g.at), 3)); o.setAttribute('aColor', new THREE.InstancedBufferAttribute(new Float32Array(g.color), 3)); o.setAttribute('aSize', new THREE.InstancedBufferAttribute(new Float32Array(g.size), 2)); return o;
};

export function makeParking(): Parking {
  const root = new THREE.Group(), O = new THREE.Vector3(), rng = new Rng(1996), quad = new THREE.PlaneGeometry(2, 2), geos: THREE.BufferGeometry[] = [quad];
  const own = <T extends THREE.BufferGeometry>(g: T): T => { geos.push(g); return g; };
  const m = new Mesher(O), g = new Glows(O); build(m, g, rng);
  const scene = own(m.build()); soak(scene); const place = new THREE.Mesh(scene, worldMaterial()); place.frustumCulled = false;
  const lights = glowMaterial(), still = new THREE.Mesh(own(quadGlows(quad, g)), lights); still.frustumCulled = false; still.renderOrder = 5;
  // Moths round two lamps, and headlights going by up on the bank.
  const live = new Glows(O), MOTHS = 10, CARS = 9; for (let i = 0; i < MOTHS; i++) live.add([0, 0, 0], [0.9, 0.75, 0.45], 0.045, 0); for (let i = 0; i < CARS * 2; i++) live.add([0, 0, 0], i % 4 < 2 ? [1, 0.85, 0.58] : [0.85, 0.06, 0.03], i % 4 < 2 ? 0.75 : 0.42, 1);
  const moving = own(quadGlows(quad, live)), flies = new THREE.Mesh(moving, lights), at = moving.getAttribute('aAt') as THREE.InstancedBufferAttribute; flies.frustumCulled = false; flies.renderOrder = 5; at.setUsage(THREE.DynamicDrawUsage);

  // ── People, flat as cels, each with something to do.
  const P = new Mesher(O), dark: [number, number, number][] = [];
  const who = (x: number, z: number, heading: number, o: Parameters<typeof person>[4], y = 0.15): void => { P.near(S(x), z, 1); person(P, x, z, heading, { y, ...o }); if (!o.hidden) dark.push([x, y, z]); };
  who(-2.7, -14.1, Math.PI, { hidden: true, top: CLOTH.white, hair: CLOTH.white, handL: [-0.3, 1.12, -0.42], handR: [0.28, 1.2, -0.5], cap: true });
  who(-2.55, -12.05, 0.1, { sit: 0.82, top: CLOTH.plum, legs: CLOTH.denim, hair: CLOTH.ink, lean: 0.24, handL: [-0.16, 1.32, -0.42], handR: [0.16, 1.36, -0.44] });
  who(-1.0, -12.05, -0.12, { sit: 0.82, top: CLOTH.sage, legs: CLOTH.navy, hair: CLOTH.brown, lean: 0.16, long: true, handL: [-0.18, 1.22, -0.44], handR: [0.2, 1.3, -0.42] });
  who(10.6, -11.35, 0.12, { top: CLOTH.cream, legs: CLOTH.navy, hair: CLOTH.ink, long: true, skirt: true, handR: [0.24, 1.25, -0.45] });
  who(-11.5, -11.95, Math.PI + 0.25, { sit: 0.6, top: CLOTH.teal, legs: CLOTH.ink, hair: CLOTH.grey, lean: 0.12, handL: [-0.06, 0.95, -0.3], handR: [0.08, 0.95, -0.3] });
  who(4.55, 1.3, -1.9, { top: CLOTH.rust, legs: CLOTH.ink, hair: CLOTH.ink, handL: [-0.12, 1.16, -0.3], handR: [0.14, 1.42, -0.27], lean: -0.06 }, 0);
  cat(P, -10.7, 0.62, -12.0, 2.7, [0.72, 0.36, 0.12]); cat(P, 12.5, 2.45, -12.4, 2.9, [0.05, 0.055, 0.09]); cat(P, -3.6, 0.0, -6.2, 0.7, [0.82, 0.8, 0.74]);
  const people = new THREE.Mesh(own(P.build()), celMaterial()); people.frustumCulled = false; people.material.uniforms.uAt.value.set(GAP * 6.5, 0, 0);
  const shade = shadowMaterial(), flat = own(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)); for (const [x, y, z] of dark) { const s = new THREE.Mesh(flat, shade); s.position.set(x, y + 0.02, z); s.scale.set(1.35, 1, 1.35); s.renderOrder = 1; root.add(s); }

  // ── Steam off the pots and the bowls.
  const steam = new THREE.InstancedBufferGeometry(); own(steam); steam.index = quad.index; steam.setAttribute('position', quad.getAttribute('position'));
  { const puffs: number[] = []; for (const [x, y, z, k, n] of [[-3.1, 1.45, -14.5, 1, 5], [-2.4, 1.45, -14.5, 1, 5], [-2.2, 1.28, -12.75, 0.42, 3], [0.2, 1.28, -12.75, 0.42, 3], [7.4, 4.9, -16, 1.5, 4]] as const) for (let i = 0; i < n; i++) puffs.push(x, y, z, k + i / n / 100 + Math.floor((i / n) * 100) * 10); steam.setAttribute('aPuff', new THREE.InstancedBufferAttribute(new Float32Array(puffs), 4)); }
  const mist = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, uniforms: shared, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: /* glsl */ `in vec4 aPuff; uniform float uTime; out vec2 vQ; out float vA, vS;
void main() { float ph = floor(aPuff.w / 10.0) / 100.0, k = mod(aPuff.w, 10.0), t = fract(uTime * 0.13 + ph); vS = ph * 17.0 + floor(uTime * 0.13 + ph) * 3.0; vA = smoothstep(0.0, 0.18, t) * (1.0 - t) * (1.0 - t);
  vec4 v = viewMatrix * modelMatrix * vec4(aPuff.xyz + vec3(sin(uTime * 0.5 + ph * 9.0) * 0.16 * t + t * 0.35, t * 1.25, 0.0) * k, 1.0); vQ = position.xy; v.xy += position.xy * (0.14 + 0.5 * t) * k; gl_Position = projectionMatrix * v; }`,
    fragmentShader: /* glsl */ `precision highp float; in vec2 vQ; in float vA, vS; uniform float uTime; layout(location = 0) out vec4 oColor; layout(location = 1) out vec4 oGuide;
${NOISE}
void main() { float r = length(vQ), n = fbm(vQ * 1.7 + vec2(vS, vS * 0.7 - uTime * 0.25)); float a = smoothstep(0.42, 0.62, n + 0.36 - r * 0.62) * vA; oColor = vec4(vec3(0.62, 0.46, 0.34) * a * 0.55, 0.0); oGuide = vec4(0.0); }`,
  });
  const vapour = new THREE.Mesh(steam, mist); vapour.frustumCulled = false; vapour.renderOrder = 6;

  // ── Other people's cars. The road they think they're on is only the ground here.
  const ground = { at: () => ({ x: 0, y: 0, z: 0, heading: 0, curv: 0, slope: 0, bank: 0, half: 10 }), place: (s: number, d: number, h: number, out: number[] = [0, 0, 0]) => { out[0] = s - GAP * 6.5; out[1] = h; out[2] = d; return out; }, spec: { twoWay: false, lanes: 2 }, length: 1e6, inTunnel: () => false } as unknown as Leg;
  const friends: CarModel[] = []; for (const [id, x, turn] of [['kitsune', 3.15, SLANT], ['suisei', 9.45, SLANT + Math.PI]] as const) { const c = makeCar({ id, driver: null }); c.root.position.set(x, 0, 0); c.root.rotation.set(0, -turn, 0); const s = newCar(ground, { bodyMax: 100 } as never); s.s = S(x); s.d = 0; c.update(s, 0); friends.push(c); root.add(c.root); }
  const traffic = makeTraffic(), parked = ([['kei', -6.3, 0, SLANT, 2, 3.4, 1.48], ['truck', 21.5, -1.5, -1.75, 4, 9.5, 2.4], ['van', 15.7, 0.2, SLANT, 0, 4.7, 1.7], ['taxi', -21, -4.6, 1.5, 7, 4.6, 1.72]] as const).map(([kind, x, z, yaw, tint, length, width], i): TrafficCar => ({ id: 9000 + i, kind, tint, length, width, dir: 1, blinker: 0, braking: false, leg: ground, s: S(x), d: z, yaw, vs: 0, vd: 0, yawRate: 0, speed: 0 } as TrafficCar));
  traffic.update(parked, 0);
  root.add(place, still, flies, people, vapour, traffic.root);
  // Shadows, window glass, wheels, moths and steam: nobody would miss them in the wet ground.
  root.traverse((o) => { if (o.renderOrder === 1 || o === flies || o === vapour) o.layers.set(1); }); for (const c of friends) c.root.traverse((o) => { if (o.renderOrder === 5 || o instanceof THREE.InstancedMesh) o.layers.set(1); });

  const out = { position: new THREE.Vector3(), look: new THREE.Vector3(), fov: 42 }, spot = { position: new THREE.Vector3(0, 0, 0), heading: SLANT, s: S(0), d: 0 };
  return {
    root, playerSpot: spot,
    camera(t, aspect) {
      const a = Math.sin(t * 0.045), b = Math.sin(t * 0.031 + 1), tall = aspect < 1;
      if (tall) { out.position.set(-4.4 + a * 0.5, 1.9 + b * 0.12, 14.6); out.look.set(0.5 + a * 0.3, 2.7, -12); out.fov = 58; } // the page covers the lower half (View shifts the picture up)
      else { out.position.set(-6.4 + a * 0.9, 1.75 + b * 0.18, 9.2 + b * 0.4); out.look.set(1.1 + a * 0.5, 2.0, -6); out.fov = 40; }
      return out;
    },
    update(dt) {
      const t = shared.uTime.value;
      shared.uLampEnd.value = 1e9; shared.uLampOn.value = 1; shared.uLamps.value.set(GAP, 0, TALL, 1); shared.uHalf.value = ROW + 1.4; shared.uSkyYaw.value = 0; shared.uRoadAt.value.set(0, 0, 0); shared.uRoadUp.value.set(0, 1, 0);
      for (let i = 0; i < MOTHS; i++) { const k = i * 1.7, x = i % 2 ? -GAP / 2 : GAP / 2, w = 0.35 + (i % 4) * 0.16; at.setXYZ(i, x + Math.sin(t * (1.7 + k * 0.13) + k) * w, TALL - 0.15 + Math.sin(t * 2.3 + k * 2) * 0.3, -ROW + Math.cos(t * (2.1 - k * 0.07) + k) * w); }
      for (let i = 0; i < CARS; i++) { const away = i % 2, v = away ? 24 : -27, x = ((((i * 37 + t * v) % 190) + 190) % 190) - 95, z = away ? -39.6 : -37; for (const e of [0, 1]) at.setXYZ(MOTHS + i * 2 + e, x + e * 0.1, 11.45 + e * 0.02, z - e * 1.2); }
      at.needsUpdate = true; void dt;
    },
    dispose() { for (const o of geos) o.dispose(); for (const c of friends) c.dispose(); traffic.dispose(); mist.dispose(); },
  };
}
