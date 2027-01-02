/** Everything you'd hear with the window open a finger: your engine, theirs, tyres, wind, whatever you've just gone past. */
import { LEAP } from '../core/loose';
import { clamp, damp, lerp } from '../core/rng';
import type { LegSpec, SimEvent, TrafficCar } from '../core/types';
import { weatherNow } from '../core/weather';
import { rivalById } from '../run/rivals';
import type { Sim } from '../sim/sim';
import { voiceFor, voiceOf, wave, type EngineVoice } from './engines';
import source from './engine.worklet.js?raw';
import type { Mix, Shot } from './mix';
import type { InstrumentId } from './synth';

/** One engine: the worklet, or two wavetables where there isn't one. */
export class Engine {
  readonly out: GainNode;
  private node: AudioWorkletNode | null = null;
  private osc: OscillatorNode[] = [];
  private box: BiquadFilterNode | null = null;
  private amp: GainNode | null = null;
  constructor(private ctx: BaseAudioContext, private voice: EngineVoice, worklet: boolean, mono: boolean) {
    this.out = ctx.createGain(); this.out.gain.value = 0;
    if (worklet) { this.node = new AudioWorkletNode(ctx, 'mw-engine', { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [mono ? 1 : 2], processorOptions: { voice } }); this.node.connect(this.out); return; }
    const w = wave(ctx, voice), amp = (this.amp = ctx.createGain()), box = (this.box = ctx.createBiquadFilter()); box.type = 'lowpass'; box.Q.value = 0.6; amp.gain.value = 0.2;
    for (const cents of [-7, 6]) { const o = ctx.createOscillator(); o.setPeriodicWave(w); o.detune.value = cents; o.connect(amp); o.start(); this.osc.push(o); }
    amp.connect(box); let sum: AudioNode = box; for (const [f, q, g] of voice.formants) { const b = ctx.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = f; b.Q.value = q; b.gain.value = 9 * g; sum.connect(b); sum = b; } sum.connect(this.out);
  }
  set(rev: number, load: number, boost: number, pitch: number): void {
    const t = this.ctx.currentTime, put = (p: AudioParam | undefined, v: number): void => { p?.setTargetAtTime(v, t, 0.012); };
    if (this.node) { const P = this.node.parameters as unknown as Map<string, AudioParam>; put(P.get('rev'), rev); put(P.get('load'), load); put(P.get('boost'), boost); put(P.get('pitch'), pitch); return; }
    const v = this.voice, hz = ((v.idle + rev * (v.red - v.idle)) / 120) * pitch; for (const o of this.osc) o.frequency.setTargetAtTime(hz, t, 0.04);
    this.box?.frequency.setTargetAtTime(lerp(v.dark, v.bright, load * (0.4 + 0.6 * rev)), t, 0.05); this.amp?.gain.setTargetAtTime(0.04 + 0.08 * load, t, 0.05);
  }
  shift(up: boolean): void { this.node?.port.postMessage({ shift: up ? 1 : -1 }); if (!this.node && this.amp) { this.amp.gain.cancelScheduledValues(this.ctx.currentTime); this.amp.gain.setTargetAtTime(0.03, this.ctx.currentTime, 0.02); } }
  free(): void { this.node?.port.postMessage('stop'); this.node?.disconnect(); for (const o of this.osc) { o.stop(); o.disconnect(); } this.box?.disconnect(); this.amp?.disconnect(); this.out.disconnect(); }
}
export async function loadWorklet(ctx: BaseAudioContext): Promise<boolean> {
  if (!ctx.audioWorklet || typeof AudioWorkletNode === 'undefined') return false;
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
  try { await ctx.audioWorklet.addModule(url); return true; } catch { return false; } finally { URL.revokeObjectURL(url); }
}

/** How far the sea and the frogs belong to each place, and how coarse its tarmac is. */
const PLACE = {
  bayshore: { sea: 0.12, night: 0, roar: 1 }, inner: { sea: 0, night: 0, roar: 1.05 }, touge: { sea: 0, night: 0.5, roar: 1.12 }, coast: { sea: 0.5, night: 0.16, roar: 1.05 },
} as const;
const HORN: Partial<Record<TrafficCar['kind'], InstrumentId>> = { kei: 'hornkei', truck: 'horntruck', bus: 'horntruck' };
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
/** km/h, the law at the time. */
const CHIME = 105 / 3.6;

/** A band of a loop: filtered, placed, faded. */
class Strand {
  private f: BiquadFilterNode; private g: GainNode; private p: StereoPannerNode; private was = [-1, -1, -9];
  constructor(private ctx: BaseAudioContext, from: AudioNode, to: AudioNode, type: BiquadFilterType, hz: number, q: number) {
    this.f = ctx.createBiquadFilter(); this.f.type = type; this.f.frequency.value = hz; this.f.Q.value = q; this.g = ctx.createGain(); this.g.gain.value = 0; this.p = ctx.createStereoPanner(); from.connect(this.f).connect(this.g).connect(this.p).connect(to);
  }
  set(gain: number, hz = 0, pan = 0, tau = 0.06): void {
    const t = this.ctx.currentTime, w = this.was;
    if (Math.abs(gain - w[0]!) > 0.0015 || (gain === 0 && w[0] !== 0)) { this.g.gain.setTargetAtTime(gain, t, tau); w[0] = gain; }
    if (hz && Math.abs(hz - w[1]!) > hz * 0.01) { this.f.frequency.setTargetAtTime(hz, t, tau); w[1] = hz; }
    if (Math.abs(pan - w[2]!) > 0.01) { this.p.pan.setTargetAtTime(clamp(pan, -1, 1), t, tau); w[2] = pan; }
  }
  free(): void { this.f.disconnect(); this.g.disconnect(); this.p.disconnect(); }
}

