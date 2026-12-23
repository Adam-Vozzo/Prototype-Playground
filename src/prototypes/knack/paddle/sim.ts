/**
 * Paddle: the glass is the surface of the water.
 *
 * Touching puts the blade in, lifting takes it out. There is one rule: things resist
 * the blade. Water resists a little, rock and earth resist a lot, and whatever the
 * blade pushes on pushes the canoe the other way. Strokes, rudders, braces and shoves
 * are not coded anywhere. They fall out of that rule.
 *
 * No runtime imports, so Node can run this file directly.
 */
export type Vec = readonly [number, number];

export interface PaddleLevel {
  name: string;
  /** Shown once at the start. */
  hint: string;
  /** Centre line from the bottom of the river to the top: x, y, half-width. y points down. */
  river: readonly (readonly [number, number, number])[];
  /** Speed of the water where the river is 4 units wide each side. 0 is a still pool. */
  flow: number;
  /** x, y, radius. */
  rocks: readonly (readonly [number, number, number])[];
  /** x, y, heading (0 points up the screen). */
  start: readonly [number, number, number];
  /** Lanterns to reach, in any order. */
  lanterns: readonly Vec[];
  /** A log across the river that stops the canoe but not the water. */
  boom?: readonly [number, number, number, number];
}

/** Feel. Change these first. */
export const feel = {
  /** How far the blade reaches from the middle of the canoe. */
  reach: 2.7,
  /** Water against the blade, slow and fast. */
  bladeSlow: 0.5,
  bladeFast: 0.055,
  bladeMost: 9,
  /** Rock and earth hold the blade until you pull harder than this. */
  grip: 12,
  arm: 42,
  /** Water against the hull: along it, and across it. */
  glide: [0.2, 0.035],
  slip: [1.8, 0.9],
  spin: 1.4,
  bounce: 0.25,
};

export const HULL = 1.7;
export const BEAM = 0.44;
const SUBSTEPS = 2;
export const STEP = 1 / 120;
const CELL = 0.4;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** The shape of the water and how it moves. */
export class River {
  /** Densely sampled centre line: x, y, half-width. */
  readonly line: [number, number, number][] = [];
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  private readonly cols: number;
  private readonly rows: number;
  private readonly ux: Float32Array;
  private readonly uy: Float32Array;
  readonly level: PaddleLevel;

