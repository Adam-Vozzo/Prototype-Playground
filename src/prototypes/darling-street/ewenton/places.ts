import type { Place } from '../town';

/** Spots to visit. Kept apart, and free of other imports, because the map lists them before the stretch itself is fetched. */
export const PLACES: Place[] = [
  { name: '145 Darling Street', note: 'Ochre walls and an iron-laced verandah', x: 204, z: -35.5, look: [197.5, -44.2] },
  { name: 'The bowling club', note: 'Two greens, open to visitors; the gate is on Ewenton Street', x: 256.2, z: -15.6, look: [224, -11] },
  { name: 'The stone cottage', note: 'Firewood, ferns and a crooked verandah', x: 210.3, z: -67.6, look: [216, -65.4] },
  { name: 'Hart Street', note: 'Downhill to the harbour, past an overgrown garden', x: 255.6, z: -56.6, look: [257.4, -80] },
];
