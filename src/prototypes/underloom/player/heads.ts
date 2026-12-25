import type { AttackKind } from '../game/types';
import { strokes, type Stroke } from './hero/swings';

/**
 * What each head does to the Crook: which cuts follow which, how long they take, how far they go, and what the plunge is like.
 * The blow (combat.ts) and the pose (hero/doing.ts) read the same rows, so the hook is where the harm is.
 */
export interface Swing {
  hitAt: number;
  active: number;
  dur: number;
  /** When the next move may cut in. */
  cancel: number;
  /** Beyond the tuning's reach, metres. */
  reach: number;
  /** Cosine of half the arc. */
  arc: number;
  power: number;
  knock: number;
  stop: number;
  /** Roll of the arc round the way it travels. The hook goes clockwise seen from the arc's `up`, as the hero's arm does. */
  roll: number;
  /** It lands this many times on the way through. */
  rakes?: number;
  /** Carried this fast into it, m/s. */
  lunge?: number;
  /** How the arm does it, where that isn't the plain hook's way. */
  arm?: Partial<Stroke>;
}
export type Cut = 'slash1' | 'slash2' | 'slash3' | 'rise';
export interface Head {
  cuts: Cut[];
  swings: Record<Cut, Swing>;
  /** Thread for a blow that lands. */
  thread: number;
  /** Sounds end in this. */
  voice: string;
  plunge: { power: number; bounce: number; /** Goes through armour. */ pierce?: boolean; /** Metres of floor that feel it. */ quake: number; sound: string };
}
const plain: Record<Cut, Swing> = {
  slash1: { hitAt: 0.06, active: 0.09, dur: 0.32, cancel: 0.17, reach: 0, arc: 0.2, power: 1, knock: 1, stop: 1, roll: Math.PI - 0.35 },
  slash2: { hitAt: 0.06, active: 0.09, dur: 0.34, cancel: 0.18, reach: 0.05, arc: 0.15, power: 1, knock: 1, stop: 1, roll: -0.4 },
  slash3: { hitAt: 0.1, active: 0.11, dur: 0.46, cancel: 0.3, reach: 0.55, arc: 0.4, power: 1.6, knock: 1.8, stop: 1.7, roll: 1.4 },
  rise: { hitAt: 0.07, active: 0.12, dur: 0.4, cancel: 0.24, reach: 0.15, arc: -0.1, power: 1, knock: 1.3, stop: 1.3, roll: -1.5 },
};
const quick = { time: 0.1, choke: 0.02, arm: 0.26 };
const poke = { thrust: true, both: true, lead: 0 };

export const heads: Record<string, Head> = {
  plain: {
    cuts: ['slash1', 'slash2', 'slash3'],
    swings: plain,
    thread: 1,
    voice: 'plain',
    plunge: { power: 1, bounce: 1, quake: 1.2, sound: 'plunge' },
  },
  // Short, quick, and greedy for thread.
  teasel: {
    cuts: ['slash1', 'slash2', 'slash1', 'slash3'],
    swings: {
      slash1: { ...plain.slash1, hitAt: 0.045, active: 0.06, dur: 0.22, cancel: 0.11, reach: -0.45, power: 0.62, knock: 0.5, stop: 0.6, arm: quick },
      slash2: { ...plain.slash2, hitAt: 0.045, active: 0.06, dur: 0.23, cancel: 0.11, reach: -0.45, power: 0.62, knock: 0.5, stop: 0.6, arm: quick },
      slash3: { ...plain.slash1, hitAt: 0.08, active: 0.2, dur: 0.5, cancel: 0.34, reach: -0.1, arc: 0, power: 0.55, knock: 0.35, stop: 0.75, roll: 0.15, rakes: 3, lunge: 7, arm: { roll: 0.15, from: 1.9, to: -2.5, time: 0.3, snap: 1.3, arm: 0.33, choke: 0.1, both: true } },
      rise: { ...plain.rise, hitAt: 0.05, dur: 0.3, cancel: 0.16, reach: -0.3, power: 0.7, arm: { time: 0.13, choke: 0.05 } },
    },
    thread: 2,
    voice: 'teasel',
    plunge: { power: 0.8, bounce: 1.04, quake: 1, sound: 'plunge' },
  },
  // Keeps them at the other end of it.
  gaff: {
    cuts: ['slash1', 'slash2', 'slash3'],
    swings: {
      slash1: { ...plain.slash1, hitAt: 0.075, active: 0.07, dur: 0.36, cancel: 0.23, reach: 1.15, arc: 0.93, power: 1, knock: 0.8, lunge: 2.5, arm: { ...poke, choke: 0.2 } },
      slash2: { ...plain.slash2, hitAt: 0.075, active: 0.07, dur: 0.36, cancel: 0.23, reach: 1.15, arc: 0.93, power: 1, knock: 0.8, lunge: 2.5, arm: { ...poke, choke: 0.2, lead: 1 } },
      slash3: { ...plain.slash3, hitAt: 0.13, active: 0.09, dur: 0.56, cancel: 0.38, reach: 1.7, arc: 0.95, power: 1.7, knock: 2, lunge: 11, arm: { ...poke, choke: 0.28 } },
      rise: { ...plain.rise, reach: 0.9, power: 1.1, arc: 0.1 },
    },
    thread: 1,
    voice: 'gaff',
    plunge: { power: 1.3, bounce: 1, pierce: true, quake: 1, sound: 'plunge-gaff' },
  },
  // Takes a while to get going and then takes you with it.
  weight: {
    cuts: ['slash1', 'slash2'],
    swings: {
      slash1: { ...plain.slash1, hitAt: 0.24, active: 0.2, dur: 0.72, cancel: 0.52, reach: 0.45, arc: -1, power: 2.1, knock: 2.3, stop: 2, roll: Math.PI, lunge: 5, arm: { roll: Math.PI, spin: true, choke: 0.34, both: true, arm: 0.34, time: 0.42 } },
      slash2: { ...plain.slash2, hitAt: 0.22, active: 0.2, dur: 0.78, cancel: 0.58, reach: 0.55, arc: -1, power: 2.6, knock: 2.8, stop: 2.3, roll: 0, lunge: 6, arm: { roll: 0, spin: true, choke: 0.38, both: true, arm: 0.34, time: 0.42 } },
      slash3: { ...plain.slash3, hitAt: 0.24, active: 0.12, dur: 0.8, cancel: 0.6, reach: 0.4, power: 2.8, knock: 2.6, stop: 2.4, arm: { time: 0.22 } },
      rise: { ...plain.rise, hitAt: 0.17, active: 0.13, dur: 0.6, cancel: 0.42, reach: 0.3, power: 1.9, knock: 2.2, stop: 1.9, arm: { time: 0.26, choke: 0.3, both: true } },
    },
    thread: 1,
    voice: 'weight',
    plunge: { power: 1.7, bounce: 0.86, quake: 3.6, sound: 'plunge-weight' },
  },
};
export const headOf = (id: string | undefined): Head => heads[id ?? 'plain'] ?? heads.plain;
const made = new Map<string, Stroke>();
/** The arm's side of a cut. */
export function strokeOf(head: string | undefined, kind: AttackKind): Stroke {
  const key = (head ?? 'plain') + kind;
  let s = made.get(key);
  if (!s) made.set(key, (s = { ...strokes[kind as Cut], ...headOf(head).swings[kind as Cut].arm }));
  return s;
}
