/**
 * SIM API (for run/, ui/, fx/, audio/ and tests)
 *
 *   new Sim(plan, stats, rivals, seed, { mods, body, nerve, heat })   everything after `rivals` is optional
 *   sim.advance(dt, input)        real seconds; then read sim.events (cleared by the next advance)
 *   sim.show() … sim.real()       around drawing: everyone stands where they are this instant, not at the last step. view.ts does it.
 *   sim.car, sim.rival, sim.traffic, sim.duel, sim.cargo, sim.law     live state, see core/types.ts
 *   sim.mods                      what fitted parts do (sim/mods.ts: neutral()). Change it any time, e.g. a new part mid-night.
 *   sim.car.stats                 plain numbers of the car. Also live.
 *   sim.tweak = (sim, dt) => {}   for parts no Mod covers: called before every step. Read state, call grant().
 *   sim.grant({ nerve, heat, body, speed, you, them })   add (or take) any of these; clamps for you.
 *   sim.fit(stats, mods)          new parts fitted at a stop: keeps the share of body and nerve you had.
 *   sim.quiet = true              no new traffic (photos, tutorials). sim.put(ahead, lane, kind) places one car.
 *   Sim.along(body)               metres since the start of the night; compare two to see who's ahead.
 *
 *   sim.race(ahead)               start this leg's duel at once (photos, tests).
 *   sim.chain                     near misses in a row, for the HUD.
 *   Traffic `vs` is speed the way that car is facing (dir -1 = towards you). Everyone else's is along the road.
 *   sim/driver.ts                 Driver: steers any car like a person. dev/stage.ts pilot() uses it for tests and photos.
 *
 * Leg kinds: 'duel' and 'boss' need spec.rival. A waiting rival cruises until you flash within ~70 m (it may flash you first: 'challenge').
 * Bosses have more spirit, in stages (RivalSkill.rounds): one long bar, and they drive harder after each stage ('round'). A duel carries on over a fork; if the road runs out, the bigger share of spirit wins.
 * 'courier': sim.cargo.health falls with jolts; pay out on what's left when the leg ends. 'patrol': police notice speed and near
 * misses, chase, and fill sim.law.caught; event police/caught at 100 (what it costs is the run's business; they then leave you alone).
 * Skipping a duel is allowed: drive past or take the fork, and no duel event ever comes.
 */
import { charmsOf, leap, type Loose, looseOf, parcelOf, REACH } from '../core/loose';
import { closes, FORK_RUN, branch, forkHalf, hang, Leg, ONE_WAY, wet } from '../core/leg';
import { fractions, roadFrame } from '../core/fractions';
import { weatherNow } from '../core/weather';
import { Rng, clamp, smooth } from '../core/rng';
import type { PlaceId, Body, CargoState, CarState, CarStats, ChainState, DriveInput, DuelState, LawState, LegSpec, Mods, RivalState, SimEvent, TrafficCar, TrafficKind } from '../core/types';
import { CAR_LENGTH, CAR_WIDTH, DT, Rig, drive, newCar, reach } from './car';
import type { Seen } from './driver';
import { Law } from './law';
import { neutral } from './mods';
import { ASK, Rival, type RivalSkill } from './rival';
import { across, along, linked, nose } from './road';
import { SLIP, Traffic, type Npc } from './traffic';

export { BASE_STATS, CAR_LENGTH, CAR_WIDTH, DT, JOINT, newCar } from './car';
export type { RivalSkill } from './rival';

/** What the sim needs to know about the night: which legs follow which. Empty = the road (and the run) ends here. */
export interface RoutePlan { first: LegSpec; after(id: string): LegSpec[] }
/** What the car already has when the road starts. */
export interface Had { mods?: Mods; body?: number; nerve?: number; heat?: number; /** Wrecks it gets up from. */ lives?: number }
/** What's left of the body after one of those. */
const SAVED = 0.35;

const WEIGHT: Record<TrafficKind, number> = { kei: 800, sedan: 1300, van: 1500, taxi: 1350, truck: 6500, bus: 8000, police: 1500 };
/** Metres of air beside a car that still count as a near miss. */
const NEAR = 1.15;
const CHAIN = 4.5;
/** Metres apart (middle to middle) within which a duel costs neither of you anything. */
const CLOSE = 12;
/** Metres behind the other car in a race that its slipstream still reaches: further than behind somebody pottering home. */
const WAKE = 52;
/** m/s sideways, at most, that the nose of a fork eases you off it. */
const PART = 8;
/** Metres you have to have moved across the road, in the last couple of seconds, for a near miss to be yours. */
const SWAY = 0.7;
/** × the gaps in the traffic in a race: the other one is what you're racing. Where there's least room to go by, a lorry in the way settles it for whoever is ahead, so there it's kept clearest. On the wide Bayshore traffic is what a fast boss has to beat too. */
const DUELLING: Record<PlaceId, number> = { bayshore: 1, inner: 3, coast: 2, touge: 2.2 };
/** × what a race costs your spirit, by how many stages the other one has: a boss's is a long race. */
const LONG = [1, 0.94, 1.26];
/** Nerve a second for whoever is well behind in a race. */
const CHASE = 7;
/** The last stretch before a fork, metres: the signs come up, and nobody asks you for a race. */
const LAST = 700;
const SHOW = roadFrame(), HERE = roadFrame();
/** What contacts() measured, for one(). Numbers handed over as arguments a hundred times a frame are garbage a moment later; these stay put. */
const N = { gap: 0.5, dd: 0.5, l: 0.5, w: 0.5, mass: 0.5, wide: 0.5, long: 0.5, tow: 0.5 };

/**
 * The game with no pictures. Steps at a fixed DT, knows nothing about three.js or the DOM, and can be run headless.
 * Read `events` after stepping; they are cleared at the start of the next `advance`.
 */
