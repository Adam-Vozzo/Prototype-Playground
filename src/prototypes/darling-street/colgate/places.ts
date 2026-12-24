import type { Place } from '../town';

/** Spots to visit. Kept apart, and free of other imports, because the map lists them before the stretch itself is fetched. */
export const PLACES: Place[] = [
  { name: 'The Palmolive bridge', note: 'Two blocks of the old soap works, joined', x: 154.7, z: -173.7, look: [175, -193] },
  { name: 'Colgate foreshore', note: 'Lawns and a sea wall below the works', x: 205.6, z: -232.4, look: [246, -226] },
  { name: 'The timber jetty', note: 'Old boards out over the water, and a sandy corner', x: 188.4, z: -250.6, look: [196, -258] },
  { name: 'Cooper Street', note: 'Back lane to the boatyard', x: 217.7, z: -101.2, look: [211.8, -104] },
];
