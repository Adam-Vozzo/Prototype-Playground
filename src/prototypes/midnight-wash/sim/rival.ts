import type { Leg } from '../core/leg';
import { fractions, roadFrame } from '../core/fractions';
import { Rng, clamp, damp } from '../core/rng';
import type { CarStats, RivalState } from '../core/types';
import { BASE_STATS, Rig, drive, newCar } from './car';
import { Driver, type Seen } from './driver';
import { neutral } from './mods';
import { across, along, linked } from './road';
import type { Sim } from './sim';

/** How a rival drives. The first five are needed; the rest (0–1 unless said) give it a character and have sensible defaults. */
export interface RivalSkill {
  id: string;
  /** m/s flat out (yours is ~62 to start). */ top: number;
  /** × your sort of cornering, 0.8 clumsy … 1.15 uncanny. */ corner: number;
  /** How freely it boosts. */ nerve: number;
  /** 100 = standard. */ spirit: number;
  /** Any CarStats to change: a heavy bruiser, a tail-happy light one. */ stats?: Partial<CarStats>;
  /** Squeezes past close, dives late, shoulders you. */ aggression?: number;
  /** Uses the whole road through corners, rather than its lane. */ line?: number;
  /** Moves across when you come up behind. */ blocks?: number;
  /** Slides for show and for corners. */ slides?: number;
  /** Tucks into your slipstream before pulling out. */ drafts?: number;
  /** 1 never cracks; 0 brakes late, clips walls and lifts when you fill its mirrors. */ cool?: number;
  /** × its pace in the rain, and in tight corners. 1 = no different. */ rain?: number; tight?: number;
  /** Saves its boost for tunnels. */ tunnels?: number;
  /** Boss: how many rounds, and how it changes from the second one on. */ rounds?: number; next?: Partial<RivalSkill>[];
}

type Whole = Required<Omit<RivalSkill, 'stats' | 'next'>> & Pick<RivalSkill, 'stats' | 'next'>;
const FILL = { aggression: 0.35, line: 0.6, blocks: 0.25, slides: 0.2, drafts: 0.4, cool: 0.6, rain: 1, tight: 1, tunnels: 0, rounds: 1 };

/** Somebody to race. Same car model, same wheel and pedals as yours; what differs is the person. */
export class Rival {
  readonly car: RivalState;
  readonly rig = new Rig();
  readonly driver: Driver;
  skill: Whole;
  /** 'wait' cruising · 'race' · 'done' beaten, easing off · 'gone' won, off into the night. */
  mood: 'wait' | 'race' | 'done' | 'gone' = 'wait';
  since = 0;
  /** Asked for a race and not been answered. */
  asked = false;
  private pressure = 0; private slip = 0; private slipKind = 0; private move = 0; private moveFor = 0; private tuck = 0; private burst = 0; private patience = 0;
  private readonly mods = neutral();
  /** Its numbers, worked out afresh each step into the same object. */
  private readonly stats: CarStats = fractions({ ...BASE_STATS });
  constructor(skill: RivalSkill, leg: Leg, s: number, private rng: Rng) {
    this.skill = fractions({ ...FILL, ...skill }); fractions(this);
    this.car = Object.assign(newCar(leg, this.tune(leg)), { id: skill.id, waiting: true, s, d: leg.lane(0), vs: 30, speed: 30, gear: 4, nerve: 55 });
    this.driver = new Driver({ brave: 0.87, think: 0.16, room: 0.45, line: this.skill.line, slides: 0, wander: 0.12, keys: false, sight: 3.1 }, rng);
  }
  /** Bosses change between rounds. */
  round(n: number): void { const next = this.skill.next?.[Math.min(n - 2, (this.skill.next?.length ?? 1) - 1)]; if (next) this.skill = { ...this.skill, ...next }; this.car.nerve = 100; this.car.heat = 10; this.since = 0; this.pressure = 0; }

  private tune(leg: Leg): CarStats {
    const K = this.skill, sky = 1 + (K.rain - 1) * clamp(leg.spec.weather.wet * 1.2 - 0.2, 0, 1), hills = leg.spec.place === 'touge' || leg.spec.place === 'inner' ? K.tight : 1;
    const s = Object.assign(this.stats, BASE_STATS, K.stats); s.top = K.top;
    s.grip *= Math.sqrt(K.corner * sky * hills); return s;
  }

