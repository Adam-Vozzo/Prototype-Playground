import type { Place } from '../town';

/** Spots to visit. Kept apart, and free of other imports, because the map lists them before the stretch itself is fetched. */
export const PLACES: Place[] = [
  { name: '145 Darling Street', note: 'Ochre walls and an iron-laced verandah', x: 204, z: -35.5, look: [197.5, -44.2] },
  { name: 'The bowling club', note: 'Two greens behind a sandstone wall', x: 240.6, z: -39, look: [238, -28] },
  { name: 'The stone cottage', note: 'Firewood, ferns and a crooked verandah', x: 210, z: -72.6, look: [216, -65.4] },
];
