import { forkHalf, follow, Leg, LANE } from '../core/leg';
import { Rng, clamp, damp } from '../core/rng';
import type { Body, CarState, CarStats, DriveInput, DuelState, LegSpec, RivalState, SimEvent, TrafficCar, TrafficKind } from '../core/types';

export const DT = 1 / 120;
export const CAR_LENGTH = 4.4, CAR_WIDTH = 1.78;

/** What the sim needs to know about the night: which legs follow which. Empty = the road (and the run) ends here. */
export interface RoutePlan { first: LegSpec; after(id: string): LegSpec[] }

export const BASE_STATS: CarStats = {
  top: 62, accel: 11, brake: 20, grip: 13, loose: 0.4, boost: 8, nerveMax: 100, heatRate: 17, cooling: 8, bodyMax: 100, fragile: 1, mass: 1100,
};
/** How hard a rival drives. */
export interface RivalSkill { id: string; top: number; corner: number; nerve: number; spirit: number }

const SIZES: Record<TrafficKind, [number, number]> = { kei: [3.4, 1.48], sedan: [4.6, 1.72], van: [4.7, 1.7], taxi: [4.6, 1.72], truck: [9.5, 2.4], bus: [10.8, 2.5], police: [4.8, 1.76] };
const GEARS = [0, 15, 26, 38, 50, 64, 90];

/**
 * The game with no pictures. Steps at a fixed DT, knows nothing about three.js or the DOM, and can be run headless.
 * Read `events` after stepping; they are cleared at the start of the next `advance`.
 */
export class Sim {
  leg: Leg;
  previous: Leg | null = null;
  car: CarState;
  rival: RivalState | null = null;
  traffic: TrafficCar[] = [];
  duel: DuelState = { on: false, you: 100, them: 100, gap: 0, time: 0 };
  events: SimEvent[] = [];
  time = 0;
  over = false;
  private spare = 0;
  private nextId = 1;
  private rng: Rng;
  private near = 0;
  private nearAge = 9;
  private seen = new Set<number>();
  private slideTime = 0;
  private told = false;
  private inTunnel = false;
  private skill: RivalSkill = { id: '', top: 60, corner: 1, nerve: 0.5, spirit: 100 };
  private plan: RoutePlan;

  constructor(plan: RoutePlan, stats: CarStats, readonly rivals: (id: string) => RivalSkill, seed = 1) {
    this.plan = plan;
    this.rng = new Rng(seed);
    const next = plan.after(plan.first.id);
    this.leg = new Leg(plan.first, { x: 0, y: 0, z: 0, heading: 0 }, { endHalf: next.length > 1 ? forkHalf(next[0]!, next[1]!) : undefined });
    this.grow(this.leg);
    this.car = { ...newCar(this.leg, stats), s: 30, d: this.leg.lane(Math.min(1, this.leg.spec.lanes - 1)), vs: 25, speed: 25 };
    this.enter(this.leg);
  }

  private grow(leg: Leg): void {
    const specs = this.plan.after(leg.spec.id);
    if (specs.length) follow(leg, specs, (spec) => { const n = this.plan.after(spec.id); return n.length > 1 ? forkHalf(n[0]!, n[1]!) : undefined; });
  }

  /** Metres since the start of the night. Compare two of these to know who's ahead. */
  static along(b: Body): number { return b.leg.start + b.s; }

  private enter(leg: Leg): void {
    this.told = false;
    this.events.push({ t: 'leg', leg: leg.spec });
    if (leg.spec.rival) {
      this.skill = this.rivals(leg.spec.rival);
      this.rival = { ...newCar(leg, BASE_STATS), id: leg.spec.rival, waiting: true, s: this.car ? this.car.s + 190 : 190, d: leg.lane(0), vs: 36, speed: 36 };
      this.duel = { on: false, you: 100, them: this.skill.spirit, gap: 0, time: 0 };
    } else if (!this.duel.on) this.rival = null;
  }

