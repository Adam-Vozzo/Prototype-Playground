/** Renders the game's sound faster than real time, for scripts/midnight-wash/listen.mjs. Nothing in the game imports this. */
import { pilot } from '../dev/stage';
import type { DriveInput, LegKind, LegSpec, PlaceId, SimEvent, Weather } from '../core/types';
import { legSpec, Run } from '../run/run';
import { Sim } from '../sim/sim';
import { Player, type Scene, type UiSound } from './audio';
import { voiceOf } from './engines';
import { Engine, loadWorklet, Road } from './road';
import { INSTRUMENTS } from './synth';
import { TRACKS, type TrackId } from './tracks';

const SR = 44100;
export interface Take { sr: number; ch: string[]; /** How hard the engine was working, 60 times a second. */ effort?: number[] }
const pack = (b: AudioBuffer): Take => ({ sr: b.sampleRate, ch: Array.from({ length: b.numberOfChannels }, (_, c) => { const f = b.getChannelData(c), i = new Uint8Array(new Float32Array(f).buffer); let s = ''; for (let o = 0; o < i.length; o += 32768) s += String.fromCharCode(...i.subarray(o, o + 32768)); return btoa(s); }) });
/** Calls `step` every `dt` seconds of the render. */
async function render(ctx: OfflineAudioContext, secs: number, dt: number, step: (t: number) => void | Promise<void>): Promise<Take> {
  const at = (t: number): void => { if (t < secs - 0.01) void ctx.suspend(t).then(async () => { await step(ctx.currentTime); at(t + dt); await ctx.resume(); }); }; at(dt);
  return pack(await ctx.startRendering());
}

/** Idle, four gears, a lift, a cruise, one long pull, then into the limiter. 27 s. */
export async function engine(id: string, worklet = true): Promise<Take> {
  const secs = 27, ctx = new OfflineAudioContext(2, secs * SR, SR), e = new Engine(ctx, voiceOf(id), worklet && await loadWorklet(ctx), false); e.out.gain.value = 1; e.out.connect(ctx.destination); let g = 0;
  return render(ctx, secs, 1 / 60, (t) => {
    let rev = 0, load = 0;
    if (t >= 2 && t < 12) { const u = (t - 2) / 2.5, n = Math.floor(u), lo = [0.12, 0.55, 0.62, 0.68][n]!; if (n > g) { g = n; e.shift(true); } rev = lo + ((0.985 - lo) * (1 - Math.exp(-(u - n) * 2))) / 0.8647; load = 1; }
    else if (t < 15 && t >= 12) rev = 0.95 - (t - 12) * 0.17; else if (t < 18 && t >= 15) { rev = 0.6; load = 0.35; } else if (t >= 18) { rev = Math.min(1.02, (t - 18) / 8); load = 1; }
    e.set(rev, load, 0, 1);
  });
}
/** A track from the top; someone starts racing you at `heat` seconds. */
export async function track(id: TrackId, secs: number, heat = 1e9, every = 1e9, /** The page freezes from here to there. */ stall: [number, number] = [1e9, 1e9]): Promise<Take> {
  const ctx = new OfflineAudioContext(2, secs * SR, SR), stop = new AbortController(), p = new Player(ctx, stop.signal); p.mix.volume(0.8, 0.8); await p.mix.music.ready(id); await p.mix.music.play(id, { now: true });
  const out = await render(ctx, secs, 0.1, (t) => { p.mix.music.race(t > heat ? 1 + Math.floor((t - heat) / every) : 0); if (t < stall[0] || t >= stall[1]) p.tick(); }); stop.abort(); return out;
}
export interface Drive { place?: PlaceId; kind?: LegKind; secs?: number; car?: string; rival?: number; /** Whose road it is: a boss's id. */ who?: string; /** When each round is won. */ rounds?: number[]; weather?: Partial<Weather>; tunnels?: [number, number][]; speed?: number; traffic?: boolean; music?: number; sound?: number; clock?: number;
  /** [from, to, input] */ hands?: [number, number, Partial<DriveInput>][]; /** [at, event] put in by hand. */ events?: [number, SimEvent][]; /** Other scenes at given times. */ scenes?: [number, Scene][] }
