import { slide, block, halfPane, type Wall, type Site } from './world';
import type { Point } from './game';

// One reverse breadth-first search for the whole pack. The border is closed
// so each lookup has four valid neighbours, even at the edge of the field.
const pitch = 20,
  radius = 14,
  margin = radius + 4;
export class Routes {
  private stride = 0;
  private origin = { x: 0, y: 0 };
  private queue = new Int32Array(0);
  private next = new Int32Array(0);
  private key = '';
  private terrain?: Wall[];
  obstacles: Wall[] = [];
  reset(walls: Wall[], sites: Site[]) {
    if (walls === this.terrain) return;
    this.terrain = walls;
    this.obstacles = walls.concat(
      sites
        .filter((s) => s.kind === 'relay')
        .map((s) => ({ x: s.x - halfPane.x, y: s.y - halfPane.y, w: halfPane.x * 2, h: halfPane.y * 2 })),
    );
    this.key = '';
  }
  clear(p: Point) {
    return !this.obstacles.some((w) => block(p, w, margin + 2));
  }
  update(p: Point, height: number) {
    const x = Math.round(p.x / pitch),
      y = Math.round(p.y / pitch),
      half = Math.ceil((height * 0.65 + 480) / pitch);
    const key = x + ',' + y + ',' + half;
    if (this.key === key) return;
    this.key = key;
    const n = 2 * half + 1;
    if (n !== this.stride) {
      this.stride = n;
      this.queue = new Int32Array(n * n);
      this.next = new Int32Array(n * n);
    }
    const { queue, next, origin } = this;
    origin.x = (x - half) * pitch;
    origin.y = (y - half) * pitch;
    next.fill(-1);
    for (let i = 0; i < n; i++) next[i] = next[n * n - 1 - i] = next[i * n] = next[i * n + n - 1] = -2;
    for (const w of this.obstacles) {
      const left = Math.max(1, Math.ceil((w.x - origin.x - margin) / pitch)),
        right = Math.min(n - 2, Math.floor((w.x + w.w - origin.x + margin) / pitch));
      if (left > right) continue;
      const top = Math.max(1, Math.ceil((w.y - origin.y - margin) / pitch)),
        bottom = Math.min(n - 2, Math.floor((w.y + w.h - origin.y + margin) / pitch));
      for (let j = top; j <= bottom; j++) next.fill(-2, j * n + left, j * n + right + 1);
    }
    const center = half * n + half;
    const offsets = [1, -1, n, -n];
    const goal = [
      center,
      ...offsets.map((o) => center + o),
      center + n + 1,
      center + n - 1,
      center - n + 1,
      center - n - 1,
    ].find((i) => next[i] === -1);
    if (goal === undefined) return;
    queue[0] = goal;
    next[goal] = goal;
    let end = 1;
    for (let i = 0; i < end; i++) {
      const current = queue[i];
      for (let k = 0; k < 4; k++) {
        const j = current + offsets[k];
        if (next[j] !== -1) continue;
        next[j] = current;
        queue[end++] = j;
      }
    }
  }
  // Clip against inflated boxes before shortcutting turns in the grid.
  visible(a: Point, b: Point) {
    const dx = b.x - a.x || 1e-8,
      dy = b.y - a.y || 1e-8;
    for (const w of this.obstacles) {
      const x0 = (w.x - radius - a.x) / dx,
        x1 = (w.x + w.w + radius - a.x) / dx;
      if (Math.min(x0, x1) >= 1 || Math.max(x0, x1) <= 0) continue;
      const y0 = (w.y - radius - a.y) / dy,
        y1 = (w.y + w.h + radius - a.y) / dy;
      if (Math.max(0, Math.min(x0, x1), Math.min(y0, y1)) < Math.min(1, Math.max(x0, x1), Math.max(y0, y1)))
        return false;
    }
    return true;
  }
  aim(a: Point, p: Point) {
    if (this.visible(a, p)) return p;
    const { origin, stride: n, next } = this;
    const center = Math.round((a.y - origin.y) / pitch) * n + Math.round((a.x - origin.x) / pitch);
    let id = center;
    if (!(next[id] >= 0)) {
      let best = Infinity;
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const candidate = center + i * n + j;
          if (!(next[candidate] >= 0)) continue;
          const d = Math.hypot(
            origin.x + (candidate % n) * pitch - a.x,
            origin.y + Math.floor(candidate / n) * pitch - a.y,
          );
          if (d < best) {
            best = d;
            id = candidate;
          }
        }
    }
    if (!(next[id] >= 0)) return p;
    let target = { x: origin.x + (id % n) * pitch, y: origin.y + Math.floor(id / n) * pitch };
    for (let i = 0; i < 4 && next[id] !== id; i++) {
      id = next[id];
      const point = { x: origin.x + (id % n) * pitch, y: origin.y + Math.floor(id / n) * pitch };
      if (!this.visible(a, point)) break;
      target = point;
    }
    return target;
  }
  constrain(p: Point) {
    for (const w of this.obstacles) slide(p, w, radius);
  }
}
