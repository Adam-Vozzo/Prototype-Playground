/** The index of models that stand still. */
import type { Shape } from '../look/mesh';
import { HOME, SMALL } from './parts1';
import { HEATING } from './parts2';
import { ROOFS } from './parts3';
import { FLOORS, LANDING } from './parts4';
import type { PartDef } from './shapes';

export const PARTS: Record<string, PartDef> = { ...HOME, ...SMALL, ...HEATING, ...ROOFS, ...FLOORS, ...LANDING };
export const PART_SETS: Record<string, string[]> = { residential: [...Object.keys(HOME), ...Object.keys(SMALL)], heating: Object.keys(HEATING), roofs: Object.keys(ROOFS), floors: Object.keys(FLOORS), landing: Object.keys(LANDING) };

const made = new Map<string, Shape>();
/** One copy of each model, kept for as long as the page is open. */
export function part(id: string): Shape {
  let s = made.get(id);
  if (!s) made.set(id, (s = PARTS[id].make()));
  return s;
}
