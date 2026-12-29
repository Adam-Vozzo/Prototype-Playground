import { zones } from './zones.ts';

// In local voxel units the sprout's bevelled body spans -10 to 10 on
// each axis. +Z is the face. Accessories share the body's roll and squash.
export type Piece = [ink: number, x: number, y: number, z: number, w: number, h: number, d: number, bevel?: number];
// Seconds after the reveal, the last chord and the visual flourish land together.
export const tiers = {
  Classic: { rank: 0, colour: '#bcff70', peak: .19 },
  Rare: { rank: 1, colour: '#43e6ff', peak: .31 },
  Epic: { rank: 2, colour: '#d197ff', peak: .57 },
  Legendary: { rank: 3, colour: '#ffda23', peak: .81 },
};
export type Tier = keyof typeof tiers;
export type Model = {
  tier: Tier;
  name: string;
  accent: number;
  body: number;
  pieces: Piece[];
  eyes: number;
  cheeks: number;
};

const white = 0xffffff, ink = 0x141414, slate = 0x494949, steel = 0x858585;
const pink = 0xff76b7, red = 0xff324a, orange = 0xff8026, gold = 0xffdf31;
const mint = 0x37ffc6, cyan = 0x29e8ff, violet = 0xb27aff;
// Negative material uses the model's signature accent.
export const dye = -1;
type Place = (...piece: Piece) => void;
function model(name: string, tier: Tier, accent: number, body: number, sculpt: (add: Place, pair: Place) => void,
  eyes = 0, cheeks = pink): Model {
  const pieces: Piece[] = [];
  const add: Place = (...part) => pieces.push(part);
  const pair: Place = (ink, x, ...rest) => { add(ink, x, ...rest); add(ink, -x, ...rest); };
  sculpt(add, pair);
  return { name, tier, accent, body, pieces, eyes, cheeks };
}

function leaves(add: Place) {
  add(ink, 0, 12, 0, 2, 5, 2);
  for (const side of [-1, 1]) {
    const rise = side > 0 ? 1 : 0;
    add(dye, 2 * side, 14, 0, 4, 3, 3);
    add(dye, 4 * side, 16 + rise, 0, 4, 4 + rise, 4, 1);
    add(dye, 7 * side, 18 + rise, 0, 3, 4, 3);
    add(white, 5 * side, 18 + rise, 1, 2, 1, 2);
  }
}

export const friend = model('Pip', 'Classic', white, 0xff85cb, leaves, 0, 0xff338f);

// Save IDs 1–24 belong to gem chests. A zone's four story friends
// grant the model at zoneModelStart + its zero-based zone index.
export const zoneModelStart = 25;
export const completionModelStart = zoneModelStart + zones.length;

