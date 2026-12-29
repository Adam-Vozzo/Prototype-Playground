import type { Cue } from './sound.ts';

// Story destinations share timings with harvesting and repair, but the
// ranger should only draw a hammer at the forge or a genuine repair.
export function fieldAction(activity?: string | null, place?: string, kind?: string) {
  if (!activity) return;
  if (kind === 'fen') return 'haul';
  if (kind === 'wool' || place === 'canvas') return 'shear';
  switch (place) {
    case 'iva':
      return activity === 'craft' ? 'braid' : 'greet';
    case 'shear':
    case 'finalLift':
    case 'finalFerry':
      return 'greet';
    case 'glass':
      return 'scope';
    case 'loom':
      return 'braid';
    case 'post':
    case 'drag':
    case 'cradle':
    case 'keel':
    case 'vane':
      return 'haul';
    case 'sluice':
    case 'leverhead':
      return 'turn';
    case 'echo':
    case 'overlook':
    case 'watcher':
    case 'bells':
      return 'raise';
    case 'arch':
    case 'stile':
    case 'north':
      return 'scout';
    case 'tar':
    case 'spring':
    case 'way':
      return 'dip';
  }
}

export type FieldAction = NonNullable<ReturnType<typeof fieldAction>>;
type Timing = { cycles: number; duration: number; contact?: Cue };

// One continuous read or greeting. Hand-over-hand actions repeat without
// dropping back to idle. Only a contact with a tool or line makes a sound.
export const gestureTimes: Record<FieldAction, Timing> = {
  greet: { cycles: 1, duration: 1.86 },
  scout: { cycles: 1, duration: 1.9 },
  scope: { cycles: 1, duration: 2.56, contact: 'click' },
  shear: { cycles: 1, duration: 1.02, contact: 'click' },
  turn: { cycles: 2, duration: 1.24, contact: 'wood' },
  haul: { cycles: 2, duration: 1.12, contact: 'step' },
  braid: { cycles: 3, duration: 0.96, contact: 'step' },
  raise: { cycles: 2, duration: 1.02, contact: 'wood' },
  dip: { cycles: 1, duration: 1.44, contact: 'step' },
};
