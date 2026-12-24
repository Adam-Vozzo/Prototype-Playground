import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The sun shuts its eyes for a moment. The garden waits.',
  notes: [
    {
      name: 'The red feather',
      upright: 'The Fool wears one just like it. Same feather, and a good deal more daylight.',
      reversed: 'Put on for a party you never wanted to go to. You’re allowed to take it off.',
      spots: [{ at: [2, 15, 0.5], r: [8, 9], on: 'feather' }, { at: [-1, 6, 0], r: [6, 8], on: 'feather' }, { at: [0, 4, 0], r: [11, 5], on: 'wreath' }],
    },
    {
      name: 'The child',
      upright: 'Arms out, no saddle, no worries. You were like this once, before you got careful.',
      reversed: 'Performing now, and checking who’s watching. It was more fun without an audience.',
      spots: [{ at: [0, 3, 6], r: [8, 9], on: 'look0' }, { at: [-32, 92, -42], r: [22, 34] }, { at: [-54, 105, -10], r: [16, 20] }, { at: [-40, 56, 28], r: [15, 16] }],
    },
    {
      name: 'The red banner',
      upright: 'Red for being alive, and far too big for the one who waves it. That’s the right size.',
      reversed: 'Heavy, after a whole day of holding it up. Put it down while nobody’s looking.',
      spots: [{ at: [68, 205, -33], r: [40, 34] }, { at: [84, 262, -30], r: [26, 44] }, { at: [26, 165, -24], r: [26, 30] }, { at: [50, 26, -33], r: [14, 36] }],
    },
    {
      name: 'The white horse',
      upright: 'Strong, white and willing, and there’s no bridle on him. Trust does the steering.',
      reversed: 'He’s ready when you are. You’re the one who keeps checking the weather.',
      spots: [{ at: [14, 1, 5], r: [14, 20], on: 'h.head' }, { at: [2, 100, 40], r: [34, 40] }, { at: [-14, 36, 30], r: [50, 40] }, { at: [-66, 40, -70], r: [28, 44] }, { at: [2, -50, 5], r: [46, 46] }, { at: [-66, -50, -70], r: [34, 40] }],
    },
    {
      name: 'The sunflowers',
      upright: 'A sunflower follows the sun. These have turned their backs on it to see the child.',
      reversed: 'They would turn to you as well, if you didn’t keep ducking behind the wall.',
      spots: [{ at: [-67, 175, -189], r: [26, 26] }, { at: [-112, 187, -190], r: [30, 30] }, { at: [-24, 176, -190], r: [28, 28] }, { at: [117, 142, -190], r: [28, 24] }, { at: [172, 171, -190], r: [28, 32] }, { at: [-90, 134, -190], r: [60, 18] }],
    },
    {
      name: 'The sun’s face',
      upright: 'Wide awake and looking right at you, after a whole night of the Moon’s closed eyes.',
      reversed: 'It’s out, and warm. You’ve found the one patch of shade, and you wonder why it’s cold.',
      spots: [{ at: [0, 334, -310], r: [76, 78] }],
    },
    {
      name: 'The rays',
      upright: 'Straight ones for light and wavy ones for warmth. You need a bit of both.',
      reversed: 'Plenty of shine and very little heat. A smile can be like that.',
      spots: [{ at: [-0.045, 0.285, -0.955], r: [0.12, 0.08], on: 'sky' }, { at: [0.17, 0.27, -0.94], r: [0.13, 0.1], on: 'sky' }, { at: [-0.08, 0.14, -0.985], r: [0.06, 0.1], on: 'sky' }],
    },
    {
      name: 'The shadow on the wall',
      upright: 'Even this card has one. It falls behind the rider, where shadows belong.',
      reversed: 'You’ve turned round to look at it so often that the horse is confused.',
      spots: [{ at: [112, -62, -165], r: [44, 40] }],
    },
    {
      name: 'The garden wall',
      upright: 'The safe place is behind it. Horse and child are already out here, in the world.',
      reversed: 'Built to keep happiness from harm. You’ve ended up on the wrong side of it.',
      spots: [{ at: [122, 56, -171], r: [60, 66] }, { at: [-122, 80, -171], r: [60, 44] }, { at: [-122, -30, -171], r: [44, 70] }, { at: [0, 60, -171], r: [170, 70] }, { at: [0, -40, -171], r: [170, 60] }],
    },
    {
      name: 'The sandy path',
      upright: 'Warm sand and a clear road. You don’t need a reason to go out for a ride.',
      reversed: 'Round and round you’ve been, looking cheerful. Try it at walking pace.',
      spots: [{ at: [-3, -105, 51], r: [150, 36] }, { at: [-6, -105, 110], r: [150, 40] }, { at: [0, -105, -90], r: [160, 16] }],
    },
    {
      name: 'The blue sky',
      upright: 'Blue, all the way up. There is no catch.',
      reversed: 'You keep searching it for the one cloud. By now it’s more or less a hobby.',
      spots: [{ at: [0.082, 0.118, -0.99], r: [0.03, 0.04], on: 'sky' }, { at: [0.03, 0.22, -0.97], r: [0.4, 0.3], on: 'sky' }],
    },
  ],
};
export default notes;