interface Passer { id: number; air: Strand; src: AudioBufferSourceNode; seen: number }

export class Road {
  private mine: Engine | null = null; private mineId = '';
  private theirs: Engine | null = null; private theirsId = ''; private theirTone: BiquadFilterNode; private theirPan: StereoPannerNode; private theirGear = 0; private theirBoost = false;
  /** Everything of theirs, and the way it gets here from behind: a hollow box, and a little later in each ear. */
  readonly them: GainNode; private theirBox: BiquadFilterNode; private dry: GainNode; private wide: GainNode; private lag: AudioNode[] = [];
  /** 0–1: somebody's on your tail. Your own engine makes a little room for theirs. */
  private press = 0;
  private engineTone: BiquadFilterNode;
  /** A dent in the engine where tunes live. */
  private hollow: BiquadFilterNode;
  private loops: { src: AudioBufferSourceNode; gain: GainNode }[] = [];
  private S: Record<'tyres' | 'rumble' | 'wind' | 'rush' | 'wet' | 'barrier' | 'squeal' | 'scrape' | 'rain' | 'sea' | 'night' | 'train' | 'siren' | 'theirTyres' | 'theirSqueal', Strand> | null = null;
  private squealSrc: AudioBufferSourceNode | null = null;
  private passers: Passer[] = [];
  private level = 0;
  private gust = 0; private wasV = 0; private pull = 0; private gustTo = 0; private slip = 0; private rub = 0; private heartAt = 0; private rested = true;
  private chimeAt = 0; private fast = false; private alarmAt = 0; private train = -1; private trainLeg = ''; private lastHit = 0; private rivalPitch = 1; private lift = 0;
  /** 0 holding a speed … 1 working for it: how far forward the engine stands. At 0 it stays under the tune. */
  effort = 1; private stir = 0;
  constructor(private mix: Mix, private worklet: boolean, /** The road splits soon: these places might be next. */ private coming: (leg: LegSpec) => void = () => {}) {
    const c = mix.ctx; this.theirTone = c.createBiquadFilter(); this.theirTone.type = 'lowpass'; this.theirTone.Q.value = 0.4; this.theirPan = c.createStereoPanner(); this.them = c.createGain(); this.dry = c.createGain(); this.wide = c.createGain(); this.wide.gain.value = 0;
    this.theirBox = c.createBiquadFilter(); this.theirBox.type = 'peaking'; this.theirBox.frequency.value = 430; this.theirBox.Q.value = 0.8; this.theirTone.connect(this.theirBox).connect(this.theirPan).connect(this.dry).connect(this.them).connect(mix.road);
    const split = c.createChannelSplitter(2), merge = c.createChannelMerger(2); this.theirPan.connect(split); for (const [k, late] of [0.0113, 0.0171].entries()) { const d = c.createDelay(0.05); d.delayTime.value = late; split.connect(d, k).connect(merge, 0, k); this.lag.push(d); } merge.connect(this.wide).connect(this.them); this.lag.push(split, merge, this.them, this.dry, this.wide, this.theirBox);
    this.engineTone = c.createBiquadFilter(); this.engineTone.type = 'highshelf'; this.engineTone.frequency.value = 1400; const gap = c.createBiquadFilter(); gap.type = 'peaking'; gap.frequency.value = 880; gap.Q.value = 0.6; gap.gain.value = -5; this.engineTone.connect(gap).connect(mix.road); this.hollow = gap;
  }

  private begin(): void {
    const M = this.mix, c = M.ctx, L = (id: InstrumentId): AudioNode => { const l = M.loop(id)!; l.gain.gain.value = 1; this.loops.push(l); return l.gain; };
    const roar = L('roar'), hiss = L('hiss'), roar2 = L('roar'), sq = M.loop('squeal')!; sq.gain.gain.value = 1; this.loops.push(sq); this.squealSrc = sq.src;
    const S = (from: AudioNode, type: BiquadFilterType, hz: number, q: number): Strand => new Strand(c, from, M.road, type, hz, q);
    this.S = {
      tyres: S(roar, 'bandpass', 420, 0.5), rumble: S(roar, 'lowpass', 120, 0.6), wind: S(roar2, 'bandpass', 700, 0.45), rush: S(hiss, 'bandpass', 1900, 0.5), wet: S(hiss, 'bandpass', 2700, 0.6), barrier: S(roar2, 'bandpass', 1500, 0.9),
      squeal: S(sq.gain, 'lowpass', 2600, 0.5), scrape: S(L('scrape'), 'lowpass', 2600, 0.5), rain: S(L('rain'), 'lowpass', 3800, 0.4), sea: S(L('waves'), 'lowpass', 1500, 0.4), night: S(L('night'), 'lowpass', 4200, 0.4), train: S(L('train'), 'lowpass', 900, 0.4), siren: S(L('siren'), 'lowpass', 1300, 0.5),
      theirTyres: new Strand(c, roar, this.them, 'bandpass', 700, 0.6), theirSqueal: new Strand(c, sq.gain, this.them, 'lowpass', 1700, 0.5),
    };
    for (let i = 0; i < 4; i++) { const l = M.loop('roar')!; l.gain.gain.value = 1; this.loops.push(l); this.passers.push({ id: -1, air: S(l.gain, 'bandpass', 800, 0.7), src: l.src, seen: 0 }); }
  }