  constructor(level: PaddleLevel) {
    this.level = level;
    const p = level.river;
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
      const steps = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.6));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const at = (k: 0 | 1 | 2) =>
          0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
        this.line.push([at(0), at(1), b[2] + (c[2] - b[2]) * t * t * (3 - 2 * t)]);
      }
    }
    this.line.push([...p[p.length - 1]] as [number, number, number]);
    // Uneven banks. The physics and the drawing share this line, so they always agree.
    this.line.forEach((q, i) => { q[2] += 0.14 * Math.sin(i * 1.3) + 0.12 * Math.sin(i * 0.57 + 1); });

    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
    for (const [x, y, w] of this.line) {
      l = Math.min(l, x - w); r = Math.max(r, x + w); t = Math.min(t, y - w); b = Math.max(b, y + w);
    }
    this.left = l - 1; this.right = r + 1; this.top = t - 1; this.bottom = b + 1;
    this.cols = Math.ceil((this.right - this.left) / CELL) + 1;
    this.rows = Math.ceil((this.bottom - this.top) / CELL) + 1;
    this.ux = new Float32Array(this.cols * this.rows);
    this.uy = new Float32Array(this.cols * this.rows);
    if (level.flow > 0) this.solve();
  }

  /** Distance to the nearest solid thing. Negative means inside it. */
  depth(x: number, y: number, boom = true): number {
    let water = -Infinity;
    for (const [cx, cy, w] of this.line) {
      const dx = x - cx, dy = y - cy;
      const far = w - Math.sqrt(dx * dx + dy * dy);
      if (far > water) water = far;
    }
    for (const [rx, ry, r] of this.level.rocks) {
      const d = Math.hypot(x - rx, y - ry) - r;
      if (d < water) water = d;
    }
    if (boom && this.level.boom) {
      const [ax, ay, bx, by] = this.level.boom;
      const dx = bx - ax, dy = by - ay;
      const u = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
      water = Math.min(water, Math.hypot(x - ax - u * dx, y - ay - u * dy) - 0.22);
    }
    return water;
  }

  /** Where a point sits on the river: side (-1 … 1), distance along it, and the way downstream. */
  private place(x: number, y: number) {
    let best = Infinity, at = 0;
    for (let i = 0; i < this.line.length; i++) {
      const dx = x - this.line[i][0], dy = y - this.line[i][1];
      const d = dx * dx + dy * dy;
      if (d < best) { best = d; at = i; }
    }
    return this.side(x, y, at);
  }

  private side(x: number, y: number, at: number) {
    const a = this.line[Math.max(0, at - 1)], b = this.line[Math.min(this.line.length - 1, at + 1)];
    const length = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    const dx = (a[0] - b[0]) / length, dy = (a[1] - b[1]) / length;
    const across = (x - this.line[at][0]) * -dy + (y - this.line[at][1]) * dx;
    return { across: across / this.line[at][2], at, dx, dy };
  }

  /**
   * Solve a stream function so the water squeezes through gaps and parts around rocks,
   * then put a slow back-current behind every rock.
   */
  private solve() {
    const { cols, rows } = this;
    const total = 8 * this.level.flow;
    const psi = new Float32Array(cols * rows);
    const deep = new Float32Array(cols * rows);
    const ends = new Float32Array(cols * rows);
    const rocks = this.level.rocks.map(([x, y, r]) => {
      const here = this.place(x, y);
      const w = this.line[here.at][2];
      const side = Math.abs(here.across) * w + r > w - 0.5 ? Math.sign(here.across) : here.across;
      return { x, y, r, value: ((side + 1) / 2) * total, dx: here.dx, dy: here.dy };
    });
    // Each point on the centre line claims the cells around it. Cells nobody claims are far inland.
    const last = this.line.length - 1;
    const nearest = new Float32Array(cols * rows).fill(Infinity);
    const claim = new Int16Array(cols * rows).fill(-1);
    deep.fill(-9);
    this.line.forEach(([x, y, w], n) => {
      const r = w + 1.5;
      for (let j = Math.max(0, Math.floor((y - r - this.top) / CELL)); j <= Math.min(rows - 1, (y + r - this.top) / CELL); j++) {
        for (let i = Math.max(0, Math.floor((x - r - this.left) / CELL)); i <= Math.min(cols - 1, (x + r - this.left) / CELL); i++) {
          const k = j * cols + i, d = Math.hypot(this.left + i * CELL - x, this.top + j * CELL - y);
          if (d < nearest[k]) { nearest[k] = d; claim[k] = n; }
          if (w - d > deep[k]) deep[k] = w - d;
        }
      }
    });
    const pool: number[] = [];
    for (let k = 0; k < claim.length; k++) {
      if (claim[k] < 0) continue;
      const x = this.left + (k % cols) * CELL, y = this.top + Math.floor(k / cols) * CELL;
      const side = this.side(x, y, claim[k]).across;
      let rock = null;
      for (const q of rocks) {
        const d = Math.hypot(x - q.x, y - q.y) - q.r;
        if (d < deep[k]) deep[k] = d;
        if (d <= 0) rock = q;
      }
      ends[k] = smooth(0, 7, claim[k]) * smooth(0, 7, last - claim[k]);
      const i = k % cols, j = Math.floor(k / cols);
      if (deep[k] > 0) {
        psi[k] = ((clamp(side, -1, 1) + 1) / 2) * total;
        if (i > 0 && j > 0 && i < cols - 1 && j < rows - 1) pool.push(k);
      } else psi[k] = rock ? rock.value : side > 0 ? total : 0;
    }
    for (let pass = 0; pass < 260; pass++) {
      for (const k of pool) psi[k] += 1.8 * ((psi[k - 1] + psi[k + 1] + psi[k - cols] + psi[k + cols]) / 4 - psi[k]);
    }
    const fastest = this.level.flow * 3.2;
    for (const k of pool) {
      let u = (psi[k + cols] - psi[k - cols]) / (2 * CELL), v = -(psi[k + 1] - psi[k - 1]) / (2 * CELL);
      const x = this.left + (k % cols) * CELL, y = this.top + Math.floor(k / cols) * CELL;
      for (const q of rocks) {
        if (q.r < 0.5) continue;
        const rx = x - q.x, ry = y - q.y;
        const s = (rx * q.dx + ry * q.dy) / q.r, n = (rx * -q.dy + ry * q.dx) / q.r;
        const shade = smooth(-0.2, 0.7, s) * (1 - smooth(3, 5.2, s)) * (1 - smooth(0.7, 1.2, Math.abs(n)));
        if (shade <= 0) continue;
        const speed = Math.min(this.level.flow * 1.3, Math.hypot(u, v) + this.level.flow * 0.5);
        const back = speed * (0.55 * n * n - 0.32), out = speed * 0.28 * n * Math.cos((Math.PI * (s - 0.8)) / 3.4);
        u += (q.dx * back - q.dy * out - u) * shade;
        v += (q.dy * back + q.dx * out - v) * shade;
      }
      const edge = 0.35 + 0.65 * smooth(0, 1, deep[k]);
      const cap = Math.min(1, fastest / (Math.hypot(u, v) || 1)) * edge * ends[k];
      this.ux[k] = u * cap;
      this.uy[k] = v * cap;
    }
  }

  /** Water velocity. */
  flow(x: number, y: number, out: [number, number]) {
    const gx = clamp((x - this.left) / CELL, 0, this.cols - 1.001), gy = clamp((y - this.top) / CELL, 0, this.rows - 1.001);
    const i = gx | 0, j = gy | 0, u = gx - i, v = gy - j, k = j * this.cols + i;
    const mix = (f: Float32Array) =>
      (f[k] * (1 - u) + f[k + 1] * u) * (1 - v) + (f[k + this.cols] * (1 - u) + f[k + this.cols + 1] * u) * v;
    out[0] = mix(this.ux);
    out[1] = mix(this.uy);
    return out;
  }
}

