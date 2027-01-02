import { createAudio } from '../../../lib/audio';
import type { CarState, PlaceId } from '../core/types';
import { weatherNow } from '../core/weather';
import type { Sim } from '../sim/sim';
import type { ShrineBeat } from '../world/shrine/visit';
import { ShrineSound } from './shrine';
import { Mix, TAKES } from './mix';
import { rivalById } from '../run/rivals';
import { loadWorklet, Road } from './road';
import { CLOCK, legNo, LEGS } from '../run/night';
import { clamp, smooth } from '../core/rng';
import type { InstrumentId } from './synth';
import type { TrackId } from './tracks';

export interface Volumes { music: number; sound: number }
export type Scene = 'title' | 'garage' | 'drive' | 'duel' | 'parking' | 'over' | 'dawn' | 'shrine';
export type UiSound = 'move' | 'pick' | 'back' | 'buy' | 'deny' | 'page';

const TRACK: Record<PlaceId, TrackId> = { bayshore: 'bay', inner: 'inner', coast: 'coast', touge: 'pass' };
const BOSS = ['bay', 'boss1', 'boss2', 'boss3'] as const satisfies readonly TrackId[];
/** Where the morning piece starts when somebody has just been beaten to it: four bars leaning on the door. */
const RISE = 2;
/** Minutes after 21:00 when the last road begins and it isn't night any more. */
const MORNING = 480;
const UI: Record<UiSound, [InstrumentId, number]> = { move: ['pen', 0.3], pick: ['stamp', 0.5], back: ['slide', 0.36], buy: ['cassette', 0.7], deny: ['deny', 0.45], page: ['page', 0.42] };
/** What's in the air when the engine's off: [loop, level, pan]. */
const AIR: Partial<Record<Scene, [InstrumentId, number, number][]>> = {
  title: [['rain', 0.11, 0], ['roar', 0.016, 0]], garage: [['hum', 0.05, 0.2], ['rain', 0.05, 0]], parking: [['hum', 0.035, 0.5], ['night', 0.034, 0], ['roar', 0.028, -0.4]], shrine: [['hum', 0.02, 0], ['night', 0.05, 0]], over: [['rain', 0.05, 0]], dawn: [['birds', 0.09, 0], ['waves', 0.1, -0.3]],
};

/** Minutes after nine, now: roads take time, and the night gets on while you're on them. */
const minutes = (sim: Sim): number => { const c = sim.car, q = c.leg.spec, n = legNo(q.id), from = CLOCK[n - 1]; return q.clock + clamp(c.s / c.leg.length, 0, 1) * (n > LEGS ? 24 : from === q.clock ? CLOCK[n]! - from : 48); };
/** How empty it's got: the band starts going home in the green hour, by quarter past three there's hardly anyone, and they're back for the blue. */
export const emptiness = (clock: number): number => smooth(278, 362, clock) * (1 - smooth(396, 436, clock));
/** The green hour, when nothing's quite in tune. */
const illness = (clock: number): number => smooth(255, 290, clock) * (1 - smooth(325, 352, clock));

/** The sound of an evening on any audio context, so the listening tests can run it faster than real time. */
export class Player {
  readonly mix: Mix;
  private road: Road | null = null;
  private name: Scene | null = null;
  private place: PlaceId = 'bayshore';
  /** Which act's boss is out there, 0 for nobody. */
  private boss: 0 | 1 | 2 | 3 = 0;
  private round = 0;
  /** The last one's beaten: it's getting light, whatever else happens. */
  private morning = false;
  /** The last boss to have settled it one way or the other. */
  private settled = '';
  /** A night that ended against something: since when, when the metal next ticks, when somebody next goes by, when there's a tune through the wall again. */
  private wreck: { at: number; tick: number; pass: number; tune: number; air: [InstrumentId, number, number][] } | null = null;
  private hours = { clock: 0, fog: 0 };
  get effort(): number { return this.road?.effort ?? 0; }
  private air: { gain: GainNode; src: AudioBufferSourceNode; pan: StereoPannerNode }[] = [];
  private airWish = 0;
  constructor(readonly ctx: BaseAudioContext, private signal: AbortSignal) { this.mix = new Mix(ctx, signal); }

