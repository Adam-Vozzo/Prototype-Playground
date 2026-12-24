import type { SurfaceName } from './types';

/** Order matters: the index is stored per collision vertex. */
export const surfaceNames: SurfaceName[] = [
  'stone',
  'metal',
  'wood',
  'cloth',
  'cork',
  'web',
  'grate',
  'glass',
  'drum',
  'spikes',
  'earth',
];
export interface SurfaceInfo {
  /** Pins stick here. */
  soft?: boolean;
  /** Hold on and climb without sliding. */
  climb?: boolean;
  /** Can't cling, low friction. */
  slick?: boolean;
  bounce?: number; // m/s up
  hurt?: number;
  /** Footstep loudness, metres it carries when running. */
  loud: number;
}
export const SURFACES: Record<SurfaceName, SurfaceInfo> = {
  stone: { loud: 7 },
  metal: { loud: 12 },
  wood: { loud: 9, soft: true },
  cloth: { loud: 2, soft: true },
  cork: { loud: 3, soft: true },
  web: { loud: 1, climb: true },
  grate: { loud: 13, climb: true },
  glass: { loud: 10, slick: true },
  drum: { loud: 14, bounce: 15 },
  spikes: { loud: 6, hurt: 1 },
  earth: { loud: 4, soft: true },
};
