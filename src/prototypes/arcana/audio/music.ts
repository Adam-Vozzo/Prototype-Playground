/** Notes, scales and the gentle, open voicings every tonal layer shares. */
import type { SoundscapeRecipe } from '../contracts';
import { pick } from './dsp';

type ScaleName = NonNullable<SoundscapeRecipe['scale']>;

const SCALES: Record<ScaleName, number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  pentatonic: [0, 2, 4, 7, 9],
  whole: [0, 2, 4, 6, 8, 10],
};
/** Notes that melodies may land on: the scale without its sharpest clashes. */
const SWEET: Record<ScaleName, number[]> = {
  major: [0, 2, 4, 7, 9],
  minor: [0, 3, 5, 7, 10],
  dorian: [0, 2, 3, 7, 9],
  lydian: [0, 2, 4, 6, 7, 11],
  phrygian: [0, 1, 5, 7, 8],
  mixolydian: [0, 2, 4, 7, 10],
  pentatonic: [0, 2, 4, 7, 9],
  whole: [0, 2, 4, 6, 8, 10],
};
/** Colour tones that can float over a held root and fifth, low to high. */
const COLOURS: Record<ScaleName, number[]> = {
  major: [16, 14, 19, 21, 23, 26],
  minor: [15, 14, 19, 22, 17, 27],
  dorian: [15, 14, 21, 19, 22, 26],
  lydian: [16, 18, 14, 19, 23, 26],
  phrygian: [15, 13, 19, 20, 17, 24],
  mixolydian: [16, 14, 22, 19, 17, 26],
  pentatonic: [16, 14, 19, 21, 24, 26],
  whole: [16, 14, 18, 20, 22, 26],
};

export const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

export function parseNote(name: string): number {
  const m = /^([A-Ga-g])([#b♯♭]?)(-?\d)?$/.exec(name.trim());
  if (!m) return 50;
  const base = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[m[1]!.toLowerCase()]!;
  const acc = m[2] === '#' || m[2] === '♯' ? 1 : m[2] ? -1 : 0;
  return base + acc + 12 * (Number(m[3] ?? 3) + 1);
}

export class Key {
  /** Root pitch class. */
  readonly pc: number;
  readonly scale: ScaleName;
  constructor(root = 'D3', scale: ScaleName = 'dorian') {
    this.pc = ((parseNote(root) % 12) + 12) % 12;
    this.scale = scale in SCALES ? scale : 'dorian';
  }
  /** The root at or above a midi note. */
  root(above: number): number {
    return above + ((((this.pc - above) % 12) + 12) % 12);
  }
  /** The fifth, or the nearest thing this scale has to one. */
  get fifth(): number {
    return this.scale === 'whole' ? 8 : 7;
  }
  /** Scale degree (may run past the octave or below 0) as semitones from the root. */
  degree(d: number, set: readonly number[] = SCALES[this.scale]): number {
    const n = set.length;
    return set[((d % n) + n) % n]! + 12 * Math.floor(d / n);
  }
  sweet(d: number): number {
    return this.degree(d, SWEET[this.scale]);
  }
  colours(): number[] {
    return COLOURS[this.scale];
  }
  colour(): number {
    return pick(COLOURS[this.scale]);
  }
  /** A triad on a degree, close position. Six- and five-note scales fall back to root + colours. */
  triad(d: number): number[] {
    if (SCALES[this.scale].length < 7) {
      const c = COLOURS[this.scale];
      return [0, c[d % 4]! - 12, c[(d + 2) % 4]! - 12];
    }
    return [this.degree(d), this.degree(d + 2), this.degree(d + 4)];
  }
}
