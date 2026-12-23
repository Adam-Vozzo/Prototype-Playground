/**
 * The score, laid out on the land. Everything here is a function of x: a chord
 * for every hour, a tune with a note every few metres, and one part for each of
 * the thirteen moments, heard only on the land around its hour once it is found.
 *
 * Notes are digits into the hour's five-note scale. ' is an octave up, , down.
 * A dot is a rest, digits together are a chord. All neighbouring hours share at
 * least three of their five notes, so anything left ringing still fits.
 */
import { MOMENTS } from '../moments';
import { ROUND } from '../time';
import type { Inst } from './render';

const MAJOR = [0, 2, 4, 7, 9], MINOR = [0, 3, 5, 7, 10], OPEN = [0, 2, 5, 7, 10];

export interface Hour {
  /** Note "1", as a MIDI number. */
  tonic: number;
  scale: number[];
  /** Held underneath, low to high. */
  bed: [number, number, number, number];
  tune: string;
}
const H = (tonic: number, scale: number[], bed: [number, number, number, number], tune: string): Hour => ({ tonic, scale, bed, tune });

/** Hour h covers the hundred metres from half past to half past. 16 steps of 6.25 m; * marks what an empty land still plays. */
export const HOURS: Hour[] = [
  /*  0 D  */ H(50, OPEN, [38, 45, 57, 62], '1* . . . . . . . 4 . . . . . . .'),
  /*  1 Dm */ H(62, MINOR, [38, 45, 53, 60], '1 . . . . . 5,* . . . . . 4, . . .'),
  /*  2 Dm */ H(62, MINOR, [38, 45, 57, 65], '3* . . 2 . . 1 . . . 5, . . . . .'),
  /*  3 Bb */ H(58, MAJOR, [46, 53, 58, 62], '4,* . . 5, . . 1 . . . 2 . . . . .'),
  /*  4 Bb */ H(58, MAJOR, [46, 53, 60, 65], '4 . . 3 . . 2* . . . 1 . . . 2 .'),
  /*  5 F  */ H(65, MAJOR, [41, 48, 57, 67], '4, . 1 . 2 . 3* . . . 4 . 3 . . .'),
  /*  6 F  */ H(65, MAJOR, [41, 53, 60, 69], '4* . 5 . 3 . . 2 1* . . 2 . 5, . .'),
  /*  7 C  */ H(72, MAJOR, [48, 55, 60, 67], '3 . 4 . 5 . 4* 3 . . 2 . 1 . . .'),
  /*  8 C  */ H(72, MAJOR, [48, 55, 62, 67], '4* . 5 . 3 . . 2 1 . 2 3 . 2* . .'),
  /*  9 G  */ H(67, MAJOR, [43, 50, 59, 69], "1' . 5 . 4* . 3 . 4 . . 2 . . 3 ."),
  /* 10 G  */ H(67, MAJOR, [43, 55, 62, 69], "1* . 2 . 3 . 4 . 5 . 1' . . . 5* ."),
  /* 11 D  */ H(74, MAJOR, [50, 57, 62, 69], '4 . . 5 . . 3* . . . 2 . . . . .'),
  /* 12 D  */ H(74, MAJOR, [50, 57, 64, 66], "1'* . . . 4 . . . . . 3* . . . . ."),
  /* 13 A  */ H(69, MAJOR, [45, 52, 61, 71], "4 . 3 . . 5 . 4* . . 2 . 3 . . ."),
  /* 14 A  */ H(69, MAJOR, [45, 57, 64, 71], '4* . 5 . 3 . . 2 1 . . 2 . 5,* . .'),
  /* 15 F#m*/ H(66, MINOR, [42, 49, 57, 64], '3 . 2 . 3 . 4 . 5* . . 4 . 3 . .'),
  /* 16 Bm */ H(71, MINOR, [47, 54, 62, 66], '5 . 4 . 3* . . 4 . 2 . . 3 . . .'),
  /* 17 Bm */ H(71, MINOR, [47, 54, 57, 64], '4 . 5 . 3 . . 2* . 1 . 5, . . 2 .'),
  /* 18 G9 */ H(74, MAJOR, [43, 50, 57, 66], "4* . . 1' . . 2' . . 5 . . 4 . 3* ."),
  /* 19 Em */ H(64, MINOR, [40, 47, 59, 62], '5 . 4 . 3 . 2 . . . 1* . . 2 . .'),
  /* 20 Em */ H(64, MINOR, [40, 52, 57, 67], '3* . . 2 . . 3 . . 5, . . . . . .'),
  /* 21 Am */ H(57, MINOR, [45, 52, 57, 64], '4 . 5 . 3 . . 2* . . . 1 . . . .'),
  /* 22 F  */ H(60, MAJOR, [41, 48, 57, 64], '3* . . 4 . . 2 . . 3 . . 1 . . .'),
  /* 23 Dm */ H(62, MINOR, [38, 45, 53, 57], '1 . . . . . 5, . . . . . 4,* . . .'),
];
export const STEP = 6.25;
export const hourAt = (x: number): Hour => HOURS[((Math.round(x / 100) % 24) + 24) % 24];

