import { CHARMS, theirSkin, wonAll } from './run/charms';
import { rivalById, RIVALS } from './run/rivals';
import { clamp } from './core/rng';
import type { DriveInput } from './core/types';
import { Auto } from './run/auto';
import { CLOCK, legNo, LEGS } from './run/night';
import { type Part, partById } from './run/parts';
import { type Kept, Run, type Moment, type Worn } from './run/run';
import { type GarageCar, load, type Save, catchUp, gloveGrade, moved, stash, stashed, stashedWorn, stashWorn, store, unlock } from './run/save';
import { Sim } from './sim/sim';
import { before, Film, merge, TURN } from './world/parking/film';
import { Visit } from './world/shrine/visit';

export type Phase = 'title' | 'garage' | 'drive' | 'reward' | 'parking' | 'over' | 'dawn' | 'shrine';
const COAST: DriveInput = { steer: 0, throttle: 0, brake: 0, slide: false, boost: false, flash: false, lookBack: false };

/** The whole evening: which screen is up, the current run, and the sim it drives. No drawing in here. */
export class Game {
  phase: Phase = 'title';
  run: Run;
  sim: Sim;
  paused = false;
  readonly save: Save;
  /** What the finished night changed: new keys, and whether it was the best yet. For the last page. */
  news: { cars: GarageCar[]; /** What rivals race in, yours from tonight. */ skins: NonNullable<ReturnType<typeof theirSkin>>[]; best: boolean; first: boolean } = { cars: [], skins: [], best: false, first: false };
  /** How fast time runs: eases to a stop when a page opens and back up when it closes, so you're never thrown into a corner. */
  pace = 1;
  /** How fast the road's clock runs against yours: 1, or less while it eases back in and when the night ends in a wreck. */
  rate = 1;
  /** The view and UI hook in here. */
  onPhase: () => void = () => {};
  /** A new sim was made: throw away the old road. */
  onRoad: () => void = () => {};
  /** A change of scene: the UI sweeps paint across and calls back while it's covered. */
  turn: (change: () => void) => void = (f) => f();
  /** Whether you get to see the car pull into a rest area and out again. Off, it's a plain change of scene, as with reduced motion and in tests without a picture. */
  films = false;
  /** The one that's on. */
  film: Film | null = null;
  /** You're at the shrine: how far along it is. */
  visit: Visit | null = null;
  private auto = new Auto();
  /** Seconds until the page that's coming (the choice after a duel, the end) opens. */
  private due = 0; private logged = false; /** Which road tonight was last written down on, and how long ago the car died. */ private noted = ''; private dead = 0;
  /** A night you put down and can pick up again: where it was, or null. */
  kept: Kept | null = null;

  constructor(seed = 1) { this.save = load(); this.kept = this.found(); this.run = new Run(seed); this.sim = this.drive(); this.hello(); }
  private drive(): Sim { const s = this.run.stats(); return new Sim(this.run.plan, s, (id) => this.run.rival(id), this.run.seed, { mods: this.run.mods(), nerve: 35, lives: this.run.lives }); }
  private found(): Kept | null { const k = stashed() as Kept | null; return k && Run.unpack(k) ? k : null; }
  /** The game's open twice: take over whatever the other one has saved, or the next thing saved here would throw it away. True if anything that's on a page has changed. */
  sync(): boolean {
    const book = catchUp(this.save); if (this.phase !== 'title' && this.phase !== 'garage') return false;
    if (!moved()) return book; this.kept = this.found(); return true;
  }
  /** The very first leg is announced before anyone's listening. */
  private hello(): void { for (const e of this.sim.events) this.run.handle(this.sim, e); }
  /** Put another run under the wheels, e.g. a fixed one for tests. */
  use(run: Run): void { this.run = run; this.sim = this.drive(); this.due = 0; this.logged = false; this.noted = run.leg.id; this.dead = 0; this.pace = 1; this.paused = false; this.film = null; this.hello(); this.onRoad(); }
  go(phase: Phase): void { this.gifts = null; if (phase === 'shrine') this.visit = new Visit(this.save.car, this.phase === 'garage' ? 'garage' : 'title', this.films); else this.visit = null; this.phase = phase; this.onPhase(); }

