/**
 * The band. Decides once a bar what everybody plays, from the piece, where we are in its form and how hard the game is
 * going, then schedules the whole bar at once: the picture can stutter for a third of a second and the beat won't.
 * Things that can't wait for a bar line (a gate, a boss, a blown fuse) cut the bar and write a new ending.
 */
import { makeRng, type Rng } from '../core/rng';
import { chop, fill, newMemory, roll, rush, type Slice } from './chop';
import { slow, tanhCurve, type Desk, type Stock, type Voice } from './desk';
import { STEP } from './drums';
import { db, hz } from './dsp';
import { chordKey } from './prints';
import { COMMON, PIECES, type Bass, type Chord, type Note, type Piece } from './score';
import { BOOM_NOTE, LEAD_NOTE, PIPE_NOTE } from './tones';

export const BPM = 172;
export const BOSS_BPM = 184;
/** Seconds ahead that a bar is committed. */
const LEAD = 0.4;

export type Form = 'hub' | 'still' | 'walk' | 'fight' | 'arena' | 'boss' | 'dead' | 'off';
type VoiceName = 'bell' | 'pipe' | 'lead';
interface Tune {
  v: VoiceName;
  notes: readonly Note[];
  dB: number;
  oct?: number;
  pan?: number;
  /** Seconds between repeats when the note is on its own; 0 for none. */
  echo?: number;
}
/** Everything that happens in one bar. */
export interface Bar {
  steps: number;
  bpm: number;
  /** Nothing before this step: the rest of the bar has already been played. */
  from: number;
  shift: number;
  chord: Chord | null;
  strike: boolean;
  fade: number;
  pad: number;
  padLp: number;
  choir: { kind: 'choir0' | 'choir1'; dB: number } | null;
  drums: Slice[];
  drumsDb: number;
  filthy: boolean;
  lp: [number, number];
  hp: [number, number];
  sub: readonly Bass[];
  subDb: number;
  reese: readonly Bass[];
  reeseDb: number;
  cut: number;
  booms: [number, number][];
  tunes: Tune[];
  arp: number;
  stabs: readonly number[];
  stabDb: number;
  metal: string;
  metalDb: number;
  crash: [number, number][];
  /** Air rushing in to stop dead at this step. */
  swell: number;
  /** A rising hiss from here to there, 0–1. */
  riser: [number, number] | null;
}

/** dB per part. Every recording peaks near full scale, so these are the whole mix. */
export const MIX = {
  pad: { hub: -15, still: -15, walk: -15, fight: -20, arena: -20.5, boss: -21 },
  bell: { hub: -18.5, walk: -18, fight: -20, arena: -19 },
  drums: { hub: -17, walk: -10, fight: -8.5, arena: -7, boss: -7 },
  sub: { walk: -25, fight: -22.5, arena: -21.5, boss: -21.5 },
  reese: { fight: -25, arena: -20, boss: -19 },
  lead: -16, boom: -16, stab: -20, metal: -19, choir: -21, crash: -15, arp: -28, swell: -18, riser: -24,
} as const;

export class Music {
  piece: Piece = PIECES[0];
  form: Form = 'off';
  /** What the game asks for, 0–4. */
  intensity = 0;
  /** Calmer music: never above 2, no tricks, no speeding up. */
  gentle = false;
  /** Semitones the whole band has moved. */
  shift = 0;
  phase = 1;
  private next = 0;
  /** Bars since this form began. */
  private pos = 0;
  private script: (() => Bar)[] = [];
  private from = 0;
  /** Seconds per 16th in the bar `from` belongs to. */
  private step = 0;
  private bars: { t0: number; d: number; bar: Bar; pos: number }[] = [];
  private rng: Rng = makeRng(1);
  private seed = 1;
  private mem = newMemory();
  private voices: Voice[] = [];
  private pads: { v: Voice; t0: number; fade: number }[] = [];
  private choirs: { v: Voice; t0: number; fade: number }[] = [];
  private restrike = true;
  /** After a fight, ignore the game cooling down slowly. */
  private deaf: { until: number; low: number } | null = null;
  private held = 0;

  private drumIn: GainNode;
  private drumLp: BiquadFilterNode;
  private drumHp: BiquadFilterNode;
  /** Makes room for blows while you're hitting things. */
  readonly scoop: BiquadFilterNode;
  private drumOut: GainNode;
  private padLp: BiquadFilterNode;
  private bell: GainNode;
  private echo: { in: GainNode; a: DelayNode; b: DelayNode };
  private sub: { o: OscillatorNode; gate: GainNode; lev: GainNode };
  private reese: { o: OscillatorNode[]; lp: BiquadFilterNode; gate: GainNode; lev: GainNode };
  private dust: Voice | null = null;
  private dustG: GainNode;
  private stopped = false;
  /** For tests: every bar as it's written. */
  onBar: ((b: Bar, form: Form, pos: number, t0: number) => void) | null = null;

  constructor(
    private desk: Desk,
    private stock: Stock,
  ) {
    const c = desk.ctx;
    const gain = (v: number, to?: AudioNode) => {
      const g = c.createGain();
      g.gain.value = v;
      if (to) g.connect(to);
      return g;
    };
    const filter = (type: BiquadFilterType, f: number, q = 0.7, g = 0) => {
      const n = c.createBiquadFilter();
      n.type = type;
      n.frequency.value = f;
      n.Q.value = q;
      n.gain.value = g;
      return slow(n);
    };
    this.drumIn = gain(1);
    this.drumLp = filter('lowpass', 20000);
    this.drumHp = filter('highpass', 20);
    this.scoop = filter('peaking', 1800, 0.7, 0);
    this.drumOut = gain(1, desk.music);
    this.drumIn.connect(this.drumLp).connect(this.drumHp).connect(this.scoop).connect(this.drumOut);
    this.drumOut.connect(gain(0.05, desk.musicWet));

    this.padLp = filter('lowpass', 1400, 0.6);
    this.padLp.connect(desk.music);
    this.padLp.connect(gain(0.22, desk.musicWet));

    this.bell = gain(1, desk.music);
    this.bell.connect(gain(0.35, desk.musicWet));
    const a = c.createDelay(1.2), b = c.createDelay(1.2);
    a.delayTime.value = b.delayTime.value = (60 / BPM) * 0.75;
    const panA = c.createStereoPanner(), panB = c.createStereoPanner();
    panA.pan.value = -0.6;
    panB.pan.value = 0.6;
    const back = gain(0.36), dull = filter('lowpass', 2500);
    const into = gain(0.42);
    this.bell.connect(into).connect(a);
    a.connect(panA).connect(desk.music);
    a.connect(b).connect(panB).connect(desk.music);
    b.connect(dull).connect(back).connect(a);
    this.echo = { in: into, a, b };

    const osc = (type: OscillatorType) => {
      const o = c.createOscillator();
      o.type = type;
      o.frequency.value = 46;
      o.start();
      return o;
    };
    const shape = (k: number, bias = 0, over: OverSampleType = 'none') => {
      const w = c.createWaveShaper();
      w.curve = tanhCurve(k, bias);
      w.oversample = over;
      return w;
    };
    const so = osc('sine');
    const sg = gain(0), sl = gain(0, desk.music);
    so.connect(sg).connect(shape(1.6)).connect(sl);
    this.sub = { o: so, gate: sg, lev: sl };

    // two saws a fixed number of beats apart, not a fixed ratio, so the growl turns over once a bar on every note
    const r0 = osc('sawtooth'), r1 = osc('sawtooth'), r2 = osc('square');
    const lp = filter('lowpass', 900, 1.1);
    const rg = gain(0), rl = gain(0, desk.music);
    r0.connect(gain(0.42, lp));
    r1.connect(gain(0.42, lp));
    r2.connect(gain(0.1, lp));
    lp.connect(filter('highpass', 110)).connect(rg).connect(shape(4.5, 0.25, '2x')).connect(filter('peaking', 850, 0.8, 5)).connect(filter('lowpass', 3400)).connect(filter('highpass', 120)).connect(rl);
    this.reese = { o: [r0, r1, r2], lp, gate: rg, lev: rl };

    this.dustG = gain(0, desk.music);
  }

