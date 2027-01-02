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
  /** The one dial for all of it: 1 as described, 0.8 a good deal easier, 1.2 a good deal harder. Pace, nerve, corners and mistakes move together. */ hard?: number;
  /** Boss: how many stages, `spirit` each, and how it changes from the second one on. */ rounds?: number; next?: Partial<RivalSkill>[];
}

type Whole = Required<Omit<RivalSkill, 'stats' | 'next'>> & Pick<RivalSkill, 'stats' | 'next'>;
const FILL = { aggression: 0.35, line: 0.6, blocks: 0.25, slides: 0.2, drafts: 0.4, cool: 0.6, rain: 1, tight: 1, tunnels: 0, hard: 1, rounds: 1 };

/** Somebody to race. Same car model, same wheel and pedals as yours; what differs is the person. */
export class Rival {
  readonly car: RivalState;
  readonly rig = new Rig();
  readonly driver: Driver;
  skill: Whole;
  /** 'wait' cruising · 'race' · 'done' beaten, easing off · 'gone' won, off into the night. */
  mood: 'wait' | 'race' | 'done' | 'gone' = 'wait';
  since = 0;
  /** How often it's asked for a race on this road (twice at most), how long ago, and whether it's taken the hint: you left it behind, or didn't answer twice. */
  asked = 0; asking = 0; refused = false;
  private pressure = 0; private slip = 0; private slipKind = 0; private from = 0; private move = 0; private moveFor = 0; private burst = 0; private patience = 0;
  /** Behind you: 1 in your wake, 2 going by, for this much longer, on this side. */
  private plan = 0; private planFor = 0; private hot = false; private clear = true;
  /** At the brakes: 1 going up the inside, 2 running wide after it, for this much longer, on this side; and how long until it dares again. */
  private dive = 0; private diveFor = 0; private inside: -1 | 1 = 1; private spent = 0; private brave = false; private out: -1 | 1 = 1;
  /** Beaten, with you right behind: for how long, and the lane it moves over to. */
  private held = 0; private aside = 0;
  private readonly mods = neutral();
  /** Its numbers, worked out afresh each step into the same object. */
  private readonly stats: CarStats = fractions({ ...BASE_STATS });
  constructor(skill: RivalSkill, leg: Leg, s: number, private rng: Rng) {
    this.skill = fractions({ ...FILL, ...skill }); fractions(this);
    this.car = Object.assign(newCar(leg, this.tune(leg, leg.spec.weather.wet)), { id: skill.id, waiting: true, s, d: leg.lane(0), vs: 30, speed: 30, gear: 4, nerve: 55 });
    this.driver = new Driver({ brave: 0.87, think: 0.09, room: 0.6, line: this.skill.line, slides: 0, wander: 0.12, keys: false, sight: 4 }, rng);
  }
  /** Bosses change from one stage to the next. */
  round(n: number): void { const next = this.skill.next?.[Math.min(n - 2, (this.skill.next?.length ?? 1) - 1)]; if (next) this.skill = { ...this.skill, ...next }; this.car.nerve = 100; this.car.heat = 10; this.since = 0; this.pressure = 0; }

  private tune(leg: Leg, wet: number): CarStats {
    const K = this.skill, sky = 1 + (K.rain - 1) * clamp(wet * 1.2 - 0.2, 0, 1), hills = leg.spec.place === 'touge' || leg.spec.place === 'inner' ? K.tight : 1;
    const s = Object.assign(this.stats, BASE_STATS, K.stats); s.top = K.top + (K.hard - 1) * 14;
    s.grip *= Math.sqrt(K.corner * sky * hills) * (1 + (K.hard - 1) * 0.3); return s;
  }

