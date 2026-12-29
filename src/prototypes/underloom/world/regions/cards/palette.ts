import { palettes as shared } from '../../../areas/palettes';
import type { Palette } from '../../../game/types';

/**
 * The Library's own air, by room. The shared `cards` is one sepia for everything, and seven rooms of it on the way in were one room. Paper takes the
 * colour of the light it is in, so here each of them has a light: the paper stays paper, and what is loud in a room is another colour than its air.
 */
const base = shared.cards;
/** `fog` is what the whole picture leans to (look/post.ts), so out of doors it has to be said twice. */
const light = (own: Partial<Palette>): Palette => ({ ...base, grade: 0.62, faded: 0.12, ...own, out: { ...base.out, ...own } });
const palettes: Record<string, Palette> = {
  /** The Ear: inside a shell. Apricot where the day comes down it, plum in the turns. */
  cardsEar: light({ fog: 0xb49baf, ambient: 0xc4b5c8, ground: 0x9a838d, shadow: 0x2a1a2c, sun: 0xffe0c0, sunPower: 1.5 }),
  /** The Canyon: a cold bright morning between white cliffs. */
  cardsCanyon: light({ fog: 0xb7cbe8, ambient: 0xc7d5f1, ground: 0x909fbc, shadow: 0x18243c, sun: 0xffe6bc, sunPower: 2.1, grade: 0.5 }),
  /** Skylight through the withdrawn drawers. The light inside them stays amber. */
  cardsIndex: light({ fog: 0x98a8bb, ambient: 0xc1d1e2, ground: 0x8995af, shadow: 0x181e36, sun: 0xffefd3, sunPower: 1.9, grade: 0.42 }),
  /** The Press: the colour of something that has been hot all day. */
  cardsPress: light({ fog: 0x976362, ambient: 0xaaa0b6, ground: 0x824445, shadow: 0x1c1529, sun: 0xffbe89, sunPower: 1.64, grade: 0.42 }),
  /** The Yard: rose stone in the afternoon, lilac in its shade, so that green is the loudest thing there. */
  cardsYard: light({ fog: 0xf0b8a0, ambient: 0xe8c4c4, ground: 0xc88e84, shadow: 0x3c1c38, sun: 0xffe0bc, sunPower: 2.6, grade: 0.4 }),
  /** The Hall of Holes: night, and one lamp. */
  cardsHoles: light({ fog: 0x4c5a86, ambient: 0x7c88ac, ground: 0x525c80, shadow: 0x0c1024, sunPower: 1.2 }),
  /** The Laced Stair: linen on a line, and leaves somewhere outside. */
  cardsStair: light({ fog: 0x99b7c9, ambient: 0xa4b3cc, ground: 0x878798, shadow: 0x182137, sun: 0xffe3ae, sunPower: 1.7, grade: 0.42 }),
  cardsBlanks: light({ fog: 0xa9bdde, ambient: 0xacbdda, ground: 0x869abb, shadow: 0x36476a, sun: 0xffebc0, sunPower: 2, grade: 0.42 }),
  cardsReading: light({ fog: 0x746481, ambient: 0x9c99bd, ground: 0x786779, shadow: 0x1d1533, sun: 0xffe9ba, sunPower: 1.4, grade: 0.45 }),
  /** The Last Card: violet, and the lamp behind it. */
  cardsLast: light({ fog: 0x554e79, ambient: 0x979abe, ground: 0x6e6389, shadow: 0x161128, sun: 0xffddb6, grade: 0.46 }),
  cardsStorm: light({ fog: 0x759aad, ambient: 0x9ebedf, ground: 0x636785, shadow: 0x152435, sun: 0xe3fcff, sunPower: 1.82, grade: 0.38 }),
  cardsDrive: light({ fog: 0x6682aa, ambient: 0x91a5ca, ground: 0x7d7493, shadow: 0x151c32, sun: 0xffddaf, sunPower: 1.64, grade: 0.46 }),
  cardsBunks: light({ fog: 0xb98c87, ambient: 0xbda1ac, ground: 0x845260, shadow: 0x301e37, sun: 0xffd7a7, sunPower: 1.45, grade: 0.47 }),
  cardsLost: light({ fog: 0x70938d, ambient: 0xb6bdbe, ground: 0x836963, shadow: 0x182036, sun: 0xffe6a6, sunPower: 1.54, grade: 0.39 }),
};
export default palettes;
