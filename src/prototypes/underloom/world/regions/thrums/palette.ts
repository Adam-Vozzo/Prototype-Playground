import { palettes as shared } from '../../../areas/palettes';
import type { Palette } from '../../../game/types';

/**
 * Every shut room here is packed with something else, and its light is what that throws back: `ground` fills the room, `ambient` lies on what faces up.
 * Air is thin indoors and darker than the walls, so that a shaft can be seen from end to end; through a gap it is the forest's own gold.
 */
const { thrums: out } = shared,
  room = (fog: number, ground: number, ambient: number, shadow: number, more: Partial<Palette> = {}): Palette => ({
    ...out,
    fog,
    far: fog,
    fogNear: 30,
    fogFar: 340,
    ground,
    ambient,
    shadow,
    sunPower: 1.7,
    low: undefined,
    out: { fog: out.fog, far: out.far },
    vista: [70, 1100],
    ...more,
  });
const palettes: Record<string, Palette> = {
  /** The Toll Road and what hangs over it: the wood with the evening in it. Shade stays green, so the sun has something to be gold against. */
  thrumsRoad: { ...out, fog: 0xc6bc84, skyTop: 0xa3a985, skyLow: 0xebd79e, cloud: 0xf2e6bc, far: 0xdccf98, sun: 0xffe0a0, sunPower: 2.9, ambient: 0xa4cbb0, ground: 0x8d9a68, shadow: 0x1c2c22, fogNear: 16, fogFar: 250, low: { y: -10, color: 0x97a880, thickness: 0.45, soften: 60 } },
  /** The edge of the cloth: cream where the sun is, lilac where it isn't, and past the last thread white. It leads over to the Drifts. */
  thrumsFringe: { ...out, fog: 0xffeeda, skyTop: 0x84b0ec, skyLow: 0xfff0dc, cloud: 0xfffaf0, far: 0xe8dce0, sun: 0xffecd0, sunPower: 3, ambient: 0xf0eaf0, ground: 0xe4c8b8, shadow: 0x5c4a68, fogNear: 10, fogFar: 120, vista: [8, 120], grade: 0.32, faded: 0.05, haze: 0xffeedc, low: { y: 1, color: 0xfff6ee, thickness: 0.7, soften: 34 } },
  /** Old cloth with the sun behind it. Shade is cool and deep, so that the light has something to be warm against; the dust in it is rose. */
  thrumsRag: room(0x8a6c66, 0x4a4654, 0x625e6a, 0x1b1a26, { fogNear: 7, fogFar: 130, skyTop: 0x8a6f5e, skyLow: 0xb8906c, grade: 0.32, faded: 0.05 }),
  /** Undyed wool with the day in it: the light room after the dim one. Shade is rose going to violet, never brown. */
  thrumsStraw: room(0xdca46c, 0xb08c94, 0xd0b0aa, 0x3a2840, { fogNear: 9, fogFar: 105, skyTop: 0xe8b684, skyLow: 0xf6c488, grade: 0.32, faded: 0.05 }),
  /** One great window in a papered house, large and still: what it reaches is cream, and the shade is rose. */
  thrumsStone: room(0xdaa468, 0xa68688, 0xd2b09c, 0x342838, { fogNear: 15, fogFar: 150, vista: [11, 110], haze: 0xe0b48c, out: undefined, skyTop: 0xecc484, skyLow: 0xf8cc88, grade: 0.32, faded: 0.05 }),
  /** Hemp at the end of the day: one port open, gold on the boards under it, plum wherever that doesn't reach. */
  thrumsRope: room(0xc07a54, 0x946c70, 0xc89c84, 0x2c1c34, { fogNear: 18, fogFar: 190, vista: [18, 190], haze: 0xdc9c70, out: undefined, skyTop: 0xd89c78, skyLow: 0xf0b27c, grade: 0.32, faded: 0.05 }),
  /** Tar. What is not in the sun is nearly black, and one thing in it is red. */
  thrumsTar: room(0xd8945c, 0x8a7084, 0xc4a094, 0x2a1c2c, { fogNear: 18, fogFar: 260, vista: [20, 340], haze: 0xe0a070, out: undefined, skyTop: 0xd4a488, skyLow: 0xf8c888, grade: 0.32, faded: 0.05 }),
/** Hemp with the evening at its back: honey above, plum where that doesn't reach, and under the floor the green of deep water. */
  thrumsHemp: room(0xd8924c, 0xb0805c, 0xe8b884, 0x34203a, { fogNear: 20, fogFar: 230, sunPower: 2.8, vista: [20, 260], haze: 0xe8a460, out: undefined, skyTop: 0xe0b080, skyLow: 0xf8cc90, grade: 0.32, faded: 0.05, low: { y: 1.5, color: 0x2f9488, thickness: 0.72, soften: 24 } }),
  thrumsIron: room(0x3c4244, 0xaab4b4, 0xc8d2d0, 0x1c2022),
  thrumsJars: room(0x4e3c20, 0x8c754c, 0xae9a6c, 0x1e170f),
  /** From green at the top to nothing at the bottom. */
  thrumsDrop: room(0x2c7058, 0x3c8068, 0xb0e4a0, 0x06201f, { fogNear: 18, fogFar: 210, vista: [18, 210], haze: 0x58a878, out: undefined, skyTop: 0x98d088, skyLow: 0xf0f4b8, sunPower: 2.6, grade: 0.32, faded: 0.05, low: { y: 16, color: 0x0c4c50, thickness: 0.4, soften: 30 } }),
  /** Blue paper, white cups, and green that was not invited. */
  thrumsCups: room(0x34465c, 0xa4b8c4, 0xd4ecc0, 0x182230, { sunPower: 2.1 }),
  /** A meadow, indoors: the lightest of them, for the smallest animals. */
  thrumsMeadow: room(0x6a6838, 0xb0b078, 0xd8dc98, 0x282a16, { sunPower: 2.2 }),
  thrumsBone: room(0x484656, 0xb4b0be, 0xe2d8ce, 0x201f29, { sunPower: 2.8 }),
  /** Old rose, and a window with the white of the Fringe in it. One thing in here is red. */
  thrumsPlush: room(0xd45c44, 0xb85c58, 0xffa884, 0x34142c, { fogNear: 18, fogFar: 210, sun: 0xffd8a8, sunPower: 3.4, vista: [18, 210], haze: 0xf07c58, out: undefined, skyTop: 0xe88864, skyLow: 0xffb888, grade: 0.32, faded: 0.05 }),
  /** Three old colours, cold at one end and warm at the other. */
  thrumsDyes: room(0x8c5c74, 0x8c6c78, 0xe0b0a0, 0x2c1828, { fogNear: 26, fogFar: 190, vista: [26, 190], haze: 0xd08458, out: undefined, skyTop: 0xa87078, skyLow: 0xf0b078, grade: 0.32, faded: 0.05 }),
  /** Green light through a net, on water. Nothing in it is warm but the lamps. */
  thrumsWater: room(0x219078, 0x3c9480, 0x84dcb8, 0x062c2c, { fogNear: 12, fogFar: 170, vista: [12, 170], haze: 0x48c09c, out: undefined, skyTop: 0x38a488, skyLow: 0x88ecc4, grade: 0.32, faded: 0.05 }),
};
export default palettes;