  /** A new floor. The seed gives this visit its own cuts. */
  set(floor: number, seed: number): void {
    this.piece = PIECES[floor];
    this.seed = seed >>> 0;
    this.shift = 0;
    this.phase = 1;
    this.deaf = null;
    this.go(floor ? 'walk' : 'hub', true);
    // off the lift: the tune once, then the beat, instead of the long quiet that follows a fight
    if (floor) this.pos = 12;
  }
  private enter(form: Form): void {
    this.form = form;
    this.pos = 0;
    this.held = 0;
    this.restrike = true;
  }
  /** Change form at the next bar line, or right now if `clean`. */
  go(form: Form, clean = false): void {
    this.script = [];
    this.enter(form);
    if (clean) {
      const t = this.desk.ctx.currentTime;
      this.cut(t + 0.02);
      this.from = 0;
      this.next = t + 0.12;
    }
  }
  get level(): number {
    return { hub: 0, still: 0, off: 0, dead: 0, walk: 1, fight: 2, arena: 3, boss: 4 }[this.form];
  }
  /** Semitones to add to anything that should be in tune with the band, and the chord playing now. */
  now(): { chord: Chord; shift: number; t0: number; d: number; step: number } {
    const t = this.desk.ctx.currentTime;
    const b = [...this.bars].reverse().find((q) => q.t0 <= t) ?? this.bars[0];
    const d = b?.d ?? 60 / BPM / 4;
    return { chord: b?.bar.chord ?? this.piece.verse[0], shift: b?.bar.shift ?? this.shift, t0: b?.t0 ?? t, d, step: b ? (t - b.t0) / d : 0 };
  }

  // ───────────── the clock ─────────────

  tick(): void {
    const t = this.desk.ctx.currentTime;
    if (this.stopped) return;
    if (!this.dust) {
      const b = this.stock.get('crackle');
      if (b) this.dust = this.desk.play(b, { out: this.dustG, loop: true, t });
    }
    // woke up late: come in on a fresh bar instead of rushing to catch up
    if (this.next + this.from * this.step < t - 0.01) {
      this.next = t + 0.06;
      this.from = 0;
    }
    while (this.next - t < LEAD) {
      const pos = this.pos;
      const bar = this.write();
      bar.from = Math.max(bar.from, this.from);
      this.from = 0;
      this.perform(bar, this.next);
      this.onBar?.(bar, this.form, pos, this.next);
      const d = 60 / bar.bpm / 4;
      this.bars.push({ t0: this.next, d, bar, pos });
      if (this.bars.length > 4) this.bars.shift();
      this.next += d * bar.steps;
    }
    if (this.voices.length > 60) this.voices = this.voices.filter((v) => v.t1 > t);
  }

  /** Forget everything after `t`. Notes already ringing fade; the pad carries on. */
  private cut(t: number): void {
    for (const v of this.voices) if (v.t1 > t) v.stop(t, 0.006);
    this.voices = [];
    for (const list of [this.pads, this.choirs]) {
      while (list.length && list[list.length - 1].t0 > t) list.pop()!.v.stop(t);
      const last = list[list.length - 1];
      if (last) {
        // its fade-out may already be written down
        last.v.gain.gain.cancelScheduledValues(t);
        last.v.gain.gain.setTargetAtTime(last.v.g, t, 0.05);
      }
    }
    for (const g of [this.sub.gate.gain, this.reese.gate.gain]) {
      g.cancelScheduledValues(t);
      g.setTargetAtTime(0, t, 0.006);
    }
    for (const p of [this.sub.o.frequency, ...this.reese.o.map((o) => o.frequency), this.reese.lp.frequency, this.drumLp.frequency, this.drumHp.frequency, this.drumOut.gain]) p.cancelScheduledValues(t);
    this.bars = this.bars.filter((b) => b.t0 < t);
    this.restrike = true;
  }
  /** Stop everyone on the next `grid` 16ths. Whatever is written next starts from there. Returns when and where. */
  private halt(grid: number): { t: number; step: number; steps: number; bpm: number } {
    const now = this.desk.ctx.currentTime + 0.012;
    const b = this.bars.find((q) => q.t0 <= now && q.t0 + q.d * q.bar.steps > now);
    if (!b) {
      const t = this.bars[0]?.t0 ?? now;
      this.cut(Math.max(now, t));
      this.next = Math.max(now, t);
      this.from = 0;
      return { t: this.next, step: 0, steps: 16, bpm: BPM };
    }
    const step = Math.ceil((now - b.t0) / b.d / grid - 1e-6) * grid;
    const t = b.t0 + Math.min(step, b.bar.steps) * b.d;
    this.cut(t - 0.0005);
    if (step >= b.bar.steps) {
      this.next = t;
      this.from = 0;
      return { t, step: 0, steps: 16, bpm: b.bar.bpm };
    }
    this.next = b.t0;
    this.from = step;
    this.step = b.d;
    this.bars = this.bars.filter((q) => q !== b);
    return { t, step, steps: b.bar.steps, bpm: b.bar.bpm };
  }

  // ───────────── what the game says ─────────────

