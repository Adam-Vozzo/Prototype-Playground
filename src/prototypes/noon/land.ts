/**
 * The land: one height field shared by all three days, levelled around places
 * and holed by their pits, plus the record of where you have walked. Tomorrow
 * only exists where that record says so.
 */
import { DataTexture, DataUtils, HalfFloatType, LinearFilter, RGBAFormat, RGFormat, UnsignedByteType } from 'three';
import { clamp, lerp, NORTH, ROUND, SEA, smooth, SOUTH } from './time';
import type { Pit, PlaceSpec } from './types';

export const CELL = 2;
export const NX = ROUND / CELL + 1; // 1201
export const NZ = (SOUTH - NORTH) / CELL + 1; // 401
/** How far around your path tomorrow's land reaches. */
export const REACH = 19;

const hash = (x: number, y: number) => {
  let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
/** Value noise, 0–1, that repeats every `period` cells in x. */
function noise(x: number, y: number, period = 1e6): number {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  fy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const a = ((xi % period) + period) % period, b = (a + 1) % period;
  return lerp(lerp(hash(a, yi), hash(b, yi), fx), lerp(hash(a, yi + 1), hash(b, yi + 1), fx), fy);
}

/** Hills high enough to have been islands: x, z, radius, height. */
const HILLS: [number, number, number, number][] = [
  [860, -310, 120, 24],
  [560, 300, 95, 19],
  [1330, 320, 100, 21],
  [1880, -320, 120, 27],
  [1960, 260, 90, 18],
  [1130, -330, 70, 16],
];
const BASINS: [number, number, number, number][] = [
  [1010, 250, 150, 7],
  [1560, -70, 120, 5],
  [660, -60, 120, 5],
];

function wild(x: number, z: number): number {
  const n1 = noise(x / 240, z / 240 + 9, 10) - 0.5;
  const n2 = noise(x / 100, z / 100 + 31, 24) - 0.5;
  let h = n1 * 15 + n2 * 5;
  // Evening: long ridges that catch the low light.
  const eve = smooth(1540, 1720, x) * (1 - smooth(1950, 2100, x));
  h += eve * 3.4 * (1 - Math.abs(Math.sin(x / 23 + 3 * noise(x / 90, z / 130, 1e6) + z / 160)) - 0.35);
  // Early morning: soft swells.
  const morn = smooth(420, 560, x) * (1 - smooth(900, 1040, x));
  h += morn * 2.2 * Math.sin(x / 31 + 2.6 * noise(x / 80, z / 80)) * Math.sin(z / 37 + 2);
  for (const [hx, hz, r, a] of HILLS) {
    const d = Math.hypot(x - hx, z - hz) / r;
    if (d < 1.6) h += a * Math.exp(-d * d * 2.6);
  }
  for (const [hx, hz, r, a] of BASINS) {
    const d = Math.hypot(x - hx, z - hz) / r;
    if (d < 1.6) h -= a * Math.exp(-d * d * 2.4);
  }
  // Midday: the land is cut in steps, like a quarry of light.
  const steps = smooth(1030, 1110, x) * (1 - smooth(1470, 1560, x));
  if (steps > 0) {
    const s = 2.6, f = h / s, i = Math.floor(f), t = f - i;
    h = lerp(h, (i + smooth(0.38, 0.62, t)) * s, steps);
  }
  // Night: flat as a table, so there is nothing to see but the sky.
  const e = Math.min(x, ROUND - x);
  return h * smooth(110, 430, e);
}

export interface Land {
  heights: Float32Array;
  tex: DataTexture;
  /** r: the line you walked, g: how much land it leaves tomorrow, b/a: colour-field noises. */
  walked: DataTexture;
  height(x: number, z: number): number;
  /** Pits are only open today: yesterday the sea is over them, tomorrow they have healed. */
  inPit(x: number, z: number, grow?: number): Pit | null;
  /** The day being stood in. */
  day: number;
  /** 0–1; tomorrow's land is where this is over 0.5. */
  kept(x: number, z: number): number;
  /** Record a step from one point to another. */
  tread(x0: number, z0: number, x1: number, z1: number): void;
  /** Keep a whole disc for tomorrow (a place you visited). */
  keep(x: number, z: number, r: number): void;
  /** Push changes to the GPU if there are any. */
  flush(): void;
  /** Fraction of the land that will exist tomorrow. */
  share(): number;
  forget(): void;
  pads: Map<string, number>;
}

export function createLand(places: PlaceSpec[]): Land {
  const heights = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) heights[j * NX + i] = wild(i * CELL, NORTH + j * CELL);
  const at = (i: number, j: number) => heights[clamp(j, 0, NZ - 1) * NX + clamp(i, 0, NX - 1)];
  const height = (x: number, z: number) => {
    const u = clamp(x / CELL, 0, NX - 1.001), v = clamp((z - NORTH) / CELL, 0, NZ - 1.001);
    const i = Math.floor(u), j = Math.floor(v), fx = u - i, fz = v - j;
    const o = j * NX + i;
    return lerp(lerp(heights[o], heights[o + 1], fx), lerp(heights[o + NX], heights[o + NX + 1], fx), fz);
  };
  const pads = new Map<string, number>();
  for (const p of places) pads.set(p.id, p.level ?? height(p.x, p.z));
  for (const p of places) {
    if (!p.flat) continue;
    const y = pads.get(p.id)!, R = p.flat * 1.5 + 6;
    const i0 = Math.max(0, Math.floor((p.x - R) / CELL)), i1 = Math.min(NX - 1, Math.ceil((p.x + R) / CELL));
    const j0 = Math.max(0, Math.floor((p.z - R - NORTH) / CELL)), j1 = Math.min(NZ - 1, Math.ceil((p.z + R - NORTH) / CELL));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const d = Math.hypot(i * CELL - p.x, NORTH + j * CELL - p.z);
        const k = 1 - smooth(p.flat + 2, R, d);
        heights[j * NX + i] = lerp(heights[j * NX + i], y, k);
      }
  }

  // Height and slope for the GPU.
  const data = new Uint16Array(NX * NZ * 4);
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const o = (j * NX + i) * 4;
      data[o] = DataUtils.toHalfFloat(at(i, j));
      data[o + 1] = DataUtils.toHalfFloat((at(i + 1, j) - at(i - 1, j)) / (2 * CELL));
      data[o + 2] = DataUtils.toHalfFloat((at(i, j + 1) - at(i, j - 1)) / (2 * CELL));
      data[o + 3] = DataUtils.toHalfFloat(noise(i / 9, j / 9 + 77, 1e6));
    }
  const tex = new DataTexture(data, NX, NZ, RGBAFormat, HalfFloatType);
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.needsUpdate = true;

  // Trail and kept land.
  const mark = new Uint8Array(NX * NZ * 2);
  const ragged = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) ragged[j * NX + i] = noise(i / 3.2, j / 3.2 + 200) * 0.6 + noise(i / 1.3, j / 1.3 + 90) * 0.4;
  const walked = new DataTexture(mark, NX, NZ, RGFormat, UnsignedByteType);
  walked.minFilter = walked.magFilter = LinearFilter;
  walked.unpackAlignment = 1;
  walked.needsUpdate = true;
  let dirty = false;
  const stamp = (x: number, z: number, r: number, line: boolean) => {
    const R = r + 6;
    const i0 = Math.max(0, Math.floor((x - R) / CELL)), i1 = Math.min(NX - 1, Math.ceil((x + R) / CELL));
    const j0 = Math.max(0, Math.floor((z - R - NORTH) / CELL)), j1 = Math.min(NZ - 1, Math.ceil((z + R - NORTH) / CELL));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const d = Math.hypot(i * CELL - x, NORTH + j * CELL - z), o = j * NX + i;
        // Crosses 0.5 at r, nibbled by noise so the edge is torn, not drawn.
        const v = clamp(0.5 + (r - d) / 12 + (ragged[o] - 0.5) * 0.75 * smooth(r - 14, r, d), 0, 1) * 255;
        if (v > mark[o * 2 + 1]) mark[o * 2 + 1] = v;
        if (line) {
          const t = clamp(1.5 - d / 1.7, 0, 1) * 255;
          if (t > mark[o * 2]) mark[o * 2] = t;
        }
      }
    dirty = true;
  };
  const shelf = () => {
    // The dark is always there, on both sides of midnight.
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        const e = Math.min(i, NX - 1 - i) * CELL, o = j * NX + i;
        const v = clamp(0.5 + (64 - e) / 12 + (ragged[o] - 0.5) * 1.1, 0, 1) * 255;
        if (e < 90) mark[o * 2 + 1] = Math.max(mark[o * 2 + 1], v);
      }
  };
  shelf();
  const pits = places.flatMap((p) => p.pits ?? []);

  return {
    heights,
    tex,
    walked,
    pads,
    height,
    day: 1,
    inPit(x, z, grow = 0) {
      if (this.day !== 1) return null;
      for (const p of pits) {
        if (p.shape === 'circle' ? (x - p.x) ** 2 + (z - p.z) ** 2 < Math.max(0, p.r + grow) ** 2 : Math.abs(x - p.x) < p.hw + grow && Math.abs(z - p.z) < p.hd + grow) return p;
      }
      return null;
    },
    kept(x, z) {
      const u = clamp(x / CELL, 0, NX - 1.001), v = clamp((z - NORTH) / CELL, 0, NZ - 1.001);
      const i = Math.floor(u), j = Math.floor(v), fx = u - i, fz = v - j, o = (j * NX + i) * 2 + 1;
      return lerp(lerp(mark[o], mark[o + 2], fx), lerp(mark[o + NX * 2], mark[o + NX * 2 + 2], fx), fz) / 255;
    },
    tread(x0, z0, x1, z1) {
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.5));
      for (let i = 1; i <= n; i++) stamp(lerp(x0, x1, i / n), lerp(z0, z1, i / n), REACH, true);
    },
    keep: (x, z, r) => stamp(x, z, r, false),
    flush() {
      if (!dirty) return;
      dirty = false;
      walked.needsUpdate = true;
    },
    share() {
      let n = 0;
      for (let o = 1; o < mark.length; o += 2) if (mark[o] > 127) n++;
      return n / (NX * NZ);
    },
    forget() {
      mark.fill(0);
      shelf();
      dirty = true;
    },
  };
}
export { SEA };
