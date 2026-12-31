/**
 * What's on the car stereo. Ten pieces cut from one tune, so the whole night is one song: the tune falls a third (the same
 * "kin, kon" as the speed chime), climbs, and stops on the second note of the scale, unfinished. Only the sunrise lets it land.
 * Notes are MIDI numbers, times are beats from the start of the bar.
 */
import type { Rng } from '../core/rng';
import type { InstrumentId } from './synth';

export interface Channel {
  i: InstrumentId; gain: number; pan?: number;
  /** Amount to the shared room and to the tape echo. */
  room?: number; echo?: number;
  /** Low-pass and high-pass, Hz. */
  cut?: number; hp?: number;
  /** Steps back for the kick. */
  pump?: boolean;
  /** Sways left and right: [Hz, depth]. */
  sway?: [number, number];
  /** Overrides the instrument's fade in and out. */
  attack?: number; release?: number;
}
/** `glide`: starts this many semitones off and slides in over this many seconds. */
export interface Hit { ch: string; n: number; t: number; d: number; v: number; glide?: [number, number] }
export interface Bar { n: number; i: number; of: number; sec: string; rng: Rng; /** 0 driving, 1 racing someone (or the engine's on in the garage), 2 and 3 their later rounds. */ heat: number; /** 0 at nine in the evening, 1 at sunrise. */ night: number }
export interface Track {
  id: TrackId; bpm: number; beats: number;
  /** How late every other sixteenth comes, in beats. */
  swing: number;
  /** Seconds of human slop. */
  loose: number;
  /** MIDI of the home note, around middle C. The chimes and stings use it. */
  home: number;
  /** How far pumped channels drop on a kick. */
  duck: number;
  gain: number;
  channels: Record<string, Channel>;
  sections: [name: string, bars: number][];
  /** Section it goes back to after the last. */
  back: number;
  /** Section it jumps to when a race starts. */
  hot?: number;
  /** Or, for a fight in rounds: which sections [first, last] go round and round while waiting, in round one, in round two… */
  spans?: [number, number][];
  bar(b: Bar): Hit[];
  /** Notes that belong in this bar, as pitch classes. For the listening tests. */
  chord(b: Pick<Bar, 'sec' | 'i'>): number[][];
  /** Rubato: how much faster (>1) this bar goes. */
  push?(b: Pick<Bar, 'sec' | 'i' | 'of'>): number;
}
export type TrackId = 'title' | 'bay' | 'inner' | 'coast' | 'pass' | 'boss1' | 'boss2' | 'boss3' | 'park' | 'dawn';

// ───────────────────────── the tune ─────────────────────────

type Phrase = [offset: number, beat: number, length: number][];
/** Semitones above home. Kin… kon… up, and hang. */
const CALL: Phrase = [[7, 0, 1.4], [4, 1.5, 1.4], [2, 3, 0.45], [4, 3.5, 0.45], [7, 4, 0.9], [2, 5, 2.8]];
const ANSWER: Phrase = [[9, 0, 1.4], [7, 1.5, 1.4], [4, 3, 0.45], [7, 3.5, 0.45], [4, 4, 0.9], [2, 5, 2.8]];
/** The end of the answer, let go home. */
const HOME: Phrase = [[9, 0, 1.4], [7, 1.5, 1.4], [4, 3, 0.45], [2, 3.5, 0.45], [4, 4, 0.9], [2, 5, 0.9], [0, 6, 2]];

/** The same thought said other ways: leaning in from above; only the chime, twice; the answer starting from below. */
const CALL_B: Phrase = [[9, 0, 0.4], [7, 0.5, 0.9], [4, 1.5, 1.4], [2, 3, 0.45], [4, 3.5, 0.45], [7, 4, 0.45], [9, 4.5, 0.45], [2, 5, 2.8]];
const CALL_C: Phrase = [[7, 0, 0.9], [4, 1, 1.6], [7, 4, 0.9], [4, 5, 1.6]];
const ANSWER_B: Phrase = [[4, 0, 0.45], [7, 0.5, 0.45], [9, 1, 1.9], [7, 3, 0.45], [4, 3.5, 0.45], [7, 4, 0.9], [2, 5, 2.8]];
/** Which way round `n` it's said, first half or second. */
const say = (n: number, second: boolean): Phrase => (second ? [ANSWER, ANSWER, ANSWER_B, ANSWER_B] : [CALL, CALL_B, CALL_C, CALL])[((n % 4) + 4) % 4]!;

/** One bar's worth of a phrase that's `bars` into itself. `slow` stretches it. */
function sing(ch: string, p: Phrase, home: number, bar: number, beats: number, v: number, slow = 1): Hit[] {
  return p.filter(([, t]) => Math.floor((t * slow) / beats) === bar).map(([o, t, d], k) => ({ ch, n: home + o, t: t * slow - bar * beats, d: d * slow, v: v * (t % 2 === 0 ? 1 : 0.86) * (k ? 1 : 1.04) }));
}

/** 'X..x..o.' : X hard, x normal, o soft, sixteenths unless `div` says otherwise. */
function beat(ch: string, pattern: string, v = 1, n = 0, div = 4): Hit[] {
  const out: Hit[] = [];
  for (let k = 0; k < pattern.length; k++) { const c = pattern[k]!, a = c === 'X' ? 1 : c === 'x' ? 0.78 : c === 'o' ? 0.42 : 0; if (a) out.push({ ch, n, t: k / div, d: 0.25, v: a * v }); }
  return out;
}
const block = (ch: string, notes: number[], t: number, d: number, v: number, strum = 0): Hit[] => notes.map((n, k) => ({ ch, n, t: t + k * strum, d, v: v * (0.9 + 0.1 * (k / notes.length)) }));
const pcs = (...l: number[][]): number[][] => l.map((c) => [...new Set(c.map((n) => ((n % 12) + 12) % 12))]);

interface Chord { b: number; v: number[] }
/** In the last act strings start to show behind whatever's playing, like the sky does. */
const glow = (v: number[], d: number, night: number): Hit[] => { const o = open(v), a = Math.min(1, (night - 0.6) * 3.2); return a <= 0 ? [] : [{ ch: 'glow', n: o[1]! + 12, t: 0, d, v: 0.75 * a }, { ch: 'glow', n: o[3]! + 12, t: 0, d, v: 0.6 * a }]; };
/** For anything that sustains: neighbours a semitone apart turn into a wide seventh. */
const open = (v: number[]): number[] => { const o = [...v]; for (let k = 1; k < v.length; k++) if (v[k]! - v[k - 1]! === 1) o[k] = v[k]! - 12; return o.sort((a, b) => a - b); };

// ───────────────────────── title and garage: B minor, 72, alone ─────────────────────────

const TITLE: Chord[] = [{ b: 47, v: [57, 61, 62, 66] }, { b: 43, v: [57, 59, 62, 66] }, { b: 40, v: [55, 59, 62, 66] }, { b: 42, v: [52, 57, 59, 61] }, { b: 47, v: [57, 61, 62, 66] }, { b: 43, v: [54, 59, 62, 69] }, { b: 45, v: [55, 59, 62, 66] }, { b: 38, v: [54, 57, 61, 64] }];
const title: Track = {
  id: 'title', bpm: 72, beats: 4, swing: 0.045, loose: 0.012, home: 62, duck: 0.2, gain: 1.15,
  channels: {
    ep: { i: 'ep', gain: 0.373, room: 0.35, cut: 3200, sway: [0.9, 0.35] }, tune: { i: 'flute', gain: 0.254, room: 0.6, echo: 0.35, cut: 5200 }, pad: { i: 'choir', gain: 0.129, room: 0.5, pump: true }, bass: { i: 'fretless', gain: 0.915, cut: 1600 }, bell: { i: 'bell', gain: 0.362, room: 0.7, echo: 0.5, pan: 0.35 },
    kick: { i: 'kickdry', gain: 0.463, cut: 3000 }, snare: { i: 'brush', gain: 0.708, room: 0.2 }, rim: { i: 'rim', gain: 0.799, room: 0.3, pan: -0.2 }, hat: { i: 'hat', gain: 0.835, pan: 0.25, cut: 7000 }, tape: { i: 'tape', gain: 0.005 },
  },
  sections: [['alone', 8], ['tune', 8], ['tune2', 8], ['rest', 4]], back: 1,
  chord: ({ i }) => { const c = TITLE[i % 8]!; return pcs([c.b, ...c.v, ...(i % 8 === 3 ? [54] : [])]); },
  bar({ sec, i, of, rng, heat }) {
    const c = TITLE[i % 8]!, out: Hit[] = [], k = i % 8;
    if (!(i % 4)) out.push({ ch: 'tape', n: 0, t: 0, d: 16, v: 1 });
    // Left hand low, then the chord broken open slowly, never quite the same way.
    out.push({ ch: 'ep', n: c.b, t: 0, d: 3.8, v: 0.55 });
    const roll = rng.pick([[0, 1, 2, 3], [1, 0, 3, 2], [0, 2, 1, 3]]);
    roll.forEach((v, j) => out.push({ ch: 'ep', n: c.v[v]!, t: 0.5 + j * 0.5 + (j > 1 ? 0.5 : 0), d: 3.2 - j * 0.5, v: 0.4 + 0.08 * j }));
    if (rng.chance(0.4)) out.push({ ch: 'ep', n: c.v[rng.int(1, 2)]! + 12, t: 3.5, d: 0.8, v: 0.24 });
    if (sec !== 'alone' || heat) { out.push(...block('pad', open(c.v).slice(k % 4 === 0 ? 0 : 1), 0, 3.9, 0.7)); }
    if (sec === 'tune' || sec === 'tune2') {
      const second = k >= 4, p = say((sec === 'tune2' ? 1 : 0) + (second ? 1 : 0), k % 4 >= 2);
      out.push(...sing('tune', p, 62 + (sec === 'tune2' && second ? 12 : 0), k % 2, 4, sec === 'tune2' && second ? 0.6 : 0.85));
    }
    if (sec === 'tune2' && k % 2) out.push({ ch: 'bell', n: c.v[3]! + 12, t: 2.5, d: 1, v: 0.5 }, { ch: 'bell', n: c.v[2]! + 12, t: 3, d: 1, v: 0.35 });
    if (sec === 'alone' && k === 3 && !heat) out.push({ ch: 'bell', n: 69, t: 2, d: 1, v: 0.5 }, { ch: 'bell', n: 66, t: 3, d: 1, v: 0.45 });
    if (sec !== 'alone' || heat) out.push({ ch: 'bass', n: c.b < 40 ? c.b : c.b - 12, t: 0, d: 2.3, v: 0.7 }, { ch: 'bass', n: c.b, t: 2.75, d: 1, v: 0.45, glide: [-2, 0.12] });
    if (heat) { out.push(...beat('kick', rng.chance(0.3) ? 'X......o..x.....' : 'X.........x....o', 0.9), ...beat('snare', '....x.......x...', 0.9), ...beat('rim', '....x.......x..o', 0.8), ...beat('hat', 'x.o.x.o.x.o.x.oo', 0.8)); if (i === of - 1) out.push(...beat('snare', '..............oo', 0.7)); }
    return out;
  },
};