  /** Gates are shutting: whatever is left of this bar turns into a rush, and the floor drops out. */
  arena(): void {
    this.fresh();
    const { step, steps, bpm } = this.halt(2);
    this.script = [];
    const make = (from: number) => () => {
      const b = this.blank(bpm);
      b.steps = steps;
      b.chord = this.piece.verse[3];
      b.strike = this.pads.length === 0;
      b.pad = MIX.pad.arena;
      b.padLp = 2200;
      b.drums = rush(this.piece.kit, this.rng, from, steps, 2, this.gentle);
      b.drumsDb = MIX.drums.arena;
      b.hp = [150, 700];
      b.swell = steps - 2;
      b.riser = [0.2, 1];
      b.booms = [[from, 0]];
      b.crash = [[from, -4]];
      return b;
    };
    if (steps - step >= 7) this.script.push(make(step));
    else {
      this.script.push(() => {
        const b = this.blank(bpm);
        b.steps = steps;
        b.booms = [[step, 0]];
        b.crash = [[step, -4]];
        return b;
      }, make(0));
    }
    this.enter(this.gentle ? 'fight' : 'arena');
  }
  /** The next lot are coming: jump to the next section. `last` goes straight to the big one. */
  wave(last: boolean): void {
    if (this.form !== 'arena') return;
    const p = this.pos % 32;
    if (last ? p < 16 : p < 8) this.pos += (last ? 16 : 8) - p;
    else if (p >= 24) this.pos += 32 - p;
    this.restrike = true;
  }
  /** Fight over: the drums stop on the beat and the chord turns major. */
  won(): void {
    if (this.level < 2) return;
    this.halt(4);
    const s = this.piece.key + this.shift;
    this.script = [
      () => {
        const b = this.blank(BPM);
        b.booms = [[this.from, -2]];
        b.crash = [[this.from, -3]];
        return b;
      },
      () => this.cadence(COMMON.six, s, 0, 1),
      () => this.cadence(COMMON.seven, s, 0, 1),
      () => this.cadence(COMMON.home, s, 0, 2),
      () => this.cadence(COMMON.home, s, 1, 2),
    ];
    this.enter('walk');
    this.shift = 0;
    this.deaf = { until: this.desk.ctx.currentTime + 14, low: this.intensity };
  }
  private cadence(c: Chord, shift: number, bar: number, bars: number): Bar {
    const b = this.blank(BPM);
    b.chord = c;
    b.shift = shift;
    b.strike = bar === 0;
    b.fade = 0.12;
    b.pad = MIX.pad.walk + 3;
    b.padLp = 1900;
    b.sub = bar === 0 ? [[0, bars * 16 - 1, 0]] : [];
    b.subDb = MIX.sub.walk;
    if (!bar) b.tunes = [{ v: 'bell', notes: c.tune, dB: MIX.bell.walk + 3 }];
    return b;
  }

  /** The one who runs the floor. Silence, then three bars winding up to the drop. */
  bossIn(): void {
    this.fresh();
    this.phase = 1;
    this.shift = 0;
    const { bpm } = this.halt(2);
    const fast = this.gentle ? BPM : BOSS_BPM;
    const p = this.piece;
    const up = (n: number) => () => {
      const b = this.blank(Math.round(BPM + ((fast - BPM) * n) / 4));
      b.chord = p.boss[3] ?? p.verse[3];
      b.strike = n === 1;
      b.fade = 0.5;
      b.pad = MIX.pad.boss - 4 + n * 2;
      b.padLp = 500 + n * 500;
      b.choir = { kind: 'choir1', dB: MIX.choir - 8 + n * 3 };
      b.riser = [(n - 1) / 3, n / 3];
      b.drumsDb = MIX.drums.boss;
      b.hp = n === 3 ? [150, 700] : [60 * n, 60 * n + 60];
      if (n === 1) b.drums = this.cutBar(p.grids.half, 1, [0], 0);
      else if (n === 2) b.drums = this.cutBar(p.grids.fight[0], 2, [0], 1);
      else {
        b.drums = rush(p.kit, this.rng, 0, 16, 2, this.gentle);
        b.swell = 14;
      }
      b.booms = n < 3 ? [[0, -3 + n]] : [];
      return b;
    };
    this.script = [
      () => {
        const b = this.blank(bpm);
        b.booms = [[this.from, 3]];
        b.crash = [[this.from, 0]];
        return b;
      },
      up(1), up(2), up(3),
    ];
    this.enter(this.gentle ? 'fight' : 'boss');
  }
  /** Something about them has changed, so something about the band does. */
  bossPhase(n: number): void {
    if (this.gentle) return this.react();
    if (this.form !== 'boss') return this.bossIn();
    this.fresh();
    this.phase = Math.max(this.phase + 1, n);
    const { bpm } = this.halt(4);
    this.script = [
      () => {
        const b = this.blank(bpm);
        b.booms = [[this.from, 3]];
        b.crash = [[this.from, 0]];
        b.pad = MIX.pad.boss;
        b.swell = 16;
        return b;
      },
      () => {
        const b = this.blank(BOSS_BPM);
        b.drums = rush(this.piece.kit, this.rng, 4, 16, 1);
        b.drumsDb = MIX.drums.boss;
        b.hp = [150, 600];
        b.swell = 15;
        return b;
      },
    ];
    // up a gear: one semitone a phase
    this.shift = Math.min(3, this.phase - 1);
    this.pos = (this.phase % 2) * 24;
  }
  /** It comes apart: cuts missing, tape sagging, one drum left, and then the tune by itself. */
  bossDead(): void {
    this.fresh();
    const { bpm, step } = this.halt(4);
    const p = this.piece, s = p.key + this.shift, k = p.kit;
    this.script = [
      () => {
        const b = this.blank(bpm);
        b.booms = [[this.from, 3]];
        b.crash = [[this.from, 1]];
        b.drums = roll(k, this.rng, 'S', step + 2, 16, 0.4, 1.12, [1.2, 0.8], [0.9, 0.7]);
        b.drumsDb = MIX.drums.boss;
        return b;
      },
      () => {
        const b = this.blank(BPM);
        b.drums = this.cutBar(p.grids.boss[0], 4, [0, 1, 2], 1).filter((_, i) => i % 3 !== 2).map((c, i) => ({ ...c, rate: c.rate * (1 - i * 0.03) }));
        b.drumsDb = MIX.drums.boss - 1;
        b.filthy = true;
        b.lp = [14000, 5000];
        b.reese = [[0, 6, 0, -12], [9, 6, -2, -14]];
        b.reeseDb = MIX.reese.boss - 2;
        return b;
      },
      () => {
        const b = this.blank(150);
        b.drums = roll(k, this.rng, 'S', 0, 15, 0.5, 1.24, [0.95, 0.5], [0.85, 0.4]);
        b.drumsDb = MIX.drums.boss - 1;
        b.filthy = true;
        b.lp = [5000, 1400];
        return b;
      },
      () => {
        const b = this.blank(116);
        b.steps = 12;
        b.drums = [...roll(k, this.rng, 'K', 0, 1.5, 9, 1, [0.6, 0.6], [0.9, 0.9]), ...roll(k, this.rng, 'g', 6, 7, 9, 1, [0.5, 0.5], [0.8, 0.8])];
        b.drumsDb = MIX.drums.boss;
        b.lp = [2600, 1200];
        return b;
      },
      () => this.cadence(COMMON.six, s, 0, 2),
      () => this.cadence(COMMON.six, s, 1, 2),
      () => this.cadence(COMMON.seven, s, 0, 2),
      () => this.cadence(COMMON.seven, s, 1, 2),
      () => this.cadence(COMMON.home, s, 0, 2),
      () => this.cadence(COMMON.home, s, 1, 2),
    ];
    this.enter('still');
    this.shift = 0;
    this.deaf = { until: this.desk.ctx.currentTime + 30, low: this.intensity };
  }
  /** Out of fuses. The tape stops; what's left of the band plays two chords. */
  over(): void {
    this.desk.slump(0, 1.3);
    this.script = [];
    this.enter('dead');
    const t = this.desk.ctx.currentTime + 2.1;
    // it keeps playing into the slowing tape for half a second, then there's nothing to play
    this.cut(this.desk.ctx.currentTime + 0.7);
    this.next = t;
    this.from = 0;
    this.shift = 0;
    for (const list of [this.pads, this.choirs]) for (const p of list.splice(0)) p.v.stop(this.desk.ctx.currentTime + 0.7, 0.05);
  }
  /** Reseed: this fight gets its own cuts. */
  private fresh(): void {
    this.seed = (Math.imul(this.seed, 48271) + 11) >>> 0;
    this.mem = newMemory();
    this.deaf = null;
  }

