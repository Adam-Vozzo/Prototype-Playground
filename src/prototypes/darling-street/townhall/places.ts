import type { Place } from '../town';

/** Spots to visit. Kept apart, and free of other imports, because the map lists them before the stretch itself is fetched. */
export const PLACES: Place[] = [
  { name: 'Post Office and Court House', note: 'Clock tower, arcade and a copper dome', x: -777, z: -235.6, look: [-776, -214] },
  { name: 'Balmain Town Hall', note: 'White stucco beside two enormous figs', x: -846.2, z: -257.5, look: [-848.4, -243] },
  { name: 'Balmain Fire Station', note: 'Yellow stucco and red doors since 1894', x: -833.4, z: -246.2, look: [-829.4, -264] },
  { name: 'Birchgrove Road corner', note: 'Two pointed towers at the end of the painting', x: -932, z: -272.5, look: [-955, -288] },
];
