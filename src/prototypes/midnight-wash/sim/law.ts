import { Rng, clamp } from '../core/rng';
import type { Leg } from '../core/leg';
import type { CarState } from '../core/types';
import { BASE_STATS, Rig, drive, newCar } from './car';
import { Driver } from './driver';
import { neutral } from './mods';
import { along, forward, linked } from './road';
import type { Sim } from './sim';
import type { Npc } from './traffic';

/** One patrol car that has made up its mind about you. */
interface Cop { npc: Npc; car: CarState; rig: Rig; driver: Driver }

/** Police on patrol legs: they cruise with the traffic, notice, chase and can be lost. */
export class Law {
  private cops: Cop[] = [];
  /** 0–1: how sure they are it was you. */
  private notice = 0;
  private nextAt = 0;
  /** They've had their word with you tonight; or you've only just shaken them. */
  private calm = 0;
  private readonly mods = neutral();
  constructor(private rng: Rng) {}

  begin(sim: Sim, leg: Leg): void {
    const on = leg.spec.kind === 'patrol';
    if (on && !sim.law.on) { this.nextAt = leg.start + (sim.car?.s ?? 0) + 380; this.calm = 0; }
    sim.law.on = on || this.cops.length > 0;
  }
  /** You did something daft in front of them. */
  saw(sim: Sim, much: number): void { if (sim.law.on && this.near(sim) < 130) this.notice += much * sim.mods.notice; }

  private near(sim: Sim): number {
    let best = 1e9; const here = along(sim.car);
    for (const t of sim.cars.list) if (t.kind === 'police' && linked(t.leg, sim.car.leg)) best = Math.min(best, Math.abs(along(t) - here));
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
    // Bends and buildings hide you sooner than distance does.
    const sight = { touge: 42, inner: 58, coast: 70, bayshore: 78 }[you.leg.spec.place];
    // Going slowly for a hairpin isn't pulling over.
    const hills = you.leg.spec.place === 'touge', stopped = hills ? 11 : 22, reach = hills ? 13 : 20;
    let close = 0, far = true;
    for (const p of this.cops) {
      const c = p.car, gap = here - along(c), D = p.driver;
      c.stats.top = you.stats.top * (gap > 24 ? (you.leg.spec.place === 'bayshore' ? 0.9 : 0.965) : 1);
      D.branch = c.leg === you.leg ? sim.heading() : c.leg === you.leg.from ? (you.leg.offset > 0 ? 1 : 0) : null;
      D.cap = gap < 12 ? Math.max(12, you.speed + (gap - 8) * 0.6) : 1e9; D.wish = gap < 60 && gap > 0 ? you.d : null; D.wishWeight = 0.3;
      D.manner.brave = hills ? 0.79 : 0.85;
      const input = D.step(c, sim.seen(c), dt, p.rig); input.boost = gap > 60 && gap < 130 && c.heat < 60 && D.limit > c.speed + 8; c.nerve = 60;
      drive(c, p.rig, input, this.mods, () => {});
      sim.keep(c, p.rig, false);
      const t = p.npc; t.leg = c.leg; t.s = c.s; t.d = c.d; t.vs = c.vs; t.vd = c.vd; t.yaw = c.yaw; t.speed = c.speed; t.braking = c.braking;
      if (Math.abs(gap) < Math.abs(law.gap)) law.gap = gap;
      if (Math.abs(gap) < reach) close++;
      if (Math.abs(gap) < sight && linked(c.leg, you.leg)) far = false;
    }
    law.caught = clamp(law.caught + (close ? (you.speed < stopped ? 26 : 6.5) * close : -6) * dt, 0, 100);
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
    const car: CarState = { ...newCar(who.leg, { ...BASE_STATS, top: 64, accel: 12, grip: 14, mass: 1500, loose: 0.2 }), s: who.s, d: who.d, vs: who.vs, vd: 0, speed: who.vs, gear: 3, nerve: 60 };
    this.cops.push({ npc: who, car, rig: new Rig(), driver: new Driver({ brave: 0.85, think: 0.22, room: 0.5, line: 0.3, slides: 0, wander: 0.3, keys: false, sight: 2.6 }, this.rng) });
    sim.law.lost = 0; this.notice = 0;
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