  // ───────────── writing a bar ─────────────

  private blank(bpm: number): Bar {
    return {
      steps: 16, bpm, from: 0, shift: this.shift, chord: null, strike: false, fade: 0.3, pad: -60, padLp: 1400, choir: null,
      drums: [], drumsDb: -60, filthy: false, lp: [20000, 20000], hp: [20, 20], sub: [], subDb: -60, reese: [], reeseDb: -60, cut: 900,
      booms: [], tunes: [], arp: 0, stabs: [], stabDb: MIX.stab, metal: '', metalDb: MIX.metal, crash: [], swell: 0, riser: null,
    };
  }
  private cutBar(grid: string, level: number, takes: readonly number[], turn: number): Slice[] {
    return chop({ kit: this.piece.kit, grid, level, takes, turn, tricks: !this.gentle, rng: this.rng, memory: this.mem });
  }

  /** Follow the game up quickly and down slowly. */
  private judge(): void {
    if (this.form === 'hub' || this.form === 'dead' || this.form === 'off') return;
    const t = this.desk.ctx.currentTime;
    const I = this.gentle ? Math.min(2, this.intensity) : this.intensity;
    if (this.deaf) {
      this.deaf.low = Math.min(this.deaf.low, this.intensity);
      if (t > this.deaf.until || this.intensity > this.deaf.low + 0.4) this.deaf = null;
      else return;
    }
    const lv = this.level;
    const want = I > 3.6 ? 4 : I > 2.8 ? 3 : I > 1.55 ? 2 : I > 0.5 ? 1 : 0;
    const p = this.pos;
    if (want > lv && !(this.form === 'still' && want < 2)) {
      if (want === 4) return this.bossIn();
      this.enter(want === 3 ? 'arena' : want === 2 ? 'fight' : 'walk');
      if (want > 1) this.fresh();
      return;
    }
    if (want >= lv) return;
    // never leave in the middle of a sentence
    if (this.held < 4 || p % 4) return;
    if (lv === 4 && I > 2.4) return;
    if (lv === 3 && I > 2.35) return;
    if (lv === 2 && I > 1.3) return;
    if (lv >= 2 && want >= 2) return this.enter('fight');
    if (lv >= 2) {
      // walk away from it: two bars going under water, then nothing to hit
      const grid = this.piece.grids.fight[0];
      const c = this.piece.verse;
      const leave = (n: number) => () => {
        const b = this.blank(BPM);
        b.chord = c[0];
        b.strike = n === 0;
        b.fade = 1;
        b.pad = MIX.pad.fight + 2 * n;
        b.padLp = 1100;
        b.drums = this.cutBar(n ? this.piece.grids.half : grid, 1, [0], 0);
        b.drumsDb = MIX.drums.fight;
        b.lp = n ? [2400, 500] : [12000, 2400];
        b.sub = [[0, 14, 0]];
        b.subDb = MIX.sub.walk;
        return b;
      };
      this.script = [leave(0), leave(1)];
      this.enter('walk');
      this.shift = 0;
      return;
    }
    if (want === 0 && lv === 1) this.enter('still');
  }

  private write(): Bar {
    const s = this.script.shift();
    if (s) return s();
    this.judge();
    const s2 = this.script.shift();
    if (s2) return s2();
    if (this.form === 'off') return this.blank(BPM);
    // a new hand of cards every sixteen bars
    if (this.pos % 16 === 0) this.rng = makeRng((this.seed ^ Math.imul(this.pos + 1, 0x9e3779b1)) >>> 0);
    const f = { hub: this.hub, still: this.still, walk: this.walk, fight: this.fight, arena: this.arenaBar, boss: this.bossBar, dead: this.dead }[this.form];
    const b = f.call(this, this.pos);
    if (this.restrike && b.chord) {
      b.strike = true;
      b.fade = Math.min(b.fade, this.level > 1 ? 0.1 : 0.6);
      this.restrike = false;
    }
    this.pos++;
    this.held++;
    return b;
  }

  /** Chord number `i` of a loop, `bars` long each, and which bar of it we're in. */
  private harmony(b: Bar, loop: readonly Chord[], pos: number, bars: number, fade: number): number {
    b.chord = loop[Math.floor(pos / bars) % loop.length];
    b.strike = pos % bars === 0;
    b.fade = fade;
    return pos % bars;
  }
  /** This bar's share of a chord's tune. */
  private line(c: Chord, bar: number, late = 0): Note[] {
    return c.tune.filter(([s]) => s + late >= bar * 16 && s + late < bar * 16 + 16).map(([s, m, n]) => [s + late - bar * 16, m, n] as const);
  }

  private hub(pos: number): Bar {
    const b = this.blank(BPM);
    const P = this.piece;
    const p = pos % 64, sec = p >> 3;
    const at = this.harmony(b, sec === 4 || sec === 5 ? P.climb : P.verse, p, 4, 1.4);
    b.pad = MIX.pad.hub + (sec === 7 ? 1.5 : 0);
    b.padLp = [1200, 1300, 1500, 1500, 1700, 1500, 1400, 1100][sec];
    const played = [1, 1, 1, 0, 1, 1, 1, 0][sec];
    if (played) b.tunes.push({ v: 'bell', notes: this.line(b.chord!, at), dB: MIX.bell.hub });
    // the other hand: broken chords, very quiet, in some verses
    if (sec === 1 || sec === 5 || sec === 6) b.tunes.push({ v: 'bell', notes: [0, 1, 2, 3].map((i) => [i * 4 + (i % 2 ? 0.12 : 0), b.chord!.pad[(i + at * 3) % 4] + 12] as const), dB: MIX.bell.hub - 8, pan: -0.25 });
    if (sec === 2 || sec === 3 || sec === 5 || sec === 6) {
      // somebody's radio, two flights down
      b.drums = this.cutBar(p % 4 === 3 ? 'K.....k.S..g.gg.' : P.grids.half, 1, [0], 0);
      b.drumsDb = MIX.drums.hub;
      b.lp = [1500, 1500];
      b.sub = P.bass.walk[at % 2];
      b.subDb = MIX.sub.walk - 1.5;
    }
    if (sec === 4) b.choir = { kind: 'choir0', dB: MIX.choir - 1 };
    return b;
  }

