// STUB(foundation): replace this file
// Owner: world data (assignment 2). The validator rules of WORLD.md 4.3 and ENGINE.md 4.5.
// The stub checks nothing. The report shape is the owner's to define. Node-safe.
import type { WorldDef } from '../contracts';

export interface ValidationReport {
  ok: boolean;
  errors: string[];
  warnings: string[];
  text: string;                   // the printed report (WORLD.md 5.5)
}

export function validate(def: WorldDef): ValidationReport {
  return { ok: true, errors: [], warnings: [], text: `stub validator: ${def.rooms.length} rooms, nothing checked` };
}
