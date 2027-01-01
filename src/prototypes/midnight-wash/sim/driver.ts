import { fractions, roadFrame } from '../core/fractions';
import { SHOULDER } from '../core/leg';
import { Rng, clamp, lerp } from '../core/rng';
import type { Body, CarState, DriveInput } from '../core/types';
import { CAR_WIDTH, DT, type Rig } from './car';
import { across, along, carry, forward, led, linked, nose } from './road';

/** Anything to steer round. `v` = its speed along the road the way we're going (negative = oncoming). */
export interface Seen { b: Body; l: number; w: number; v: number }

/** How someone drives. 0–1 unless said. */
export interface Manner {
  /** Share of the grip they dare use in a corner, 0.6 … 1.05. */
  brave: number;
  /** Seconds between looking up and deciding. */
  think: number;
  /** Metres they like to leave beside a car. */
  room: number;
  /** Takes the corner's line instead of a lane. */
  line: number;
  /** Slides into tight corners. */
  slides: number;
  /** Hands that shake: metres of wander in where they aim. */
  wander: number;
  /** Steers in full lefts and rights, as on a keyboard. */
  keys: boolean;
  /** How far ahead they read traffic, seconds. */
  sight: number;
}
export const DECENT: Manner = { brave: 0.9, think: 0.1, room: 0.55, line: 0.5, slides: 0, wander: 0.1, keys: false, sight: 3.2 };

/** What it costs to change your mind, per metre, and to use the shoulder. */
const STICK = 0.4, EDGY = 3;
const F = roadFrame();

/** Drives a car with the same wheel and pedals a person has. Used by rivals, police and the test pilots. */
export class Driver {
  /** Where across the road it's heading. */
  aim = 0;
  /** Wishes from whoever owns it: a place across the road (e.g. to block or tuck in), a speed not to exceed, a fork to take. */
  wish: number | null = null; wishWeight = 0; cap = 1e9; branch: number | null = null;
  /** The fastest it thinks is wise right now. */
  limit = 1e9;
  private wait = 0; private drift = 0; private driftAt = 0; private key = 0; private keyFor = 0;
  readonly out: DriveInput = { steer: 0, throttle: 1, brake: 0, slide: false, boost: false, flash: false, lookBack: false };
  constructor(public manner: Manner, private rng: Rng) { fractions(this); fractions(this.out); fractions(manner); }

  step(c: CarState, seen: Seen[], dt = DT, rig?: Rig): DriveInput {
    const M = this.manner, L = c.leg, v = c.speed, o = this.out;
    if ((this.wait -= dt) <= 0) { this.wait = M.think * this.rng.range(0.7, 1.3); this.look(c, seen); }

    // Steering: the sideways push that brings us to `aim` and settles there, undone through what the car adds by itself.
    const steady = Math.max(4, c.stats.grip * (1 - 0.2 * c.sky.wet) * (1 + 0.26 * (v / 62) ** 2)), most = steady * (1 + (0.3 * 1100) / c.stats.mass);
    L.at(c.s + v * 0.2, F);
    // Hands act on where the car will be in a tenth of a second.
    const bend = F.curv / Math.max(0.3, 1 - c.d * F.curv), vd = c.vd + (c.ay - v * v * bend) * 0.09, tau = 0.34, far = this.aim - c.d - vd * 0.09, vmax = Math.sqrt(2 * most * 0.42 * Math.abs(far)) + 0.05;
    const go = clamp(far / 0.62, -vmax, vmax), hold = v * v * bend - 9.8 * F.bank;
    const want = (go - vd) / tau + hold, line = 4.6 + 5.5 * (rig?.held ?? 0) + 7 * led(L, c.s), help = clamp(hold, -line, line), settle = clamp((carry(L, c.s, c.d, v) - c.vd) / 0.22, -steady * 0.9, steady * 0.9);
    let x = c.steer; for (let i = 0; i < 4; i++) x = 0.5 * x + 0.5 * clamp((want - help * (1 - 0.8 * Math.abs(x)) - settle * (1 - Math.abs(x)) ** 2) / (most * 1.06), -1, 1);
    if (c.slide > 0.25) { // sideways: more, float, or catch it
      const way = Math.sign(c.yaw - Math.atan2(c.vd, c.vs)) || 1, ask = (want * way) / steady;
      x = ask > 0.95 ? way : ask > 0.4 ? 0 : -way;
    }
    if (M.keys) {
      // A finger on a key: hold until letting go would land it there. Never quicker than about seven changes a second.
      this.keyFor += dt;
      const lands = c.d + c.vd * 0.3 + (c.ay - hold) * 0.02 - (hold - help) * 0.12, off = this.aim - lands;
      if (this.keyFor > 0.075) { const next = c.slide > 0.25 ? x : Math.abs(off) > (this.key ? 0.12 : 0.3) ? Math.sign(off) : 0; if (next !== this.key) { this.key = next; this.keyFor = 0; } }
      x = this.key;
    }
    o.steer = x;

    // Pedals.
    const over = v - Math.min(this.limit, this.cap);
    o.throttle = over < 0.3 ? 1 : 0; o.brake = over > 1.2 ? clamp(over / 6, 0.3, 1) : 0;
    o.slide = false;
    if (M.slides > 0 && v > 13 && v < 48) {
      const bend = L.at(c.s + v * 0.35, F).curv, pull = (v * v * Math.abs(bend)) / steady;
      if (!c.slide && pull > 1.02 - 0.2 * M.slides && Math.abs(bend) > 1 / 190) { o.slide = true; o.steer = Math.sign(bend); }
      else if (c.slide > 0.2 && over < 4) { o.throttle = 1; o.brake = 0; }
    }
    return o;
  }