  /** Run `dt` seconds of real time. */
  advance(dt: number, input: DriveInput): void {
    this.events.length = 0;
    this.spare = Math.min(this.spare + dt, 0.1);
    let first = true;
    while (this.spare >= DT) {
      this.step(first ? input : { ...input, flash: false });
      first = false;
      this.spare -= DT;
    }
  }

  private step(input: DriveInput): void {
    if (this.over) return;
    this.time += DT;
    this.drive(this.car, input);
    this.walls(this.car);
    this.drivers();
    if (this.rival) this.chase(this.rival);
    this.contacts();
    this.fight(input);
    this.cross();
    const inside = this.leg.inTunnel(this.car.s);
    if (inside !== this.inTunnel) { this.inTunnel = inside; this.events.push({ t: 'tunnel', in: inside }); }
  }

  // ───────── the player's car ─────────

  private drive(c: CarState, input: DriveInput): void {
    const S = c.stats, f = c.leg.at(c.s);
    c.steer = damp(c.steer, input.steer, 0.07, DT);
    c.throttle = input.throttle;
    c.braking = input.brake > 0.05;
    // Nerve and heat.
    const wants = input.boost && c.nerve > 0 && c.heat < 100;
    if (wants !== c.boosting) { c.boosting = wants; this.events.push({ t: 'boost', on: wants }); }
    if (c.boosting) { c.nerve = Math.max(0, c.nerve - 26 * DT); c.heat += S.heatRate * DT; if (c.heat >= 100) { c.heat = 100; this.events.push({ t: 'overheat' }); } }
    else c.heat = Math.max(0, c.heat - S.cooling * (c.draft > 0.3 ? 0.4 : 1) * DT);
    // Push and drag along the nose.
    const cos = Math.cos(c.yaw), sin = Math.sin(c.yaw);
    let fwd = c.vs * cos + c.vd * sin, side = -c.vs * sin + c.vd * cos;
    const top = S.top * (1 + c.draft * 0.09) + (c.boosting ? 12 : 0);
    const push = input.throttle * (S.accel * (1 - Math.pow(clamp(fwd / top, 0, 1.2), 2.2)) + (c.boosting ? S.boost : 0));
    const stop = input.brake * S.brake + (1 - input.throttle) * 1.6 + (input.slide ? 3 : 0);
    const before = fwd;
    fwd = Math.max(0, fwd + push * DT - Math.min(stop * DT, Math.max(0, fwd)) - f.slope * 9.8 * DT);
    if (fwd > top) fwd = damp(fwd, top, 1.5, DT);
    // Tyres: hold a slide with the handbrake, or by loose cars pushed past their grip.
    const want = input.slide && Math.abs(c.steer) > 0.15 && fwd > 14 ? 1 : 0;
    c.slide = damp(c.slide, want, want ? 0.12 : 0.35, DT);
    const wet = 1 - 0.18 * c.leg.spec.weather.wet;
    const grip = S.grip * wet * (1 - 0.35 * c.slide);
    const turn = c.steer * Math.min(1.15, (grip * 1.25) / Math.max(fwd, 9)) * (1 + 0.8 * c.slide);
    c.yawRate = damp(c.yawRate, turn, 0.09, DT);
    const bite = grip * DT;
    side -= clamp(side, -bite, bite);
    // Back to road space, letting the road turn underneath.
    const y = c.yaw;
    c.vs = fwd * Math.cos(y) - side * Math.sin(y);
    c.vd = fwd * Math.sin(y) + side * Math.cos(y);
    const ds = c.vs / Math.max(0.3, 1 - c.d * f.curv);
    c.s += ds * DT; c.d += c.vd * DT;
    const spin = f.curv * ds * DT;
    c.yaw += c.yawRate * DT - spin;
    // The velocity turns with the road frame as well.
    const vs = c.vs, vd = c.vd;
    c.vs = vs * Math.cos(spin) + vd * Math.sin(spin); c.vd = vd * Math.cos(spin) - vs * Math.sin(spin);
    // Help straighten up when the wheel is let go.
    if (Math.abs(input.steer) < 0.1) c.yaw = damp(c.yaw, Math.atan2(c.vd, Math.max(5, c.vs)) * 0.4, 0.35, DT);
    c.yaw = clamp(c.yaw, -1.1, 1.1);
    c.ax = damp(c.ax, (fwd - before) / DT, 0.08, DT);
    c.ay = damp(c.ay, c.yawRate * fwd, 0.08, DT);
    c.speed = Math.hypot(c.vs, c.vd);
    c.flash = Math.max(0, c.flash - DT);
    if (c.slide > 0.4 && c.speed > 14) {
      if (!this.slideTime) this.events.push({ t: 'slide', on: true, time: 0, score: 0 });
      this.slideTime += DT; this.gain(9 * DT);
    } else if (this.slideTime) { this.events.push({ t: 'slide', on: false, time: this.slideTime, score: this.slideTime * 100 }); this.slideTime = 0; }
    this.gears(c);
  }