// ───────────────────────── Bayshore: deep house, A flat, 122 ─────────────────────────

const BAY: Chord[] = [{ b: 37, v: [53, 56, 60, 63] }, { b: 36, v: [55, 58, 60, 63] }, { b: 41, v: [56, 60, 63, 67] }, { b: 34, v: [56, 60, 61, 65] }];
const BAY_SUS: Chord = { b: 39, v: [56, 58, 61, 65] };
const BAY_AIR: Chord[] = [{ b: 34, v: [56, 60, 61, 65] }, { b: 36, v: [55, 58, 60, 63] }, { b: 37, v: [53, 56, 60, 63] }, { b: 39, v: [53, 56, 58, 61] }];
const bay: Track = {
  id: 'bay', bpm: 122, beats: 4, swing: 0.05, loose: 0.004, home: 68, duck: 0.62, gain: 1,
  channels: {
    kick: { i: 'kick', gain: 0.351 }, clap: { i: 'clap', gain: 0.534, room: 0.22 }, hat: { i: 'hat', gain: 0.811, pan: 0.2, cut: 9000 }, open: { i: 'open', gain: 0.362, pan: 0.1, cut: 9500 }, shaker: { i: 'shaker', gain: 0.324, pan: -0.35 }, rim: { i: 'rim', gain: 0.954, room: 0.35, echo: 0.25, pan: 0.4 }, ride: { i: 'ride', gain: 0.406, pan: -0.25, cut: 8000 }, conga: { i: 'tom', gain: 0.277, pan: -0.3, room: 0.2, hp: 130 }, crash: { i: 'crash', gain: 0.349, room: 0.3 }, riser: { i: 'riser', gain: 0.206 },
    bass: { i: 'round', gain: 0.214, pump: true, cut: 2200 }, stab: { i: 'organ', gain: 0.192, room: 0.3, echo: 0.3, pump: true, cut: 2600, hp: 160 }, ep: { i: 'ep', gain: 0.37, room: 0.35, pump: true, sway: [0.7, 0.4], cut: 3400 }, pad: { i: 'pad', gain: 0.126, room: 0.4, pump: true }, ooh: { i: 'choir', gain: 0.157, room: 0.5, pump: true, hp: 260 },
    glow: { i: 'strings', gain: 0.224, room: 0.6, hp: 280, attack: 0.9, release: 0.7 },
    tune: { i: 'vibes', gain: 0.28, room: 0.45, echo: 0.45 }, high: { i: 'pluck', gain: 0.212, room: 0.35, echo: 0.4, pan: 0.25, pump: true },
  },
  sections: [['in', 4], ['groove', 12], ['tune', 16], ['air', 8], ['full', 16], ['out', 8]], back: 1, hot: 4,
  chord: ({ sec, i }) => { const c = (sec === 'air' ? BAY_AIR : BAY)[i % 4]!; return sec !== 'air' && i % 4 === 3 ? pcs([c.b, ...c.v], [BAY_SUS.b, ...BAY_SUS.v]) : pcs([c.b, ...c.v]); },
  bar({ sec, i, of, rng, heat, night }) {
    const k = i % 4, air = sec === 'air', c = (air ? BAY_AIR : BAY)[k]!, turn = k === 3 && !air, out: Hit[] = [], last = i === of - 1, late = air && i >= 4;
    const drums = !air || late, full = sec === 'full' || heat > 0;
    if (drums) out.push(...beat('kick', last ? 'X...x...x...x.oo' : 'X...x...x...x...'));
    if (sec !== 'in' && !air) out.push(...beat('clap', '....x.......x...', 1), ...beat('open', '..x...x...x...x.', 0.85));
    out.push(...beat('hat', air ? 'o...o...o...o...' : 'o.ooo.oxo.ooo.ox', 0.9), ...beat('shaker', 'x.oxo.xox.oxo.xo', drums ? 0.9 : 0.5));
    if (sec !== 'in') out.push(...beat('rim', i % 2 ? '...o......x..o..' : '......x....o....', 0.8));
    if (full) out.push(...beat('ride', 'x.o.x.o.x.o.x.o.', 0.7), ...beat('conga', i % 2 ? '..o..x....o..x.x' : '..o..x..o....x..', 0.8, i % 2 ? 2 : 3));
    if (!i && sec !== 'in') out.push({ ch: 'crash', n: 0, t: 0, d: 4, v: 0.7 });
    if (i === of - 2 && (air || heat)) out.push({ ch: 'riser', n: 0, t: 1.9, d: 6, v: 1 });
    // The bass talks in the gaps the kick leaves, and leans into the next chord.
    if (sec !== 'in' || i >= 2) {
      const r = c.b, line: [number, number, number, number][] = air ? [[0, 3.6, 0, 0.7]] : i % 2 ? [[0.5, 0.4, 0, 0.9], [1.25, 0.2, 0, 0.55], [1.75, 0.5, 12, 0.7], [2.5, 0.7, 0, 0.9], [3.5, 0.35, 7, 0.6]] : [[0.5, 0.65, 0, 0.95], [1.5, 0.35, 0, 0.7], [2.25, 0.2, 7, 0.5], [2.5, 0.5, 12, 0.75], [3.25, 0.5, 0, 0.8]];
      for (const [t, d, o, v] of line) { const b = turn && t >= 2 ? BAY_SUS.b : r; out.push({ ch: 'bass', n: b + (o === 7 && k === 0 && t > 3 ? 7 : o), t, d, v }); }
      if (heat && !air) out.push({ ch: 'bass', n: (turn ? BAY_SUS.b : r) + 12, t: 3.75, d: 0.2, v: 0.6 });
    }
    // Chords: stabs off the beat over a long pad.
    if (sec !== 'in') {
      const hits: [number, number][] = air ? [] : i % 2 ? [[0.75, 0.8], [2.25, 0.6], [3.5, 0.9]] : [[0, 0.7], [1.5, 0.95], [2.75, 0.75]];
      for (const [t, v] of hits) out.push(...block('stab', (turn && t >= 2 ? BAY_SUS : c).v, t, 0.28, v * (sec === 'tune' ? 0.75 : 1)));
    }
    if (turn) out.push(...block('pad', open(c.v), 0, 1.95, 0.8), ...block('pad', BAY_SUS.v, 2, 1.95, 0.8)); else out.push(...block('pad', open(c.v), 0, 3.9, sec === 'in' ? 0.7 : 0.85));
    if (air || sec === 'full') { const o = open(c.v); out.push({ ch: 'ooh', n: o[3]! + 12, t: 0, d: 3.8, v: 0.7 }, { ch: 'ooh', n: o[1]! + 12, t: 0, d: 3.8, v: 0.5 }); }
    if (sec === 'tune' || sec === 'full' || sec === 'out') {
      const half = i % 8 >= 4 && sec !== 'out';
      if (sec !== 'out' || i < 4) out.push(...sing('tune', say(i >> 2, k >= 2), 68, k % 2, 4, half ? 0.7 : 0.85));
      if (half) out.push(...sing('ep', say(i >> 2, k >= 2), 56, k % 2, 4, 0.55));
      if (k === 1 || k === 3) for (const [t, o] of (k === 1 ? [[2.5, 3], [3, 2], [3.25, 1]] : [[1.75, 0], [2, 1], [2.25, 3]]) as [number, number][]) out.push({ ch: 'ep', n: (turn && t >= 2 ? BAY_SUS : c).v[o]! + 12, t, d: 0.6, v: 0.5 });
    }
    if (air) out.push(...[0, 1, 2, 3].map((q): Hit => ({ ch: 'ep', n: open(c.v)[(q + i) % 4]! + (q > 1 ? 12 : 0), t: 0.5 + q * 0.75, d: 1.4, v: 0.55 })));
    out.push(...glow(turn ? BAY_SUS.v : c.v, 3.9, night));
    if (heat) for (let q = 0; q < 16; q += 1) if (q % 4 !== 0) out.push({ ch: 'high', n: (turn && q >= 8 ? BAY_SUS : c).v[[0, 2, 1, 3, 2][q % 5]!]! + 12, t: q / 4, d: 0.2, v: 0.35 + 0.35 * (q % 3 === 0 ? 1 : 0) + 0.1 * rng.next() });
    return out;
  },
};

