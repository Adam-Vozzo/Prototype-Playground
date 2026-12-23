/**
 * What a cat does when nobody's asking anything of it: washes its face after a sit-down, and
 * stretches when it gets to its feet. Each is a layer over the pose, so it can be dropped at any
 * moment (a hand arrives, it's time to go) and simply fades out.
 */
import { LEG, LEGS, POS, ROT, SCAP, FOOT, TOE, POLE, type Pose } from './rig.ts';

export type Habit = 'wash' | 'stretch';
type V3 = { x: number; y: number; z: number };

const smooth = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * u * (u * (u * 6 - 15) + 10); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** One way a paw can be held near the face: ball (in the head's own rest-pose space), wrist and elbow. */
interface Hold { at: [number, number, number]; pitch: number; yaw: number; roll: number; out: number }
const LICK: Hold = { at: [1.0, 24.6, 23.4], pitch: -48, yaw: -20, roll: 0, out: 0.3 };
const EAR: Hold = { at: [4.5, 29.8, 18.6], pitch: -8, yaw: -40, roll: 0, out: 0.45 };
const BROW: Hold = { at: [3.5, 29.4, 21.0], pitch: 0, yaw: -36, roll: 0, out: 0.4 };
const MUZZLE: Hold = { at: [2.0, 26.0, 23.4], pitch: 4, yaw: -26, roll: 0, out: 0.35 };
const blend = (a: Hold, b: Hold, t: number): Hold => ({
  at: [0, 1, 2].map((i) => mix(a.at[i], b.at[i], t)) as Hold['at'], pitch: mix(a.pitch, b.pitch, t), yaw: mix(a.yaw, b.yaw, t), roll: mix(a.roll, b.roll, t), out: mix(a.out, b.out, t),
});

export class Habits {
  /** What it's in the middle of, how far in (seconds) and how much of it shows (0…1). */
  doing: Habit | null = null;
  t = 0;
  weight = 0;
  /** Which front leg is in the air (0 left, 1 right) and how far: its shoulder needs loose skin. */
  get raised(): [number, number] {
    return [this.side > 0 ? 0 : 1, this.last === 'wash' ? this.weight : 0];
  }
  /** Added to the head: pitch, yaw and roll in degrees. */
  readonly head = [0, 0, 0];
  /** 0…1: how shut the eye on the paw's side is, and how open the mouth. */
  wink = 0;
  mouth = 0;
  side = 1;
  private wipes = 2;
  private len = 0;
  private hold: Hold = LICK;

  start(h: Habit) {
    if (this.doing || this.weight > 0.01) return;
    this.doing = h;
    this.t = 0;
    this.side = Math.random() < 0.5 ? 1 : -1;
    this.wipes = 2 + Math.floor(Math.random() * 3);
    this.len = h === 'stretch' ? 3 : 2.6 + this.wipes * ROUND;
    this.last = h;
  }
  private last: Habit = 'wash';
  stop() {
    this.doing = null;
  }

  update(dt: number) {
    const { head } = this;
    if (this.doing) {
      this.t += dt;
      if (this.t > this.len) this.doing = null;
    } else this.t += dt * Math.min(1, this.weight * 2);
    const goal = this.doing ? 1 : 0;
    this.lead += (goal - this.lead) * (1 - Math.exp(-dt * 5));
    this.weight += (this.lead - this.weight) * (1 - Math.exp(-dt * 7));
    if (!goal && this.weight < 0.002) this.weight = this.lead = 0;
    head.fill(0);
    this.wink = this.mouth = 0;
    if (!this.weight) return;
    const w = this.weight, s = this.side;
    if (this.last === 'stretch') { head[0] = -6 * w; return; }

    // lick the paw a few times, then draw it over the face from behind the ear, then lick again
    const n = this.t - 0.7, round = n % ROUND, wiping = n > 0 && n / ROUND < this.wipes && round > LICKS;
    const u = wiping ? (round - LICKS) / (ROUND - LICKS) : 0;
    const lap = wiping || n < 0 ? 0 : Math.sin(n * 15.5), taste = wiping ? 0 : smooth(n * 3) * Math.min(1, smooth((LICKS - round) * 4) + (n / ROUND >= this.wipes ? 1 : 0));
    let h = LICK;
    if (u > 0) h = u < 0.34 ? blend(LICK, EAR, smooth(u / 0.34)) : u < 0.62 ? blend(EAR, BROW, smooth((u - 0.34) / 0.28) * 0.999) : u < 0.84 ? blend(BROW, MUZZLE, smooth((u - 0.62) / 0.22)) : blend(MUZZLE, LICK, smooth((u - 0.84) / 0.16));
    this.hold = h;
    const rub = u > 0 ? Math.sin(Math.PI * smooth(u)) : 0;
    head[0] = (38 + lap * 4.5 * taste + rub * 16) * w;
    head[1] = (8 + rub * 6) * s * w;
    head[2] = (4 + rub * 17) * s * w;
    this.mouth = taste * (0.16 + 0.12 * lap) * w;
    this.wink = Math.max(rub, 0.55) * w;
  }
  private lead = 0;

  /** Layer it over the pose. `face` carries a point of the head at rest to where it is now. */
  apply(P: Pose, face: (x: number, y: number, z: number, out: V3) => V3) {
    const w = this.weight;
    if (!w) return;
    if (this.last === 'stretch') {
      // front end down and out, tail end up: weight rocks back, then it slides its paws away
      const e = smooth(w), reach = smooth(w * 1.15 - 0.15);
      P[POS + 2] -= 2.2 * e;
      P[POS + 1] += 0.2 * e;
      P[ROT] += 27 * e;
      for (const l of [0, 1]) {
        const o = LEGS + l * LEG;
        P[o + 2] += 8.2 * reach;
        P[o + 1] += Math.sin(Math.PI * reach) * 0.5;
        P[o] += (l ? -0.5 : 0.5) * reach;
        P[o + FOOT] -= 34 * reach;
        P[o + TOE] -= 5 * reach;
        P[o + SCAP] -= 16 * reach;
      }
      return;
    }
    const s = this.side, o = LEGS + (s > 0 ? 0 : 1) * LEG, h = this.hold, e = smooth(w * 1.05);
    const p = face(h.at[0] * s, h.at[1], h.at[2], V);
    // it leans on the other leg to free this one
    P[POS] -= 0.55 * s * e;
    P[ROT + 2] += 1.6 * s * e;
    P[o] = mix(P[o], p.x, e);
    P[o + 1] = mix(P[o + 1], p.y, e);
    P[o + 2] = mix(P[o + 2], p.z, e) + Math.sin(Math.PI * e) * 2.5;
    P[o + FOOT] = mix(P[o + FOOT], h.pitch, e) + Math.sin(Math.PI * e) * 30;
    P[o + FOOT + 1] = mix(P[o + FOOT + 1], h.yaw * s, e);
    P[o + TOE] = mix(P[o + TOE], h.pitch + 14, e) + Math.sin(Math.PI * e) * 34;
    P[o + TOE + 1] = mix(P[o + TOE + 1], h.yaw * s, e);
    P[o + POLE] = mix(P[o + POLE], h.out * s, e);
    P[o + POLE + 1] = mix(P[o + POLE + 1], -1, e);
    P[o + POLE + 2] = mix(P[o + POLE + 2], -0.4, e);
    P[o + SCAP] -= 10 * e;
  }
}
/** Seconds for one round of licking and wiping, and how much of that is licking. */
const ROUND = 2.5, LICKS = 1.25;
const V: V3 = { x: 0, y: 0, z: 0 };
