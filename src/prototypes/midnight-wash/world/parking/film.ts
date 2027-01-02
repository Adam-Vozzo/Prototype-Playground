import { clamp, lerp } from '../../core/rng';
import type { DriveInput } from '../../core/types';
import { Auto } from '../../run/auto';
import { Rig } from '../../sim/car';
import type { Sim } from '../../sim/sim';
import { ARRIVE, LEAVE } from './way';

/** Where the sign stands that you turn in at, in metres along the road, and where you come out again. */
export const TURN = 480, BACK = TURN + 35;
/** Seconds of road before the scene changes, and after. The paint takes the last third of a second of each (Ui.sweep). */
const ROAD = { in: 1.0, out: 1.15 }, PAINT = 0.34;
/** The gear it's driven in from, and where it's let go to. */
const SLOW = 15, OUT = 18, GONE = 24, BRAKE = 15;

/**
 * Pulling into a rest area, and out of it: nobody has the wheel. It's on the road first and in the lot after, or the other way round.
 * Everything you see follows from `part` and `t`, so it can be stopped, skipped or painted again from nothing at any moment.
 */
export class Film {
  part: 'road' | 'lot'; t = 0;
  /** Standing in its bay. Springs and cat take a moment longer. */
  get done(): boolean { return this.what === 'in' && this.part === 'lot' && this.t >= ARRIVE.end; }
  /** So nearly in that the page may start to open. */
  get open(): boolean { return this.what === 'in' && this.part === 'lot' && this.t >= ARRIVE.end - 0.3; }
  /** It's all over. */
  get over(): boolean { return this.part === 'road' ? this.what === 'out' && this.t >= ROAD.out : this.what === 'in' && this.t >= ARRIVE.end + 0.9; }
  /** Time for the paint to come across. */
  get cut(): boolean { return this.what === 'in' ? this.part === 'road' && this.t >= ROAD.in - PAINT : this.part === 'lot' && this.t >= LEAVE.end - PAINT; }
  private auto = new Auto(); private from = 0;
  constructor(readonly what: 'in' | 'out') { this.part = what === 'in' ? 'road' : 'lot'; }
  /** Which way its indicator goes: -1 left, 1 right, 0 off. */
  get blink(): -1 | 0 | 1 { return this.part === 'road' ? (this.what === 'in' ? -1 : this.t < 0.95 ? 1 : 0) : 0; }

  /** The wheel and pedals on the road. Yours come back bit by bit at the end. */
  drive(sim: Sim, dt: number, yours: DriveInput): DriveInput {
    const c = sim.car, L = c.leg, on = this.what === 'in'; if (!this.t) this.from = c.speed; this.t += dt;
    const kerb = -L.at(c.s).half + 1.5, i = this.auto.step(sim, dt, on ? Math.max(SLOW, this.from - BRAKE * this.t) : 60, on ? kerb : L.lane(0));
    if (on) return i; const k = clamp((this.t - 0.6) / (ROAD.out - 0.6), 0, 1); if (!k) return i;
    return { ...yours, steer: lerp(i.steer, yours.steer, k), throttle: k > 0.99 ? yours.throttle : Math.max(yours.throttle, 1 - k), slide: false, boost: false, flash: false };
  }
}

/** How far before the sign somebody at this speed has to start. */
export const before = (v: number): number => { const w = Math.max(SLOW, v - BRAKE * ROAD.in); return ((v + w) / 2) * ROAD.in + 8; };

/** Back on the road after the bay: at the kerb and gathering speed, or already in the slow lane if nobody wanted to watch. Whoever would be in the way then has gone by. */
export function merge(sim: Sim, watched: boolean): void {
  Object.assign(sim.rig, new Rig()); // whatever it was doing as it left the road, sliding say, it's long done with
  const c = sim.car, L = c.leg; c.gear = 2; c.s = Math.max(c.s, BACK); c.d = watched ? -L.at(c.s).half + 1.7 : L.lane(0); c.yaw = c.vd = c.yawRate = c.slide = c.steer = c.ax = c.ay = 0; c.braking = false; c.vs = c.speed = watched ? OUT : GONE;
  sim.traffic = sim.traffic.filter((t) => { const g = t.leg === L ? t.s - c.s : 1e9; return g > 130 || g < -140 || (t.dir < 0 && Math.abs(t.d - L.lane(0)) > 2.6); });
}