// ───────────────────────── Inner loop: jungle with the windows down, A minor, 166 ─────────────────────────

const INNER: Chord[] = [{ b: 33, v: [60, 64, 67, 71] }, { b: 29, v: [57, 60, 64, 67] }, { b: 38, v: [57, 60, 64, 65] }, { b: 31, v: [57, 60, 65, 69] }];
/** Two-bar breaks: kick, snare, ghost, ride. */
const BREAKS: [string, string, string, string][] = [
  ['X.x.......xx....', '....X.......X...', '.......o.o.....o', 'x.o.x.o.x.o.x.o.'],
  ['X.x.......x.....', '....X.......X..x', '.......o.o....o.', 'x.o.x.o.x.o.x.o.'],
  ['X.x.......x...x.', '....X.....X..X..', '.o.....o........', 'x.o.x.o.x.o.x.o.'],
  ['X..x..x...x.....', '....X.......X...', '......oo.o.o...o', 'x.o.x.o.x.o.x.o.'],
];
const inner: Track = {
  id: 'inner', bpm: 166, beats: 4, swing: 0.03, loose: 0.003, home: 72, duck: 0.35, gain: 1,
  channels: {
    kick: { i: 'kickbreak', gain: 0.226 }, snare: { i: 'snarebreak', gain: 0.392, room: 0.12 }, ghost: { i: 'ghost', gain: 0.684, room: 0.15 }, ride: { i: 'ride', gain: 0.269, pan: 0.15, cut: 7500 }, hat: { i: 'hat', gain: 0.699, pan: -0.2, cut: 8500 }, crash: { i: 'crash', gain: 0.337, room: 0.3 }, riser: { i: 'riser', gain: 0.206 },
    sub: { i: 'sub', gain: 0.182 }, reese: { i: 'reese', gain: 0.123, cut: 700, pump: true }, pad: { i: 'pad', gain: 0.128, room: 0.45, pump: true, cut: 2600 }, ooh: { i: 'choir', gain: 0.188, room: 0.6, hp: 280, pump: true },
    glow: { i: 'strings', gain: 0.193, room: 0.6, hp: 280, attack: 0.9, release: 0.7 },
    tune: { i: 'vibes', gain: 0.222, room: 0.5, echo: 0.5 }, ep: { i: 'ep', gain: 0.165, room: 0.4, echo: 0.3, sway: [1.3, 0.4], cut: 3200 }, high: { i: 'pluck', gain: 0.265, room: 0.35, echo: 0.35, pan: -0.25 },
  },
  sections: [['in', 4], ['drop', 16], ['tune', 16], ['air', 8], ['dark', 16], ['tune', 16]], back: 1, hot: 1,
  chord: ({ i }) => { const c = INNER[(i >> 1) % 4]!; return pcs([c.b, ...c.v]); },
  bar({ sec, i, of, rng, heat, night }) {
    const q = (i >> 1) % 4, half = i % 2, c = INNER[q]!, out: Hit[] = [], air = sec === 'air', dark = sec === 'dark', last = i === of - 1;
    if (!half) { out.push(...block('pad', open(c.v), 0, 7.8, air ? 0.95 : 0.75)); if (air || sec === 'tune') out.push({ ch: 'ooh', n: [71, 72, 69, 69][q]!, t: 0, d: 7.6, v: 0.7 }); }
    // The break: cut up differently every bar, always a snare where your foot wants one.
    const drums = !air && (sec !== 'in' || i >= 2);
    if (drums) {
      const P = BREAKS[last ? 3 : i % 4 === 3 ? rng.pick([1, 2]) : rng.pick([0, 0, 1, 3])]!;
      out.push(...beat('kick', P[0]), ...beat('ghost', P[2], 0.85), ...beat('ride', heat || dark ? 'x.x.x.x.x.x.x.x.' : P[3], 0.8));
      if (i % 8 === 7) { out.push(...beat('snare', '....X.......', 1)); const roll = rng.pick([[12, 13, 14, 15], [10, 12, 13, 14, 14.5, 15, 15.5], [11, 12.5, 14, 15]]); roll.forEach((s, k) => out.push({ ch: 'snare', n: k % 4, t: s / 4, d: 0.2, v: 0.4 + (0.5 * (k + 1)) / roll.length })); }
      else out.push(...beat('snare', P[1], 1, i % 4));
      if (heat) out.push(...beat('hat', '.x.x.x.x.x.x.x.x', 0.7));
    } else if (sec === 'in') out.push(...beat('ride', 'x.o.x.o.x.o.x.o.', 0.5 + i * 0.12), ...beat('hat', '..o...o...o...o.', 1));
    else out.push(...beat('hat', 'o..o..o...o..o..', 0.7), ...(last ? beat('snare', '........o.oxoxxX', 0.8) : []));
    if (!i && sec !== 'in') out.push({ ch: 'crash', n: 0, t: 0, d: 4, v: air ? 0.45 : 0.75 });
    if (i === of - 2 && (sec === 'in' || air)) out.push({ ch: 'riser', n: 0, t: 0, d: 8, v: 1 });
    // Long, low and late.
    if (sec === 'in') { if (!half) out.push({ ch: 'sub', n: c.b, t: 0, d: 5, v: 0.75 }); } else {
      const r = c.b + (c.b < 31 ? 12 : 0), line: [number, number, number, number, number?][] = air ? (half ? [] : [[0, 6, 0, 0.6]]) : half ? [[0.5, 1, 0, 0.9], [2.5, 0.4, 7, 0.7], [3, 0.9, 0, 0.85, 7]] : [[0, 1.4, 0, 1], [1.5, 0.9, 0, 0.75], [2.75, 1, 12, 0.6, -5]];
      for (const [t, d, o, v, g] of line) out.push({ ch: 'sub', n: r + o, t, d, v, ...(g !== undefined && { glide: [g, 0.09] as [number, number] }) });
      if (dark && !half) out.push({ ch: 'reese', n: r + 12, t: 0, d: 7.7, v: 0.9 }); else if (heat && !air && !half) out.push({ ch: 'reese', n: r + 12, t: 0, d: 7.7, v: 0.6 });
    }
    // The tune at half speed, floating over the top.
    if (sec === 'tune' || air) { const p = say((i >> 3) + (sec === 'tune' ? 0 : 1), i % 8 >= 4); out.push(...sing('tune', p, 72, i % 4, 4, air ? 0.7 : 0.85, 2)); }
    if (sec === 'drop' || dark || sec === 'tune') { const chop: [number, number][] = dark ? (half ? [[1.75, 0.5]] : [[0.75, 0.7], [2.25, 0.5]]) : half ? [[0.75, 0.6], [1.5, 0.75], [3.25, 0.5]] : [[0, 0.75], [2.5, 0.6]]; for (const [t, v] of chop) out.push(...block('ep', c.v, t, dark ? 0.3 : 0.6, v, 0.01)); }
    if (!half) out.push(...glow(c.v, 7.8, night));
    if (heat || sec === 'dark') for (let k = 0; k < 8; k++) out.push({ ch: 'high', n: c.v[[0, 1, 2, 3, 2, 1][(k + i * 2) % 6]!]! + 12, t: k / 2, d: 0.3, v: (heat ? 0.6 : 0.35) * (k % 3 ? 0.7 : 1) });
    return out;
  },
};

// ───────────────────────── Shiokaze coast: city pop, D, 102 ─────────────────────────

