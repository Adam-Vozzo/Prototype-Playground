import { palettes as shared } from '../../../areas/palettes';
import type { Palette } from '../../../game/types';

/** The Roll's own air, room by room, from the outside in: the further one goes, the longer ago it was, and the less day there is in it. */
const palettes: Record<string, Palette> = {
  /** Between the outermost two layers: the blue hour of a station, with the day still in the hole where the clock was. */
  rollOuter: {
    ...shared['roll.out'],
    fog: 0x8d9cb8,
    fogNear: 10,
    fogFar: 120,
    ambient: 0xa9b4cc,
    ground: 0x6a6c84,
    shadow: 0x17182c,
    sun: 0xffe6c4,
    sunPower: 1.9,
  },
  /** The Selvedge List: the dead of night, and one candle to a cloth. */
  rollNames: { ...shared.roll, fog: 0x24263e, fogNear: 16, fogFar: 120, skyTop: 0x0c0c18, skyLow: 0x2c2c48, far: 0x2c2e4a, ambient: 0xa4aede, ground: 0x6468a0, shadow: 0x0c0c1c, sun: 0xc8d0f4, grade: 0.6, faded: 0.1 },
  /** Mr Snell's: about ten in the morning. */
  rollOffice: { ...shared['roll.out'], fog: 0xf0ead0, fogNear: 24, fogFar: 260, ambient: 0xfff0cc, ground: 0xe8d09c, shadow: 0x34301c, sun: 0xfff0cc, sunPower: 2, grade: 0.4, faded: 0.1 },
  /** The Core: noon, straight down, and black oak round it. */
  rollCore: { ...shared.roll, fog: 0x5c4540, fogNear: 18, fogFar: 150, skyTop: 0x140e10, skyLow: 0x4c3834, far: 0x4c383a, ambient: 0xf0d4c0, ground: 0xb08c74, shadow: 0x140c0e, sun: 0xfff0d4, grade: 0.6, faded: 0.1 },
};
export default palettes;
