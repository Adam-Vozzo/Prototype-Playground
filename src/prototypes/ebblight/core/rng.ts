// Random numbers and the lattice noise every painter shares.
// mulberry32 streams for the simulation; hash2 / vnoise / fbm are exact ports of eblib.py
// section 4 (hash01, vnoise, fbm), with the same constants, so the engine's bake and the
// reference painters agree pixel for pixel. Node-safe: no DOM, erasable syntax only.
import type { Rng, RngStreams } from '../contracts';

const INV_U32 = 1 / 4294967296;     // for next(): 0 <= x < 1
const INV_U32_MAX = 1 / 4294967295; // eblib.hash01 divides by 2^32 - 1: 0 <= x <= 1

/** eblib._hash_u32: the integer lattice hash, uint32 out. Arguments are taken mod 2^32. */
export function hashU32(ix: number, iy: number, seed: number): number {
  let h = (Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263) + Math.imul(seed | 0, 2246822519 | 0)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

/** mulberry32: one step of a uint32 state, returning [next state, output]. Inlined below. */
function mulberry(state: number): number {
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return (t ^ (t >>> 14)) >>> 0;
}

export function makeRng(seed: number): Rng {
  const r: Rng = {
    state: seed >>> 0,
    u32() {
      r.state = (r.state + 0x6d2b79f5) >>> 0;
      return mulberry(r.state);
    },
    next() {
      return r.u32() * INV_U32;
    },
    range(lo: number, hi: number) {
      return lo + (hi - lo) * r.next();
    },
    int(n: number) {
      return Math.floor(r.next() * n);
    },
    chance(p: number) {
      return r.next() < p;
    },
    fork(salt: number) {
      // Independent stream derived from the present state and the salt; does not advance this one.
      return makeRng(hashU32(r.state, salt, 0x51ed270b));
    },
  };
  return r;
}

export function makeStreams(seed: number): RngStreams {
  const s = seed >>> 0;
  return {
    seed: s,
    world: makeRng(hashU32(s, 1, 0x2545f491)),
    cosmetic: makeRng(hashU32(s, 2, 0x2545f491)),
  };
}

/** Advance creature i's own stream (CreatureStore.rng); 0 <= x < 1. */
export function rnd(states: Uint32Array, i: number): number {
  const st = (states[i] + 0x6d2b79f5) >>> 0;
  states[i] = st;
  return mulberry(st) * INV_U32;
}

/** eblib.hash01(ix, iy, seed): integer lattice hash -> 0..1. Like eblib (astype int64), a
 *  fractional x or y is truncated toward zero; pass integers. */
export function hash2(x: number, y: number, salt = 0): number {
  return hashU32(Math.trunc(x), Math.trunc(y), salt) * INV_U32_MAX;
}

/** eblib.vnoise: value noise, smoothstep interpolated, period 1. */
export function vnoise(x: number, y: number, salt = 0): number {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  let fx = x - x0, fy = y - y0;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = hashU32(x0, y0, salt) * INV_U32_MAX;
  const b = hashU32(x0 + 1, y0, salt) * INV_U32_MAX;
  const c = hashU32(x0, y0 + 1, salt) * INV_U32_MAX;
  const d = hashU32(x0 + 1, y0 + 1, salt) * INV_U32_MAX;
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

/** eblib.fbm: fractal value noise 0..1; octave o uses salt + 17 o at frequency 2^o. */
export function fbm(x: number, y: number, salt = 0, octaves = 4): number {
  let v = 0, amp = 0.5, tot = 0, f = 1;
  for (let o = 0; o < octaves; o++) {
    v += amp * vnoise(x * f, y * f, salt + o * 17);
    tot += amp;
    amp *= 0.5;
    f *= 2;
  }
  return v / tot;
}