const VERSE: Chord[] = [{ b: 43, v: [59, 62, 66, 69] }, { b: 42, v: [58, 62, 64, 69] }, { b: 47, v: [57, 61, 62, 66] }, { b: 45, v: [55, 59, 60, 64] }];
const D13: Chord = { b: 38, v: [54, 59, 60, 64] };
const CHORUS: Chord[] = [{ b: 43, v: [57, 59, 62, 66] }, { b: 45, v: [55, 59, 61, 66] }, { b: 42, v: [57, 61, 64, 69] }, { b: 47, v: [57, 61, 62, 66] }, { b: 40, v: [55, 59, 62, 66] }, { b: 45, v: [55, 59, 62, 66] }, { b: 38, v: [54, 57, 61, 64] }, { b: 38, v: [54, 57, 60, 64] }];
/** A line for the strings that moves while everyone else holds. */
const STRINGS = [[74, 73], [73, 71], [69, 71], [73, 69], [71, 74], [74, 71], [73, 69], [72, 69]];
const coast: Track = {
  id: 'coast', bpm: 102, beats: 4, swing: 0.028, loose: 0.007, home: 62, duck: 0.15, gain: 1,
  channels: {
    kick: { i: 'kickdry', gain: 0.459 }, snare: { i: 'snare', gain: 0.407, room: 0.25 }, hat: { i: 'hat', gain: 0.567, pan: 0.25, cut: 9000 }, open: { i: 'open', gain: 0.418, pan: 0.25, cut: 9000 }, tamb: { i: 'tamb', gain: 0.478, pan: -0.35 }, tom: { i: 'tom', gain: 0.269, room: 0.3 }, crash: { i: 'crash', gain: 0.315, room: 0.3 }, clap: { i: 'clap', gain: 0.618, room: 0.3 },
    bass: { i: 'fretless', gain: 0.434, cut: 2400 }, ep: { i: 'ep', gain: 0.22, room: 0.25, sway: [3.2, 0.32], cut: 3800 }, chop: { i: 'chop', gain: 0.318, pan: 0.45, room: 0.15, hp: 300 }, line: { i: 'guitar', gain: 0.421, pan: 0.3, room: 0.3, echo: 0.25 },
    glow: { i: 'strings', gain: 0.204, room: 0.6, hp: 280, attack: 0.9, release: 0.7 },
    strings: { i: 'strings', gain: 0.257, room: 0.45, hp: 220 }, brass: { i: 'brass', gain: 0.199, room: 0.3, pan: -0.2, cut: 4200 }, tune: { i: 'flute', gain: 0.231, room: 0.35, echo: 0.3 }, bell: { i: 'bell', gain: 0.211, room: 0.4, echo: 0.3, pan: -0.3 },
  },
  sections: [['in', 4], ['verse', 8], ['chorus', 8], ['verse2', 8], ['chorus2', 16], ['break', 4]], back: 1, hot: 4,
  chord: ({ sec, i }) => { if (sec.startsWith('chorus')) { const c = CHORUS[i % 8]!; return pcs([c.b, ...c.v]); } const c = VERSE[i % 4]!; return i % 4 === 3 ? pcs([c.b, ...c.v], [D13.b, ...D13.v]) : pcs([c.b, ...c.v]); },
  bar({ sec, i, of, rng, heat, night }) {
    const big = sec.startsWith('chorus'), k = i % 4, c = big ? CHORUS[i % 8]! : VERSE[k]!, split = !big && k === 3, out: Hit[] = [], last = i === of - 1, second = sec.endsWith('2'), brk = sec === 'break';
    const at = (t: number): Chord => (split && t >= 2 ? D13 : c), nextB = big ? CHORUS[(i + 1) % 8]!.b : VERSE[(k + 1) % 4]!.b;
    // Band.
    if (sec !== 'in' || i >= 2) out.push(...beat('kick', brk ? 'X.........x.....' : k % 2 ? 'X......x..x....o' : 'X......x..x.....', 0.95));
    if (last) { out.push(...beat('snare', '....X....o..xoxX', 0.95), ...beat('tom', '.........x......', 0.8, 3), ...beat('tom', '..........x.....', 0.8, 2), ...beat('tom', '...........x....', 0.8, 1)); } else if (sec !== 'in') out.push(...beat('snare', '....X.......X...'), ...beat('snare', '.......o.o.....o', 0.32));
    out.push(...beat('hat', 'x.oxx.oxx.oxx.ox', 0.9)); if (big || heat) out.push(...beat('tamb', '..x...x...x...x.', 0.9), ...beat('clap', '....x.......x...', 0.9)); if (!last && k % 2) out.push(...beat('open', '..............x.', 0.8));
    if (!i && sec !== 'in') out.push({ ch: 'crash', n: 0, t: 0, d: 4, v: 0.75 });
    // Fretless: root, a push, up the octave, and a walk to wherever we're going next.
    const low = (n: number): number => (n > 45 ? n - 12 : n), r = low(c.b), r2 = low(at(2).b), to = low(nextB), step = to === r2 ? 5 : Math.sign(r2 - to), walk = to + step;
    if (sec === 'in' && i < 2) out.push({ ch: 'bass', n: r, t: 0, d: 3.5, v: 0.75, glide: [-3, 0.16] });
    else {
      out.push({ ch: 'bass', n: r, t: 0, d: 1.1, v: 1, ...(i % 4 === 0 && { glide: [-2, 0.09] as [number, number] }) }, { ch: 'bass', n: r + 12, t: 1.5, d: 0.35, v: 0.7 }, { ch: 'bass', n: r, t: 1.75, d: 0.5, v: 0.8 }, { ch: 'bass', n: r2 + (split || c.b === 42 ? 0 : 7), t: 2.5, d: 0.55, v: 0.85, glide: [2, 0.05] });
      if (k % 2) out.push({ ch: 'bass', n: r2 + 12, t: 3.25, d: 0.2, v: 0.6 }); else out.push({ ch: 'bass', n: r2, t: 3, d: 0.4, v: 0.7 });
      out.push({ ch: 'bass', n: walk, t: 3.5, d: 0.45, v: 0.75 });
    }
    // Electric piano: pushes the bar line, answers itself.
    const comp: [number, number, number][] = k % 2 ? [[0, 1.2, 0.8], [1.5, 0.3, 0.6], [2.25, 0.9, 0.75], [3.5, 0.4, 0.55]] : [[0, 1.6, 0.85], [2, 0.25, 0.5], [2.75, 1, 0.75]];
    for (const [t, d, v] of comp) out.push(...block('ep', at(t).v, t, d, v * 0.85, 0.012));
    if (!brk && (sec !== 'in' || i >= 2)) for (let s = 0; s < 16; s++) { const a = 'x.ox.xo.x.ox.xox'[s]; if (a === '.') continue; const ch = at(s / 4).v; out.push(...block('chop', [ch[1]! + 12, ch[2]! + 12], s / 4, 0.1, a === 'x' ? 0.75 : 0.35)); }
    if (big) {
      const h = i % 8, p = say(i >> 2, h % 4 >= 2); out.push(...sing('tune', p, 74, h % 2, 4, 0.85)); if (second && i >= 8) out.push(...sing('bell', p, 74, h % 2, 4, 0.7));
      const [a, b] = STRINGS[h] as [number, number]; out.push({ ch: 'strings', n: a, t: 0, d: 1.95, v: 0.8 }, { ch: 'strings', n: b, t: 2, d: 1.95, v: 0.8 }, { ch: 'strings', n: c.v[0]!, t: 0, d: 3.9, v: 0.55 });
      if (second || heat) out.push(...block('brass', c.v.slice(1), 1.5, 0.22, 0.75), ...(h % 2 ? block('brass', c.v.slice(1), 3.25, 0.4, 0.9) : []));
    } else if (sec !== 'in') {
      // A guitar that only talks when there's room.
      const L = ({ 1: [[2.5, 3], [2.75, 2], [3, 3]], 3: [[0.5, 3], [1, 2], [1.5, 1], [1.75, 2]] } as Record<number, [number, number][]>)[k];
      for (const [t, v] of L ?? []) out.push({ ch: 'line', n: at(t).v[v]! + 12, t, d: 0.4, v: 0.8 });
      if (second && k < 2) out.push(...sing('bell', CALL, 74, k, 4, 0.55).filter((h) => k === 0 && h.t < 3));
      if (second) out.push({ ch: 'strings', n: c.v[3]! + (c.v[3]! < 68 ? 12 : 0), t: 0, d: split ? 1.9 : 3.8, v: 0.45 });
    } else if (i < 2) out.push({ ch: 'line', n: 81, t: 0.5, d: 1.2, v: 0.6 }, { ch: 'line', n: i ? 76 : 78, t: 1.5, d: 1.4, v: 0.6 });
    if (!big) out.push(...glow(c.v, split ? 1.9 : 3.8, night));
    if (heat && rng.chance(0.5) && !last) out.push(...beat('kick', '..............x.', 0.7));
    return out;
  },
};

// ───────────────────────── Kirimi pass: trance on the way up, eurobeat when it's a race, F sharp minor, 154 ─────────────────────────

