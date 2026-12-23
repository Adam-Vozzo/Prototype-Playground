import type { Place } from '../town';

/** Spots to visit. Kept apart, and free of other imports, because the map lists them before the stretch itself is fetched. */
export const PLACES: Place[] = [
  { name: 'Church Street crossing', note: 'A zebra between hedges, by the big fig', x: -575.6, z: -171.4, look: [-566, -186] },
  { name: 'The Institute Arcade', note: 'Shops behind a red door and a grand facade', x: -607, z: -187.2, look: [-608.6, -177.6] },
  { name: 'The frangipani garden', note: 'Café tables, sandstone and white pickets', x: -655.1, z: -202.9, look: [-658.6, -187] },
];