  private gears(c: CarState): void {
    const v = c.speed;
    let g = c.gear;
    if (g < 6 && v > GEARS[g]! * 0.985) g++; else if (g > 1 && v < GEARS[g - 1]! * 0.78) g--;
    if (g !== c.gear) { this.events.push({ t: 'shift', up: g > c.gear, gear: g }); c.gear = g; }
    c.rev = clamp(v / GEARS[g]!, 0.12, 1);
  }

  private gain(nerve: number): void { this.car.nerve = Math.min(this.car.stats.nerveMax, this.car.nerve + nerve); }

  private walls(c: CarState): void {
    const f = c.leg.at(c.s), edge = f.half - CAR_WIDTH / 2 - 0.1;
    if (Math.abs(c.d) <= edge) return;
    const side = Math.sign(c.d) as -1 | 1, hit = Math.max(0, c.vd * side);
    c.d = edge * side;
    if (hit > 0.8) {
      const power = clamp(hit / 14, 0.05, 1);
      this.events.push({ t: 'wall', power, side, s: c.s, d: c.d });
      this.hurt(power * 26);
      c.vs *= 1 - 0.3 * power;
    }
    c.vd = -c.vd * 0.35;
    c.yaw = damp(c.yaw, -side * 0.03, 0.05, DT);
    c.vs *= 1 - 0.25 * DT;
  }

  private hurt(n: number): void {
    const c = this.car;
    c.body = Math.max(0, c.body - n * c.stats.fragile);
    if (this.duel.on) this.duel.you = Math.max(0, this.duel.you - n * 0.35);
    this.near = 0;
    if (c.body <= 0) { this.over = true; this.events.push({ t: 'wrecked' }); }
  }

  // ───────── everyone else ─────────

  private drivers(): void {
    const here = Sim.along(this.car);
    this.traffic = this.traffic.filter((t) => { const g = Sim.along(t) - here; return g > -120 && g < 900; });
    const goal = this.leg.spec.place === 'touge' ? 5 : 16;
    if (this.traffic.length < goal && this.rng.chance(0.03)) this.spawn(this.rng.range(420, 800));
    for (const t of this.traffic) {
      const f = t.leg.at(t.s);
      t.s += t.dir * t.vs * DT / (1 - t.d * f.curv);
      const lane = t.dir > 0 ? nearestLane(t.leg, t.d) : t.leg.lane(t.leg.spec.lanes - 1);
      t.d = damp(t.d, lane, 0.8, DT);
      if (t.s > t.leg.length && t.leg.next.length) { const n = t.leg.next[t.d < 0 ? 0 : t.leg.next.length - 1]!; t.s -= t.leg.length; t.d -= n.offset; t.leg = n; }
      t.speed = t.vs;
    }
  }

