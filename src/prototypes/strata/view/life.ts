// Everything that moves by itself: strung things, vines, fans, smoke, sparks, drips and insects.
// Drawn on the CPU into one view-sized layer about 15 times a second, with a depth so scenery hides it.
// Positions are pure functions of time, so a loop can be exported exactly.
import type { Item } from '../engine/plan.ts';
import { pieceExtras, type Light, type Mover } from '../engine/pieces.ts';
import { hash, unit } from '../engine/rng.ts';
import { A, B, GLOW, SHADE } from '../engine/vox.ts';
import { CELL as C, GH, GW, type Recipe, type Strung } from '../engine/world.ts';
import type { Renderer } from './renderer.ts';
import { FOAM, Wild } from './wild.ts';

const tone = (t: number, slot = 0, q = 0) => t | (slot << 2) | (Math.max(0, Math.min(15, q | 0)) << 4);

interface Drip {
  x: number;
  y: number;
  z: number;
  fall: number;
  period: number;
  phase: number;
  splash: boolean;
}

export class Life {
  strung: Strung[] = [];
  movers: Mover[] = [];
  steady: Light[] = [];
  lights: Light[] = [];
  drips: Drip[] = [];
  readonly wild = new Wild();
  /** A strung thing still being dragged out. */
  extra: Strung | null = null;
  /** When each strung thing was hung by hand, so it can swing and settle. */
  born = new Map<number, number>();
  /** Drips that have already made their ring. */
  private wet = new Set<Drip>();
  private buf = new Uint8Array(0);
  private view: Renderer;
  private w = 0;
  private h = 0;

  constructor(view: Renderer) {
    this.view = view;
  }

  load(items: readonly Item[], r: Recipe): void {
    this.strung = items.flatMap((i) => (i.strung ? [{ ...i.strung, id: i.id }] : []));
    this.movers = [];
    this.steady = [];
    for (const i of items) {
      if (!i.piece) continue;
      const e = pieceExtras(i.piece);
      if (e.lights) this.steady.push(...e.lights);
      if (e.movers) this.movers.push(...e.movers);
    }
    this.wild.load(items, r);
    this.drips = [];
    this.wet.clear();
    const wet = r.mood.wet;
    for (let band = 0; band < 3; band++)
      for (let cy = 1; cy < GH - 4; cy++)
        for (let cx = 0; cx < GW; cx++) {
          const i = cy * GW + cx;
          if (!r.mass[band][i] || r.mass[band][i + GW]) continue;
          const u = unit(hash(cx, cy, band, 808));
          if (u > wet * 0.12) continue;
          let d = 1;
          while (cy + d < GH && !r.mass[band][i + d * GW]) d++;
          const y = (cy + 1) * C;
          const floor = Math.min((cy + d) * C, r.mood.water ? 540 - r.mood.water : 9999);
          this.drips.push({ x: cx * C + 5, y, z: band * 10 + 3, fall: floor - y, period: 2.6 + unit(cx, cy, 5) * 6, phase: unit(cx, cy, 6) * 9, splash: floor < 540 });
        }
  }

  private dot = (x: number, y: number, z: number, a: number, shade = 0) => this.put(x, y, z, a, shade);
  private put(x: number, y: number, z: number, a: number, shade = 0): void {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    const d = z + 1;
    if (this.buf[i + 2] && this.buf[i + 2] <= d) return;
    this.buf[i] = a;
    this.buf[i + 1] = shade;
    this.buf[i + 2] = d;
  }

  /** Draw one step. Returns the lights as they are now, flicker included. */
  draw(t: number, wind: number, night: number, bare = false): Light[] {
    const { view } = this;
    if (this.w !== view.vw || this.h !== view.vh) {
      this.w = view.vw;
      this.h = view.vh;
      this.buf = new Uint8Array(this.w * this.h * 4);
    } else this.buf.fill(0);
    this.lights = [];
    for (const s of this.strung) this.string(s, t, wind);
    if (this.extra) this.string(this.extra, t, wind);
    for (const m of this.movers) this.mover(m, t, wind);
    for (const d of this.drips) this.drip(d, t);
    for (const l of this.steady) this.lights.push({ ...l, power: l.power * this.flick(l, t) });
    if (!bare) {
      this.insects(t, night);
      this.wild.draw(view, this.dot, t, wind, night, this.strung, (s, u) => this.along(s, u, t, wind), this.lights);
    }
    view.strands(this.buf);
    return this.lights;
  }

