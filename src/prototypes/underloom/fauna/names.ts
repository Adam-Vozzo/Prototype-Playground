/** Every animal is somebody: a name, a temper that bends its numbers, and one thing that happened to it. */
import type { Species } from '../game/types';
import { breeds } from './breeds';

export interface Temper {
  /** All 0..1, half is ordinary. */
  bold: number;
  nervous: number;
  greedy: number;
  sociable: number;
}
export interface Self {
  name: string;
  temper: Temper;
  /** One word for it. */
  word: string;
  history: string;
  /** Voice, 1 = ordinary. */
  pitch: number;
  /** For kinds that come in sizes: 1 is grown. */
  size?: number;
}

const words: Record<keyof Temper, [string, string]> = {
  bold: ['timid', 'bold'],
  nervous: ['placid', 'nervous'],
  greedy: ['picky', 'greedy'],
  sociable: ['solitary', 'sociable'],
};

/** `taken` names are only used again when there are no others left. */
export function invent(species: Species, rand: () => number, taken: string[], given?: string): Self {
  const pick = <V>(list: V[]) => list[(rand() * list.length) | 0];
  const { names, histories } = breeds[species];
  const free = names.filter((n) => !taken.includes(n));
  // Two rolls each, so most are near the middle and a few are characters.
  const roll = () => (rand() + rand()) / 2;
  const temper: Temper = { bold: roll(), nervous: roll(), greedy: roll(), sociable: roll() };
  let most: keyof Temper = 'bold';
  for (const k of Object.keys(temper) as (keyof Temper)[]) if (Math.abs(temper[k] - 0.5) > Math.abs(temper[most] - 0.5)) most = k;
  return {
    name: given ?? pick(free.length ? free : names),
    temper,
    word: words[most][temper[most] > 0.5 ? 1 : 0],
    history: pick(histories),
    pitch: 0.88 + rand() * 0.24,
  };
}