export type Hold = 'air' | 'water' | 'solid' | 'canoe';

export class Canoe {
  readonly river: River;
  x: number;
  y: number;
  /** Heading, clockwise from straight up the screen. */
  angle: number;
  vx = 0;
  vy = 0;
  turning = 0;
  time = 0;
  /** Times the blade has gone in. */
  strokes = 0;
  /** `pull` is the force on the blade, `px, py` its direction. */
  readonly blade = { x: 0, y: 0, hold: 'air' as Hold, pull: 0, px: 0, py: 0 };
  /** Hardest bump since it was last read. */
  knock = 0;
  readonly lit: boolean[];

  constructor(river: River) {
    this.river = river;
    [this.x, this.y, this.angle] = river.level.start;
    this.lit = river.level.lanterns.map(() => false);
  }

  get done() {
    return this.lit.every(Boolean);
  }

  /** Water speed the canoe is moving at, relative to the river around it. */
  get speed() {
    const w = this.river.flow(this.x, this.y, [0, 0]);
    return Math.hypot(this.vx - w[0], this.vy - w[1]);
  }

  private inCanoe(x: number, y: number) {
    const dx = x - this.x, dy = y - this.y, s = Math.sin(this.angle), c = Math.cos(this.angle);
    const along = dx * s - dy * c, across = dx * c + dy * s;
    return Math.abs(along) < HULL && Math.abs(across) < BEAM * (1 - 0.7 * (along / HULL) ** 2);
  }

  /** One fixed 1/120 s step. `finger` is where the glass is touched, in river units. */
  step(finger: Vec | null) {
    const h = STEP / SUBSTEPS;
    if (finger && this.blade.hold === 'air') this.strokes++;
    for (let s = 0; s < SUBSTEPS; s++) this.substep(h, finger);
    this.time += STEP;
    this.river.level.lanterns.forEach(([x, y], i) => {
      if (!this.lit[i] && Math.hypot(x - this.x, y - this.y) < 1.5) this.lit[i] = true;
    });
  }

