import type { RegionPlan } from '../types';

const crown: RegionPlan = {
  id: 'crown',
  title: 'The Crown',
  subtitle: 'Outside, or the next thing to it',
  palette: 'crown',
  music: 'crown',
  tint: 0x8fa3b8,
  rule: 'Weather. Wind you can lean on and lightning that keeps time: it strikes the tallest metal, and for one stroke in six that is you.',
  was: 'Nobody. Riggers came up twice a year to grease the pulleys and wrote their names. The Kites came in through a hole in the sky and there has been a hole in the sky ever since.',
  mood: 'Wind in rigging, thunder a long way under you. Slate and white, the only clean light in the world.',
  flip: '#kite: the storm goes with it. The sky clears over eaves, gutters, weathercock, walk and arch: still air, long sun, Kites wheeling low enough to catch hold of, and lightning only where you ask for it.',
  sees: ['weathercock: everything. Selvage straight down, the Creel, the Drifts, Mothwood, the Roll, and the top of the reed close by', 'eaves: the Cards, north', 'swordarm: the reed, down the whole length of its arm'],
  box: { min: [-130, 180, -90], max: [130, 300, 150] },
  rooms: {
    eaves: {
      name: 'The Eaves', role: 'way', open: true, mins: 4, secs: 16,
      idea: 'You put your head out and there is no more building. There is rain. You have not, strictly, seen rain.',
      items: [{ id: 'kr-page-eaves', kind: 'page', what: 'eaves' }],
      life: { kite: 1, filament: 2 },
    },
    loft: {
      name: 'The Kite Loft', role: 'rest', mins: 6, secs: 10, bed: 'loft',
      idea: 'A riggers\' hut with a stove, four hundred names on the wall, and Pim, who got this far and has found out what they are afraid of.',
      items: [{ id: 'kr-lint-1', kind: 'lint', what: 100 }],
    },
    gutters: {
      name: 'Gutter Run', role: 'test', open: true, mins: 5, secs: 18,
      idea: 'Copper gutters, wet, steep and live. Slide, jump the joint before the flash, slide.',
      items: [{ id: 'kr-notion-copper', kind: 'notion', what: 'lightningrod' }],
      life: { filament: 4 },
    },
    walk: {
      name: 'The Lightning Walk', role: 'test', open: true, mins: 5, secs: 18,
      idea: 'A ridge with iron masts along it. Leave a pin in one and it is struck instead of you. You have three pins and there are seven masts.',
      items: [{ id: 'kr-notion-vane', kind: 'notion', what: 'weathervane', needs: 'bell' }],
      life: { kite: 1, filament: 3 },
    },
    arch: {
      name: 'The King Post', role: 'hub', open: true, mins: 5, secs: 16, bed: 'kingpost',
      idea: 'The arch the whole loom hangs from, big enough to have its own cloud. Four roads, one of them up.',
      life: { kite: 2, snips: 2 },
    },
    weathercock: {
      name: 'The Weathercock', role: 'vista', open: true, mins: 5, secs: 14,
      idea: 'The top. You saw it from the first road you walked on. It is a hen. Look down: that is everywhere you have been.',
      items: [{ id: 'kr-patch-cock', kind: 'patch', needs: 'bell+catch' }],
    },
    cellar: {
      name: 'The Storm Cellar', role: 'secret', mins: 4, secs: 12,
      idea: 'Four hundred bottles, each with a flash of lightning put down in it, dated. Do not ring anything.',
      items: [
        { id: 'kr-temper-bottle', kind: 'temper', needs: 'toll' },
        { id: 'kr-page-bottle', kind: 'page', what: 'bottle' },
      ],
      life: { filament: 3 },
    },
    field: {
      name: 'The Slate Field', role: 'den', open: true, mins: 4, secs: 16,
      idea: 'Where the Kites sleep, flat on the slates, so that you walk across the roof for some time before you work out what you are walking on.',
      items: [{ id: 'kr-lint-2', kind: 'lint', what: 120 }],
      life: { kite: 4 },
    },
    roost: {
      name: 'The Roost', role: 'boss', open: true, mins: 3, secs: 12,
      idea: 'A thundercloud with a tail. It has hold of the reed\'s arm in both feet and it thinks it is an egg.',
      events: [{ flag: '#kite', what: 'Boss: the Old Kite. Fought on its back and in the air round it, with its own lightning. It can be talked down by a Small Toll at the pitch of its lost chick, which is in the Slate Field, asleep.', needs: 'bell+catch', mins: 11 }],
      items: [{ id: 'bias', kind: 'stitch', what: 'bias', needs: '#kite' }],
      life: { kite: 1 },
    },
    swordarm: {
      name: 'The Sword-Arm', role: 'way', open: true, mins: 4, secs: 16, bed: 'arm',
      idea: 'The reed hangs from this: a beam two hundred metres long, that swings. A bed at the top of it, made up, with the corner turned down for you by someone polite.',
    },
  },
  doors: [
    { id: 'kr-stair', a: 'harness.crownstair', b: 'eaves', kind: 'arch', needs: 'ladder+bell', back: '' },
    { id: 'kr-1', a: 'eaves', b: 'loft', kind: 'shutter' },
    { id: 'kr-2', a: 'eaves', b: 'gutters', kind: 'arch' },
    { id: 'kr-3', a: 'gutters', b: 'arch', kind: 'arch', needs: 'running' },
    { id: 'kr-4', a: 'eaves', b: 'walk', kind: 'arch', needs: 'tacking' },
    { id: 'kr-5', a: 'walk', b: 'arch', kind: 'arch' },
    { id: 'kr-6', a: 'arch', b: 'weathercock', kind: 'arch', needs: 'catch+ladder', back: '' },
    { id: 'kr-7', a: 'gutters', b: 'cellar', kind: 'shutter', needs: 'toll', looks: 'A glass hatch, humming.' },
    { id: 'kr-8', a: 'arch', b: 'field', kind: 'arch' },
    { id: 'kr-9', a: 'field', b: 'roost', kind: 'arch', needs: 'bell' },
    { id: 'kr-10', a: 'roost', b: 'swordarm', kind: 'seal', needs: '#kite', looks: 'It is sitting on it.' },
    { id: 'kr-11', a: 'arch', b: 'loft', kind: 'latch', from: 'arch', looks: 'A rigger\'s basket on a pulley.' },
    { id: 'kr-storm', a: 'cards.stormdoor', b: 'arch', kind: 'shutter', needs: 'bell|catch', looks: 'A door that bangs.' },
    { id: 'kr-fall', a: 'weathercock', b: 'selvage.town', kind: 'drop', needs: 'bell', looks: 'Off the top, four hundred metres, with your hat open. The town gets bigger for a whole minute.' },
  ],
};
export default crown;
