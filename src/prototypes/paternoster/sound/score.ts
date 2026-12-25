/**
 * The music, written down. F sharp minor for the stairs, E minor for the boilers, C sharp minor for the roofs, and the
 * landing sits in the major key they all lean on.
 *
 * One tune runs through everything: down, half way back, a rest, and one step lower, like the lift passing a floor.
 * (The fifth, the third, the fourth … the second.) Over the landing's chords the same notes come out warm.
 */
import type { KitId } from './drums';

/** [step in 16ths, midi, length in steps] */
export type Note = readonly [number, number, number?];
export interface Chord {
  /** Midi of the bass note, 28–40. */
  root: number;
  pad: readonly number[];
  /** Two bars of tune, 32 steps. */
  tune: readonly Note[];
}
/** [step, length, semitones above the root, slide?] */
export type Bass = readonly [number, number, number, number?];
export interface Piece {
  id: 'landing' | 'residential' | 'heating' | 'roofs';
  kit: KitId;
  /** Semitones from F sharp minor, for the few chords every floor shares. */
  key: number;
  /** Two verses for walking about and fighting; the second is the way up. */
  verse: readonly Chord[];
  climb: readonly Chord[];
  /** The one who runs the floor. */
  boss: readonly Chord[];
  /** What carries the tune. */
  voice: 'bell' | 'pipe';
  voiceOct: number;
  grids: { half: string; fight: readonly string[]; arena: readonly string[]; boss: readonly string[]; odd: string };
  bass: { walk: readonly (readonly Bass[])[]; fight: readonly (readonly Bass[])[]; arena: readonly (readonly Bass[])[] };
  /** Four bars: the reese talks in some and shuts up in others, so the drums can answer. */
  growl: readonly (readonly Bass[])[];
  /** Steps of the pipework, by bar; null for none. */
  metal: readonly string[] | null;
  /** Every how many 16ths the cold little figure repeats, or 0. */
  arp: number;
  stabs: readonly (readonly number[])[];
  choir: 'choir0' | 'choir1';
}

const tune = (...n: [number, number][]): Note[] => n;
const A = 'K.g.S.Kg.kg.Sg.g';
const B = 'K..KS.gg.KgKgS.g';
const C = 'K..S..K..SggS.gK';

const landing: Piece = {
  id: 'landing', kit: 'stair', key: 0, voice: 'bell', voiceOct: 0,
  verse: [
    { root: 38, pad: [54, 57, 61, 64], tune: tune([0, 85], [12, 81], [20, 83], [56, 80]) },
    { root: 33, pad: [54, 59, 61, 64], tune: tune([0, 85], [12, 81], [20, 83], [56, 78]) },
    { root: 28, pad: [54, 56, 59, 64], tune: tune([0, 83], [12, 80], [20, 83], [44, 88], [56, 87]) },
    { root: 30, pad: [52, 57, 59, 61], tune: tune([0, 85], [12, 81], [20, 78], [52, 76]) },
  ],
  climb: [
    { root: 38, pad: [54, 57, 61, 64], tune: tune([0, 81], [12, 85], [20, 88], [56, 86]) },
    { root: 40, pad: [54, 56, 59, 64], tune: tune([0, 83], [12, 88], [20, 92], [56, 90]) },
    { root: 30, pad: [52, 56, 57, 61], tune: tune([0, 85], [12, 88], [20, 93], [56, 92]) },
    { root: 33, pad: [54, 59, 61, 64], tune: tune([0, 92], [12, 88], [20, 85], [56, 83]) },
  ],
  boss: [],
  grids: { half: 'K.......S..g.g..', fight: [A], arena: [A], boss: [A], odd: 'K.g.S.gK.S.gg.' },
  bass: { walk: [[[0, 14, 0]], [[0, 10, 0], [12, 3, 7]]], fight: [[[0, 14, 0]]], arena: [[[0, 14, 0]]] },
  growl: [[], [], [], []], metal: null, arp: 0, stabs: [], choir: 'choir0',
};