  private substep(h: number, finger: Vec | null) {
    const { blade, river } = this;
    const water: [number, number] = [0, 0];
    let fx = 0, fy = 0, torque = 0;

    if (!finger) {
      blade.hold = 'air';
      blade.pull = 0;
    } else {
      // The hand can only reach so far from the seat.
      let tx = finger[0] - this.x, ty = finger[1] - this.y;
      const far = Math.hypot(tx, ty);
      if (far > feel.reach) { tx *= feel.reach / far; ty *= feel.reach / far; }
      tx += this.x; ty += this.y;
      if (this.inCanoe(tx, ty)) {
        blade.x = tx; blade.y = ty; blade.hold = 'canoe'; blade.pull = 0;
      } else {
        if (blade.hold === 'air' || blade.hold === 'canoe') { blade.x = tx; blade.y = ty; }
        const solid = river.depth(blade.x, blade.y) < 0;
        let dx = tx - blade.x, dy = ty - blade.y;
        if (!solid) {
          river.flow(blade.x, blade.y, water);
          blade.x += water[0] * h; blade.y += water[1] * h;
          dx -= water[0] * h; dy -= water[1] * h;
        }
        const gap = Math.hypot(dx, dy);
        let pull = 0;
        if (gap > 1e-6) {
          let move: number;
          if (solid) {
            pull = Math.min(feel.grip, feel.arm * gap);
            move = gap - pull / feel.arm;
          } else {
            // How fast the arm can drag the blade against slow + fast water resistance.
            const a = feel.bladeFast, b = feel.bladeSlow + feel.arm * h, c = -feel.arm * gap;
            const v = (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a);
            pull = Math.min(feel.bladeMost, feel.bladeSlow * v + a * v * v);
            move = pull < feel.bladeMost ? v * h : Math.max(0, gap - pull / feel.arm);
          }
          dx /= gap; dy /= gap;
          blade.x += dx * move; blade.y += dy * move;
          fx -= dx * pull; fy -= dy * pull;
          torque += (blade.x - this.x) * -dy * pull - (blade.y - this.y) * -dx * pull;
        }
        blade.hold = solid ? 'solid' : 'water';
        blade.pull = pull; blade.px = dx; blade.py = dy;
      }
    }

    // The hull feels the water at five points, so a current that differs from bow to stern turns it.
    const s = Math.sin(this.angle), c = Math.cos(this.angle);
    for (let k = -2; k <= 2; k++) {
      const rx = s * k * 0.75, ry = -c * k * 0.75;
      river.flow(this.x + rx, this.y + ry, water);
      const ux = this.vx - this.turning * ry - water[0], uy = this.vy + this.turning * rx - water[1];
      const along = ux * s - uy * c, across = ux * c + uy * s;
      const a = (-along * (feel.glide[0] + feel.glide[1] * Math.abs(along))) / 5;
      const b = (-across * (feel.slip[0] + feel.slip[1] * Math.abs(across))) / 5;
      const px = a * s + b * c, py = -a * c + b * s;
      fx += px; fy += py;
      torque += rx * py - ry * px;
    }
    this.vx += fx * h; this.vy += fy * h;
    this.turning += (torque / feel.spin) * h;
    this.x += this.vx * h; this.y += this.vy * h;
    this.angle += this.turning * h;
    this.collide();
  }

  private collide() {
    const s = Math.sin(this.angle), c = Math.cos(this.angle);
    for (let k = -2; k <= 2; k++) {
      const rx = s * k * 0.74, ry = -c * k * 0.74;
      const radius = BEAM - 0.075 * k * k;
      const x = this.x + rx, y = this.y + ry;
      const d = this.river.depth(x, y);
      if (d >= radius) continue;
      const e = 0.05;
      let nx = this.river.depth(x + e, y) - this.river.depth(x - e, y), ny = this.river.depth(x, y + e) - this.river.depth(x, y - e);
      const n = Math.hypot(nx, ny) || 1;
      nx /= n; ny /= n;
      this.x += nx * (radius - d); this.y += ny * (radius - d);
      const hit = (this.vx - this.turning * ry) * nx + (this.vy + this.turning * rx) * ny;
      if (hit >= 0) continue;
      const lever = rx * ny - ry * nx;
      const push = (-(1 + feel.bounce) * hit) / (1 + (lever * lever) / feel.spin);
      this.vx += nx * push; this.vy += ny * push;
      this.turning += (lever * push) / feel.spin;
      this.knock = Math.max(this.knock, -hit);
    }
  }
}
