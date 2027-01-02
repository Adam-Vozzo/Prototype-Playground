import type * as THREE from 'three';
import type { CarLook } from '../../cars/cars';
import type { Rng } from '../../core/rng';
import type { Rgb, TrafficKind } from '../../core/types';
import { K, type Brush, type Glows, type Mesher } from '../../paint/mesher';
import type { Pose } from '../parking-people';
import { limb, root as foot } from '../places/touge-plants';
import { signs, type Uv } from '../signs';

/** The lamps stand in two rows, z = ±ROW, every GAP metres, so the road's own lamp shader lights the place: s = x + GAP * 6.5, d = z. */
export const GAP = 22, ROW = 9, TALL = 7, SLANT = -0.42;
export const S = (x: number): number => x + GAP * 6.5;
export const W = (color: Rgb, kind?: Brush['kind'], glow = 0, seed = 0.2): Brush => ({ color, kind, glow, seed });
export const DARK = W([0.09, 0.07, 0.08], K.WOOD), STEELY = W([0.36, 0.38, 0.4], K.METAL);

/** Lights that aren't street lamps. Their pools are soaked into the pigment of whatever is near, once. */
export interface Pool { x: number; y: number; z: number; c: Rgb; r: number }
type Eye = [x: number, y: number, z: number, lookX: number, lookY: number, lookZ: number, fov: number];
/**
 * One rest area. The camera stands at about (-6, 9) looking to -z and a little right; the shop's page covers the left half of the picture
 * (the lower half on a phone), so what matters stands right of the middle.
 */
export interface Site {
  /** How much of the street lamps there is, 0–1. At 0 there are no posts either. */
  lamps: number;
  pools: Pool[];
  /** Every yield is a place where the rest may wait for the next frame. */
  build(k: Kit): Generator<void, void>;
  people(who: (x: number, z: number, heading: number, o: Pose, y?: number) => void, m: Mesher): void;
  /** Steam: x, y, z, size, puffs. */
  steam: (readonly [number, number, number, number, number])[];
  /** Whose car stands where, best first. The player's own kind is passed over, so there are never two alike side by side. */
  friends: { who: CarLook[]; at: (readonly [x: number, z: number, turn: number])[] };
  traffic: (readonly [kind: TrafficKind, x: number, z: number, yaw: number, tint: number, length: number, width: number])[];
  /** Small lights that move: moths, fireflies, a bridge full of cars. Each frame `move` puts them where they are. */
  live: { make(g: Glows): void; move(at: THREE.InstancedBufferAttribute, t: number): void };
  camera: { wide: Eye; tall: Eye };
}

export interface Kit {
  m: Mesher; g: Glows; r: Rng;
  /** Says where the next plants, props and limbs stand. */
  near(x: number, z: number): void;
  box(b: Brush, x: number, y: number, z: number, w: number, h: number, l: number, turn?: number, bottom?: boolean): void;
  /** An upright panel facing +z (towards the camera). */
  face(b: Brush, x0: number, y0: number, x1: number, y1: number, z: number, uv?: Uv): void;
  sign(key: string, x0: number, y0: number, x1: number, y1: number, z: number, glow: number): void;
  /** Round thing through points [x, y, z, radius]. */
  round(b: Brush, pts: number[][], sides?: number): void;
  /** Level ground in squares of n metres: fine near a light, so its pool has somewhere to lie. */
  floor(b: Brush, x0: number, z0: number, x1: number, z1: number, n: number, y?: number): void;
  tar(x0: number, z0: number, x1: number, z1: number, n: number): void;
  /** Slanted bays with their stops, `from` to `to` counted from the player's (0). */
  bays(from: number, to: number): void;
  /** A drinks machine facing +z. */
  machine(x: number, z: number, color: Rgb, hot: boolean): void;
  /** Cloth hung from a pole: `n` pieces of one sign. */
  noren(key: string, x0: number, x1: number, top: number, h: number, z: number, n: number, glow?: number): void;
  /** A paper lantern hung at (x, y, z). */
  paper(x: number, y: number, z: number, k?: number, color?: Rgb): void;
  /** A tall flag on a pole. */
  flag(key: string, x: number, z: number, y?: number): void;
  /** A tank, a bin, a bollard: a drum standing on y. */
  drum(b: Brush, x: number, y: number, z: number, rad: number, h: number): void;
}