/** A digit with octave marks to a MIDI number. */
export function pitch(token: string, h: Hour): number[] {
  const oct = (token.match(/'/g)?.length ?? 0) - (token.match(/,/g)?.length ?? 0);
  return [...token].filter((c) => c >= '1' && c <= '5').map((c) => h.tonic + h.scale[+c - 1] + oct * 12);
}

interface Line {
  inst: Inst;
  /** Steps between tokens (may be a fraction). */
  every: number;
  pat: string;
  gain: number;
  oct?: number;
  wet?: number;
}
/** What each moment gives back to its hour. The tokens count outwards from the hour line, so walking west plays them backwards. */
export const PARTS: Record<string, { bell: number; lines: Line[]; flourish: string; pace: number; lead: Inst }> = {
  midnight: { bell: 38, lead: 'choir', pace: 0.34, flourish: "1 4 1' 4' 1''", lines: [{ inst: 'gong', every: 8, pat: '1 4,', gain: 0.8, wet: 0.7 }, { inst: 'choir', every: 4, pat: '1 4 3 .', gain: 0.4, wet: 0.8 }] },
  voice: { bell: 50, lead: 'choir', pace: 0.4, flourish: "1 3 4 5 1' 4'", lines: [{ inst: 'choir', every: 3, pat: "1 4, 3 5,", gain: 0.55, wet: 0.8 }, { inst: 'horn', every: 8, pat: '1,, 4,,', gain: 0.5 }] },
  far: { bell: 58, lead: 'glass', pace: 0.17, flourish: "1' 4' 2'' 3'' 1''' 4''", lines: [{ inst: 'glass', every: 1, pat: "4' . 2'' . . 1' . 5' . 3'' . .", gain: 0.42, wet: 0.9 }, { inst: 'bow', every: 6, pat: "1 4 3' .", gain: 0.3, wet: 0.7 }] },
  sleeper: { bell: 53, lead: 'horn', pace: 0.36, flourish: "1, 4, 1 3 4 1'", lines: [{ inst: 'horn', every: 3, pat: '1,, 4,, . 1, 4,, .', gain: 0.75 }, { inst: 'felt', every: 1, pat: "1' . 3' . 2' . .", gain: 0.24, wet: 0.6 }] },
  orchard: { bell: 60, lead: 'kalimba', pace: 0.1, flourish: "1, 3, 4, 1 3 4 1' 3' 4' 1''", lines: [{ inst: 'kalimba', every: 0.5, pat: "1 4 3 4 5 4 3 2", gain: 0.5, oct: -1 }, { inst: 'kalimba', every: 2, pat: "1' . 4 5", gain: 0.45, wet: 0.5 }] },
  stair: { bell: 55, lead: 'harp', pace: 0.09, flourish: "1, 2, 3, 4, 5, 1 2 3 4 5 1' 2' 3' 4' 5' 1''", lines: [{ inst: 'harp', every: 0.5, pat: "1, 2, 3, 4, 5, 1 2 3 4 5 1' . 4 . 1' .", gain: 0.5, wet: 0.5 }, { inst: 'drop', every: 4, pat: "1 . 4 5", gain: 0.3, wet: 0.8 }] },
  dial: { bell: 62, lead: 'tube', pace: 0.5, flourish: "1 4 1' 3'", lines: [{ inst: 'wood', every: 1, pat: '1 1 1 1', gain: 0.2 }, { inst: 'tube', every: 2, pat: "1 . . 4, . 3 . .", gain: 0.5, wet: 0.6 }] },
  vase: { bell: 57, lead: 'glass', pace: 0.07, flourish: "5'' 2'' 4' 1'' 3' 5 2' 4 1' 3 1 1'", lines: [{ inst: 'glass', every: 0.5, pat: "5' 4' 2' 1' . . 4' . . 3' . . . 2' 5 .", gain: 0.36, wet: 0.6 }, { inst: 'felt', every: 4, pat: '1,, 4,, 5,, 4,,', gain: 0.45 }] },
  parts: { bell: 54, lead: 'box', pace: 0.14, flourish: "1 3 5 2 4 1' 3' 5' 1''", lines: [{ inst: 'box', every: 0.75, pat: '1 3 5 2 4', gain: 0.42 }, { inst: 'box', every: 1.25, pat: "4 2 1", gain: 0.36, oct: 1, wet: 0.5 }, { inst: 'pizz', every: 2, pat: '1,, 4,, 1,,', gain: 0.5 }] },
  well: { bell: 47, lead: 'drop', pace: 0.3, flourish: "5' 4' 3' 2' 1' 4 1", lines: [{ inst: 'drop', every: 1, pat: "1 . . 4 . 1' . . 3 .", gain: 0.5, wet: 0.95 }, { inst: 'horn', every: 6, pat: '1,, 4,,', gain: 0.6 }] },
  spire: { bell: 50, lead: 'bow', pace: 0.42, flourish: "1, 4, 1 3 4 1'", lines: [{ inst: 'bow', every: 3, pat: "1, 3, 4, 1 5, 4,", gain: 0.62, wet: 0.5 }, { inst: 'harp', every: 1, pat: "1,, 4,, 1, 3, 4, 3,", gain: 0.36 }] },
  crowd: { bell: 52, lead: 'pizz', pace: 0.1, flourish: "1 1 1 3 3 4 4 5 1' 1' 1'", lines: [{ inst: 'pizz', every: 0.5, pat: '1, 1, 4, 1, 3, 1, 4, 5,', gain: 0.6 }, { inst: 'choir', every: 4, pat: "13 24", gain: 0.36, wet: 0.7 }] },
  theatre: { bell: 53, lead: 'reed', pace: 0.2, flourish: "1 3 4 1' 4 1' 3' 4'", lines: [{ inst: 'pizz', every: 1, pat: '1,, . . 4,, . .', gain: 0.75 }, { inst: 'reed', every: 1, pat: ". 134 134 . 24 24", gain: 0.24 }, { inst: 'box', every: 0.5, pat: "3' . . 4' . 5' 4' . . 3' . . 2' . . 3' . 4' 1' . . . . .", gain: 0.34, wet: 0.5 }] },
};

export interface Note {
  x: number;
  midi: number;
  inst: Inst;
  gain: number;
  wet: number;
  /** Metres north (−) or south (+) of you, for its place in the stereo field. */
  side: number;
  /** The moment it belongs to, or '' for the tune. */
  of: string;
  /** Part of the little an empty land still plays. */
  bare: boolean;
  /** Left out when you run, so a run is not a gabble. */
  spare: boolean;
  /** Played at most this often. */
  last: number;
}

/** Metres either side of a moment's hour that its part covers. */
export const SPAN = 92;
export const away = (x: number, hour: number) => {
  const d = Math.abs(x - hour * 100);
  return Math.min(d, ROUND - d);
};

/** Every note in a day, west to east. */
export function layOut(): Note[] {
  const out: Note[] = [];
  const add = (x: number, midi: number, inst: Inst, gain: number, wet: number, of: string, bare = false, spare = false) => {
    const at = ((x % ROUND) + ROUND) % ROUND;
    out.push({ x: at, midi, inst, gain, wet, of, bare, spare, side: out.length % 2 ? 14 : -14, last: -9 });
  };
  HOURS.forEach((h, i) => {
    h.tune.split(' ').forEach((t, s) => {
      for (const m of pitch(t, h)) add(i * 100 - 50 + (s + 0.5) * STEP, m, 'felt', 0.62, 0.45, '', t.includes('*'));
    });
    // The ground note, once the land has a few voices.
    add(i * 100 - 47, h.bed[0], 'felt', 0.62, 0.3, 'bass');
    add(i * 100 + 3, h.bed[1], 'felt', 0.46, 0.3, 'bass');
    // A second voice above, for a land with most of its hours back.
    ["1' . 3' .", "4 . 2' .", "3' . 1' .", "5 . 4 ."][i % 4].split(' ').forEach((t, s) => {
      for (const m of pitch(t, h)) add(i * 100 - 50 + (s * 4 + 2.75) * STEP, m, 'choir', 0.26, 0.8, 'sky');
    });
    // And, late on, something quick between the places, so the last gaps in the day close.
    ["1, . 3, 4, . 1 . 4,", "1 . 4, 5, . 3, . 1,", "4, . 1 3 . 4 . 1", "1, 4, . 1 . 5, . 4,"][i % 4].split(' ').forEach((t, s) => {
      for (const m of pitch(t, h)) add(i * 100 - 50 + (s * 2 + 1.25) * STEP, m < 48 ? m + 12 : m > 72 ? m - 12 : m, i % 2 ? 'harp' : 'kalimba', 0.4, 0.5, 'gap');
    });
  });
  for (const m of MOMENTS) {
    for (const l of PARTS[m.id].lines) {
      const pat = l.pat.split(' '), n = Math.floor(SPAN / (l.every * STEP));
      for (let i = -n; i <= n; i++) {
        const t = pat[((i % pat.length) + pat.length) % pat.length], x = m.hour * 100 + (i + 0.02) * l.every * STEP;
        for (const p of pitch(t, hourAt((x + ROUND) % ROUND))) add(x, p + (l.oct ?? 0) * 12, l.inst, l.gain, l.wet ?? 0.35, m.id, false, l.every < 1 && i % 2 !== 0);
      }
    }
  }
  return out.sort((a, b) => a.x - b.x);
}