  private still(pos: number): Bar {
    const b = this.blank(BPM);
    const P = this.piece;
    const p = pos % 32;
    const at = this.harmony(b, P.verse, p, 4, 1.4);
    b.pad = MIX.pad.still;
    b.padLp = 1200;
    if ((p >> 3) % 2 === 1 && at < 2) b.tunes.push({ v: 'bell', notes: this.line(b.chord!, at), dB: MIX.bell.walk, oct: P.voice === 'pipe' ? 1 : 0 });
    return b;
  }

  private walk(pos: number): Bar {
    const b = this.blank(BPM);
    const P = this.piece;
    const p = pos % 64, sec = p >> 3, k = p & 7;
    const heavy = P.id === 'heating', cold = P.id === 'roofs';
    const at = this.harmony(b, sec === 4 || sec === 5 ? P.climb : P.verse, p, 4, 1.2);
    b.pad = MIX.pad.walk + [2, 1, 0, 0, 2, 0, 0, 1][sec];
    b.padLp = [1000, 1150, 1200, 1200, 1500, 1300, 1250, 1050][sec];
    const v = P.voice;
    if ((sec % 2 === 1 || (sec === 0 && k >= 4 && pos < 8)) && at < 2) b.tunes.push({ v, notes: this.line(b.chord!, at), dB: MIX.bell.walk });
    // the answer: the same words from further down the shaft, half a bar late
    if (sec === 3 || sec === 7) b.tunes.push({ v: heavy ? 'bell' : v, notes: this.line(b.chord!, at, 40), dB: MIX.bell.walk - 7, oct: heavy ? 1 : -1, pan: 0.4 });
    if (sec === 2 || sec === 3 || sec === 5 || sec === 6) {
      b.drums = this.cutBar(k === 7 ? P.grids.fight[0] : P.grids.half, 1, [0], 0);
      b.drumsDb = MIX.drums.walk;
      b.lp = sec === 6 ? [2200 + 400 * k, 2600 + 400 * k] : [heavy ? 1700 : 2200, heavy ? 1700 : 2200];
      b.sub = P.bass.walk[at % P.bass.walk.length];
      b.subDb = MIX.sub.walk;
      if (P.metal) {
        b.metal = P.metal[k & 3].replace(/m/g, (c, i: number) => (i % 6 ? '.' : c));
        b.metalDb = MIX.metal - 6;
      }
    }
    if (cold && sec > 1 && sec < 7) b.arp = MIX.arp - 2;
    if ((sec === 4 || sec === 7) && P.choir === 'choir0') b.choir = { kind: 'choir0', dB: MIX.choir - 3 };
    if (p === 15 || p === 39) b.swell = 16;
    return b;
  }

  private fight(pos: number): Bar {
    const b = this.blank(BPM);
    const P = this.piece;
    const p = pos % 32, sec = p >> 3, k = p & 7;
    const cell = pos >> 5;
    const at = this.harmony(b, (sec === 2) !== (cell % 2 === 1) ? P.climb : P.verse, p, 2, 0.35);
    const breath = sec === 3 && k < 4;
    b.pad = MIX.pad.fight + (breath ? 3 : 0);
    b.padLp = breath ? 1500 : 950;
    b.drumsDb = MIX.drums.fight;
    const takes = [[0], [0, 1], [1], [0, 1]][(sec + cell) % 4];
    if (breath) {
      b.drums = this.cutBar(P.grids.half, 1, [0], 0);
      b.lp = [3000, 3000];
      b.sub = P.bass.walk[at % P.bass.walk.length];
    } else {
      b.drums = this.cutBar(P.grids.fight[p % P.grids.fight.length], 2, takes, k === 7 ? 2 : k === 3 ? 1 : 0);
      b.sub = P.bass.fight[at % P.bass.fight.length];
    }
    b.subDb = MIX.sub.fight;
    const chordN = (p >> 1) % 4;
    // call: two chords of tune. Answer: the drums. In the last section it sings right through.
    if ((sec === 1 && chordN % 2 === 0) || sec === 3) b.tunes.push({ v: P.voice, notes: this.line(b.chord!, at), dB: MIX.bell.fight });
    if (sec === 2) {
      b.reese = P.growl[k & 3];
      b.reeseDb = MIX.reese.fight;
      b.cut = 650;
    }
    if (P.metal && !breath) b.metal = P.metal[k & 3].replace(/m/g, (c, i: number) => (i % 3 ? '.' : c));
    if (P.arp && !breath && sec % 2 === 0) b.arp = MIX.arp;
    if (p === 0 || p === 16 || p === 28) b.crash.push([0, p ? -4 : 0]);
    if (p === 15 || p === 31) b.swell = 16;
    return b;
  }

