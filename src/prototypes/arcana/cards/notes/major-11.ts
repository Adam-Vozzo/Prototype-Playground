import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'Something weighs on one pan. Nobody put it there.',
  notes: [
    {
      name: 'The scales',
      upright: 'What was done in one pan, what it cost in the other. They settle when nobody leans.',
      reversed: 'One side was loaded before you arrived. You may have an idea by whom.',
      spots: [{ at: [76, 156, -1], r: [16, 20] }, { at: [77, 134, -1], r: [38, 22] }],
    },
    {
      name: 'The sword',
      upright: 'Two edges, held straight up. The truth cuts her way as readily as yours.',
      reversed: 'A verdict that has been hanging over somebody for years. Give it, or put it away.',
      spots: [{ at: [-74.7, 272, -7], r: [11, 64] }, { at: [-74, 210, -5], r: [32, 16] }],
    },
    {
      name: 'The walled crown',
      upright: 'Built like a city wall, with one square stone in front: a mind with its thoughts in order.',
      reversed: 'Walls round a mind that was made up long ago. New facts are stopped at the gate.',
      spots: [{ at: [0, 258, -15], r: [26, 15] }],
    },
    {
      name: 'The clasp',
      upright: 'A red circle in a white square: warm blood, held inside a rule.',
      reversed: 'The rule has closed rather tightly on the person it was made for.',
      spots: [{ at: [0, 201, -1], r: [12, 12] }],
    },
    {
      name: 'Her level gaze',
      upright: 'No blindfold. She looks straight at you, and she would like to see who she is judging.',
      reversed: 'It’s hard to hold her eye. That is usually about something in particular.',
      spots: [{ at: [0, 236, -19], r: [22, 20] }],
    },
    {
      name: 'The green mantle',
      upright: 'Green belongs to Venus, who rules Libra, the sign of the scales. A verdict can be kind.',
      reversed: 'Kindness, worn on the shoulders only. Warm words don’t settle what is owed.',
      spots: [{ at: [-30, 202, -13], r: [24, 17] }, { at: [30, 202, -13], r: [24, 17] }, { at: [-14, 165, -8], r: [9, 26] }, { at: [14, 165, -8], r: [9, 26] }],
    },
    {
      name: 'The white shoe',
      upright: 'One white toe past the hem. She could get up and act on this at any moment.',
      reversed: 'You could walk over and put this right today. One foot has been out for a while.',
      spots: [{ at: [-13.8, 41.4, 81], r: [13, 9] }],
    },
    {
      name: 'The red robe',
      upright: 'Red, for action. Being right is only half of it; the thing still has to be done.',
      reversed: 'There’s heat under this. If you’re still furious, don’t pass sentence today.',
      spots: [{ at: [0, 100, 48], r: [54, 58] }, { at: [-46, 160, -11], r: [22, 34] }, { at: [44, 160, -12], r: [22, 30] }],
    },
    {
      name: 'The veil',
      upright: 'Behind it hangs all that a court can’t see: motives, luck, the longer account.',
      reversed: 'Somebody pulled this across in a hurry. Lift a corner of it before you judge.',
      spots: [{ at: [-51, 285, -101], r: [26, 40] }, { at: [51, 285, -101], r: [26, 40] }, { at: [0, 304, -101], r: [40, 20] }, { at: [-64, 170, -101], r: [12, 70] }, { at: [64, 170, -101], r: [12, 70] }],
    },
    {
      name: 'The two pillars',
      upright: 'One for each side of the argument, and equally tall. She sits exactly between them.',
      reversed: 'One side’s word is treated as stone here, and the other’s as gossip.',
      spots: [{ at: [91, 262, -79], r: [27, 100] }, { at: [-93, 330, -79], r: [27, 100] }, { at: [91, 110, -79], r: [30, 80] }, { at: [-93, 130, -79], r: [30, 100] }],
    },
    {
      name: 'The steps',
      upright: 'Cold stone, and the same few steps for everyone who comes to be heard.',
      reversed: 'You’ve stood at the bottom, rehearsing. Begin with the part you keep leaving out.',
      spots: [{ at: [0, -10, 128], r: [150, 34] }, { at: [0, 22, 92], r: [170, 20] }, { at: [0, -50, 150], r: [150, 34] }],
    },
    {
      name: 'The yellow light',
      upright: 'Yellow for air, and for a thought coming clear. It was behind the curtain all along.',
      reversed: 'There is daylight to be had. All it takes is to draw the curtain.',
      spots: [{ at: [0, 0.312, -0.95], r: [0.11, 0.08], on: 'sky' }, { at: [0.2, 0.14, -0.97], r: [0.05, 0.25], on: 'sky' }, { at: [-0.195, 0.14, -0.97], r: [0.05, 0.25], on: 'sky' }],
    },
  ],
};
export default notes;