  /** Behind you: into the tow, wait for the moment, then out and by. How long it waits, and how it goes, is who it is. True while it's going for it. */
  private hunt(gap: number, side: number, sim: Sim, dt: number): boolean {
    const c = this.car, you = sim.car, K = this.skill, D = this.driver, R = this.rng; this.planFor -= dt;
    if (this.plan !== 2) {
      D.wish = you.d; D.wishWeight = gap < -11 ? 0.5 + 0.6 * K.drafts : 0.25; // right up the middle of your wake
      // There's no air in there to cool an engine: before it boils, it leans out for some, or goes.
      this.hot = c.heat > (this.hot ? 30 : 50);
      if (this.hot) { D.wish = you.d + (c.d > you.d ? 1.9 : -1.9); D.wishWeight = 1.1; this.planFor -= dt * 2; }
      if (this.plan === 0) { this.plan = 1; this.planFor = R.range(0.6, 1.6) + 3 * K.drafts - 0.6 * K.aggression; }
      if (gap > -19 && this.planFor <= 0 && this.open(sim)) {
        // Out, to whichever side has the room.
        const half = c.leg.at(c.s + 20, F).half; this.plan = 2; this.planFor = R.range(2.6, 4.2) + K.aggression;
        this.out = half - you.d > half + you.d ? 1 : -1; if (Math.abs(side) > 1.2) this.out = -Math.sign(side) as -1 | 1;
      }
      return false;
    }
    D.wish = clamp(you.d + this.out * (2.5 - 0.35 * K.aggression), -4.6, 4.6); D.wishWeight = 1.1;
    // A dive: later on the brakes than is wise, for one corner.
    if (gap > -14) { D.manner.brave *= 1.05 + 0.07 * K.aggression; D.manner.room *= 0.7; }
    if (this.planFor <= 0 || (gap < -7 && !this.open(sim))) { this.plan = 1; this.planFor = R.range(0.8, 2.4) + 2 * K.drafts * (1 - K.aggression); }
    return true;
  }

  /** Is there road to go by on? Nobody coming the other way who'd get here first. */
  private open(sim: Sim): boolean {
    const c = this.car; if (!c.leg.spec.twoWay) return true;
    const a = along(c); for (const t of sim.cars.list) if (t.dir < 0 && linked(t.leg, c.leg)) { const g = along(t) - a; if (g > 0 && g < (c.speed + t.vs) * 1.9 + 10) return false; }
    return true;
  }

  /** Where the road twists there's no straight to go by on, so it's settled at the brakes: up the inside, later than is wise, and then it has too much speed to hold the inside on the way out. That's your chance to cut back under it. */
  private lunge(gap: number, side: number, dt: number): boolean {
    const c = this.car, K = this.skill, D = this.driver, R = this.rng; this.spent -= dt;
    if (this.dive === 0) {
      if (this.spent > 0 || gap > -3 || gap < -14 || c.speed < 15) return false;
      let k = 0, at = 0; for (let g = 12; g < c.speed * 1.5 + 14; g += 8) { const q = c.leg.at(c.s + g, F).curv; if (Math.abs(q) > Math.abs(k)) { k = q; at = g; } }
      if (Math.abs(k) < 1 / 260 || at < 12) return false;
      const way = Math.sign(k); this.spent = 1.2; if (!R.chance(0.45 + 0.45 * K.aggression) || (c.leg.spec.twoWay && way > 0 && !this.clear)) return false;
      this.dive = 1; this.inside = way as -1 | 1; this.diveFor = (at + 14) / Math.max(12, c.speed);
    }
    this.diveFor -= dt;
    if (this.dive === 1) {
      D.wish = this.inside * (c.leg.at(c.s + 10, F).half - 2.1); D.wishWeight = 1.3; D.manner.brave *= 1.1 + 0.08 * K.aggression; D.manner.room *= 0.6;
      if (this.diveFor <= 0) { this.dive = gap > -2 ? 2 : 0; this.diveFor = R.range(1, 1.7); this.spent = R.range(2.5, 6) - 2 * K.aggression; this.from = c.speed; }
      return true;
    }
    D.wish = -this.inside * (c.leg.at(c.s + 10, F).half - 2.2); D.wishWeight = Math.abs(side) < 2.4 && Math.abs(gap) < 6 ? 0.2 : 0.9; D.cap = this.from - 2 + 4 * K.corner - 3;
    if (this.diveFor <= 0) this.dive = 0;
    return false;
  }

