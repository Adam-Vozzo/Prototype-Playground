/**
 * Plays the score. Runs on any BaseAudioContext, so the same code can be
 * rendered offline and measured. Nothing here knows about the page.
 */
import { MOMENTS, momentById } from '../moments';
import { ROUND, smooth, clamp, lerp, type Day } from '../time';
import type { SoundFrame } from './index';
import { air, INSTRUMENTS, NOISES, RATE, room, type Inst } from './render';
import { away, hourAt, layOut, PARTS, pitch, SPAN, type Note } from './score';
import { degree, Things } from './things';

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const MAX_VOICES = 44;

interface PlayOptions {
  gain: number;
  pan?: number;
  wet?: number;
  at?: number;
  /** Low-pass, Hz. */
  dark?: number;
  /** Bus to use instead of the music. */
  bus?: AudioNode;
  /** Slide by this many semitones, quickly. */
  glide?: number;
  /** Stop after this many seconds. */
  cut?: number;
}
interface Hum {
  out: GainNode;
  pan: PannerNode;
  low: OscillatorNode;
  mid: OscillatorNode;
  high: OscillatorNode;
  highG: GainNode;
  beat: OscillatorNode;
  key: string;
}
interface Bank {
  out: GainNode;
  filter: BiquadFilterNode;
  osc: OscillatorNode[];
}

export class Engine {
  readonly ctx: BaseAudioContext;
  private notes: Note[] = layOut();
  private bufs = new Map<string, AudioBuffer>();
  private queue: (() => void)[] = [];
  private live = 0;
  private master: GainNode;
  private music: GainNode;
  private feet: GainNode;
  private world: GainNode;
  private big: GainNode;
  private bedBus: GainNode;
  private wet: GainNode;
  private hall!: ConvolverNode;
  private banks: Bank[] = [];
  private bank = 0;
  private bankAt = -99;
  private bedKey = '';
  private hums: Hum[] = [];
  private noise!: { src: AudioBufferSourceNode; f: BiquadFilterNode; g: GainNode }[];
  private last = new WeakMap<AudioParam, number>();
  private x = NaN;
  private stride = 0;
  private foot = 0;
  private drip = 0;
  private hour = 12;
  private day: Day = 1;
  private found = new Set<string>();
  private belled = new Map<string, number>();
  private things: Things;
  private lowAt = -9;
  private lowWas = 0;

  constructor(ctx: BaseAudioContext) {
    this.ctx = ctx;
    const g = (v: number) => {
      const n = ctx.createGain();
      n.gain.value = v;
      return n;
    };
    this.master = g(0);
    this.music = g(1);
    this.feet = g(1);
    this.world = g(1);
    this.big = g(0.38);
    this.bedBus = g(1);
    this.wet = g(0.5);
    // Everything → gentle glue → hard ceiling.
    const glue = ctx.createDynamicsCompressor();
    glue.threshold.value = -20;
    glue.knee.value = 12;
    glue.ratio.value = 2.4;
    glue.attack.value = 0.012;
    glue.release.value = 0.35;
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -7;
    limit.knee.value = 0;
    limit.ratio.value = 20;
    limit.attack.value = 0.002;
    limit.release.value = 0.16;
    const ceil = ctx.createWaveShaper();
    const curve = new Float32Array(1025);
    for (let i = 0; i < 1025; i++) {
      const v = (i / 512 - 1) * 1.0, a = Math.abs(v);
      curve[i] = Math.sign(v) * (a < 0.6 ? a : 0.6 + 0.25 * Math.tanh((a - 0.6) / 0.25));
    }
    ceil.curve = curve;
    const sum = g(0.86);
    for (const b of [this.music, this.feet, this.world, this.bedBus, this.big]) b.connect(sum);
    // Less of the lowest octave, which few speakers play and which would otherwise lean on the limiter.
    const low = ctx.createBiquadFilter();
    low.type = 'lowshelf';
    low.frequency.value = 95;
    low.gain.value = -6;
    sum.connect(low).connect(glue).connect(limit).connect(ceil).connect(this.master).connect(ctx.destination);
    this.hall = ctx.createConvolver();
    this.hall.normalize = false;
    this.wet.connect(this.hall).connect(sum);
    const [l, r] = room(3.4, ctx.sampleRate); // a convolver's room must be at the context's own rate
    const ir = ctx.createBuffer(2, l.length, ctx.sampleRate);
    ir.getChannelData(0).set(l);
    ir.getChannelData(1).set(r);
    this.hall.buffer = ir;
    this.buildBed();
    this.buildHums();
    this.things = new Things({
      ctx, out: this.world, wet: this.wet, air: this.wrap(air(4.1)),
      to: (p, v, tc, eps) => this.to(p, v, tc, eps),
      place: (p, x, y, z) => this.place(p, x, y, z),
      at: (x, y, z, near, last) => this.spot(x, y, z, near, last),
      note: (i, m, o) => this.note(i, m, o),
      noise: (n, rate, o) => this.fire(this.noiseBuf(n), rate, o),
    });
    this.feet.connect(this.wet);
    // Draw instruments a little at a time, the ones needed first.
    const want: [Inst, number][] = [];
    for (const k of Object.keys(INSTRUMENTS) as Inst[]) for (const z of INSTRUMENTS[k].zones) want.push([k, z]);
    want.sort((a, b) => (a[0] === 'felt' || a[0] === 'bell' ? 0 : 1) - (b[0] === 'felt' || b[0] === 'bell' ? 0 : 1));
    this.queue = [
      ...Object.keys(NOISES).filter((n) => n.startsWith('~land')).map((n) => () => void this.noiseBuf(n)),
      ...want.map(([k, z]) => () => void this.instBuf(k, z)),
      ...Object.keys(NOISES).map((n) => () => void this.noiseBuf(n)),
    ];
  }