export class Sim {
  leg: Leg;
  previous: Leg | null = null;
  car: CarState;
  duel: DuelState = { on: false, you: 100, them: 100, full: 100, gap: 0, time: 0, round: 1, rounds: 1 };
  events: SimEvent[] = [];
  mods: Mods;
  chain: ChainState = { count: 0, left: 0 };
  cargo: CargoState = { on: false, health: 100 };
  /** The parcel waiting on this road, until you reach it, and the shape it's in: less than new if you've left the night and come back. */
  pickup: { s: number; d: number } | null = null; pickupHealth = 100;
  /** Omamori on this road you've driven through (bit by bit, as in charmsOf), and where the car was when that was last looked at. */ charmed = 0; private charmAt = 0;
  law: LawState = { on: false, chasing: 0, caught: 0, gap: Infinity, lost: 0 };
  quiet = false; lives = 0;
  tweak: ((sim: Sim, dt: number) => void) | null = null;
  time = 0;
  over = false;
  /** Everyone who isn't racing, and the person who is. For sim/ only: read `traffic` and `rival`. */
  readonly cars: Traffic;
  foe: Rival | null = null;
  readonly rig = new Rig();
  private police: Law;
  private spare = 0;
  /** Your hands for the steps after a frame's first. */
  private readonly later: DriveInput = { steer: 0, throttle: 0, brake: 0, slide: false, boost: false, flash: false, lookBack: false };
  /** Everyone being driven in earnest: you, and the rival if there is one. */
  private readonly racers: Body[] = [];
  /** Seconds the picture is past the last step, and what the bodies really were while they're lent to it (s, d, yaw, heave each). */
  private ahead = 0; private lent: number[] = []; private shown = false;
  private rng: Rng;
  private done = new Set<number>();
  private beside = [9, 9];
  /** How far you have moved across the road lately; fades over two seconds. */
  private sway = 0;
  private guards = 0;
  private told = false;
  private inTunnel = false;
  private due: string | null = null;
  private flashed = 9;
  private lead = 0;
  private jolts = 0;
  /** Which way to lean to miss a corner you'd only just clip. */
  private brush = 0;
  private plan: RoutePlan;

  constructor(plan: RoutePlan, stats: CarStats, readonly rivals: (id: string) => RivalSkill, seed = 1, had: Had = {}) {
    this.plan = plan; this.mods = fractions(had.mods ?? neutral());
    fractions(this, new Set(['guards'])); fractions(this.duel); fractions(this.chain); fractions(this.cargo); fractions(this.law); fractions(this.later);
    this.rng = new Rng(seed); this.cars = new Traffic(this.rng.fork('traffic')); this.police = new Law(this.rng.fork('law'));
    const next = plan.after(plan.first.id);
    this.leg = new Leg(plan.first, { x: 0, y: 0, z: 0, heading: 0 }, { endHalf: next.length > 1 ? forkHalf(next[0]!, next[1]!) : undefined, shore: [false, next.some(wet)] });
    this.grow(this.leg);
    this.car = Object.assign(newCar(this.leg, stats), { s: 30, d: this.leg.lane(this.leg.spec.twoWay ? 0 : Math.min(1, this.leg.spec.lanes - 1)), vs: 25, speed: 25, gear: 3 });
    this.car.body = had.body ?? stats.bodyMax; this.car.nerve = had.nerve ?? 30; this.car.heat = had.heat ?? 15; this.lives = had.lives ?? 0;
    this.cars.fill(this.leg, 30, this.mods, 1.15, 120);
    this.enter(this.leg);
  }

  get traffic(): TrafficCar[] { return this.cars.list; }
  set traffic(list: TrafficCar[]) { this.cars.list = list as Npc[]; }
  get rival(): RivalState | null { return this.foe?.car ?? null; }

  /** Metres since the start of the night. Compare two of these to know who's ahead. */
  static along(b: Body): number { return along(b); }

  grant(g: { nerve?: number; heat?: number; body?: number; speed?: number; you?: number; them?: number }): void {
    const c = this.car, D = this.duel;
    if (g.nerve) c.nerve = clamp(c.nerve + g.nerve, 0, c.stats.nerveMax);
    if (g.heat) c.heat = clamp(c.heat + g.heat, 0, this.mods.heatLimit - 0.01);
    if (g.body) c.body = clamp(c.body + g.body, 0, c.stats.bodyMax);
    if (g.speed) this.rig.shove += g.speed;
    if (D.on) { D.you = clamp(D.you + (g.you ?? 0), 0, 100); D.them = Math.max(0, D.them + (g.them ?? 0)); }
  }
  fit(stats: CarStats, mods = this.mods): void {
    const c = this.car, body = c.body / c.stats.bodyMax, nerve = c.nerve / c.stats.nerveMax;
    c.stats = fractions(stats); this.mods = fractions(mods); c.body = body * stats.bodyMax; c.nerve = nerve * stats.nerveMax;
  }

  /** Places one car `ahead` metres on, in `lane` (the last lane of a two-way road is oncoming). */
  put(ahead: number, lane: number, kind: TrafficKind): TrafficCar | null {
    let leg = this.leg, s = this.car.s + ahead;
    if (s > leg.length) { if (!leg.next.length) return null; s -= leg.length; leg = leg.next[lane < leg.next[0]!.spec.lanes ? 0 : leg.next.length - 1]!; }
    return this.cars.add(leg, s, clamp(lane, 0, leg.spec.lanes - 1), kind);
  }
  /** Skip the pleasantries: this leg's rival is `ahead` metres on, at your speed, and it has started. For photos and tests. */
  race(ahead: number): void {
    if (!this.foe && this.due) this.call(this.due, this.car.s + ahead);
    const r = this.foe; if (!r) return;
    Object.assign(r.car, { leg: this.leg, s: this.car.s + ahead, vs: this.car.speed, speed: this.car.speed, gear: this.car.gear }); this.begin(r); r.rig.shove = 0;
  }
  /** A random car about this far ahead. */
  spawn(ahead: number): void { this.put(ahead, this.rng.int(0, this.leg.spec.lanes - 1), this.rng.pick<TrafficKind>(['kei', 'sedan', 'van', 'taxi', 'truck', 'bus'])); }

