import { facing, mix, shade, tube, type Coat, type Mason, type P } from './wound';

/** The lining peels away from one wall and turns over the whole room. Each exposed edge
 * doubles back into the next turn. Measure the weave along the bend, even at its crown. */
export function turns(m: Mason, half: number, z: number, end: number, low: number, high: number, dyes: number[]) {
  const sign = Math.sign(z),
    length = Math.abs(z - end),
    wool: Coat = { tex: 'worsted', solid: 'cloth', cell: 3, foot: 0 },
    // The lower corner must leave the landings and their doors clear.
    point = (x: number, t: number, off: number): P => {
      const a = t * Math.PI / 2,
        wave = Math.sin(x * 0.27 + 3 * t) * 0.44 + Math.sin(x * 0.66 - t) * 0.17,
        depth = off + wave * Math.sin(a);
      return [x, low + (high - low - depth) * Math.sin(a), z - sign * (length * (1 - Math.cos(a)) + depth * Math.cos(a))];
    },
    n = Math.ceil(half / 1.8),
    x = (j: number) => mix(-half, half, j / n),
    // At the seam one sees the cut ends, then a cord like a line of light.
    seam = (j: number, k: number) => (k + (k && k < dyes.length ? 0.13 * Math.sin(x(j) * 0.23 + k) + 0.06 * Math.sin(x(j) * 0.62 + k * 2) : 0)) / dyes.length;
  for (let k = 0; k < dyes.length; k++) {
    const at = (j: number, f: number, extra = 0) => point(x(j), mix(seam(j, k), seam(j, k + 1), f), f * 0.48 + extra),
      edge: P[] = [];
    for (let j = 0; j <= n; j++) {
      edge.push(at(j, 1));
      if (!j) continue;
      for (let i = 0; i < 4; i++) {
        const a = i / 4, b = (i + 1) / 4,
          row = (u: number, v: number): [number, number] => [x(u) / 4.8, mix(seam(u, k), seam(u, k + 1), v) * length * 0.3],
          tint = (v: number) => shade(dyes[k], v ? 1 : 0.56);
        const q: [P, P, P, P] = [at(j - 1, a), at(j, a), at(j, b), at(j - 1, b)],
          uv = [row(j - 1, a), row(j, a), row(j, b), row(j - 1, b)],
          tones = [tint(a), tint(a), tint(b), tint(b)];
        if (sign > 0) { q.reverse(); uv.reverse(); tones.reverse(); }
        m.quad(...q, wool, uv, { tint: tones });
      }
      facing(m, [at(j - 1, 1), at(j, 1), at(j, 1, -0.48), at(j - 1, 1, -0.48)], at(j, 1.5, 1), { ...wool, tex: 'rolledge', tint: dyes[k] });
    }
    tube(m, edge, k % 3 === 1 ? 0.115 : 0.08, { tex: 'worsted', tint: shade(dyes[k], 1.24), glow: 0.08 }, { n: 7, smooth: true });
  }
}
