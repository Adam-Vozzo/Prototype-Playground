// The list of machine painters (ENGINE.md 1, assignment 4). core/game.ts registers each as
// `machine:<kind>` with the Baker; `kind` is the `kind=` of a room's `machine` prop. Each painter
// lives in bake/machines/<file>.ts and exports `paint: PropPainter`. Node-safe.
//
// Round 1: sluice-gate (r11, ref-1), flywheel (r20, ref-3), gate-valve (r00 and the den valves,
// ref-4), valve-disc (r02; its room file names it `fallen-valve-disc`), volute (r12, ref-2).
// crosshead (r21) was added at integration so ref-4's compare room has no stand-in.
// Round 2 (WD1): bar-screen, pump-heart, weir-gate, header-tank, drum-screen, penstock-gates.
// A machine kind with no painter still bakes as the terrain baker's riveted stand-in.
import type { PropPainter } from '../../contracts';
import { paint as barScreen } from './bar-screen';
import { paint as crosshead } from './crosshead';
import { paint as drumScreen } from './drum-screen';
import { paint as flywheel } from './flywheel';
import { paint as gateValve } from './gate-valve';
import { paint as headerTank } from './header-tank';
import { paint as penstockGates } from './penstock-gates';
import { paint as pumpHeart } from './pump-heart';
import { paint as sluiceGate } from './sluice-gate';
import { paint as valveDisc } from './valve-disc';
import { paint as volute } from './volute';
import { paint as weirGate } from './weir-gate';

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
  { kind: 'crosshead', paint: crosshead },          // r21, ref-4's compare room (integration, 15 part 2)
  { kind: 'bar-screen', paint: barScreen },         // r32 (round 2, WD1)
  { kind: 'pump-heart', paint: pumpHeart },         // r22 (round 2, WD1)
  { kind: 'weir-gate', paint: weirGate },           // r31 (round 2, WD1)
  { kind: 'header-tank', paint: headerTank },       // r10 (round 2, WD1)
  { kind: 'drum-screen', paint: drumScreen },       // r30 (round 2, WD1)
  { kind: 'penstock-gates', paint: penstockGates }, // r01 (round 2, WD1)
];

// A den chamber's valve stack is a `valve` prop, not the room's machine (WORLD.md 4.1, R1:
// `prop valve L2 58 3 3 6 kind=gate-valve` in r21 and r30). The baker looks a non-machine prop up
// by its prop kind, so `valve` needs its own registration.
// core/game.ts registers each entry of PROP_PAINTERS under its bare kind (`baker.register('valve', ...)`).
export const PROP_PAINTERS: readonly MachineEntry[] = [
  { kind: 'valve', paint: gateValve },
];
