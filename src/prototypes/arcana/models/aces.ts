/**
 * What the four aces share, besides the hand itself (regalia.ts).
 *
 *   aceCloud(k, 'cloud', billows)   the cloud the hand comes out of, traced billow by billow from the scan
 *   traced(cx, y0, scale)           pixels of a scan → card units: `const px = traced(383, 1158, 0.3014)`
 *   mapped(f, x0, z0, x1, z1)       reads a slow function of the ground (winding rivers and paths) once on a grid; k.land asks a million times
 */
import type { P2 } from '../engine/clay';
import type { Kit, NodeOpts } from '../engine/kit';
import { stroke as brush } from './nature';

export const traced = (cx: number, y0: number, scale: number) => (x: number, y: number): [number, number] => [(x - cx) * scale, (y0 - y) * scale];
export const mapped = (f: (x: number, z: number) => number, x0: number, z0: number, x1: number, z1: number, step = 10): ((x: number, z: number) => number) => {
  const n = Math.ceil((x1 - x0) / step) + 2, m = Math.ceil((z1 - z0) / step) + 2, D = Float32Array.from({ length: n * m }, (_, i) => f(x0 + (i % n) * step, z0 + Math.floor(i / n) * step));
  return (x, z) => { const u = Math.max(0, Math.min(n - 1.01, (x - x0) / step)), v = Math.max(0, Math.min(m - 1.01, (z - z0) / step)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = j * n + i; return (D[q] * (1 - a) + D[q + 1] * a) * (1 - b) + (D[q + n] * (1 - a) + D[q + n + 1] * a) * b; };
};

/** One billow of a drawn cloud: [x, y, radius, z, whole turns of the curl drawn on it (− = the other way round, 0 = only a line along its rim, null = nothing), degrees where that line leaves the rim]. */
export type Billow = readonly [x: number, y: number, r: number, z: number, turns?: number | null, from?: number];
/**
 * The cloud an ace's hand comes out of, traced billow by billow from the scan. Same make as the clouds in nature.ts (flat boards with
 * round rims, light above, shade gathered below), but every billow and every curl is where Smith put it. `colors` = [body, shade, lines].
 */
export function aceCloud(k: Kit, n: string, billows: readonly Billow[], o: NodeOpts & { colors?: readonly [number, number, number]; res?: number; thick?: number } = {}): string {
  const { colors: [lit, dim, dark] = [0xb9aaad, 0x93848f, 0x43364a], res = 1, thick = 15, ...node } = o, line = 1.35 / res, round = 0.8 / res;
  const curls = billows.map(([x, y, r, , turns = 1, from = -30]) => {
    if (turns === null) return () => false;
    const T = Math.abs(turns), s = Math.sign(turns), pts = Array.from({ length: 25 }, (_, i): P2 => { const t = i / 24, a = (from / 180) * Math.PI + s * t * (T || 0.24) * 6.2832, R = T ? r * (0.97 - 0.84 * t ** 0.75) : r * 0.8, slip = T ? 0.16 * r * t : 0; return [x + Math.cos(a) * R + slip, y + Math.sin(a) * R - slip]; });
    return brush(pts, T ? [line * 0.8, line * 1.5, line * 0.8] : [line * 0.7, line * 1.4, line * 0.5]);
  });
  return k.clay(n, { shade: 0.5, turn: -1, ink: 'soft', shadow: false, ...node, res, soft: 1, back: false }, (c) => billows.forEach(([x, y, r, z], i) => {
    const over = billows.filter((b) => b[3] > z + 0.5 && Math.hypot(b[0] - x, b[1] - y) < b[2] + r), cast = Math.max(2.4, r * 0.1);
    c.shape([x - r, y - r, z - thick, x + r, y + r, z], (X, Y, Z) => { const q = Math.hypot(X - x, Y - y) - r + round, e = Math.abs(Z - z + thick / 2) - thick / 2 + round; return (q > 0 && e > 0 ? Math.hypot(q, e) : Math.max(q, e)) - round; }, (X, Y, Z) => {
      const shade = Math.hypot(X - x + 0.17 * r, Y - y - 0.24 * r) > r;
      if (Z < z - round * 1.4) return X - x + (y - Y) * 1.2 > r * 0.5 ? dim : lit;
      return curls[i](X, Y) ? dark : shade || over.some((b) => Math.hypot(X - b[0] - cast * 0.5, Y - b[1] + cast) < b[2]) ? dim : lit;
    });
  }));
}
