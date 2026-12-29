import { palettes as shared } from '../../../areas/palettes';
import type { Palette } from '../../../game/types';

/**
 * The Creel's own air; the shared `creel` is how it looks from other places. All of it is one evening in a very deep cupboard: what is far off goes to
 * warm rose and pale gold, a rack behind a rack behind a rack, and the shade is plum. Colour is for the thread. Wood keeps quiet.
 */
const shade: Palette = {
  ...shared.creel,
  fog: 0xb0704e,
  fogNear: 16,
  fogFar: 170,
  haze: 0xe09a70,
  vista: [18, 260],
  skyTop: 0xc9a08c,
  skyLow: 0xf4c694,
  sun: 0xffd6a0,
  sunPower: 1.9,
  ambient: 0xdcbca8,
  ground: 0xa08088,
  shadow: 0x2c2036,
  grade: 0.8,
  faded: 0.04,
};
/** Where boards are gone and the afternoon gets in: the haze is the brightest thing there is, and racks stand in it one behind the other. */
const day: Palette = {
  ...shade,
  fog: 0xe89c68,
  fogNear: 13,
  fogFar: 150,
  haze: 0xf0a878,
  vista: [13, 210],
  skyTop: 0xd8ac98,
  skyLow: 0xf8d09c,
  sunPower: 3,
  ambient: 0xe8cab4,
  ground: 0xb89098,
  shadow: 0x3a2a44,
};
/**
 * The first two halls, straight after the town: the same afternoon, but at its brightest. Far off it is pale rose, which is not the wood's own hue, or the picture
 * would gather everything into one brown (look/post.ts); so the boards stay honey, the shade goes to violet, and every thread keeps its colour.
 */
const low: Palette = {
  ...day,
  fog: 0xffa894,
  haze: 0xffb090,
  vista: [16, 230],
  skyTop: 0x9cb0ec,
  skyLow: 0xffe0a4,
  sun: 0xffd07c,
  sunPower: 4.4,
  ambient: 0xfff0e4,
  ground: 0xf0b8a0,
  shadow: 0x5c4688,
  grade: 0.75,
  faded: 0.02,
};
// The same strip of open sky from the last sheet to the far pylon. Keep the sun on the timber warm.
const west: Palette = {
  ...day,
  fog: 0xaaa6cc,
  fogNear: 20,
  fogFar: 165,
  haze: 0x84a4cd,
  skyTop: 0x577fc2,
  skyLow: 0xc5ddee,
  ambient: 0xd6cbe0,
  ground: 0x8e6a80,
  shadow: 0x372c53,
  vista: [35, 580],
  clear: 0.88,
  relief: 0.9,
  low: { y: -56, color: 0xb898b8, thickness: 0.7, soften: 70 },
};
const palettes: Record<string, Palette> = {
  creelSun: day,
  /** The Spindle Wood has one side off, over the town: its own light, and the air outside clear as far as the roofs, so that one knows whose they are. */
  creelWood: { ...day, fog: 0x948c92, ambient: 0xc1c5bf, shadow: 0x1a2630, sunPower: 2.4, haze: 0x9ca4ad, vista: [44, 430], clear: 0.84, relief: 0.66, low: { y: -40, color: 0x8c5c74, thickness: 0.36, soften: 90 } },
  creelLow: low,
  /** The same with walls round it, so with less air in it. */
  creelFoot: { ...low, fog: 0x997989, fogNear: 12, fogFar: 118, ground: 0xc09480, ambient: 0xe5d5c8, shadow: 0x291d32, sunPower: 3.1 },
  /** Out on the west face there is a whole country to look at, valley behind valley, and the haze lies in the valleys. */
  creelWest: { ...west, ambient: 0xc6c7cd, ground: 0x837382, fog: 0x8586a4, haze: 0x91a2c1, vista: [45, 465], clear: 0.89, relief: 0.55, low: { y: -42, color: 0x817b98, thickness: 0.91, soften: 44 } },
  creelWash: { ...west, ambient: 0xbdb0ca, ground: 0x786482 },
  /** Shut rooms: lamps and boards. */
  creelShade: shade,
  // The back rows are in evening shade. The light above the boards is her own.
  creelPerch: {
    ...shade, fog: 0x46507a, haze: 0x6982ae, fogNear: 23, fogFar: 126, skyTop: 0x545b89, skyLow: 0xffcf9e,
    ambient: 0x8596cc, ground: 0x515789, shadow: 0x161937, sunPower: 1.35, grade: 0.92, faded: 0,
  },
  /** At the missing plank: the air of the whole hall, clear as far as the town and thick behind it, so that the one thing one can make out down there is where one lives. */
  creelGap: { ...shade, fog: 0x816478, haze: 0x71668c, fogNear: 12, fogFar: 152, vista: [85, 430], clear: 1, relief: 0.84, ground: 0x978190, ambient: 0xcac0d2, low: { y: -10, color: 0x383456, thickness: 0.62, soften: 42 } },
  /** The same in a shaft, where the point is how far up it goes, and that one can see it. */
  creelTall: { ...shade, fog: 0xc8845c, fogNear: 20, fogFar: 190, vista: [20, 300], ground: 0xac8a90 },
};
export default palettes;