  private arenaBar(pos: number): Bar {
    const b = this.blank(BPM);
    const P = this.piece;
    const p = pos % 32, k = p & 7;
    const cell = pos >> 5;
    const heavy = P.id === 'heating', cold = P.id === 'roofs';
    const at = this.harmony(b, cell % 2 ? P.climb : P.verse, p, 2, 0.2);
    const chordN = (p >> 1) % 4;
    b.pad = MIX.pad.arena;
    b.padLp = 1000;
    b.drumsDb = MIX.drums.arena;
    b.sub = P.bass.arena[at % P.bass.arena.length];
    b.subDb = MIX.sub.arena;
    b.reeseDb = MIX.reese.arena;
    b.metal = P.metal?.[k & 3] ?? '';
    if (P.arp) b.arp = MIX.arp;
    const grid = P.grids.arena[p % P.grids.arena.length];
    if (p < 12 || (p >= 16 && p < 24)) {
      const second = p >= 16;
      b.drums = this.cutBar(grid, second && k > 3 ? 4 : 3, second ? [1, 0, 2] : cell % 2 ? [1, 0] : [0, 1], k === 7 ? 2 : k === 3 ? 1 : 0);
      b.filthy = heavy && second;
      b.reese = P.growl[k & 3];
      b.cut = second ? 1200 : 850 + 40 * k;
      if (p >= 8) b.stabs = P.stabs[k & 3] ?? [];
      // the tune comes in with the second eight and is an octave up for the second drop
      if ((p >= 8 && chordN % 2 === 0) || (second && chordN !== 1)) b.tunes.push({ v: P.voice, notes: this.line(b.chord!, at), dB: MIX.bell.arena + (second ? 0 : -1), oct: second && !cold ? 1 : 0 });
      if (cold && second) b.tunes.push({ v: 'bell', notes: this.line(b.chord!, at, 16), dB: MIX.bell.arena - 6, oct: -1, pan: 0.5 });
      if (p === 0 || p === 16) (b.crash = [[0, 1]]), (b.booms = [[0, 1]]);
      else if (p === 8) b.crash = [[0, -3]];
      if (second && P.choir === 'choir1') b.choir = { kind: 'choir1', dB: MIX.choir };
      if (second && P.choir === 'choir0') b.choir = { kind: 'choir0', dB: MIX.choir - 2 };
    } else if (p < 16) {
      // losing the top, winding up
      const n = p - 12;
      if (n < 3) {
        b.drums = this.cutBar(grid, 4, [0], 0).map((c) => ({ ...c, g: c.role === 'h' || c.role === 'o' ? c.g * 0.5 : c.g }));
        b.hp = [42 + 46 * n, 88 + 46 * n];
        b.riser = [n / 4, (n + 1) / 4];
      } else {
        b.drums = [...this.cutBar(grid, 2, [0], 0).filter((c) => c.s < 8).map((c) => ({ ...c, n: Math.min(c.n, 8 - c.s) })), ...fill(P.kit, 8)];
        b.riser = [0.75, 1];
        b.swell = 16;
      }
      b.sub = n < 2 ? b.sub : [];
      b.metal = '';
      b.padLp = 1000 + 350 * n;
    } else if (p < 28) {
      // a breath: the same place with the lights off
      b.drums = this.cutBar(P.grids.half, 1, [0], 0);
      b.drumsDb = MIX.drums.arena - 1;
      b.lp = [1300, 1300];
      b.pad = MIX.pad.arena + 4;
      b.padLp = 1500;
      b.sub = P.bass.walk[at % P.bass.walk.length];
      b.tunes.push({ v: 'bell', notes: this.line(b.chord!, at), dB: MIX.bell.walk + 1, oct: heavy ? 1 : 0 });
      b.metal = '';
      if (p === 24) b.crash = [[0, -4]];
    } else if (p < 31) {
      const n = p - 28;
      b.drums = this.cutBar(grid, 3, [0, 1], 0);
      b.hp = [60 + 60 * n, 120 + 60 * n];
      b.lp = [2500 + 3500 * n, 6000 + 4500 * n];
      b.riser = [n / 4, (n + 1) / 4];
      b.sub = [];
      b.padLp = 1100 + 400 * n;
    } else {
      b.drums = rush(P.kit, this.rng, 0, 16, 2, this.gentle);
      b.hp = [150, 700];
      b.swell = 14;
      b.riser = [0.75, 1];
      b.sub = [];
      b.metal = '';
      b.arp = 0;
    }
    return b;
  }

  private bossBar(pos: number): Bar {
    const b = this.blank(this.gentle ? BPM : BOSS_BPM);
    const P = this.piece;
    const p = pos % 32, k = p & 7;
    const at = this.harmony(b, P.boss, p, 2, 0.12);
    const heavy = P.id === 'heating', cold = P.id === 'roofs';
    const hard = this.phase > 1 || pos >= 32;
    b.pad = MIX.pad.boss;
    b.padLp = 1100;
    b.choir = { kind: 'choir1', dB: MIX.choir + 1 };
    b.drumsDb = MIX.drums.boss;
    b.filthy = hard || heavy;
    b.sub = P.bass.arena[at % P.bass.arena.length];
    b.subDb = MIX.sub.boss;
    b.reese = P.growl[k & 3].length ? P.growl[k & 3] : [[0, 4, 0], [10, 5, 0]];
    b.reeseDb = MIX.reese.boss;
    b.cut = 950 + 60 * k;
    b.metal = P.metal?.[k & 3] ?? '';
    if (cold) b.arp = MIX.arp + 1;
    const lead: Tune = { v: 'lead', notes: this.line(b.chord!, at), dB: MIX.lead };
    const grid = P.grids.boss[p % P.grids.boss.length];
    if (p < 16 || (p >= 24 && p < 31)) {
      const late = p >= 24;
      const takes = this.phase === 2 ? [1, 2] : this.phase > 2 ? [2, 0, 1] : late ? [0, 1, 2] : [0, 1];
      const g = k === 7 && !cold ? P.grids.odd : grid;
      b.steps = g.length;
      b.drums = this.cutBar(g, late || hard ? 4 : 3, takes, k === 7 ? 2 : k === 3 ? 1 : 0);
      if (at === 0) b.booms = [[0, 0]];
      if (heavy) b.booms.push([8, -3]);
      if (p >= 8 || hard) b.tunes.push(lead);
      if (p >= 24) b.tunes.push({ v: 'bell', notes: this.line(b.chord!, at), dB: MIX.bell.arena, oct: 2, pan: 0.2 });
      if (p % 8 === 0) b.crash = [[0, p % 16 ? -2 : 1]];
      b.stabs = p >= 8 ? (P.stabs[k & 3] ?? []) : [];
    } else if (p < 20) {
      // half speed, choir, and the tune as you heard it on the way in
      b.drums = this.cutBar(P.grids.half, 1, [0], 0);
      b.filthy = false;
      b.lp = [2600, 2600];
      b.choir.dB += 5;
      b.pad += 2;
      b.reese = [];
      b.booms = at === 0 ? [[0, 1]] : [];
      b.sub = P.bass.walk[at % P.bass.walk.length];
      b.metal = '';
      b.tunes.push({ v: 'bell', notes: this.line(b.chord!, at), dB: MIX.bell.walk + 2, oct: 1 });
      if (p === 16) b.crash = [[0, 0]];
    } else if (p < 24) {
      const n = p - 20;
      b.riser = [n / 4, (n + 1) / 4];
      b.sub = [];
      b.reese = n < 2 ? b.reese : [];
      b.padLp = 1100 + 500 * n;
      if (n < 3) {
        b.drums = this.cutBar(grid, 3, [0, 1], 0);
        b.steps = grid.length;
        b.hp = [50 + 50 * n, 100 + 50 * n];
      } else {
        b.drums = rush(P.kit, this.rng, 0, 16, 2);
        b.hp = [150, 700];
        b.swell = 14;
        b.metal = '';
        b.arp = 0;
      }
    } else {
      // the hole
      b.drums = [{ s: 0, n: 2, take: 0, src: 0, g: 1, rate: 1, role: 'K' }];
      b.booms = [[0, 3]];
      b.reese = [];
      b.sub = [];
      b.metal = '';
      b.arp = 0;
      b.swell = 16;
    }
    return b;
  }

  private dead(pos: number): Bar {
    const b = this.blank(BPM);
    const p = pos % 16;
    b.shift = this.piece.key;
    const n = p < 2 ? 0 : 1;
    b.chord = n ? COMMON.one : COMMON.four;
    b.strike = p === 0 || p === 2;
    b.fade = 0.5;
    b.pad = MIX.pad.walk + (p < 8 ? 1 : -4) - (pos >= 16 ? 5 : 0);
    b.padLp = 850;
    if (pos < 16 && (p === 0 || p === 2 || p === 3)) b.tunes.push({ v: 'bell', notes: this.line(b.chord, p < 2 ? 0 : p - 2), dB: MIX.bell.hub });
    return b;
  }

  // ───────────── playing it ─────────────

