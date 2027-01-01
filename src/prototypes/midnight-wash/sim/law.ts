import { fractions } from '../core/fractions';
import { Rng, clamp, lerp, smooth } from '../core/rng';
import type { Leg } from '../core/leg';
import type { CarState, PlaceId } from '../core/types';
import { BASE_STATS, Rig, drive, newCar } from './car';
import { Driver } from './driver';
import { neutral } from './mods';
import { along, forward, linked } from './road';
import type { Sim } from './sim';
import type { Npc } from './traffic';

const silent = (): void => {};

/** One patrol car that has made up its mind about you. */
interface Cop { npc: Npc; car: CarState; rig: Rig; driver: Driver; /** -1 thinking about breakfast … 1 made for this. */ keen: number }

/** How they hunt, per place: metres they can see you over, about how many metres count as having you, pace fresh and tired (× your top speed; share of the grip they use), and how much of that they give up in bends right behind you, not wanting an accident. `vary`: how much better or worse than that the one you meet may be. Bends and buildings hide you sooner than distance does. */
const HUNT: Record<PlaceId, { sight: number; reach: number; top: [number, number]; brave: [number, number]; shy: number; vary: number; slack: [number, number] }> = {
  bayshore: { sight: 74, reach: 18, top: [0.99, 0.85], brave: [0.9, 0.7], shy: 0, vary: 0.08, slack: [0.2, 0] },
  inner: { sight: 68, reach: 18, top: [1.01, 0.92], brave: [0.9, 0.78], shy: 0.05, vary: 0.1, slack: [0.4, 0.3] },
  coast: { sight: 94, reach: 21, top: [1.06, 1.02], brave: [0.96, 0.88], shy: 0.05, vary: 0.16, slack: [0.7, 0.7] },
  touge: { sight: 54, reach: 17, top: [1, 0.96], brave: [0.84, 0.76], shy: 0.14, vary: 0.2, slack: [0.3, 0] },
};

/**
 * What a `slack` of 1 takes off how far they see, how near counts as having you, the grip and pace they dare use, and how fast they catch you.
 * Each place has its [early, late]: before eleven they've only just come on shift and a beginner gets away about half the time, and by two they know the road.
 * Empty roads favour them, so the open coast, hard enough by itself late on, keeps some.
 */
const SLACK = { sight: 0.1, reach: 0.1, brave: 0.03, top: 0.02, rate: 0.15 };

/** Police on patrol legs: they cruise with the traffic, notice, chase and can be lost. */
export class Law {
  private cops: Cop[] = [];
  /** 0–1: how sure they are it was you. */
  private notice = 0;
  private nextAt = 0;
  /** Seconds this chase has lasted. */
  private since = 0;
  /** They've had their word with you tonight; or you've only just shaken them. */
  private calm = 0;
  private readonly mods = neutral();
  constructor(private rng: Rng) { fractions(this); }

  begin(sim: Sim, leg: Leg): void {
    const on = leg.spec.kind === 'patrol';
    if (on && !sim.law.on) { this.nextAt = leg.start + (sim.car?.s ?? 0) + 380; this.calm = 0; }
    sim.law.on = on || this.cops.length > 0;
  }
  /** You did something daft in front of them. */
  saw(sim: Sim, much: number): void { if (sim.law.on && this.near(sim) < 130) this.notice += much * sim.mods.notice; }

  private near(sim: Sim): number {
    let best = 1e9; const here = along(sim.car);
    for (const t of sim.cars.list) if (t.kind === 'police' && linked(t.leg, sim.car.leg)) { const g = Math.abs(along(t) - here); if (g < best) best = g; }
    return best;
  }

