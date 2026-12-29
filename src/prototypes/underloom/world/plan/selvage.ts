import type { RegionPlan } from '../types';

const selvage: RegionPlan = {
  id: 'selvage',
  title: 'Selvage',
  subtitle: 'The edge that does not fray',
  palette: 'selvage',
  music: 'hub',
  tint: 0xc9a86a,
  rule: 'Nothing here will hurt you.',
  was: 'Net-menders and lamp-lighters, who tied their town to the one thing that had stopped moving. They have been about to leave for eleven generations.',
  mood: 'Stoves, washing, one low bell. Sepia, lamplit, late in the day whatever the time is.',
  flip: 'Eight visible changes, one after each big thing you do: Wray\'s Fleeces on the green, Madder\'s colours on the awnings, the choir, the shuttle, Farthing home. After the Treadler the square is flooded and dark until someone fetches Pim. After #row the whole town hangs four degrees out of true, and Quillon\'s loft and Hob\'s gate are empty.',
  sees: ['town: the reed, south, with the long hills behind it going off in rows', 'mooring: the Harness above, the Creel north', 'undercroft: the plumb-bob in the Thrums, down to the south-west'],
  box: { min: [-90, -30, -90], max: [90, 60, 90] },
  rooms: {
    town: {
      name: 'Selvage', role: 'hub', open: true, palette: 'selvageSun', palettes: { '#treadler': 'selvageWash', '#drained': 'selvageSun' }, mins: 9, secs: 25, bed: 'oakum',
      idea: 'The market town on a stopped shuttle, moored to one still heddle. The only place in the game that is glad to see you. Within two minutes one person asks one thing of you, about themselves, and points at where it is; you can go at once, and the rest is for whoever stays. It changes eight times.',
      items: [
        { id: 'se-lint-basin', kind: 'lint', what: 6, how: 'On the boards by the basin, a few steps off the way in.' },
        { id: 'se-lint-post', kind: 'lint', what: 6, how: 'On the square, by the post with the arms.' },
        { id: 'se-notion-first', kind: 'notion', what: 'thimble', how: 'Oakum\'s, for coming. Quillon hands over the map in the same minute.' },
        { id: 'se-patch-roof', kind: 'patch', needs: 'catch', how: 'On the thimble roof over Quillon\'s loft, by the lamp rings.' },
        { id: 'se-spool-kettle', kind: 'spool', needs: 'bell', how: 'Up the steam from Oakum\'s kettle, as high as it goes.' },
      ],
      events: [{ flag: '#arrived', what: 'You walk in under the toll arch and a loose thread runs across the square after you.', mins: 4 }],
    },
    undercroft: {
      name: 'The Undercroft', role: 'way', open: true, palette: 'selvageUnder', mins: 3, secs: 12,
      idea: 'Under the shuttle\'s belly, among mooring ropes as thick as houses. A hatch, a winch, and the first look straight down.',
      items: [{ id: 'se-lint-moor', kind: 'lint', what: 40 }],
    },
    berth: {
      name: 'The Berth', role: 'way', open: true, palette: 'selvageBelow', mins: 2, secs: 8,
      idea: 'A platform with a timetable and no trains. The first stay starts the shuttle and each of the other three opens another stop.',
      items: [{ id: 'se-lint-fare', kind: 'lint', what: 88, needs: 'unpick', how: 'In the luggage by the lamp. A return fare for the eight past eight.' }],
    },
    mooring: {
      name: 'The Mooring', role: 'shaft', open: true, palette: 'selvageHigh', mins: 4, secs: 20,
      idea: 'Up the still heddle by its rings, with the town getting small underneath. You climb past the washing, then past the weather.',
      items: [
        { id: 'se-page-mooring', kind: 'page', what: 'mooring', how: 'The harbour-master\'s log, tied to the ring it is about.' },
        { id: 'se-notion-weather', kind: 'notion', what: 'weathervane', needs: 'unpick', how: 'In the oilskin bag outside the harbour-master\'s door.' },
      ],
    },
    cellar: {
      name: 'Oakum\'s Cellar', role: 'story', palette: 'selvageHold', mins: 4, secs: 10,
      idea: 'Behind the stove, forty baskets of picked thread sorted by colour, one of them the colours of you. And a door she never mentioned, which goes to the bottom of the world.',
      items: [{ id: 'se-pocket-cellar', kind: 'pocket', needs: 'toll', how: 'Sewn into a very small smock, one of several, all your size, in a glass-fronted press with no handle. You can see them the first night. Ring, and it opens.' }],
    },
  },
  doors: [
    { id: 'se-hatch', a: 'town', b: 'undercroft', kind: 'shutter', looks: 'A trapdoor by the winch.' },
    { id: 'se-berth', a: 'town', b: 'berth', kind: 'arch' },
    { id: 'se-mooring', a: 'town', b: 'mooring', kind: 'arch', looks: 'Rings up the still heddle, the first one four metres off the roof, and between them a seam deep enough for fingers.', needs: 'catch|ladder', orBySkill: 'running', back: '' },
    { id: 'se-stove', a: 'town', b: 'cellar', kind: 'latch', from: 'cellar', looks: 'Oakum\'s stove. It is warmer behind than it should be.' },
  ],
};
export default selvage;
