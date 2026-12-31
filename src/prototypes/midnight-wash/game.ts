import { clamp } from './core/rng';
import type { DriveInput } from './core/types';
import { Auto } from './run/auto';
import { CLOCK, legNo, LEGS } from './run/night';
import type { Part } from './run/parts';
import { Run, type Moment } from './run/run';
import { type GarageCar, load, type Save, store, unlock } from './run/save';
import { Sim } from './sim/sim';

export type Phase = 'title' | 'garage' | 'drive' | 'reward' | 'parking' | 'over' | 'dawn';
const COAST: DriveInput = { steer: 0, throttle: 0, brake: 0, slide: false, boost: false, flash: false, lookBack: false };

/** The whole evening: which screen is up, the current run, and the sim it drives. No drawing in here. */
export class Game {
  phase: Phase = 'title';
  run: Run;
  sim: Sim;
  paused = false;
  readonly save: Save;
  /** What the finished night changed: new keys, and whether it was the best yet. For the last page. */
  news: { cars: GarageCar[]; best: boolean; first: boolean } = { cars: [], best: false, first: false };
  /** How fast time runs: eases to a stop when a page opens and back up when it closes, so you're never thrown into a corner. */
  pace = 1;
  /** The view and UI hook in here. */
  onPhase: () => void = () => {};
  /** A new sim was made: throw away the old road. */
  onRoad: () => void = () => {};
  /** A change of scene: the UI sweeps paint across and calls back while it's covered. */
  turn: (change: () => void) => void = (f) => f();
  private turning = false;
  private auto = new Auto();
  /** Seconds until the page that's coming (the choice after a duel, the end) opens. */
  private due = 0; private logged = false;

  constructor(seed = 1) { this.save = load(); this.run = new Run(seed); this.sim = this.drive(); this.hello(); }
  private drive(): Sim { const s = this.run.stats(); return new Sim(this.run.plan, s, (id) => this.run.rival(id), this.run.seed, { mods: this.run.mods(), nerve: 35 }); }
  /** The very first leg is announced before anyone's listening. */
  private hello(): void { for (const e of this.sim.events) this.run.handle(this.sim, e); }
  /** Put another run under the wheels, e.g. a fixed one for tests. */
  use(run: Run): void { this.run = run; this.sim = this.drive(); this.due = 0; this.logged = false; this.pace = 1; this.paused = false; this.hello(); this.onRoad(); }
  go(phase: Phase): void { this.phase = phase; this.onPhase(); }

  /** A quiet road to look at behind the title. */
  attract(): void {
    const run = new Run(41, { car: this.save.car }); this.use(run); run.said.length = 0;
    this.sim.car.s = 420; this.sim.car.vs = this.sim.car.speed = 34; this.go('title');
  }
  /** A night somebody sent you a link to: the first one you drive. */
  invited = 0;
  begin(seed = this.invited || 1 + ((Math.random() * 999999) | 0)): void {
    const s = this.save, first = s.nights === 0 && !this.invited; this.invited = 0;
    this.use(new Run(first ? 1996 : seed, { car: s.car, glove: s.glove || undefined, seenSunrise: s.dawns > 0, first, known: Object.fromEntries(Object.entries(s.met).map(([id, m]) => [id, m.beaten + m.lost])), bested: Object.fromEntries(Object.entries(s.met).map(([id, m]) => [id, m.beaten])) })); this.go('drive');
  }

  /** One frame of the evening. The driver has the wheel only while driving. */
  step(dt: number, input: DriveInput): void {
    const run = this.run, sim = this.sim, open = this.phase === 'reward' || this.phase === 'parking';
    if (this.paused || open || this.phase === 'garage') { this.pace = 0; return; }
    this.pace = Math.min(1, this.pace + dt / 0.9);
    const t = dt * (0.12 + 0.88 * this.pace * this.pace);
    if (this.phase === 'title') { if (sim.car.s > sim.leg.length - 1200) { sim.car.s = 420; this.onRoad(); } sim.advance(dt, this.auto.step(sim, dt, 34)); return; }
    if (this.phase === 'dawn') { sim.quiet = true; sim.advance(dt, this.auto.step(sim, dt, 33)); return; }
    if (this.phase === 'over') { sim.advance(dt, this.auto.step(sim, dt, 24)); return; }
    // Bosses don't take "maybe": get near one and it starts.
    const r = sim.rival, c = sim.car;
    if (r?.waiting && sim.leg.spec.kind === 'boss' && c.s > 900 && Math.abs(Sim.along(r) - Sim.along(c)) < 65) input = { ...input, flash: true };
    // Whoever you last raced clears off before the next one turns up. Left alone they'd idle along just ahead of a slow driver, and the boss would never come.
    const old = sim.foe, now = c.leg.spec.rival;
    if (old && now && old.skill.id !== now && (old.mood === 'gone' || old.mood === 'done') && c.s > 60) { const gap = Sim.along(old.car) - Sim.along(c); if (gap > 130 || gap < -45) sim.foe = null; else if (old.mood === 'gone') old.car.s += 14 * dt; }
    if (run.ended && !sim.over) input = run.ended.how === 'dawn' ? input : { ...COAST, steer: input.steer, throttle: 0.3 };
    sim.advance(t, input);
    for (let i = 0; i < sim.events.length; i++) run.handle(sim, sim.events[i]!);
    run.update(sim, t);
    run.clock = this.clock;
    this.after(dt);
  }
  /** Minutes after 21:00, now. */
  get clock(): number {
    const c = this.sim.car, spec = c.leg.spec, n = legNo(spec.id), from = CLOCK[n - 1];
    const span = n > LEGS ? 24 : from === spec.clock ? CLOCK[n]! - from : 48;
    return spec.clock + clamp(c.s / c.leg.length, 0, 1) * span;
  }

  private wait(dt: number, seconds: number): boolean { if (!this.due) this.due = seconds; this.due = Math.max(0, this.due - dt); if (this.due <= 0.0001) { this.due = 0; return true; } return false; }
  private after(dt: number): void {
    const run = this.run;
    if (run.ended) {
      if (!this.logged) this.finish();
      if (this.wait(dt, run.ended.how === 'dawn' ? 2.5 : run.ended.how === 'wrecked' ? 1.9 : 3.4)) this.go(run.ended.how === 'dawn' ? 'dawn' : 'over');
    } else if (run.reward) { if (this.wait(dt, 1.7)) this.go('reward'); }
    else if (run.shop && this.sim.car.s > 420) { if (!this.turning) { this.turning = true; this.turn(() => { this.turning = false; if (this.phase === 'drive' && run === this.run) this.go('parking'); }); } }
    else if (this.sim.over) this.go('over');
  }
  private finish(): void {
    this.logged = true; const s = this.save, best = Math.max(0, ...s.best.map((b) => b.km)), dawns = s.dawns;
    this.run.log(s); this.news = { cars: unlock(s), best: s.nights > 1 && this.run.km > best, first: dawns === 0 && s.dawns > 0 }; store(s);
  }

  choose(part: Part | null): void { this.run.choose(part, this.sim); this.go('drive'); }
  leave(): void { this.run.leaveShop(this.sim); this.go('drive'); }
  /** Empties what the run has to say. */
  *hear(): Generator<Moment> { while (this.run.said.length) yield this.run.said.shift()!; }
  keep(): void { store(this.save); }
}