  private flick(l: Light, t: number): number {
    if (!l.flicker) return 1;
    const k = Math.floor(t * 9);
    const slow = 0.5 + 0.5 * Math.sin(t * 1.7 + l.v) * Math.sin(t * 0.73 + l.v * 1.3);
    const bad = l.flicker > 0.6 && unit(k, l.v) < 0.16 ? 0.25 : 1;
    return (1 - l.flicker * 0.4 * slow * unit(k, l.v, 3)) * bad;
  }

  private sway(s: Strung, t: number, wind: number): number {
    const born = this.born.get(s.id);
    const age = born === undefined ? 99 : t - born;
    const settle = age < 6 ? Math.cos(age * 5.2) * Math.exp(-age * 0.9) * 0.42 : 0;
    const p = (s.v % 628) / 100;
    return (Math.sin(t * 1.05 + p + s.x0 * 0.02) * 0.6 + Math.sin(t * 0.41 + p * 2.3) * 0.4) * wind + settle;
  }

  /** Where a point along a hung wire is right now, in view pixels. */
  private along(s: Strung, u: number, t: number, wind: number): [number, number] {
    const k = this.sway(s, t, wind);
    const a = this.view.project(s.x0, s.y0, s.z0);
    const b = this.view.project(s.x1, s.y1, s.z1);
    const arc = 4 * u * (1 - u);
    return [a[0] + (b[0] - a[0]) * u + arc * k * s.sag * 0.1, a[1] + (b[1] - a[1]) * u + arc * s.sag * (1 + k * 0.05)];
  }