  /** Mistakes: more of them with headlights in the mirrors. A missed gear, a corner taken too deep, or a big stab at the brakes. Each can be seen, and each costs real metres. */
  private errs(gap: number, chased: boolean, dt: number): void {
    const c = this.car, K = this.skill, D = this.driver, R = this.rng;
    this.pressure = clamp(this.pressure + (chased ? dt / ((2 + 7 * K.cool) * K.hard) : -dt / 5), 0, 1.5);
    if (this.slip > 0) this.slip -= dt;
    else if (gap > 2 && ((this.pressure > 1 && R.chance(dt * (1 - 0.7 * K.cool))) || R.chance(dt * 0.05 * (1 - K.cool)))) {
      this.slipKind = R.int(0, 2); this.slip = this.slipKind === 1 ? R.range(1, 1.5) : R.range(0.5, 0.9); this.pressure = 0.15;
      if (this.slipKind === 0) this.rig.cut = this.slip; this.from = c.speed; this.burst = 0;
    }
    if (!(this.slip > 0)) return;
    if (this.slipKind === 0) D.cap = c.speed; // between gears: nothing but noise
    else if (this.slipKind === 1) { D.manner.brave *= 1.12; D.manner.wander = 1.6; if (this.slip < 0.6) D.cap = this.from - 5; } // too deep, and gathers it up
    else D.cap = this.from - 7;
  }