/** A real drive in the real sim, heard from the driver's seat. */
export async function drive(o: Drive): Promise<Take> {
  const secs = o.secs ?? 30, ctx = new OfflineAudioContext(2, secs * SR, SR), stop = new AbortController(), p = new Player(ctx, stop.signal), place = o.place ?? 'bayshore'; p.mix.volume(o.music ?? 0.8, o.sound ?? 0.8);
  const spec = legSpec('a', 7, place, o.kind ?? 'cruise', o.clock ?? 150, { weather: { rain: 0, wet: 0.35, fog: 0, ...o.weather }, tunnels: o.tunnels ?? [], length: 9000, ...((o.rival !== undefined || o.who) && { rival: o.who ?? 'test' }) }), run = new Run(7);
  const sim = new Sim({ first: spec, after: () => [] }, run.stats(), (id) => run.rival(id), 5), c = sim.car; if (!o.traffic) { sim.quiet = true; sim.traffic.length = 0; } c.s = 300; c.vs = c.speed = o.speed ?? 20; 
  await p.load(); await p.prepare(place); await p.mix.bank.need(Road.notes(p.mix.music.playing?.home ?? TRACKS[({ bayshore: 'bay', inner: 'inner', coast: 'coast', touge: 'pass' } as const)[place]].home)); for (const s of o.scenes ?? []) await p.mix.music.ready(({ parking: 'park', dawn: 'dawn' } as Record<string, TrackId>)[s[1]] ?? 'title');
  if (o.who) for (const id of ['boss1', 'boss2', 'boss3', 'dawn'] as const) await p.mix.music.ready(id);
  const effort: number[] = [], due = [...(o.rounds ?? [])];
  let i = 0, flashed = false, name: Scene | null = null, parked = false;
  const out = await render(ctx, secs, 1 / 60, async (t) => {
    i++; const sc = (o.scenes ?? []).filter(([a]) => a <= t).at(-1); if (sc && sc[1] !== name) { name = sc[1]; p.scene(name); parked = name !== 'drive'; await new Promise((r) => setTimeout(r, 30)); }
    if (!parked) { const h: Partial<DriveInput> = Object.assign({}, ...(o.hands ?? []).filter(([a, b]) => t >= a && t < b).map((x) => x[2])); if (o.rival !== undefined && t > 4 && !flashed) { sim.race(o.rival); flashed = true; } if (t >= due[0]!) { due.shift(); sim.duel.them = 0; } sim.advance(1 / 60, pilot(sim, h)); for (const [a, e] of o.events ?? []) if (t >= a && t < a + 1 / 60) sim.events.push(e); p.drive(sim, 1 / 60, o.car ?? 'hachi'); effort.push(p.effort); if (i < 4) await new Promise((r) => setTimeout(r, 30)); }
    if (!(i % 5)) p.tick();
  });
  stop.abort(); return { ...out, effort };
}
/** A whole night in three minutes: title, the bay, a duel on the inner loop, the parking area, the last one, morning. Real sims all the way; only the rounds are cut short. */
export async function demo(): Promise<Take & { log: string[] }> {
  const secs = 192, ctx = new OfflineAudioContext(2, secs * SR, SR), stop = new AbortController(), p = new Player(ctx, stop.signal), run = new Run(7), log: string[] = [];
  p.mix.volume(0.7, 0.8); await p.load(); await p.mix.bank.need(Road.needs); for (const id of ['title', 'bay', 'inner', 'park', 'boss3', 'dawn'] as const) { await p.mix.music.ready(id); await p.mix.bank.need(Road.notes(TRACKS[id].home)); } await p.mix.bank.need(Array.from({ length: 16 }, (_, k): ['pager', number] => ['pager', k]));
  const road = (place: PlaceId, kind: LegKind, clock: number, speed: number, more: Partial<LegSpec> = {}, traffic = true): Sim => { const spec = legSpec('a', 7, place, kind, clock, { weather: { rain: 0, wet: 0.35, fog: 0 }, tunnels: [], length: 9000, ...more }), sim = new Sim({ first: spec, after: () => [] }, run.stats(), (id) => run.rival(id), 5), c = sim.car; if (!traffic) { sim.quiet = true; sim.traffic.length = 0; } c.s = 300; c.vs = c.speed = speed; return sim; };
  // The game does this too: once it's morning you've got the road to yourself, and then you've stopped looking at the instruments.
  // [from, scene or road, car]
  const acts: [number, Scene | (() => Sim), string][] = [[0, 'title', ''], [16, () => road('bayshore', 'cruise', 70, 9), 'hachi'], [52, () => road('inner', 'duel', 108, 30, { rival: 'test', tunnels: [[1750, 2150]] }), 'hachi'], [97, 'parking', ''], [113, () => road('coast', 'boss', 446, 32, { rival: 'shirakawa' }), 'hachi'], [161, 'dawn', '']];
  const hands: [number, number, Partial<DriveInput>][] = [[36, 39.5, { boost: true }], [47, 49, { throttle: 0 }], [66, 69, { boost: true }], [80, 81.1, { slide: true, steer: 0.55 }], [84, 85, { slide: true, steer: -0.5 }], [118, 121, { boost: true }], [141, 144, { boost: true }]];
  const race: [number, number][] = [[57, 26], [116, 24]], over = [94, 127, 138, 150], ui: [number, UiSound][] = [[12, 'move'], [13.2, 'move'], [15.2, 'buy'], [99, 'pager'], [104, 'page'], [108, 'move'], [109.5, 'buy'], [112, 'back']];
  let sim: Sim | null = null, car = '', i = 0;
  const out = await render(ctx, secs, 1 / 60, async (t) => {
    i++; const wait = (): Promise<void> => new Promise((r) => setTimeout(r, 40));
    while (acts[0] && t >= acts[0][0]) { const [, a, w] = acts.shift()!; car = w; if (typeof a === 'string') { sim = null; p.scene(a); } else { sim = a(); p.drive(sim, 1 / 60, car); } await wait(); }
    if (ui[0] && t >= ui[0][0]) p.ui(ui.shift()![1]);
    if (sim) {
      if (race[0] && t >= race[0][0]) sim.race(race.shift()![1]); if (t >= over[0]!) { over.shift(); sim.duel.them = 0; if (!over.length) { sim.quiet = true; sim.traffic = sim.traffic.filter((q) => q.leg.start + q.s < sim!.leg.start + sim!.car.s); } }
      sim.advance(1 / 60, pilot(sim, Object.assign({}, ...hands.filter(([a, b]) => t >= a && t < b).map((h) => h[2])))); p.drive(sim, 1 / 60, car);
      for (const e of sim.events) if (!['shift', 'joint'].includes(e.t)) log.push(`${t.toFixed(1)} ${e.t}${'phase' in e ? ` ${e.phase}` : ''}${'you' in e ? ` ${e.you}` : ''}`); if (sim.events.some((e) => e.t === 'duel')) await wait();
    }
    if (!(i % 5)) p.tick();
  });
  stop.abort(); return { ...out, log };
}
/** Menus and one-shots in a row, 0.9 s apart. */
export async function menu(list: UiSound[]): Promise<Take> {
  const secs = list.length * 0.9 + 1, ctx = new OfflineAudioContext(2, secs * SR, SR), stop = new AbortController(), p = new Player(ctx, stop.signal); p.mix.volume(0.8, 0.8); await p.load(); await p.mix.bank.need(Array.from({ length: 16 }, (_, k): ['pager', number] => ['pager', k])); await new Promise((r) => setTimeout(r, 600)); let k = 0;
  const out = await render(ctx, secs, 0.9, () => { const w = list[k++]; if (w) p.ui(w); }); stop.abort(); return out;
}
/** Only the stereo, changing scene: [seconds, scene, place]. */
export async function evening(list: [number, Scene, PlaceId?][], secs: number, clock = 100): Promise<Take> {
  const ctx = new OfflineAudioContext(2, secs * SR, SR), stop = new AbortController(), p = new Player(ctx, stop.signal); p.mix.volume(0.8, 0.8); p.clock(clock); for (const id of ['title', 'bay', 'inner', 'coast', 'pass', 'park', 'dawn'] as const) await p.mix.music.ready(id); let k = 0;
  const out = await render(ctx, secs, 0.1, async (t) => { while (list[k] && list[k]![0] <= t) { p.scene(list[k]![1], list[k]![2]); k++; await new Promise((r) => setTimeout(r, 40)); } p.tick(); }); stop.abort(); return out;
}
export const names = { tracks: Object.keys(TRACKS), instruments: Object.keys(INSTRUMENTS) };
