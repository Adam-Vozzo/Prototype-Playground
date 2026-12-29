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
    ambient: 0xb8a6ae, ground: 0x693e42, sun: 0xffce93,
    fog: 0xf4cead, skyTop: 0x956d83, fogFar: 135, clear: 0.97, relief: 0.83,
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
    ambient: 0x929cc3, ground: 0x674357, sun: 0xffd39c, sunPower: 1.52,
    fog: 0x344477, skyTop: 0x101a45, skyLow: 0x925577, cloud: 0x586da1, far: 0x344471,
    fogNear: 9, fogFar: 102, relief: 0.68, clear: 0.81, shadow: 0x181536,
    low: { y: -6, color: 0x473460, thickness: 0.7, soften: 36 },
  },
  reedShed: {
    ...palettes.reed,
    ambient: 0xb5c3dc, ground: 0x776e87, sun: 0xffedc7, sunPower: 1.42,
    fog: 0xeadace, skyTop: 0x839ec2, fogNear: 20, fogFar: 104, relief: 0.72,
    low: { y: -3, color: 0xece7df, thickness: 0.68, soften: 21 },
  },
  reedChain: {
    ...palettes.reed,
    ambient: 0x9992aa, ground: 0x543a59, sun: 0xffe5d3, sunPower: 1.24,
    fog: 0xad99ae, skyTop: 0x736084, fogFar: 110, relief: 0.84, clear: 0.94,
    low: { y: -38, color: 0x896990, thickness: 0.72, soften: 82 },
  },
} satisfies Record<string, Palette>;