const PASS: Chord[] = [{ b: 42, v: [57, 61, 64, 66] }, { b: 38, v: [57, 61, 64, 66] }, { b: 45, v: [57, 61, 64, 68] }, { b: 40, v: [56, 59, 64, 66] }];
const RUSH: Chord[] = [{ b: 38, v: [57, 61, 64, 66] }, { b: 40, v: [56, 59, 64, 66] }, { b: 37, v: [56, 59, 61, 64] }, { b: 42, v: [57, 61, 64, 66] }, { b: 38, v: [57, 61, 64, 66] }, { b: 40, v: [56, 59, 64, 66] }, { b: 45, v: [57, 61, 64, 69] }, { b: 40, v: [57, 59, 64, 66] }];
const pass: Track = {
  id: 'pass', bpm: 154, beats: 4, swing: 0, loose: 0.003, home: 69, duck: 0.55, gain: 1,
  channels: {
    kick: { i: 'kickhard', gain: 0.238 }, snare: { i: 'snare', gain: 0.369, room: 0.22 }, clap: { i: 'clap', gain: 0.535, room: 0.25 }, hat: { i: 'hat', gain: 0.617, pan: 0.2, cut: 9000 }, open: { i: 'open', gain: 0.265, cut: 9000 }, crash: { i: 'crash', gain: 0.312, room: 0.3 }, tom: { i: 'tom', gain: 0.201, room: 0.25 }, riser: { i: 'riser', gain: 0.231 },
    bass: { i: 'saws', gain: 0.187, pump: true }, sub: { i: 'sub', gain: 0.156, pump: true }, arp: { i: 'pluck', gain: 0.227, room: 0.35, echo: 0.4, pump: true, sway: [0.4, 0.5] }, pad: { i: 'pad', gain: 0.131, room: 0.4, pump: true }, glow: { i: 'strings', gain: 0.217, room: 0.6, hp: 280, attack: 0.9, release: 0.7 }, strings: { i: 'strings', gain: 0.186, room: 0.4, pump: true, hp: 250 },
    lead: { i: 'lead', gain: 0.473, room: 0.3, echo: 0.3, cut: 6500 }, tune: { i: 'flute', gain: 0.25, room: 0.5, echo: 0.45 }, brass: { i: 'brass', gain: 0.202, room: 0.25, cut: 4500 }, bell: { i: 'bell', gain: 0.169, room: 0.5, echo: 0.4, pan: 0.3 },
  },
  sections: [['mist', 4], ['climb', 16], ['tune', 16], ['air', 8], ['lift', 16]], back: 1, hot: 2,
  chord: ({ sec, i }) => { const up = sec === 'lift' ? 3 : 0, race = sec === 'tune' || sec === 'lift', c = race ? RUSH[i % 8]! : PASS[(i >> 0) % 4]!; return pcs([c.b, ...c.v].map((n) => n + up)); },
  bar({ sec, i, of, rng, heat, night }) {
    const race = sec === 'tune' || sec === 'lift', c = race ? RUSH[i % 8]! : PASS[i % 4]!, up = sec === 'lift' ? 3 : 0, air = sec === 'air' || sec === 'mist', out: Hit[] = [], last = i === of - 1, hot = heat > 0;
    const drums = !air || (hot && (i >= 4 || sec === 'mist'));
    if (drums) {
      if (hot) out.push(...beat('kick', 'X...X...X...X...'), ...beat('snare', last ? '....X...xoxxXxXX' : '....X.......X...'), ...beat('clap', '....x.......x...'), ...beat('open', '..x...x...x...x.'), ...beat('hat', 'o.oxo.oxo.oxo.ox', 0.9));
      else out.push(...beat('kick', i % 2 ? 'X......x..x.....' : 'X.........x.....', 0.9), ...beat('snare', '........x.......', 0.85), ...beat('hat', 'x.o.x.oox.o.x.oo', 0.9), ...beat('open', '......x.......x.', 0.6));
      if (last) for (const [q, t] of [[12, 3], [13, 3], [14, 2], [15, 1]] as const) out.push({ ch: 'tom', n: t, t: q / 4, d: 0.3, v: 0.75 });
    } else out.push(...beat('hat', '..o...o...o...o.', 0.8));
    if (!i && sec !== 'mist') out.push({ ch: 'crash', n: 0, t: 0, d: 4, v: 0.75 });
    if (i === of - 4 && air) out.push({ ch: 'riser', n: 0, t: 0, d: 8, v: 0.5 }); if (i === of - 2) out.push({ ch: 'riser', n: 0, t: 0.3, d: 8, v: hot ? 1 : 0.6 });
    // Bass: long underneath when you're alone, a gallop when you're not.
    const r = c.b + up;
    if (hot && drums) for (let q = 0; q < 4; q++) { out.push({ ch: 'bass', n: r, t: q + 0.25, d: 0.2, v: 0.7 }, { ch: 'bass', n: r + 12, t: q + 0.5, d: 0.22, v: 0.95 }, { ch: 'bass', n: q === 3 && i % 2 ? r + 7 : r, t: q + 0.75, d: 0.2, v: 0.75 }); }
    else if (sec === 'mist') out.push({ ch: 'sub', n: r, t: 0, d: 3.6, v: 0.6 }); else out.push({ ch: 'sub', n: r, t: 0, d: 2.4, v: 0.85 }, { ch: 'sub', n: r, t: 2.5, d: 0.8, v: 0.7 }, { ch: 'sub', n: r + 7, t: 3.5, d: 0.4, v: 0.55 });
    out.push(...block('pad', c.v.map((n) => n + up), 0, 3.85, air ? 0.95 : 0.7));
    if (!race) out.push(...glow(c.v, 3.8, night));
    // Water running: sixteenths that take three beats to come round, so they never sit still.
    const order = [0, 2, 1, 3, 2, 4], notes = [...c.v, c.v[0]! + 12];
    for (let q = 0; q < 16; q++) { if (!hot && !race && q % 2 && !rng.chance(0.35)) continue; out.push({ ch: 'arp', n: notes[order[(q + i * 16) % 6]!]! + 12 + up, t: q / 4, d: 0.22, v: (q % 3 ? 0.45 : 0.8) * (sec === 'mist' ? 0.6 + i * 0.1 : 1) }); }
    if (race) {
      const p = say(i >> 2, i % 4 >= 2);
      if (hot) { out.push(...sing('lead', p, 69 + up, i % 2, 4, 0.9)); if (i % 4 === 3) [71, 73, 76, 78].forEach((n, k) => out.push({ ch: 'lead', n: n + up, t: 3 + k / 4, d: 0.22, v: 0.6 })); out.push(...block('brass', c.v.slice(1).map((n) => n + up), 0, 0.22, 0.9), ...block('brass', c.v.slice(1).map((n) => n + up), 0.75, 0.18, 0.75), ...(i % 2 ? block('brass', c.v.slice(1).map((n) => n + up), 2.5, 0.35, 0.8) : [])); }
      else out.push(...sing('tune', p, 69 + up, i % 2, 4, 0.8));
      if (i >= 8) out.push({ ch: 'strings', n: c.v[3]! + 12 + up, t: 0, d: 3.8, v: 0.8 }, { ch: 'strings', n: c.v[1]! + 12 + up, t: 0, d: 3.8, v: 0.55 });
    } else if (sec === 'air' && i >= 4) out.push(...sing('bell', say(0, i % 4 >= 2), 69, i % 2, 4, 0.75));
    else if (sec === 'climb' && i >= 8) out.push(...sing(hot ? 'bell' : 'tune', say((i >> 2) - 2, i % 4 >= 2), 69, i % 2, 4, 0.7));
    return out;
  },
};

// ───────────────────────── Three people you don't get past easily: G minor, A minor, B minor ─────────────────────────

/** Written in B minor, like the title. Each act is a tone higher than the last, so the third one is where the evening began, and a third below sunrise. */
const HUNT: Chord[] = [{ b: 35, v: [54, 57, 62, 64] }, { b: 31, v: [54, 57, 59, 62] }, { b: 40, v: [55, 59, 62, 64] }, { b: 33, v: [55, 59, 61, 64] }];
const CHASE: Chord[] = [{ b: 31, v: [54, 57, 59, 62] }, { b: 33, v: [57, 61, 64, 69] }, { b: 30, v: [57, 62, 64, 66] }, { b: 35, v: [54, 57, 62, 66] }, { b: 40, v: [55, 59, 62, 66] }, { b: 33, v: [57, 61, 64, 69] }, { b: 35, v: [54, 57, 62, 66] }, { b: 33, v: [57, 59, 64, 69] }];
/** The last round stands on one note, the one that leans on sunrise's door. */
const DOOR: Chord[] = [{ b: 33, v: [54, 57, 59, 62] }, { b: 33, v: [57, 61, 64, 69] }, { b: 33, v: [57, 61, 64, 66] }, { b: 33, v: [54, 57, 62, 66] }, { b: 33, v: [55, 59, 62, 64] }, { b: 33, v: [54, 57, 59, 62] }, { b: 33, v: [57, 62, 64, 69] }, { b: 33, v: [55, 57, 61, 64] }];
/** The tune run together until it's an engine: five notes against four. */
const RIFF = [7, 4, 2, 4, 9];
/** Drums of a hillside festival: [pattern, drum]. */
const TAIKO: [string, number][][] = [[['X.....x...X.....', 3], ['...x........x.x.', 2], ['.........o.....o', 1]], [['X.....x...X..x..', 3], ['...x....x.......', 2], ['..............xx', 1]]];
const beaten = (which: number, v: number): Hit[] => TAIKO[which % 2]!.flatMap(([p, n]) => beat('tom', p, v, n));

