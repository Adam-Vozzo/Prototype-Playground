import type { Place } from '../town';

/** Spots to visit. Kept apart, and free of other imports, because the map lists them before the stretch itself is fetched. */
export const PLACES: Place[] = [
  { name: 'Loyalty Square', note: 'A monument, a fig and a wall of vines', x: -422.8, z: -96.5, look: [-436, -86.4] },
  { name: 'Unity Hall Hotel', note: 'The pub on the point at Beattie Street', x: -454.4, z: -95.2, look: [-468, -88.6] },
  { name: 'Balmain Village Arcade', note: 'Little shops under a barrel of glass', x: -416.2, z: -101, look: [-409.6, -115.9] },
  { name: 'The Gables', note: 'Shaped fronts, lace and an old bank', x: -389.7, z: -92.4, look: [-388, -77] },
];
