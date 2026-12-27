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
  /** The Toll Road: evening behind one's back, so that all it falls on is gold, and whatever stands beyond that goes pale and cool. */
  thrumsRoad: { ...out, fog: 0xb9c6cc, skyTop: 0x5c8cb4, skyLow: 0xf4dcb8, cloud: 0xfff0dc, far: 0xc6d0d2, sun: 0xffd08a, sunPower: 3, ambient: 0x8aa8cc, ground: 0x9c8878, shadow: 0x1a2448, fogNear: 14, fogFar: 210, haze: 0xa9bcc8, faded: 0.12, low: { y: -10, color: 0x8d9fb4, thickness: 0.6, soften: 46 } },
  /** The edge of the cloth: cream where the sun is, lilac where it isn't, and past the last thread white. It leads over to the Drifts. */
  thrumsFringe: { ...out, fog: 0xffeeda, skyTop: 0x84b0ec, skyLow: 0xfff0dc, cloud: 0xfffaf0, far: 0xe8dce0, sun: 0xffecd0, sunPower: 3, ambient: 0xf0eaf0, ground: 0xe4c8b8, shadow: 0x5c4a68, fogNear: 10, fogFar: 120, vista: [8, 120], grade: 0.32, faded: 0.05, haze: 0xffeedc, low: { y: 1, color: 0xfff6ee, thickness: 0.7, soften: 34 } },
  /** Old cloth with the sun behind it. Shade is cool and deep, so that the light has something to be warm against; the dust in it is rose. */
  thrumsRag: room(0x8a6c66, 0x4a4654, 0x625e6a, 0x1b1a26, { fogNear: 7, fogFar: 130, skyTop: 0x8a6f5e, skyLow: 0xb8906c, grade: 0.32, faded: 0.05 }),
  /** Undyed wool with the day in it: the light room after the dim one. Shade is rose, never brown. `grade` high: whatever is near its own honey is drawn to that, and at 0.32 that was to grey. */
  thrumsStraw: room(0xdca46c, 0xb08c94, 0xd0b0aa, 0x3c2636, { fogNear: 14, fogFar: 125, skyTop: 0xe8b684, skyLow: 0xf6c488, grade: 0.72, faded: 0.05 }),
  /** One great window in a papered house, large and still: what it reaches is cream, and the shade is rose. */
  thrumsStone: room(0xdaa468, 0xa68688, 0xd2b09c, 0x342838, { fogNear: 15, fogFar: 150, vista: [11, 110], haze: 0xe0b48c, out: undefined, skyTop: 0xecc484, skyLow: 0xf8cc88, grade: 0.32, faded: 0.05 }),
  /** Hemp at the end of the day: one port open, gold on the boards under it, plum wherever that doesn't reach. */
  thrumsRope: room(0xc07a54, 0x946c70, 0xc89c84, 0x2c1c34, { fogNear: 18, fogFar: 190, vista: [18, 190], haze: 0xdc9c70, out: undefined, skyTop: 0xd89c78, skyLow: 0xf0b27c, grade: 0.32, faded: 0.05 }),
  /** Tar. What is not in the sun is nearly black, and one thing in it is red. */
  thrumsTar: room(0xd8945c, 0x8a7084, 0xc4a094, 0x2a1c2c, { fogNear: 18, fogFar: 260, vista: [20, 340], haze: 0xe0a070, out: undefined, skyTop: 0xd4a488, skyLow: 0xf8c888, grade: 0.32, faded: 0.05 }),