  /** What a drive needs from the bank. */
  static needs: [InstrumentId, number][] = (['roar', 'hiss', 'squeal', 'scrape', 'rain', 'waves', 'night', 'train', 'siren', 'boom', 'blow', 'steam', 'horn', 'hornkei', 'horntruck', 'riser', 'crash', 'thud'] as InstrumentId[]).map((i): [InstrumentId, number] => [i, 0]).concat((['hit', 'wall', 'swish', 'joint', 'smash', 'glass'] as InstrumentId[]).flatMap((i) => [0, 1, 2, 3].map((k): [InstrumentId, number] => [i, k])));

  update(sim: Sim, dt: number, engine: string): void {
    const M = this.mix, c = sim.car, t = M.ctx.currentTime, spec = c.leg.spec, P = PLACE[spec.place], v = c.speed, k = clamp(v / 62, 0, 1.25), inside = c.leg.inTunnel(c.s), W = weatherNow(sim), still = 1 - 0.3 * this.hush;
    this.time(sim, dt); const slow = this.slow, drag = 0.4 + 0.6 * slow, dead = sim.events.some((e) => e.t === 'wrecked'), end = dead ? sim.events.filter((e) => e.t === 'wall' || e.t === 'bump').at(-1) : undefined; if (dead) this.crash(sim, end);
    if (!this.S && M.bank.get('roar', 0) && M.bank.get('siren', 0)) this.begin();
    if (this.mineId !== engine) { this.mine?.free(); this.mine = new Engine(M.ctx, voiceOf(engine), this.worklet, false); this.mine.out.connect(this.engineTone); this.mineId = engine; }
    this.rested = false; this.level = damp(this.level, 1, 0.25, dt); const on = this.level;
    M.underground(inside);

    // Your engine. Tucked behind someone it labours; in a tunnel it's all round you.
    const load = clamp(c.throttle * (c.braking ? 0.2 : 1), 0, 1); this.lift = damp(this.lift, load, 0.05, dt);
    this.mine!.set(this.over ? c.rev * this.alive * 0.5 : c.rev, this.over ? 0 : load, c.boosting ? 1 : 0, this.over ? drag * (0.35 + 0.65 * this.alive) : 1);
    // The stereo's the thing at a steady speed; the engine comes forward when you ask something of it, and for a moment after each gear.
    this.pull = damp(this.pull, dt > 0 ? (v - this.wasV) / Math.max(dt, 1e-3) : 0, 0.2, dt); this.wasV = v; this.stir = Math.max(0, this.stir - dt / 0.9);
    const ask = clamp(Math.max(load * clamp((this.pull - 0.6) / 4.5, 0, 1), c.boosting ? 1 : 0, c.slide * load * 0.9, this.stir * load, v < 9 ? load : 0), 0, 1);
    this.effort = damp(this.effort, ask, ask > this.effort ? 0.09 : 0.8, dt); const f = this.effort;
    this.mine!.out.gain.setTargetAtTime(on * (0.17 + 0.05 * load + 0.46 * f + (c.boosting ? 0.08 : 0)) * (inside ? 1.12 : 1) * (1 - 0.34 * this.press) * this.alive, t, 0.05);
    this.hollow.gain.setTargetAtTime(-9 + 6 * f, t, 0.12);
    this.engineTone.gain.setTargetAtTime((c.boosting ? 3 : 0) + (inside ? 2.5 : 0) - 6 + 4.5 * f, t, 0.1);

    this.other(sim, dt, on);

    const S = this.S; if (S) {
      const edge = c.leg.at(c.s).half - Math.abs(c.d) - 0.9, near = clamp(1 - edge / 2.6, 0, 1), side = Math.sign(c.d) || 1, shut = inside ? 0 : 1;
      this.gustTo += (Math.random() - 0.5) * dt * 9; this.gustTo = clamp(this.gustTo, -1, 1); this.gust = damp(this.gust, this.gustTo, 0.5, dt);
      const vv = k * k * drag, sway = 1 + this.gust * 0.22, calm = 1 - 0.55 * c.draft;
      S.tyres.set(on * P.roar * (0.05 * Math.min(1, v / 6) + 0.17 * k) * (inside ? 1.25 : 1) * still * drag, (230 + 230 * k) * drag); S.rumble.set(on * P.roar * (0.08 * Math.min(1, v / 8) + 0.26 * k) * still, 80 + 70 * k);
      S.wind.set(on * 0.23 * vv * sway * calm * still, 420 + 520 * k * (1 + this.gust * 0.12)); S.rush.set(on * 0.022 * vv * k * sway * calm, 1500 + 700 * k);
      S.wet.set(on * 0.07 * Math.min(1, k * 1.5) * W.wet * (inside ? 0.35 : 1), 2100 + 700 * k); S.barrier.set(on * 0.3 * near * near * k, 900 + 900 * k, side * 0.75, 0.04);
      // Rubber: which way the car goes against which way it points.
      const slip = v > 6 ? Math.abs(Math.atan2(c.vd, Math.max(4, c.vs)) - c.yaw) : 0, push = clamp((c.bite - 0.72) * 1.5, 0, 0.36), want = clamp((this.over ? 0.42 * Math.min(1, v / 12) : 0) + c.slide * 0.75 + slip * 1.4 + push + (c.braking && v > 15 ? 0.12 * clamp(-c.ax / 18, 0, 1) : 0) - 0.1, 0, 1);
      this.slip = damp(this.slip, want, want > this.slip ? 0.06 : 0.14, dt); const wetness = W.wet * 0.75, squeak = this.slip * (1 - wetness);
      S.squeal.set(on * 0.52 * squeak * Math.min(1, v / 14), 1500 + 1600 * this.slip, clamp(-c.steer * 0.25, -0.3, 0.3)); this.squealSrc?.playbackRate.setTargetAtTime(drag * (0.6 + 0.3 * this.slip + 0.42 * Math.min(1, v / 40) * (0.4 + 0.6 * this.slip) + this.gust * 0.07), t, 0.06);
      const rub = c.scrape ? 1 : 0; this.rub = damp(this.rub, rub, rub ? 0.03 : 0.12, dt); S.scrape.set(on * 0.5 * this.rub * Math.min(1, 0.3 + k), 1400 + 1500 * k, (c.scrape || side) * 0.55);
      S.rain.set(on * 0.34 * W.rain * shut * (0.7 + 0.3 * k), 2600 + 1900 * k, 0, 0.09);
      S.sea.set(on * P.sea * shut * (1 - 0.72 * Math.min(1, k)), 1400, -0.45, 0.3); S.night.set(on * P.night * shut * (1 - W.rain * 0.8) * (1 - 0.6 * this.hush) * (1 - 0.7 * Math.min(1, k)) * 0.2, 4200, 0, 0.3);
      this.trains(sim, dt, S.train, on * shut); this.sirens(sim, S.siren, on, inside);
      this.passing(sim, on * (this.over ? 1.7 : 1), inside, drag);
    }

    if (this.over) { for (const e of sim.events) if (e !== end) this.event(e, sim, 60); return; }
    // The two-note chime every car of the time had for the law. Now and then, not a nag.
    const home = M.music.playing?.home ?? 67, up = home < 66 ? 24 : home < 71 ? 12 : 12;
    if (v > CHIME && (!this.fast || t > this.chimeAt)) { if (t > this.chimeAt) { for (let n = 0; n < 2; n++) { M.shot('chime', { note: home + up + 7, gain: 0.085, at: t + 0.05 + n * 1.5, pan: -0.15 }); M.shot('chime', { note: home + up + 4, gain: 0.085, at: t + 0.55 + n * 1.5, pan: -0.15 }); } this.chimeAt = t + 55 + Math.random() * 40; } this.fast = true; }
    if (v < CHIME - 4) this.fast = false;
    const hot = c.heat / sim.mods.heatLimit; if (hot > 0.86 && !c.cooked && t > this.alarmAt) { this.alarmAt = t + lerp(1.9, 1.05, clamp((hot - 0.86) / 0.14, 0, 1)); for (const n of [0, 1]) M.shot('alarm', { note: home + 19, gain: 0.05, at: t + 0.02 + n * 0.16, pan: 0.15 }); }
    // Losing your nerve: your own pulse, quicker the less there is left.
    const D = sim.duel; if (D.on && D.you < 34 && t > this.heartAt) { const f = clamp(1 - D.you / 34, 0, 1); this.heartAt = t + lerp(0.95, 0.56, f); M.shot('boom', { gain: 0.16 + 0.2 * f, rate: 1.7, at: t + 0.01 }); M.shot('boom', { gain: 0.1 + 0.14 * f, rate: 1.55, at: t + 0.19 }); }

    for (const e of sim.events) this.event(e, sim, home);
    // The stereo opens up as you go. In fog it's muffled with everything else, and rain shuts it in.
    M.open(lerp(3200, 15500, clamp(k, 0, 1) ** 1.3) * (inside ? 0.8 : 1) * (c.boosting ? 1.2 : 1) * (1 - 0.8 * W.fog) * (1 - 0.3 * W.rain), 1);
  }