  /** Who's still to turn up on this road. */
  get expected(): string | null { return this.due; }
  /** Works out the roads after one you haven't reached, so that there's less to do as you cross onto it. True if there was anything to do. */
  foresee(leg: Leg): boolean { return !leg.next.length && this.branch(leg); }
  private early = new Map<Leg, Leg[]>();
  /** Makes one more of the roads after `leg`. */
  private branch(leg: Leg): boolean {
    const specs = this.plan.after(leg.spec.id).slice(0, 2); let made = this.early.get(leg); if (!made) this.early.set(leg, (made = [])); if (made.length >= specs.length) return false;
    made.push(branch(leg, specs, made.length, (spec) => { const n = this.plan.after(spec.id); return n.length > 1 ? forkHalf(n[0]!, n[1]!) : undefined; }, (spec) => this.plan.after(spec.id).some(wet))); return true;
  }
  private grow(leg: Leg): void { while (this.branch(leg)); hang(leg, this.early.get(leg)!); this.early.clear(); }

  private enter(leg: Leg): void {
    this.told = false; this.guards = Math.round(this.mods.guard);
    this.events.push({ t: 'leg', leg: leg.spec });
    this.due = leg.spec.rival ?? null;
    if (this.cargo.on) this.events.push({ t: 'parcel', in: false, health: this.cargo.health }); // its health stays as it is: that's what you're paid on
    this.cargo.on = false; this.pickup = parcelOf(leg); this.pickupHealth = 100; this.charmed = 0; this.charmAt = 0;
    this.police.begin(this, leg);
  }

  /** Run `dt` seconds of real time. */
  advance(dt: number, input: DriveInput): void {
    this.real(); this.events.length = 0;
    this.spare = Math.min(this.spare + dt, 0.1);
    let first = true;
    while (this.spare >= DT) {
      if (!first) { Object.assign(this.later, input); this.later.flash = false; }
      this.step(first ? input : this.later);
      first = false;
      this.spare -= DT;
    }
    if (!this.over) this.ahead = this.spare; // once it's over nobody moves, so neither does the picture
  }

  /**
   * Steps come 120 times a second and screens don't. For as long as a frame is being drawn, every car stands where its speed has taken it since the
   * last step, so anything that reads s, d or yaw sees this very instant, with no delay. real() puts back exactly what was there.
   */
  show(): void {
    if (this.shown) return; this.shown = true;
    let n = this.lend(this.car, this.rig, 0); if (this.foe) n = this.lend(this.foe.car, this.foe.rig, n);
    const T = this.ahead, W = this.lent;
    for (const t of this.cars.list) {
      const f = t.leg.at(t.s, SHOW), edge = Math.max(Math.abs(t.d), f.half - t.width / 2 - 0.05); W[n++] = t.s; W[n++] = t.d;
      t.s += (t.dir * (t.vs * T + t.slip * (1 - (SLIP * T) / DT))) / Math.max(0.4, 1 - t.d * f.curv); t.d = clamp(t.d + t.vd * T, -edge, edge);
    }
  }
  private lend(c: CarState, rig: Rig, n: number): number {
    const T = this.ahead, W = this.lent, L = c.leg, f = L.at(c.s, SHOW), ds = c.vs / Math.max(0.3, 1 - c.d * f.curv), was = c.d;
    W[n] = c.s; W[n + 1] = was; W[n + 2] = c.yaw; W[n + 3] = c.heave;
    const wide = reach(c), mid = nose(L, c.s, wide), clear = mid > 0.02 && Math.abs(was) >= mid - 0.02;
    c.s += ds * T; c.yaw += (c.yawRate - f.curv * ds) * T + rig.swing + rig.swingV * T; c.heave = clamp(c.heave + rig.heaveV * T, -0.12, 0.14);
    // Never through a barrier or the nose of a fork, however fast it's coming.
    const edge = Math.max(Math.abs(was), L.at(c.s, SHOW).half - reach(c) - 0.06); c.d = clamp(was + c.vd * T, -edge, edge);
    if (clear) { const least = nose(L, c.s, wide); if (Math.abs(c.d) < least || c.d * was < 0) c.d = Math.sign(was) * least; }
    return n + 4;
  }
  real(): void {
    if (!this.shown) return; this.shown = false;
    const W = this.lent; let n = this.back(this.car, 0); if (this.foe) n = this.back(this.foe.car, n);
    for (const t of this.cars.list) { t.s = W[n++]!; t.d = W[n++]!; }
  }
  private back(c: CarState, n: number): number { const W = this.lent; c.s = W[n]!; c.d = W[n + 1]!; c.yaw = W[n + 2]!; c.heave = W[n + 3]!; return n + 4; }

  private say = (e: SimEvent): void => {
    if (e.t === 'shift' && e.up && this.mods.shiftNerve) this.gain(this.mods.shiftNerve);
    this.events.push(e);
  };

  private step(input: DriveInput): void {
    if (this.over) return;
    this.time += DT;
    this.tweak?.(this, DT);
    // Asked once a step, here: whoever asks between steps, for a picture or a sound, hears the same and moves nothing on.
    const c = this.car; c.sky = weatherNow(this);
    this.rig.behind = this.duel.on && this.duel.gap < 0;
    drive(c, this.rig, input, this.mods, this.say);
    this.sway += Math.abs(c.vd) * DT - (this.sway * DT) / 2;
    this.keep(c, this.rig, true);
    if (!this.quiet) this.cars.fill(this.leg, c.s, this.mods, this.duel.on ? DUELLING[this.leg.spec.place] : 1, 0, this.duel.on);
    this.racers.length = 0; this.racers.push(c); if (this.foe) this.racers.push(this.foe.car);
    this.cars.step(c, this.racers, this.say);
    this.meet();
    if (this.foe) { this.foe.step(this, DT); this.keep(this.foe.car, this.foe.rig, false); }
    this.police.step(this, DT);
    this.contacts();
    this.loose();
    this.earn();
    this.fight(input);
    this.cross();
    const inside = this.leg.inTunnel(c.s);
    if (inside !== this.inTunnel) { this.inTunnel = inside; this.events.push({ t: 'tunnel', in: inside }); }
  }

