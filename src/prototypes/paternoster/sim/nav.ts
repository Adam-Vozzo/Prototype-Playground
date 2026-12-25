/** A flow field: every nearby cell knows which way leads to the hero. */
import type { Land, Spot } from '../core/types';

const R = 30;
const N = R * 2 + 1;

export class Nav {
  private cost = new Uint16Array(N * N);
  private queue = new Int32Array(N * N);
  private cx = 0;
  private cz = 0;

  build(land: Land, x: number, z: number): void {
    const g = land.grid;
    this.cx = Math.floor(x);
    this.cz = Math.floor(z);
    this.cost.fill(65535);
    let head = 0;
    let tail = 0;
    const start = R * N + R;
    this.cost[start] = 0;
    this.queue[tail++] = start;
    while (head < tail) {
      const c = this.queue[head++];
      const i = c % N;
      const j = (c / N) | 0;
      const v = this.cost[c] + 1;
      for (let k = 0; k < 4; k++) {
        const ni = i + (k === 0 ? 1 : k === 1 ? -1 : 0);
        const nj = j + (k === 2 ? 1 : k === 3 ? -1 : 0);
        if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue;
        const n = nj * N + ni;
        if (this.cost[n] <= v) continue;
        const gx = this.cx + ni - R - g.ox;
        const gz = this.cz + nj - R - g.oz;
        if (gx < 0 || gz < 0 || gx >= g.w || gz >= g.h || !g.walk[gz * g.w + gx]) continue;
        this.cost[n] = v;
        this.queue[tail++] = n;
      }
    }
  }
  private at(x: number, z: number): number {
    const i = Math.floor(x) - this.cx + R;
    const j = Math.floor(z) - this.cz + R;
    return i < 0 || j < 0 || i >= N || j >= N ? 65535 : this.cost[j * N + i];
  }
  /** Steps to the hero, or 65535 if there's no way nearby. */
  steps(x: number, z: number): number {
    return this.at(x, z);
  }
  dir(land: Land, x: number, z: number, hx: number, hz: number): Spot {
    if (land.sight(x, z, hx, hz)) {
      const d = Math.hypot(hx - x, hz - z) || 1;
      return { x: (hx - x) / d, z: (hz - z) / d };
    }
    let best = this.at(x, z);
    let bx = 0;
    let bz = 0;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        if (!i && !j) continue;
        const c = this.at(x + i, z + j);
        if (c >= best) continue;
        // no cutting corners
        if (i && j && (this.at(x + i, z) === 65535 || this.at(x, z + j) === 65535)) continue;
        best = c;
        bx = Math.floor(x + i) + 0.5 - x;
        bz = Math.floor(z + j) + 0.5 - z;
      }
    const d = Math.hypot(bx, bz);
    return d > 0.001 ? { x: bx / d, z: bz / d } : { x: 0, z: 0 };
  }
}