const residential: Piece = {
  id: 'residential', kit: 'stair', key: 0, voice: 'bell', voiceOct: 0,
  verse: [
    { root: 30, pad: [52, 56, 57, 61], tune: tune([0, 73], [6, 69], [10, 71], [28, 68]) },
    { root: 38, pad: [54, 56, 57, 61], tune: tune([0, 73], [6, 69], [10, 71], [28, 66]) },
    { root: 35, pad: [50, 54, 57, 61], tune: tune([0, 73], [6, 69], [10, 71], [24, 74], [28, 73]) },
    { root: 31, pad: [50, 54, 57, 59], tune: tune([0, 71], [6, 69], [10, 66], [26, 69]) },
  ],
  climb: [
    { root: 38, pad: [54, 57, 61, 64], tune: tune([0, 69], [6, 73], [10, 76], [28, 74]) },
    { root: 28, pad: [54, 56, 59, 64], tune: tune([0, 71], [6, 76], [10, 80], [28, 78]) },
    { root: 30, pad: [52, 56, 57, 61], tune: tune([0, 73], [6, 76], [10, 81], [28, 80]) },
    { root: 37, pad: [52, 56, 59, 61], tune: tune([0, 80], [6, 76], [10, 73], [28, 71]) },
  ],
  // The Concierge. The tune drops two octaves and he says it slowly.
  boss: [
    { root: 30, pad: [53, 56, 57, 61], tune: [[0, 61, 6], [6, 57, 4], [10, 59, 10], [24, 56, 7]] },
    { root: 33, pad: [55, 57, 60, 64], tune: [[0, 64, 6], [6, 60, 4], [10, 62, 10], [24, 59, 7]] },
    { root: 31, pad: [54, 57, 59, 61], tune: [[0, 62, 6], [6, 59, 4], [10, 61, 10], [24, 57, 7]] },
    { root: 37, pad: [53, 56, 59, 62], tune: [[0, 62, 6], [6, 59, 4], [10, 61, 10], [24, 53, 7]] },
  ],
  grids: { half: 'K......kS..g.g..', fight: [A, A, A, B, A, C, A, B], arena: [A, B, A, C, A, B, C, B], boss: [B, C, A, C, B, C, B, 'K.S.KSg.SgSgSS.S'], odd: 'K.g.S.gK.S.gg.' },
  bass: {
    walk: [[[0, 14, 0]], [[0, 9, 0], [11, 4, 7]], [[0, 14, 0]], [[0, 6, 0], [8, 7, 12]]],
    fight: [[[0, 5, 0], [6, 3, 0], [10, 5, 0]], [[0, 5, 0], [6, 3, 7], [10, 2, 12], [13, 3, 10]]],
    arena: [[[0, 3, 0], [3, 1, 0], [6, 3, 12], [10, 2, 0], [14, 2, 7]], [[0, 3, 0], [3, 1, 0], [6, 2, 12], [8, 3, 10], [13, 3, 7]]],
  },
  growl: [[[0, 11, 0], [11, 5, 0, 7]], [], [[0, 5, 0], [6, 4, 3], [10, 6, -2]], []],
  metal: null, arp: 0, stabs: [[], [], [], [6, 14]], choir: 'choir0',
};

