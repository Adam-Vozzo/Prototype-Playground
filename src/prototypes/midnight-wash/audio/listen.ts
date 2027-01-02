/** Renders the game's sound faster than real time, for scripts/midnight-wash/listen.mjs. Nothing in the game imports this. */
import { pilot } from '../dev/stage';
import type { DriveInput, LegKind, LegSpec, PlaceId, SimEvent, TrafficCar, Weather } from '../core/types';
import { legSpec, Run } from '../run/run';
import { Sim } from '../sim/sim';
import type { BoxBeat } from './box';
import { Show } from '../ui/pages/box-show';
import { Player, type Scene, type UiSound } from './audio';
import { voiceFor, voiceOf } from './engines';
import { rivalById } from '../run/rivals';
import { Game } from '../game';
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
  const secs = 27, ctx = new OfflineAudioContext(2, secs * SR, SR), e = new Engine(ctx, id.startsWith('@') ? voiceFor(id.slice(1), rivalById(id.slice(1)).car) : voiceOf(id), worklet && await loadWorklet(ctx), false); e.out.gain.value = 1; e.out.connect(ctx.destination); let g = 0;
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
export interface Drive { place?: PlaceId; kind?: LegKind; secs?: number; car?: string; rival?: number; /** Whose road it is: a boss's id. */ who?: string; /** When each stage is won. */ rounds?: number[]; weather?: Partial<Weather>; tunnels?: [number, number][]; speed?: number; traffic?: boolean; music?: number; sound?: number; clock?: number;
  /** [from, to, input] */ hands?: [number, number, Partial<DriveInput>][]; /** [at, event] put in by hand. */ events?: [number, SimEvent][]; /** Other scenes at given times. */ scenes?: [number, Scene][] }
