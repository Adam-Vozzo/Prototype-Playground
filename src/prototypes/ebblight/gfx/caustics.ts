// The caustic filament tile (ENGINE.md 4.2 item 6; eblib.filaments): 64 x 64, made in code at
// boot. Short wavering horizontal filaments, 0..1 in the red channel. Every term of
// eblib.filaments is kept, with its frequencies rounded so the tile wraps: the fbm lattices have
// a whole number of cells across 64 px and the sine terms a whole number of periods. The
// composite reads it twice at two scales (min) and gates it with 160 px noise, so the repeat
// never shows. Browser and Node alike (pure arithmetic), but only the pipeline uses it.
import { hashU32 } from '../core/rng';

export const CAUSTIC_SIZE = 64;
const INV = 1 / 4294967295;

/** Value noise whose lattice wraps every `cells` cells (eblib.vnoise, smoothstep). */
function pnoise(x: number, y: number, cellsX: number, cellsY: number, salt: number): number {
  const x0 = Math.floor(x), y0 = Math.floor(y);
  let fx = x - x0, fy = y - y0;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const wx = (v: number) => ((v % cellsX) + cellsX) % cellsX, wy = (v: number) => ((v % cellsY) + cellsY) % cellsY;
  const a = hashU32(wx(x0), wy(y0), salt) * INV, b = hashU32(wx(x0 + 1), wy(y0), salt) * INV;
  const c = hashU32(wx(x0), wy(y0 + 1), salt) * INV, d = hashU32(wx(x0 + 1), wy(y0 + 1), salt) * INV;
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

/** eblib.fbm with a wrapping lattice: `cx`, `cy` cells across the tile at the first octave. */
function pfbm(x: number, y: number, cx: number, cy: number, salt: number): number {
  let v = 0, amp = 0.5, tot = 0, f = 1;
  for (let o = 0; o < 4; o++) {
    v += amp * pnoise((x / CAUSTIC_SIZE) * cx * f, (y / CAUSTIC_SIZE) * cy * f, cx * f, cy * f, salt + o * 17);
    tot += amp;
    amp *= 0.5;
    f *= 2;
  }
  return v / tot;
}

/** The tile as 64 x 64 RGBA8: r = filament 0..255. eblib.filaments(seed=9, pitch=4, gate=0.45). */
export function causticTile(seed = 9, pitch = 4, gate = 0.45): Uint8Array {
  const n = CAUSTIC_SIZE, out = new Uint8Array(n * n * 4);
  const k = (2 * Math.PI) / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    // X/21 and Y/9 -> 3 and 7 cells; sin(X/9 + Y/13) -> one period each way; X/7, Y/4 -> 9, 16 cells
    const warp = 4 * pfbm(x, y, 3, 7, seed) + 1.5 * Math.sin(k * x + k * y);
    const fil = Math.pow(Math.abs(Math.sin((y + warp) * (Math.PI / pitch))), 6);
    const g = pfbm(x, y, 9, 16, seed + 7);
    const v = Math.min(1, Math.max(0, fil * Math.min(1, Math.max(0, (g - gate) * 6))));
    const o = (y * n + x) * 4;
    out[o] = Math.round(v * 255); out[o + 1] = 0; out[o + 2] = 0; out[o + 3] = 255;
  }
  return out;
}