const heating: Piece = {
  id: 'heating', kit: 'boiler', key: -2, voice: 'pipe', voiceOct: 0,
  verse: [
    { root: 28, pad: [52, 55, 59, 66], tune: tune([0, 59], [6, 55], [10, 57], [28, 54]) },
    { root: 29, pad: [53, 57, 59, 64], tune: tune([0, 59], [6, 55], [10, 57], [28, 53]) },
    { root: 36, pad: [52, 55, 59, 62], tune: tune([0, 59], [6, 55], [10, 57], [24, 60], [28, 59]) },
    { root: 35, pad: [51, 54, 57, 60], tune: tune([0, 57], [6, 54], [10, 51], [26, 54]) },
  ],
  climb: [
    { root: 28, pad: [52, 55, 59, 66], tune: tune([0, 55], [6, 59], [10, 62], [28, 60]) },
    { root: 31, pad: [53, 57, 58, 62], tune: tune([0, 58], [6, 62], [10, 65], [28, 64]) },
    { root: 29, pad: [53, 57, 59, 64], tune: tune([0, 57], [6, 60], [10, 64], [28, 65]) },
    { root: 35, pad: [51, 54, 57, 60], tune: tune([0, 66], [6, 63], [10, 60], [28, 59]) },
  ],
  // Boiler No. 1. Pressure: the ground keeps moving up a semitone and being pushed back.
  boss: [
    { root: 28, pad: [51, 54, 55, 59], tune: [[0, 59, 6], [6, 55, 4], [10, 57, 10], [24, 54, 7]] },
    { root: 29, pad: [53, 57, 59, 64], tune: [[0, 60, 6], [6, 57, 4], [10, 59, 10], [24, 55, 7]] },
    { root: 31, pad: [50, 55, 58, 64], tune: [[0, 62, 6], [6, 58, 4], [10, 60, 10], [24, 57, 7]] },
    { root: 35, pad: [51, 54, 57, 60], tune: [[0, 60, 6], [6, 57, 4], [10, 59, 10], [24, 51, 7]] },
  ],
  grids: {
    half: 'K..k....S..k..g.',
    fight: ['K.k.S..KKk..S.k.', 'K.k.S..KKk..S.k.', 'K.KgS.K.K..KS.gg', 'K..K..S.K..K..S.'],
    arena: ['K.k.S..KKk..S.k.', 'K.KgS.K.K..KS.gg', 'K..K..S.K..K..S.', 'K.KgS.K.K.S.S.gK'],
    boss: ['K.KgS.K.K..KS.gg', 'K..K..S.K..K..S.', 'K.S.K.S.K.K.S.KS', 'K..K..S.K..KSSSS'],
    odd: 'K.k.S.K.K.S.gg',
  },
  bass: {
    walk: [[[0, 15, 0]], [[0, 7, 0], [8, 7, 0]]],
    fight: [[[0, 3, 0], [3, 2, 0], [7, 2, 1], [9, 3, 0], [14, 2, 0]], [[0, 3, 0], [3, 2, 0], [7, 2, 12], [9, 3, 0], [14, 2, -2]]],
    arena: [[[0, 2, 0], [2, 1, 0], [3, 3, 0], [6, 2, 1], [8, 2, 0], [10, 2, 0], [14, 2, 3]], [[0, 2, 0], [3, 3, 0], [6, 2, 12], [8, 3, 0], [11, 1, 1], [14, 2, -2]]],
  },
  growl: [[[0, 2, 0], [3, 2, 0], [6, 2, 1], [8, 4, 0], [14, 2, 3]], [[0, 2, 0], [3, 2, 0], [6, 2, 1], [8, 7, 0, 12]], [[0, 2, 0], [3, 2, 0], [6, 2, 1], [8, 4, 0], [14, 2, 6]], [[0, 12, 0, -5]]],
  metal: ['m..m..m...m..m..', 'm..m..m.M..m..m.', 'm..m..m...m..m..', 'M.....mm..M...m.'],
  arp: 0, stabs: [[], [3, 6], [], []], choir: 'choir1',
};