  step(sim: Sim, dt: number): void {
    const c = this.car, you = sim.car, K = this.skill, D = this.driver, R = this.rng;
    const gap = along(c) - along(you), near = linked(c.leg, you.leg), side = near ? -across(c, you) : 0; // gap > 0: it's ahead. side > 0: it's to your right.
    this.since += dt; c.stats = this.tune(c.leg);
    D.wish = null; D.cap = 1e9; D.manner.brave = 0.87 * Math.sqrt(K.corner); D.manner.line = K.line; D.manner.room = 0.75 - 0.5 * K.aggression; D.manner.slides = 0; D.manner.wander = 0.12;
    D.branch = c.leg === you.leg || c.leg === you.leg.from ? (c.leg === you.leg ? sim.heading() : you.leg.twin && you.leg.offset > 0 ? 1 : 0) : null;
    let boost = false;
    if (this.mood === 'wait') {
      // Out for a drive. If you go by without a word, it may have one for you.
      D.manner.brave = 0.6; D.cap = this.asked && gap < -14 ? Math.min(c.stats.top, you.speed + 5) : 31; D.wish = c.leg.lane(0); D.wishWeight = 0.5;
    } else if (this.mood === 'done') { D.manner.brave = 0.6; D.cap = Math.max(17, 34 - this.since * 5); D.wish = c.leg.lane(0); D.wishWeight = 0.5; }
    else if (this.mood === 'gone') { c.stats.top *= 1.06; boost = this.since < 3; }
    else {
      // Nobody likes headlights filling the mirrors.
      const chased = gap > 3 && gap < 26 && Math.abs(side) < 4;
      this.pressure = clamp(this.pressure + (chased ? dt / (3.5 + 9 * K.cool) : -dt / 5), 0, 1.5);
      if (this.slip > 0) this.slip -= dt;
      else if (this.pressure > 1 && R.chance(dt * (0.7 - 0.55 * K.cool))) { this.slip = R.range(0.6, 1.3); this.slipKind = R.int(0, 2); this.pressure = 0.2; }
      if (this.slip > 0) { if (this.slipKind === 0) D.cap = c.speed - 3; else if (this.slipKind === 1) { D.manner.brave *= 1.14; D.manner.wander = 1.3; } else D.manner.wander = 1.8; }
      // It waits for you to draw up before going for it. A race starts door to door, not from a head start.
      if (this.since < 8 && gap > 16 && K.rounds < 2) D.cap = Math.max(20, you.speed - 5);
      // The odd elastic band, and never more than you'd put down to a good exit.
      const surge = this.skill.rounds > 1 && this.since < 9 && gap < -15 ? 0.05 : 0;
      c.stats.top *= 1 + clamp(-(gap - 10) / 900, -0.07, 0.025) + surge; D.manner.brave *= c.leg.spec.place === 'touge' ? 0.93 * Math.pow(K.corner, K.corner > 1 ? -0.25 : 0.5) - clamp((gap - 8) / 260, -0.04, 0.16) : 1 - clamp((gap - 14) / 380, -0.03, 0.12); // the pass is all corners, and a metre there is a longer time
      c.stats.accel *= 1 + clamp(-gap / 500, -0.12, 0.12) + surge * 2 - (this.since < 3 && gap > 0 ? 0.2 : 0);
      if (gap > 4 && gap < 45 && you.speed > c.speed - 2 && c.leg === you.leg) {
        // Closing the door: once in a while, early enough to go the other way, never onto somebody alongside.
        this.moveFor -= dt;
        if (this.moveFor <= 0 && gap > 9) { this.moveFor = R.range(1.6, 3.4); this.move = R.chance(K.blocks) ? you.d : NaN; }
        if (this.move === this.move && gap > 7) { D.wish = this.move; D.wishWeight = 0.35 + 0.5 * K.blocks; }
      } else if (gap < -7 && gap > -70 && c.leg === you.leg) {
        // Tuck in, get the tow, pull out.
        this.tuck += dt; const long = 1.5 + 4 * K.drafts;
        if (R.chance(K.drafts * dt * 2 + 0.002) || (this.tuck < long && K.drafts > 0.3)) { D.wish = you.d; D.wishWeight = 0.5 * K.drafts; if (gap > -13) D.cap = you.speed + 0.5; }
        if (this.tuck > long + 4) this.tuck = 0;
      } else this.tuck = 0;
      if (Math.abs(gap) < 5 && Math.abs(side) > 1.9 && Math.abs(side) < 3.4 && K.aggression > 0.6 && R.chance(dt * (K.aggression - 0.5))) { D.wish = you.d; D.wishWeight = 1.4; }
      const bend = Math.abs(c.leg.at(c.s + 30, F).curv);
      D.manner.slides = bend > 1 / 170 ? K.slides : 0;
      // Boost: with room to use it, when it's behind or you're close. Spent in bursts.
      const tunnel = c.leg.inTunnel(c.s), room = D.limit - c.speed;
      this.patience -= dt; this.burst -= dt;
      const keen = (gap < 6 ? 0.55 : gap < 25 ? 0.28 : 0.05) * (0.4 + K.nerve) * (tunnel ? 1 + 3 * K.tunnels : 1 - 0.75 * K.tunnels);
      if (this.burst <= 0 && this.patience <= 0 && c.nerve > 30 && c.heat < 62 && room > 7 && R.chance(keen * dt * 2)) { this.burst = R.range(1, 2.6); this.patience = R.range(3, 7); }
      boost = this.burst > 0 && room > 3 && c.heat < 92;
      c.nerve = Math.min(100, c.nerve + (1.6 + 3.2 * K.nerve + 6 * c.draft) * dt);
    }
    const seen: Seen[] = sim.seen(c), input = D.step(c, seen, dt, this.rig);
    input.boost = boost;
    drive(c, this.rig, input, this.mods, silent);
    this.rig.worn = damp(this.rig.worn, 0, 3, dt);
  }
}
const silent = (): void => {}, F = roadFrame();