  /** Another go at the shrine's door, from where you stand. */
  another(): void { const V = this.visit; if (!V) return; this.visit = new Visit(V.came, V.from, false); this.visit.again = true; this.onPhase(); }

  /** A quiet road to look at behind the title. */
  attract(): void {
    const run = new Run(41, { car: this.save.car, calm: true }); this.use(run); run.said.length = 0;
    this.sim.car.s = 420; this.sim.car.vs = this.sim.car.speed = 34; this.go('title');
  }
  begin(seed = 1 + ((Math.random() * 999999) | 0)): void {
    const s = this.save, first = s.nights === 0; this.tonight(null);
    this.use(new Run(first ? 1996 : seed, { car: s.car, ups: { ...s.ups }, glove: s.glove && (partById(s.glove)?.tier ?? 9) <= gloveGrade(s) ? s.glove : undefined, first, dawns: s.dawns, bested: Object.fromEntries(Object.entries(s.met).map(([id, m]) => [id, m.beaten])) })); if (first) this.welcome(); this.greet = first ? 3.6 : 0; this.go('drive');
  }
  /** The very first road waits for you to find the wheel or the gas: the car rolls by itself and nobody slow gets near you in your lane. What's left of it, in seconds, runs out once you're on the gas, and at once when you steer. */
  private greet = 0;
  private hold(dt: number, i: DriveInput): void {
    const c = this.sim.car; this.greet -= Math.abs(i.steer) > 0.25 ? 10 * dt : i.throttle > 0 ? dt : 0;
    for (const t of this.sim.traffic) { const g = t.s - c.s; if (t.leg === c.leg && t.dir > 0 && g > 0 && g < 150 && Math.abs(t.d - c.d) < (t.width + 1.8) / 2 + 0.5) t.vs = t.speed = Math.max(t.vs, c.vs); }
  }
  /** The first ten seconds anyone drives: an empty lane with company either side, then something to steer round, then something the other side, then room to breathe. */
  private welcome(): void {
    const { sim } = this, c = sim.car; sim.traffic = sim.traffic.filter((t) => t.s > c.s + 330);
    for (const [ahead, lane, kind] of [[84, 0, 'kei'], [124, 2, 'taxi'], [205, 1, 'truck'], [262, 0, 'van'], [318, 1, 'kei']] as const) sim.put(ahead, lane, kind);
  }
  /** Writes tonight down, or throws it away. */
  tonight(k: Kept | null): void { this.kept = k; stash(k); stashWorn(''); this.wornWas = ''; }
  /** At every knock, and once a second: whatever's got worse since then is written down too, so there's nothing to gain by pulling the plug. */
  private wear(dt: number): void {
    const body = this.sim.car.body, you = this.sim.duel.on ? this.sim.duel.you : 1e9, hit = body < this.bodyWas - 1 || you < this.youWas - 4; if (hit || body > this.bodyWas) this.bodyWas = body; if (hit || you > this.youWas) this.youWas = you;
    if (!this.kept || ((this.wornIn -= dt) > 0 && !hit)) return; this.wornIn = 1;
    const w = JSON.stringify(this.run.worn(this.sim)); if (w !== this.wornWas) { this.wornWas = w; stashWorn(w); }
  }
  private wornWas = ''; private wornIn = 0; private bodyWas = 0; private youWas = 0;
  /** Pick the night up again, from the start of the road it was left on. */
  carryOn(): void {
    const k = this.kept, run = k && Run.unpack(k); if (!run) { this.begin(); return; }
    const raw = stashedWorn() as Partial<Worn> | null, w = raw && [raw.body, raw.cash, raw.cargo, raw.you].every(Number.isFinite) ? (raw as Worn) : null;
    if (w) { run.cash = Math.min(run.cash, w.cash); if (w.saved) run.saved = true; if (w.id) run.sore = { id: w.id, you: Math.max(1, w.you) }; }
    this.run = run; this.sim = new Sim(run.plan, run.stats(), (id) => run.rival(id), run.seed + run.legsDone, { mods: run.mods(), nerve: k.nerve, body: Math.max(1, Math.min(k.body, w?.body ?? k.body)), heat: k.heat, lives: run.lives });
    if (w && w.leg === k.leg && this.sim.pickup) this.sim.pickupHealth = Math.min(100, Math.max(0, w.cargo));
    this.due = 0; this.logged = false; this.noted = run.leg.id; this.dead = 0; this.pace = 1; this.paused = false; this.film = null; this.hello(); this.onRoad(); this.go('drive');
  }

