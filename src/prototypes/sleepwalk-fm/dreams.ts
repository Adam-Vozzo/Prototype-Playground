export interface Dream {
  name: string;
  goal: number;
  fog: number;
  rate: number;
  // Half-width of the fold in walking coordinates. The first three lawns are round.
  width?: number;
  lines: [string, string, string];
  panic: string;
  exit: string;
  // At each threshold the broadcast switches to the next patch of ground.
  stations?: [number, number, number][];
}

export const dreams: Dream[] = [
  {
    name: 'The Listening Lawn',
    goal: 32,
    fog: 0xff9eb3,
    rate: 1,
    lines: ['The lawn is listening.', 'You left the sky on.', 'Somebody is whistling in the walls.'],
    panic: 'Nobody move. Nobody move.',
    exit: 'We interrupt this childhood.',
  },
  {
    name: 'Air Aquarium',
    goal: 95,
    fog: 0x8f8aff,
    rate: 0.86,
    lines: ['It learned to walk.', 'The weather is mostly indoors.', 'The fish all have your postcode.'],
    panic: 'The water is upside down.',
    exit: 'Please remain inside your duplicate.',
  },
  {
    name: 'Other You',
    goal: 155,
    fog: 0xe53870,
    rate: 1.12,
    lines: ['There are two of you now.', 'Purple has your voice.', 'Whistle again. They remember you.'],
    panic: 'Please do not become yourself.',
    exit: 'Your other self got a desk job.',
  },
  {
    name: 'Carbon Copy',
    goal: 84,
    fog: 0xffac77,
    rate: 0.92,
    width: 26,
    lines: [
      'Please file everyone on the left.',
      'Your whistle has been put on hold.',
      'Sign here. And here. And here.',
    ],
    panic: 'Your application has escaped.',
    exit: 'Approved for immediate bathing.',
    stations: [
      [0, 0, -7],
      [28, -22, -10],
      [56, 21, -16],
    ],
  },
  {
    name: 'High Tide',
    goal: 105,
    fog: 0x7bd8ef,
    rate: 0.78,
    width: 15,
    lines: [
      'The bath is full of upstairs.',
      'The duck says you dropped something.',
      'We live in the bubbles now.',
    ],
    panic: 'Everybody out of the sky!',
    exit: 'Water in the tape deck.',
    stations: [
      [0, -2, -5],
      [35, 6, -19],
      [70, -4, -25],
    ],
  },
  {
    name: 'Fast Forward',
    goal: 108,
    fog: 0x4b278d,
    rate: 1.22,
    width: 10,
    lines: [
      'Side B is on the other side of gravity.',
      'We are doing ninety in a lullaby.',
      'The stripes make my feet go funny.',
    ],
    panic: 'The next stop is yesterday.',
    exit: 'End of tape. Turn over in bed.',
    stations: [
      [0, 0, -4],
      [36, 2, -23],
      [72, -3, 19],
    ],
  },
  {
    name: 'Catnap Canyon',
    goal: 96,
    fog: 0xf595c5,
    rate: 0.71,
    width: 26,
    lines: [
      'Shh. The blanket sleeps very lightly.',
      'We were having the same dream.',
      'That purr is coming from downstairs.',
    ],
    panic: 'The bed is stretching.',
    exit: 'One more minute. Promise.',
    stations: [
      [0, 0, -6],
      [32, 22, -8],
      [64, -23, -1],
    ],
  },
  {
    name: 'Peach Orbit',
    goal: 108,
    fog: 0x704abf,
    rate: 1.052,
    lines: ['Keep going. The world is very small.', 'Look up. That’s where we were.', 'I can see my own back!'],
    panic: 'We have misplaced the horizon.',
    exit: 'The satellite has picked up a signal.',
    stations: [
      [0, 0, 0],
      [36, 0, 0],
      [72, 0, 0],
    ],
  },
  {
    name: 'Dead Air',
    goal: 144,
    fog: 0x683ea4,
    rate: 0.98,
    width: 16,
    lines: [
      'You are watching you watch us.',
      'The last one out turns off the sky.',
      'That voice is coming from your coat.',
    ],
    panic: 'Please adjust your reality.',
    exit: 'Good morning.',
    stations: [
      [0, 0, 0],
      [36, 6, -13],
      [72, -6, -25],
      [108, 0, 21],
    ],
  },
];