  private key(name: string): AudioBuffer | null {
    return this.stock.get(name);
  }
  private perform(b: Bar, t0: number): void {
    const { desk, piece: P } = this;
    const d = 60 / b.bpm / 4;
    const len = d * b.steps;
    const at = (s: number) => t0 + s * d;
    const begin = at(b.from);
    const keep = (v: Voice) => (this.voices.push(v), v);

    // drums
    if (b.drums.length) {
      const base = b.bpm / BPM;
      const list = b.drums.filter((c) => c.s + c.n > b.from && c.s < b.steps).sort((x, y) => x.s - y.s);
      list.forEach((c, i) => {
        const s = Math.max(c.s, b.from);
        const src = c.src + (s - c.s);
        const nxt = list[i + 1];
        const end = Math.min(c.s + c.n, b.steps, nxt ? Math.max(nxt.s, s + 0.05) : Infinity);
        const whole = c.s === Math.floor(c.s) && c.n >= 1;
        const late = !whole || s === 0 ? 0 : c.role === 'g' ? 0.004 + this.rng() * 0.004 : c.role === 'h' ? (this.rng() - 0.5) * 0.005 : (this.rng() - 0.5) * 0.003;
        const t = at(s) + late;
        const dur = at(end) - t + (nxt && nxt.s <= end + 0.01 ? 0.003 : 0);
        if (c.rev) {
          const r = this.key(`suck:${P.kit}`);
          if (r) keep(desk.play(r, { t, off: Math.max(0, r.duration - dur * base), len: dur, rate: base, g: c.g, out: this.drumIn, atk: 0.004 }));
          return;
        }
        const buf = this.key(`take:${P.kit}:${c.take}${b.filthy ? ':f' : ''}`) ?? this.key(`take:${P.kit}:0`);
        if (!buf) return;
        keep(desk.play(buf, { t, off: src * STEP, len: dur, rate: base * c.rate, to: c.to === undefined ? undefined : base * c.to, g: c.g, out: this.drumIn, atk: 0.0012, rel: 0.004 }));
      });
      const sweep = (p: AudioParam, [a, z]: [number, number]) => {
        p.setValueAtTime(a, begin);
        if (z !== a) p.exponentialRampToValueAtTime(z, t0 + len - 0.01);
      };
      sweep(this.drumLp.frequency, b.lp);
      sweep(this.drumHp.frequency, b.hp);
      this.drumOut.gain.setTargetAtTime(db(b.drumsDb), begin, 0.001);
    }

    // the two basses
    if (b.chord) {
      const root = b.chord.root + b.shift;
      const bass = (notes: readonly Bass[], o: OscillatorNode[], gate: AudioParam, oct: number, detune: number[], each?: (t: number, e: number) => void) => {
        for (const [s, n, iv, slide] of notes) {
          if (s < b.from || s >= b.steps) continue;
          const t = at(s), e = at(Math.min(s + n, notes === b.sub ? 32 : b.steps)) - 0.004;
          const f = hz(root + iv + oct);
          o.forEach((q, i) => {
            q.frequency.setValueAtTime(f + detune[i], t);
            if (slide !== undefined) q.frequency.setTargetAtTime(hz(root + slide + oct) + detune[i], t + (e - t) * 0.45, 0.05);
          });
          gate.setValueAtTime(0, t);
          gate.linearRampToValueAtTime(1, t + 0.006);
          gate.setValueAtTime(1, e - 0.012);
          gate.linearRampToValueAtTime(0, e);
          each?.(t, e);
        }
      };
      if (b.sub.length) {
        this.sub.lev.gain.setValueAtTime(db(b.subDb), begin);
        bass(b.sub, [this.sub.o], this.sub.gate.gain, root < 28 ? 12 : 0, [0]);
      }
      if (b.reese.length) {
        const beat = 1 / (len * 2);
        const wow = this.level === 4 ? 2 : 1;
        this.reese.lev.gain.setValueAtTime(db(b.reeseDb), begin);
        bass(b.reese, this.reese.o, this.reese.gate.gain, 12, [-beat * wow, beat * wow, 0], (t, e) => {
          const p = this.reese.lp.frequency;
          p.setValueAtTime(b.cut * 1.9, t);
          p.setTargetAtTime(b.cut * 0.55, t + 0.02, Math.max(0.05, (e - t) * 0.4));
        });
      }
      for (const [s, dB] of b.booms) this.shot('boom', at(s), dB + MIX.boom, this.pitch(root < 28 ? root + 12 : root, BOOM_NOTE), 0, keep);
    } else for (const [s, dB] of b.booms) this.shot('boom', at(s), dB + MIX.boom, this.pitch((this.now().chord.root ?? 30) + b.shift, BOOM_NOTE), 0, keep);

    // the held chord
    if (b.chord && b.strike) {
      this.hold(this.pads, this.key(chordKey('pad', b.chord.pad)), t0 + b.from * d, b.fade, b.shift, db(b.pad), this.padLp);
      if (!b.choir) this.hold(this.choirs, null, begin, b.fade, 0, 0, this.padLp);
    }
    const last = this.pads[this.pads.length - 1];
    if (b.chord && last && !b.strike) {
      last.v.gain.gain.setTargetAtTime(db(b.pad), begin, 0.25);
      last.v.g = db(b.pad);
    }
    if (b.chord) this.padLp.frequency.setTargetAtTime(b.padLp, begin, this.level > 1 ? 0.07 : 0.6);
    if (b.chord && b.choir) {
      const c = this.choirs[this.choirs.length - 1];
      if (b.strike || !c) this.hold(this.choirs, this.key(chordKey(b.choir.kind, b.chord.pad)), begin, Math.max(0.25, b.fade), b.shift, db(b.choir.dB), this.desk.music);
      else c.v.gain.gain.setTargetAtTime(db(b.choir.dB), begin, 0.2);
    }

    // the tune, and things that ring
    for (const u of b.tunes) for (const [s, m, n] of u.notes) {
      if (s < b.from) continue;
      const midi = m + 12 * (u.oct ?? 0) + b.shift;
      const vel = 0.9 + this.rng() * 0.2;
      const v = this.sing(u.v, midi, at(s) + (u.v === 'bell' ? this.rng() * 0.006 : 0), db(u.dB) * vel * (s % 16 ? 0.88 : 1), u.pan ?? 0, n ? n * d : undefined);
      if (v && u.v === 'lead') keep(v);
    }
    if (b.arp && b.chord) for (let s = 0; s < b.steps; s += 3) {
      if (s < b.from) continue;
      const i = s / 3 + (this.pos % 2) * 2;
      this.sing('bell', b.chord.pad[[0, 2, 1, 3][i % 4]] + 24 + b.shift, at(s), db(b.arp) * (s % 6 ? 0.75 : 1), i % 2 ? 0.7 : -0.7);
    }
    for (const s of b.stabs) if (s >= b.from && b.chord) {
      const k = this.key(chordKey('stab', b.chord.pad));
      if (k) keep(desk.play(k, { t: at(s), g: db(b.stabDb), rate: 2 ** (b.shift / 12), pan: s % 4 ? 0.3 : -0.3, out: desk.music, wet: db(b.stabDb) * 0.5, room: desk.musicWet }));
    }
    for (let s = b.from; s < Math.min(b.steps, b.metal.length); s++) {
      const c = b.metal[s];
      if (c === '.') continue;
      const k = this.key(c === 'M' ? 'anvil:322' : 'anvil:430');
      if (k) keep(desk.play(k, { t: at(s), g: db(b.metalDb) * (c === 'M' ? 1.25 : 0.7 + this.rng() * 0.3), rate: 2 ** (b.shift / 12) * (0.985 + this.rng() * 0.03), pan: s % 2 ? 0.45 : -0.35, out: desk.music }));
    }
    for (const [s, dB] of b.crash) if (s >= b.from) this.shot('crash', at(s), dB + MIX.crash, 0.94 + this.rng() * 0.12, 0.15);
    if (b.swell > b.from) {
      const k = this.key('swell');
      const n = Math.min(k?.duration ?? 0, (b.swell - b.from) * d);
      if (k && n > 0.1) keep(desk.play(k, { t: at(b.swell) - n, off: k.duration - n, len: n, g: db(MIX.swell), out: desk.music, atk: 0.03, rel: 0.004 }));
    }
    if (b.riser) this.rise(at(b.from), at(b.steps - (b.swell && b.swell < b.steps ? b.steps - b.swell : 0)), b.riser, keep);
    const dust = { hub: -34, still: -35, walk: -37, fight: -41, arena: -44, boss: -46, dead: -32, off: -90 }[this.form];
    this.dustG.gain.setTargetAtTime(db(dust), begin, 0.4);
    const eighth = (60 / b.bpm) * 0.75;
    this.echo.a.delayTime.setTargetAtTime(eighth, begin, 0.02);
    this.echo.b.delayTime.setTargetAtTime(eighth, begin, 0.02);
  }
  private pitch(midi: number, base: number): number {
    return 2 ** ((midi - base) / 12);
  }
  private shot(key: string, t: number, dB: number, rate: number, wet: number, keep?: (v: Voice) => Voice): void {
    const b = this.key(key);
    if (!b) return;
    const v = this.desk.play(b, { t, g: db(dB), rate, out: this.desk.music, wet: wet ? db(dB) * wet : 0, room: this.desk.musicWet });
    keep?.(v);
  }
  /** One note of a tune-carrying instrument. */
  sing(v: VoiceName, midi: number, t: number, g: number, pan = 0, len?: number): Voice | null {
    const base = v === 'lead' ? LEAD_NOTE : v === 'pipe' ? PIPE_NOTE : midi > 75 ? 81 : 69;
    const b = this.key(v === 'bell' ? `bell:${base}` : v) ?? (v === 'bell' ? this.key('bell:81') : null);
    if (!b) return null;
    return this.desk.play(b, { t, g, pan, rate: this.pitch(midi, base === 69 && !this.stock.has('bell:69') ? 81 : base), out: v === 'bell' ? this.bell : this.desk.music, wet: v === 'bell' ? 0 : g * 0.4, room: this.desk.musicWet, len, rel: 0.09 });
  }
  private hold(list: Music['pads'], buf: AudioBuffer | null, t: number, fade: number, shift: number, g: number, out: AudioNode): void {
    for (const p of list.splice(0)) {
      const q = p.v.gain.gain;
      q.cancelScheduledValues(t);
      q.setTargetAtTime(0, t, fade / 2.5);
      p.v.src.stop(t + fade * 3 + 0.05);
      p.v.t1 = t + fade * 3;
      this.voices.push(p.v);
    }
    if (!buf) return;
    const v = this.desk.play(buf, { t, g: 0, rate: 2 ** (shift / 12), loop: true, out, off: this.rng() * 2.5 });
    v.gain.gain.setTargetAtTime(g, t, fade / 2.5);
    v.g = g;
    list.push({ v, t0: t, fade });
  }
  private rise(t: number, e: number, [a, z]: [number, number], keep: (v: Voice) => Voice): void {
    const b = this.key('noise');
    if (!b || e - t < 0.1) return;
    const c = this.desk.ctx;
    const f = slow(c.createBiquadFilter());
    f.type = 'bandpass';
    f.Q.value = 1.1;
    f.frequency.setValueAtTime(400 * 2 ** (a * 3.6), t);
    f.frequency.exponentialRampToValueAtTime(400 * 2 ** (z * 3.6), e);
    const g = c.createGain();
    g.gain.setValueAtTime(db(MIX.riser) * (0.15 + a * a) * 3, t);
    g.gain.linearRampToValueAtTime(db(MIX.riser) * (0.15 + z * z) * 3, e);
    f.connect(g).connect(this.desk.music);
    const v = keep(this.desk.play(b, { t, len: e - t, off: this.rng() * 1.2, out: f, atk: 0.01, rel: 0.006 }));
    const done = v.src.onended;
    v.src.onended = (ev) => {
      done?.call(v.src, ev);
      f.disconnect();
      g.disconnect();
    };
  }