  private string(s: Strung, t: number, wind: number): void {
    const { view } = this;
    const free = s.sag < 0;
    const k = this.sway(s, t, wind);
    const z0 = s.z0;
    const z1 = s.z1;
    const a = view.project(s.x0, s.y0, z0);
    const b = view.project(s.x1, s.y1, z1);
    const len = Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1]));
    const reach = len * 0.5 + 40;
    if (Math.max(a[0], b[0]) < -reach || Math.min(a[0], b[0]) > this.w + reach || Math.min(a[1], b[1]) > this.h + 20) return;
    const n = Math.ceil(len * (free || !s.sag ? 1 : 1.25));
    const swing = free ? len * 0.16 * k : s.sag ? 0 : 0;
    const at = (u: number): [number, number, number] => {
      if (free) return [a[0] + swing * u ** 1.6 + Math.sin(t * 1.9 + u * 5 + s.v) * wind * 1.1 * u, a[1] + len * u - Math.abs(swing) * u * u * 0.2, z0];
      const arc = 4 * u * (1 - u);
      return [a[0] + (b[0] - a[0]) * u + (s.sag > 0 ? arc * k * s.sag * 0.1 : 0), a[1] + (b[1] - a[1]) * u + arc * s.sag * (1 + k * 0.05), z0 + (z1 - z0) * u];
    };
    let px = NaN;
    let py = NaN;
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const [x, y, zz] = at(u);
      const z = Math.round(zz);
      const steep = i ? Math.abs(y - py) > Math.abs(x - px) : free || Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]);
      px = x;
      py = y;
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      switch (s.kind) {
        case 'wire':
          this.put(ix, iy, z, tone(1));
          if (i % 23 === s.v % 23 && u > 0.08 && u < 0.92) this.put(ix, iy + 1, z, tone(1));
          break;
        case 'bundle': {
          for (let q = 0; q < 3; q++) {
            const o = q ? Math.round((q === 1 ? 1 : -1) * (1 + 1.6 * Math.sin(u * Math.PI))) : 0;
            this.put(steep ? ix + o : ix, steep ? iy : iy + o, z + q, tone(q === 0 ? 3 : 1));
          }
          if (i % 19 < 2) for (let o = -2; o <= 2; o++) this.put(steep ? ix + o : ix, steep ? iy : iy + o, z - 1, tone(2));
          break;
        }
        case 'hose':
          for (let o = -1; o <= 1; o++) this.put(steep ? ix + o : ix, steep ? iy : iy + o, z, tone(o < 0 ? 3 : o ? 1 : 2), SHADE.rust);
          if (i % 5 === 0) this.put(ix, iy, z - 1, tone(1), SHADE.rust);
          break;
        case 'chain': {
          const link = i % 6;
          if (link < 4) {
            this.put(steep ? ix - 1 : ix, steep ? iy : iy - 1, z, tone(3), SHADE.rust);
            this.put(steep ? ix + 1 : ix, steep ? iy : iy + 1, z, tone(1), SHADE.rust);
            if (link === 0) this.put(ix, iy, z, tone(2), SHADE.rust);
          } else this.put(ix, iy, z, tone(2), SHADE.rust);
          break;
        }
        case 'vine': {
          this.put(ix, iy, z, tone(2, A, 3));
          const e = i % 5;
          if (i > 3 && e < 3) {
            const side = ((i / 5) | 0) & 1 ? 1 : -1;
            const g = 4 + (free ? u : 0.5) * 10 + (s.v % 3);
            this.put(ix + side * (1 + (e === 1 ? 1 : 0)), iy + (e === 2 ? 1 : 0), z, tone(e === 0 ? 3 : 2, A, g));
            if (e === 1) this.put(ix + side, iy, z, tone(3, A, g));
            if (e === 1 && s.v % 5 === 0 && i % 35 === 6) this.put(ix + side * 2, iy + 1, z, tone(3, B, 13));
          }
          break;
        }
        case 'cloth': {
          if (free) break;
          this.put(ix, iy, z, tone(1));
          break;
        }
        default:
          this.put(ix, iy, z, tone(1));
      }
    }
    if (s.kind === 'cloth') this.cloth(s, at, len, t, wind, k);
    if (s.kind === 'cord') {
      const [x, y, z] = at(1);
      const on = s.v % 7 !== 0;
      for (let j = 0; j < 7; j++)
        for (let i = -3; i <= 3; i++) {
          if (j < 2 && Math.abs(i) > j + 1) continue;
          if (j === 6 && Math.abs(i) > 2) continue;
          const shell = j < 3;
          if (!shell && Math.abs(i) > 2) continue;
          this.put(x + i, y + j - 1, z, shell ? tone(i < 0 ? 3 : 1, 0) : on ? tone(2, GLOW, 15) : tone(1));
        }
      if (on) {
        const [wx, wy] = view.unproject(x, y + 3, z);
        const l: Light = { x: wx, y: wy, z, r: 58, power: 0.85, flicker: s.v % 5 === 0 ? 0.9 : 0.15, v: s.v % 999 };
        this.lights.push({ ...l, power: l.power * this.flick(l, t) });
      }
    }
  }

  /** A torn banner, folded by the wind column by column. */
  private cloth(s: Strung, at: (u: number) => [number, number, number], len: number, t: number, wind: number, k: number): void {
    const free = s.sag < 0;
    const [x0, y0, z] = at(free ? 0 : 0.5);
    const w = free ? 9 + (s.v % 9) : Math.min(26, len * 0.4);
    const h = free ? Math.min(len, 60) : 14 + (s.v % 22);
    for (let i = 0; i < w; i++) {
      const tear = h * (0.72 + 0.28 * unit(s.v, i >>> 1, 4)) - (unit(s.v, i, 9) < 0.12 ? h * 0.35 : 0);
      for (let j = 0; j < tear; j++) {
        const u = j / h;
        const wave = Math.sin(i * 0.55 + t * 1.6 + s.v + u * 2.2) * wind;
        const x = x0 - w / 2 + i + (k * h * 0.12 + wave * 1.2) * u;
        const fold = Math.sin(i * 0.55 + t * 1.6 + s.v + u * 2.2 + 0.9);
        const stripe = j > h * 0.62 && j < h * 0.74;
        this.put(x, y0 + j, z, tone(fold > 0.45 ? 3 : fold < -0.4 ? 1 : 2, stripe ? B : 0, stripe ? 7 : 0), stripe ? 0 : SHADE.deep);
      }
    }
  }

  private mover(m: Mover, t: number, wind: number): void {
    const [cx, cy] = this.view.project(m.x, m.y, m.z);
    if (cx < -80 || cy < -160 || cx > this.w + 80 || cy > this.h + 160) return;
    if (m.kind === 'fan') {
      const turn = t * (0.5 + (m.v % 5) * 0.12);
      const n = 3 + (m.v % 3);
      for (let y = -m.r; y <= m.r; y++)
        for (let x = -m.r; x <= m.r; x++) {
          const d = Math.hypot(x, y);
          if (d > m.r) continue;
          if (d < 3) {
            this.put(cx + x, cy + y, m.z - 1, tone(x + y < 0 ? 3 : 1));
            continue;
          }
          const a = (((Math.atan2(y, x) + turn + d * 0.03) / (Math.PI * 2)) * n + 99) % 1;
          if (a < 0.42) this.put(cx + x, cy + y, m.z, tone(a < 0.08 ? 3 : a > 0.34 ? 1 : 2), SHADE.rust);
        }
      return;
    }
    if (m.kind === 'spark') {
      for (let i = 0; i < 7; i++) {
        const p = (t * (0.22 + unit(m.v, i) * 0.2) + unit(m.v, i, 2)) % 1;
        const x = cx + Math.sin(p * 7 + i) * 6 * p + (unit(m.v, i, 3) - 0.5) * 16 + p * p * 22 * wind;
        if (p < 0.8 + unit(m.v, i, 5) * 0.2) this.put(x, cy - p * m.r * 4, m.z, tone(2, GLOW, 15 - p * 9));
      }
      return;
    }
    // Smoke: stippled puffs that grow, lean with the wind and thin out.
    for (let i = 0; i < 11; i++) {
      const p = (t * 0.045 + i / 11 + unit(m.v, 1)) % 1;
      const r = 3 + p * (7 + m.r * 0.9);
      const x = cx + (p * p * 70 + p * 12) * (0.4 + wind) + Math.sin(p * 9 + m.v) * 5 * p;
      const y = cy - p * 105;
      const thin = 0.86 - p * 0.95;
      for (let j = -r; j <= r; j++)
        for (let k = -r; k <= r; k++) {
          if (k * k + j * j > r * r) continue;
          const X = Math.floor(x + k);
          const Y = Math.floor(y + j);
          const b = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(Y & 3) * 4 + (X & 3)] / 16;
          if (b < thin) this.put(X, Y, 28, tone(k + j < -r * 0.3 ? 3 : k + j > r * 0.5 ? 1 : 2), SHADE.pale);
        }
    }
  }

  private drip(d: Drip, t: number): void {
    const p = ((t + d.phase) % d.period);
    const fallT = Math.sqrt(d.fall / 260);
    if (p < 0.5) {
      const [x, y] = this.view.project(d.x, d.y, d.z);
      this.put(x, y + (p > 0.25 ? 1 : 0), d.z, tone(3), FOAM);
      return;
    }
    const f = p - 0.5;
    if (f < fallT) {
      const [x, y] = this.view.project(d.x, d.y + 260 * f * f, d.z);
      this.put(x, y, d.z, tone(3), FOAM);
      this.put(x, y - 1, d.z, tone(3), FOAM);
      this.wet.delete(d);
    } else if (d.splash && f < fallT + 0.22) {
      if (this.wild.water && Math.abs(d.y + d.fall - this.wild.water) < 1 && !this.wet.has(d)) {
        this.wet.add(d);
        this.wild.ring(d.x, d.z, t, 7);
        const [x, y] = this.view.project(d.x, d.y + d.fall, d.z);
        if (x > 0 && x < this.w && y < this.h) this.wild.hear('drip', (x / this.w) * 2 - 1, Math.floor(d.x));
      }
      const [x, y] = this.view.project(d.x, d.y + d.fall, d.z);
      const e = f - fallT > 0.1 ? 2 : 1;
      this.put(x - e, y - e, d.z, tone(3), FOAM);
      this.put(x + e, y - e, d.z, tone(3), FOAM);
    }
  }

  private insects(t: number, night: number): void {
    for (const l of this.lights.slice(0, 8)) {
      if (l.r > 70) continue;
      for (let i = 0; i < 3; i++) {
        const a = t * (1.6 + i * 0.7) + l.v + i * 2;
        const [x, y] = this.view.project(l.x + Math.sin(a) * (9 + i * 3) + Math.sin(a * 2.7) * 4, l.y + Math.cos(a * 1.3) * (7 + i * 2), l.z);
        this.put(x, y, Math.max(0, l.z - 1), tone(1));
      }
    }
    const n = Math.round(5 + night * 14);
    for (let i = 0; i < n; i++) {
      const hx = unit(i, 71) * GW * C;
      const hy = (0.4 + unit(i, 72) * 0.5) * GH * C;
      const z = 2 + ((unit(i, 73) * 24) | 0);
      const x = hx + Math.sin(t * 0.31 + i * 9) * 34 + Math.sin(t * 1.7 + i) * 5;
      const y = hy + Math.cos(t * 0.23 + i * 5) * 22 + Math.sin(t * 2.1 + i * 3) * 3;
      const [px, py] = this.view.project(x, y, z);
      const blink = night > 0.4 ? Math.sin(t * 0.9 + i * 7) > 0.1 : (((t * 15) | 0) + i) % 3 > 0;
      if (blink) this.put(px, py, z, night > 0.4 ? tone(2, GLOW, 14) : tone(1));
    }
  }
}
