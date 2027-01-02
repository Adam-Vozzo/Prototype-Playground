import * as THREE from 'three';

/** Where a corner is knocked in, and how: the same sum as dent() in paint/materials.ts, for things that hang on the bodywork. */
const BASH = [0.68, 0.1, -0.72] as const, fract = (v: number): number => v - Math.floor(v);
function dent(x: number, y: number, z: number, at: THREE.Vector4): number {
  const a = (x - at.x) * 2.3, b = (y - at.y) * 2.5, c = (z - at.z) * 2.1, f = Math.max(0, 1 - a * a - b * b - c * c);
  return 0.19 * f * (0.45 + 0.75 * Math.abs(fract(b * 1.3 + a * 0.9 + 0.1) - 0.5) + 0.55 * Math.abs(fract(a * 1.7 - b * 0.8 + c * 0.5 + 0.35) - 0.5));
}
/** The part id of a tail lamp's glass, as celMaterial knows it. */
const LENS = 4;

/**
 * The middle of each outer tail lamp, left then right, measured from the faces that are its glass: [x, y, z, how far it's pushed by the worst knock].
 * The outermost run of glass is one lamp, however many cells it's cut into; where the glass runs right across the tail, it's the last 12 cm of that.
 */
export function findLamps(g: THREE.BufferGeometry, bash: THREE.Vector4): [Float64Array, Float64Array] {
  const P = g.attributes.position!.array, C = g.attributes.aTint!.array, I = g.index!.array, out: [Float64Array, Float64Array] = [new Float64Array(4), new Float64Array(4)], n = 6;
  for (let j = 0; j < 2; j++) {
    const way = j ? 1 : -1, glass: { k: number; lo: number; hi: number }[] = [], o = out[j]!; let all = 0;
    for (let k = 0; k < I.length; k += 3) if (C[I[k]! * 4 + 3] === LENS) { const a = P[I[k]! * 3]! * way, b = P[I[k + 1]! * 3]! * way, c = P[I[k + 2]! * 3]! * way, hi = Math.max(a, b, c); if (hi > 1e-3) glass.push({ k, lo: Math.min(a, b, c), hi }); }
    if (!glass.length) continue;
    glass.sort((a, b) => b.hi - a.hi); let lo = glass[0]!.lo; for (const q of glass) if (q.hi > lo - 0.025) lo = Math.min(lo, q.lo); if (lo < 0.05) lo = glass[0]!.hi - 0.12;
    for (const q of glass) {
      if (q.hi <= lo) continue; const a = I[q.k]! * 3, b = I[q.k + 1]! * 3, c = I[q.k + 2]! * 3, ux = P[b]! - P[a]!, uy = P[b + 1]! - P[a + 1]!, uz = P[b + 2]! - P[a + 2]!, vx = P[c]! - P[a]!, vy = P[c + 1]! - P[a + 1]!, vz = P[c + 2]! - P[a + 2]!;
      const area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx), A = dent(P[a]!, P[a + 1]!, P[a + 2]!, bash), B = dent(P[b]!, P[b + 1]!, P[b + 2]!, bash), D = dent(P[c]!, P[c + 1]!, P[c + 2]!, bash);
      for (let i = 0; i < n; i++) for (let m = 0; m < n - i; m++) { const u = (i + 1 / 3) / n, v = (m + 1 / 3) / n, x = P[a]! + ux * u + vx * v; if (x * way <= lo) continue; o[0]! += area * x; o[1]! += area * (P[a + 1]! + uy * u + vy * v); o[2]! += area * (P[a + 2]! + uz * u + vz * v); o[3]! += area * (A * (1 - u - v) + B * u + D * v); all += area; }
    }
    for (let i = 0; i < 4; i++) o[i]! /= all;
  }
  return out;
}
/** Where lamp `l` sits on the body with the corner knocked in by `hard`, 0–1. */
export const lampOn = (l: Float64Array, hard: number, out: THREE.Vector3): THREE.Vector3 => out.set(l[0]! + BASH[0] * l[3]! * hard, l[1]! + BASH[1] * l[3]! * hard, l[2]! + BASH[2] * l[3]! * hard);