const roofs: Piece = {
  id: 'roofs', kit: 'wind', key: -5, voice: 'bell', voiceOct: 0,
  verse: [
    { root: 37, pad: [54, 59, 64, 68], tune: tune([0, 80], [6, 76], [10, 78], [28, 75]) },
    { root: 33, pad: [56, 59, 61, 64], tune: tune([0, 80], [6, 76], [10, 78], [28, 73]) },
    { root: 30, pad: [57, 61, 64, 68], tune: tune([0, 80], [6, 76], [10, 78], [24, 81], [28, 80]) },
    { root: 35, pad: [54, 59, 61, 64], tune: tune([0, 78], [6, 76], [10, 73], [26, 76]) },
  ],
  climb: [
    { root: 33, pad: [56, 59, 61, 64], tune: tune([0, 76], [6, 80], [10, 83], [28, 81]) },
    { root: 35, pad: [54, 59, 61, 63], tune: tune([0, 78], [6, 83], [10, 87], [28, 85]) },
    { root: 37, pad: [56, 59, 63, 64], tune: tune([0, 80], [6, 83], [10, 88], [28, 87]) },
    { root: 32, pad: [54, 59, 63, 66], tune: tune([0, 87], [6, 83], [10, 80], [28, 78]) },
  ],
  // The Long Lift. Minor chords climbing by thirds: four floors up and you're back where you got on.
  boss: [
    { root: 37, pad: [56, 59, 63, 64], tune: [[0, 56, 6], [6, 52, 4], [10, 54, 10], [24, 51, 7]] },
    { root: 40, pad: [55, 59, 62, 66], tune: [[0, 59, 6], [6, 55, 4], [10, 57, 10], [24, 54, 7]] },
    { root: 31, pad: [57, 58, 62, 65], tune: [[0, 62, 6], [6, 58, 4], [10, 60, 10], [24, 57, 7]] },
    { root: 34, pad: [56, 60, 61, 65], tune: [[0, 65, 6], [6, 61, 4], [10, 63, 10], [24, 60, 7]] },
  ],
  grids: {
    half: 'K.g.g.k.S.g.g.gg',
    fight: ['K.ggSgKg.gKgSggg', 'K.gSg.K.gKS.gSgg', 'K.ggSgKg.gKgSggg', 'KgK.Sg.gK.KgSg.g'],
    arena: ['K.ggSgKg.gKgSggg', 'KgK.Sg.gK.KgSg.g', 'K.gSg.K.gKS.gSgg', 'KgK.Sg.gK.KgSg.g'],
    boss: ['KgK.Sg.gK.KgSg.g', 'K.g.S.gK.gS.gg', 'K.gSg.K.gKS.gSgg', 'K.g.S.gK.gS.gg'],
    odd: 'K.g.S.gK.gS.gg',
  },
  bass: {
    walk: [[[0, 15, 0]], [[0, 11, 0], [12, 3, 12, 7]]],
    fight: [[[0, 6, 0], [6, 2, 12], [10, 6, 0]], [[0, 6, 0], [6, 2, 12], [8, 3, 7], [13, 3, 0, 12]]],
    arena: [[[0, 3, 0], [3, 1, 12], [6, 4, 0], [10, 2, 0], [14, 2, 7]], [[0, 3, 0], [3, 1, 12], [6, 2, 7], [8, 3, 0], [13, 3, 0, 12]]],
  },
  growl: [[], [[0, 8, 0], [8, 7, 0, 12]], [], [[0, 5, 0], [6, 3, 7], [10, 6, 0, -2]]],
  metal: null, arp: 3, stabs: [[0, 3, 6], [], [], [10]], choir: 'choir0',
};

/** Indexed by floor. */
export const PIECES: readonly Piece[] = [landing, residential, heating, roofs];

/** Chords every floor knows, in F sharp minor; other floors play them faster or slower. */
export const COMMON = {
  /** Fight won: up, up, and the third that has been flat all night goes sharp. */
  six: { root: 38, pad: [54, 57, 61, 64], tune: tune([0, 76], [6, 78]) },
  seven: { root: 28, pad: [54, 56, 59, 64], tune: tune([0, 80], [6, 83]) },
  home: { root: 30, pad: [54, 56, 58, 61], tune: tune([0, 82], [8, 85], [14, 80]) },
  /** Out of fuses. */
  four: { root: 35, pad: [50, 54, 56, 59], tune: tune([0, 74], [6, 71]) },
  one: { root: 30, pad: [49, 54, 57, 61], tune: tune([0, 73], [12, 69], [20, 66]) },
} satisfies Record<string, Chord>;
