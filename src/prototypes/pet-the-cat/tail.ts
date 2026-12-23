/**
 * A cat's tail is never quite still. The base is moved on purpose (up in greeting, swung wide for
 * balance, twitched in irritation) and everything beyond it follows late, so the tip is always
 * still finishing the last thing the base did.
 */
const N = 9;
/** What carrying it straight up adds to the way it hangs from a standing cat, joint by joint (degrees). */
const RAISE = [88, 32, 2, -10, -12, -4, 8, 16, 22];
/** How a swing to the side, and a curl of the end, are shared out along it. */
const SWING = [0.34, 0.26, 0.16, 0.1, 0.06, 0.03, 0.02, 0.02, 0.01];
const CURL = [0, 0, 0.02, 0.07, 0.14, 0.19, 0.21, 0.2, 0.17];
/**
 * How the end sweeps over the floor when the cat's down: how far each way (degrees a joint), how much
 * it has to lift at rest, and with every degree each way, to stay lying on the rug. Found by trying.
 */
const SWEEP = {
  sit: { lo: -44, hi: 3, lift: 0, below: 0.45, above: 0.8, least: -10 },
  loaf: { lo: -42, hi: 0, lift: 6, below: 0.48, above: 0.5, least: -15 },
  sphinx: { lo: -30, hi: 34, lift: 0, below: -0.62, above: -0.25, least: -8 },
  side: { lo: -7, hi: 30, lift: 0, below: -2.8, above: -0.55, least: -12 },
} as const;

export interface TailCue {
  /** 0…1: how much of the cat is standing, and how each lying pose is mixed in. */
  stand: number;
  lying: Record<keyof typeof SWEEP, number>;
  /** 0 hanging … 1 straight up. */
  carry: number;
  /** Phase of the stride (radians) and how much of a stride there is. */
  beat: number;
  stride: number;
  /** Which way the hips have swung (degrees), and how fast the cat is turning (radians a second). */
  hips: number;
  turning: number;
  /** 0 content … 1 lashing. */
  cross: number;
  /** 0…1, a sudden flick. */
  flick: number;
  calm: boolean;
}

const clamp = (x: number) => Math.min(1, Math.max(-1, x));

export class Tail {
  /** Degrees to add to the pose, joint by joint. */
  readonly pitch = new Float32Array(N);
  readonly yaw = new Float32Array(N);
  private vp = new Float32Array(N);
  private vy = new Float32Array(N);
  private t = Math.random() * 100;
  private phase = Math.random() * 6;
  // what it's idly doing, and when it'll do something else
  private whim = { lift: 0, side: 0, curl: 20, twist: 0, sweep: 0, until: 0 };
  private now = { lift: 0, side: 0, curl: 20, twist: 0, sweep: 0 };

  update(dt: number, cue: TailCue) {
    const { stand, stride, cross, flick } = cue, { whim, now } = this;
    this.t += dt;
    const R = Math.random, ease = 1 - Math.exp(-dt * (2.2 + cross * 5));
    if (this.t > whim.until) {
      const wide = (1 - 0.65 * stride) * (cue.calm ? 0.5 : 1);
      whim.until = this.t + (1.1 + R() * 2.6) / (1 + cross * 2);
      whim.lift = (R() - 0.5) * 0.45 * wide;
      whim.side = (R() - 0.5) * 84 * wide;
      whim.curl = -70 + R() * 180;
      whim.twist = (R() - 0.5) * 130;
      whim.sweep = (R() * 2 - 1) * (cue.calm ? 0.5 : 1);
    }
    for (const k of ['lift', 'side', 'curl', 'twist', 'sweep'] as const) now[k] += (whim[k] - now[k]) * ease;
    this.phase += dt * (1.5 + cross * 7.5);

    const carry = Math.max(0, cue.carry + now.lift * Math.min(1, cue.carry * 2)), up = Math.min(1, cue.carry * 1.4);
    // every stride rocks it once, fore and aft and from side to side; a turn leaves it behind
    const nod = Math.cos(cue.beat - 0.5) * 7 * stride, rock = Math.sin(cue.beat - 0.9) * 9 * stride - cue.hips * 0.7;
    const swing = now.side * (0.45 + 0.55 * up) + rock + Math.max(-26, Math.min(26, -cue.turning * 13)) + Math.sin(this.phase) * cross * 34;
    // lying down, the far half slides about on the rug, and thumps when it's had enough
    const slide = clamp(now.sweep * 0.9 + Math.sin(this.phase * 1.1) * (0.12 + 0.9 * cross) + Math.sin(this.t * 10.5) * flick * 0.25);
    let along = 0, off = 0;
    for (const k of ['sit', 'loaf', 'sphinx', 'side'] as const) {
      const r = SWEEP[k], a = r.lo + (r.hi - r.lo) * (slide * 0.5 + 0.5);
      along += a * cue.lying[k];
      off += Math.max(r.least, r.lift + a * (a < 0 ? r.below : r.above)) * cue.lying[k];
    }

    const steps = Math.max(1, Math.ceil(dt * 90)), h = dt / steps;
    for (let s = 0; s < steps; s++) {
      let bp = 0, by = 0; // how fast the tail up to here is already moving
      for (let i = 0; i < N; i++) {
        const tip = (i / (N - 1)) ** 1.4, w = 12 - 5.5 * (i / (N - 1)), late = 0.012 + 0.03 * tip;
        const ripple = Math.sin(this.phase - i * 0.6) * (1.5 + 3 * cross) * (0.3 + tip);
        const gp = stand * (RAISE[i] * carry + CURL[i] * now.curl * (0.35 + 0.65 * up) + (i < 3 ? nod / 3 : 0) + ripple * 0.5) + tip * off + (1 - stand) * tip * tip * (flick * 13 + cross * 9 * Math.max(0, Math.sin(this.phase * 1.4)) + 4 * Math.max(0, Math.sin(this.phase * 0.9)));
        const gy = stand * (SWING[i] * swing + CURL[i] * now.twist * (0.35 + 0.65 * up) + ripple) + tip * along;
        this.vp[i] += (w * w * (gp - bp * late - this.pitch[i]) - 1.25 * w * this.vp[i]) * h;
        this.vy[i] += (w * w * (gy - by * late - this.yaw[i]) - 1.25 * w * this.vy[i]) * h;
        this.pitch[i] += this.vp[i] * h;
        this.yaw[i] += this.vy[i] * h;
        bp += this.vp[i];
        by += this.vy[i];
      }
    }
  }
}