  /** 0–1: how near the middle of the night it is. Set by whoever knows the time. */
  hush = 0;
  /** The night's over: nobody's hand on anything, and time isn't what it was. */
  over = false;
  /** How fast the world's going, 1 as it should. */
  private slow = 1; private lastSim: Sim | null = null; private simTime = 0; private crashAt = 0;
  /** Your engine after a wreck: 1 … 0 stalled. */
  private alive = 1;
  /** Pieces still falling, which slow down with everything else. */
  private row = 0; private knocked = -9;
  private pieces: { src: AudioBufferSourceNode; rate: number }[] = [];
  private time(sim: Sim, dt: number): void {
    if (sim !== this.lastSim) { this.lastSim = sim; this.over = false; this.alive = this.slow = 1; this.pieces.length = 0; this.simTime = sim.time; return; }
    const went = sim.time - this.simTime; this.simTime = sim.time; if (!this.over || dt <= 0) return;
    const t = this.mix.ctx.currentTime, since = t - this.crashAt; this.slow = damp(this.slow, clamp(went / dt, 0, 1), since < 0.2 ? 0.05 : 0.1, dt); this.alive = Math.max(0, this.alive - (dt * (0.35 + 0.65 * this.slow)) / 0.75);
    // The first tenth of a second is at full speed: that's the blow itself.
    if (since > 0.09 && since < 7) for (const p of this.pieces) p.src.playbackRate.setTargetAtTime(p.rate * (0.34 + 0.66 * this.slow), t, 0.05);
  }
  private piece(id: InstrumentId, o: Shot): void { const s = this.mix.shot(id, o); if (s) this.pieces.push(s); }
  /** The last knock. A wall, a lorry and somebody coming the other way are three different ends to an evening. */
  private crash(sim: Sim, e: SimEvent | undefined): void {
    const M = this.mix, t = M.ctx.currentTime, hit = e?.t === 'bump' ? sim.traffic.find((x) => x.id === e.id) : undefined, side = e?.t === 'wall' || e?.t === 'bump' ? e.side : 0, big = !!hit && hit.length > 7, on = !!hit && hit.dir < 0, p = 0.75 + 0.25 * (e?.t === 'wall' || e?.t === 'bump' ? clamp(e.power, 0, 1) : 0.5), pan = side * 0.3;
    this.over = true; this.crashAt = t; this.alive = 1; this.pieces.length = 0;
    this.piece('smash', { take: e?.t !== 'bump' ? 0 : big ? 1 : on ? 2 : 3, gain: p, pan }); M.shot('boom', { gain: (big ? 0.95 : on ? 0.7 : 0.75) * p, rate: big ? 0.72 : on ? 1.1 : 0.92 });
    if (on && big) this.piece('smash', { take: 2, gain: 0.5 * p, pan: -pan, at: t + 0.02 });
    this.piece('glass', { gain: on ? 0.62 : big ? 0.42 : e?.t === 'bump' ? 0.32 : 0.36, pan: pan * 0.6, at: t + 0.03 }); if (on) this.piece('glass', { gain: 0.4, pan: -pan, at: t + 0.12 });
    // They'd been leaning on it, and still are as they go by.
    if (on) this.piece(HORN[hit.kind] ?? 'horn', { gain: 0.17, pan: side * 0.7, cut: 1500, at: t + 0.1 });
    if (big) { this.piece('steam', { gain: 0.3, pan: side * 0.5, cut: 2400, at: t + 0.55 }); this.piece('scrape', { gain: 0.3, pan: side * 0.4, cut: 700, at: t + 0.12, fade: 1.1 }); }
    M.shot('steam', { gain: 0.16, rate: 0.7, cut: 2600, at: t + 1.5 }); M.shot('thud', { gain: 0.34, at: t + 0.44 });
  }

