import type { Species } from '../../game/types';
import type { Breed } from '../breed';
import beadle from './beadle';
import bristletail from './bristletail';
import chorister from './chorister';
import deckle from './deckle';
import eel from './eel';
import ermine from './ermine';
import filament from './filament';
import fleece from './fleece';
import glim from './glim';
import grub from './grub';
import heddle from './heddle';
import kermes from './kermes';
import kite from './kite';
import linkman from './linkman';
import mordant from './mordant';
import moth from './moth';
import nib from './nib';
import pike from './pike';
import punch from './punch';
import quill from './quill';
import rubbing from './rubbing';
import scald from './scald';
import shears from './shears';
import shuttlejaw from './shuttlejaw';
import snips from './snips';
import spinner from './spinner';
import tangle from './tangle';
import tatter from './tatter';
import teasel from './teasel';
import verger from './verger';

/** What is known about every species: its page, its names, who it stands up for. Bodies and brains are elsewhere. */
export const breeds: Record<Species, Breed> = {
  nib,
  shuttlejaw,
  snips,
  heddle,
  beadle,
  tangle,
  fleece,
  teasel,
  ermine,
  quill,
  spinner,
  shears,
  mordant,
  kermes,
  scald,
  grub,
  moth,
  tatter,
  linkman,
  verger,
  chorister,
  glim,
  eel,
  pike,
  deckle,
  punch,
  kite,
  filament,
  bristletail,
  rubbing,
};
export const allSpecies = Object.keys(breeds) as Species[];