  /** What a driver other than you can see: everyone else. */
  seen(me: Body): Seen[] {
    const out = this.sight, a = along(me); out.length = 0;
    for (const t of this.cars.list) { if (t.leg === me.leg && t.s === me.s && t.d === me.d) continue; const g = along(t) - a; if (g > -20 && g < 260) this.note(t, t.length, t.width, t.vs * t.dir); }
    const foe = this.foe?.car;
    if (this.car !== me) this.note(this.car, CAR_LENGTH, CAR_WIDTH, this.car.vs);
    if (foe && foe !== me) this.note(foe, CAR_LENGTH, CAR_WIDTH, foe.vs);
    return out;
  }
  private note(b: Body, l: number, w: number, v: number): void { const i = this.sight.length, q = (this.pool[i] ??= { b, l, w, v }); q.b = b; q.l = l; q.w = w; q.v = v; this.sight.push(q); }
  private sight: Seen[] = []; private pool: Seen[] = [];
  /** Which side of the coming fork you're making for. */
  heading(): 0 | 1 { const c = this.car; return c.d + c.vd * 0.5 < 0 ? 0 : 1; }

  // ───────── barriers ─────────

  /** Keeps a car between the barriers, off the nose of a fork, and hands it on to the next leg if it isn't yours. */
  keep(c: CarState, rig: Rig, you: boolean): void {
    const wide = reach(c), f = c.leg.at(c.s, HERE), edge = f.half - wide - 0.06;
    c.scrape = 0;
    // The road parts: you're eased to one side, never stopped.
    const mid = nose(c.leg, c.s, wide);
    const late = mid < 1 && Math.abs(c.vd) > 2.5; // still time to change your mind
    if (mid > 0.02 && Math.abs(c.d) < mid && !late) {
      const side = Math.abs(c.d) > 0.25 ? Math.sign(c.d) : Math.sign(c.d + c.vd * 0.2 + c.steer * 0.3) || 1, slip = Math.min(PART, (mid - Math.abs(c.d)) * 12 + 1.5);
      // At a speed you could have steered it yourself, all of it in `vd`, so nothing drawn from it jumps.
      c.d += side * Math.max(0, slip - Math.max(0, c.vd * side)) * DT; if (c.vd * side < slip) c.vd = Math.min(slip, Math.max(0, c.vd * side) + 45 * DT) * side;
    }
    if (Math.abs(c.d) > edge) {
      const side = Math.sign(c.d) as -1 | 1, into = Math.max(0, c.vd * side);
      c.d = edge * side;
      const free = you ? this.mods.wallScrub : 0.6;
      if (into > 0.7) {
        const hit = clamp((into * (rig.way ? 0.6 : 1)) / 13, 0.05, 1), again = rig.touched < 0.6, power = again ? Math.max(0, hit - rig.touch) : hit;
        rig.touch = again ? Math.max(rig.touch, hit) : hit; rig.touched = 0;
        if (power > 0.02) c.vs *= 1 - ((again ? 0 : 0.04) + 0.3 * power) * free;
         c.vd = -into * 0.22 * side; rig.lat *= -0.2; rig.clean = false;
        if (power <= 0.02) { /* still the same scrape */ } else if (you) { this.events.push({ t: 'wall', power, side, s: c.s, d: c.d + side * wide }); this.hurt(power * 24 * this.mods.wallDamage, rig, power); }
        else if (this.foe?.car === c && this.duel.on) this.duel.them = Math.max(0, this.duel.them - power * 7);
      } else if (into > 0) c.vd = 0;
      if (c.speed > 6) {
        c.scrape = side; rig.touched = Math.min(rig.touched, 0.2); rig.clean = false; c.vs -= Math.min(c.vs, 5 * free * DT);
        if (you) {
          this.gain(this.mods.wallNerve * DT);
          // Paid for in knocks you can hear and feel, twice a second, never as a trickle.
          if ((rig.rub += DT) >= 0.5) { rig.rub = 0; this.events.push({ t: 'wall', power: 0.06, side, s: c.s, d: c.d + side * wide }); this.hurt(1.2 * this.mods.wallDamage, rig, 0); }
        }
      }
    }
    if (!you && c.s > c.leg.length) {
      const L = c.leg, n = L.next.length > 1 ? L.next[c.d < 0 ? 0 : 1] : L.next[0];
      if (!n) { c.s = L.length; c.vs = 0; return; }
      c.s -= L.length; c.d -= n.offset; c.leg = n; rig.joint = -1; if (!n.next.length) this.grow(n);
    }
  }

  private gain(nerve: number): void { if (nerve) this.car.nerve = clamp(this.car.nerve + nerve, 0, this.car.stats.nerveMax); }

  /** How much of a touch is news: all of it, or while you're still leaning on somebody only what's harder than before. 0 = nothing happened that hasn't been told. */
  private blow(power: number): number {
    const R = this.rig, again = R.bumped < 0.5, fresh = again ? power - R.bump : power;
    R.bump = again ? Math.max(R.bump, power) : power; R.bumped = 0; return fresh > 0.02 ? fresh : 0;
  }

