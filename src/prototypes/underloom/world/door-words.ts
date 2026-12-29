/** The Lens, a hand on the shutter and the map all give the same answer. */
import { heads, stitches } from './plan/stitches';
import type { DoorPlan } from './types';

const releases: Record<string, string> = {
  '#arrived': 'reach Selvage', '#carder': 'stop the Carder', '#dowager': 'get past the Dowager',
  '#dyer': 'free the fire from Master Murrey', '#finisher': 'stop Mr Snell', '#kite': 'get past the Old Kite',
  '#left': 'cut both ropes on the Left Treadle', '#right': 'open the vent on the Right Treadle',
  '#provost': 'free the Provost’s strings', '#pumps': 'start the pumps at the Woad Vat',
  '#reader': 'get the last card from the Reader', '#row': 'let go of the stitch in the Core',
  '#snarl': 'untie the Snarl', '#tinea': 'get past Tinea', '#treadler': 'free the Last Pedal',
  '#tuned': 'hush all four voices in the Tuning Room', '#proof-bell': 'ring the bell',
  'proof-key': 'bring the Vault Key', bias: 'take the feather from the nest', tacking: 'use a pin from Tacking',
  unpick: 'pull the red thread with Unpick', toll: 'ring Small Toll', wick: 'melt the wax with Lampwick',
};

export function doorWords(d: DoorPlan, ways: string[][], has: (term: string) => boolean) {
  const missing = ways.map((all) => all.filter((term) => !has(term)));
  if (missing.some((all) => !all.length)) return 'Step up to the door to open it.';
  // The Reed is a return route. Never send a new arrival past the very door that is shut.
  if (d.id === 'kr-10') missing.splice(1);
  if (missing.length > 1 && missing.every((all) => all.length === 1 && stitches[all[0]])) {
    const names = new Set(missing.map(([id]) => stitches[id].name.replace(/^The /, 'the ')));
    return 'Use ' + [...names].join(' or ') + '.';
  }
  const line = missing.map((all) => all.map((term) => releases[term] ?? 'bring ' + (stitches[term]?.name ?? heads[term]?.name ?? 'the key')).join(' and ')).join(' or ');
  return line ? line[0].toUpperCase() + line.slice(1) + '.' : 'There is no way through from this side.';
}
