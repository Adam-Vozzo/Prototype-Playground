/**
 * Curl: a soft creature with a sticky foot at each end.
 *
 * The body is a chain of beads. You drag one end; the other holds whatever it is stuck to.
 * Let go and the end you were dragging sticks to any surface it is touching. Let go in the
 * middle of a flick and both ends come loose, so the whole body leaps that way.
 *
 * No runtime imports, so Node can run this file directly.
 */
export type Point = readonly [number, number];

export interface Place {
  start: Point;
  /** Closed polygons. */
  solids: readonly (readonly Point[])[];
  /** Solids you can't grip. */
  slick?: readonly (readonly Point[])[];
  /** A hole that leads back to the start. */
  burrow?: Point;
}

export const BEADS = 15;
export const LINK = 0.2;
export const RADIUS = 0.2;
export const LENGTH = (BEADS - 1) * LINK;

/** Feel. Change these first. */
export const feel = {
  gravity: 13,
  /** Just enough muscle to hold a gentle arch. */
  strength: 90,
  stiffness: 420,
  damping: 5,
  /** Joint angle of that arch. */
  arch: 0.15,
  /** How quickly the dragged end follows the finger, and its top speed. */
  follow: 34,
  quickest: 22,
  /** Drag on the body while an end is holding, so it hangs instead of thrashing. */
  calm: 4,
  /** How near a surface an end has to be to stick when you let go. */
  sticky: 0.24,
  /** Flick speed that turns letting go into a leap, how much of it you keep, and the most you get. */
  flick: 7,
  spring: 0.62,
  leap: 10.5,
  friction: 1,
  /** Polished chutes. */
  slick: 0.03,
  headMass: 1.7,
};

const SUBSTEPS = 7;
export const STEP = 1 / 120;

interface Edge {
  ax: number; ay: number; bx: number; by: number;
  /** Unit direction and outward normal. */
  tx: number; ty: number; nx: number; ny: number;
  length: number;
  grip: number;
}

export class Creature {
  readonly x = new Float64Array(BEADS);
  readonly y = new Float64Array(BEADS);
  readonly vx = new Float64Array(BEADS);
  readonly vy = new Float64Array(BEADS);
  /** 1 while a bead is touching something, for drawing and sound. */
  readonly touching = new Uint8Array(BEADS);
  /** Where each end is stuck: tail, then head. */
  readonly stuck: [Point | null, Point | null] = [null, null];
  /** The end being dragged (0 tail, 1 head), or -1, and where to. */
  pulled = -1;
  toX = 0;
  toY = 0;
  time = 0;
  /** Hardest knock since it was last read. */
  knock = 0;

  private arch = feel.arch;
  /** Seconds before each end may stick again. */
  private readonly wait = [0, 0];
  private readonly was = new Float64Array(BEADS);
  private readonly px = new Float64Array(BEADS);
  private readonly py = new Float64Array(BEADS);
  private readonly w = new Float64Array(BEADS);
  private readonly edges: Edge[] = [];

  /** Trips down the burrow. */
  falls = 0;
  private readonly here: Place;

  constructor(here: Place) {
    this.here = here;
    const slick = here.slick ?? [];
    for (const solid of [...here.solids, ...slick]) {
      const grip = slick.includes(solid) ? feel.slick : feel.friction;
      let area = 0;
      solid.forEach(([x, y], i) => {
        const [x2, y2] = solid[(i + 1) % solid.length];
        area += x * y2 - x2 * y;
      });
      const points = area > 0 ? solid : [...solid].reverse();
      points.forEach(([ax, ay], i) => {
        const [bx, by] = points[(i + 1) % points.length];
        const length = Math.hypot(bx - ax, by - ay);
        if (length < 1e-6) return;
        const tx = (bx - ax) / length, ty = (by - ay) / length;
        this.edges.push({ ax, ay, bx, by, tx, ty, nx: ty, ny: -tx, length, grip });
      });
    }
    this.place(here.start);
  }

  /** Lie straight, centred on `start`, head to the right. */
  place([sx, sy]: Point) {
    this.pulled = -1;
    this.stuck[0] = this.stuck[1] = null;
    this.wait[0] = this.wait[1] = 0.25;
    for (let i = 0; i < BEADS; i++) {
      this.x[i] = sx + (i - (BEADS - 1) / 2) * LINK;
      this.y[i] = sy;
      this.vx[i] = this.vy[i] = this.was[i] = 0;
    }
  }

  get centre(): Point {
    let sx = 0, sy = 0, sm = 0;
    for (let i = 0; i < BEADS; i++) {
      sx += this.x[i]; sy += this.y[i]; sm++;
    }
    return [sx / sm, sy / sm];
  }

  /** Is any part of the body this close to a point? */
  near([gx, gy]: Point, r: number) {
    return this.x.some((x, i) => Math.hypot(x - gx, this.y[i] - gy) < r);
  }

  /** The bead at an end: 0 tail, 1 head. */
  end(which: number) { return which ? BEADS - 1 : 0; }