  spawn(ahead: number): void {
    let leg = this.leg, s = this.car.s + ahead;
    if (s > leg.length) { if (!leg.next.length) return; s -= leg.length; leg = this.rng.pick(leg.next); }
    const lanes = leg.spec.lanes, two = leg.spec.twoWay;
    const lane = two ? this.rng.int(0, 1) * (lanes - 1) : this.rng.int(0, lanes - 1);
    const d = leg.lane(lane), dir = two && lane === lanes - 1 ? -1 : 1;
    if (this.traffic.some((t) => t.leg === leg && Math.abs(t.s - s) < 22 && Math.abs(t.d - d) < 2)) return;
    const kind = this.rng.pick<TrafficKind>(['kei', 'kei', 'sedan', 'sedan', 'van', 'taxi', 'taxi', 'truck', 'truck', 'bus']);
    const [length, width] = SIZES[kind], v = (two ? 14 : 21) + lane * 3 + this.rng.range(-2, 2);
    this.traffic.push({ id: this.nextId++, leg, s, d, yaw: 0, vs: v, vd: 0, yawRate: 0, speed: v, kind, tint: this.rng.int(0, 7), length, width, dir, blinker: 0, braking: false });
  }

  private chase(r: RivalState): void {
    const f = r.leg.at(r.s + 25), gap = Sim.along(r) - Sim.along(this.car);
    const corner = Math.sqrt((15 * this.skill.corner) / Math.max(1e-4, Math.abs(f.curv)));
    const goal = r.waiting ? Math.min(36, corner) : Math.min(this.skill.top * (gap > 60 ? 0.9 : gap < -40 ? 1.08 : 1), corner);
    r.vs = damp(r.vs, goal, goal < r.vs ? 0.5 : 2.2, DT);
    let best = r.leg.lane(0), cost = 1e9;
    for (let i = 0; i < r.leg.spec.lanes; i++) {
      const d = r.leg.lane(i);
      let k = Math.abs(d - r.d) * 0.35;
      for (const t of this.traffic) if (t.leg === r.leg && Math.abs(t.d - d) < 2 && t.s > r.s - 4 && t.s < r.s + 90) k += (90 - (t.s - r.s)) * 0.12;
      if (k < cost) { cost = k; best = d; }
    }
    const vd = clamp((best - r.d) * 1.6, -5, 5);
    r.vd = damp(r.vd, vd, 0.2, DT);
    r.s += r.vs * DT / (1 - r.d * f.curv); r.d += r.vd * DT;
    r.yaw = Math.atan2(r.vd, Math.max(8, r.vs)); r.speed = r.vs;
    r.steer = clamp(r.vd * 0.15 + f.curv * 20, -1, 1);
    r.ay = f.curv * r.vs * r.vs;
    if (r.s > r.leg.length && r.leg.next.length) {
      const n = r.leg.next.length > 1 ? r.leg.next[this.car.d < 0 ? 0 : 1]! : r.leg.next[0]!;
      r.s -= r.leg.length; r.d = clamp(r.d - n.offset, -n.half + 1.5, n.half - 1.5); r.leg = n;
    }
    const v = r.vs; r.gear = v < 15 ? 1 : v < 26 ? 2 : v < 38 ? 3 : v < 50 ? 4 : v < 64 ? 5 : 6; r.rev = clamp(v / GEARS[r.gear]!, 0.1, 1);
  }