  step(sim: Sim, dt: number): void {
    const c = this.car, you = sim.car, K = this.skill, D = this.driver, R = this.rng;
    const gap = along(c) - along(you), near = linked(c.leg, you.leg), side = near ? -across(c, you) : 0; // gap > 0: it's ahead. side > 0: it's to your right.
    this.since += dt; c.sky = you.sky; c.stats = this.tune(c.leg, c.sky.wet);
    D.wish = null; D.cap = 1e9; D.manner.brave = 0.87 * Math.sqrt(K.corner); D.manner.line = K.line; D.manner.room = 0.9 - 0.4 * K.aggression; D.manner.slides = 0; D.manner.wander = 0.12;
    D.branch = c.leg === you.leg || c.leg === you.leg.from ? (c.leg === you.leg ? sim.heading() : you.leg.twin && you.leg.offset > 0 ? 1 : 0) : null;
    let boost = false;
    if (this.mood === 'wait') {
      // Out for a drive, until you go by. Then it puts its foot down, tucks in behind and asks again. It drives there: leave it standing and it stays there.
      D.manner.brave = 0.6; D.cap = 31; D.wish = c.leg.lane(0); D.wishWeight = 0.5; c.nerve = Math.min(55, c.nerve + (2 + 3.2 * K.nerve) * dt);
      if (this.asked && !this.refused) {
        this.asking += dt; const back = -gap;
        if (this.asking > (this.asked > 1 ? ASK.again : ASK.chase) || back > ASK.left || !near) this.refused = true;
        else if (back > 0) { D.manner.brave = 0.87 * Math.sqrt(K.corner); D.cap = Math.max(20, you.speed + clamp((back - 28) * 0.3, -5, 14)); D.wish = back < 60 ? you.d : null; D.wishWeight = 0.3; boost = back > 40 && c.nerve > (c.boosting ? 0 : 12) && D.limit > c.speed + 3; }
      }
    } else if (this.mood === 'done') {
      D.manner.brave = 0.6; D.cap = Math.max(17, 34 - this.since * 5); D.wish = c.leg.lane(0); D.wishWeight = 0.5;
      // Sat on its bumper for a moment? It moves over, once, and stays there: otherwise you'd push it all the way to the fork, and whoever is next would never turn up.
      if (gap <= 0) this.held = 0; else if (this.held < 1.5) { if (gap < 10 && Math.abs(side) < 1.7) { this.held += dt; this.aside = you.d < (c.leg.lane(0) + c.leg.lane(1)) / 2 ? 1 : 0; } }
      else { D.wish = c.leg.lane(this.aside); D.wishWeight = 1.2; }
    }
    else if (this.mood === 'gone') { c.stats.top *= 1.06; boost = this.since < 3; }
    else {
      // Nothing here knows how to go faster than the car can. It comes back at you with your slipstream, nerve it saved while it led, and your mistakes; you get it back through its own.
      const same = c.leg === you.leg, chased = gap > 3 && gap < 30 && Math.abs(side) < 4;
      this.errs(gap, chased, dt);
      // It waits for you to draw up before going for it. A race starts door to door, not from a head start.
      if (this.since < 8 && gap > 16 && K.rounds < 2) D.cap = Math.max(20, you.speed - 5);
      const bend = Math.abs(c.leg.at(c.s + 30, F).curv), tunnel = c.leg.inTunnel(c.s);
      let go = false;
      if (gap > 2 && gap < 45) {
        // Closing the door: once in a while, early enough to go the other way, never onto somebody alongside.
        this.plan = 0; this.moveFor -= dt;
        if (this.moveFor <= 0 && gap > 9) { this.moveFor = R.range(1.6, 3.4); this.move = R.chance(K.blocks) ? you.d : NaN; }
        if (same && this.move === this.move && gap > 7) { D.wish = this.move; D.wishWeight = 0.35 + 0.5 * K.blocks; }
      } else if (gap <= 2 && gap > -60 && near) go = this.hunt(gap, side, sim, dt);
      else this.plan = 0;
      if (Math.abs(gap) < 5 && Math.abs(side) > 1.9 && Math.abs(side) < 3.4 && K.aggression > 0.6 && R.chance(dt * (K.aggression - 0.5))) { D.wish = you.d; D.wishWeight = 1.4; }
      // Behind on a twisty road it leans on its nerve, as you do: nearer the limit of the same tyres for as long as that lasts, and now and then past it.
      if (gap < -6 && bend > 1 / 420 && !(this.slip > 0)) {
        if (c.nerve > (this.brave ? 4 : 30)) { this.brave = true; c.nerve -= PUSH.cost * dt; D.manner.brave *= PUSH.brave; if (R.chance(dt * 0.05 * (1.4 - K.cool))) { this.slipKind = 1; this.slip = R.range(0.9, 1.4); this.from = c.speed; } } else this.brave = false;
      }
      if (near) { if (this.dive === 0 && c.leg.spec.twoWay) this.clear = this.open(sim); if (this.dive || (gap < -3 && gap > -14)) go = this.lunge(gap, side, dt) || go; } else this.dive = 0;
      D.manner.slides = bend > 1 / 170 ? K.slides : 0;
      // Nerve: spent on going by, and on getting back to you; saved while it leads. It's the same boost as yours, and you can see it burn.
      const room = D.limit - c.speed; this.patience -= dt; this.burst -= dt;
      const keen = (go ? 2.2 : gap < -24 || (gap < 0 && c.nerve > 60) ? 1.4 : gap < 6 ? 0.3 : gap < 22 ? 0.12 : 0.02) * (0.45 + K.nerve) * (tunnel ? 1 + 3 * K.tunnels : 1 - 0.6 * K.tunnels);
      if (this.burst <= 0 && this.patience <= 0 && c.nerve > 22 && c.heat < 56 && room > (gap < 2 && c.nerve > 55 ? 3 : 6) && R.chance(keen * dt * 2)) { this.burst = R.range(1.2, 2.6); this.patience = go ? R.range(1.5, 4) : R.range(3, 6); }
      boost = this.burst > 0 && room > 1.5 && c.heat < 80 && !(this.slip > 0);
      c.nerve = Math.min(100, c.nerve + (2 + 3.2 * K.nerve + 6 * c.draft) * K.hard * dt);
    }
    const seen: Seen[] = sim.seen(c), input = D.step(c, seen, dt, this.rig);
    input.boost = boost;
    drive(c, this.rig, input, this.mods, silent);
    this.rig.worn = damp(this.rig.worn, 0, 3, dt);
  }
}
/** Asking for a race: not again before so many seconds, nor if it can't catch you up in so many, nor once you're so many metres off. */
export const ASK = { again: 11, chase: 30, left: 150 };
/** Cornering on nerve: × how close to the limit it goes, and nerve a second. */
const PUSH = { brave: 1.16, cost: 9 };
const silent = (): void => {}, F = roadFrame();
