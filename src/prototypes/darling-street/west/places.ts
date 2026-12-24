import type { Place } from '../town';

/** Spots to visit. Kept apart, and free of other imports, because the map lists them before the stretch itself is fetched. */
export const PLACES: Place[] = [
  { name: 'The London Hotel', note: 'Sandstone pub on the corner of Jane Street', x: -149.7, z: -14.7, look: [-138.4, -7.6] },
  { name: 'The roundabout', note: 'Where Curtis Road meets Darling Street', x: -159, z: -13.6, look: [-176, -24] },
  { name: 'St Andrew’s Church', note: 'Sandstone church and its shady grounds', x: -199.4, z: -11.6, look: [-213.4, -56.5] },
  { name: 'Gladstone Park', note: 'Sandstone stairs up under the fig trees', x: -211.6, z: -16.2, look: [-218, -13.4] },
  { name: 'The fig lawn', note: 'Great trees and palms, deeper in Gladstone Park', x: -300, z: -4, look: [-286, -19] },
];