  // ───────────── short, in tune, on the next 16th ─────────────

  /** A few notes of the chord that's playing, climbing. */
  chime(n: number, dB: number, gap = 1, oct = 2): void {
    const { chord, shift, t0, d, step } = this.now();
    const s = Math.ceil(step + 0.15);
    const pad = [...chord.pad].sort((a, b) => a - b);
    for (let i = 0; i < n; i++) {
      const m = pad[i % 4] + 12 * (oct + Math.floor(i / 4)) + shift;
      this.sing('bell', m, t0 + (s + i * gap) * d, db(dB) * (0.75 + (0.25 * i) / Math.max(1, n - 1)), n > 1 ? -0.4 + (0.8 * i) / (n - 1) : 0);
    }
  }
  /** Two low notes that don't get on. Said once. */
  warn(): void {
    const { chord, shift, t0, d, step } = this.now();
    const t = t0 + Math.ceil((step + 0.1) / 2) * 2 * d;
    this.sing('pipe', chord.root + 12 + shift, t, db(-17));
    this.sing('pipe', chord.root + 13 + shift, t + 0.02, db(-18));
  }
  /** Air opens and something lands, straight away, so a slow bar line never feels like lag. */
  react(): void {
    const { t0, d, step } = this.now();
    this.shot('crash', t0 + Math.ceil(step + 0.1) * d, MIX.crash - 5, 1.06, 0.15);
    this.padLp.frequency.setTargetAtTime(2600, this.desk.ctx.currentTime, 0.07);
  }
  stop(): void {
    this.stopped = true;
    const t = this.desk.ctx.currentTime;
    this.cut(t + 0.01);
    for (const list of [this.pads, this.choirs]) for (const p of list.splice(0)) p.v.stop(t + 0.01, 0.05);
    this.dust?.stop(t, 0.05);
    for (const o of [this.sub.o, ...this.reese.o]) o.stop(t + 0.1);
  }
}
