/**
 * Moves the cat's body: blends between resting poses one paw at a time, and walks along a path
 * with every paw planted on the floor until it's that paw's turn to swing.
 */
import type { CatData } from './data';
import { groundAt } from './ground.ts';
import { BALL, FOOT, LEG, LEGS, POS, POSE_SIZE, ROT, SCAP, TOE, flattenPose, type Pose } from './rig.ts';

export type PoseName = 'stand' | 'sit' | 'loaf' | 'sphinx' | 'side';
export const POSES: PoseName[] = ['stand', 'sit', 'loaf', 'sphinx', 'side'];

/** Which poses a cat can move between directly. */
const NEXT: Record<PoseName, PoseName[]> = {
  stand: ['sit', 'loaf', 'sphinx'],
  sit: ['stand', 'sphinx', 'loaf'],
  loaf: ['stand', 'sphinx', 'sit'],
  sphinx: ['stand', 'sit', 'loaf', 'side'],
  side: ['sphinx'],
};

const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export interface Way {
  x: number;
  z: number;
}

/** A smooth curve through points, measured by length. */
export class Path {
  readonly length: number;
  private p: number[] = []; // x, z, distance

  constructor(points: Way[], step = 2) {
    const at = (i: number) => points[Math.min(points.length - 1, Math.max(0, i))];
    let d = 0;
    for (let i = 0; i < points.length - 1; i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2);
      const n = Math.max(2, Math.ceil(Math.hypot(c.x - b.x, c.z - b.z) / step));
      for (let k = i ? 1 : 0; k <= n; k++) {
        // centripetal-ish Catmull–Rom keeps tight turns round instead of loopy
        const t = k / n, t2 = t * t, t3 = t2 * t;
        const f = (p0: number, p1: number, p2: number, p3: number) =>
          0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (3 * p1 - p0 - 3 * p2 + p3) * t3);
        const x = f(a.x, b.x, c.x, e.x), z = f(a.z, b.z, c.z, e.z), l = this.p.length;
        if (l) d += Math.hypot(x - this.p[l - 3], z - this.p[l - 2]);
        this.p.push(x, z, d);
      }
    }
    this.length = d;
  }

  /** Position and heading at a distance along; runs straight on past either end. */
  at(s: number) {
    const { p } = this;
    const n = p.length / 3;
    let lo = 0, hi = n - 2;
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1;
      if (p[m * 3 + 2] <= s) lo = m;
      else hi = m - 1;
    }
    const o = lo * 3, len = p[o + 5] - p[o + 2] || 1e-6;
    const t = (s - p[o + 2]) / len, dx = (p[o + 3] - p[o]) / len, dz = (p[o + 4] - p[o + 1]) / len;
    return { x: p[o] + dx * t * len, z: p[o + 1] + dz * t * len, a: Math.atan2(dx, dz) };
  }
}

const CHEST = 5.8, HIP = -10.4;
const REACH = CHEST - HIP;
/** Phase at which each leg starts its step. */
const WALK = [0.25, 0.75, 0, 0.5];
/** Diagonal pairs together, numbered so each leg shifts as little as possible from its walk. */
const TROT = [0.375, 0.875, -0.125, 0.375];

export class Body {
  /** Where the cat is in the room and which way it faces (radians, 0 = towards +Z). */
  x = 0;
  z = 0;
  heading = 0;
  size = 1;
  /** The finished pose for this frame, before the brain layers its reactions on top. */
  readonly pose: Pose = new Float32Array(POSE_SIZE);
  /** How much of each baked pose's skin correction applies. */
  readonly mix: Record<PoseName, number> = { stand: 0, sit: 1, loaf: 0, sphinx: 0, side: 0 };
  /** Spine bend while turning: hips, chest (radians). */
  bend = { hip: 0, chest: 0 };
  speed = 0;
  /** Cycles through one stride. */
  phase = 0;
  /** Called as each paw lands. */
  onStep?: (speed: number) => void;

  private lib: Record<PoseName, Pose>;
  private from: Pose = new Float32Array(POSE_SIZE);
  private fromMix: Record<PoseName, number> = { ...this.mix };
  private queue: PoseName[] = [];
  private t = 1;
  private dur = 1;
  private to: PoseName = 'sit';
  private walk: { path: Path; s: number; cruise: number; stop: boolean; done?: () => void } | null = null;
  private feet = [0, 1, 2, 3].map(() => ({ x: 0, z: 0, fx: 0, fz: 0, swing: false }));

  constructor(data: CatData) {
    this.lib = Object.fromEntries(POSES.map((n) => [n, flattenPose(data.poses[n])])) as Record<PoseName, Pose>;
    this.set('sit');
  }