  /** Prepare one more sound. False when everything is ready. */
  warm(): boolean {
    this.queue.shift()?.();
    return this.queue.length > 0;
  }
  /** Fade everything to v over about t seconds. */
  level(v: number, t = 0.25): void {
    this.master.gain.cancelScheduledValues(this.ctx.currentTime);
    this.master.gain.setTargetAtTime(v, this.ctx.currentTime, t / 3);
  }

  private to(p: AudioParam, v: number, tc: number, eps = 0.002) {
    const old = this.last.get(p);
    if (old !== undefined && Math.abs(old - v) <= Math.abs(v) * eps + 1e-6) return;
    this.last.set(p, v);
    p.setTargetAtTime(v, this.ctx.currentTime, tc);
  }
  private wrap(d: Float32Array): AudioBuffer {
    const b = this.ctx.createBuffer(1, d.length, RATE);
    b.getChannelData(0).set(d);
    return b;
  }
  private instBuf(k: Inst, zone: number) {
    const id = k + zone;
    let b = this.bufs.get(id);
    if (!b) this.bufs.set(id, (b = this.wrap(INSTRUMENTS[k].draw(zone))));
    return b;
  }
  private noiseBuf(n: string) {
    let b = this.bufs.get(n);
    if (!b) this.bufs.set(n, (b = this.wrap(NOISES[n]())));
    return b;
  }

