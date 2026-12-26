import type { RigMaker, Species } from '../../game/types';
import { beadle } from './beadle';
import { heddle } from './heddle';
import { nib } from './nib';
import { shuttlejaw } from './shuttlejaw';
import { snips } from './snips';

/** Code and model fetched the first time one is wanted. */
const late =
  (load: () => Promise<{ default: RigMaker }>): RigMaker =>
  async (seed, size) =>
    (await load()).default(seed, size);
const none: RigMaker = () => Promise.reject(new Error('This animal has no body yet'));

/** Every animal's body. A seed gives the same individual each time: its size, dye and torn ear. */
export const rigs: Record<Species, RigMaker> = {
  nib,
  shuttlejaw,
  snips,
  heddle,
  beadle,
  tangle: late(() => import('./tangle')),
  fleece: late(() => import('./fleece')),
  teasel: late(() => import('./teasel')),
  ermine: late(() => import('./ermine')),
  quill: late(() => import('./quill')),
  spinner: none,
  shears: late(() => import('./shears')),
  mordant: late(() => import('./mordant')),
  kermes: late(() => import('./kermes')),
  scald: late(() => import('./scald')),
  grub: none,
  moth: late(() => import('./moth')),
  tatter: late(() => import('./tatter')),
  linkman: late(() => import('./linkman')),
  verger: late(() => import('./verger')),
  chorister: late(() => import('./chorister')),
  glim: late(() => import('./glim')),
  eel: none,
  pike: none,
  deckle: none,
  punch: none,
  kite: late(() => import('./kite')),
  filament: late(() => import('./filament')),
  bristletail: none,
  rubbing: none,
};