  /** The spot an end would stick to, if one is close enough. */
  hold(which: number, reach = feel.sticky): Point | null {
    const x = this.x[this.end(which)], y = this.y[this.end(which)];
    let best = RADIUS + reach, spot: Point | null = null;
    for (const e of this.edges) {
      if (e.grip < 0.5) continue;
      const rx = x - e.ax, ry = y - e.ay, along = Math.max(0, Math.min(e.length, rx * e.tx + ry * e.ty));
      const qx = rx - e.tx * along, qy = ry - e.ty * along, d = Math.hypot(qx, qy), out = qx * e.nx + qy * e.ny;
      if (d >= best || out < -0.02) continue;
      best = d;
      const flat = along > 0 && along < e.length, nx = flat || d < 1e-6 ? e.nx : qx / d, ny = flat || d < 1e-6 ? e.ny : qy / d;
      spot = [e.ax + e.tx * along + nx * RADIUS, e.ay + e.ty * along + ny * RADIUS];
    }
    return spot;
  }

  /** Start dragging an end. */
  grab(which: number) {
    this.pulled = which;
    this.stuck[which] = null;
    this.stuck[1 - which] ??= this.hold(1 - which, 0.12);
    this.toX = this.x[this.end(which)];
    this.toY = this.y[this.end(which)];
  }

  drag(dx: number, dy: number) {
    if (this.pulled < 0) return;
    // Never ask for more than the body can stretch, so turning back always answers at once.
    const o = this.end(1 - this.pulled), ax = this.x[o], ay = this.y[o];
    const rx = this.toX + dx - ax, ry = this.toY + dy - ay, far = Math.max(1, Math.hypot(rx, ry) / LENGTH);
    this.toX = ax + rx / far;
    this.toY = ay + ry / far;
  }

  /** Let go, with the finger moving at (u, v). */
  release(u: number, v: number): 'stick' | 'leap' | 'dangle' {
    const which = this.pulled;
    if (which < 0) return 'dangle';
    this.pulled = -1;
    const speed = Math.hypot(u, v);
    if (speed < feel.flick * 2 && (this.stuck[which] = this.hold(which))) return 'stick';
    if (speed < feel.flick || !(this.stuck[1 - which] || this.touching.some(Boolean))) return 'dangle';
    const k = Math.min(feel.spring, feel.leap / speed);
    this.stuck[0] = this.stuck[1] = null;
    this.wait[0] = this.wait[1] = 0.14;
    this.vx.fill(u * k);
    this.vy.fill(v * k);
    return 'leap';
  }

  /** One fixed 1/120 s step. */
  step() {
    const h = STEP / SUBSTEPS;
    // Without something to hold on to, there is nothing to pull against.
    const other = this.stuck[1 - this.pulled], pulling = this.pulled >= 0 && (!!other || this.touching.some(Boolean));
    this.touching.fill(0);
    this.w.fill(1);
    for (const e of [0, 1]) {
      const spot = this.stuck[e], i = this.end(e);
      this.wait[e] -= STEP;
      if (!spot) continue;
      this.w[i] = 0;
      this.x[i] += (spot[0] - this.x[i]) * 0.3;
      this.y[i] += (spot[1] - this.y[i]) * 0.3;
      this.vx[i] = this.vy[i] = 0;
      this.touching[i] = 1;
    }
    if (pulling) this.w[this.end(this.pulled)] = 0.12;
    const [cx, cy] = this.centre;
    const near = this.edges.filter((e) =>
      Math.min(e.ax, e.bx) < cx + 2.6 && Math.max(e.ax, e.bx) > cx - 2.6 &&
      Math.min(e.ay, e.by) < cy + 2.6 && Math.max(e.ay, e.by) > cy - 2.6);
    // The back goes up, whichever way it is facing. Turning round is gradual, so it never snaps.
    const across = this.x[BEADS - 1] - this.x[0];
    if (Math.abs(across) > 0.5) this.arch += (Math.sign(across) * feel.arch - this.arch) * 0.05;
    for (let s = 0; s < SUBSTEPS; s++) this.substep(h, near, pulling ? this.end(this.pulled) : -1);
    for (const e of [0, 1]) {
      if (e !== this.pulled && !this.stuck[e] && this.wait[e] <= 0 && this.touching[this.end(e)]) this.stuck[e] = this.hold(e, 0.04);
    }
    this.time += STEP;
    const { burrow, start } = this.here;
    if (burrow && this.near(burrow, 0.5)) {
      this.falls++;
      this.place(start);
      this.vy.fill(-3.4);
    }
  }

