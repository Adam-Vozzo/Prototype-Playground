import { palettes } from '../../../areas/palettes';
import type { Palette } from '../../../game/types';

/** Down to Selvage from the oiler's rail. The mist lies below
 * the roofs here. The decks high overhead still go blue with distance. */
export default {
  reedOiler: {
    ...palettes.reed,
    low: { y: -90, color: 0x927e86, thickness: 0.35, soften: 110 },
    clear: 1, fog: 0xb6cdda, fogFar: 230, skyTop: 0x7c9bb8,
    relief: 0.9,
    ambient: 0x9ba6bf,
    ground: 0x66596b,
  },
  reedDents: {
    ...palettes.reed,
    ambient: 0xacc6db, ground: 0x535673, sun: 0xffe4b9,
    fog: 0xc3e2ea, skyTop: 0x839bc0, fogFar: 210, clear: 0.88, relief: 0.71,
    low: { y: -26, color: 0x8caabc, thickness: 0.46, soften: 90 },
  },
  reedBatten: {
    ...palettes.reed,
    ambient: 0xccac9d, ground: 0x785362, sun: 0xffe3ae,
    fog: 0xecd1b2, skyTop: 0xb4929a, fogFar: 135, clear: 0.65,
    low: { y: -32, color: 0xcf8b72, thickness: 0.64, soften: 74 },
  },
  reedValley: {
    ...palettes.reed,
    ambient: 0xc7acaa, ground: 0x75546a, sun: 0xffdc95,
    fog: 0xf8c6a0, skyTop: 0x916691, fogFar: 190, clear: 0.82, faded: 0.08,
    low: { y: -40, color: 0xb8787a, thickness: 0.42, soften: 28 },
  },
  reedFell: {
    ...palettes.reed,
    ambient: 0xa9a4bf, ground: 0x684962, sun: 0xfff0cf, sunPower: 1.47,
    fog: 0xe5bcac, skyTop: 0x81557e, fogFar: 115, relief: 0.64,
    low: { y: 16, color: 0x392e5c, thickness: 0.94, soften: 15 },
  },
  reedShed: {
    ...palettes.reed,
    ambient: 0xb5c3dc, ground: 0x776e87, sun: 0xffedc7, sunPower: 1.42,
    fog: 0xeadace, skyTop: 0x839ec2, fogNear: 20, fogFar: 104, relief: 0.72,
    low: { y: -3, color: 0xece7df, thickness: 0.68, soften: 21 },
  },
  reedChain: {
    ...palettes.reed,
    ambient: 0xb4a4cf, ground: 0x694c74, sun: 0xffeee4,
    fog: 0xc1adc6, skyTop: 0x827da1, fogFar: 128, relief: 0.66,
    low: { y: -38, color: 0x896990, thickness: 0.72, soften: 82 },
  },
} satisfies Record<string, Palette>;
