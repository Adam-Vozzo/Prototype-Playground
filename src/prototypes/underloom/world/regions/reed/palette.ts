import { palettes } from '../../../areas/palettes';
import type { Palette } from '../../../game/types';

/** Down to Selvage from the oiler's rail. The mist lies below
 * the roofs here. The decks high overhead still go blue with distance. */
export default {
  reedOiler: {
    ...palettes.reed,
    low: { y: -90, color: 0x927e86, thickness: 0.35, soften: 110 },
    clear: 0.72,
    relief: 0.74,
    ambient: 0x9ba6bf,
    ground: 0x66596b,
  },
} satisfies Record<string, Palette>;
