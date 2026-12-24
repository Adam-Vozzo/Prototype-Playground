import type { Solid } from './buildings';
import { confine, ground, inside } from './land';
import type { Seg } from './props';
import { PLACES } from './town';

const CELL = 6, RAD = 0.3;
type Near = { solids: Solid[]; segs: Seg[]; discs: [number, number, number][] };

/** Moves the painter about and keeps them out of walls, fences and tree trunks. */
export class Walker {
  x = PLACES[0].x;
  z = PLACES[0].z;
  y = 0;
  /** Direction faced: 0 looks south (+z), turning towards east (+x). */
  face = 0;
  speed = 0;
  /** Stride length; longer when seen from the air. */
  pace = 1;
  /** Somewhere you clicked, if you're on your way there. */
  goal?: [number, number];
  private stuck = 0;
  /** What's in the way, for each stretch of town by its number, in squares. */
  private towns = new Map<number, Map<number, Near>>();

  constructor() { this.y = ground(this.x, this.z); }
  /** Puts a stretch's walls, fences and trunks in the way. */
  add(town: number, solids: Solid[], segs: Seg[], discs: [number, number, number][]) {
    const cells = new Map<number, Near>();
    this.towns.set(town, cells);
    const put = (x0: number, z0: number, x1: number, z1: number, f: (n: Near) => void) => {
      for (let i = Math.floor((x0 - 1) / CELL); i <= Math.floor((x1 + 1) / CELL); i++)
        for (let j = Math.floor((z0 - 1) / CELL); j <= Math.floor((z1 + 1) / CELL); j++) {
          const k = i * 1000 + j;
          let n = cells.get(k);
          if (!n) cells.set(k, (n = { solids: [], segs: [], discs: [] }));
          f(n);
        }
    };
    for (const s of solids) {
      const xs = s.p.map((p) => p[0]), zs = s.p.map((p) => p[1]);
      put(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), (n) => n.solids.push(s));
    }
    for (const s of segs) put(Math.min(s[0], s[2]), Math.min(s[1], s[3]), Math.max(s[0], s[2]), Math.max(s[1], s[3]), (n) => n.segs.push(s));
    for (const d of discs) put(d[0] - d[2], d[1] - d[2], d[0] + d[2], d[1] + d[2], (n) => n.discs.push(d));
  }
  drop(town: number) { this.towns.delete(town); }
  private near(x: number, z: number) {
    const k = Math.floor(x / CELL) * 1000 + Math.floor(z / CELL), out: Near[] = [];
    for (const cells of this.towns.values()) { const n = cells.get(k); if (n) out.push(n); }
    return out;
  }

  /** Pushes a point out of whatever it's in. */
  settle(x: number, z: number, r = RAD): [number, number] {
    for (let pass = 0; pass < 3; pass++) {
      const about = this.near(x, z);
      if (!about.length) break;
      const from = (cx: number, cz: number, need: number, flip = 1) => {
        const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
        if ((flip > 0 && d >= need) || d < 1e-5) return;
        const k = flip > 0 ? need / d : -need / d;
        x = cx + dx * k;
        z = cz + dz * k;
      };
      for (const n of about) for (const s of n.solids) {
        if (s.under !== undefined) continue;
        let best = Infinity, bx = 0, bz = 0;
        for (let i = 0; i < s.p.length; i++) {
          const [px, pz] = closest(x, z, ...s.p[i], ...s.p[(i + 1) % s.p.length]), d = Math.hypot(x - px, z - pz);
          if (d < best) { best = d; bx = px; bz = pz; }
        }
        if (inside(s.p, x, z)) from(bx, bz, r, -1);
        else if (best < r) from(bx, bz, r);
      }
      for (const n of about) for (const s of n.segs) from(...closest(x, z, ...s), r);
      for (const n of about) for (const [dx, dz, dr] of n.discs) from(dx, dz, dr + r);
    }
    return confine(x, z);
  }

  /** How deep a spot is in something solid. Between two houses that nearly touch, `settle` has nowhere to put you, and this is what's left over. */
  deep(x: number, z: number, r = RAD) {
    let most = 0;
    for (const n of this.near(x, z)) {
      for (const s of n.solids) {
        if (s.under !== undefined) continue;
        let best = Infinity;
        for (let i = 0; i < s.p.length; i++) { const [px, pz] = closest(x, z, ...s.p[i], ...s.p[(i + 1) % s.p.length]); best = Math.min(best, Math.hypot(x - px, z - pz)); }
        most = Math.max(most, inside(s.p, x, z) ? r + best : r - best);
      }
      for (const s of n.segs) { const [px, pz] = closest(x, z, ...s); most = Math.max(most, r - Math.hypot(x - px, z - pz)); }
    }
    return most;
  }

  jump(x: number, z: number, face: number) {
    [this.x, this.z] = this.settle(x, z);
    this.y = ground(this.x, this.z);
    this.face = face;
    this.goal = undefined;
    this.speed = 0;
  }

  /** mx, mz: where you want to go, length 0..1. */
  update(dt: number, mx: number, mz: number, run: boolean) {
    let want = Math.min(1, Math.hypot(mx, mz));
    if (want > 0.05) this.goal = undefined;
    else if (this.goal) {
      mx = this.goal[0] - this.x;
      mz = this.goal[1] - this.z;
      const d = Math.hypot(mx, mz);
      want = d > 0.25 ? Math.min(1, d) : 0;
      if (!want) this.goal = undefined;
    }
    const top = (run ? 6.4 : 3.1) * this.pace;
    if (want > 0.05) {
      const l = Math.hypot(mx, mz), aim = Math.atan2(mx, mz);
      let q = aim - this.face;
      q = Math.atan2(Math.sin(q), Math.cos(q));
      this.face += q * Math.min(1, dt * 11);
      this.speed += (top * want - this.speed) * Math.min(1, dt * 8);
      const step = this.speed * dt, n = Math.max(1, Math.ceil(step / 0.2)), ox = this.x, oz = this.z;
      for (let i = 0; i < n; i++) {
        const [a, b] = this.settle(this.x + (mx / l) * (step / n), this.z + (mz / l) * (step / n)), d = this.deep(a, b);
        // Never into a crack: a step has to end somewhere there's room, or at least more than there was.
        if (d > 0.1 && d > this.deep(this.x, this.z)) break;
        this.x = a; this.z = b;
      }
      const moved = Math.hypot(this.x - ox, this.z - oz);
      this.stuck = moved < step * 0.3 ? this.stuck + dt : 0;
      if (this.goal && this.stuck > 0.35) this.goal = undefined;
      if (moved < step * 0.5) this.speed *= 0.86;
    } else this.speed += (0 - this.speed) * Math.min(1, dt * 12);
    const g = ground(this.x, this.z);
    this.y += (g - this.y) * Math.min(1, dt * 18);
  }

  /** How far a sightline runs from a point before it meets a building, up to `len`. */
  sight(x: number, y: number, z: number, dx: number, dy: number, dz: number, len: number): number {
    for (let t = 0.12; t < len; t += 0.12) {
      const px = x + dx * t, py = y + dy * t, pz = z + dz * t;
      if (py < ground(px, pz) + 0.35) return t - 0.12;
      for (const n of this.near(px, pz)) for (const s of n.solids) {
        const [lo, hi] = s.under === undefined ? [-Infinity, s.top + (s.top > y + 1 ? 0.9 : 0.15)] : [s.under - 0.25, s.top + 0.3];
        if (py > lo && py < hi && inside(s.p, px, pz)) return Math.max(0.05, t - 0.42);
      }
    }
    return len;
  }
}

function closest(x: number, z: number, ax: number, az: number, bx: number, bz: number): [number, number] {
  const ux = bx - ax, uz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1)));
  return [ax + ux * t, az + uz * t];
}
