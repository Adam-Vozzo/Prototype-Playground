import { palettes as shared } from '../../../areas/palettes';
import type { Palette } from '../../../game/types';

/** The town's own air. The shared `selvage` is how it looks from other places, and what it's like below decks. */
const palettes: Record<string, Palette> = {
  /** Out on deck: late sun between the houses, thick as tea, and shade with enough sky in it for the lamps to be warm against. */
  selvageSun: {
    ...shared.selvage,
    fog: 0xd3ba8a,
    fogNear: 12,
    fogFar: 170,
    sun: 0xffd08c,
    sunPower: 2.7,
    ambient: 0xa9b4bf,
    ground: 0x85745a,
    shadow: 0x2b2a2c,
  },
};
export default palettes;