  /**
   * The rival. Ahead they're one bright point; behind, where you can't look, they come through the back window: rounder, boxier, from both sides of the seat at once
   * and loud enough to follow over your own engine. Which side they've pulled out to, how near, the gear they've just dropped for it, their tyres: all there to be heard.
   */
  private other(sim: Sim, dt: number, on: number): void {
    const M = this.mix, r = sim.rival, c = sim.car, t = M.ctx.currentTime, S = this.S;
    if (!r) { this.theirs?.out.gain.setTargetAtTime(0, t, 0.3); this.press = 0; S?.theirTyres.set(0); S?.theirSqueal.set(0); return; }
    const id = r.id; if (id !== this.theirsId) { this.theirs?.free(); this.theirs = new Engine(M.ctx, voiceFor(id, rivalById(id).car), this.worklet, true); this.theirs.out.connect(this.theirTone); this.theirsId = id; this.theirGear = r.gear; }
    const gap = r.leg.start + r.s - c.leg.start - c.s, dd = r.d - c.d, dist = Math.hypot(gap, dd, 2), closing = (c.speed - r.speed) * (gap / dist), back = clamp(-gap / 7, 0, 1), { fog, wet } = weatherNow(sim), slow = this.slow;
    this.rivalPitch = damp(this.rivalPitch, clamp(340 / (340 - closing * 1.6), 0.8, 1.25), 0.06, dt);
    this.theirs!.set(r.rev, r.waiting ? 0.3 : clamp(r.braking ? 0.05 : r.throttle * 0.75 + r.ax * 0.03, 0.1, 1), r.boosting ? 1 : 0, this.rivalPitch * (0.45 + 0.55 * slow));
    const loud = lerp(0.85 / (1 + (dist / 12) ** 1.45), (0.86 + 0.25 * fog) / (1 + (dist / 16) ** 1.4), back), pan = clamp(dd / (lerp(2.2, 1.5, back) + Math.abs(gap) * lerp(0.28, 0.11, back)), -0.74, 0.74);
    this.theirs!.out.gain.setTargetAtTime(on * loud, t, 0.05); this.press = damp(this.press, r.waiting ? 0 : back * clamp(1.25 - dist / 34, 0, 1), 0.25, dt);
    this.theirTone.frequency.setTargetAtTime(clamp(lerp(5200 / (1 + dist / 55), 4200 / (1 + dist / 16), back), 500, 6000), t, 0.08); this.theirBox.gain.setTargetAtTime(7 * back, t, 0.1); this.theirPan.pan.setTargetAtTime(pan, t, 0.06);
    this.wide.gain.setTargetAtTime(0.75 * back, t, 0.1); this.dry.gain.setTargetAtTime(1 - 0.3 * back, t, 0.1);
    if (r.gear !== this.theirGear) { this.theirs!.shift(r.gear > this.theirGear); this.theirGear = r.gear; }
    if (r.boosting !== this.theirBoost) { this.theirBoost = r.boosting; if (r.boosting && dist < 45) M.shot('blow', { gain: 0.42 * on * loud, rate: 1.05, pan, cut: back > 0.5 ? 1500 : 3200, out: this.them }); }
    if (S) { const v = clamp(r.speed / 62, 0, 1.2), nigh = 1 / (1 + (dist / 7) ** 2); S.theirTyres.set(on * 0.5 * nigh * v, 480 + 420 * v + 500 * nigh, pan); S.theirSqueal.set((on * 0.3 * clamp((r.bite - 0.8) * 2 + r.slide, 0, 1) * (1 - wet * 0.7)) / (1 + (dist / 12) ** 2), 1700, pan); }
  }