  /** Damage. Never call it without pushing the event that shows it: nobody should lose body and not know what to. `power` 0 = rubbing along something, not a knock; `n` 0 = a touch that only breaks your run. */
  private hurt(n: number, rig: Rig, power: number): void {
    const c = this.car;
    if (power > 0) {
      this.chain.count = 0; this.chain.left = 0;
      if (this.cargo.on) this.jolt(power * 26);
      if (!n) return;
      if (rig.grace < 0.5) n *= 0.25; else if (this.guards > 0 && n > 3) { this.guards--; this.events.push({ t: 'guard' }); rig.grace = 0; return; }
      rig.grace = 0;
      if (this.duel.on) this.duel.you = Math.max(0, this.duel.you - n * 0.32 * this.mods.hitSpirit * LONG[this.duel.rounds - 1]!);
    }
    c.body = Math.max(0, c.body - n * c.stats.fragile);
    if (c.body <= 0 && this.lives > 0) { this.lives--; c.body = SAVED * c.stats.bodyMax; rig.grace = 0; this.events.push({ t: 'saved' }); }
    if (c.body <= 0 && !this.over) { this.over = true; this.events.push({ t: 'wrecked' }); }
  }
  /** What a knock costs the rival's spirit: the same share as it costs yours in hurt(). */
  private daunt(n: number): void { const D = this.duel; if (D.on) D.them = Math.max(0, D.them - n * 0.32); }
  private jolt(n: number): void {
    const g = this.cargo, was = g.health; if (!was) return;
    g.health = Math.max(0, was - n * this.mods.jolt); this.jolts += was - g.health;
    if (this.jolts > 4 || !g.health) { this.events.push({ t: 'cargo', power: clamp(this.jolts / 20, 0.1, 1), health: g.health }); this.jolts = 0; }
  }

  // ───────── light things standing on the road ─────────

  /** What's been knocked down on the road you're on. Nothing in here slows anybody: it's rubber and plastic. */
  private down = new Uint8Array(0); private downOn: Leg | null = null;
  private loose(): void {
    const c = this.car, L = c.leg, list = looseOf(L); if (!list.length || c.s > list[list.length - 1]!.s + 60) return;
    if (this.downOn !== L) { this.downOn = L; this.down = new Uint8Array(list.length); }
    for (const q of this.racers) if (q.leg === L) this.bowl(list, q, 0.5 * CAR_LENGTH, reach(q), 1, q === c);
    for (const t of this.cars.list) if (t.leg === L) this.bowl(list, t, t.length / 2, t.width / 2, t.dir, false);
  }
  private bowl(list: readonly Loose[], b: Body, long: number, wide: number, dir: number, you: boolean): void {
    for (let i = 0; i < list.length; i++) {
      const q = list[i]!, dd = q.d - b.d; if (this.down[i] || Math.abs(q.s - b.s) > long || Math.abs(dd) > wide + q.half) continue;
      this.down[i] = 1; this.events.push({ t: 'knock', you, leg: b.leg, i, board: q.kind === 'board', side: dd < 0 ? -1 : 1, s: q.s, d: q.d, vs: b.vs * dir, vd: b.vd });
    }
  }

  // ───────── everyone near you ─────────

  private contacts(): void {
    const c = this.car, here = along(c), M = this.mods, wide = reach(c), long = 0.5 * CAR_LENGTH * Math.cos(c.yaw) + 0.4 * Math.abs(Math.sin(c.yaw));
    this.chain.left = Math.max(0, this.chain.left - DT / (CHAIN * M.chainTime)); if (!this.chain.left) this.chain.count = 0;
    this.beside[0]! += DT; this.beside[1]! += DT;
    let tow = 0; this.brush = 0;
    for (const t of this.cars.list) {
      const gap = along(t) - here; if (gap > 60 || gap < -16 || !linked(t.leg, c.leg)) continue;
      const cop = t.siren ? this.police.bodyOf(t) : null;
      N.gap = gap; N.dd = across(c, t); N.l = t.length; N.w = t.width; N.mass = WEIGHT[t.kind]; N.wide = wide; N.long = long; this.one(t, t.dir, t.id, cop, t); if (N.tow > tow) tow = N.tow;
    }
    const r = this.foe;
    if (r && linked(r.car.leg, c.leg)) { const gap = along(r.car) - here; if (Math.abs(gap) < 60) { N.gap = gap; N.dd = across(c, r.car); N.l = CAR_LENGTH; N.w = 2 * reach(r.car); N.mass = r.car.stats.mass; N.wide = wide; N.long = long; this.one(r.car, 1, 0, r, null); if (N.tow > tow) tow = N.tow; } }
    c.draft = clamp(c.draft + clamp(tow - c.draft, -1.3 * DT, 1.9 * DT), 0, 1);
    // About to clip somebody's corner by a hand's width? You breathe in. Never against your steering.
    if (this.brush && c.steer * this.brush > -0.35) c.vd += this.brush * 7 * DT;
    // The rival has the same road to deal with.
    if (r) {
      const q = r.car, at = along(q), w = reach(q); let pull = 0;
      const mine = here - at, dd = linked(q.leg, c.leg) ? across(q, c) : 99; if (mine > CAR_LENGTH && mine < WAKE + CAR_LENGTH && Math.abs(dd) < 1.4) pull = clamp(1.35 - (mine - CAR_LENGTH) / WAKE, 0, 1);
      for (const t of this.cars.list) {
        const gap = along(t) - at; if (gap > 42 || gap < -9 || !linked(t.leg, q.leg)) continue;
        const d = across(q, t), half = w + t.width / 2, touch = (CAR_LENGTH + t.length) / 2;
        if (gap > 4 && t.dir > 0 && Math.abs(d) < 1.3) pull = Math.max(pull, 1 - gap / 55);
        if (Math.abs(gap) >= touch || Math.abs(d) >= half) continue;
        if (Math.abs(gap) > touch - 1.8 && Math.abs(d) < half - 0.3) {
          const rel = q.vs - t.vs * t.dir; if (rel > 0) { this.crash(q, rel, q.stats.mass, WEIGHT[t.kind], t, d, 0, 1, r.rig.grace > 0.5); if (this.duel.on && r.rig.grace > 0.5) this.duel.them = Math.max(0, this.duel.them - clamp(rel / 34, 0, 1) * 9); r.rig.grace = 0; }
        } else { // Door to door it's eased apart over a few steps; all at once it would jump.
          const way = Math.sign(d) || 1, part = Math.min(half - Math.abs(d), 0.04) * way, off = -q.vd * way; q.d -= part * 0.5; t.d += part * 0.5; if (off < 1.2) q.vd -= way * Math.min(0.6, 1.2 - off);
        }
      }
      q.draft = clamp(q.draft + clamp(pull - q.draft, -1.3 * DT, 1.9 * DT), 0, 1);
    }
  }