  /** One frame of the evening. The driver has the wheel only while driving. */
  step(dt: number, input: DriveInput): void {
    const run = this.run, sim = this.sim, open = this.phase === 'reward' || this.phase === 'parking';
    if (this.phase === 'parking' && this.film) this.reel(dt);
    if (this.phase === 'shrine') this.visit?.step(dt);
    if (this.paused || open || this.phase === 'garage' || this.phase === 'shrine') { this.pace = 0; return; }
    this.pace = Math.min(1, this.pace + dt / 0.9); this.rate = 1;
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
    if (this.dead || (run.ended?.how === 'wrecked' && sim.over)) { this.tumble(dt); this.after(dt); return; }
    if (run.ended && !sim.over) input = run.ended.how === 'dawn' ? input : { ...COAST, steer: input.steer, throttle: 0.3 };
    // While it's pulling in or out it drives itself, and nobody can hurt it.
    const F = this.film, S = c.stats, frail = S.fragile; if (F) { input = F.drive(sim, dt, input); S.fragile = 0; }
    const wait = this.greet > 0 && !input.throttle && !input.brake; sim.advance(t, wait ? { ...input, throttle: sim.car.speed < 27 ? 0.3 : 0.12 } : input); this.rate = dt > 0 ? t / dt : 1; if (this.greet > 0) this.hold(t, input);
    if (F) { S.fragile = frail; if (F.over) this.film = null; }
    for (let i = 0; i < sim.events.length; i++) run.handle(sim, sim.events[i]!);
    this.give(sim, dt); run.update(sim, t);
    run.clock = this.clock;
    // Between races, at the start of each new road, tonight is worth writing down.
    if ((run.leg.id !== this.noted || (run.news && this.kept)) && run.settled) { this.noted = run.leg.id; run.news = false; this.tonight(run.pack(sim)); store(this.save); }
    if (!run.ended) this.wear(dt);
    this.after(dt);
  }
  /** The last knock stops the car, not the world: it slews to a halt, slowly at first, while everyone else goes on home. */
  private tumble(dt: number): void {
    const { sim } = this, was = this.dead; this.dead += dt;
    if (!was) { sim.duel.on = false; sim.quiet = true; }
    const t = this.dead, slow = t < 0.09 ? 0.03 : t < 1 ? 0.24 : Math.min(1, 0.24 + (t - 1) * 0.7);
    sim.over = false; this.rate = slow; sim.advance(dt * slow, { ...COAST, slide: true, brake: 0.5 });
    // It's over: no more prizes, police or races, only the noise of it.
    sim.events = sim.events.filter((e) => e.t === 'wall' || e.t === 'bump' || e.t === 'slide' || e.t === 'knock');
  }
  /** Minutes after 21:00, now. */
  get clock(): number {
    const c = this.sim.car, spec = c.leg.spec, n = legNo(spec.id), from = CLOCK[n - 1];
    const span = n > LEGS ? 24 : from === spec.clock ? CLOCK[n]! - from : 48;
    return spec.clock + clamp(c.s / c.leg.length, 0, 1) * span;
  }