  /** Air off the four nearest cars, gathered up and thrown behind you. */
  private passing(sim: Sim, on: number, inside: boolean, drag: number): void {
    const c = sim.car, here = c.leg.start + c.s;
    for (const p of this.passers) p.seen = 0;
    for (const q of sim.traffic) {
      const gap = q.leg.start + q.s - here; if (Math.abs(gap) > 46) continue;
      let p = this.passers.find((x) => x.id === q.id); if (!p) { p = this.passers.find((x) => x.id === -1); if (!p) continue; p.id = q.id; }
      const rel = c.vs - q.vs * q.dir, dd = q.d - c.d, big = q.length > 7 ? 1.8 : 1, dist = Math.hypot(gap, dd * 0.8, 1), closing = rel * (gap / dist), pitch = clamp(340 / (340 - closing * 2), 0.65, 1.6) * drag, reach = 4.5 + big * 2 + c.speed * 0.05;
      p.air.set((on * big * 0.52 * clamp(Math.abs(rel) / 42, 0, 1.4)) / (1 + (dist / reach) ** 2) * (inside ? 1.2 : 1), (big > 1 ? 430 : 720) * pitch * (0.75 + 0.7 / (1 + (dist / 6) ** 2)), clamp(dd / (1.4 + Math.abs(gap) * 0.16), -0.9, 0.9), 0.025); p.seen = 1;
    }
    for (const p of this.passers) if (!p.seen && p.id !== -1) { p.air.set(0, 0, 0, 0.08); p.id = -1; }
  }

  private trains(sim: Sim, dt: number, s: Strand, on: number): void {
    const { spec } = sim.car.leg, L = sim.car.leg.length;
    if (spec.place === 'coast' && this.trainLeg !== spec.id && sim.car.s > L * 0.35) { this.trainLeg = spec.id; this.train = 0; }
    if (this.train < 0) return; this.train += dt; const u = this.train / 15; if (u > 1) { this.train = -1; s.set(0); return; }
    s.set(on * 0.34 * Math.sin(Math.PI * u) ** 2, 500 + 700 * Math.sin(Math.PI * u), lerp(0.7, -0.55, u), 0.1);
  }
  /** Heard from wherever the nearest one is. */
  private sirens(sim: Sim, s: Strand, on: number, inside: boolean): void {
    const c = sim.car, here = c.leg.start + c.s; let near = 1e9, d = 0; for (const q of sim.traffic) if (q.siren) { const g = Math.abs(q.leg.start + q.s - here); if (g < near) { near = g; d = q.d - c.d; } }
    if (near > 400) { s.set(0, 0, 0, 0.5); return; }
    s.set((on * 0.27) / (1 + (near / 26) ** 1.3), (inside ? 1900 : 1100) + 900 / (1 + near / 20), clamp(d / 8, -0.5, 0.5), 0.2);
  }