const FIGHT: Record<1 | 2 | 3, Pick<Track, 'id' | 'bpm' | 'swing' | 'loose' | 'duck' | 'channels'>> = {
  // The taxi: big-city, brass and organ, never in a hurry.
  1: { id: 'boss1', bpm: 134, swing: 0.045, loose: 0.004, duck: 0.5, channels: {
    kick: { i: 'kick', gain: 0.27 }, clap: { i: 'clap', gain: 0.383, room: 0.25 }, snare: { i: 'snare', gain: 0.9, room: 0.2 }, hat: { i: 'hat', gain: 0.483, pan: 0.2, cut: 9000 }, open: { i: 'open', gain: 0.348, cut: 9000 }, tom: { i: 'tom', gain: 0.472, room: 0.25 }, crash: { i: 'crash', gain: 0.309, room: 0.3 }, riser: { i: 'riser', gain: 0.276 },
    bass: { i: 'round', gain: 0.245, pump: true, cut: 2200 }, reese: { i: 'reese', gain: 0.121, cut: 600, pump: true }, stab: { i: 'organ', gain: 0.19, room: 0.25, echo: 0.2, pump: true, cut: 2800, hp: 170 }, riff: { i: 'pluck', gain: 0.288, room: 0.3, echo: 0.35, pump: true, sway: [0.4, 0.4] }, pad: { i: 'pad', gain: 0.152, room: 0.4, pump: true },
    tune: { i: 'brass', gain: 0.367, room: 0.35, echo: 0.2, cut: 4200 }, high: { i: 'vibes', gain: 0.206, room: 0.45, echo: 0.4 }, chime: { i: 'bell', gain: 0.202, room: 0.6, echo: 0.5 },
  } },
  // The gatekeeper: drums, breath, and a lot of dark between the trees.
  2: { id: 'boss2', bpm: 150, swing: 0, loose: 0.006, duck: 0.3, channels: {
    kick: { i: 'kickhard', gain: 0.239 }, snare: { i: 'snare', gain: 0.414, room: 0.3 }, tom: { i: 'tom', gain: 0.238, room: 0.35 }, hat: { i: 'hat', gain: 0.542, pan: 0.25, cut: 9000 }, open: { i: 'open', gain: 0.305, cut: 9000 }, crash: { i: 'crash', gain: 0.304, room: 0.4 }, riser: { i: 'riser', gain: 0.275 },
    bass: { i: 'saws', gain: 0.225, pump: true, cut: 1800 }, reese: { i: 'reese', gain: 0.123, cut: 600, pump: true }, riff: { i: 'pluck', gain: 0.274, room: 0.4, echo: 0.4, pump: true, sway: [0.3, 0.5] }, pad: { i: 'choir', gain: 0.137, room: 0.55 }, strings: { i: 'strings', gain: 0.207, room: 0.45, hp: 240, attack: 0.12 },
    tune: { i: 'flute', gain: 0.202, room: 0.5, echo: 0.35 }, high: { i: 'lead', gain: 0.445, room: 0.35, echo: 0.3, cut: 5600 }, chime: { i: 'bell', gain: 0.193, room: 0.7, echo: 0.5 },
  } },
  // The one who used to be home by morning: everything the night has played so far, at exactly twice the speed of the sunrise.
  3: { id: 'boss3', bpm: 168, swing: 0, loose: 0.003, duck: 0.4, channels: {
    kick: { i: 'kickbreak', gain: 0.239 }, four: { i: 'kickhard', gain: 0.171 }, snare: { i: 'snarebreak', gain: 0.357, room: 0.15 }, ghost: { i: 'ghost', gain: 0.682, room: 0.15 }, hat: { i: 'hat', gain: 0.444, pan: -0.2, cut: 9000 }, open: { i: 'open', gain: 0.284, cut: 9000 }, tom: { i: 'tom', gain: 0.199, room: 0.3 }, crash: { i: 'crash', gain: 0.298, room: 0.4 }, riser: { i: 'riser', gain: 0.295 },
    bass: { i: 'sub', gain: 0.208, pump: true }, reese: { i: 'reese', gain: 0.106, cut: 700, pump: true }, riff: { i: 'piano', gain: 0.237, room: 0.35, echo: 0.2, pan: 0.15 }, pad: { i: 'choir', gain: 0.129, room: 0.55, pump: true }, strings: { i: 'strings', gain: 0.196, room: 0.45, hp: 240, attack: 0.08 },
    tune: { i: 'lead', gain: 0.451, room: 0.35, echo: 0.3, cut: 6000 }, high: { i: 'strings', gain: 0.351, room: 0.5, hp: 300, attack: 0.06 }, chime: { i: 'bell', gain: 0.184, room: 0.7, echo: 0.5 },
  } },
};
function fight(act: 1 | 2 | 3): Track {
  const up = (act - 3) * 2, home = 62 + up, shift = (c: Chord): Chord => { const b = c.b + up; return { b: b < 29 ? b + 12 : b, v: c.v.map((n) => n + up) }; }, hunt = HUNT.map(shift), chase = CHASE.map(shift), door = DOOR.map(shift);
  const of_ = (sec: string, i: number): Chord => (sec === 'last' ? door[i % 8]! : sec === 'tune' || sec === 'two' ? chase[i % 8]! : sec === 'gap' ? [chase[4]!, chase[4]!, door[6]!, door[7]!][i % 4]! : hunt[i % 4]!);
  return {
    ...FIGHT[act], beats: 4, home: act === 3 ? home : home + 12, gain: act === 3 ? 0.86 : 0.92,
    sections: [['wait', 8], ['one', 16], ['gap', 4], ['tune', 16], ['two', 16], ['gap', 4], ...(act === 3 ? [['last', 16] as [string, number]] : [])], back: 0,
    // Waiting for you to flash; round one; round two; and one of them has a third.
    spans: [[0, 0], [1, 3], [4, 5], ...(act === 3 ? [[6, 6] as [number, number]] : [])],
    chord: ({ sec, i }) => { const c = of_(sec, i); return pcs([c.b, ...c.v]); },
    bar({ sec, i, of, rng }) {
      const c = of_(sec, i), out: Hit[] = [], wait = sec === 'wait', gap = sec === 'gap', two = sec === 'two', last = sec === 'last', full = two || last, end = i === of - 1, h2 = i % 2, drums = !wait && !gap, T = FIGHT[act].channels;
      const O = open(c.v);
      if (!i && !wait) out.push({ ch: 'crash', n: 0, t: 0, d: 4, v: gap ? 0.5 : 0.85 });
      if (gap && i === 1) out.push({ ch: 'riser', n: 0, t: 0, d: 12, v: 1 }); if (drums && i === of - 2) out.push({ ch: 'riser', n: 0, t: 0, d: 8, v: 0.55 });

      // ── drums
      if (wait) out.push(...beat('kick', 'X..o............', 0.75), ...beat('hat', i >= 4 ? 'o.o.x.o.o.o.x.o.' : '....o.......o...', 0.8), ...(act > 1 && i % 4 === 3 ? beat('tom', '..........x.x.xx', 0.55, 3) : []));
      else if (gap) { out.push(...beat('kick', i < 2 ? 'X...............' : 'X.......X.......', 0.9), ...beat('snare', i === 3 ? 'o.o.x.x.xxxxXXXX' : i === 2 ? '....o.......o...' : '', 0.8)); if (act > 1) out.push(...beaten(i, 0.55 + i * 0.1)); }
      else if (act === 1) {
        out.push(...beat('kick', end ? 'X...X...X..XX.X.' : 'X...X...X...X...'), ...beat('clap', '....X.......X...'), ...beat('open', '..x...x...x...x.', 0.85), ...beat('hat', full ? 'xoxoxoxoxoxoxoxo' : 'o.oxo.oxo.oxo.ox', 0.9), ...beat('snare', end ? '.......oxoxxXxXX' : h2 ? '.......o.o.....o' : '.........o......', 0.7));
        out.push(...beat('tom', full ? '..o..x..o..x..x.' : '......x....o....', 0.75, 2 + h2));
      } else if (act === 2) {
        out.push(...beaten(i, full ? 0.75 : 1));
        if (full) out.push(...beat('kick', 'X...X...X...X...'), ...beat('snare', end ? '....X...xoxxXxXX' : '....X.......X...'), ...beat('open', '..x...x...x...x.', 0.9), ...beat('hat', 'o.oxo.oxo.oxo.ox', 0.9));
        else out.push(...beat('kick', h2 ? 'X.....X...x.....' : 'X.........x..x..'), ...beat('snare', end ? '........X.xoxxXX' : '........X......o'), ...beat('hat', 'x.oox.oox.oox.oo', 0.85));
      } else {
        const P = BREAKS[end ? 3 : i % 4 === 3 ? rng.pick([1, 2]) : rng.pick([0, 0, 1, 3])]!;
        out.push(...beat('kick', P[0], full ? 0.75 : 1), ...beat('ghost', P[2], 0.85), ...beat('snare', end ? '....X...xoxxXxXX' : P[1], 1, i % 4), ...beat('hat', full ? 'x.x.x.x.x.x.x.x.' : 'x.o.x.o.x.o.x.o.', 0.9));
        if (full) out.push(...beat('four', 'X...X...X...X...'), ...beat('open', '..x...x...x...x.', last ? 1 : 0.8)); if (last && i >= 8) out.push(...beaten(i, 0.6));
      }

      // ── underneath
      const r = c.b;
      if (wait) { if (!h2) out.push({ ch: 'reese', n: hunt[0]!.b + 12, t: 0, d: 7.8, v: 0.6 + 0.04 * i }); out.push({ ch: 'bass', n: hunt[0]!.b, t: 0, d: 2.6, v: 0.7 }, ...(h2 ? [{ ch: 'bass', n: hunt[0]!.b + (i % 4 === 3 ? -2 : 3), t: 3, d: 0.9, v: 0.6 }] : [])); }
      else if (gap) out.push({ ch: 'bass', n: r, t: 0, d: 3.7, v: 0.8 });
      else if (act === 1) for (const [t, d, o, v] of (h2 ? [[0.5, 0.3, 0, 0.9], [0.75, 0.2, 0, 0.6], [1.5, 0.4, 12, 0.8], [2.5, 0.3, 0, 0.9], [2.75, 0.2, 12, 0.6], [3.5, 0.4, 7, 0.8]] : [[0.25, 0.2, 0, 0.6], [0.5, 0.4, 0, 0.95], [1.5, 0.3, 0, 0.75], [1.75, 0.2, 12, 0.6], [2.5, 0.6, 0, 0.9], [3.25, 0.2, 0, 0.6], [3.5, 0.4, 12, 0.8]]) as [number, number, number, number][]) out.push({ ch: 'bass', n: r + o, t, d, v });
      else if (act === 2) { if (full) for (let q = 0; q < 4; q++) out.push({ ch: 'bass', n: r, t: q + 0.25, d: 0.2, v: 0.7 }, { ch: 'bass', n: r + 12, t: q + 0.5, d: 0.22, v: 0.95 }, { ch: 'bass', n: r, t: q + 0.75, d: 0.2, v: 0.75 }); else out.push({ ch: 'bass', n: r, t: 0, d: 1.3, v: 0.95 }, { ch: 'bass', n: r, t: 1.5, d: 0.8, v: 0.75 }, { ch: 'bass', n: r + 12, t: 2.5, d: 0.4, v: 0.7 }, { ch: 'bass', n: r + (i % 4 === 2 ? 0 : 7), t: 3, d: 0.8, v: 0.75 }); }
      else for (const [t, d, o, v] of (h2 ? [[0.5, 0.9, 0, 0.9], [1.75, 0.4, 0, 0.7], [2.5, 0.4, 7, 0.75], [3, 0.8, 0, 0.9]] : [[0, 1.3, 0, 1], [1.5, 0.8, 0, 0.8], [2.75, 0.9, last ? 0 : 12, 0.65]]) as [number, number, number, number][]) out.push({ ch: 'bass', n: r + o, t, d, v });
      if (drums && !h2 && (full || i >= 8)) out.push({ ch: 'reese', n: r > 36 ? r : r + 12, t: 0, d: r !== of_(sec, i + 1).b ? 3.8 : 7.6, v: full ? 0.85 : 0.6 });

      // ── the tune as a machine. It starts far away.
      const loud = wait ? 0.3 + i * 0.05 : gap ? 0.5 + i * 0.1 : full ? 0.8 : 0.7, base = home + 12;
      for (let q = 0; q < 16; q++) { if (wait && (q + i) % 2) continue; if (gap && q % 2) continue; const k = (q + i * 16) % RIFF.length; out.push({ ch: 'riff', n: base + RIFF[k]! - (act === 3 && q % 8 > 4 ? 12 : 0), t: q / 4, d: 0.22, v: loud * (k === 0 ? 1 : 0.62) }); }
      if (wait && i % 4 === 0) out.push({ ch: 'chime', n: base + 7, t: 0, d: 2, v: 0.7 }, { ch: 'chime', n: base + 4, t: 1.5, d: 2, v: 0.65 });

      // ── harmony
      out.push(...block('pad', O, 0, 3.85, wait ? 0.6 : gap ? 1 : 0.75));
      if (T.stab && !wait && !gap) for (const [t, v] of (h2 ? [[0.75, 0.8], [1.5, 0.6], [2.75, 0.95]] : [[0, 0.95], [0.75, 0.7], [2.25, 0.8], [3.5, 0.6]]) as [number, number][]) out.push(...block('stab', c.v, t, 0.24, v));
      if (T.strings && (full || gap || (sec === 'tune' && i >= 8))) out.push({ ch: 'strings', n: O[3]! + 12, t: 0, d: 3.8, v: 0.75 }, { ch: 'strings', n: O[1]! + 12, t: 0, d: 3.8, v: 0.55 }, ...(gap ? [{ ch: 'strings', n: O[0]!, t: 0, d: 3.8, v: 0.6 }] : []));

      // ── and the tune as itself, once you've earned it. In the last round it only ever asks.
      const p = last ? (i % 8 < 4 ? [CALL, CALL_B][(i >> 1) % 2]! : [ANSWER_B, CALL_C][(i >> 1) % 2]!) : say(i >> 2, i % 4 >= 2);
      if (sec === 'tune' || full || (sec === 'one' && i >= 8)) out.push(...sing('tune', p, base - (act === 1 && sec === 'one' ? 12 : 0), h2, 4, sec === 'one' ? 0.7 : 0.9));
      if (full && (i >= 8 || last)) out.push(...sing('high', p, base, h2, 4, 0.7));
      if (sec === 'tune' && act === 1) out.push(...sing('high', p, base, h2, 4, 0.6));
      return out;
    },
  };
}