export function kit(m: Mesher, g: Glows, r: Rng): Kit {
  const T = signs(), near = (x: number, z: number): void => foot(S(x), z, 0, 0);
  const box: Kit['box'] = (b, x, y, z, w, h, l, turn = 0, bottom = false) => { m.near(S(x), z, y + h / 2).use(b).box(x, y, z, turn, w, h, l, { top: true, bottom }); };
  const face: Kit['face'] = (b, x0, y0, x1, y1, z, uv) => { m.near(S((x0 + x1) / 2), z, (y0 + y1) / 2).use(b); m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], { uv: uv ? [...uv] : [x0, y0, x1, y1] }); };
  const sign: Kit['sign'] = (key, x0, y0, x1, y1, z, glow) => face(W([1, 1, 1], K.SIGN, glow), x0, y0, x1, y1, z, T.uv(key));
  const round: Kit['round'] = (b, pts, sides = 8) => { near(pts[0]![0]!, pts[0]![2]!); m.use(b); limb(m, pts, sides); };
  const floor: Kit['floor'] = (b, x0, z0, x1, z1, n, y = 0) => {
    m.use(b);
    for (let x = x0; x < x1 - 0.01; x += n) for (let z = z0; z < z1 - 0.01; z += n) { const p = Math.min(x1, x + n), q = Math.min(z1, z + n), R = (u: number, v: number): [number, number, number] => [S(u), v, y]; m.quad([x, y, q], [p, y, q], [p, y, z], [x, y, z], { uv: [60 - z, x, 60 - z, p], roads: [R(x, q), R(p, q), R(p, z), R(x, z)] }); }
  };
  const c = Math.cos(SLANT), n = Math.sin(SLANT), all = T.uv('shop:can'), cans: Uv = [all[0], all[3] - (all[3] - all[1]) * 0.735, all[2], all[3]]; // a machine's window is square: three shelves of the picture's four
  return {
    m, g, r, near, box, face, sign, round, floor,
    tar(x0, z0, x1, z1, size) {
      m.use(W([0.2, 0.2, 0.255], K.ASPHALT, 0, 0.71));
      for (let x = x0; x < x1 - 0.01; x += size) for (let z = z0; z < z1 - 0.01; z += size) { const a = Math.min(x1, x + size), b = Math.min(z1, z + size), R = (u: number, v: number): [number, number, number] => [S(u), v, 0]; m.quad([x, 0, b], [a, 0, b], [a, 0, z], [x, 0, z], { uv: [60, x, 60, a], roads: [R(x, b), R(a, b), R(a, z), R(x, z)] }); }
    },
    bays(from, to) {
      m.use(W([0.8, 0.8, 0.77], K.MARKING));
      for (let i = from; i <= to; i++) {
        const x = i * 3.15 - 1.55, w = 0.06, at = (a: number, l: number): [number, number, number] => [x + c * a + n * l, 0.012, n * a - c * l]; m.near(S(x), 0, 0); m.quad(at(-w, -2.9), at(w, -2.9), at(w, 2.9), at(-w, 2.9));
        if (i < to) { m.quad(at(0, 2.84), at(3.15 * c, 2.84 + 3.15 * n), at(3.15 * c, 2.96 + 3.15 * n), at(0, 2.96)); const p = at(1.45, 2.3); box(W([0.52, 0.51, 0.5], K.CONCRETE), p[0], 0, p[2], 1.7, 0.11, 0.18, SLANT); m.use(W([0.8, 0.8, 0.77], K.MARKING)); }
      }
    },
    machine(x, z, color, hot) {
      box(W(color, K.METAL, 0.06, (x * 0.23) % 1), x, 0.15, z, 1.06, 1.86, 0.78);
      const f = z + 0.4; face(W([1, 1, 1], K.SIGN, 0.95, (x * 0.23) % 1), x - 0.44, 0.86, x + 0.44, 1.72, f, cans); sign(hot ? 'shop:hot' : 'shop:drinks', x - 0.44, 1.76, x + 0.44, 1.95, f, 0.85);
      face(W([0.05, 0.06, 0.08], K.PLAIN), x - 0.36, 0.34, x + 0.2, 0.6, f); face(W([0.7, 0.72, 0.7], K.METAL, 0.12), x + 0.28, 0.42, x + 0.42, 0.74, f); g.add([x, 1.35, f + 0.15], hot ? [0.62, 0.46, 0.34] : [0.38, 0.52, 0.56], 1.05, 1);
    },
    noren(key, x0, x1, top, h, z, count, glow = 0.34) {
      const [u0, v0, u1, v1] = T.uv(key), w = (x1 - x0) / count;
      for (let i = 0; i < count; i++) { const a = x0 + i * w, b = a + w * 0.95, f = (k: number): number => u0 + ((u1 - u0) * k) / count; m.near(S(a), z, top).use({ color: [1, 1, 1], kind: K.SIGN, glow, seed: 0.1 * i, sway: 0.12 }); m.quad([a, top - h, z + 0.02], [b, top - h, z + 0.06], [b, top, z], [a, top, z], { uv: [f(i), v0, f(i + 1), v1] }); }
      box(DARK, (x0 + x1) / 2, top, z, x1 - x0 + 0.3, 0.05, 0.05);
    },
    paper(x, y, z, k = 1, color = [1, 0.2, 0.1]) {
      round(W(color, K.PLAIN, 0.62, 0.3), [[x, y - 0.18 * k, z, 0.08 * k], [x, y - 0.13 * k, z, 0.15 * k], [x, y, z, 0.185 * k], [x, y + 0.13 * k, z, 0.15 * k], [x, y + 0.18 * k, z, 0.08 * k]]);
      box(DARK, x, y + 0.18 * k, z, 0.13 * k, 0.04, 0.13 * k); g.add([x, y, z + 0.1], [color[0], color[1] * 1.3, color[2]], 0.62 * k, 0.8);
    },
    flag(key, x, z, y = 0.15) {
      round(DARK, [[x, y, z, 0.03], [x, y + 2.75, z, 0.02]], 4); m.near(S(x), z, 1.8).use({ color: [1, 1, 1], kind: K.SIGN, glow: 0.16, sway: 0.16 });
      m.quad([x + 0.03, y + 0.6, z + 0.02], [x + 0.62, y + 0.6, z + 0.06], [x + 0.62, y + 2.65, z + 0.02], [x + 0.03, y + 2.65, z + 0.02], { uv: [...T.uv(key)] });
    },
    drum(b, x, y, z, rad, h) { round(b, [[x, y, z, rad * 0.92], [x, y + h * 0.9, z, rad], [x, y + h, z, rad * 0.9], [x, y + h + 0.005, z, 0.01]], 10); },
  };
}

/** Moths about the lamps nearest the camera: the first `n` of the live lights. */
export const moths = (at: THREE.InstancedBufferAttribute, t: number, n: number, lamps: readonly (readonly [number, number, number])[]): void => {
  for (let i = 0; i < n; i++) { const k = i * 1.7, w = 0.35 + (i % 4) * 0.16, L = lamps[i % lamps.length]!; at.setXYZ(i, L[0] + Math.sin(t * (1.7 + k * 0.13) + k) * w, L[1] + Math.sin(t * 2.3 + k * 2) * 0.3, L[2] + Math.cos(t * (2.1 - k * 0.07) + k) * w); }
};