  private event(e: SimEvent, sim: Sim, home: number): void {
    const M = this.mix, t = M.ctx.currentTime, on = this.level;
    switch (e.t) {
      case 'shift': this.mine?.shift(e.up); this.stir = e.up ? 0.75 : 0.5; M.shot('joint', { gain: 0.1 * on, rate: 1.7, at: t + 0.03 }); break;
      case 'wall': case 'bump': {
        const p = e.power; if (t - this.lastHit < 0.07 && p < 0.4) break; this.lastHit = t; const pan = e.side * 0.45;
        if (this.over) { this.piece('wall', { gain: 0.2 + 0.4 * p, pan, rate: 0.9 }); if (e.t === 'bump' || p > 0.15) this.piece('hit', { gain: 0.15 + 0.4 * p, pan, rate: 0.95 }); break; }
        M.shot('wall', { gain: 0.22 + 0.6 * p, pan, rate: 1.12 - 0.22 * p }); if (e.t === 'bump' || p > 0.3) M.shot('hit', { gain: (e.t === 'bump' ? 0.25 : 0) + 0.6 * p, pan, rate: 1.15 - 0.25 * p }); if (p > 0.45) M.shot('boom', { gain: 0.6 * p, rate: 1.15 });
        if (p > 0.18) M.duck(0.35 + 0.45 * p, 0.35 + 0.9 * p); break;
      }
      case 'knock': { // hollow plastic, a little higher with each one in a row; the board has a lamp in it
        if (!e.you) break; this.row = t - this.knocked < 0.5 ? Math.min(9, this.row + 1) : 0; this.knocked = t; const pan = e.side * 0.3, k = this.over ? 0.5 : 1;
        M.shot('thud', { gain: 0.3 * k, pan, rate: 1.9 + 0.07 * this.row }); M.shot('joint', { gain: 0.2 * k, pan, rate: 2.1 + 0.09 * this.row });
        if (e.board) { M.shot('hit', { gain: 0.3 * k, pan, rate: 1.35 }); M.shot('glass', { gain: 0.16 * k, pan, at: t + 0.05 }); } break;
      }
      case 'near': {
        const n = Math.min(e.chain, SCALE.length) - 1; M.shot('swish', { gain: 0.24 + 0.2 * e.power, pan: e.side * 0.6, rate: 0.92 + 0.055 * n });
        if (e.oncoming || e.squeeze) M.shot('blow', { gain: 0.16 + 0.12 * e.power, pan: e.oncoming ? e.side * 0.7 : 0, rate: 0.72 });
        // From the second one on it climbs the scale of whatever's playing.
        if (n > 0) M.shot('bell', { note: home + 12 + SCALE[n - 1]!, gain: 0.07 + 0.008 * n, pan: e.side * 0.3, at: t + 0.06 }); break;
      }
      case 'horn': { const q = sim.traffic.find((x) => x.id === e.id); M.shot((q && HORN[q.kind]) ?? 'horn', { gain: 0.16, pan: e.side * 0.6, bend: 0.86, cut: 2200, at: t + 0.12, out: M.road }); break; }
      case 'boost': if (e.on) { M.shot('blow', { gain: 0.3, rate: 0.9 }); M.shot('boom', { gain: 0.22, rate: 1.5 }); } else M.shot('blow', { gain: 0.12, rate: 1.35 }); break;
      case 'overheat': M.shot('steam', { gain: 0.32 }); M.shot('boom', { gain: 0.25, rate: 1.6 }); this.alarmAt = t; break;
      case 'flash': M.shot('joint', { gain: 0.22, rate: 2.4 }); M.shot('joint', { gain: 0.14, rate: 2.7, at: t + 0.13 }); break;
      case 'tunnel': if (e.in) M.shot('boom', { gain: 0.42, rate: 1.1 }); else M.shot('blow', { gain: 0.2, rate: 0.7 }); break;
      case 'duel': this.sting(e.phase, home); break;
      case 'pass': M.shot('swish', { gain: 0.4, rate: e.you ? 0.95 : 0.75, pan: 0 }); M.shot('bell', { note: home + 12 + (e.you ? 7 : 4), gain: 0.09, at: t + 0.02 }); M.shot('bell', { note: home + 12 + (e.you ? 12 : 2), gain: 0.09, at: t + 0.13 }); break;
      case 'police': if (e.phase === 'caught') M.duck(0.7, 2.5); else if (e.phase === 'lost') M.shot('chime', { note: home + 12, gain: 0.07, at: t + 0.05 }); break; // Being spotted is the siren's to say.
      case 'fork': for (const o of e.options) this.coming(o); M.shot('bell', { note: home + 19, gain: 0.06, at: t, pan: -0.4 }); M.shot('bell', { note: home + 24, gain: 0.06, at: t + 0.14, pan: 0.4 }); break; // one each way
      case 'joint': { const g = 0.05 + 0.15 * e.power; M.shot('joint', { gain: g * on, out: M.road, rate: 1.04 }); M.shot('joint', { gain: g * 0.8 * on, out: M.road, rate: 0.93, at: t + 2.5 / Math.max(8, sim.car.speed) }); break; }
      case 'slide': if (e.on) M.shot('joint', { gain: 0.16, rate: 0.8 }); break; // The way out of a good one is a 'kick'; the rest is tyres.
      case 'kick': M.shot('blow', { gain: 0.1 + 0.22 * e.power, rate: 1.15 }); break;
      case 'cooled': M.shot('chime', { note: home + 19, gain: 0.07 }); break;
      case 'parcel': { // cardboard: a short flight, a thump on the shelf and the change in its pocket; out again, and it bounces down the road behind you
        const land = t + (e.in ? LEAP : 0.9); M.shot('swish', { gain: e.in ? 0.3 : 0.36, rate: e.in ? 0.8 : 1.15 }); M.shot('thud', { gain: e.in ? 0.5 : 0.22, rate: 1.25, at: land, pan: e.in ? 0 : -0.5 }); M.shot('joint', { gain: e.in ? 0.3 : 0.14, rate: 1.5, at: land + 0.02, pan: e.in ? 0 : -0.5 });
        if (e.in) { M.shot('thud', { gain: 0.16, rate: 1.7, at: land + 0.16 }); M.shot('chime', { note: home + 12, gain: 0.08, at: land }); M.shot('chime', { note: home + 19, gain: 0.09, at: land + 0.09 }); } else if (e.health > 5) this.sting('win', home); else this.sting('lose', home); break;
      }
      case 'charm': case 'gift': for (const [k, n] of [0, 7, 12].entries()) M.shot(k ? 'chime' : 'bell', { note: home + 12 + [0, 2, 4, 7, 9][Math.min(4, e.n - 1)]! + n, gain: 0.13 - k * 0.02, at: t + k * 0.07 }); M.shot('swish', { gain: 0.14, rate: 1.5 }); break; // the little bell on its cord; each one on the same road rings higher
      case 'guard': M.shot('bell', { note: home + 7, gain: 0.12 }); M.shot('wall', { gain: 0.25, rate: 1.4 }); break;
      case 'saved': M.shot('boom', { gain: 0.5 }); for (const [k, n] of [0, 4, 7].entries()) M.shot('bell', { note: home + 12 + n, gain: 0.16, at: t + 0.1 + k * 0.1 }); break;
      case 'cargo': M.shot('vibes', { note: home + 24, gain: 0.05 + 0.08 * e.power, rate: 1.03 }); M.shot('bell', { note: home + 23, gain: 0.05 + 0.08 * e.power, at: t + 0.05 }); break;
      case 'challenge': for (const [k, n] of [7, 4].entries()) M.shot('chime', { note: home + 12 + n, gain: 0.09, at: t + 0.02 + k * 0.18, pan: -0.35 }); break;
      case 'round': M.shot('horn', { gain: 0.12, rate: 1.12, cut: 2000, at: t }); M.shot('horn', { gain: 0.14, rate: 1.12, cut: 2000, at: t + 0.17 }); M.shot('blow', { gain: 0.24, rate: 0.9, at: t + 0.1 }); break; // the boss leans on the horn and puts a foot down. No bells: those are for winning.
    }
  }
  /** The tune, in a hurry: it lands if you won. */
  private sting(phase: 'start' | 'win' | 'lose', home: number): void {
    const M = this.mix, t = M.ctx.currentTime + 0.02;
    if (phase === 'start') { M.shot('boom', { gain: 0.5 }); M.shot('crash', { gain: 0.16 }); M.shot('chime', { note: home + 19, gain: 0.13, at: t }); M.shot('chime', { note: home + 16, gain: 0.13, at: t + 0.16 }); return; }
    M.duck(0.6, 2.2); const line: [number, number][] = phase === 'win' ? [[7, 0], [4, 0.14], [2, 0.28], [4, 0.36], [7, 0.44], [12, 0.58]] : [[7, 0], [4, 0.24], [2, 0.48], [-3, 0.8]];
    for (const [n, at] of line) { M.shot('bell', { note: home + n + (phase === 'win' ? 12 : 0), gain: 0.2, at: t + at, pan: 0.1 }); M.shot('ep', { note: home + n, gain: phase === 'win' ? 0.24 : 0.28, at: t + at }); }
    if (phase === 'win') for (const n of [0, 4, 7]) M.shot('ep', { note: home - 12 + n, gain: 0.17, at: t + 0.58 });
  }
  /** Notes a sting or chain may need in this key. */
  static notes(home: number): [InstrumentId, number][] { const up = home < 66 ? 24 : 12; return [...SCALE.map((n): [InstrumentId, number] => ['bell', home + 12 + n]), ...[-3, 2, 4, 7].map((n): [InstrumentId, number] => ['bell', home + n]), ['bell', home + 23], ['vibes', home + 24], ...[-12, -8, -5, -3, 2, 4, 7, 12].map((n): [InstrumentId, number] => ['ep', home + n]), ['chime', home + up + 7], ['chime', home + up + 4], ['chime', home + 19], ['chime', home + 16], ['alarm', home + 19]]; }

  /** Not driving: let it all fall away. */
  rest(): void {
    if (this.rested) return; this.rested = true; this.level = 0; const t = this.mix.ctx.currentTime; const tau = this.over ? 0.55 : 0.18; this.mix.underground(false); this.train = -1; this.fast = false;
    for (const e of [this.mine, this.theirs]) e?.out.gain.setTargetAtTime(0, t, tau);
    if (this.S) for (const s of Object.values(this.S)) s.set(0, 0, 0, tau); for (const p of this.passers) { p.air.set(0, 0, 0, 0.18); p.id = -1; }
  }
  free(): void {
    this.mine?.free(); this.theirs?.free(); this.mine = this.theirs = null; if (this.S) for (const s of Object.values(this.S)) s.free(); for (const p of this.passers) p.air.free();
    for (const l of this.loops) { l.src.stop(); l.src.disconnect(); l.gain.disconnect(); } this.loops.length = 0; this.theirTone.disconnect(); this.theirPan.disconnect(); for (const n of this.lag) n.disconnect(); this.engineTone.disconnect(); this.hollow.disconnect();
  }
}