  /** Close is worth something if you did something: moved over for it, met it on its own side of the road, or went between two. Sitting at the edge while they file past isn't. */
  private earned(dir: number, side: -1 | 1): boolean { return (dir < 0 && this.car.d > 0.5) || this.sway > SWAY || this.beside[side < 0 ? 1 : 0]! < 0.55; }

  /** You and one other car: slipstream, touching, or only just not. Everything measured comes in through N, and how much tow it gives goes out the same way. */
  private one(b: Body, dir: number, id: number, other: { car: CarState; rig: Rig } | null, t: Npc | null): void {
    const gap = N.gap, dd = N.dd, l = N.l, w = N.w, mass = N.mass, wide = N.wide, long = N.long, c = this.car, M = this.mods, touch = long + l / 2, half = wide + w / 2, side = (Math.sign(dd) || 1) as -1 | 1, v = b.vs * dir, rel = c.vs - v;
    N.tow = 0;
    if (dir > 0 && c.speed > 22) {
      const room = gap - touch, far = (id ? (l > 8 ? 46 : 38) : WAKE) * M.draftReach;
      if (room > 0 && room < far && Math.abs(dd) < (0.55 + w * 0.42) * M.draftWide) N.tow = clamp((id ? 1.15 : 1.35) - room / far, 0, 1);
    }
    if (Math.abs(gap) < touch && Math.abs(dd) < half) {
      const deepLong = touch - Math.abs(gap), deepSide = half - Math.abs(dd);
      if (id) this.done.add(id);
      if (deepSide > 0.28 && deepLong < Math.max(1.6, Math.abs(rel) * DT * 3) && rel * gap > 0) {
        // Nose to tail (or nose to nose).
        const front = gap > 0, power = clamp(Math.abs(rel) / 40, 0.04, 1), clip = clamp(deepSide / 1.1, 0.35, 1);
        const hit = this.blow(power);
        if (front) { this.crash(c, rel, c.stats.mass * (1 + 3 * M.bully), mass, t, dd, M.bully, clip, hit > 0); if (other) other.car.vs += (rel * c.stats.mass * 1.1) / (c.stats.mass + mass); }
        // The rival pays for running into you exactly as you do for running into it.
        else if (other && !id) { this.crash(other.car, -rel, mass, c.stats.mass, null, -dd, 0, clip, hit > 0); c.vs += (-rel * mass * 1.1) / (c.stats.mass + mass); }
        else if (other) { other.car.vs -= Math.abs(rel) * 0.55; c.vs += Math.abs(rel) * 0.35; } else b.vs = Math.max(0, c.vs - 1);
        c.s -= Math.sign(gap) * Math.min(deepLong * 0.5, 0.12);
        // Nose against something that isn't going anywhere: you slip off its nearer corner, or the other one if a barrier's in the way, and never stand there pushing.
        if (front && id && v < 4 && rel < 9) { const way = (c.d * -side + half - Math.abs(dd) + wide < c.leg.at(c.s, HERE).half ? -side : side) as -1 | 1; c.d += way * 1.1 * DT; }
        this.rig.clean = false;
        if (hit) {
          const cost = hit < 0.08 ? 0 : (2 + 30 * hit ** 1.25) * clip * (id ? 1 : 0.35);
          this.events.push({ t: 'bump', power: hit * clip, id, s: c.s + (front ? long : -long), d: c.d + dd * 0.4, side }); this.gain(M.hitNerve);
          // Nudging along whoever is in front costs speed, not body.
          if (front || !other) this.hurt(cost * M.hitDamage, this.rig, hit); else { this.rig.grace = 0; if (!id) this.daunt(cost); }
        }
      } else {
        // Door to door: shoved apart by weight.
        const mine = clamp(mass / (mass + c.stats.mass * (1 + 2 * M.bully)), 0.2, 0.92), lean = Math.max(0, (c.vd - b.vd * 1) * side);
        const part = Math.min(deepSide, 0.09); c.d -= part * side * mine; b.d += part * side * (1 - mine);
        const power = clamp(lean / 9, 0.05, 0.6);
        c.vd -= side * (lean * 1.25 + 0.5) * mine; if (other) other.car.vd += side * (lean * 1.25 + 0.5) * (1 - mine); else if (t && lean > 2.5) { t.stun += side * lean * 0.5 * (1 - mine); }
        const hit = this.blow(power);
        if (hit) { this.events.push({ t: 'bump', power: hit, id, s: c.s + clamp(gap, -2, 2), d: c.d + side * wide, side }); const cost = hit <= 0.05 ? 0 : (1 + hit * 9) * (id ? 1 : 0.5); this.hurt(cost * M.hitDamage, this.rig, hit * 0.5); this.gain(M.hitNerve); if (!id) this.daunt(cost); }
        this.rig.clean = false;
      }
      return;
    }
    const ahead = gap * (rel > 0 ? 1 : -1) - touch, late = Math.abs(dd) - half;
    if (id && ahead > 0 && gap > 0 && ahead < rel * 0.8 && late < 0.12 && late > -0.6 && !this.brush) this.brush = -side;
    // Only just not.
    const air = Math.abs(dd) - half, reachable = NEAR + M.nearReach;
    if (id && t && !t.siren && !this.done.has(id) && Math.abs(gap) < Math.max(1.6, Math.abs(rel) * DT * 2) && air < reachable && rel > 7 && this.earned(dir, side)) {
      this.done.add(id); if (this.done.size > 400) this.done.clear();
      const k = side < 0 ? 0 : 1, f = c.leg.at(c.s, HERE), wall = f.half - wide + side * c.d; // room to the barrier on the other side
      const squeeze = this.beside[1 - k]! < 0.55 || wall < 0.9, oncoming = dir < 0, power = clamp(1 - air / reachable, 0, 1);
      this.beside[k] = 0; this.chain.count++; this.chain.left = 1;
      const n = this.chain.count;
      this.gain((5 + 7 * power + Math.min(n - 1, 8) * 1.7 * M.chainPower) * (squeeze ? 1.5 : 1) * (oncoming ? 1.35 : 1) * M.nearNerve);
      this.grant({ heat: -M.nearCool, body: M.nearHeal, speed: M.nearKick, them: -M.nearSpirit });
      this.rig.treat(M.nearFree, 'near');
      this.events.push({ t: 'near', power, id, side, chain: n, ...(squeeze && { squeeze }), ...(oncoming && { oncoming }) });
      if (M.nearKick) this.events.push({ t: 'kick', power: clamp(M.nearKick / 5, 0.1, 1), why: 'near' });
      if (!t.honked && this.rng.chance(0.12 + power * 0.4)) { t.honked = true; this.events.push({ t: 'horn', id, side }); }
      this.police.saw(this, 0.35 + power * 0.4);
    }
  }