/** Whoever you're racing loses what's left of this stage: of the whole race, if it's the last. */
const stage = (sim: Sim): void => { const D = sim.duel; D.them = Math.max(0, D.full * (1 - D.round / D.rounds)); };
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
    if (!parked) { const h: Partial<DriveInput> = Object.assign({}, ...(o.hands ?? []).filter(([a, b]) => t >= a && t < b).map((x) => x[2])); if (o.rival !== undefined && t > 4 && !flashed) { sim.race(o.rival); flashed = true; } if (t >= due[0]!) { due.shift(); stage(sim); } sim.advance(1 / 60, pilot(sim, h)); for (const [a, e] of o.events ?? []) if (t >= a && t < a + 1 / 60) sim.events.push(e); p.drive(sim, 1 / 60, o.car ?? 'hachi'); effort.push(p.effort); if (i < 4) await new Promise((r) => setTimeout(r, 30)); }
    if (!(i % 5)) p.tick();
  });
  stop.abort(); return { ...out, effort };
}
export type Against = 'wall' | 'lorry' | 'bus' | 'oncoming' | 'lorryon' | 'car';
/** The end of a night, in the real game: driving along with the music up, into something at about seven seconds, the words, the page, and the next night at `again`. */
export async function wreck(what: Against, o: { secs?: number; again?: number; place?: PlaceId; weather?: Partial<Weather>; clock?: number; music?: number; sound?: number } = {}): Promise<Take & { log: string[] }> {
  const secs = o.secs ?? 24, again = o.again ?? 17, ctx = new OfflineAudioContext(2, secs * SR, SR), stop = new AbortController(), p = new Player(ctx, stop.signal), on = what === 'oncoming' || what === 'lorryon', place = o.place ?? (on ? 'coast' : 'bayshore'), log: string[] = []; p.mix.volume(o.music ?? 0.8, o.sound ?? 0.8);
  const game = new Game(3), spec = legSpec('a', 7, place, 'cruise', o.clock ?? 100, { weather: { rain: 0, wet: 0.35, fog: 0, ...o.weather }, tunnels: [], length: 9000 }), run = new Run(7); (run as { plan: Run['plan'] }).plan = { first: spec, after: () => [] }; game.use(run); game.phase = 'drive';
  { const c = game.sim.car; c.s = 300; c.vs = c.speed = 40; } await p.load(); await p.prepare(place); await p.mix.music.ready('title'); await p.mix.music.ready('bay'); await p.mix.bank.need(Road.notes(TRACKS.bay.home)); await p.mix.bank.need([0, 1, 2, 3, 4, 5].flatMap((k): ['tink' | 'passby', number][] => [['tink', k], ['passby', Math.min(3, k)]])); await p.mix.bank.need([['cassette', 0], ['cassette', 1]]);
  let i = 0, was = '', began = false, target: TrafficCar | null = null, dead = false; const wait = (): Promise<void> => new Promise((r) => setTimeout(r, 40));
  const out = await render(ctx, secs, 1 / 60, async (t) => {
    i++; const sim = game.sim, c = sim.car;
    if (!began && t >= again) { began = true; game.begin(5); log.push(`${t.toFixed(2)} next night`); }
    if (t > 5 && !target && what !== 'wall' && !dead) target = sim.put(on ? 190 : 55, on ? spec.lanes - 1 : 0, what === 'lorry' || what === 'lorryon' ? 'truck' : what === 'bus' ? 'bus' : what === 'car' ? 'sedan' : 'taxi');
    if (target && !dead) { target.d = c.d; sim.traffic = sim.traffic.filter((q) => q === target || Math.abs(q.d - c.d) > 2.2 || q.s < c.s); }
    if (t > 5 && !dead) c.body = 1;
    const go = t > 6 && what === 'wall' ? { steer: 0.7, throttle: 1, brake: 0 } : target ? { throttle: 1, brake: 0 } : {};
    game.step(1 / 60, pilot(game.sim, dead ? {} : go, dead ? undefined : target?.d));
    if (game.phase !== was) { was = game.phase; log.push(`${t.toFixed(2)} ${was}`); p.scene(was as Scene, game.sim.leg.spec.place); await wait(); }
    if (game.phase === 'drive') p.drive(game.sim, 1 / 60, game.run.car);
    if (game.sim.events.some((e) => e.t === 'wrecked')) { dead = true; log.push(`${t.toFixed(2)} ${game.run.ended?.blow?.what} at ${game.run.ended?.blow?.speed.toFixed(0)} m/s`); }
    if (i < 4) await wait(); if (!(i % 5)) p.tick();
  });
  stop.abort(); return { ...out, log };
}
/** Somebody behind you, then past you. Four channels: the whole mix, then only them. `real`: a race as it's raced, started from `real` metres ahead (minus is behind); without it they're led by the hand: far back, close on the left, across to the right, by, and away. `rows`: [seconds, metres ahead of you, metres to your right, your effort, their speed], 60 a second. */
export async function chase(who: string, o: { real?: number; place?: PlaceId; secs?: number; car?: string; music?: number; weather?: Partial<Weather>; speed?: number } = {}): Promise<Take & { rows: number[][] }> {
  const secs = o.secs ?? (o.real === undefined ? 30 : 60), ctx = new OfflineAudioContext(4, secs * SR, SR), stop = new AbortController(), p = new Player(ctx, stop.signal), place = o.place ?? 'bayshore', rows: number[][] = []; p.mix.volume(o.music ?? 0.8, 0.8);
  const spec = legSpec('a', 7, place, 'duel', 150, { weather: { rain: 0, wet: 0.35, fog: 0, ...o.weather }, tunnels: [], length: 12000, rival: who }), run = new Run(7), sim = new Sim({ first: spec, after: () => [] }, run.stats(), (id) => run.rival(id), 5), c = sim.car; sim.quiet = true; sim.traffic.length = 0; c.s = 300; c.vs = c.speed = o.speed ?? 40;
  await p.load(); await p.prepare(place);
  const road = (p as unknown as { road: Road }).road, split = ctx.createChannelSplitter(2), merge = ctx.createChannelMerger(4); road.them.connect(split); split.connect(merge, 0, 2); split.connect(merge, 1, 3); merge.connect(ctx.destination);
  let i = 0; const key: [number, number, number][] = [[0, -60, 0], [5, -60, 0], [10, -14, 0], [13, -11, -3], [16, -10, -3], [19, -10, 3], [22, -8, 3], [24, 0, 3], [26, 12, 2], [30, 40, 0]];
  const out = await render(ctx, secs, 1 / 60, async (t) => {
    i++; if (i === 2) sim.race(o.real ?? -60); sim.advance(1 / 60, pilot(sim, o.real === undefined && t > 2 ? { steer: 0 } : {})); const r = sim.rival;
    if (r && o.real === undefined) { let k = key.findIndex(([a]) => a > t); if (k < 1) k = key.length - 1; const [a, g, d] = key[k - 1]!, [b, h, e] = key[k]!, u = Math.min(1, (t - a) / (b - a)); r.s = c.s + g + (h - g) * u; r.d = c.d + d + (e - d) * u; r.speed = r.vs = c.speed + (h - g) / (b - a); if (sim.duel.on) sim.duel.you = sim.duel.them = 100; }
    p.drive(sim, 1 / 60, o.car ?? 'hachi'); rows.push([t, r ? r.leg.start + r.s - c.leg.start - c.s : 999, r ? r.d - c.d : 0, p.effort, r?.speed ?? 0]); if (i < 4) await new Promise((r) => setTimeout(r, 40)); if (!(i % 5)) p.tick();
  });
  stop.abort(); return { ...out, rows };
}
/** A whole night in three minutes: title, the bay, a duel on the inner loop, the parking area, the last one, morning. Real sims all the way; only the rounds are cut short. */
export async function demo(): Promise<Take & { log: string[] }> {
  const secs = 192, ctx = new OfflineAudioContext(2, secs * SR, SR), stop = new AbortController(), p = new Player(ctx, stop.signal), run = new Run(7), log: string[] = [];
  p.mix.volume(0.7, 0.8); await p.load(); await p.mix.bank.need(Road.needs); for (const id of ['title', 'bay', 'inner', 'park', 'boss3', 'dawn'] as const) { await p.mix.music.ready(id); await p.mix.bank.need(Road.notes(TRACKS[id].home)); }
  const road = (place: PlaceId, kind: LegKind, clock: number, speed: number, more: Partial<LegSpec> = {}, traffic = true): Sim => { const spec = legSpec('a', 7, place, kind, clock, { weather: { rain: 0, wet: 0.35, fog: 0 }, tunnels: [], length: 9000, ...more }), sim = new Sim({ first: spec, after: () => [] }, run.stats(), (id) => run.rival(id), 5), c = sim.car; if (!traffic) { sim.quiet = true; sim.traffic.length = 0; } c.s = 300; c.vs = c.speed = speed; return sim; };
  // The game does this too: once it's morning you've got the road to yourself, and then you've stopped looking at the instruments.
  // [from, scene or road, car]
  const acts: [number, Scene | (() => Sim), string][] = [[0, 'title', ''], [16, () => road('bayshore', 'cruise', 70, 9), 'hachi'], [52, () => road('inner', 'duel', 108, 30, { rival: 'test', tunnels: [[1750, 2150]] }), 'hachi'], [97, 'parking', ''], [113, () => road('coast', 'boss', 446, 32, { rival: 'shirakawa' }), 'hachi'], [161, 'dawn', '']];
  const hands: [number, number, Partial<DriveInput>][] = [[36, 39.5, { boost: true }], [47, 49, { throttle: 0 }], [66, 69, { boost: true }], [80, 81.1, { slide: true, steer: 0.55 }], [84, 85, { slide: true, steer: -0.5 }], [118, 121, { boost: true }], [141, 144, { boost: true }]];
  const race: [number, number][] = [[57, 26], [116, 24]], over = [94, 127, 138, 150], ui: [number, UiSound][] = [[12, 'move'], [13.2, 'move'], [15.2, 'buy'], [104, 'page'], [108, 'move'], [109.5, 'buy'], [112, 'back']];
  let sim: Sim | null = null, car = '', i = 0;
  const out = await render(ctx, secs, 1 / 60, async (t) => {
    i++; const wait = (): Promise<void> => new Promise((r) => setTimeout(r, 40));
    while (acts[0] && t >= acts[0][0]) { const [, a, w] = acts.shift()!; car = w; if (typeof a === 'string') { sim = null; p.scene(a); } else { sim = a(); p.drive(sim, 1 / 60, car); } await wait(); }
    if (ui[0] && t >= ui[0][0]) p.ui(ui.shift()![1]);
    if (sim) {
      if (race[0] && t >= race[0][0]) sim.race(race.shift()![1]); if (t >= over[0]!) { over.shift(); stage(sim); if (!over.length) { sim.quiet = true; sim.traffic = sim.traffic.filter((q) => q.leg.start + q.s < sim!.leg.start + sim!.car.s); } }
      sim.advance(1 / 60, pilot(sim, Object.assign({}, ...hands.filter(([a, b]) => t >= a && t < b).map((h) => h[2])))); p.drive(sim, 1 / 60, car);
      for (const e of sim.events) if (!['shift', 'joint'].includes(e.t)) log.push(`${t.toFixed(1)} ${e.t}${'phase' in e ? ` ${e.phase}` : ''}${'you' in e ? ` ${e.you}` : ''}`); if (sim.events.some((e) => e.t === 'duel')) await wait();
    }
    if (!(i % 5)) p.tick();
  });
  stop.abort(); return { ...out, log };
}
/** Menus and one-shots in a row, 0.9 s apart. */
export async function menu(list: UiSound[]): Promise<Take> {
  const secs = list.length * 0.9 + 1, ctx = new OfflineAudioContext(2, secs * SR, SR), stop = new AbortController(), p = new Player(ctx, stop.signal); p.mix.volume(0.8, 0.8); await p.load(); await new Promise((r) => setTimeout(r, 600)); let k = 0;
  const out = await render(ctx, secs, 0.9, () => { const w = list[k++]; if (w) p.ui(w); }); stop.abort(); return out;
}
/** The mystery box over the garage's tune, from the tap that pays. */
export async function box(): Promise<Take> {
  const secs = 11, at = 1, ctx = new OfflineAudioContext(2, secs * SR, SR), stop = new AbortController(), p = new Player(ctx, stop.signal); p.mix.volume(0.8, 0.8); await p.load(); await p.mix.music.ready('title'); p.scene('title'); p.box('near'); await new Promise((r) => setTimeout(r, 1500));
  const show = new Show(); show.purse.n = 10; show.root.classList.remove('is-idle'); show.t = -0.02; show.onbeat = (w, n) => { if (!['swap', 'closed', 'done', 'good', 'bad', 'seal', 'name'].includes(w)) p.box(w as BoxBeat, n); else if (w === 'name') p.box('name'); else if (w === 'seal' || w === 'good' || w === 'bad') p.box('line'); };
  const out = await render(ctx, secs, 1 / 60, (t) => { if (t >= at) show.step(t - at); p.tick(); }); stop.abort(); return out;
}
/** Only the stereo, changing scene: [seconds, scene, place]. */
export async function evening(list: [number, Scene, PlaceId?][], secs: number, clock = 100): Promise<Take> {
  const ctx = new OfflineAudioContext(2, secs * SR, SR), stop = new AbortController(), p = new Player(ctx, stop.signal); p.mix.volume(0.8, 0.8); p.clock(clock); for (const id of ['title', 'bay', 'inner', 'coast', 'pass', 'park', 'dawn'] as const) await p.mix.music.ready(id); let k = 0;
  const out = await render(ctx, secs, 0.1, async (t) => { while (list[k] && list[k]![0] <= t) { p.scene(list[k]![1], list[k]![2]); k++; await new Promise((r) => setTimeout(r, 40)); } p.tick(); }); stop.abort(); return out;
}
export const names = { tracks: Object.keys(TRACKS), instruments: Object.keys(INSTRUMENTS) };
