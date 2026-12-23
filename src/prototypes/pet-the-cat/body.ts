/**
 * Moves the cat's body: blends between resting poses one paw at a time, and walks along a path
 * with every paw planted on the floor until it's that paw's turn to swing.
 */
import type { CatData } from './data';
import { groundAt } from './ground.ts';
import { BALL, FOOT, JAW, LEG, LEGS, POS, POSE_SIZE, ROT, SCAP, SPINE, TAIL, TOE, flattenPose, type Pose } from './rig.ts';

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
/** Like smooth, but slower to arrive than to leave: how a heavy, relaxed thing comes to rest. */
const settle = (t: number) => smooth(1 - (1 - Math.min(1, Math.max(0, t))) ** 1.3);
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

/** When each paw sets off during a change of pose (front left, front right, back left, back right). */
const FLOP = [0.06, 0.26, 0, 0.18], TUCK = [0, 0.2, 0.42, 0.6], RISE = [0.38, 0.56, 0, 0.18];

const CHEST = 5.8, HIP = -10.4;
const REACH = CHEST - HIP;
/** Phase at which each paw lands: a hind paw, then the front one on the same side, then the other side. */
const WALK = [0.24, 0.74, 0, 0.5];
/** Diagonal pairs together, numbered so each leg shifts as little as possible from its walk. */
const TROT = [0.375, 0.875, -0.125, 0.375];

/**
 * How a paw moves through one stride, taken from 125 fps film of a cat walking (Bishop, Pai &
 * Schmitt 2008, PLoS ONE 3(11): e3808). Time runs 0…1 while the paw is down and 1…2 while it's in
 * the air. Heel and toe are degrees, + rolling forward over the toes; lift is centimetres.
 */
