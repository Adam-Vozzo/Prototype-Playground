/** The desk everything goes through: stereo with its tape and filter, a sound side with a tunnel on it, and a soft ceiling at the end. */
import { Bank, Music } from './seq';
import type { InstrumentId } from './synth';
import { INSTRUMENTS } from './synth';

export interface Shot { take?: number; note?: number; gain?: number; rate?: number; pan?: number; at?: number; room?: number; /** Slides to this much of its pitch over its length: something going past. */ bend?: number; cut?: number; /** Starts dying away after this many seconds. */ fade?: number; out?: AudioNode }

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);

/** Echo of a place, made of noise. `early`: separate slaps [seconds, level] before it thickens. */
function space(ctx: BaseAudioContext, secs: number, open: number, shut: number, early: [number, number][], lead = 0.012): AudioBuffer {
  const sr = ctx.sampleRate, n = Math.round(secs * sr), b = ctx.createBuffer(2, n, sr); let seed = 77;
  const rnd = (): number => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return seed / 2147483648; };
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c); let z = 0, z2 = 0, sum = 0;
    for (let i = Math.round(lead * sr); i < n; i++) { const t = i / n, k = 1 - Math.exp((-6.283 * (shut + (open - shut) * (1 - t) ** 2)) / sr); z += k * (rnd() * Math.exp(-6.2 * t) * Math.min(1, (i / sr - lead) / 0.02) - z); z2 += 0.012 * (z - z2); d[i] = z - z2; }
    for (const [at, g] of early) { const o = Math.round((at * (c ? 1.07 : 1)) * sr); for (let i = 0; i < 60 && o + i < n; i++) d[o + i]! += g * 0.12 * Math.exp(-i / 14) * (i % 2 ? -0.4 : 1); }
    for (let i = 0; i < n; i++) sum += d[i]! * d[i]!;
    const g = 1 / Math.sqrt(sum); for (let i = 0; i < n; i++) d[i]! *= g;
  }
  return b;
}

/** Straight to `knee`, then bends over and never passes `top`. */
function curve(knee: number, top: number): Float32Array<ArrayBuffer> {
  const n = 4097, c = new Float32Array(n), room = top - knee;
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 4 - 2, a = Math.abs(x); c[i] = Math.sign(x) * (a < knee ? a : knee + room * Math.tanh((a - knee) / room)); }
  return c;
}

export class Mix {
  readonly bank: Bank;
  readonly music: Music;
  /** Sounds of the car and the road; the tunnel hears these. */
  readonly road: GainNode;
  readonly hits: GainNode;
  /** Menus. Goes on working while the game is paused. */
  readonly paper: GainNode;
  private stereo: GainNode;
  private desk: GainNode;
  private musicVol: GainNode;
  private soundVol: GainNode;
  private ducker: GainNode;
  private tone: BiquadFilterNode;
  private dip: BiquadFilterNode;
  private wow: DelayNode;
  private tunnel: ConvolverNode;
  private tunnelIn: GainNode;
  private inside = false;
  private stopped = false;
  private closed: 'open' | 'shut' | 'ajar' = 'open';
  private door: GainNode;
  private doorTone: BiquadFilterNode;
  private outside: BiquadFilterNode;
  private roomOut: GainNode;
  private drift!: GainNode;
  private aired = [0, 0, 0];
  private opened = 16000;
  private master: GainNode;
  private last = new Map<string, number>();
  private all: AudioNode[];
  private lfo: OscillatorNode[] = [];

