// STUB(foundation): replace this file
// Owner: machines (assignment 4). The list of machine painters; core/game.ts registers each as
// `machine:<kind>` with the Baker. Each painter lives in bake/machines/<kind>.ts and exports
// `paint: PropPainter`. Node-safe.
import type { PropPainter } from '../../contracts';

export interface MachineEntry {
  readonly kind: string;          // the `kind=` of a room's `machine` prop, e.g. 'sluice-gate'
  readonly paint: PropPainter;
}

export const MACHINES: readonly MachineEntry[] = [];
