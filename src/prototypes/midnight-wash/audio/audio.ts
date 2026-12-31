import { createAudio } from '../../../lib/audio';
import type { PlaceId } from '../core/types';
import type { Sim } from '../sim/sim';
import { Mix, TAKES } from './mix';
import { loadWorklet, Road } from './road';
import type { InstrumentId } from './synth';
import type { TrackId } from './tracks';

export interface Volumes { music: number; sound: number }
export type Scene = 'title' | 'garage' | 'drive' | 'duel' | 'parking' | 'over' | 'dawn';
export type UiSound = 'move' | 'pick' | 'back' | 'buy' | 'deny' | 'page' | 'pager';

const TRACK: Record<PlaceId, TrackId> = { bayshore: 'bay', inner: 'inner', coast: 'coast', touge: 'pass' };
const UI: Record<UiSound, [InstrumentId, number]> = { move: ['pen', 0.3], pick: ['stamp', 0.5], back: ['slide', 0.36], buy: ['cassette', 0.7], deny: ['deny', 0.45], page: ['page', 0.42], pager: ['pager', 0.09] };
/** What's in the air when the engine's off: [loop, level, pan]. */
const AIR: Partial<Record<Scene, [InstrumentId, number, number][]>> = {
  title: [['rain', 0.11, 0], ['roar', 0.016, 0]], garage: [['hum', 0.05, 0.2], ['rain', 0.05, 0]], parking: [['hum', 0.035, 0.5], ['night', 0.034, 0], ['roar', 0.028, -0.4]], over: [['rain', 0.05, 0]], dawn: [['birds', 0.09, 0], ['waves', 0.1, -0.3]],
};

/** The sound of an evening on any audio context, so the listening tests can run it faster than real time. */
export class Player {
  readonly mix: Mix;
  private road: Road | null = null;
  private name: Scene | null = null;
  private place: PlaceId = 'bayshore';
  private boss = false;
  private air: { gain: GainNode; src: AudioBufferSourceNode; pan: StereoPannerNode }[] = [];
  private airWish = 0;
  constructor(readonly ctx: BaseAudioContext, private signal: AbortSignal) { this.mix = new Mix(ctx, signal); }

  async load(): Promise<void> {
    const ok = loadWorklet(this.ctx), B = this.mix.bank;
    void B.need((Object.entries(TAKES) as [InstrumentId, number][]).filter(([i]) => Object.values(UI).some(([u]) => u === i)).flatMap(([i, n]) => Array.from({ length: n }, (_, k): [InstrumentId, number] => [i, k])));
    const works = await ok; if (this.signal.aborted) return; this.road = new Road(this.mix, works, (p) => void this.mix.music.ready(TRACK[p]));
  }
  /** Everything a drive needs, made while the title's still up. */
  async prepare(place: PlaceId = 'bayshore'): Promise<void> { await this.mix.bank.need(Road.needs); await this.mix.music.ready(TRACK[place]); }

  /** Minutes after 21:00; the night is over at 480. */
  clock(minutes: number): void { this.mix.music.night = Math.min(1, Math.max(0, minutes / 480)); }
  scene(name: Scene, place: PlaceId = this.place, boss = this.boss): void {
    const was = this.name, moved = place !== this.place || boss !== this.boss; if (name === was && !moved) return;
    this.name = name; this.place = place; this.boss = boss; const M = this.mix.music, driving = name === 'drive' || name === 'duel';
    M.race(name === 'duel' || name === 'garage' ? 1 : 0);
    const id: TrackId = driving ? (name === 'duel' && boss ? 'pass' : TRACK[place]) : name === 'parking' ? 'park' : name === 'dawn' ? 'dawn' : 'title';
    // Into and out of slow pieces, don't wait for their bar line: it can be three seconds off.
    const slow = !driving || was === null || !(was === 'drive' || was === 'duel');
    void M.play(id, { now: slow, fade: driving ? 1.4 : 2.4 }).then(() => { const T = M.playing; if (T && driving) void this.mix.bank.need(Road.notes(T.home)); });
    if (!driving) { this.road?.rest(); this.mix.open(name === 'over' ? 5200 : 16000, 0, 0.8); }
    void this.weather(AIR[name] ?? []);
  }
  private async weather(list: [InstrumentId, number, number][]): Promise<void> {
    const mine = ++this.airWish, t0 = this.ctx.currentTime; for (const a of this.air) { a.gain.gain.setTargetAtTime(0, t0, 0.5); a.src.stop(t0 + 3); a.src.onended = () => { a.src.disconnect(); a.gain.disconnect(); a.pan.disconnect(); }; } this.air = [];
    await this.mix.bank.need(list.map(([i]) => [i, 0])); if (mine !== this.airWish || this.signal.aborted) return;
    for (const [id, level, pan] of list) { const l = this.mix.loop(id); if (!l) continue; const p = this.ctx.createStereoPanner(); p.pan.value = pan; l.gain.connect(p).connect(this.mix.hits); l.gain.gain.setTargetAtTime(level, this.ctx.currentTime, 0.9); this.air.push({ ...l, pan: p }); }
  }

  drive(sim: Sim, dt: number, engine: string): void {
    const spec = sim.car.leg.spec; this.clock(spec.clock); this.scene(sim.duel.on ? 'duel' : 'drive', spec.place, spec.kind === 'boss');
    this.driven = this.ctx.currentTime; this.road?.update(sim, dt, engine);
  }
  ui(what: UiSound): void {
    const [id, gain] = UI[what]; if (what !== 'pager') { this.mix.shot(id, { gain, out: this.mix.paper }); return; }
    const t = this.ctx.currentTime, n = 4 + Math.floor(Math.random() * 3); for (let k = 0; k < n; k++) this.mix.shot(id, { take: Math.floor(Math.random() * 16), gain, at: t + 0.02 + k * 0.1, pan: 0.25, out: this.mix.paper });
  }
  private driven = 0;
  /** Often. Also notices when nobody's driving any more (a page opened, the game paused) and lets the engine die away. */
  tick(): void { this.mix.music.tick(); if (this.ctx.currentTime - this.driven > 0.3) this.road?.rest(); }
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

  /** Call inside a tap or key press. Safe to call again: it also wakes sound that the phone put to sleep. */
  start(): void {
    if (this.signal.aborted) return;
    if (this.ctx) { if (this.ctx.state !== 'running' && !this.asleep) void this.ctx.resume(); return; }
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
  ui(what: UiSound): void { this.player?.ui(what); }
  volume(v: Volumes): void { this.vol = { ...v }; this.player?.mix.volume(v.music, v.sound); }
  pause(on: boolean): void { if (on !== this.paused) this.player?.mix.pause(on); this.paused = on; }

  /** Hidden: fade, then stop the clock, so the music picks up exactly where it was. */
  private rest(): void {
    const off = document.hidden, ctx = this.ctx; if (!ctx || off === this.asleep) return; this.asleep = off; clearTimeout(this.sleep); this.player?.mix.hush(off);
    if (off) this.sleep = window.setTimeout(() => { if (this.asleep && ctx.state === 'running') void ctx.suspend(); }, 180); else void ctx.resume();
  }
}
