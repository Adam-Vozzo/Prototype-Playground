import type { Place } from '../town';

/** Spots to visit. Kept apart, and free of other imports, because the map lists them before the stretch itself is fetched. */
export const PLACES: Place[] = [
  { name: 'Propeller Park', note: 'A lawn by the harbour with a ship’s screw', x: 332.6, z: -207.4, look: [336.4, -213] },
  { name: 'Under the wharf', note: 'A little beach beneath the boatyard’s deck', x: 237, z: -205, look: [246, -213] },
  { name: 'Hart Street', note: 'Down the hill to the park and the water', x: 274, z: -120.7, look: [300, -135] },
];