  constructor(readonly ctx: BaseAudioContext, signal: AbortSignal) {
    const gain = (v = 1): GainNode => { const g = ctx.createGain(); g.gain.value = v; return g; };
    const filter = (type: BiquadFilterType, f: number, q = 0.5, g = 0): BiquadFilterNode => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = g; return b; };
    this.bank = new Bank(ctx, signal);
    // Ceiling: a slow hand on the fader, then a curve nothing gets past. The curve's input is halved because its table spans ±2.
    this.master = gain(1);
    const glue = ctx.createDynamicsCompressor(); glue.threshold.value = -14; glue.knee.value = 12; glue.ratio.value = 2.2; glue.attack.value = 0.012; glue.release.value = 0.22;
    const half = gain(0.5), top = ctx.createWaveShaper(); top.curve = curve(0.6, 0.86);
    this.master.connect(glue).connect(half).connect(top).connect(ctx.destination);
    this.desk = gain(1); this.desk.connect(this.master);
    // Music: room, tape, a lift where tunes have to get over the wind, a hollow for the engine to sit in, the filter that opens with speed.
    const bus = gain(1), room = ctx.createConvolver(), roomOut = (this.roomOut = gain(0.55)); room.normalize = false; room.buffer = space(ctx, 1.9, 7000, 1100, [[0.017, 0.7], [0.029, -0.5], [0.041, 0.4]]);
    this.wow = ctx.createDelay(1.5); this.wow.delayTime.value = 0.012;
    for (const [f, d] of [[0.43, 0.0005], [0.17, 0.0007], [6.3, 0.00002]] as const) { const o = ctx.createOscillator(), g = gain(d); o.frequency.value = f; o.connect(g).connect(this.wow.delayTime); o.start(); this.lfo.push(o); if (f === 0.17) this.drift = g; }
    const warm = ctx.createWaveShaper(), n = 2049, w = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; w[i] = Math.tanh(x * 1.15 + 0.03) / 1.15 - Math.tanh(0.03) / 1.15; } warm.curve = w;
    const floor = filter('highpass', 30, 0.6), clear = filter('peaking', 1700, 0.5, 2.5); this.dip = filter('peaking', 260, 0.8); this.tone = filter('lowpass', 16000, 0.35); this.ducker = gain(1); this.musicVol = gain(1); this.stereo = gain(1); this.door = gain(1); this.doorTone = filter('lowpass', 20000, 0.5);
    room.connect(roomOut).connect(bus); bus.connect(this.wow).connect(warm).connect(floor).connect(clear).connect(this.dip).connect(this.tone).connect(this.ducker).connect(this.stereo).connect(this.doorTone).connect(this.door).connect(this.musicVol).connect(this.desk);
    this.music = new Music(ctx, this.bank, bus, room);
    // Everything that isn't music.
    this.soundVol = gain(1); this.soundVol.connect(this.desk); this.road = gain(1); this.hits = gain(1); this.paper = gain(1); this.paper.connect(this.soundVol); this.outside = filter('lowpass', 20000, 0.4); this.outside.connect(this.soundVol); this.road.connect(this.outside); this.hits.connect(this.outside);
    this.tunnelIn = gain(0); this.tunnel = ctx.createConvolver(); this.tunnel.normalize = false;
    const slaps: [number, number][] = Array.from({ length: 9 }, (_, i): [number, number] => [0.024 + i * 0.0265, 1.3 * 0.72 ** i * (i % 2 ? -1 : 1)]); this.tunnel.buffer = space(ctx, 1.5, 3200, 700, slaps, 0.008);
    this.road.connect(this.tunnelIn); this.hits.connect(this.tunnelIn); this.tunnel.connect(this.outside);
    this.all = [this.master, glue, half, top, this.desk, bus, room, roomOut, this.wow, warm, floor, clear, this.dip, this.tone, this.ducker, this.musicVol, this.stereo, this.door, this.doorTone, this.outside, this.paper, this.soundVol, this.road, this.hits, this.tunnelIn, this.tunnel];
  }

  /** 0–1 sliders; 0.8 is how it was mixed. */
  volume(music: number, sound: number): void { const t = this.ctx.currentTime; this.musicVol.gain.setTargetAtTime((clamp(music, 0, 1) / 0.8) ** 1.7 * MUSIC, t, 0.03); this.soundVol.gain.setTargetAtTime((clamp(sound, 0, 1) / 0.8) ** 1.7 * SOUND, t, 0.03); }
  /** Hz: how far open the car stereo is. `hollow` 0–1 makes room for an engine. */
  open(hz: number, hollow: number, tau = 0.35): void { const t = this.ctx.currentTime; this.opened = clamp(hz, 300, 17000); if (this.stopped) return; this.tone.frequency.setTargetAtTime(this.opened, t, tau); this.dip.gain.setTargetAtTime(-3 * hollow, t, 0.5); }
  duck(by: number, secs: number): void { const g = this.ducker.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(1 - by, t, 0.012); g.setTargetAtTime(1, t + 0.09, secs / 3); }
  /** The music steps back to this much of itself, until told otherwise or for `back` seconds. */
  dim(to: number, tau = 0.2, back = 0): void { const g = this.ducker.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, tau); if (back) g.setTargetAtTime(1, t + back, 1.1); }
  underground(on: boolean): void {
    if (on === this.inside) return; this.inside = on; const t = this.ctx.currentTime;
    if (on) this.tunnelIn.connect(this.tunnel);
    this.tunnelIn.gain.setTargetAtTime(on ? 0.34 : 0, t, on ? 0.05 : 0.12);
    // Off the graph once it has rung out: a convolver costs a phone real work.
    if (!on) setTimeout(() => { if (!this.inside) try { this.tunnelIn.disconnect(this.tunnel); } catch { /* already */ } }, 900);
  }
  /** A door closes on the stereo: first the top goes, then only the bass comes through the wall, then nothing. `secs` till it's gone. */
  shut(secs = 3): void {
    if (this.closed === 'shut') return; this.closed = 'shut'; const t = this.ctx.currentTime, f = this.doorTone.frequency, g = this.door.gain; f.cancelScheduledValues(t); g.cancelScheduledValues(t);
    f.setValueAtTime(9000, t); f.exponentialRampToValueAtTime(230, t + 0.42); f.setTargetAtTime(130, t + 0.42, secs * 0.5); g.setValueAtTime(1, t); g.linearRampToValueAtTime(0.42, t + 0.05); g.linearRampToValueAtTime(0.8, t + 0.42); g.setTargetAtTime(0, t + 0.6, secs / 4);
  }
  /** Still shut, but there's a tune on behind it. */
  ajar(): void { this.closed = 'ajar'; const t = this.ctx.currentTime; this.settle(t); this.doorTone.frequency.setTargetAtTime(430, t, 0.4); this.door.gain.setTargetAtTime(0.5, t, 2.2); }
  /** And opens again. */
  unlock(secs = 1.8): void {
    if (this.closed === 'open') return; this.closed = 'open'; const t = this.ctx.currentTime, f = this.doorTone.frequency; this.settle(t); f.setValueAtTime(430, t); f.exponentialRampToValueAtTime(20000, t + secs); this.door.gain.setTargetAtTime(1, t, secs / 6);
  }
  private settle(t: number): void { const g = this.door.gain, v = g.value; this.doorTone.frequency.cancelScheduledValues(t); g.cancelScheduledValues(t); g.setValueAtTime(v, t); }
  /** What's between you and the world. `fog` 0–1 takes the top off everything out there, and the echo with it; `hush` 0–1 is how empty the night is: more room round what's left. `ill` 0–1: the tape isn't well. */
  air(fog: number, hush: number, ill: number): void {
    const t = this.ctx.currentTime, w = [Math.round(fog * 50), Math.round(hush * 50), Math.round(ill * 50)]; if (w.every((x, i) => x === this.aired[i])) return; this.aired = w;
    this.outside.frequency.setTargetAtTime(20000 * (2200 / 20000) ** fog, t, 1.2); this.roomOut.gain.setTargetAtTime(0.55 * (1 + 0.7 * hush) * (1 - 0.45 * fog), t, 1.5); this.drift.gain.setTargetAtTime(0.0007 * (1 + 1.9 * ill), t, 2);
  }
  /** Pause: the road stops, and the stereo carries on as if from outside the car. */
  pause(on: boolean): void {
    const t = this.ctx.currentTime; for (const g of [this.road, this.hits]) g.gain.setTargetAtTime(on ? 0 : 1, t, on ? 0.03 : 0.08);
    this.stereo.gain.setTargetAtTime(on ? 0.4 : 1, t, on ? 0.05 : 0.15); this.stopped = on; this.tone.frequency.setTargetAtTime(on ? 480 : this.opened, t, 0.06);
  }
  /** Tab hidden: everything fades. */
  hush(on: boolean): void { this.master.gain.setTargetAtTime(on ? 0 : 1, this.ctx.currentTime, on ? 0.03 : 0.08); }

  /** A sound that happens once. Never quite the same twice, and never twenty at a time. */
  shot(id: InstrumentId, o: Shot = {}): { src: AudioBufferSourceNode; rate: number } | null {
    const ctx = this.ctx, t = Math.max(ctx.currentTime, o.at ?? 0), key = `${id}${o.note ?? ''}`; if (t - (this.last.get(key) ?? -1) < 0.035 && !o.at) return null;
    const s = this.bank.get(id, o.note ?? o.take ?? Math.floor(Math.random() * (TAKES[id] ?? 1))); if (!s) return null; this.last.set(key, t);
    const src = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(), wob = o.note === undefined ? 0.95 + Math.random() * 0.1 : 1, rate = s.rate * (o.rate ?? 1) * wob, chain: AudioNode[] = [src, g, p];
    src.buffer = s.buffer; src.playbackRate.setValueAtTime(rate, t); if (o.bend) src.playbackRate.exponentialRampToValueAtTime(rate * o.bend, t + (s.buffer.duration / rate) * 0.8);
    g.gain.value = (o.gain ?? 1) * (0.92 + Math.random() * 0.16); p.pan.value = clamp(o.pan ?? 0, -1, 1); src.connect(g); let end: AudioNode = g;
    if (o.cut) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.cut; f.Q.value = 0.4; g.connect(f); end = f; chain.push(f); }
    end.connect(p).connect(o.out ?? this.hits); src.start(t); src.onended = () => { for (const n of chain) n.disconnect(); };
    if (INSTRUMENTS[id].step) { g.gain.setTargetAtTime(0, t + s.buffer.duration / rate - 0.1, 0.03); }
    if (o.fade) g.gain.setTargetAtTime(0, t + o.fade, 0.35);
    return { src, rate };
  }
  /** A sound that never stops, starting silent. */
  loop(id: InstrumentId): { src: AudioBufferSourceNode; gain: GainNode } | null {
    const s = this.bank.get(id, 0); if (!s) return null;
    const src = this.ctx.createBufferSource(), gain = this.ctx.createGain(); src.buffer = s.buffer; src.loop = true; if (s.loop) { src.loopStart = s.loop[0]; src.loopEnd = s.loop[1]; } gain.gain.value = 0; src.connect(gain); src.start(0, Math.random() * (s.loop?.[1] ?? 1)); return { src, gain };
  }
  free(): void { this.music.stop(); for (const o of this.lfo) { o.stop(); o.disconnect(); } for (const n of this.all) n.disconnect(); }
}
/** Overall trim of each side, from the listening tests. */
const MUSIC = 0.78, SOUND = 0.78;
/** How many versions of a one-shot get made. */
export const TAKES: Partial<Record<InstrumentId, number>> = { hit: 4, wall: 4, swish: 3, joint: 4, pen: 4, stamp: 3, slide: 3, page: 3, deny: 2, cassette: 2, smash: 4, glass: 4, tink: 6, passby: 4, peg: 4, clappers: 1, taiko: 2, creak: 2, shutter: 2 };