  private substep(h: number, near: Edge[], led: number) {
    const { x, y, vx, vy, px, py, w } = this;
    for (let i = 0; i < BEADS; i++) {
      px[i] = x[i]; py[i] = y[i];
      if (!w[i]) continue;
      if (i === led) {
        const dx = this.toX - x[i], dy = this.toY - y[i], d = Math.hypot(dx, dy) || 1e-9;
        const go = Math.min(1 - Math.exp(-feel.follow * h), (feel.quickest * h) / d);
        x[i] += dx * go; y[i] += dy * go;
        continue;
      }
      vy[i] += feel.gravity * h;
      x[i] += vx[i] * h; y[i] += vy[i] * h;
    }

    const alpha = 1 / (feel.stiffness * h * h);
    const most = feel.strength * h * h;
    for (let i = 1; i < BEADS - 1; i++) {
      const ax = x[i] - x[i - 1], ay = y[i] - y[i - 1];
      const bx = x[i + 1] - x[i], by = y[i + 1] - y[i];
      const la = ax * ax + ay * ay, lb = bx * bx + by * by;
      const bend = Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
      const turned = bend - this.was[i];
      this.was[i] = bend;
      const c = bend - this.arch;
      const g0x = -ay / la, g0y = ax / la, g2x = -by / lb, g2y = bx / lb;
      const g1x = -g0x - g2x, g1y = -g0y - g2y;
      const inertia = w[i - 1] * (g0x * g0x + g0y * g0y) + w[i] * (g1x * g1x + g1y * g1y) + w[i + 1] * (g2x * g2x + g2y * g2y);
      let lambda = -(c + (feel.damping / feel.stiffness) * (turned / h)) / (inertia + alpha);
      lambda = Math.max(-most, Math.min(most, lambda));
      x[i - 1] += w[i - 1] * lambda * g0x; y[i - 1] += w[i - 1] * lambda * g0y;
      x[i] += w[i] * lambda * g1x; y[i] += w[i] * lambda * g1y;
      x[i + 1] += w[i + 1] * lambda * g2x; y[i + 1] += w[i + 1] * lambda * g2y;
    }

    for (let pass = 0; pass < 6; pass++) {
      for (let i = 0; i < BEADS - 1; i++) {
        const dx = x[i + 1] - x[i], dy = y[i + 1] - y[i];
        const d = Math.hypot(dx, dy) || 1e-9;
        const push = (d - LINK) / d / (w[i] + w[i + 1]);
        x[i] += dx * push * w[i]; y[i] += dy * push * w[i];
        x[i + 1] -= dx * push * w[i + 1]; y[i + 1] -= dy * push * w[i + 1];
      }
    }

    // The body can't pass through itself.
    for (let i = 0; i < BEADS - 4; i++) {
      for (let j = i + 4; j < BEADS; j++) {
        const dx = x[j] - x[i], dy = y[j] - y[i];
        const d2 = dx * dx + dy * dy, gap = RADIUS * 1.8;
        if (d2 >= gap * gap || d2 < 1e-12) continue;
        const d = Math.sqrt(d2), push = ((gap - d) / d) * 0.5;
        if (w[i]) { x[i] -= dx * push; y[i] -= dy * push; }
        if (w[j]) { x[j] += dx * push; y[j] += dy * push; }
      }
    }

    for (let i = 0; i < BEADS; i++) if (w[i]) this.collide(i, near, h, i === led);

    const keep = 1 - (this.stuck[0] || this.stuck[1] ? feel.calm : 0.1) * h;

    for (let i = 0; i < BEADS; i++) {
      vx[i] = ((x[i] - px[i]) / h) * keep;
      vy[i] = ((y[i] - py[i]) / h) * keep;
    }
  }

  private collide(i: number, near: Edge[], h: number, free: boolean) {
    const { x, y, px, py } = this;
    let best = RADIUS, nx = 0, ny = 0, hold = 0;
    for (const e of near) {
      const rx = x[i] - e.ax, ry = y[i] - e.ay;
      const along = rx * e.tx + ry * e.ty;
      if (along >= 0 && along <= e.length) {
        const d = rx * e.nx + ry * e.ny;
        if (d > -RADIUS && d < best) { best = d; nx = e.nx; ny = e.ny; hold = e.grip; }
      } else {
        const qx = along < 0 ? rx : x[i] - e.bx, qy = along < 0 ? ry : y[i] - e.by;
        const d = Math.hypot(qx, qy);
        if (d > 1e-6 && d < best && qx * e.nx + qy * e.ny > 0) { best = d; nx = qx / d; ny = qy / d; hold = e.grip; }
      }
    }
    const depth = RADIUS - best;
    if (depth <= 0) return;
    const into = -((x[i] - px[i]) * nx + (y[i] - py[i]) * ny) / h;
    if (into > this.knock && !this.touching[i]) this.knock = into;
    this.touching[i] = 1;
    x[i] += nx * depth; y[i] += ny * depth;
    // Coulomb friction: cancel sideways movement, up to what the push allows.
    const mx = x[i] - px[i], my = y[i] - py[i];
    const slide = mx * -ny + my * nx;
    const grip = free ? 0 : hold * depth;
    const stop = Math.max(-grip, Math.min(grip, slide));
    x[i] -= -ny * stop; y[i] -= nx * stop;
  }
}
