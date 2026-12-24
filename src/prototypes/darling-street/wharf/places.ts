import type { Place } from '../town';

/** Spots to visit. Kept apart, and free of other imports, because the map lists them before the stretch itself is fetched. */
export const PLACES: Place[] = [
  { name: 'Balmain East Wharf', note: 'A green and cream ferry, and the bridge', x: 922, z: -153, look: [944, -176] },
  { name: 'Thornton Park', note: 'Figs, benches and the harbour below', x: 886.6, z: -179.6, look: [915, -184] },
  { name: 'Oddfellows Hall', note: 'Sandstone on the corner of Nicholson Street', x: 703.2, z: -120.2, look: [699.6, -127] },
];