  step(sim: Sim, dt: number): void {
    const law = sim.law, you = sim.car, here = along(you);
    if (!law.on) return;
    this.calm = Math.max(0, this.calm - dt);
    const patrol = you.leg.spec.kind === 'patrol';
    if (patrol && !sim.quiet && here + 520 > this.nextAt && you.s + 520 < you.leg.length - 300) {
      this.nextAt = here + 520 + this.rng.range(650, 1000);
      const s = you.s + 520; if (!sim.cars.list.some((t) => t.leg === you.leg && Math.abs(t.s - s) < 20)) sim.cars.add(you.leg, s, this.rng.int(0, forward(you.leg) - 1), 'police', you.leg.spec.twoWay ? 15 : 22);
    }
    // Noticing takes a moment, and slowing down as you go by is enough.
    const legal = you.leg.spec.place === 'touge' ? 21 : you.leg.spec.twoWay ? 30 : 40, near = this.near(sim);
    if (!this.cops.length) {
      const fast = clamp((you.speed - legal) / 14, 0, 1.4);
      this.notice = clamp(this.notice + (near < 95 && this.calm <= 0 ? fast * 0.75 * sim.mods.notice : -0.25) * dt, 0, 1.2);
      if (this.notice >= 1 && this.calm <= 0) this.start(sim);
    }
    law.chasing = this.cops.length; law.gap = Infinity;
    if (!this.cops.length) { law.caught = Math.max(0, law.caught - 8 * dt); if (!patrol) law.on = law.caught > 0; return; }
    // Keen at first, less so with every minute of paperwork this is turning into: nobody chases for ever.
    this.since += dt;
    const place = you.leg.spec.place, H = HUNT[place], tired = smooth(12, 46, this.since), slack = lerp(H.slack[0], H.slack[1], smooth(110, 400, you.leg.spec.clock)), reach = H.reach * (1 - SLACK.reach * slack), sight = H.sight * (1 - SLACK.sight * slack) * (1 - 0.35 * tired - 0.3 * smooth(50, 85, this.since)), stopped = place === 'touge' ? 11 : 22;
    let close = 0, far = true;
    for (const p of this.cops) {
      const c = p.car, gap = here - along(c), D = p.driver;
      c.sky = you.sky; c.stats.top = you.stats.top * (lerp(H.top[0], H.top[1], tired) - SLACK.top * slack + p.keen * H.vary * 0.4);
      D.branch = c.leg === you.leg ? sim.heading() : c.leg === you.leg.from ? (you.leg.offset > 0 ? 1 : 0) : null;
      D.cap = gap < 12 ? Math.max(12, you.speed + (gap - 8) * 0.6) : 1e9; D.wish = gap < 60 && gap > 0 ? you.d : null; D.wishWeight = 0.3;
      D.manner.brave = p.keen * H.vary + lerp(H.brave[0], H.brave[1], tired) - SLACK.brave * slack - H.shy * (gap > 0 ? 1 - smooth(6, 24, gap) : 0);
      const input = D.step(c, sim.seen(c), dt, p.rig); input.boost = tired < 0.5 && gap > 22 && gap < 90 && c.heat < 60 && D.limit > c.speed + 8; c.nerve = 60;
      drive(c, p.rig, input, this.mods, silent);
      sim.keep(c, p.rig, false);
      const t = p.npc; t.leg = c.leg; t.s = c.s; t.d = c.d; t.vs = c.vs; t.vd = c.vd; t.yaw = c.yaw; t.speed = c.speed; t.braking = c.braking;
      if (Math.abs(gap) < Math.abs(law.gap)) law.gap = gap;
      close = Math.max(close, 1 - smooth(reach * 0.55, reach * 1.45, Math.abs(gap)));
      if (Math.abs(gap) < sight && linked(c.leg, you.leg)) far = false;
    }
    law.caught = clamp(law.caught + lerp(-6, you.speed < stopped ? 26 : lerp(7, 4, tired) * (1 - SLACK.rate * slack), close) * dt, 0, 100);
    law.lost = clamp(law.lost + (far ? (sim.mods.shake * (you.leg.inTunnel(you.s) ? 2 : 1)) / 4 : -0.4) * dt, 0, 1);
    if (law.caught >= 100) { this.stand(sim, 1e9); sim.events.push({ t: 'police', phase: 'caught' }); }
    else if (law.lost >= 1 || !this.cops.length) { this.stand(sim, 14); sim.events.push({ t: 'police', phase: 'lost' }); }
  }

  private start(sim: Sim): void {
    const you = sim.car, here = along(you);
    let who: Npc | null = null;
    for (const t of sim.cars.list) if (t.kind === 'police' && !t.siren && !t.hurt && linked(t.leg, you.leg) && t.dir > 0 && (!who || Math.abs(along(t) - here) < Math.abs(along(who) - here))) who = t;
    if (!who) { this.notice = 0; return; }
    who.siren = true; who.blinker = 0;
    const car: CarState = Object.assign(newCar(who.leg, { ...BASE_STATS, top: 64, accel: 12, grip: 14, mass: 1500, loose: 0.2 }), { s: who.s, d: who.d, vs: who.vs, vd: 0, speed: who.vs, gear: 3, nerve: 60 });
    this.cops.push({ keen: this.rng.range(-1, 1), npc: who, car, rig: new Rig(), driver: new Driver({ brave: 0.85, think: 0.22, room: 0.5, line: 0.3, slides: 0, wander: 0.3, keys: false, sight: 2.6 }, this.rng) });
    sim.law.lost = 0; this.notice = 0; this.since = 0;
    sim.events.push({ t: 'police', phase: 'spotted' });
  }
  /** Sirens off, back to the slow lane. */
  private stand(sim: Sim, rest: number): void {
    for (const p of this.cops) { p.npc.siren = false; p.npc.lane = p.npc.from = 0; p.npc.like = 20; p.npc.move = 1; p.npc.vs = Math.min(p.npc.vs, 30); }
    this.cops.length = 0; this.calm = rest; this.notice = 0; sim.law.lost = 0; sim.law.caught = rest > 1000 ? 0 : sim.law.caught; sim.law.chasing = 0;
  }
  /** A cop hit something: everyone else needs its real car, not the picture of it. */
  bodyOf(t: Npc): { car: CarState; rig: Rig } | null { return this.cops.find((p) => p.npc === t) ?? null; }
}
