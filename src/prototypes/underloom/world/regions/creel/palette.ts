import { palettes as shared } from '../../../areas/palettes';
import type { Palette } from '../../../game/types';

/** The Creel's own air. The shared `creel` is how it looks from other places. */
const shade: Palette = {
  ...shared.creel,
  fog: 0x8a6c46,
  fogNear: 14,
  fogFar: 190,
  ambient: 0xb7a282,
  ground: 0x927650,
  shadow: 0x261a10,
};
const palettes: Record<string, Palette> = {
  /** Where boards are gone and the afternoon gets in. Dust stands in it, so distance is gold instead of brown. */
  creelSun: {
    ...shared.creel,
    fog: 0xd2ab6c,
    fogNear: 12,
    fogFar: 170,
    vista: [20, 760],
    sun: 0xffd592,
    sunPower: 3.1,
    ambient: 0xcac5b6,
    ground: 0xb59868,
    shadow: 0x3a2a1c,
  },
  /** Shut rooms: lamps and boards, and never grey. The haze is the brown of whatever is behind it. */
  creelShade: shade,
  /** The same in a shaft, where the point is how far up it goes. */
  creelTall: { ...shade, fogNear: 34, fogFar: 460 },
};
export default palettes;