  /** Momentum, as you'd expect, and the lighter one goes flying. */
  private crash(c: CarState, rel: number, m1: number, m2: number, t: Npc | null, dd: number, bully: number, clip: number, fresh: boolean): void {
    const j = ((1.12 * rel * m2) / (m1 + m2)) * clip;
    c.vs = Math.max(3, c.vs - Math.max(0, j) * (1 - 0.7 * bully));
    // Thrown aside once, not again on every step that you're still touching.
    if (fresh) c.vd -= Math.sign(dd || 1) * Math.min(3.5, rel * 0.09);
    if (t && !t.siren && (fresh || !t.hurt)) this.cars.hit(t, clamp(rel / 26, 0.15, 1.2) * Math.min(1, 1600 / m2), Math.sign(dd || 1), ((1.25 * rel * m1) / (m1 + m2)) * clip);
  }

  /** Everything that trickles in or out while you drive. */
  private earn(): void {
    const c = this.car, M = this.mods, S = c.leg.spec, D = this.duel, tunnel = c.leg.inTunnel(c.s), moving = c.speed > 20 ? 1 : 0;
    let n = M.nerveDrip + (tunnel ? M.tunnelNerve : M.rainNerve * c.sky.rain) * moving;
    if (c.draft > 0.15 && !c.boosting) { n += 9 * c.draft * M.draftNerve; if (M.draftHeal) this.grant({ body: M.draftHeal * DT }); }
    if (c.slide > 0.3 && this.rig.way) { n += 13 * clamp(c.speed / 32, 0.4, 1.3) * c.slide * M.slideNerve; this.grant({ heat: -M.slideCool * DT, body: M.slideHeal * DT, them: -M.slideSpirit * DT }); }
    if (S.twoWay && c.d > 0.9 && moving && (c.s < c.leg.length - FORK_RUN || c.leg.next.length < 2) && (c.s > ONE_WAY.after || !closes(c.leg))) n += M.oncomingNerve;
    if (D.on) n += D.gap < 0 ? M.behindNerve : M.aheadNerve;
    if (c.heat > 0.8 * M.heatLimit) n += M.hotNerve;
    this.gain(n * DT);
    if (M.mend) this.grant({ body: M.mend * DT });
    // It's on its way before you get there, so that it's in as you pass. Any lane will do.
    if (this.pickup && this.pickup.s - c.s < leap(c.speed)) { this.pickup = null; this.cargo.on = true; this.cargo.health = this.pickupHealth; this.jolts = 0; this.events.push({ t: 'parcel', in: true, health: this.pickupHealth }); }
    { const at = this.charmAt, now = this.charmAt = c.s + 1.2; if (now > at) { const list = charmsOf(c.leg); for (let i = 0; i < list.length; i++) { const q = list[i]!; if (q.s > at && q.s <= now && Math.abs(q.d - c.d) < REACH) { this.charmed |= 1 << i; let n = 0; for (let k = 0; k < list.length; k++) n += (this.charmed >> k) & 1; this.events.push({ t: 'charm', i, n }); } } } }
    if (this.cargo.on) { const g = Math.hypot(this.rig.lat, Math.min(0, c.ax) * 0.6); if (g > 10.5) this.jolt((g - 10.5) * 0.17 * DT); }
  }

  // ───────── racing ─────────

  /** Brings the next rival onto the road, once there's nobody else to deal with. */
  private meet(): void {
    const c = this.car, r = this.foe;
    if (r) {
      const gap = along(r.car) - along(c), spent = r.mood === 'done' || r.mood === 'gone' || (r.mood === 'wait' && r.car.leg !== c.leg && r.car.leg !== c.leg.from);
      if (r.mood !== 'race' && ((spent && (gap < -70 || gap > 420 || !linked(r.car.leg, c.leg))) || gap < -260)) this.foe = null;
      // Took the other road by a whisker: it finds its way back to yours further on, out of sight.
      else if (r.mood === 'race' && r.car.leg.twin === c.leg && r.car.s > 75) { r.car.leg = c.leg; r.car.d = c.leg.lane(0); r.car.vd = 0; r.car.s = Math.max(r.car.s, c.s + 60); }
      return;
    }
    if (!this.due || this.duel.on || c.s > c.leg.length - 500) return;
    const s = c.s + (c.leg.spec.place === 'touge' ? 210 : c.leg.spec.place === 'inner' ? 260 : 330);
    if (this.cars.list.some((t) => t.leg === c.leg && t.lane === 0 && Math.abs(t.s - s) < 14)) return;
    this.call(this.due, s);
  }
  private call(id: string, s: number): void {
    this.foe = new Rival(this.rivals(id), this.leg, s, this.rng.fork(id)); this.due = null;
    this.duel = fractions({ on: false, you: 100, them: this.foe.skill.spirit * this.foe.skill.rounds, full: this.foe.skill.spirit * this.foe.skill.rounds, gap: 0, time: 0, round: 1, rounds: this.foe.skill.rounds });
  }