  /** The pose the cat is in, or on its way to. */
  get goal(): PoseName {
    return this.queue.length ? this.queue[this.queue.length - 1] : this.to;
  }
  get settled() {
    return this.t >= 1 && !this.queue.length && !this.walk;
  }
  get walking() {
    return !!this.walk;
  }
  /** 0…1 through the current change of pose. */
  get progress() {
    return this.t;
  }

  set(name: PoseName) {
    this.pose.set(this.lib[name]);
    for (const n of POSES) this.mix[n] = n === name ? 1 : 0;
    this.to = name;
    this.t = 1;
    this.queue = [];
    this.walk = null;
  }

  /** Change pose, by way of whatever poses lie between. */
  go(name: PoseName, pace = 1) {
    if (this.walk || name === this.goal) return;
    const route = shortest(this.t < 1 ? this.to : this.goal, name);
    this.queue = route;
    this.pace = pace;
    if (this.t >= 1) this.next();
  }
  private pace = 1;

  private next() {
    const n = this.queue.shift();
    if (!n) return;
    this.from.set(this.pose);
    this.fromMix = { ...this.mix };
    const big = n === 'side' || this.to === 'side' ? 1.5 : n === 'stand' || this.to === 'stand' ? 0.95 : 1.15;
    this.to = n;
    this.dur = big / this.pace;
    this.t = 0;
  }

  /** Set off along a path. The cat must be standing (see `ready`). */
  follow(path: Path, cruise: number, stop: boolean, done?: () => void) {
    this.walk = { path, s: 0, cruise, stop, done };
    this.phase = 0;
    this.queue = [];
    this.t = 1;
    this.to = 'stand';
    this.fromMix = { ...this.mix };
    const c = Math.cos(this.heading), s = Math.sin(this.heading);
    this.feet.forEach((f, i) => {
      const o = LEGS + i * LEG, x = this.pose[o] * this.size, z = this.pose[o + 2] * this.size;
      f.x = f.fx = this.x + x * c + z * s;
      f.z = f.fz = this.z - x * s + z * c;
      f.swing = false;
    });
  }
  /** Drop the cat somewhere out of sight, standing. */
  place(x: number, z: number, heading: number) {
    this.set('stand');
    this.x = x;
    this.z = z;
    this.heading = heading;
    this.bend.hip = this.bend.chest = this.speed = 0;
  }
  get travelled() {
    return this.walk ? this.walk.s / this.walk.path.length : 1;
  }

  update(dt: number) {
    if (this.walk) return this.stride(dt);
    this.speed = 0;
    const ease = 1 - Math.exp(-dt * 7);
    this.bend.hip -= this.bend.hip * ease;
    this.bend.chest -= this.bend.chest * ease;
    if (this.t >= 1) return;
    this.t = Math.min(1, this.t + dt / this.dur);
    const { t, from, pose } = this, goal = this.lib[this.to], k = smooth(t);
    for (let i = 0; i < LEGS; i++) pose[i] = lerp(from[i], goal[i], k);
    for (const n of POSES) this.mix[n] = lerp(this.fromMix[n], n === this.to ? 1 : 0, k);
    // paws move one after another, lifting only if they have somewhere to go
    for (let l = 0; l < 4; l++) {
      const o = LEGS + l * LEG;
      const start = [0.06, 0.26, 0, 0.18][l];
      const u = smooth((t - start) / 0.62);
      for (let i = 0; i < LEG; i++) pose[o + i] = lerp(from[o + i], goal[o + i], u);
      const far = Math.hypot(goal[o] - from[o], goal[o + 2] - from[o + 2]);
      if (far > 0.8) pose[o + 1] += Math.sin(Math.PI * u) * Math.min(2.6, far * 0.32);
    }
    if (t >= 1) this.next();
  }