// IDs are saved. Append new models to the end to preserve existing collections.
export const models: Model[] = [
  model('Sprout', 'Classic', 0xbaff00, white, leaves),
  model('Mochi', 'Classic', pink, white, (add, pair) => {
    pair(white, 5, 15, 0, 6, 14, 5, 1);
    pair(dye, 5, 16, 2.5, 3, 8, 1);
    add(white, 0, -4, -11, 8, 8, 7, 2);
    add(pink, 0, -1, 10.5, 2, 1, 1);
  }),
  model('Mittens', 'Classic', pink, slate, (add, pair) => {
    pair(slate, 6, 11, 0, 7, 6, 6, 1);
    pair(slate, 7, 15, 0, 4, 3, 4);
    pair(dye, 6, 12, 3, 3, 3, 1);
    add(white, 0, -4, 10, 9, 6, 1, .5);
    add(pink, 0, -2, 11, 2, 2, 1);
    add(slate, 6, -6, -11, 10, 4, 4);
    add(slate, 11, -1, -11, 4, 13, 4);
    add(white, 11, 7, -11, 4, 5, 4, 1);
  }, white),
  model('Flick', 'Classic', orange, white, (add, pair) => {
    add(dye, 0, 7, 0, 21, 8, 21, 2);
    pair(dye, 8, 12, -1, 6, 6, 6, 1);
    pair(ink, 9, 16, -1, 4, 3, 4);
    pair(white, 8, 12, 2, 3, 3, 1);
    pair(dye, 10, 1, 0, 1, 7, 15);
    add(white, 0, -3, 11, 8, 5, 4, 1);
    add(ink, 0, -1, 13, 3, 2, 2);
    add(dye, 5, -4, -11, 10, 6, 6, 1);
    add(dye, 9, 1, -12, 7, 12, 7, 1);
    add(white, 9, 8, -12, 7, 5, 7, 1);
  }),
  model('Bao', 'Classic', mint, white, (add, pair) => {
    pair(ink, 8, 10, -1, 8, 8, 6, 2);
    pair(ink, 4, 1, 10, 6, 7, 1, .5);
    add(ink, 0, -2, 10, 2, 2, 1);
    add(dye, 7, -5, 11, 6, 2, 2);
    add(dye, 10, -4, 11, 4, 3, 2, 1);
    add(ink, 0, -5, -10, 6, 6, 4, 1);
  }, white),
  model('Honey', 'Rare', gold, white, (add, pair) => {
    add(dye, 0, 5, 0, 21, 11, 21, 3);
    add(ink, 0, 5, 0, 22, 12, 6, 1);
    pair(ink, 5, 13, 4, 2, 6, 2);
    pair(dye, 5, 16, 4, 4, 4, 4, 1);
    pair(white, 11, 4, -6, 8, 11, 4, 2);
    add(ink, 0, 1, -11, 5, 5, 4, 1);
  }),
  model('Waddle', 'Classic', orange, 0x383838, (add, pair) => {
    add(white, 0, -1, 9, 16, 14, 4, 2);
    add(dye, 0, -1, 12, 6, 3, 4, 1);
    pair(0x616161, 11, -1, 0, 5, 13, 8, 1);
    pair(dye, 5, -9, 7, 6, 2, 8);
    add(slate, 0, 11, -1, 4, 6, 7, 1);
  }),
  model('Lotl', 'Rare', 0xff427f, 0xffcae4, (add, pair) => {
    pair(dye, 11, 1, 1, 4, 11, 4, 1);
    pair(dye, 13, 1, 1, 8, 3, 4, 1);
    pair(dye, 13, 7, 1, 5, 4, 4, 1);
    pair(dye, 13, -5, 1, 5, 4, 4, 1);
    pair(pink, 15, 9, 1, 3, 4, 3);
    pair(pink, 15, -7, 1, 3, 4, 3);
    add(pink, 0, 1, -11, 4, 13, 4, 1);
    add(dye, 0, 2, -14, 3, 7, 4, 1);
  }),
  model('Morel', 'Classic', red, white, (add, pair) => {
    add(ink, 0, 9, 0, 24, 3, 24, 1);
    add(dye, 0, 12, 0, 27, 6, 27, 3);
    add(dye, 0, 15, 0, 20, 6, 20, 3);
    add(white, 0, 18, 0, 6, 1, 6);
    pair(white, 8, 16, 5, 4, 2, 4);
    pair(white, 5, 13, 13, 4, 3, 1);
    pair(white, 7, 13, -13, 3, 3, 1);
    pair(white, 13, 13, -3, 1, 3, 4);
  }),
  model('Pond', 'Classic', 0x93ef44, white, (add, pair) => {
    add(dye, 0, 7, 0, 22, 9, 22, 3);
    pair(dye, 6, 12, 6, 8, 8, 8, 2);
    pair(white, 6, 12, 10, 6, 6, 2, 1);
    pair(ink, 6, 12, 11, 3, 4, 1);
  }),
  model('Peep', 'Classic', red, 0xffe64d, (add, pair) => {
    add(dye, 0, 12, 0, 4, 5, 13, 1);
    add(dye, 0, 15, -2, 4, 4, 5, 1);
    add(orange, 0, -1, 11, 4, 3, 4, 1);
    pair(white, 10, -1, 0, 4, 8, 10, 2);
    add(white, 0, 2, -10, 6, 8, 6, 1);
  }),
  model('Rex', 'Rare', mint, white, (add, pair) => {
    add(dye, 0, 6, 0, 22, 11, 22, 3);
    for (const z of [-8, -2, 4]) add(ink, 0, 13, z, 4, 6, 4, 1);
    add(dye, 0, -4, -11, 10, 8, 8, 2);
    add(dye, 0, -3, -16, 6, 5, 5, 1);
    pair(white, 6, 0, 11, 2, 4, 2);
    pair(ink, 5, 6, 11, 2, 2, 1);
  }),
  model('Draco', 'Legendary', violet, white, (add, pair) => {
    add(dye, 0, 7, 0, 22, 8, 22, 3);
    pair(gold, 6, 12, 0, 4, 5, 5);
    pair(gold, 8, 15, -1, 3, 4, 4);
    pair(slate, 11, 3, -7, 7, 10, 4, 1);
    pair(slate, 15, 7, -7, 5, 10, 4, 1);
    pair(dye, 13, 4, -5, 6, 6, 1);
    pair(dye, 16, 8, -5, 3, 6, 1);
    pair(dye, 13, 6, -9, 5, 5, 1);
    add(dye, 0, 0, -10, 6, 14, 4, 1);
  }),
  model('Nimbus', 'Epic', gold, 0x3d3d3d, (add, pair) => {
    add(white, 0, 12, 0, 13, 11, 14, 3);
    pair(white, 8, 9, 0, 11, 9, 14, 3);
    for (const side of [-1, 1]) {
      add(dye, side * 11, 3, 4, 3, 6, 3);
      add(dye, side * 13, 0, 4, 6, 2, 3);
      add(dye, side * 14, -3, 4, 3, 5, 3);
    }
  }, white),
  model('Orbit', 'Epic', cyan, white, (add, pair) => {
    add(ink, 0, 1, 9, 18, 13, 5, 2);
    add(white, -4, 5, 11.5, 5, 1, 1);
    pair(steel, 10, 0, 0, 4, 11, 10, 2);
    pair(dye, 12, 0, 0, 2, 7, 6, 1);
    add(steel, 0, 0, -11, 14, 14, 6, 1);
    pair(white, 5, 0, -14, 5, 12, 4, 1);
    pair(dye, 5, 0, -16, 5, 4, 1);
  }, dye, steel),
  model('Chip', 'Rare', mint, 0xe0e0e0, (add, pair) => {
    add(ink, 0, 11, 0, 7, 2, 7);
    add(steel, 0, 14, 0, 2, 6, 2);
    add(dye, 0, 18, 0, 6, 6, 6, 1);
    pair(ink, 11, 1, 0, 4, 9, 8, 1);
    pair(dye, 13, 1, 0, 1, 5, 4);
    add(ink, 0, 1, 10, 15, 7, 2, 1);
    for (const x of [-4, 0, 4]) add(steel, x, 0, -10, 2, 7, 1);
  }, dye, steel),
  model('Stereo', 'Rare', 0xff46e1, white, (add, pair) => {
    add(ink, 0, 11, 0, 21, 3, 5, 1);
    pair(ink, 10, 7, 0, 3, 9, 5, 1);
    pair(dye, 12, 0, 0, 6, 12, 11, 2);
    pair(ink, 15, 0, 0, 1, 6, 5);
    add(ink, 0, 2, 10, 21, 3, 2);
    pair(ink, 5, 0, 10, 7, 6, 2);
    pair(dye, 5, 2, 11, 3, 1, 1);
  }, white),
  model('Saucer', 'Epic', cyan, 0xdacaff, (add, pair) => {
    // Merge adjacent voxel rows of equal width so every layer has a
    // circular footprint without drawing hundreds of individual cubes.
    function disc(colour: number, bottom: number, height: number, radius: number) {
      const extent = Math.floor(radius);
      const reach = (z: number) => Math.floor(Math.sqrt(radius * radius - z * z));
      for (let z = -extent; z <= extent;) {
        const start = z, half = reach(z++);
        while (z <= extent && reach(z) === half) z++;
        add(colour, 0, bottom + height / 2, (start + z - 1) / 2, half * 2 + 1, height, z - start);
      }
    }
    disc(ink, 8, 1, 13.4);
    disc(ink, 9, 1, 14.6);
    disc(dye, 10, 2, 15.5);
    disc(white, 12, 1, 13.3);
    disc(white, 13, 1, 11.3);
    disc(0x363636, 14, 3, 7.6);
    disc(0x363636, 17, 1, 6.7);
    disc(0x363636, 18, 1, 5.6);
    disc(0x363636, 19, 1, 3.9);
    pair(dye, 3, 15.5, 7, 2, 3, 2);
    add(steel, -3, 18, 4.5, 2, 2, 2);
    add(white, -2, 18.5, 5, 1, 1, 2);
  }),
  model('Hex', 'Epic', violet, white, (add) => {
    add(slate, 0, 9, 0, 27, 3, 26, 1);
    add(dye, 0, 11, 0, 16, 3, 16, 1);
    add(0x393939, -1, 14, 0, 13, 5, 13, 2);
    add(slate, -3, 17, 0, 9, 5, 9, 1);
    add(0x393939, -6, 20, 0, 7, 4, 6, 1);
    add(gold, -10, 19, 0, 4, 4, 4, 1);
    add(gold, 0, 11, 8, 4, 4, 2);
  }),
  model('Ember', 'Epic', orange, slate, (add, pair) => {
    add(red, 0, 10, 0, 17, 7, 16, 2);
    pair(red, 7, 13, 0, 5, 8, 6, 1);
    add(dye, -1, 14, 0, 10, 10, 10, 2);
    add(dye, 1, 19, -2, 6, 6, 7, 1);
    add(gold, -1, 14, 5, 5, 7, 5, 1);
  }, gold, orange),
  model('Beacon', 'Rare', gold, white, (add) => {
    add(dye, 0, 10, 0, 22, 8, 22, 3);
    add(dye, 0, 7, 2, 24, 2, 24, 1);
    add(dye, 0, 14, 0, 4, 3, 17, 1);
    add(ink, 0, 11, 10, 10, 10, 6, 2);
    add(white, 0, 11, 13, 6, 6, 2, 1);
  }),
  model('Pickle', 'Classic', pink, 0x5cff97, (add, pair) => {
    for (const x of [-5, 0, 5]) add(white, x, 10, -4, 1, 5, 1);
    pair(0x5cff97, 12, 0, 0, 6, 5, 6, 1);
    pair(0x5cff97, 15, 4, 0, 6, 11, 6, 2);
    for (const s of [-1, 1]) {
      add(dye, 4 + 3 * s, 12, 3, 5, 5, 5, 1);
      add(dye, 4, 12, 3 + 3 * s, 5, 5, 5, 1);
    }
    add(gold, 4, 14, 3, 4, 4, 4, 1);
  }),
  model('Shortcake', 'Rare', pink, white, (add, pair) => {
    add(dye, 0, 8, 0, 22, 5, 22, 2);
    pair(dye, 6, 5, 10, 3, 5, 2, 1);
    add(white, 0, 12, 0, 14, 5, 14, 2);
    add(red, 0, 16, 0, 9, 8, 9, 2);
    add(white, -2, 18, 4, 2, 2, 1);
    add(0x58ef42, 2, 20, 0, 6, 2, 4, 1);
    pair(gold, 9, 11, 0, 2, 1, 4);
  }),
  model('Glacier', 'Legendary', cyan, 0xe1f9ff, (add, pair) => {
    pair(dye, 6, 12, 0, 6, 8, 7, 1);
    pair(dye, 8, 17, 0, 4, 6, 5, 1);
    pair(white, 9, 20, 0, 3, 4, 3, 1);
    pair(dye, 11, 3, 0, 5, 7, 5, 1);
    pair(cyan, 14, 6, 0, 4, 6, 4, 1);
    add(dye, 0, -5, 0, 21, 4, 21, 2);
  }, 0, cyan),
  model('Skipper', 'Classic', cyan, white, (add, pair) => {
    add(ink, 0, 8, 2, 20, 3, 21, 1);
    add(white, 0, 12, 0, 24, 6, 22, 2);
    add(dye, 0, 10, 0, 23, 2, 22, 1);
    add(gold, 0, 13, 11, 5, 5, 2, 1);
    pair(dye, 3, -6, 10, 5, 4, 3, 1);
    add(ink, 0, -6, 11, 3, 3, 3);
  }),
  model('Acorn', 'Legendary', zones[0].rgb, white, (add, pair) => {
    // A charcoal squirrel's curled brush and a fresh oak shoot.
    add(slate, 0, 7, 0, 21, 9, 21, 3);
    pair(slate, 8, 11, 1, 6, 8, 5, 1);
    pair(pink, 8, 11, 3.5, 3, 4, 1);
    add(ink, 0, 0, 10.5, 3, 2, 1);
    pair(white, 1, -3, 10.5, 2, 3, 1);
    add(slate, 6, -4, -11, 10, 9, 7, 2);
    add(slate, 10, 3, -9, 8, 15, 8, 2);
    add(white, 10, 10, -9, 8, 4, 8, 1);
    add(slate, 6, 14, -9, 13, 6, 7, 2);
    add(ink, 0, 13, 3, 2, 5, 2);
    add(dye, -2, 16, 3, 6, 4, 4, 1);
    add(dye, -5, 18, 3, 4, 3, 4, 1);
    add(dye, 2, 15, 3, 5, 3, 3, 1);
  }),
  model('Prism', 'Legendary', zones[1].rgb, white, (add, pair) => {
    // Twin skyglass lenses, each with a raised rim and glint.
    add(slate, 0, 1, 0, 22, 4, 22, 1);
    pair(ink, 4, 1, 10, 10, 11, 5, 2);
    pair(dye, 4, 1, 12, 7, 9, 3, 1);
    pair(white, 6, 4, 14, 2, 2, 1);
    pair(steel, 11, 1, 0, 3, 7, 7, 1);
    add(ink, 0, 10, 0, 16, 4, 10, 1);
    for (const x of [-5, 0, 5]) {
      const h = x === 0 ? 9 : 5;
      add(dye, x, 11 + h / 2, 0, 5, h, 5, 1);
      add(white, x, 11 + h, 0, 3, 3, 3, 1);
    }
  }, 0, 0x1561c2),
  model('Stoker', 'Legendary', zones[2].rgb, slate, (add, pair) => {
    add(ink, 0, 8, 0, 22, 5, 22, 1);
    add(dye, 0, 8, 0, 23, 2, 23, 1);
    pair(slate, 6, 14, -3, 6, 10, 7, 1);
    pair(ink, 6, 18, -3, 8, 4, 9, 1);
    pair(dye, 6, 20, -3, 5, 1, 6);
    add(ink, 0, -6, 10, 16, 6, 4, 1);
    for (const x of [-4, 0, 4]) {
      add(dye, x, -6, 12, 2, 4, 1);
      add(gold, x, -7, 12.5, 2, 2, 1);
    }
    pair(ink, 10, 0, 0, 3, 10, 10, 1);
    pair(steel, 12, 0, 0, 2, 6, 6, 1);
  }, white, orange),
  model('Floe', 'Legendary', zones[3].rgb, white, (add, pair) => {
    pair(white, 8, 11, -1, 8, 8, 6, 2);
    pair(dye, 8, 11, 2, 4, 4, 2, 1);
    add(0xdcdcdc, 0, -2, 11, 8, 5, 4, 1);
    add(ink, 0, 0, 13, 4, 2, 2);
    add(dye, 0, -6, 0, 23, 5, 23, 2);
    add(0x399bff, 0, -6, 0, 24, 1, 24, .5);
    add(dye, 9, -6, 10, 6, 6, 5, 1);
    add(dye, 12, -4, 3, 4, 5, 13, 1);
    add(dye, 13, -1, -5, 4, 5, 7, 1);
    add(white, 13, -1, -9, 4, 5, 3, 1);
  }),
  model('Gust', 'Legendary', zones[4].rgb, white, (add, pair) => {
    // Split kite sails with dark spars and twin ribbons.
    pair(ink, 11, 6, -5, 13, 2, 4);
    for (let i = 0; i < 4; i++) {
      const r = 8 - 2 * i;
      pair(i % 2 ? white : dye, 10 + i * 2, 6, -5, 3, r * 2, 3);
    }
    pair(dye, 11, -2, -8, 2, 8, 2);
    pair(dye, 11, -6, -10, 6, 4, 4, 1);
    add(ink, 0, 6, 0, 22, 4, 22, 1);
    add(dye, 0, 10, 0, 17, 6, 17, 2);
    add(ink, 0, 14, 0, 2, 5, 2);
    add(dye, 3, 17, 0, 9, 4, 2);
    add(dye, 8, 19, 0, 5, 3, 2);
  }),
  model('Ding', 'Legendary', zones[5].rgb, 0x323232, (add, pair) => {
    add(ink, 0, 6, 0, 26, 3, 25, 1);
    add(dye, 0, 8, 0, 26, 3, 25, 1);
    add(dye, 0, 11, 0, 20, 8, 19, 3);
    add(gold, 0, 10, 0, 21, 2, 20, 1);
    pair(dye, 4, 17, 0, 2, 7, 3);
    add(gold, 0, 21, 0, 10, 2, 3);
    add(white, -5, 12, 9.5, 3, 3, 1);
    add(dye, 0, -5, 0, 21, 2, 21, 1);
    add(gold, 0, -6, 11, 5, 5, 5, 2);
  }, white, gold),
  model('Eclipse', 'Legendary', zones[6].rgb, 0x313131, (add, pair) => {
    add(dye, 0, 8, 0, 22, 6, 22, 2);
    add(ink, 0, 8, 0, 23, 2, 23, 1);
    add(dye, -4, 15, 0, 5, 10, 5, 1);
    add(dye, -1, 12, 0, 8, 5, 5, 1);
    add(dye, -1, 20, 0, 6, 3, 4, 1);
    add(dye, 3, 14, 0, 6, 4, 4, 1);
    add(gold, 6, 18, 0, 2, 6, 2);
    add(gold, 6, 18, 0, 6, 2, 2);
    pair(dye, 11, 0, -4, 4, 11, 9, 1);
    pair(white, 13, 2, -4, 1, 3, 3);
  }, white, violet),
  model('Nectar', 'Legendary', zones[7].rgb, white, add => {
    for (let i = 0; i < 3; i++) {
      const w = 24 - 4 * i;
      add(i === 1 ? 0xffaf12 : dye, 0, 7 + i * 4, 0, w, 5, w, 2);
    }
    add(orange, 0, 7, -12, 8, 6, 2, 1);
    add(ink, 0, 7, -13, 5, 5, 1);
    add(dye, -8, 4, 11, 3, 6, 3, 1);
    add(dye, 9, 3, 9, 3, 8, 3, 1);
    for (const side of [-1, 1]) {
      add(white, side * 4, 18, 0, 5, 4, 5, 1);
      add(white, 0, 18, side * 4, 5, 4, 5, 1);
    }
    add(orange, 0, 20, 0, 6, 4, 6, 1);
  }),
  model('Pinch', 'Legendary', zones[8].rgb, white, (add, pair) => {
    add(dye, 0, 7, 0, 22, 8, 22, 3);
    pair(slate, 5, 13, 0, 2, 6, 2);
    pair(dye, 6, 16, 0, 5, 5, 5, 2);
    pair(dye, 11, -2, 0, 7, 4, 5, 1);
    pair(dye, 14, 1, 2, 7, 7, 7, 2);
    pair(dye, 16, 7, 2, 3, 10, 6, 1);
    pair(dye, 12, 6, 4, 2, 6, 5, 1);
    pair(white, 16, 11, 2, 3, 3, 6, 1);
    pair(white, 12, 8, 4, 2, 3, 5, 1);
    for (const z of [-5, 0, 5]) pair(dye, 10, -7, z, 5, 4, 3, 1);
  }),
  model('Glimmer', 'Legendary', zones[9].rgb, white, (add, pair) => {
    add(ink, 0, 6, 0, 23, 3, 23, 1);
    add(dye, 0, 11, 0, 23, 9, 23, 3);
    for (const y of [9, 12]) add(0xff278f, 0, y, 0, 24, 1, 24, .5);
    add(ink, 0, 16, 0, 17, 3, 17, 1);
    add(gold, 0, 18, 0, 7, 3, 7, 1);
    for (const side of [-1, 1]) pair(white, 2, 11 + side * 2, 12, 3, 3, 1);
    add(gold, 0, 11, 13, 4, 4, 2, 1);
    pair(gold, 11, 3, 7, 3, 5, 3, 1);
    pair(dye, 12, -3, 7, 4, 8, 4, 1);
    pair(gold, 12, -1, 7, 5, 2, 5, 1);
  }),
  model('Caldera', 'Legendary', zones[10].rgb, slate, (add, pair) => {
    add(dye, 0, 6, 0, 22, 3, 22, 1);
    for (let i = 0; i < 3; i++) {
      const w = 24 - 5 * i;
      add(i === 1 ? slate : ink, 0, 9 + i * 3, 0, w, 4, w, 1);
      add(dye, 4 - i, 10 + i * 3, w / 2, 4, 4, 3, 1);
      add(dye, i - 3, 10 + i * 3, -w / 2, 4, 4, 3, 1);
      pair(dye, w / 2, 10 + i * 3, -3, 3, 4, 4, 1);
    }
    add(dye, 0, 17, 0, 12, 2, 12, 1);
    add(orange, 0, 18, 0, 8, 2, 8, 1);
    add(gold, 0, 19, 0, 4, 2, 4);
    pair(ink, 10, 1, 0, 4, 8, 10, 1);
    pair(dye, 10, 3, -3, 4, 8, 3, 1);
  }, gold, red),
  model('Pippin', 'Legendary', zones[11].rgb, gold, (add, pair) => {
    pair(gold, 5, 8, 0, 11, 8, 18, 3);
    add(ink, 0, 14, 0, 3, 8, 3);
    add(ink, -2, 18, 0, 5, 3, 3);
    add(dye, 4, 17, 0, 8, 5, 6, 1);
    add(dye, 8, 19, 0, 5, 4, 5, 1);
    add(white, -5, 7, 9, 4, 3, 2, 1);
    // Layered white flight feathers and a pair of sparkles.
    for (let i = 0; i < 3; i++) {
      pair(white, 10 + i * 3, i * 4, -3, 3, 12, 5, 1);
      pair(0xe2e2e2, 10 + i * 3, i * 4, -5, 3, 8, 3, 1);
    }
    pair(white, 10, 0, 1, 1, 6, 2);
    pair(white, 10, 0, 1, 1, 2, 6);
  }, 0, orange),
  // The original sprout in full flower. The blossom tilts towards the
  // player so the centre reads from the front as well as overhead.
  model('Bloom', 'Legendary', 0xbaff29, white, (add, pair) => {
    pair(0x72ce26, 7, 9, -1, 10, 5, 8, 1);
    pair(dye, 11, 11, -2, 7, 4, 7, 1);
    pair(dye, 14, 13, -3, 4, 3, 5, 1);
    add(0x72ce26, 0, 10, -6, 9, 5, 8, 1);
    add(dye, 0, 12, -10, 7, 4, 6, 1);
    for (const [x, y, z] of [[5, 17, -4], [9, 13, 3], [5, 9, 9]]) {
      pair(0xff408d, x, y - 1, z - 1, 9, 7, 8, 2);
      pair(pink, x, y, z, 9, 7, 8, 2);
      pair(0xffdeef, x, y + 2, z + 2, 7, 4, 5, 1);
    }
    add(orange, 0, 13, 4, 11, 8, 9, 2);
    add(gold, 0, 15, 6, 9, 7, 8, 2);
    add(white, -2, 17, 9, 3, 2, 2);
    pair(0x72ce26, 10, -5, -1, 5, 5, 10, 1);
    pair(dye, 12, -3, 0, 5, 5, 8, 1);
    pair(dye, 14, -1, 1, 3, 4, 5, 1);
  }, 0, 0xff408d),
  model('Jackpot', 'Legendary', 0xff44d7, 0x373737, (add, pair) => {
    // The screen wraps around the expression. The joystick and two
    // buttons sit on a broad panel with contrasting side rails.
    add(dye, 0, 0, 10, 21, 15, 3, 1);
    add(0x080808, 0, 0, 11, 18, 12, 3, 1);
    pair(ink, 10, 0, 0, 4, 15, 19, 1);
    pair(dye, 12, 1, 0, 2, 11, 10, 1);
    pair(cyan, 13, 1, 0, 1, 7, 2);
    pair(cyan, 13, 1, 0, 1, 2, 7);
    add(dye, 0, 8, 1, 25, 4, 23, 1);
    add(ink, 0, 10, 1, 23, 4, 21, 1);
    add(cyan, 0, 9, 12, 14, 2, 2);
    add(steel, -5, 12, 1, 7, 1, 7);
    add(white, -5, 15, 1, 2, 7, 2);
    add(dye, -5, 18.5, 1, 8, 7, 8, 2);
    add(white, -7, 20, 4, 2, 2, 2);
    add(cyan, 4, 13, 4, 5, 3, 5, 1);
    add(gold, 7, 13, -3, 5, 3, 5, 1);
    add(dye, 0, -7, 0, 25, 3, 21);
    add(ink, 0, 0, -10, 16, 10, 2, 1);
    for (let i = -2; i <= 2; i++) {
      const height = [5, 8, 3][Math.abs(i)];
      add(i % 2 ? cyan : dye, i * 3, -4 + height / 2, -11, 2, height, 1);
    }
    add(gold, 0, -7, 11, 6, 4, 2);
    add(ink, 0, -7, 12, 4, 1, 1);
  }, cyan, 0xff44d7),
  model('Solstice', 'Legendary', 0xffda23, 0x262626, (add, pair) => {
    // Each flight feather rises behind the one before it. Both faces
    // of the wing carry the sunset gradient, even in a forward roll.
    for (let i = 0; i < 3; i++) {
      const x = 9 + 3 * i, y = -2 + 4 * i, z = -1 - i;
      pair(red, x, y, z, 5, 14, 7, 1);
      pair(orange, x, y + 3, z, 5, 12, 8, 1);
      pair(dye, x, y + 6, z, 5, 9, 9, 1);
      pair(white, x, y + 10, z, 4, 4, 7, 1);
    }
    add(orange, 0, 7, 0, 21, 7, 21, 2);
    add(dye, 0, 7, 5, 18, 5, 13, 1);
    add(white, 0, 7, 11, 3, 6, 3, 1);
    add(white, 0, 7, 11, 7, 2, 3);
    add(red, 0, 11, -3, 11, 9, 11, 2);
    add(orange, -1, 14, -3, 8, 8, 10, 2);
    add(dye, -1, 17, -5, 5, 7, 7, 1);
    add(white, 1, 20, -6, 4, 4, 4, 1);
    add(dye, 4, 13, -4, 4, 6, 8, 1);
    add(white, 5, 16, -5, 3, 4, 5, 1);
    add(dye, 0, -2, 11, 4, 3, 4, 1);
    add(orange, 0, -4, 11, 2, 2, 2);
    add(red, 0, -6, -1, 19, 5, 20, 1);
    add(orange, 0, -3, -10, 10, 12, 5, 1);
    add(dye, 0, -2, -12, 7, 8, 4, 1);
    add(white, 0, 0, -14, 3, 4, 2);
  }, 0xffef6a, 0xff5936),
];
