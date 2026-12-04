// The list of species: core/sim.ts registers each with the SpeciesRegistry. Each species lives
// in species/<name>.ts and exports `def: SpeciesDef`.
// Owner: species (assignment 13). Node-safe, erasable syntax.
import type { SpeciesDef } from '../contracts';
import { def as float } from './float';
import { def as stud } from './stud';
// LINTEL (assignment 13b) is added next, here and in the list below:
//   import { def as lintel } from './lintel';

export const SPECIES_DEFS: readonly SpeciesDef[] = [
  float,
  stud,
  // lintel,   <- LINTEL (assignment 13b): add when species/lintel.ts lands
];