  private stride(dt: number) {
    const w = this.walk!, { path, stop } = w, { size, pose, feet } = this, stand = this.lib.stand;
    const left = path.length - w.s;
    const want = stop ? Math.min(w.cruise, Math.sqrt(2 * 95 * Math.max(0, left)) + 4) : w.cruise;
    this.speed += Math.max(-420 * dt, Math.min(170 * dt, want - this.speed));
    const ds = Math.min(this.speed * dt, left);
    w.s += ds;
    const run = smooth((this.speed / size - 75) / 70);
    const bolt = Math.max(0, this.speed / size - 145);
    const cycle = (lerp(24, 44, run) + bolt * 0.26) * size * lerp(0.62, 1, Math.min(1, this.speed / 45));
    const duty = lerp(0.66, 0.46, run) - Math.min(0.1, bolt * 0.0012);
    const was = this.phase;
    this.phase += ds / cycle;

    const chest = path.at(w.s), hip = path.at(w.s - REACH * size);
    const a = Math.atan2(chest.x - hip.x, chest.z - hip.z);
    this.heading = a;
    this.x = chest.x - Math.sin(a) * CHEST * size;
    this.z = chest.z - Math.cos(a) * CHEST * size;
    this.bend.chest = turn(chest.a - a);
    this.bend.hip = turn(hip.a - a);

    const k = 1 - Math.exp(-dt * 9), c = Math.cos(a), s = Math.sin(a);
    for (let i = 0; i < LEGS; i++) pose[i] = lerp(pose[i], stand[i], k);
    for (const n of POSES) this.mix[n] = lerp(this.mix[n], n === 'stand' ? 1 : 0, k);
    const beat = this.phase * Math.PI * 2;
    pose[POS + 1] = lerp(pose[POS + 1], stand[POS + 1] - 0.5 - run * 0.8 + Math.cos(beat * 2) * lerp(0.25, 0.75, run), k);
    pose[ROT + 2] = Math.sin(beat) * lerp(2.2, 1.2, run);
    pose[ROT] = Math.cos(beat * 2 + 0.6) * lerp(0.6, 1.8, run);

    for (let i = 0; i < 4; i++) {
      const f = feet[i], o = LEGS + i * LEG, front = i < 2;
      const off = lerp(WALK[i], TROT[i], run);
      const ph = frac(this.phase - off), swing = ph > duty;
      const hx = stand[o] * lerp(0.86, 0.72, run), hz = stand[o + 2] - (front ? CHEST : HIP);
      let y = stand[o + 1], u = 0;
      if (swing) {
        u = (ph - duty) / (1 - duty);
        if (!f.swing) { f.swing = true; f.fx = f.x; f.fz = f.z; }
        // aim for where the body will be halfway through the next stance
        const ahead = cycle * ((1 - duty) * (1 - u) + duty * 0.5);
        const p = path.at(Math.min(w.s + ahead, stop ? path.length : 1e9) - (front ? 0 : REACH * size));
        const tx = p.x + (Math.cos(p.a) * hx + Math.sin(p.a) * hz) * size, tz = p.z + (-Math.sin(p.a) * hx + Math.cos(p.a) * hz) * size;
        const e = smooth(u);
        f.x = lerp(f.fx, tx, e);
        f.z = lerp(f.fz, tz, e);
        y += Math.sin(Math.PI * Math.min(1, u * 1.08)) * lerp(front ? 2.6 : 2.0, front ? 4.6 : 3.8, run);
      } else if (f.swing) {
        f.swing = false;
        if (was !== this.phase) this.onStep?.(this.speed);
      }
      const dx = (f.x - this.x) / size, dz = (f.z - this.z) / size;
      pose[o + BALL] = dx * c - dz * s;
      pose[o + BALL + 1] = y + (groundAt(f.x, f.z) - groundAt(this.x, this.z)) / size;
      pose[o + BALL + 2] = dx * s + dz * c;
      // wrist and ankle roll over the toes, then fold through the swing
      const roll = swing ? Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.12)) * (front ? 62 : 34) : smooth((ph / duty - 0.55) / 0.45) * (front ? 22 : 20);
      const fold = 1 - Math.exp(-dt * 30);
      pose[o + FOOT] = lerp(pose[o + FOOT], stand[o + FOOT] + roll, fold);
      pose[o + TOE] = lerp(pose[o + TOE], stand[o + TOE] + (swing ? roll * 1.15 : 0), fold);
      if (front) pose[o + SCAP] = stand[o + SCAP] + (pose[o + 2] - stand[o + 2]) * -1.4;
    }
    if (left - ds <= 0.02) {
      this.walk = null;
      // gather the paws under the body
      this.to = 'sit';
      this.queue = ['stand'];
      this.next();
      this.dur = 0.55;
      w.done?.();
    }
  }
}

const frac = (x: number) => x - Math.floor(x);
export const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function shortest(a: PoseName, b: PoseName): PoseName[] {
  const seen = new Map<PoseName, PoseName | null>([[a, null]]);
  const q = [a];
  while (q.length) {
    const n = q.shift()!;
    if (n === b) break;
    for (const m of NEXT[n]) if (!seen.has(m)) { seen.set(m, n); q.push(m); }
  }
  const out: PoseName[] = [];
  for (let n: PoseName | null | undefined = b; n && n !== a; n = seen.get(n)) out.unshift(n);
  return out;
}