// ───────────────────────── Parking area: a waltz on somebody's upright, G, about 96 ─────────────────────────

const WALTZ: Chord[] = [{ b: 48, v: [59, 62, 64] }, { b: 48, v: [57, 62, 66] }, { b: 47, v: [57, 62, 66] }, { b: 40, v: [59, 62, 67] }, { b: 45, v: [55, 60, 64] }, { b: 38, v: [55, 60, 64] }, { b: 43, v: [59, 62, 66] }, { b: 43, v: [57, 59, 62] }];
/** Second strain: a line that slides down a semitone at a time under a chord that doesn't. */
const WALTZ_B: Chord[] = [{ b: 52, v: [59, 64, 67] }, { b: 51, v: [57, 59, 66] }, { b: 50, v: [59, 64, 67] }, { b: 49, v: [57, 64, 67] }, { b: 48, v: [59, 64, 67] }, { b: 47, v: [59, 62, 67] }, { b: 45, v: [57, 60, 67] }, { b: 38, v: [57, 60, 66] }];
/** [MIDI, beat, length] bar by bar: the tune in three, then its other half. */
const TUNE_A: [number, number, number][][] = [[[74, 0, 2], [71, 2, 1]], [[69, 0, 0.9], [71, 1, 0.9], [74, 2, 0.9]], [[69, 0, 2.9]], [[71, 1, 0.9], [74, 2, 0.9]], [[76, 0, 2], [74, 2, 1]], [[71, 0, 0.9], [74, 1, 0.9], [79, 2, 0.9]], [[74, 0, 1.9], [71, 2, 0.9]], [[69, 0, 2.8]]];
const TUNE_B: [number, number, number][][] = [[[79, 0, 2], [78, 2, 1]], [[78, 0, 1.4], [76, 1.5, 0.45], [71, 2, 0.9]], [[76, 0, 2], [74, 2, 1]], [[76, 0, 1.4], [74, 1.5, 0.45], [69, 2, 0.9]], [[71, 0, 0.9], [74, 1, 0.9], [79, 2, 0.9]], [[81, 0, 0.9], [79, 1, 1.9]], [[76, 0, 0.9], [74, 1, 0.9], [72, 2, 0.9]], [[69, 0, 2.8]]];
const park: Track = {
  id: 'park', bpm: 96, beats: 3, swing: 0, loose: 0.014, home: 67, duck: 0, gain: 1.2,
  channels: { left: { i: 'piano', gain: 0.656, room: 0.35, pan: -0.15 }, right: { i: 'piano', gain: 0.752, room: 0.4, pan: 0.15 }, box: { i: 'bell', gain: 0.282, room: 0.6, echo: 0.25, pan: 0.35 }, strings: { i: 'strings', gain: 0.23, room: 0.55, cut: 3200, attack: 0.5, release: 0.5 }, bass: { i: 'fretless', gain: 0.446, cut: 900 }, tune: { i: 'flute', gain: 0.194, room: 0.6 } },
  sections: [['a', 8], ['a2', 8], ['b', 8], ['a3', 8], ['b2', 8], ['a4', 8], ['end', 4]], back: 1,
  chord: ({ sec, i }) => { if (sec === 'end') return pcs([[48, 59, 62, 64, 67], [48, 57, 60, 64, 67, 50, 55], [43, 59, 62, 66, 69], [43, 59, 62, 69]][i]!); const c = (sec[0] === 'b' ? WALTZ_B : WALTZ)[i % 8]!; return pcs([c.b, ...c.v]); },
  // Breathes in at the top of each four bars, out at the end.
  push: ({ sec, i, of }) => (sec === 'end' ? 0.86 - i * 0.06 : 1 + 0.05 * Math.sin(((i % 4) / 4) * Math.PI * 2) - (i === of - 1 ? 0.09 : i % 4 === 3 ? 0.03 : 0)),
  bar({ sec, i, rng }) {
    const out: Hit[] = [];
    if (sec === 'end') {
      const E: [number, number[], [number, number, number][]][] = [[48, [59, 64], [[74, 0, 2], [71, 2, 1]]], [50, [57, 60, 64], [[69, 0, 0.9], [71, 1, 0.4], [72, 1.5, 1]]], [43, [59, 62, 66], [[69, 0, 2.9]]], [43, [59, 62], [[81, 1.5, 1.4]]]];
      const [b, v, m] = E[i]!; out.push({ ch: 'left', n: b, t: 0, d: 2.9, v: 0.5 }, ...block('left', v, 1, 1.9, 0.32, 0.05)); for (const [n, t, d] of m) out.push({ ch: i === 3 ? 'box' : 'right', n, t, d, v: 0.6 }); return out;
    }
    const B = sec[0] === 'b', c = (B ? WALTZ_B : WALTZ)[i]!, big = sec === 'b2' || sec === 'a4', soft = sec === 'a' ? 0.8 : 1;
    out.push({ ch: 'left', n: c.b, t: 0, d: 2.8, v: 0.62 * soft });
    if (sec === 'a' || (sec === 'a3' && rng.chance(0.5))) c.v.forEach((n, k) => out.push({ ch: 'left', n, t: 1 + k * 0.5, d: 2 - k * 0.5, v: 0.36 + 0.03 * k })); // broken
    else { out.push(...block('left', c.v, 1, 0.75, 0.42 * soft, 0.012), ...block('left', c.v, 2, 0.7, 0.34 * soft, 0.012)); }
    const M = (B ? TUNE_B : TUNE_A)[i]!, sing2 = sec === 'a3';
    for (const [n, t, d] of M) { out.push({ ch: sing2 ? 'tune' : 'right', n, t, d, v: (sing2 ? 0.85 : 0.74) * soft * (t ? 0.88 : 1) }); if (big && !c.v.some((x) => Math.abs(x - n + 12) === 1)) out.push({ ch: 'right', n: n - 12, t: t + 0.01, d, v: 0.4 }); if (sing2 || (big && !B)) out.push({ ch: 'box', n: n + (n > 76 ? 0 : 12), t, d, v: 0.5 }); }
    // A little answer in the long bars.
    if (!B && (i === 2 || i === 7) && sec !== 'a') { const a = i === 2 ? [62, 66, 69] : [71, 74, 79]; a.forEach((n, k) => out.push({ ch: sing2 ? 'box' : 'right', n: n + (i === 2 ? 0 : 0), t: 1 + k * 0.5, d: 0.8, v: 0.34 })); }
    if (sec !== 'a' && sec !== 'a2') { out.push(...block('strings', c.v.slice(1), 0, 2.9, big ? 0.9 : 0.65)); if (big) out.push({ ch: 'bass', n: c.b < 40 ? c.b : c.b - 12, t: 0, d: 2.4, v: 0.7 }); }
    return out;
  },
};