  private look(c: CarState, seen: Seen[]): void {
    const M = this.manner, L = c.leg, v = Math.max(8, c.speed), me = along(c), two = L.spec.twoWay;
    const grip = c.stats.grip * (1 - 0.2 * Math.max(c.sky.wet, L.spec.weather.wet)) * M.brave; // it sees the rain it's driving into
    // How fast the road ahead allows: every bend within braking distance.
    let limit = 1e9; const stop = c.stats.brake * 0.72, reachS = (v * v) / (2 * stop) + v * 0.5 + 20;
    const end = L.next.length > 1 ? L.next[this.branch ?? (c.d < 0 ? 0 : 1)]! : L.next[0];
    let bendAt = 0, bendK = 0;
    for (let g = 0; g < reachS; g += 7) {
      const leg = c.s + g > L.length && end ? end : L, s = leg === L ? c.s + g : c.s + g - L.length, k = leg.at(s, F).curv;
      const cap = Math.sqrt((grip * (1 + 0.26 * Math.min(1.2, (v / 62) ** 2)) + Math.abs(9.8 * F.bank)) / Math.max(1e-4, Math.abs(k)));
      limit = Math.min(limit, Math.sqrt(cap * cap + 2 * stop * Math.max(0, g - v * 0.12)));
      if (Math.abs(k) > Math.abs(bendK) && g < v * 1.6 + 25) { bendK = k; bendAt = g; }
    }
    // Pick a place across the road.
    if ((this.driftAt -= M.think) < 0) { this.drift = this.rng.range(-1, 1) * M.wander; this.driftAt = this.rng.range(0.6, 2); }
    L.at(c.s + v * 0.6, F);
    const half = Math.min(F.half, L.at(c.s, F).half), wall = half - CAR_WIDTH / 2 - 0.5, open = nose(L, c.s + v * 0.5, CAR_WIDTH / 2);
    // Out, in, out: wide before the bend, tight through it.
    const near = clamp(1 - bendAt / (v * 1.1 + 12), 0, 1), sharp = clamp(Math.abs(bendK) * v * v / 9, 0, 1);
    const apex = Math.sign(bendK) * lerp(-0.45, 0.7, near) * wall * sharp;
    // Beside the nose it's too late for the other road: go where you're going, don't lean on it.
    const way = nose(L, c.s, CAR_WIDTH / 2) > 1 ? (c.d < 0 ? 0 : 1) : this.branch ?? (c.d < 0 ? 0 : 1);
    // Half on the shoulder there's hardly room between a car and the wall, and no quick way back.
    const lanesTo = half - SHOULDER - CAR_WIDTH / 2 + 0.2; // measured from the barrier, because the road spreads before a split
    let best = 1e9, pick = c.d, held = 1e9;
    const lanes = forward(L), N = two ? 11 : 13, fork = L.next.length > 1 && c.s > L.length - 420 - (this.branch === null ? 0 : 200);
    // When the first one in the way is behind us: whoever comes after that can be dodged then.
    let past = 1e9;
    for (const q of seen) { if (!linked(q.b.leg, L)) continue; const gap = along(q.b) - me, close = v - q.v; if (close > 0.5 && gap > (q.l + 4.4) / 2) past = Math.min(past, (gap + (q.l + 4.4) / 2) / close); }
    for (let i = 0; i <= N; i++) {
      const d = i === N ? clamp(c.d, -wall, wall) : lerp(-wall, wall, i / (N - 1));
      if (open > 0 && Math.abs(d) < open) continue;
      let cost = Math.abs(d - c.d) * 0.22 + Math.abs(d - this.aim) * (fork ? 0.16 : STICK) + Math.max(0, Math.abs(d) - wall + 0.8) * 5 + Math.max(0, Math.abs(d) - lanesTo) * EDGY;
      if (sharp > 0.1) cost += Math.abs(d - apex) * 0.4 * M.line;
      if (this.wish !== null) cost += Math.abs(d - this.wish) * this.wishWeight;
      if (fork) {
        // Well over to your side by the split, and sooner behind somebody than on the wrong road.
        const wrong = (way ? 1 : -1) * d, close = clamp((c.s - L.length + (this.branch === null ? 420 : 620)) / 90, 0.3, 5), deep = clamp((c.s - L.length + 260) / 130, 0.6, 2.4);
        if (wrong < deep) cost += (close + (this.branch !== null && c.s > L.length - 260 ? 16 : 0)) * (wrong < 0.6 ? 1 + Math.abs(d) * 0.4 : (0.8 * (deep - wrong)) / deep);
      }
      if (two && !fork) cost += Math.max(0, d + 0.9) * 0.55 + (Math.abs(bendK) > 1 / 160 ? Math.max(0, d - 0.3) * 0.9 : 0);
      else if (!sharp) { let off = 9; for (let l = 0; l < lanes; l++) off = Math.min(off, Math.abs(L.lane(l) - d)); cost += off * 0.12; }
      let block = 1e9;
      for (const q of seen) {
        if (!linked(q.b.leg, L)) continue;
        const gap = along(q.b) - me, close = v - q.v, lat = c.d + across(c, q.b), half = (q.w + CAR_WIDTH) / 2, nose_ = gap - (q.l + 4.4) / 2;
        if (gap < -(q.l + 4.4) / 2 - 1.5 && close > -2) continue;
        const beside = Math.abs(gap) < (q.l + 4.4) / 2 + 1.5;
        if (beside) { // don't turn into someone alongside
          const lo = Math.min(d, c.d), hi = Math.max(d, c.d); if (lat > lo - half - 0.15 && lat < hi + half + 0.15 && Math.abs(lat - c.d) > half - 0.2) { cost += 14; block = Math.min(block, Math.max(4, q.v - 6)); } continue; // if it has to be there, drop back first
        }
        if (nose_ < 0 || close < 0.5) { if (nose_ > 0 && nose_ < 6 && Math.abs(lat - d) < half) cost += 0.4; continue; }
        const t = nose_ / close; if (t > M.sight) continue;
        const at = lat + q.b.vd * Math.min(t, 1) * 0.6, miss = Math.abs(at - d) - half;
        const shift = half + M.room - Math.abs(at - d); if (shift > 0 && t - past > (0.55 + M.think + 2 * Math.sqrt(shift / 15)) * (1 + 0.6 * sharp)) { cost += 0.5; continue; }
        const urgent = (M.sight - t) / M.sight;
        // Could we be clear of it by then, coming from where we are?
        const need = half + 0.15 - Math.abs(at - c.d), same = Math.sign(d - at) === Math.sign(c.d - at) || Math.abs(c.d - at) < 0.3;
        const time = need > 0 ? 0.25 + 2 * Math.sqrt((Math.abs(d - c.d) + 0.2) / 15) * 0.75 : same ? 0 : 0.35 + 2 * Math.sqrt(Math.abs(d - c.d) / 15);
        if (miss < M.room) cost += (M.room - miss) * 2.2 * (0.4 + urgent) + (miss < 0.1 ? 5 + 9 * urgent : 0);
        else if (time > t) cost += same ? 3 + 7 * urgent : 7 + 16 * urgent;
        if (miss < 0.1 || time > t + 0.15) block = Math.min(block, Math.max(q.v + 1, 0) + Math.sqrt(Math.max(0, 2 * stop * (nose_ - 5))));
      }
      cost += clamp((v - block) / 10, 0, 3) * 2;
      if (cost < best) { best = cost; pick = d; held = block; }
    }
    this.aim = clamp(pick + this.drift, -wall, wall);
    this.limit = Math.min(limit, Math.max(4, held));
  }
}