  async load(): Promise<void> {
    const ok = loadWorklet(this.ctx), B = this.mix.bank;
    void B.need((Object.entries(TAKES) as [InstrumentId, number][]).filter(([i]) => Object.values(UI).some(([u]) => u === i)).flatMap(([i, n]) => Array.from({ length: n }, (_, k): [InstrumentId, number] => [i, k])));
    const works = await ok; if (this.signal.aborted) return; this.road = new Road(this.mix, works, (o) => void this.mix.music.ready(o.clock >= MORNING ? 'dawn' : o.kind === 'boss' && o.rival ? BOSS[rivalById(o.rival).boss ?? 0]! : TRACK[o.place]));
  }
  /** Everything a drive needs, made while the title's still up. */
  async prepare(place: PlaceId = 'bayshore'): Promise<void> { await this.mix.bank.need(Road.needs); void this.mix.bank.need((['tink', 'passby'] as const).flatMap((i) => Array.from({ length: TAKES[i]! }, (_, k): [InstrumentId, number] => [i, k]))); await this.mix.music.ready(TRACK[place]); }

  /** Minutes after 21:00; the night is over at 480. */
  clock(now: number, fog = 0): void { this.hours = { clock: now, fog }; this.mix.music.night = clamp(now / 480, 0, 1); }
  scene(name: Scene, place: PlaceId = this.place, boss = this.boss, round = this.round): void {
    const was = this.name, driving = name === 'drive' || name === 'duel'; if (!driving) { boss = 0; round = 0; if (name !== 'parking') this.settled = ''; }
    if (driving ? was === 'dawn' && this.boss === 0 && !this.settled : name !== 'dawn') this.morning = false;
    if (this.wreck && name !== 'over' && (was === 'over' || !driving)) this.again(driving);
    if (name === was && place === this.place && boss === this.boss && round === this.round) return;
    const back = this.back; this.back = false; const handed = this.boss === 3 && this.morning && !boss; this.name = name; this.place = place; this.boss = boss; this.round = round; const M = this.mix.music;
    M.race(name === 'duel' ? Math.max(1, round) : name === 'garage' || name === 'shrine' ? 1 : 0);
    const id: TrackId = driving ? (this.morning ? 'dawn' : boss ? BOSS[boss] : TRACK[place]) : name === 'parking' ? 'park' : name === 'dawn' ? 'dawn' : 'title';
    // Into and out of slow pieces, don't wait for their bar line: it can be three seconds off.
    const slow = !driving || was === null || !(was === 'drive' || was === 'duel');
    if (name === 'over' && this.wreck) { this.after(); return; }
    void M.play(id, back && !boss ? { from: 0, now: true, fade: 0.8 } : handed ? { from: RISE, fade: 1.1 } : { now: slow, fade: driving ? 1.4 : 2.4 }).then(() => { const T = M.playing; if (T && driving) void this.mix.bank.need(Road.notes(T.home)); });
    if (!driving) { this.road?.rest(); this.mix.open(name === 'over' ? 5200 : 16000, 0, 0.8); }
    void this.weather(AIR[name] ?? []);
  }
  /** Nobody's playing anything. The engine ticks as it cools, whatever weather there was goes on, and now and then somebody passes. */
  private after(): void { const w = this.wreck!, t = this.ctx.currentTime; w.pass = Math.max(w.pass, t + 1.4); this.road?.rest(); void this.mix.music.play(null, { now: true, fade: 0.3 }); void this.weather(w.air); }
  private back = false;
  /** Another night: a tape goes in, and the door opens on it. */
  private again(driving: boolean): void { this.wreck = null; this.back = driving; if (driving) this.mix.shot('cassette', { gain: 0.42, out: this.mix.paper }); this.mix.unlock(driving ? 2.2 : 1.2); }
  private cool(): void {
    const w = this.wreck; if (!w) return; const M = this.mix, t = this.ctx.currentTime, soon = t + 0.35;
    // Quick at first, then further and further apart, and never quite in time.
    if (w.tick < t - 1) w.tick = t + 0.2;
    while (w.tick < soon) { const u = w.tick - w.at, far = clamp(u / 40, 0, 1); if (u < 90) M.shot('tink', { gain: (0.24 + 0.18 * Math.random()) * (1 - 0.5 * far), pan: -0.25 + Math.random() * 0.5, at: w.tick, cut: 3600 }); w.tick += (0.16 + 2.6 * far ** 0.8) * (0.45 + 1.3 * Math.random() ** 1.6); }
    if (this.name !== 'over') return;
    if (w.pass < soon) { if (w.pass > t - 1) M.shot('passby', { gain: 0.2 + 0.16 * Math.random(), at: w.pass, rate: 0.92 + Math.random() * 0.16, cut: 3200 }); w.pass = Math.max(t, w.pass) + 5 + Math.random() * 8 * (1 + emptiness(this.hours.clock)); }
    if (t > w.tune) { w.tune = 1e9; M.ajar(); M.open(16000, 0, 0.5); void M.music.play('title', { now: true, fade: 3 }); }
  }
  private async weather(list: [InstrumentId, number, number][]): Promise<void> {
    const mine = ++this.airWish, t0 = this.ctx.currentTime; for (const a of this.air) { a.gain.gain.setTargetAtTime(0, t0, 0.5); a.src.stop(t0 + 3); a.src.onended = () => { a.src.disconnect(); a.gain.disconnect(); a.pan.disconnect(); }; } this.air = [];
    await this.mix.bank.need(list.map(([i]) => [i, 0])); if (mine !== this.airWish || this.signal.aborted) return;
    for (const [id, level, pan] of list) { const l = this.mix.loop(id); if (!l) continue; const p = this.ctx.createStereoPanner(); p.pan.value = pan; l.gain.connect(p).connect(this.mix.hits); l.gain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.9); this.air.push({ ...l, pan: p }); }
  }

  drive(sim: Sim, dt: number, engine: string): void {
    const spec = sim.car.leg.spec, D = sim.duel, r = sim.rival, boss = r && (D.on || r.waiting) ? rivalById(r.id).boss ?? 0 : 0; this.clock(minutes(sim), weatherNow(sim).fog);
    if (sim !== this.lastSim) { this.lastSim = sim; if (this.wreck) this.again(true); }
    if (sim.events.some((e) => e.t === 'wrecked') && !this.wreck) { const t = this.ctx.currentTime, W = weatherNow(sim), wild = spec.place === 'touge' ? 0.05 : spec.place === 'coast' ? 0.02 : 0; this.wreck = { at: t, tick: t + 1.9, pass: t + 4, tune: t + 14, air: [['rain', 0.025 + 0.16 * W.rain, 0], ['roar', 0.05, -0.3], ...(wild && !W.rain ? [['night', wild, 0.2] as [InstrumentId, number, number]] : []), ...(spec.place === 'coast' ? [['waves', 0.1, -0.4] as [InstrumentId, number, number]] : [])] }; this.mix.shut(); }
    // From the last knock on, the road's all there is: no races, no change of tune.
    if (this.wreck) { this.driven = this.ctx.currentTime; this.road?.update(sim, dt, engine); return; }
    for (const e of sim.events) if (e.t === 'duel' && e.phase !== 'start') { this.settled = e.rival; if (e.phase === 'win' && rivalById(e.rival).boss === 3) this.morning = true; }
    if (spec.clock >= MORNING) this.morning = true;
    // Before the last one's beaten there's a while when nobody's told you who's waiting: the boss's road plays the boss's tune from its first metre.
    const due = spec.kind === 'boss' && spec.rival && !r && spec.rival !== this.settled ? rivalById(spec.rival).boss ?? 0 : 0;
    if ((boss === 3 || due === 3) && !this.dawnAsked) { this.dawnAsked = true; void this.mix.music.ready('dawn'); }
    this.scene(D.on ? 'duel' : 'drive', spec.place, boss || due, D.on ? D.round : 0); this.back = false;
    this.driven = this.ctx.currentTime; this.road?.update(sim, dt, engine);
  }
  /** Round a car park: your engine and your tyres, and nothing that's out on the road. `click` is a lever: into another gear, or the handbrake. The music stays what it is. */
  lot(sim: Sim, car: CarState, dt: number, engine: string, click: 'gear' | 'brake' | null): void {
    if (this.wreck) return; if (this.yard?.of !== sim) this.yard = { of: sim, sim: Object.create(sim, { car: { value: car, writable: true }, traffic: { value: [] }, events: { value: [] }, rival: { value: null } }) as Sim };
    (this.yard.sim as { car: CarState }).car = car; this.driven = this.ctx.currentTime; this.road?.update(this.yard.sim, dt, engine);
    if (click) { this.mix.shot('joint', { gain: click === 'gear' ? 0.16 : 0.24, rate: click === 'gear' ? 1.7 : 1.35 }); if (click === 'brake') for (const k of [0, 1, 2]) this.mix.shot('pen', { gain: 0.16, rate: 1.5 + k * 0.12, at: this.ctx.currentTime + 0.06 + k * 0.045 }); }
  }
  private yard: { of: Sim; sim: Sim } | null = null;
  ui(what: UiSound): void {
    const [id, gain] = UI[what]; this.mix.shot(id, { gain, out: this.mix.paper });
  }
  private show: ShrineSound | null = null;
  /** The shrine, one beat at a time. */
  shrine(what: ShrineBeat, n = 0): void { (this.show ??= new ShrineSound(this.mix)).beat(what, n); }
  private driven = 0; private lastSim: Sim | null = null;
  private dawnAsked = false;
  /** Often. Also notices when nobody's driving any more (a page opened, the game paused) and lets the engine die away. */
  tick(): void {
    // The fighting tunes and the slow ones stay whole, and in a menu it's no particular time.
    const on = this.name === 'drive' || this.name === 'duel', h = on ? emptiness(this.hours.clock) : 0, M = this.mix; M.music.hush = this.boss || this.morning ? 0 : h; if (this.road) this.road.hush = h;
    M.air(on || this.wreck ? this.hours.fog : 0, this.boss || this.morning ? 0 : h, on ? illness(this.hours.clock) : 0); this.cool(); M.music.tick(); if (this.ctx.currentTime - this.driven > 0.3) this.road?.rest();
  }
  free(): void { this.road?.free(); this.road = null; for (const a of this.air) { a.src.stop(); a.src.disconnect(); a.gain.disconnect(); a.pan.disconnect(); } this.air = []; this.mix.free(); }
}

