/** Solid polygons to bump into, shared by the heavier toys. y points down. */
export type Spot = readonly [number, number];

export interface Solid {
  points: Spot[];
  /** Whatever the toy wants it to mean: bark, slippery, rotten… */
  kind: number;
  /** Edges that are only joins between neighbours. Nothing is ever pushed out through them. */
  joins: number[];
  box: [number, number, number, number];
  /** Not there at the moment. */
  gone: boolean;
}

export interface Hit { d: number; nx: number; ny: number; solid: Solid | null }

export class Solids {
  readonly all: Solid[] = [];

  add(points: Spot[], kind = 0, joins: number[] = []) {
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
    const solid: Solid = { points, kind, joins, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], gone: false };
    this.all.push(solid);
    return solid;
  }

  /** The nearest surface within `r`: its signed distance (negative inside) and the way out. */
  near(x: number, y: number, r: number, hit: Hit) {
    hit.d = r;
    hit.solid = null;
    for (const s of this.all) {
      if (s.gone || x < s.box[0] - r || x > s.box[2] + r || y < s.box[1] - r || y > s.box[3] + r) continue;
      const { points } = s;
      let odd = false, best = Infinity, bx = 0, by = 0;
      for (let i = 0; i < points.length; i++) {
        const [ax, ay] = points[i], [cx, cy] = points[(i + 1) % points.length], ex = cx - ax, ey = cy - ay;
        if (ay > y !== cy > y && x < (ex * (y - ay)) / ey + ax) odd = !odd;
        if (s.joins.includes(i)) continue;
        const t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)));
        const qx = x - ax - ex * t, qy = y - ay - ey * t, d = Math.hypot(qx, qy);
        if (d < best) { best = d; bx = qx; by = qy; }
      }
      const d = odd ? -best : best;
      if (d >= hit.d || best < 1e-9) continue;
      hit.d = d;
      hit.nx = bx / d;
      hit.ny = by / d;
      hit.solid = s;
    }
    return hit.solid !== null;
  }
}

export const round = (x: number, y: number, r: number, sides = 16): Spot[] =>
  Array.from({ length: sides }, (_, i) => [x + r * Math.cos((i / sides) * 2 * Math.PI), y + r * Math.sin((i / sides) * 2 * Math.PI)] as const);

export const trace = (ctx: CanvasRenderingContext2D, points: readonly Spot[]) => {
  ctx.beginPath();
  points.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
  ctx.closePath();
};
