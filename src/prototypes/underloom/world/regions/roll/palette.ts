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
  /** The Bristletail Galleries: before dawn, moss and silver, and the first light at the far end of a hole. */
  rollEaten: { ...shared.roll, fog: 0x47616d, haze: 0x58747a, fogNear: 9, fogFar: 83, skyTop: 0x1c2822, skyLow: 0x8ca490, far: 0x6c8070, ambient: 0xa1bbca, ground: 0x667885, shadow: 0x0e1812, sun: 0xe4f4dc, grade: 0.55, faded: 0.08 },
  /** The Long Dance: nine in the evening under one great light. */
  rollDance: { ...shared.roll, fog: 0x5c2838, fogNear: 22, fogFar: 170, skyTop: 0x240c14, skyLow: 0x7c3444, far: 0x6c2c3c, ambient: 0xf0b0a8, ground: 0xb85c68, shadow: 0x200a12, sun: 0xffd49c, grade: 0.6, faded: 0.04 },
  /** The Pressing Room: three in the afternoon, white steam and rust. */
  rollPress: { ...shared['roll.out'], fog: 0xf0dccf, fogNear: 20, fogFar: 190, ambient: 0xabb9cc, ground: 0x867474, shadow: 0x211925, sun: 0xfff0dc, sunPower: 2, grade: 0.5, faded: 0.06 },
  /** The Back Stairs: supper time, up a chimney, with paper lanterns. */
  rollStairs: { ...shared.roll, fog: 0xffb884, haze: 0xffc898, fogNear: 14, fogFar: 120, skyTop: 0x7c4c34, skyLow: 0xffcc98, far: 0xd8986c, ambient: 0xf8d0a8, ground: 0xc88c60, shadow: 0x2c140c, sun: 0xffe4b8, grade: 0.45, faded: 0.06 },
  /** Selvage, Before: night, indigo, and every lamp lit. */
  rollTown: { ...shared['roll.out'], fog: 0x34427c, fogNear: 60, fogFar: 1500, skyTop: 0x0c1230, skyLow: 0x4c5c94, cloud: 0x3c4a80, far: 0x34427c, ambient: 0x98a8ec, ground: 0x5c689c, shadow: 0x0a0e24, sun: 0xb4c4ff, sunPower: 0.8, grade: 0.5, faded: 0.04 },
  /** The Selvedge List: the dead of night, and one candle to a cloth. */
  rollNames: { ...shared.roll, fog: 0x24263e, fogNear: 16, fogFar: 120, skyTop: 0x0c0c18, skyLow: 0x2c2c48, far: 0x2c2e4a, ambient: 0xa4aede, ground: 0x6468a0, shadow: 0x0c0c1c, sun: 0xc8d0f4, grade: 0.6, faded: 0.1 },
  /** Mr Snell's: about ten in the morning. */
  rollOffice: { ...shared['roll.out'], fog: 0xf0ead0, fogNear: 24, fogFar: 260, ambient: 0xfff0cc, ground: 0xe8d09c, shadow: 0x34301c, sun: 0xfff0cc, sunPower: 2, grade: 0.4, faded: 0.1 },
  /** The Core: noon, straight down, and black oak round it. */
  rollCore: { ...shared.roll, fog: 0x5c4540, fogNear: 18, fogFar: 150, skyTop: 0x140e10, skyLow: 0x4c3834, far: 0x4c383a, ambient: 0xf0d4c0, ground: 0xb08c74, shadow: 0x140c0e, sun: 0xfff0d4, grade: 0.6, faded: 0.1 },
};
export default palettes;