/** Hemp with the evening at its back: honey above, plum where that doesn't reach, and under the floor the green of deep water. */
  thrumsHemp: room(0xd8924c, 0xb0805c, 0xe8b884, 0x34203a, { fogNear: 20, fogFar: 230, sunPower: 2.8, vista: [20, 260], haze: 0xe8a460, out: undefined, skyTop: 0xe0b080, skyLow: 0xf8cc90, grade: 0.32, faded: 0.05, low: { y: 1.5, color: 0x2f9488, thickness: 0.72, soften: 24 } }),
  /** Blue hour, and clay. */
  thrumsIron: room(0x6468a8, 0x6c70a8, 0xb0a8d8, 0x201c40, { fogNear: 16, fogFar: 170, sun: 0xffb880, sunPower: 2, vista: [16, 170], haze: 0xb090b8, out: undefined, skyTop: 0x8080c0, skyLow: 0xffb890, grade: 0.32, faded: 0.05 }),
  /** Aubergine, and every colour there is, shut in. */
  thrumsJars: room(0x7c4868, 0x8c5c78, 0xd8a0a0, 0x281430, { fogNear: 12, fogFar: 120, vista: [12, 120], haze: 0xc07880, out: undefined, skyTop: 0xa06888, skyLow: 0xffc090, grade: 0.32, faded: 0.05 }),
  /** From green at the top to nothing at the bottom. */
  thrumsDrop: room(0x2c7058, 0x3c8068, 0xb0e4a0, 0x06201f, { fogNear: 18, fogFar: 210, vista: [18, 210], haze: 0x58a878, out: undefined, skyTop: 0x98d088, skyLow: 0xf0f4b8, sunPower: 2.6, grade: 0.32, faded: 0.05, low: { y: 16, color: 0x0c4c50, thickness: 0.4, soften: 30 } }),
  /** Blue paper, white cups, and green that was not invited. */
  thrumsCups: room(0x70a8dc, 0x84a8d0, 0xe0f4e0, 0x1c3468, { fogNear: 18, fogFar: 190, sunPower: 2.4, vista: [18, 190], haze: 0xa8d0ec, out: undefined, skyTop: 0x90c4f0, skyLow: 0xfff4d8, grade: 0.32, faded: 0.05 }),
  /** Under a quilt with the day outside: honey and rose, for the smallest animals. */
  thrumsMeadow: room(0xf0b060, 0xc89c70, 0xf4d8a0, 0x5c4438, { fogNear: 18, fogFar: 190, sunPower: 2.4, vista: [18, 190], haze: 0xf8c880, out: undefined, skyTop: 0xf4d8a0, skyLow: 0xfff0c8, grade: 0.72, faded: 0.05 }),
  /** Shade of a skin with the sun behind it: lilac, and peach where it is thin. */
  thrumsBone: room(0xa87c98, 0x8c749c, 0xd8b8c8, 0x2c1c38, { fogNear: 18, fogFar: 170, sun: 0xffc888, sunPower: 2.8, vista: [18, 170], haze: 0xe0a08c, out: undefined, skyTop: 0xb890b0, skyLow: 0xffc890, grade: 0.32, faded: 0.05 }),
  /** Where the cloth stops it is evening one way and night the other. */
  thrumsRags: { ...out, fog: 0x6c6498, skyTop: 0x38407c, skyLow: 0xd898a4, cloud: 0xb48cac, far: 0x6c6494, sun: 0xffb490, sunPower: 2.2, ambient: 0x9890c8, ground: 0x6c5c88, shadow: 0x1c1838, fogNear: 14, fogFar: 170, vista: [14, 170], grade: 0.32, faded: 0.05, haze: 0xa888b0 },
  /** Old rose, and a window with the white of the Fringe in it. One thing in here is red. */
  thrumsPlush: room(0xd45c44, 0xb85c58, 0xffa884, 0x34142c, { fogNear: 18, fogFar: 210, sun: 0xffd8a8, sunPower: 3.4, vista: [18, 210], haze: 0xf07c58, out: undefined, skyTop: 0xe88864, skyLow: 0xffb888, grade: 0.32, faded: 0.05 }),
  /** Three old colours, cold at one end and warm at the other. */
  thrumsDyes: room(0x8c5c74, 0x8c6c78, 0xe0b0a0, 0x2c1828, { fogNear: 26, fogFar: 190, vista: [26, 190], haze: 0xd08458, out: undefined, skyTop: 0xa87078, skyLow: 0xf0b078, grade: 0.32, faded: 0.05 }),
  /** Green light through a net, on water. Nothing in it is warm but the lamps. */
  thrumsWater: room(0x219078, 0x3c9480, 0x84dcb8, 0x062c2c, { fogNear: 12, fogFar: 170, vista: [12, 170], haze: 0x48c09c, out: undefined, skyTop: 0x38a488, skyLow: 0x88ecc4, grade: 0.32, faded: 0.05 }),
};
export default palettes;
