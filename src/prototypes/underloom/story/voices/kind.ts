import type { ScanCard } from '../../game/types';
import type { Voice } from '../../people/talk';
import type { Now } from '../now';

/** Said in passing: as you walk by, when the bells start, when hit, when stood on. */
export type Passing = 'pass' | 'toll' | 'struck' | 'trodden';
export type Barks = Record<Passing, string[] | ((n: Now) => string[])>;
/** Everything one person has to say. */
export interface Part {
  voice: Voice;
  barks: Barks;
  /** What the Lens says of them. */
  card(n: Now): Omit<ScanCard, 'id' | 'tone' | 'facts'> & { facts: string[] };
}