  private begin(r: Rival): void {
    const D = this.duel; r.mood = 'race'; r.since = 0; r.car.waiting = false; r.car.flash = 0.5; r.rig.shove += 3;
    D.on = true; D.time = 0; D.you = 100; D.gap = along(this.car) - along(r.car); this.lead = Math.sign(D.gap);
    this.events.push({ t: 'duel', phase: 'start', rival: r.car.id });
  }

  private fight(input: DriveInput): void {
    const c = this.car, r = this.foe, D = this.duel, M = this.mods;
    this.flashed += DT;
    const gap = r ? along(c) - along(r.car) : 0;
    if (input.flash) {
      c.flash = 0.5; this.events.push({ t: 'flash' }); this.gain(M.flashNerve); this.cars.flashed(c, M.flashClears);
      if (r && D.on && this.flashed > 6 && gap < 0 && gap > -22 && M.flashSpirit) { D.them = Math.max(0, D.them - M.flashSpirit); this.flashed = 0; }
    }
    if (!r) return;
    if (r.mood === 'wait') {
      // Once as you go by, once more when it's caught up, and that's all. Never with the fork coming up: that's enough to think about.
      const boss = c.leg.spec.kind === 'boss', again = r.asked === 1 && !r.refused && r.asking > ASK.again && gap < 45;
      if (gap > 12 && gap < 110 && (!r.asked || again) && linked(r.car.leg, c.leg) && (boss || c.s < c.leg.length - LAST)) {
        r.asked++; r.asking = 0; r.car.flash = 0.8;
        if (boss) this.begin(r); else this.events.push({ t: 'challenge', rival: r.car.id });
      }
      if (input.flash && gap > -75 && gap < 110 && r.mood === 'wait') this.begin(r);
      return;
    }
    if (!D.on) return;
    D.time += DT; D.gap = gap;
    if (Math.abs(gap) > 2.5 && Math.sign(gap) !== this.lead) {
      this.lead = Math.sign(gap); const you = gap > 0; this.events.push({ t: 'pass', you });
      if (you) { this.gain(M.passNerve); this.rig.treat(M.passFree, 'pass'); D.them = Math.max(0, D.them - M.passSpirit); if (M.passFree) this.events.push({ t: 'kick', power: 0.5, why: 'pass' }); }
    }
    // Whoever is behind has less to lose: their nerve fills, more the further back they are. The same for both of you.
    const chase = CHASE * smooth(8, 45, Math.abs(gap)) * DT;
    if (gap < 0) this.gain(chase); else r.car.nerve = Math.min(100, r.car.nerve + chase);
    // Side by side, or right on a bumper, nobody's winning. Past that it hurts more with every metre. Everyone gets a moment to find their feet.
    const far = clamp((Math.abs(gap) * clamp(48 / Math.max(20, c.speed), 1, 1.8) - CLOSE) / 115, 0, 1), nose = Math.abs(gap) > 2.5 ? 0.25 + 2 * smooth(15, 60, D.time) : 0; // nose to tail it still counts for something, more the longer it lasts
    const drain = (nose + (far > 0 ? 0.5 + 6.4 * far : 0)) * smooth(3, 10, D.time);
    if (gap > 0) D.them = Math.max(0, D.them - drain * M.theirDrain * DT);
    else D.you = Math.max(0, D.you - drain * M.yourDrain * LONG[D.rounds - 1]! * (c.draft > 0.2 ? 1 - M.draftShield : 1) * DT);
    if (D.them <= 0 || D.you <= 0) { this.settle(D.them <= 0); return; }
    // A boss down a stage drives harder, and flashes to say so. Nothing else happens: you haven't won anything yet.
    if (D.round < D.rounds && D.them <= (D.full * (D.rounds - D.round)) / D.rounds) { D.round++; r.round(D.round); r.car.flash = 0.8; this.events.push({ t: 'round', round: D.round, rounds: D.rounds, rival: r.car.id }); }
  }
  private settle(won: boolean): void {
    const r = this.foe; this.duel.on = false; if (!r) return;
    r.mood = won ? 'done' : 'gone'; r.since = 0;
    this.events.push({ t: 'duel', phase: won ? 'win' : 'lose', rival: r.car.id });
  }

  /** Gantries, forks and the join onto the next leg. */
  private cross(): void {
    const c = this.car, L = this.leg;
    if (!this.told && L.next.length && c.s > L.length - LAST) { this.told = true; this.events.push({ t: 'fork', options: L.next.map((n) => n.spec) }); }
    if (!L.next.length) { if (c.s >= L.length - 2 && !this.over) { if (this.duel.on) this.settle(this.duel.you * this.duel.full >= this.duel.them * 100); this.over = true; } return; }
    if (c.s < L.length) return;
    const n = L.next.length > 1 ? L.next[c.d < 0 ? 0 : 1]! : L.next[0]!;
    c.s -= L.length; c.d -= n.offset; c.leg = n; this.rig.joint = -1;
    this.previous = L; this.leg = n;
    if (!n.next.length) this.grow(n);
    this.enter(n);
  }
}