/** All sound. Made on the first tap; every call before that is remembered, not played. */
export class Sound {
  private ctx: AudioContext | null = null;
  private player: Player | null = null;
  private want: { name: Scene; place?: PlaceId } | null = { name: 'title' };
  private vol: Volumes = { music: 0.8, sound: 0.8 };
  private paused = false;
  private asleep = false;
  private clock = 0;
  private sleep = 0;
  constructor(private signal: AbortSignal) {}

  /** Call inside a tap or key press, when it ends too: a finger only counts once it's lifted. Safe to call again: it also wakes sound that the phone put to sleep. */
  start(): void {
    if (this.signal.aborted) return;
    if (this.ctx) { if (this.ctx.state !== 'running' && !this.asleep) this.wake(this.ctx); return; }
    if (typeof AudioContext === 'undefined') return;
    try { this.ctx = createAudio(this.signal); } catch { return; }
    const p = (this.player = new Player(this.ctx, this.signal)); p.mix.volume(this.vol.music, this.vol.sound); if (this.paused) p.mix.pause(true);
    void p.load().then(() => { if (!this.signal.aborted) void p.prepare(); });
    if (this.want) p.scene(this.want.name, this.want.place);
    // Notes go out half a second early, so this can be late. Hidden tabs sleep altogether, and the tune waits for them.
    this.clock = window.setInterval(() => p.tick(), 90);
    document.addEventListener('visibilitychange', () => this.rest(), { signal: this.signal });
    this.signal.addEventListener('abort', () => { clearInterval(this.clock); clearTimeout(this.sleep); p.free(); this.player = null; }, { once: true });
  }
  /** Which music and ambience should be playing. While driving, `drive` works this out by itself from the sim. */
  scene(name: Scene, opts: { place?: string; clock?: number } = {}): void { this.want = { name, ...(opts.place && { place: opts.place as PlaceId }) }; this.player?.scene(name, this.want.place); }
  /** Per frame while driving: engine, tyres, wind, traffic, and one-shots from sim.events. */
  drive(sim: Sim, dt: number, engine: string): void { this.want = { name: 'drive', place: sim.car.leg.spec.place }; this.player?.drive(sim, dt, engine); }
  /** UI sounds. */
  /** Every frame while the car's being driven in or out of a rest area. */
  lot(sim: Sim, car: CarState, dt: number, engine: string, click: 'gear' | 'brake' | null): void { this.player?.lot(sim, car, dt, engine, click); }
  ui(what: UiSound): void { this.player?.ui(what); }
  /** The shrine. */
  shrine(what: ShrineBeat, n = 0): void { this.player?.shrine(what, n); }
  volume(v: Volumes): void { this.vol = { ...v }; this.player?.mix.volume(v.music, v.sound); }
  pause(on: boolean): void { if (on !== this.paused) this.player?.mix.pause(on); this.paused = on; }

  /** Hidden: fade, then stop the clock, so the music picks up exactly where it was. */
  private rest(): void {
    const off = document.hidden, ctx = this.ctx; if (!ctx || off === this.asleep) return; this.asleep = off; clearTimeout(this.sleep); this.player?.mix.hush(off);
    if (off) this.sleep = window.setTimeout(() => { if (this.asleep && ctx.state === 'running') void ctx.suspend(); }, 180); else this.wake(ctx);
  }
  /** A phone in the middle of a call says no: the next tap asks again. */
  private wake(ctx: AudioContext): void { ctx.resume().catch(() => {}); }
}
