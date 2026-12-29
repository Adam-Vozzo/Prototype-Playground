export type Zone = {
  name: string;
  story: string;
  tint: string;
  rgb: number;
  hazard: 'water' | 'lava' | 'mist' | 'tar';
};

function zone(name: string, story: string, rgb: number, hazard: Zone['hazard'] = 'water'): Zone {
  return { name, story, rgb, hazard, tint: '#' + rgb.toString(16).padStart(6, '0') };
}

export const zones = [
  zone('Shardwood', 'The mill has stopped sending seeds upriver. Find the little keepers who used to carry them.', 0xbaff29),
  zone('Glassworks', 'The keepers left a map in the lenses. Follow the springs from one sky glass to the next.', 0x32e2ff),
  zone('The Kilns', 'The seed cases need heat to crack. Take them past the thorn beds to the last furnace.', 0xff6324, 'lava'),
  zone('Rimewater', 'A freeze has sealed the canal. The smoothest way down is to slide.', 0x78ebff),
  zone('Kite Cliffs', 'The orchard lies above the clouds. Catch a lift from the old kite launchers.', 0xffdf25, 'mist'),
  zone('Bellfoundry', 'Every bell used to call a keeper home. Ring the brass banks and follow their turns.', 0xff9c20, 'lava'),
  zone('Starwell', 'A pair of violet wells can join two hills on opposite sides of the valley.', 0xc275ff, 'mist'),
  zone('Honeyfen', 'Among the old hives, a little wax can stop a long flight just where it needs to end.', 0xffda22, 'tar'),
  zone('Tidegarden', 'The tide has scattered the nursery boats. Look for stranded keepers among the reeds.', 0x33ffbc),
  zone('Night Market', 'The stall lights have gone out. Gather the gems in order to light a way through the market.', 0xff59d7, 'mist'),
  zone('Ash Crater', 'The last cinders still glow. Carry the seeds across the crater before the rains.', 0xff4d3e, 'lava'),
  zone('The Last Orchard', 'What began at a little mill has come all the way home. Bring the keepers to the mother tree.', 0xd7ff56),
];

export const zoneOf = (world: number) => zones[Math.floor(world / 4)];