  private contacts(): void {
    const c = this.car, here = Sim.along(c);
    this.nearAge += DT; if (this.nearAge > 4) this.near = 0;
    c.draft = Math.max(0, c.draft - DT * 1.5);
    const others: { b: Body; id: number; l: number; w: number }[] = this.traffic.map((t) => ({ b: t, id: t.id, l: t.length, w: t.width }));
    if (this.rival) others.push({ b: this.rival, id: 0, l: CAR_LENGTH, w: CAR_WIDTH });
    for (const { b, id, l, w } of others) {
      if (b.leg !== c.leg && b.leg.start === c.leg.start) continue;
      const gap = Sim.along(b) - here, dd = b.d - c.d, reach = (l + CAR_LENGTH) / 2, wide = (w + CAR_WIDTH) / 2;
      if (gap > 0 && gap < 34 && Math.abs(dd) < 1.3 && c.speed > 25) { c.draft = Math.min(1, c.draft + DT * 3 * (1 - gap / 40)); this.gain(5 * DT); }
      const side = (Math.sign(dd) || 1) as -1 | 1;
      if (Math.abs(gap) < reach && Math.abs(dd) < wide) {
        const rel = c.vs - b.vs * ('dir' in b ? (b as TrafficCar).dir : 1);
        if (Math.abs(gap) > reach - 1.2 && Math.abs(dd) < wide - 0.25) {
          const power = clamp(Math.abs(rel) / 30, 0.05, 1);
          c.vs = Math.max(4, c.vs - rel * 0.75); b.vs += Math.max(0, rel) * 0.4;
          c.s += gap > 0 ? -0.4 : 0.4;
          this.events.push({ t: 'bump', power, id, s: c.s, d: c.d, side }); this.hurt(power * 34);
        } else {
          const push = (wide - Math.abs(dd)) * side;
          c.d -= push * 0.6; c.vd -= side * 1.2; b.d += push * 0.4;
          this.events.push({ t: 'bump', power: 0.12, id, s: c.s, d: c.d, side }); this.hurt(1.5);
        }
      } else if (id && Math.abs(gap) < 1.5 && Math.abs(dd) < wide + 0.9 && !this.seen.has(id) && c.speed - b.vs > 8) {
        this.seen.add(id); this.near++; this.nearAge = 0;
        const power = clamp(1 - (Math.abs(dd) - wide) / 0.9, 0, 1);
        this.gain(6 + power * 8 + Math.min(this.near, 6) * 2);
        this.events.push({ t: 'near', power, id, side, chain: this.near });
        if (this.rng.chance(0.4)) this.events.push({ t: 'horn', id, side });
      }
    }
  }

  private fight(input: DriveInput): void {
    const c = this.car, r = this.rival, D = this.duel;
    if (input.flash) { c.flash = 0.5; this.events.push({ t: 'flash' }); }
    if (!r) return;
    const gap = Sim.along(c) - Sim.along(r);
    if (r.waiting) {
      if (input.flash && Math.abs(gap) < 60) { r.waiting = false; D.on = true; D.time = 0; D.gap = gap; this.events.push({ t: 'duel', phase: 'start', rival: r.id }); }
      return;
    }
    if (!D.on) return;
    D.time += DT;
    if (Math.sign(gap) !== Math.sign(D.gap) && Math.abs(gap) > 1) { this.events.push({ t: 'pass', you: gap > 0 }); }
    D.gap = gap;
    const drain = clamp((Math.abs(gap) - 6) / 110, 0, 1) * 13 * DT;
    if (gap > 0) D.them = Math.max(0, D.them - drain); else D.you = Math.max(0, D.you - drain);
    if (D.them <= 0 || D.you <= 0) { D.on = false; this.events.push({ t: 'duel', phase: D.them <= 0 ? 'win' : 'lose', rival: r.id }); }
  }

  /** Gantries, forks and the join onto the next leg. */
  private cross(): void {
    const c = this.car, L = this.leg;
    if (!this.told && L.next.length && c.s > L.length - 700) { this.told = true; this.events.push({ t: 'fork', options: L.next.map((n) => n.spec) }); }
    if (c.s < L.length || !L.next.length) { if (c.s >= L.length - 2 && !L.next.length) this.over = true; return; }
    const n = L.next.length > 1 ? L.next[c.d < 0 ? 0 : 1]! : L.next[0]!;
    c.s -= L.length; c.d = clamp(c.d - n.offset, -n.half + 1, n.half - 1); c.leg = n;
    this.previous = L; this.leg = n;
    if (!n.next.length) this.grow(n);
    this.enter(n);
  }
}

export function newCar(leg: Leg, stats: CarStats): CarState {
  return { leg, s: 0, d: 0, yaw: 0, vs: 0, vd: 0, yawRate: 0, speed: 0, stats, steer: 0, throttle: 0, braking: false, boosting: false, slide: 0, gear: 1, rev: 0.1, nerve: 30, heat: 20, body: stats.bodyMax, draft: 0, flash: 0, ax: 0, ay: 0 };
}
export const nearestLane = (leg: Leg, d: number): number => leg.lane(clamp(Math.round(d / LANE + (leg.spec.lanes - 1) / 2), 0, leg.spec.lanes - 1));
