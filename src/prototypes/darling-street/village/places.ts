import type { Place } from '../town';

/** Spots to visit. Kept apart, and free of other imports, because the map lists them before the stretch itself is fetched. */
export const PLACES: Place[] = [
  { name: 'Church Street crossing', note: 'A zebra between hedges, by the big fig', x: -575.6, z: -171.4, look: [-566, -186] },
  { name: 'The Institute Arcade', note: 'Shops behind a red door and a grand facade', x: -608.3, z: -192.4, look: [-608.8, -177.6] },
  { name: 'The Cottage', note: 'Sandstone steps up to a fairy-lit terrace', x: -655.6, z: -191, look: [-653.6, -180] },
];
