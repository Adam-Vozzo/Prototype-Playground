import { palettes as shared } from '../../../areas/palettes';
import type { Palette } from '../../../game/types';

/** The Creel's own air, beside the shared `creel`, which is its closed rooms: boards, lamps, brown shade. */
const palettes: Record<string, Palette> = {
  /** Where boards are gone and the afternoon gets in. Dust stands in it, so distance is gold instead of brown. */
  creelSun: {
    ...shared.creel,
    fog: 0xd2ab6c,
    fogNear: 12,
    fogFar: 170,
    vista: [20, 760],
    sun: 0xffd592,
    sunPower: 1.9,
    ambient: 0xb4b0a4,
    ground: 0xa1865a,
    shadow: 0x2e2116,
  },
};
export default palettes;
