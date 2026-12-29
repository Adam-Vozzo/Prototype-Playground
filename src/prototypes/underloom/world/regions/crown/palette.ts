import { palettes as shared } from '../../../areas/palettes';
import type { Palette } from '../../../game/types';

/**
 * The cloud sits on the Crown and nowhere else. Up here it is slate, iron and rain; under its edge, all round, the valley lies in the same gold
 * afternoon as ever. So whatever is near is dark and cool, whatever is far is bright and warm, and every mast stands black against somebody's sun.
 * A first try, seen in one sheet of pictures and judged by nobody. To go back: `palette: 'crown'` in world/plan/crown.ts.
 */
const { crown } = shared;
const palettes: Record<string, Palette> = {
  'crown.storm': {
    ...crown,
    fog: 0x8d9499,
    skyTop: 0x2a313b,
    skyLow: 0xf2cd8c,
    cloud: 0x68727d,
    far: 0x9a9c94,
    sun: 0xffd48c,
    sunPower: 1.5,
    ambient: 0x8fa3b8,
    ground: 0x5a6470,
    shadow: 0x171d26,
    fogNear: 16,
    fogFar: 260,
    vista: [60, 3200],
    low: { y: -42, color: 0xe9ad62, thickness: 0.36, soften: 222 },
    clear: 0.9,
    clearFrom: 215,
    relief: 0.8,
  },
};
export default palettes;