// ───────────────────────── Sunrise: D, 84. The tune gets home ─────────────────────────

const DAWN: Chord[] = [{ b: 43, v: [59, 62, 66, 69] }, { b: 43, v: [57, 61, 64, 69] }, { b: 42, v: [57, 61, 64, 69] }, { b: 47, v: [57, 62, 64, 66] }, { b: 40, v: [55, 59, 62, 66] }, { b: 45, v: [55, 59, 62, 64] }, { b: 38, v: [57, 62, 64, 66] }, { b: 38, v: [57, 62, 64, 66] }];
/** Everything leaning on A, so that the next bar can only be morning. */
const RISE: Chord[] = [{ b: 45, v: [55, 59, 62, 64] }, { b: 45, v: [57, 59, 62, 66] }, { b: 45, v: [57, 62, 64, 69] }, { b: 45, v: [55, 57, 61, 64] }];
const dawn: Track = {
  id: 'dawn', bpm: 84, beats: 4, swing: 0, loose: 0.012, home: 62, duck: 0.12, gain: 1,
  channels: {
    piano: { i: 'piano', gain: 0.531, room: 0.4 }, low: { i: 'piano', gain: 0.664, room: 0.3, pan: -0.15 }, strings: { i: 'strings', gain: 0.243, room: 0.5, attack: 0.5, release: 0.6 }, high: { i: 'strings', gain: 0.291, room: 0.55, hp: 300, attack: 0.25 }, ooh: { i: 'choir', gain: 0.127, room: 0.6 }, tune: { i: 'flute', gain: 0.13, room: 0.55, echo: 0.2 }, bass: { i: 'fretless', gain: 0.441, cut: 1500 }, bell: { i: 'bell', gain: 0.33, room: 0.6, echo: 0.35, pan: 0.3 }, guitar: { i: 'guitar', gain: 0.557, pan: -0.35, room: 0.3 },
    kick: { i: 'kick', gain: 0.281 }, brush: { i: 'brush', gain: 0.535, room: 0.3 }, shaker: { i: 'shaker', gain: 0.405, pan: 0.3 }, crash: { i: 'crash', gain: 0.342, room: 0.5 },
  },
  // 'rise' is also the door the last fight comes in by: same beat, half as many of them.
  sections: [['light', 8], ['road', 8], ['rise', 4], ['sun', 16], ['still', 8]], back: 1,
  chord: ({ sec, i }) => { const c = sec === 'rise' ? RISE[i]! : DAWN[i % 8]!; return pcs([c.b, ...c.v]); },
  push: ({ sec, i, of }) => (sec === 'light' ? 0.93 + 0.01 * i : i === of - 1 ? 0.96 : 1),
  bar({ sec, i, of }) {
    if (sec === 'rise') {
      const c = RISE[i]!, out: Hit[] = [{ ch: 'low', n: c.b, t: 0, d: 3.9, v: 0.7 }, { ch: 'bass', n: c.b, t: 0, d: 3.8, v: 0.75 }];
      if (!i) out.push({ ch: 'crash', n: 0, t: 0, d: 4, v: 0.75 });
      for (let q = 0; q < 8; q++) out.push({ ch: 'low', n: c.v[[0, 1, 2, 3, 2, 3, 1, 2][q]!]! + (i > 1 && q > 3 ? 12 : 0), t: q / 2, d: 1.4, v: 0.34 + 0.05 * i });
      out.push(...block('strings', c.v.slice(0, 3), 0, 3.95, 0.7 + 0.1 * i), { ch: 'high', n: [76, 78, 81, 85][i]!, t: 0, d: 3.95, v: 0.55 + 0.12 * i }, { ch: 'ooh', n: c.v[2]!, t: 0, d: 3.9, v: 0.7 });
      out.push(...sing('piano', i < 2 ? CALL : ANSWER, 62, i % 2, 4, 0.8), ...sing('bell', i < 2 ? CALL : ANSWER, 74, i % 2, 4, 0.55));
      if (i > 1) out.push(...beat('shaker', 'o.x.o.x.o.x.o.x.', 0.7), ...beat('brush', i === 3 ? '........o.oxxxxX' : '....o.......o...', 0.8), ...beat('kick', 'X.......X.......', 0.7));
      return out;
    }
    const k = i % 8, c = DAWN[k]!, out: Hit[] = [], sun = sec === 'sun', still = sec === 'still', soft = sec === 'light' || still;
    out.push({ ch: 'low', n: c.b, t: 0, d: 3.8, v: soft ? 0.5 : 0.62 });
    const run = [0, 1, 2, 3, 2, 1]; (soft ? [0.5, 1, 1.5, 2.5, 3, 3.5] : [0.5, 1, 1.5, 2, 2.5, 3, 3.5]).forEach((t, q) => out.push({ ch: 'low', n: c.v[run[q % 6]!]!, t, d: 1.6, v: (soft ? 0.3 : 0.36) + 0.05 * Math.sin(q) }));
    // Call, answer, call, and this time home.
    const p = [CALL, ANSWER, sun && i >= 8 ? CALL_B : CALL, HOME][k >> 1]!;
    if (!still || k >= 4) { out.push(...sing('piano', p, sun ? 74 : 62, k % 2, 4, soft ? 0.7 : 0.85)); if (sun) out.push(...sing('piano', p, 62, k % 2, 4, 0.5), ...sing(i >= 8 ? 'high' : 'tune', p, 74, k % 2, 4, 0.9)); }
    if (sec !== 'light' || k >= 4) out.push(...block('strings', c.v.slice(0, 3), 0, 3.95, soft ? 0.6 : 0.85));
    if (sun) { out.push({ ch: 'ooh', n: c.v[3]!, t: 0, d: 3.9, v: 0.8 }, { ch: 'ooh', n: c.v[1]!, t: 0, d: 3.9, v: 0.6 }); if (k % 2) [2.5, 3, 3.5].forEach((t, q) => out.push({ ch: 'bell', n: c.v[(q + 1) % 4]! + 12, t, d: 1, v: 0.4 })); }
    if (!soft) {
      out.push({ ch: 'bass', n: c.b > 45 ? c.b - 12 : c.b, t: 0, d: 2.2, v: 0.85 }, { ch: 'bass', n: c.b > 45 ? c.b - 12 : c.b, t: 2.5, d: 1.3, v: 0.65 });
      out.push(...beat('kick', i % 2 ? 'X.......x.x.....' : 'X.......x.......', 0.9), ...beat('brush', i === of - 1 ? '....x.......xoxx' : '....x.......x..o'), ...beat('shaker', 'o.x.o.x.o.x.o.x.'));
      for (let q = 0; q < 8; q++) out.push({ ch: 'guitar', n: c.v[[1, 3, 2, 3, 1, 3, 2, 0][q]!]!, t: q / 2 + 0.25, d: 0.6, v: 0.5 });
      if (!i) out.push({ ch: 'crash', n: 0, t: 0, d: 4, v: 0.7 });
    }
    return out;
  },
};

export const TRACKS: Record<TrackId, Track> = { title, bay, inner, coast, pass, boss1: fight(1), boss2: fight(2), boss3: fight(3), park, dawn };
