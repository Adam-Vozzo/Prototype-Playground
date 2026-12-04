// The species registry and the relationship table of CREATURES.md 1.2.
// Owner: ecosystem (assignment 10). Node-safe, erasable syntax.
//
// relType[observer * 8 + target] is the REL letter, relK the intensity 0..9 x 28; target is a
// SpeciesId or GROWTH (7). Rows are the observer, one-way. Context filters (hunger scales EATS,
// a full mouth cancels it, unseen = not in the table) are the species' own (kit/brain.ts).
// Two cells carry a second, conditional answer that the table cannot hold; the species apply
// them: Float on the player "L3, F6 when it moves under", Stud on the player "L2, F5 on shade".
import { GROWTH, REL, SPECIES, SPECIES_COUNT, type SpeciesDef, type SpeciesRegistry } from '../contracts';

const S = SPECIES;
const COLS8 = SPECIES_COUNT + 1;

/** [observer, target, REL, intensity 0..9] */
const TABLE: readonly (readonly [number, number, number, number])[] = [
  // Float
  [S.FLOAT, GROWTH, REL.EATS, 7], [S.FLOAT, S.FLOAT, REL.COMPETES, 2], [S.FLOAT, S.STUD, REL.IGNORES, 0],
  [S.FLOAT, S.PLAYER, REL.LURED, 3], [S.FLOAT, S.TURNKEY, REL.FEARS, 7], [S.FLOAT, S.LINTEL, REL.FEARS, 8],
  [S.FLOAT, S.SHUTTER, REL.FEARS, 9], [S.FLOAT, S.CAISSON, REL.IGNORES, 0],
  // Stud
  [S.STUD, GROWTH, REL.EATS, 8], [S.STUD, S.FLOAT, REL.IGNORES, 0], [S.STUD, S.STUD, REL.COMPETES, 3],
  [S.STUD, S.PLAYER, REL.LURED, 2], [S.STUD, S.TURNKEY, REL.FEARS, 8], [S.STUD, S.LINTEL, REL.IGNORES, 0],
  [S.STUD, S.SHUTTER, REL.IGNORES, 0], [S.STUD, S.CAISSON, REL.UNEASY, 2],
  // Caisson
  [S.CAISSON, GROWTH, REL.EATS, 9], [S.CAISSON, S.SHUTTER, REL.UNEASY, 2],
  // Player
  [S.PLAYER, GROWTH, REL.EATS, 4], [S.PLAYER, S.FLOAT, REL.EATS, 6], [S.PLAYER, S.STUD, REL.EATS, 7],
  [S.PLAYER, S.TURNKEY, REL.FEARS, 8], [S.PLAYER, S.LINTEL, REL.FEARS, 9], [S.PLAYER, S.SHUTTER, REL.FEARS, 9],
  [S.PLAYER, S.CAISSON, REL.IGNORES, 0],
  // Turnkey
  [S.TURNKEY, GROWTH, REL.IGNORES, 0], [S.TURNKEY, S.FLOAT, REL.EATS, 5], [S.TURNKEY, S.STUD, REL.EATS, 8],
  [S.TURNKEY, S.PLAYER, REL.EATS, 7], [S.TURNKEY, S.TURNKEY, REL.UNEASY, 4], [S.TURNKEY, S.LINTEL, REL.FEARS, 7],
  [S.TURNKEY, S.SHUTTER, REL.FEARS, 9], [S.TURNKEY, S.CAISSON, REL.UNEASY, 3],
  // Lintel
  [S.LINTEL, GROWTH, REL.IGNORES, 0], [S.LINTEL, S.FLOAT, REL.EATS, 8], [S.LINTEL, S.STUD, REL.IGNORES, 0],
  [S.LINTEL, S.PLAYER, REL.EATS, 8], [S.LINTEL, S.TURNKEY, REL.EATS, 3], [S.LINTEL, S.LINTEL, REL.UNEASY, 5],
  [S.LINTEL, S.SHUTTER, REL.FEARS, 8], [S.LINTEL, S.CAISSON, REL.UNEASY, 4],
  // Shutter
  [S.SHUTTER, GROWTH, REL.IGNORES, 0], [S.SHUTTER, S.FLOAT, REL.EATS, 7], [S.SHUTTER, S.STUD, REL.IGNORES, 0],
  [S.SHUTTER, S.PLAYER, REL.EATS, 9], [S.SHUTTER, S.TURNKEY, REL.EATS, 5], [S.SHUTTER, S.LINTEL, REL.EATS, 6],
  [S.SHUTTER, S.SHUTTER, REL.UNEASY, 6], [S.SHUTTER, S.CAISSON, REL.FEARS, 3],
];

/** Context the table cannot hold (CREATURES.md 1.2), for the species and the debug overlay. */
export const REL_NOTES: Readonly<Record<string, string>> = {
  'float>player': 'L3, F6 when it moves under',
  'stud>player': 'L2, F5 on shade',
  'stud>caisson': 'U2: clamps as it passes',
  'turnkey>float': 'E5: stranded only',
  'turnkey>turnkey': 'U4: rival, spaced 60 px',
  'lintel>lintel': 'U5: spaced one arch',
  'shutter>turnkey': 'E5: drowned only',
  'shutter>lintel': 'E6: in water over 45 px',
  'shutter>caisson': 'F3: yields',
};

export function fillRelations(relType: Uint8Array, relK: Uint8Array): void {
  relType.fill(REL.IGNORES);
  relK.fill(0);
  for (const [o, t, rel, k] of TABLE) {
    relType[o * COLS8 + t] = rel;
    relK[o * COLS8 + t] = k * 28;
  }
}

export function createRegistry(): SpeciesRegistry {
  const defs: (SpeciesDef | undefined)[] = new Array(SPECIES_COUNT).fill(undefined);
  const relType = new Uint8Array(SPECIES_COUNT * COLS8);
  const relK = new Uint8Array(SPECIES_COUNT * COLS8);
  fillRelations(relType, relK);
  return {
    defs, relType, relK,
    register(def) {
      if (def.id <= 0 || def.id >= SPECIES_COUNT) throw new Error(`registry: species id ${def.id} out of range`);
      defs[def.id] = def;
    },
  };
}
