// The list of machine painters (ENGINE.md 1, assignment 4). core/game.ts registers each as
// `machine:<kind>` with the Baker; `kind` is the `kind=` of a room's `machine` prop. Each painter
// lives in bake/machines/<file>.ts and exports `paint: PropPainter`. Node-safe.
//
// Round 1: sluice-gate (r11, ref-1), flywheel (r20, ref-3), gate-valve (r00 and the den valves,
// ref-4), valve-disc (r02; its room file names it `fallen-valve-disc`), volute (r12, ref-2).
// Every other machine kind bakes as the terrain baker's riveted stand-in until round 2.
import type { PropPainter } from '../../contracts';
import { paint as flywheel } from './flywheel';
import { paint as gateValve } from './gate-valve';
import { paint as sluiceGate } from './sluice-gate';
import { paint as valveDisc } from './valve-disc';
import { paint as volute } from './volute';

export interface MachineEntry {
  readonly kind: string;          // the `kind=` of a room's `machine` prop, e.g. 'sluice-gate'
  readonly paint: PropPainter;
}

export const MACHINES: readonly MachineEntry[] = [
  { kind: 'sluice-gate', paint: sluiceGate },
  { kind: 'flywheel', paint: flywheel },
  { kind: 'gate-valve', paint: gateValve },
  { kind: 'valve-disc', paint: valveDisc },
  { kind: 'fallen-valve-disc', paint: valveDisc },   // r02.room's name for it (WORLD.md 5.2)
  { kind: 'volute', paint: volute },
];

// A den chamber's valve stack is a `valve` prop, not the room's machine (WORLD.md 4.1, R1:
// `prop valve L2 58 3 3 6 kind=gate-valve` in r21 and r30). The baker looks a non-machine prop up
// by its prop kind, so `valve` needs its own registration.
// CONTRACT: core/game.ts registers only `machine:<kind>`. Requested: also register each entry of
// PROP_PAINTERS under its bare kind (`baker.register('valve', ...)`), or have bake.ts look a
// `valve` prop up as `machine:<args.kind>`. Until then r21's and r30's valves are not drawn.
export const PROP_PAINTERS: readonly MachineEntry[] = [
  { kind: 'valve', paint: gateValve },
];
