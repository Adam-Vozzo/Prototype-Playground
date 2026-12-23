import type { Place } from '../town';

/** Spots to visit. Kept apart, and free of other imports, because the map lists them before the stretch itself is fetched. */
export const PLACES: Place[] = [
  { name: 'St Mary’s Church', note: 'Sandstone Gothic behind the trees', x: 549, z: -97.8, look: [551.5, -108] },
  { name: 'East Village Hotel', note: 'The corner pub at Union Street', x: 602.6, z: -107.4, look: [604, -93] },
  { name: 'Datchett Street', note: 'A lane between sandstone walls', x: 556.9, z: -99.3, look: [556.6, -80] },
];