const curve = (...keys: [number, number][]) => (q: number) => {
  const n = keys.length;
  let i = n - 1;
  while (i > 0 && keys[i][0] > q) i--;
  const at = (k: number) => { const w = Math.floor(k / n); return [keys[k - w * n][0] + w * 2, keys[k - w * n][1]]; };
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], h = c[0] - b[0], t = (q - b[0]) / h, t2 = t * t, t3 = t2 * t;
  const m1 = ((c[1] - a[1]) / (c[0] - a[0])) * h, m2 = ((d[1] - b[1]) / (d[0] - b[0])) * h;
  return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * c[1] + (t3 - t2) * m2;
};
const FRONT = {
  heel: curve([0, -20], [0.16, -5], [0.5, 4], [0.8, 26], [1, 52], [1.28, 86], [1.58, 52], [1.84, -10]),
  toe: curve([0, 0], [0.5, 0], [0.9, 1], [1, 16], [1.28, 84], [1.58, 56], [1.84, -3], [1.94, -7]),
  lift: curve([0, 0], [0.5, 0], [0.98, 0], [1.12, 0.9], [1.38, 2.6], [1.68, 1.8], [1.88, 0.5], [1.98, 0.02]),
};
const HIND = {
  heel: curve([0, -13], [0.3, -13], [0.58, -1], [0.82, 24], [1, 50], [1.22, 62], [1.52, 30], [1.82, -8]),
  toe: curve([0, 0], [0.5, 0], [0.9, 1], [1, 14], [1.22, 60], [1.52, 34], [1.82, -4]),
  lift: curve([0, 0], [0.5, 0], [0.98, 0], [1.12, 0.7], [1.36, 1.9], [1.66, 1.3], [1.88, 0.35], [1.98, 0.02]),
};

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
  /** The slow swing of hips against shoulders with every stride (radians). */
  sway = { hip: 0, chest: 0 };
  /** How far the body has risen (cm) at this point in the stride, so the head can stay level. */
  bob = 0;
  /** 0 standing … 1 in its stride. */
  stepping = 0;
  speed = 0;
  /** Cycles through one stride. */
  phase = 0;
  /** Called as each paw lands. */
  onStep?: (speed: number) => void;

  /** The resting poses themselves. */
  readonly lib: Record<PoseName, Pose>;
  private from: Pose = new Float32Array(POSE_SIZE);
  private fromMix: Record<PoseName, number> = { ...this.mix };
  private queue: PoseName[] = [];
  private t = 1;
  private dur = 1;
  private to: PoseName = 'sit';
  private walk: { path: Path; s: number; cruise: number; stop: boolean; done?: () => void } | null = null;
  private hold = 0;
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
  /** Seconds since it last came to rest. */
  since = 9;

  private next() {
    const n = this.queue.shift();
    if (!n) return;
    this.from.set(this.pose);
    this.fromMix = { ...this.mix };
    const big = n === 'side' || this.to === 'side' ? 1.5 : n === 'stand' || this.to === 'stand' ? 1.1 : 1.25;
    this.to = n;
    this.dur = big / this.pace;
    this.t = 0;
  }

  /** Set off along a path. The cat must be standing (see `ready`). */
  follow(path: Path, cruise: number, stop: boolean, done?: () => void) {
    this.walk = { path, s: 0, cruise, stop, done };
    this.phase = 0;
    this.hold = 0;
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
  /** Stop for a moment part-way, one paw still raised if that's how it falls. */
  pause(seconds: number) {
    this.hold = seconds;
  }
  /** Drop the cat somewhere out of sight, standing. */
  place(x: number, z: number, heading: number) {
    this.set('stand');
    this.x = x;
    this.z = z;
    this.heading = heading;
    this.bend.hip = this.bend.chest = this.sway.hip = this.sway.chest = this.speed = 0;
  }
  get travelled() {
    return this.walk ? this.walk.s / this.walk.path.length : 1;
  }

  update(dt: number) {
    if (this.walk) return this.stride(dt);
    this.speed = 0;
    this.bob = 0;
    this.stepping = 0;
    const ease = 1 - Math.exp(-dt * 7);
    for (const b of [this.bend, this.sway]) { b.hip -= b.hip * ease; b.chest -= b.chest * ease; }
    this.since += dt;
    if (this.t >= 1) return;
    this.t = Math.min(1, this.t + dt / this.dur);
    const { t, from, pose } = this, goal = this.lib[this.to], k = smooth(t), up = this.to === 'stand';
    // getting up starts at the head and ends at the hips; lying down goes the other way, and the
    // tail is always last
    for (let i = 0; i < LEGS; i++) {
      const j = Math.floor((i - SPINE) / 3), n = Math.floor((i - TAIL) / 3);
      const late = i >= JAW ? 0 : n >= 0 ? 0.06 + n * 0.016 : j >= 0 ? (up ? (6 - j) * 0.018 : j * 0.026) : up ? 0.11 : 0;
      pose[i] = lerp(from[i], goal[i], settle((t - late) / (1 - Math.max(late, up ? 0.11 : 0.16))));
    }
    // it rocks its weight over its front feet to free the back ones
    pose[ROT] += Math.sin(Math.PI * Math.min(1, t * 1.25)) ** 2 * (up ? 3.2 : 1.4);
    for (const n of POSES) this.mix[n] = lerp(this.fromMix[n], n === this.to ? 1 : 0, k);
    // paws move one after another, lifting only if they have somewhere to go: back ones first when
    // it gets up or its rump goes down, otherwise front ones, and never more than two at a time
    const flop = this.to === 'side' || this.fromMix.side > 0.01, tuck = !up && !(this.to === 'sit' && this.fromMix.stand > 0.5);
    const starts = flop ? FLOP : tuck ? TUCK : RISE, window = flop ? 0.62 : 0.4;
    for (let l = 0; l < 4; l++) {
      const o = LEGS + l * LEG;
      const u = smooth((t - starts[l]) / window);
      for (let i = 0; i < LEG; i++) pose[o + i] = lerp(from[o + i], goal[o + i], u);
      const far = Math.hypot(goal[o] - from[o], goal[o + 2] - from[o + 2]);
      if (far > 0.8) pose[o + 1] += Math.sin(Math.PI * u) * Math.min(2.6, far * 0.32);
    }
    if (t >= 1) { this.next(); this.since = 0; }
  }

  private stride(dt: number) {
    const w = this.walk!, { path, stop } = w, { size, pose, feet } = this, stand = this.lib.stand;
    const left = path.length - w.s;
    // nothing sudden: a cat in no hurry eases into its walk and eases out of it
    const hurry = Math.max(0, w.cruise - 85);
    let want = stop ? Math.min(w.cruise, Math.sqrt(2 * (34 + hurry) * Math.max(0, left)) + 5) : w.cruise;
    if (this.hold > 0) { this.hold -= dt; want = 0; }
    this.speed += Math.max(-(90 + hurry * 4) * dt, Math.min((58 + hurry * 2) * dt, want - this.speed));
    const ds = Math.min(this.speed * dt, left);
    w.s += ds;
    const run = smooth((this.speed / size - 88) / 60);
    const bolt = Math.max(0, this.speed / size - 145);
    // long, slow strides: the faster ones come from reaching further, not from scurrying (and the
    // first few are short, because every paw starts out under the body)
    const cycle = (lerp(37.5, 49, run) + bolt * 0.2) * size * Math.min(lerp(0.55, 1, smooth(this.speed / 50)), lerp(0.4, 1, smooth(w.s / 46)));
    const duty = lerp(0.62, 0.46, run) - Math.min(0.1, bolt * 0.0012);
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
    const go = (this.stepping = smooth(this.speed / 40)), over = Math.cos(beat - 2.0) * go; // +1 when the weight is over the left hind leg
    this.bob = Math.cos(beat * 2 - 0.6) * lerp(0.22, 0.75, run) * go;
    pose[POS + 1] = lerp(pose[POS + 1], stand[POS + 1] - lerp(0.9, 2.3, run) * go + this.bob, k);
    pose[POS] = stand[POS] + over * lerp(0.85, 0.2, run);
    pose[ROT + 2] = over * lerp(4.2, 1.2, run);
    // the shoulders ride a little lower than the hips, which is also what lets the front paws reach
    pose[ROT] = lerp(4.6, 4, run) * go + Math.cos(beat * 2 + 0.6) * lerp(0.6, 1.8, run) * go;
    this.sway.hip = -Math.cos(beat) * lerp(0.15, 0.04, run) * go;
    this.sway.chest = -Math.cos(beat - Math.PI / 2) * lerp(0.1, 0.03, run) * go;

    for (let i = 0; i < 4; i++) {
      const f = feet[i], o = LEGS + i * LEG, front = i < 2, how = front ? FRONT : HIND;
      const off = lerp(WALK[i], TROT[i], run);
      const ph = frac(this.phase - off), swing = ph > duty, u = swing ? (ph - duty) / (1 - duty) : 0;
      const hx = stand[o] * lerp(front ? 0.36 : 0.52, 0.6, run), // a cat sets its paws down almost in one line
        hz = stand[o + 2] - (front ? CHEST : HIP) + lerp(front ? -3.4 : -0.2, front ? -1.8 : 0, run) * go;
      if (swing) {
        if (!f.swing) { f.swing = true; f.fx = f.x; f.fz = f.z; }
        // aim for where the body will be halfway through the next stance
        const ahead = cycle * ((1 - duty) * (1 - u) + duty * 0.5);
        const p = path.at(Math.min(w.s + ahead, stop ? path.length : 1e9) - (front ? 0 : REACH * size));
        const tx = p.x + (Math.cos(p.a) * hx + Math.sin(p.a) * hz) * size, tz = p.z + (-Math.sin(p.a) * hx + Math.cos(p.a) * hz) * size;
        const e = smooth(u);
        // …so the moving leg swings out a little to pass the standing one, and a hind paw goes
        // round the outside of the front paw it's about to replace
        const out = Math.sin(Math.PI * u) * Math.sin(Math.PI * u) * lerp(front ? 0.9 : 2.5, 0.4, run) * size * (i % 2 ? -1 : 1);
        f.x = lerp(f.fx, tx, e) + Math.cos(a) * out;
        f.z = lerp(f.fz, tz, e) - Math.sin(a) * out;
      } else if (f.swing) {
        f.swing = false;
        if (was !== this.phase) this.onStep?.(this.speed);
      }
      // heel first off the floor, paw folded as it passes, then opened out and set down like a feather
      const q = swing ? 1 + u : ph / duty;
      const dx = (f.x - this.x) / size, dz = (f.z - this.z) / size;
      pose[o + BALL] = dx * c - dz * s;
      pose[o + BALL + 1] = stand[o + 1] + (swing ? Math.max(0, how.lift(q)) * lerp(1, front ? 1.7 : 2, run) : 0) + (groundAt(f.x, f.z) - groundAt(this.x, this.z)) / size;
      pose[o + BALL + 2] = dx * s + dz * c;
      const fold = 1 - Math.exp(-dt * lerp(10, 45, smooth(this.speed / 30)));
      pose[o + FOOT] = lerp(pose[o + FOOT], stand[o + FOOT] + how.heel(q) * go, fold);
      pose[o + TOE] = lerp(pose[o + TOE], stand[o + TOE] + how.toe(q) * go, fold);
      if (front) {
        const d = pose[o + 2] - stand[o + 2];
        pose[o + SCAP] = stand[o + SCAP] - d * (d > 0 ? 1.2 : 2.6); // the shoulder blade slides to lengthen the reach
      }
    }
    if (left - ds <= 0.02) {
      this.walk = null;
      // gather the paws under the body
      this.to = 'sit';
      this.queue = ['stand'];
      this.next();
      this.dur = 0.9;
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
