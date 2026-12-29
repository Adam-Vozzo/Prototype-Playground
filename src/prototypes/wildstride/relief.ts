import { chapter, region, reserve, trailLog, type Road } from './expedition.ts';

export const supplies = [
  [
    'Cartwrights',
    'The apple pickers can take supplies uphill if we mend their carts.',
    'Axle pins|Spoke iron|Wheel rims|Grease tins|Soft harness|Cart bells',
    'Above the orchard, a dozen little carts stand ready, every wheel turning.',
  ],
  [
    'Mail boats',
    'The widows are patching the last boats. Each one can carry a family.',
    'Lamp oil|Oar locks|Sailcloth|Oakum|Hull plates|Dry biscuits',
    'Six sails turn red in the setting sun. The children in the first boat wave.',
  ],
  [
    'Fen walkers',
    'Set a light at each missing milepost so the ferrymen can cross at night.',
    'Reed wicks|Clay lamps|Spare flint|Lamp poles|Blue glass|Supper tins',
    'In the dark, the fen has a street again. Each lamp burns until the next is lit.',
  ],
  [
    'Smiths',
    'Iron shutters will keep the ash out of the shelters below the foundry.',
    'Coal scuttle|Door pins|Iron sheet|Tin cups|Rivet set|Handle grips',
    'Inside the first shuttered hall, twenty beds are made up with white sheets.',
  ],
  [
    'Shepherds',
    'The shepherds are making room uphill for people they have never met.',
    'Tent pegs|Milk pails|Field stoves|Hay forks|Swaddling|Felt boots',
    'The high pasture fills with tents. A shepherd tucks a hot stone into every bed.',
  ],
  [
    'Lock keepers',
    'Reopen the ferry chain above the drowned village. Keep the rafts together.',
    'Mooring line|Chain links|Pitch pots|Spares|Tow hooks|Ferry light',
    'Behind the ferryman, six rafts turn together like cygnets on a string.',
  ],
  [
    'Rope teams',
    'The ice will shift when the river moves. Bolt a handline into the rock.',
    'Steel spikes|Ice picks|Warm broth|Long coils|Carabiners|Rope ladder',
    'Rimeby’s oldest walker crosses holding a stranger’s hand, then turns to help the next.',
  ],
  [
    'Supper hall',
    'The villagers have waited twelve winters. Let their first meal be hot.',
    'Bread flour|Soup pots|Dry wood|Fish pies|New bowls|Long table',
    'A second supper waits on the high ground. There is a little place for Moss.',
  ],
];
// Each project names its physical outcome. Story choices and camp supplies
// remain independent from this optional local help.
export const works = [
  [
    'Fix cart',
    'Orchard carts',
    'Repair an apple cart so the pickers can bring supplies uphill.',
    'A loaded apple cart joins the trail.',
  ],
  ['Rig boat', 'Mail boats', 'Rig a boat to carry families across the sound.', 'A mail boat is ready to sail.'],
  [
    'Light path',
    'Fen lamps',
    'Light the next stretch so people can cross after dark.',
    'The fen path has another lamp.',
  ],
  [
    'Fit shutter',
    'Forge shelters',
    'Shield the smiths’ shelter from hot ash.',
    'The smiths are back at their forge.',
  ],
  [
    'Pitch tent',
    'Hillside tents',
    'Give a family a tent above the floodwater.',
    'A new tent is ready on the hill.',
  ],
  [
    'Tie raft',
    'Ferry rafts',
    'Tie a raft to the chain so it can cross the current.',
    'The ferry crew has a new raft.',
  ],
  [
    'Set rope',
    'Climbing ropes',
    'Anchor a line so the villagers can cross the ice.',
    'The rope team has secured the pass.',
  ],
  [
    'Set table',
    'Hot suppers',
    'Prepare a hot supper for the families coming home.',
    'Another supper is ready at the lake.',
  ],
];
export const countAid = (r: Road) => supplies.map((_, i) => r.aid.filter((k) => Math.floor(k / 6) === i).length);
export function parcel(r: Road) {
  const index = chapter(r),
    area = region(r),
    n = index % 6;
  const [people, request, items, payoff] = supplies[area];
  const food = [3, 4, 2, 5, 4, 6][(n + area) % 6] + Math.floor(area / 4);
  const parts = [4, 7, 10, 6, 9, 12][n] + area;
  const delivered = r.aid.includes(index);
  const held = reserve(r);
  const available = !delivered && r.parts - held.parts >= parts && r.meals - held.food >= food;
  return { index, area, people, request, payoff, delivered, available, food, parts, item: items.split('|')[n] };
}
export function sendParcel(r: Road) {
  const p = parcel(r);
  if (!p.available) return false;
  r.aid.push(p.index);
  r.shelter = true;
  r.warmth = Math.min(100, r.warmth + 8);
  r.meals -= p.food;
  r.parts -= p.parts;
  trailLog(r, works[p.area][3]);
  return true;
}
export function aftermath(r: Road) {
  const served = countAid(r),
    best = served.indexOf(Math.max(...served));
  if (!r.aid.length) return 'There is work for many winters ahead. The ranger and Moss take the first watch.';
  if (r.aid.length === 48)
    return 'Eight companies meet in the pass. Forty-eight parcels have become a village, and a village has become a home.';
  if (served[best] === 6) return supplies[best][3];
  return (
    'The ' +
    supplies[best][0].toLowerCase() +
    ' arrive first. Their thank-you gift is a brass tag for Moss, stamped with two birds.'
  );
}
