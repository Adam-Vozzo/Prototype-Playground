// STUB(foundation): replace this file
// Owner: ecosystem (assignment 10). `SpeciesRegistry` and the relationship table of
// CREATURES.md 1.2. The stub keeps registered defs and an all-IGNORES table. Node-safe.
import { SPECIES_COUNT, type SpeciesDef, type SpeciesRegistry } from '../contracts';

export function createRegistry(): SpeciesRegistry {
  const defs: (SpeciesDef | undefined)[] = new Array(SPECIES_COUNT).fill(undefined);
  return {
    defs,
    relType: new Uint8Array(SPECIES_COUNT * (SPECIES_COUNT + 1)),
    relK: new Uint8Array(SPECIES_COUNT * (SPECIES_COUNT + 1)),
    register(def) { defs[def.id] = def; },
  };
}
