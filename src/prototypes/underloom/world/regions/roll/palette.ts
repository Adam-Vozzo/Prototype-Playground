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
};
export default palettes;