  /** Charms you've won that aren't in the car yet, and the seconds to the next. */
  private gifts: { left: number; of: number; wait: number; boss: boolean } | null = null;
  /** How many of tonight's charms are still to come, for whoever's counting them. */
  get owed(): number { return this.gifts?.left ?? 0; }
  /** A boss's three, and the sunrise's five, come one at a time: you've just won them, so you see each one. */
  private give(sim: Sim, dt: number): void {
    for (const e of sim.events) if (e.t === 'duel' && e.phase === 'win' && rivalById(e.rival).boss) this.gifts = { left: CHARMS.boss, of: CHARMS.boss, wait: 0.45, boss: true };
    if (this.run.ended?.how === 'dawn' && !this.logged) this.gifts = { left: CHARMS.sunrise + this.owed, of: CHARMS.sunrise, wait: 0.35, boss: false };
    const G = this.gifts; if (!G?.left || (G.wait -= dt) > 0) return; const n = G.of - --G.left; G.wait = G.boss ? 0.36 : 0.3; sim.events.push({ t: 'gift', n, of: G.of, side: [0, -1, 1, -0.5, 0.5][(n - 1) % 5]! });
  }
  private wait(dt: number, seconds: number): boolean { if (!this.due) this.due = seconds; this.due = Math.max(0, this.due - dt); if (this.due <= 0.0001) { this.due = 0; return true; } return false; }
  private after(dt: number): void {
    const run = this.run;
    if (run.ended) {
      if (!this.logged) this.finish();
      if (this.wait(dt, run.ended.how === 'dawn' ? 2.5 : run.ended.how === 'wrecked' ? 3.1 : 3.4)) this.go(run.ended.how === 'dawn' ? 'dawn' : 'over');
    } else if (run.reward) { if (this.wait(dt, 2.1)) this.go('reward'); }
    else if (run.shop) { const c = this.sim.car; if (!this.films) { if (c.s > 420) this.turn(this.pullIn); } else if (!this.film) { if (c.s > TURN - before(c.speed)) this.film = new Film('in'); } else if (this.film.cut) this.turn(this.pullIn); }
    else if (this.sim.over) this.go('over');
  }
  private finish(): void {
    this.logged = true; this.tonight(null); const s = this.save, best = Math.max(0, ...s.best.map((b) => b.km)), dawns = s.dawns;
    const had = RIVALS.filter((r) => wonAll(s, r.id)); this.run.log(s); this.news = { cars: unlock(s), skins: RIVALS.filter((r) => !had.includes(r) && wonAll(s, r.id)).flatMap((r) => theirSkin(r.id) ?? []), best: s.nights > 1 && this.run.km > best, first: dawns === 0 && s.dawns > 0 }; store(s);
  }

  /** Called off half way: what you did tonight still counts in the garage. */
  quit(): void { for (const x of this.run.points()) this.save.cred += x.n; this.save.charms += this.run.charms; this.run.knows(this.save); this.tonight(null); store(this.save); }

  choose(part: Part | null): void { this.run.choose(part, this.sim); this.go('drive'); }
  leave(): void {
    if (!this.run.shop) return; this.run.leaveShop(this.sim); if (!this.films) { this.film = null; this.go('drive'); return; }
    this.film = new Film('out'); this.go('parking');
  }
  /** Off the road and into the lot, as soon as there's paint over the picture. Asked for until it happens, so a pause in between does no harm. */
  private pullIn = (): void => { if (this.phase !== 'drive' || this.paused || !this.run.shop) return; if (this.film) { this.film.part = 'lot'; this.film.t = 0; } this.go('parking'); };
  private pullOut = (): void => { const F = this.film; if (this.phase !== 'parking' || F?.what !== 'out') return; F.part = 'road'; F.t = 0; this.rejoin(true); };
  private rejoin(watched: boolean): void { merge(this.sim, watched); this.go('drive'); this.pace = 1; }
  /** In the lot, where there's no road to drive. */
  private reel(dt: number): void { const F = this.film!, shut = !F.open; F.t += dt; if (F.cut) this.turn(this.pullOut); else if (shut && F.open) this.onPhase(); if (this.film === F && F.part === 'lot' && F.over) this.film = null; }
  /** Nobody has to watch: straight to the page, or back to the road with the wheel in your hands. */
  skip(): void { const F = this.film; if (!F || F.open || this.paused) return; this.film = null; if (F.what === 'in') this.go('parking'); else if (F.part === 'lot') this.rejoin(false); }
  /** Empties what the run has to say. */
  *hear(): Generator<Moment> { while (this.run.said.length) yield this.run.said.shift()!; }
  keep(): void { store(this.save); }
}
