/**
 * Curl: a springy creature whose only muscle is "how curled am I".
 *
 * The body is a chain of beads. One number, `curl` (-1 … 1), sets the angle every
 * joint is trying to reach: 0 is straight, ±1 closes the body into a wheel.
 * The muscle has limited strength, so gravity, momentum and the ground push back.
 * Everything else (rocking, rolling, hooking, wedging, leaping) is just contact.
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
  strength: 230,
  stiffness: 1500,
  damping: 4,
  friction: 1,
  /** Polished chutes. */
  slick: 0.03,
  headMass: 1.7,
  /** Joint angle at full curl. 2π / BEADS would close the ring exactly. */
  maxBend: 0.405,
  /** How much of that a full sideways lean asks for. */
  leanBend: 0.75,
  /** Leaning also arches the body a little, so a plain sideways flick pushes off the ground. */
  tiptoe: 0.6,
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
  /** What the player is asking for, each -1 … 1. */
  curl = 0;
  lean = 0;
  time = 0;
  /** Hardest knock since it was last read. */
  knock = 0;

  /** Which way the head points: 1 right, -1 left. */
  facing = 1;
  private readonly was = new Float64Array(BEADS);
  private readonly goal = new Float64Array(BEADS);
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
    for (let i = 0; i < BEADS; i++) this.w[i] = 1 / (i >= BEADS - 3 ? feel.headMass : 1);
    this.place(here.start);
  }

  /** Lie straight, centred on `start`, head to the right. */
  place([sx, sy]: Point) {
    for (let i = 0; i < BEADS; i++) {
      this.x[i] = sx + (i - (BEADS - 1) / 2) * LINK;
      this.y[i] = sy;
      this.vx[i] = this.vy[i] = this.was[i] = 0;
    }
  }

  get centre(): Point {
    let sx = 0, sy = 0, sm = 0;
    for (let i = 0; i < BEADS; i++) {
      const m = 1 / this.w[i];
      sx += this.x[i] * m; sy += this.y[i] * m; sm += m;
    }
    return [sx / sm, sy / sm];
  }

  /** Is any part of the body this close to a point? */
  near([gx, gy]: Point, r: number) {
    return this.x.some((x, i) => Math.hypot(x - gx, this.y[i] - gy) < r);
  }

  /** One fixed 1/120 s step. */
  step() {
    const h = STEP / SUBSTEPS;
    this.touching.fill(0);
    const [cx, cy] = this.centre;
    const near = this.edges.filter((e) =>
      Math.min(e.ax, e.bx) < cx + 2.6 && Math.max(e.ax, e.bx) > cx - 2.6 &&
      Math.min(e.ay, e.by) < cy + 2.6 && Math.max(e.ay, e.by) > cy - 2.6);
    this.aim();
    for (let s = 0; s < SUBSTEPS; s++) this.substep(h, near);
    this.time += STEP;
    const { burrow, start } = this.here;
    if (burrow && this.near(burrow, 0.5)) {
      this.falls++;
      this.place(start);
      this.vy.fill(-3.4);
    }
  }

  /** Turn the two inputs into an angle for every joint. */
  private aim() {
    // "Up" means the ends go up on screen, whichever way the body has landed. It is
    // decided while the body is nearly straight, so it never flips mid-curl.
    const last = BEADS - 1;
    const across = this.x[last] - this.x[0], up = this.y[last] - this.y[0];
    if (Math.abs(this.curl) < 0.12 && Math.abs(across) > 0.6 * Math.hypot(across, up)) this.facing = Math.sign(across);
    for (let i = 1; i < last; i++) {
      const side = Math.tanh((3 * (2 * i - last)) / last);
      const bend = (this.curl - feel.tiptoe * Math.abs(this.lean)) * this.facing + this.lean * feel.leanBend * side;
      this.goal[i] = -Math.max(-1, Math.min(1, bend)) * feel.maxBend;
    }
  }

  private substep(h: number, near: Edge[]) {
    const { x, y, vx, vy, px, py, w } = this;
    for (let i = 0; i < BEADS; i++) {
      px[i] = x[i]; py[i] = y[i];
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
      const c = bend - this.goal[i];
      const g0x = -ay / la, g0y = ax / la, g2x = -by / lb, g2y = bx / lb;
      const g1x = -g0x - g2x, g1y = -g0y - g2y;
      const inertia = w[i - 1] * (g0x * g0x + g0y * g0y) + w[i] * (g1x * g1x + g1y * g1y) + w[i + 1] * (g2x * g2x + g2y * g2y);
      let lambda = -(c + (feel.damping / feel.stiffness) * (turned / h)) / (inertia + alpha);
      lambda = Math.max(-most, Math.min(most, lambda));
      x[i - 1] += w[i - 1] * lambda * g0x; y[i - 1] += w[i - 1] * lambda * g0y;
      x[i] += w[i] * lambda * g1x; y[i] += w[i] * lambda * g1y;
      x[i + 1] += w[i + 1] * lambda * g2x; y[i + 1] += w[i + 1] * lambda * g2y;
    }

    for (let pass = 0; pass < 3; pass++) {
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
        x[i] -= dx * push; y[i] -= dy * push; x[j] += dx * push; y[j] += dy * push;
      }
    }

    for (let i = 0; i < BEADS; i++) this.collide(i, near, h);

    for (let i = 0; i < BEADS; i++) {
      vx[i] = (x[i] - px[i]) / h;
      vy[i] = (y[i] - py[i]) / h;
    }
  }

  private collide(i: number, near: Edge[], h: number) {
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
    const grip = hold * depth;
    const stop = Math.max(-grip, Math.min(grip, slide));
    x[i] -= -ny * stop; y[i] -= nx * stop;
  }
}