  // ---------------------------------------------------------------- voices
  private fire(buf: AudioBuffer, rate: number, o: PlayOptions): void {
    if (o.gain < 0.004 || this.live > MAX_VOICES || (this.live > 30 && o.gain < 0.05)) return;
    const { ctx } = this, at = Math.max(ctx.currentTime, o.at ?? 0);
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buf;
    src.playbackRate.value = rate;
    g.gain.value = o.gain;
    if (o.glide) {
      src.playbackRate.setValueAtTime(rate, at);
      src.playbackRate.exponentialRampToValueAtTime(rate * 2 ** (o.glide / 12), at + 0.2);
    }
    if (o.cut) g.gain.setTargetAtTime(0, at + o.cut, 0.05);
    let node: AudioNode = src;
    if (o.dark && o.dark < 9000) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = o.dark;
      f.Q.value = 0.3;
      node.connect(f);
      node = f;
    }
    node.connect(g);
    let out: AudioNode = g;
    if (o.pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = clamp(o.pan, -1, 1);
      g.connect(p);
      out = p;
    }
    out.connect(o.bus ?? this.music);
    if (o.wet) {
      const w = ctx.createGain();
      w.gain.value = o.wet;
      out.connect(w).connect(this.wet);
    }
    this.live++;
    src.onended = () => {
      this.live--;
      out.disconnect();
    };
    src.start(at);
  }
  /** The more is sounding already, the softer the next note, so a full passage stays clear of the limiter. */
  private ease() {
    return 1 - 0.42 * smooth(9, 32, this.live);
  }
  /** Play a MIDI note on an instrument, choosing the nearest recording. */
  note(inst: Inst, midi: number, o: PlayOptions): void {
    const def = INSTRUMENTS[inst];
    let z = def.zones[0];
    for (const q of def.zones) if (Math.abs(q - midi) < Math.abs(z - midi)) z = q;
    this.fire(this.instBuf(inst, z), inst === 'wood' ? 1 : 2 ** ((midi - z) / 12), { ...o, gain: o.gain * def.level });
  }

  // ---------------------------------------------------------------- bed
  private buildBed() {
    const { ctx } = this;
    const wave = ctx.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0, 0, 0, 0]), new Float32Array([0, 1, 0.5, 0.28, 0.2, 0.1, 0.09, 0.05]));
    for (let b = 0; b < 2; b++) {
      const out = ctx.createGain(), filter = ctx.createBiquadFilter();
      out.gain.value = 0;
      filter.type = 'lowpass';
      filter.frequency.value = 500;
      filter.Q.value = 0.4;
      filter.connect(out).connect(this.bedBus);
      const send = ctx.createGain();
      send.gain.value = 0.5;
      out.connect(send).connect(this.wet);
      const osc: OscillatorNode[] = [];
      for (let i = 0; i < 4; i++) {
        // Each voice breathes at its own slow pace.
        const v = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain(), p = ctx.createStereoPanner?.();
        const lev = [0.3, 0.2, 0.17, 0.13][i];
        v.gain.value = lev;
        lfo.frequency.value = 0.041 + i * 0.023 + b * 0.007;
        depth.gain.value = lev * 0.55;
        lfo.connect(depth).connect(v.gain);
        lfo.start();
        for (const s of [-1, 1]) {
          const o = ctx.createOscillator();
          o.setPeriodicWave(wave);
          o.detune.value = s * (2.5 + i * 1.3);
          o.connect(v);
          o.start();
          osc.push(o);
        }
        if (p) {
          p.pan.value = [0, -0.45, 0.45, -0.15][i];
          v.connect(p).connect(filter);
        } else v.connect(filter);
      }
      this.banks.push({ out, filter, osc });
    }
    // Three winds: low wash, middle, and a high whistle. Each day tunes them its own way.
    const loop = this.wrap(air(5.3));
    this.noise = [0, 1, 2].map((i) => {
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = loop;
      src.loop = true;
      src.playbackRate.value = [0.7, 1, 1.31][i];
      f.type = i === 0 ? 'lowpass' : 'bandpass';
      f.frequency.value = [300, 900, 2600][i];
      f.Q.value = [0.5, 0.8, 6][i];
      g.gain.value = 0;
      src.connect(f).connect(g).connect(this.bedBus);
      src.start(0, i * 1.7);
      return { src, f, g };
    });
  }
  private bed(f: SoundFrame) {
    const t = this.ctx.currentTime, h = f.hour, n = f.found.length;
    const night = 1 - smooth(4.2, 6.4, h) * (1 - smooth(18.2, 21, h));
    const thin = f.day === 3 ? 0 : smooth(0.05, 1.5, Math.min(h, 24 - h));
    const door = this.things.door(f), idx = f.day === 3 ? 100 : door.k > 0.45 ? door.other : Math.round(h) % 24, key = `${idx}/${f.day}`;
    if (key !== this.bedKey && t - this.bankAt > 1.6) {
      this.bedKey = key;
      this.bankAt = t;
      this.bank ^= 1;
      const b = this.banks[this.bank], ch = f.day === 3 ? [50, 57, 69, 74] : hourAt(idx * 100).bed;
      ch.forEach((m, i) => {
        // Tomorrow lifts everything off the ground; yesterday sags a little.
        const up = f.day === 2 ? (i < 2 ? 12 : i === 3 ? 12 : 0) : f.day === 3 ? 0 : 0;
        for (const o of [b.osc[i * 2], b.osc[i * 2 + 1]]) o.frequency.setValueAtTime(hz(m + up) * (f.day === 0 ? 0.999 : 1), t);
      });
      this.last.delete(b.out.gain);
      this.last.delete(this.banks[this.bank ^ 1].out.gain);
    }
    const full = (0.045 + 0.035 * Math.min(1, n / 9)) * (f.day === 3 ? 0.4 : 0.12 + 0.88 * thin) * (f.day === 1 ? 0.92 : 1.05);
    const cut = (lerp(1500, 380, night) + 500 * Math.min(1, n / 13)) * (f.day === 0 ? 0.62 : f.day === 2 ? 1.7 : 1) * (0.9 + 0.1 * Math.sin(t * 0.21));
    this.banks.forEach((b, i) => {
      this.to(b.out.gain, i === this.bank ? full : 0, i === this.bank ? 1.1 : 1.3);
      this.to(b.filter.frequency, cut, 0.6, 0.02);
    });
    // Air.
    const [low, mid, high] = this.noise, speed = Math.min(1.8, f.pace);
    const s = (r: number, p = 0) => 0.5 + 0.5 * Math.sin(t * r + p);
    if (f.day === 0) {
      // Water: a slow wash that comes and goes, brighter as you wade.
      const wave = s(0.62) ** 2;
      this.to(low.f.frequency, 260 + 340 * wave, 0.3, 0.02);
      this.to(low.g.gain, 0.05 + 0.055 * wave, 0.4);
      this.to(mid.f.frequency, 700 + 700 * s(0.62, -0.7), 0.3, 0.02);
      this.to(mid.g.gain, 0.02 + 0.055 * s(0.62, -0.8) ** 3 + 0.012 * speed, 0.3);
      this.to(high.g.gain, 0, 0.5);
    } else if (f.day === 1) {
      const still = lerp(0.35, 1, thin);
      this.to(low.f.frequency, 180 + 60 * s(0.13), 0.5, 0.02);
      this.to(low.g.gain, 0.03 * still, 0.5);
      this.to(mid.f.frequency, lerp(2600, 900, night) + 300 * s(0.17), 0.5, 0.02);
      this.to(mid.g.gain, (0.007 + 0.006 * s(0.11) + 0.006 * speed) * still, 0.5);
      this.to(high.f.frequency, 5200, 0.5);
      this.to(high.g.gain, 0.006 * (1 - night) * s(0.31, 1), 0.5);
    } else if (f.day === 2) {
      this.to(low.f.frequency, 340 + 200 * s(0.19), 0.5, 0.02);
      this.to(low.g.gain, 0.022 + 0.02 * s(0.23, 1), 0.5);
      this.to(mid.f.frequency, 760 + 520 * s(0.29), 0.4, 0.02);
      this.to(mid.g.gain, 0.03 + 0.07 * s(0.29) * s(0.13, 2), 0.4);
      const whistle = hz(hourAt(f.hour * 100).tonic % 12 + 84);
      this.to(high.f.frequency, whistle * (1 + 0.006 * Math.sin(t * 1.3)), 0.6, 0.002);
      this.to(high.f.Q, 26, 0.5);
      this.to(high.g.gain, 0.05 + 0.13 * s(0.37, 1) * s(0.17), 0.6);
    } else {
      this.to(low.g.gain, 0.008, 1);
      this.to(mid.f.frequency, 1600, 1);
      this.to(mid.g.gain, 0.004, 1);
      this.to(high.g.gain, 0, 1);
    }
    if (f.day !== 2) this.to(high.f.Q, 3, 0.5);
    this.to(this.wet.gain, f.day === 0 ? 0.62 : f.day === 2 ? 0.7 : f.day === 3 ? 0.8 : lerp(0.42, 0.66, night), 0.8);
    // Drops, yesterday.
    if (f.day === 0 && t > this.drip) {
      this.drip = t + 0.4 + Math.random() * 2.2;
      const h0 = hourAt(f.hour * 100), m = h0.tonic + h0.scale[Math.floor(Math.random() * 5)];
      this.fire(this.noiseBuf('~drip'), 0.75 * 2 ** ((((m % 12) - 9) / 12)), { gain: 0.025 + Math.random() * 0.03, pan: Math.random() * 1.6 - 0.8, wet: 0.8 });
    }
  }

  // ---------------------------------------------------------------- the tune
  /** How much of a voice the land here has, 0–1. */
  presence(x: number): number {
    let p = clamp((this.found.size - 1) / 12, 0, 1) * 0.75;
    for (const id of this.found) p = Math.max(p, 1 - smooth(SPAN * 0.6, SPAN + 6, away(x, momentById.get(id)?.hour ?? 0)));
    return p;
  }
  private walk(f: SoundFrame) {
    // By the hour, not the place: once the sun is loose the music goes with it, and plays while you stand still.
    const from = this.x, to = f.hour * 100;
    this.x = to;
    if (Number.isNaN(from) || f.day === 3 || from === to || Math.abs(to - from) > 4) return;
    const t = this.ctx.currentTime, a = Math.min(from, to), b = Math.max(from, to), n = f.found.length;
    const ease = this.ease(), east = Math.sin(f.yaw), here = this.presence(to), quick = (b - a) / Math.max(f.dt, 1e-3) > 9.4, hush = 1 - this.things.door(f).k, back = this.things.echo(f);
    let lo = 0, hi = this.notes.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (this.notes[m].x <= a) lo = m + 1;
      else hi = m;
    }
    for (let i = lo; i < this.notes.length && this.notes[i].x <= b; i++) {
      const q = this.notes[i];
      if (t - q.last < 0.35 || (q.spare && quick)) continue;
      let g = q.gain;
      if (!q.of) g *= q.bare ? lerp(0.24, 0.85, here) : here < 0.09 ? 0 : 0.85 * here;
      else if (q.of === 'bass') g *= here * clamp(0.35 + n / 9, 0, 1);
      else if (q.of === 'sky') g *= clamp((n - 6) / 6, 0, 1);
      else if (q.of === 'gap') {
        // Only where no place is already playing.
        let busy = 0;
        for (const id of this.found) busy = Math.max(busy, 1 - smooth(SPAN * 0.45, SPAN * 0.85, away(q.x, momentById.get(id)?.hour ?? 0)));
        g *= clamp((n - 5) / 7, 0, 1) * (1 - busy);
      } else if (!this.found.has(q.of)) continue;
      else g *= 1 - smooth(SPAN * 0.62, SPAN + 2, away(q.x, momentById.get(q.of)!.hour));
      g *= hush;
      if (g < 0.01) continue;
      // One low note at a time, or the bottom turns to mud.
      if (q.midi < 50) {
        if (t - this.lowAt < 0.85 && q.midi !== this.lowWas) continue;
        this.lowAt = t;
        this.lowWas = q.midi;
      }
      q.last = t;
      const night = 1 - smooth(4.5, 7, f.hour) * (1 - smooth(18, 21, f.hour));
      const day = f.day === 0 ? 0.6 : f.day === 2 ? 1.3 : 1;
      this.note(q.inst, q.midi + (f.day === 2 && q.inst === 'felt' && !q.of ? 12 : 0), {
        gain: g * 0.34 * ease * (0.9 + 0.2 * Math.random()), pan: (q.side > 0 ? -1 : 1) * -east * 0.55, wet: q.wet * (q.bare && here < 0.2 ? 1.5 : 1), dark: lerp(5200, 1500, night) * day * (0.6 + 0.6 * here),
        at: t + Math.random() * 0.012,
      });
      if (back) this.note(q.inst, q.midi, { gain: g * 0.3 * back.gain, wet: 0.7, dark: 2200, at: t + back.wait, bus: back.bus });
    }
    // The hours themselves.
    for (const m of MOMENTS) {
      if (!this.found.has(m.id)) continue;
      const line = m.hour * 100;
      const hit = m.hour === 0 ? a < 1.5 && b >= 1.5 : a < line && b >= line;
      if (!hit || t - (this.belled.get(m.id) ?? -9) < 1.5) continue;
      this.belled.set(m.id, t);
      this.bell(m.id, 0.5 * ease * (1 - 0.018 * n));
    }
  }
  private bell(id: string, gain: number, at = this.ctx.currentTime, bus?: AudioNode) {
    const m = PARTS[id].bell;
    this.note('bell', m, { gain, wet: 0.5, at, bus });
    this.note('gong', m > 50 ? m - 12 : m, { gain: gain * 0.4, wet: 0.3, at, bus });
    this.note('tube', m + 24, { gain: gain * 0.16, wet: 0.7, at: at + 0.01, bus });
  }

  // ---------------------------------------------------------------- the balls
  private buildHums() {
    const { ctx } = this;
    const wave = ctx.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, 0.34, 0.42, 0.12, 0.2, 0.05, 0.1, 0.04]));
    for (let i = 0; i < 3; i++) {
      const out = ctx.createGain(), pan = ctx.createPanner(), trem = ctx.createGain(), beat = ctx.createOscillator(), depth = ctx.createGain(), highG = ctx.createGain();
      pan.panningModel = i === 0 ? 'HRTF' : 'equalpower';
      pan.distanceModel = 'inverse';
      pan.refDistance = 8;
      pan.rolloffFactor = 0.8;
      pan.maxDistance = 400;
      out.gain.value = 0;
      trem.gain.value = 0.75;
      depth.gain.value = 0.25;
      beat.frequency.value = 1.1;
      beat.connect(depth).connect(trem.gain);
      beat.start();
      const osc = [0, 1, 2].map((k) => {
        const o = ctx.createOscillator();
        o.setPeriodicWave(wave);
        o.detune.value = [-4, 5, 0][k];
        o.connect(k === 2 ? highG : trem);
        o.start();
        return o;
      });
      highG.gain.value = 0.1;
      highG.connect(trem);
      trem.connect(out).connect(pan).connect(this.world);
      const send = ctx.createGain();
      send.gain.value = 0.22;
      pan.connect(send).connect(this.wet);
      this.hums.push({ out, pan, low: osc[0], mid: osc[1], high: osc[2], highG, beat, key: '' });
    }
  }
  private place(p: PannerNode, x: number, y: number, z: number) {
    if (p.positionX) {
      this.to(p.positionX, x, 0.03, 1e-5);
      this.to(p.positionY, y, 0.03, 1e-5);
      this.to(p.positionZ, z, 0.03, 1e-5);
    } else p.setPosition(x, y, z);
  }
  private listen(f: SoundFrame) {
    const l = this.ctx.listener, y = f.y + 1.7, dx = -Math.sin(f.yaw), dz = -Math.cos(f.yaw);
    if (l.positionX) {
      this.to(l.positionX, f.x, 0.02, 1e-5);
      this.to(l.positionY, y, 0.02, 1e-5);
      this.to(l.positionZ, f.z, 0.02, 1e-5);
      this.to(l.forwardX, dx, 0.03, 1e-4);
      this.to(l.forwardZ, dz, 0.03, 1e-4);
      this.to(l.forwardY, 0, 0.03);
      this.to(l.upY, 1, 0.03);
    } else {
      l.setPosition(f.x, y, f.z);
      l.setOrientation(dx, 0, dz, 0, 1, 0);
    }
  }
  private balls(f: SoundFrame) {
    const near = f.orbs.map((o) => ({ o, d: Math.hypot(o.x - f.x, o.y - f.y - 1.4, o.z - f.z) })).filter((q) => q.d < 110).sort((a, b) => a.d - b.d).slice(0, 3);
    const dark = 1 - smooth(3.6, 5.6, f.hour) * (1 - smooth(19, 21, f.hour));
    const used = new Set<Hum>();
    for (const { o, d } of near) {
      const key = `${Math.round(o.x)},${Math.round(o.z)}`;
      const hum = this.hums.find((q) => q.key === key) ?? this.hums.find((q) => !used.has(q) && !near.some((r) => `${Math.round(r.o.x)},${Math.round(r.o.z)}` === q.key));
      if (!hum) continue;
      used.add(hum);
      hum.key = key;
      const h = hourAt(o.x), root = (h.tonic % 12) + (o.moment ? 48 : 60), bend = (o.heat * 7) / 12;
      this.to(hum.low.frequency, hz(root) * 2 ** bend, 0.12, 0.0005);
      this.to(hum.mid.frequency, hz(root + 7) * 2 ** bend, 0.12, 0.0005);
      this.to(hum.high.frequency, hz(root + 24) * 2 ** bend, 0.12, 0.0005);
      this.to(hum.highG.gain, 0.05 + 0.6 * o.heat, 0.15);
      this.to(hum.beat.frequency, 1.1 + 6.5 * o.heat, 0.2);
      this.place(hum.pan, o.x, o.y, o.z);
      const range = o.moment ? lerp(66, 100, dark) : 44;
      this.to(hum.out.gain, (o.moment ? lerp(0.042, 0.1, dark) : 0.032) * (1 - smooth(range * 0.55, range, d)) * (1 + 0.9 * o.heat), 0.12);
    }
    for (const h of this.hums) if (!used.has(h)) {
      this.to(h.out.gain, 0, 0.15);
      if (h.key && (this.last.get(h.out.gain) ?? 0) === 0) h.key = '';
    }
  }

  // ---------------------------------------------------------------- feet
  private steps(f: SoundFrame) {
    if (f.pace < 0.12 || f.on === 'air') {
      this.stride = Math.min(this.stride, 0.6);
      return;
    }
    this.stride += (f.dt * f.pace * 7.4) / Math.PI;
    if (this.stride < 1) return;
    this.stride %= 1;
    this.foot++;
    const soft = f.on === 'shadow' ? 'shadow' : f.on === 'sea' ? 'sea' : f.on === 'solid' ? 'solid' : 'land';
    const count = soft === 'land' || soft === 'sea' ? 4 : 3;
    const g = { land: 0.09, solid: 0.13, shadow: 0.3, sea: 0.15 }[soft] * (f.day === 3 ? 0.6 : 1);
    const buf = this.noiseBuf(`~${soft}${(this.foot * 3 + (Math.random() < 0.3 ? 1 : 0)) % count}`), back = this.things.echo(f);
    if (back) this.fire(buf, 0.9, { gain: g * 1.5 * back.gain, wet: 0.5, dark: 2600, at: this.ctx.currentTime + back.wait, bus: back.bus });
    this.fire(buf, 0.92 + Math.random() * 0.16, {
      gain: g * (0.75 + 0.35 * Math.random()) * (0.8 + 0.2 * f.pace), pan: this.foot % 2 ? 0.16 : -0.16, bus: this.feet,
    });
  }

  // ---------------------------------------------------------------- called from outside
  update(f: SoundFrame): void {
    this.hour = f.hour;
    if (f.day !== this.day) this.x = NaN;
    this.day = f.day;
    if (f.found.length !== this.found.size) this.found = new Set(f.found);
    this.listen(f);
    this.bed(f);
    this.walk(f);
    this.balls(f);
    this.steps(f);
    this.things.update(f);
  }
  /** A note of the present harmony nearest to `midi`. */
  private fit(midi: number): number {
    const h = hourAt(this.hour * 100);
    let best = midi, d = 99;
    for (let k = -8; k <= 8; k++) for (const s of h.scale) {
      const m = h.tonic + s + k * 12;
      if (Math.abs(m - midi) < d) {
        d = Math.abs(m - midi);
        best = m;
      }
    }
    return best;
  }
  play(name: string, x: number, y: number, z: number, gain = 1, rate = 1): void {
    if (name.startsWith('of:')) return this.phrase(name.slice(3), gain);
    if (name.startsWith('rod:') || name.startsWith('rung:')) return this.pluck(name[1] === 'o', +name.split(':')[1] || 0, x, y, z, gain);
    if (name.startsWith('~') || !(name in NOISES || name === 'bell' || name === 'chord')) return;
    const t = this.ctx.currentTime, p = this.spot(x, y, z, 16, name === 'fall' ? 6 : 11);
    const LEVEL: Record<string, number> = { stone: 0.36, thud: 0.37, step: 0.42, rise: 0.33, fall: 0.35, shatter: 0.65, creak: 0.48, cloth: 0.35, curtain: 0.28, splash: 0.35, wind: 0.3, whisper: 0.22, breath: 0.23, tick: 0.31, clap: 0.67, applause: 0.39, lamp: 0.52, switch: 0.46, bloom: 0.33, chime: 0.79, chord: 0.34, bell: 0.42 };
    const lev = LEVEL[name] ?? 0.4;
    if (name !== 'chime' && name !== 'bell' && name !== 'chord') this.fire(this.noiseBuf(name), rate, { gain: gain * lev, bus: p });
    const tone = (inst: Inst, m: number, g: number, at: number) => this.note(inst, m, { gain: gain * g * (name === 'switch' || name === 'bloom' ? lev / 0.6 : lev), at: t + at, bus: p });
    if (name === 'chime') [0, 7, 12].forEach((s, i) => tone('glass', this.fit(79 + s + 12 * Math.log2(rate)), 0.3 - i * 0.06, i * 0.09));
    if (name === 'switch') [0, 7, 16].forEach((s, i) => tone('box', this.fit(67 + s), 0.4, 0.08 + i * 0.13));
    if (name === 'bloom') for (let i = 0; i < 9; i++) tone(i % 3 ? 'kalimba' : 'choir', this.fit(55 + i * 4), 0.26, i * 0.17);
    if (name === 'bell') tone('bell', this.fit(50 + 12 * Math.log2(rate)), 0.8, 0);
    if (name === 'chord') [0, 7, 12, 16].forEach((s, i) => tone('choir', this.fit(50 + s), 0.45, i * 0.12));
  }
  /** A place in the world to play from, for `last` seconds. */
  private spot(x: number, y: number, z: number, near = 16, last = 11): AudioNode {
    const { ctx } = this, p = ctx.createPanner(), send = ctx.createGain(), stop = ctx.createConstantSource?.();
    p.panningModel = 'equalpower';
    p.distanceModel = 'inverse';
    p.refDistance = near;
    p.rolloffFactor = 1.1;
    if (p.positionX) {
      p.positionX.value = x;
      p.positionY.value = y;
      p.positionZ.value = z;
    } else p.setPosition(x, y, z);
    p.connect(this.world);
    send.gain.value = 0.5;
    p.connect(send).connect(this.wet);
    if (stop) {
      stop.onended = () => {
        p.disconnect();
        send.disconnect();
      };
      stop.start(ctx.currentTime);
      stop.stop(ctx.currentTime + last);
    }
    return p;
  }
  /** Turn everything else down for a while. */
  private duck(to: number, hold: number) {
    const t = this.ctx.currentTime;
    for (const b of [this.music, this.bedBus, this.feet]) {
      b.gain.cancelScheduledValues(t);
      b.gain.setTargetAtTime(to, t, 0.12);
      b.gain.setTargetAtTime(1, t + hold, 1.2);
    }
  }
  /** The Harp's rods and the Level Stair's rungs: the nth note of whatever hour it is. Richer the more you have found. */
  private pluck(rod: boolean, n: number, x: number, y: number, z: number, gain: number) {
    const h = hourAt(this.hour * 100), m = degree(h, n, rod ? 36 : 48), k = this.found.size, t = this.ctx.currentTime, bus = this.spot(x, y, z, rod ? 24 : 16);
    const g = gain * (m < 48 ? 0.8 : m > 84 ? 0.7 : 1) * (1 - 0.022 * k) * this.ease(), busy = this.live;
    this.note(rod ? 'harp' : 'kalimba', m, { gain: g * 0.4, wet: 0.35 + k * 0.03, at: t, bus });
    // The extra layers only while there is room: a slow walk past is rich, a fast one is clear.
    if (k >= 3 && busy < 32) this.note(rod ? 'tube' : 'box', m < 78 ? m + 12 : m, { gain: g * 0.13, wet: 0.7, at: t + 0.012, bus });
    if (k >= 7 && busy < 22) this.note('choir', m < 55 ? m + 12 : m > 79 ? m - 12 : m, { gain: g * 0.12, wet: 0.9, at: t + 0.03, bus });
    if (k >= 10 && busy < 27) this.note('glass', m < 72 ? m + 24 : m + 12, { gain: g * 0.1, wet: 1, at: t + 0.16, bus });
  }
  /** A place's own phrase and nothing else, for remembering it by. */
  private phrase(id: string, gain: number) {
    const p = PARTS[id], m = momentById.get(id);
    if (!p || !m) return;
    const h = hourAt(m.hour * 100), t = this.ctx.currentTime, seq = p.flourish.split(' ');
    this.note('tube', p.bell + 12, { gain: gain * 0.3, wet: 0.9, at: t });
    this.note('choir', h.bed[1], { gain: gain * 0.24, wet: 0.8, at: t + 0.1 });
    this.note('choir', h.bed[2], { gain: gain * 0.2, wet: 0.8, at: t + 0.4 });
    seq.forEach((tok, i) => pitch(tok, h).forEach((n) => this.note(p.lead, n, { gain: gain * 0.34, wet: 0.75, at: t + 0.3 + i * Math.max(0.12, p.pace), pan: Math.sin(i * 1.9) * 0.4 })));
  }
  moment(id: string): void {
    const p = PARTS[id], m = momentById.get(id);
    if (!p || !m) return;
    this.found.add(id);
    const h = hourAt(m.hour * 100), t = this.ctx.currentTime + 0.05, out = this.big;
    this.duck(0.35, 5);
    this.bell(id, 0.95, t, out);
    // The held chord of the hour opens underneath, then the place says its phrase, then the bell again.
    h.bed.forEach((b, i) => this.note(i ? 'choir' : 'horn', b + (i ? 0 : 0), { gain: 0.3, wet: 0.7, at: t + 0.25 + i * 0.16, bus: out }));
    h.bed.forEach((b, i) => this.note('choir', b + 12, { gain: 0.16, wet: 0.8, at: t + 2 + i * 0.2, bus: out, pan: i % 2 ? 0.5 : -0.5 }));
    const seq = p.flourish.split(' ');
    seq.forEach((tok, i) => {
      for (const n of pitch(tok, h)) {
        this.note(p.lead, n, { gain: 0.42 + 0.14 * (i / seq.length), wet: 0.6, at: t + 0.7 + i * p.pace, bus: out, pan: Math.sin(i * 1.9) * 0.5 });
        if (p.lead !== 'glass' && i > seq.length / 2) this.note('glass', n + 12, { gain: 0.1, wet: 0.9, at: t + 0.72 + i * p.pace, bus: out, pan: -Math.sin(i * 1.9) * 0.5 });
      }
    });
    const end = t + 0.9 + seq.length * p.pace;
    this.bell(id, 0.7, end, out);
    pitch("1'", h).forEach((n) => this.note('tube', n, { gain: 0.3, wet: 0.8, at: end, bus: out }));
    this.belled.set(id, end);
  }
  cross(day: Day): void {
    const t = this.ctx.currentTime, out = this.big;
    this.duck(0.5, 3);
    this.note('gong', 38, { gain: 0.7, wet: 0.7, at: t, bus: out });
    this.note('bell', 38, { gain: day === 3 ? 0.2 : 0.4, wet: 0.7, at: t + 0.05, bus: out });
    if (day === 0) this.fire(this.noiseBuf('splash'), 0.55, { gain: 0.4, wet: 0.8, at: t + 0.4, bus: out });
    const up = day === 0 ? [62, 57, 50] : day === 1 ? [50, 57, 62] : day === 2 ? [62, 69, 74, 81, 86] : [74, 81, 86];
    up.forEach((n, i) => this.note(day === 0 ? 'choir' : day === 3 ? 'tube' : 'choir', n, { gain: 0.26, wet: 0.9, at: t + 0.5 + i * 0.45, bus: out }));
  }
}
export { ROUND };
