import type { ScanCard, Species } from '../game/types';
import type { Kind } from './web';

/** One species in words and small numbers. One file each in `breeds/`; no code, so anyone may write them. */
export interface Breed {
  /** 'a Nib', 'Nibs'. */
  one: string;
  many: string;
  sort: string;
  tone: ScanCard['tone'];
  /** The page: a plain fact, then an odd one. */
  text: string;
  /** What it eats and minds that isn't an animal; the animals come from the table in web.ts. */
  diet: string[];
  dread: string[];
  weak?: string;
  /** What to do about the thing it does. */
  answer?: string;
  names: string[];
  /** One thing that happened to it. */
  histories: string[];
  /** Whose hurts it takes personally, 0..1. */
  cares: Partial<Record<Kind, number>>;
  /** Wronged, does it hit back (or keep away)? */
  fights: boolean;
  /** What one knows stays with it until it has told another (fauna/trade.ts). Everybody else's news gets about by itself. */
  tells?: boolean;
  /** Seconds before a lost one is replaced from an unwatched den, and how far over the count they may breed when times are good. */
  slow: number;
  spare: number;
}
export type { Species };
