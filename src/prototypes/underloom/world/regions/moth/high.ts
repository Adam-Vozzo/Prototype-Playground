/** The west side and the heights: the lantern, the case-makers, the shaft, the moon, the hall and what lives behind it, and the root. */
import type { Shape } from '../../types';
import { lantern } from './bell';
import { larder } from './casket';
import { hall } from './feast';
import { rootdrop } from './fringe';
import { tinea } from './fur';
import { casemakers } from './jumper';
import { moonroom } from './moon';
import { silkshaft } from './stocking';

export const high: Record<string, Shape> = {
  lantern,
  casemakers,
  silkshaft,
  moonroom,

  hall,

  larder,

  tinea,

  rootdrop,
};
