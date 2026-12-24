import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The dance is over. Nobody has told her feet.',
  notes: [
    {
      name: 'The two wands',
      upright: 'The Magician needed one, held up high. She has two, and they weigh nothing.',
      reversed: 'Something in either hand already. You’ll have to put one down to finish the other.',
      spots: [{ at: [0, 22, 2], r: [10, 14], on: 'wandR' }, { at: [0, -16, 2], r: [10, 14], on: 'wandR' }, { at: [0, 22, 2], r: [10, 14], on: 'wandL' }, { at: [0, -16, 2], r: [10, 14], on: 'wandL' }],
    },
    {
      name: 'The long scarf',
      upright: 'Violet, for wisdom. It goes round when she does: what you’ve learned comes along.',
      reversed: 'See where it trails away down there? That’s the loose end, and you know which one.',
      spots: [{ at: [-42, -10, 14], r: [14, 14], on: 'endA.s' }, { at: [-54, 4, 10], r: [12, 12], on: 'endA.s' }, { at: [10, -19, 12], r: [12, 18], on: 'endB.s' }, { at: [-30, -52, 20], r: [26, 12], on: 'endB.s' }],
    },
    {
      name: 'The crossed leg',
      upright: 'The Hanged Man’s pose, the right way up. All that waiting has turned into a dance.',
      reversed: 'Up on one foot, while the other can’t decide where to come down.',
      spots: [{ at: [-1, 118, -8], r: [22, 16] }, { at: [16, 92, 6], r: [14, 34] }],
    },
    {
      name: 'The dancer',
      upright: 'Twenty-one cards lie behind her. She glances back at them, and goes on dancing.',
      reversed: 'She keeps taking one more turn. To stop would mean that it was finished.',
      spots: [{ at: [0.8, 6, 3], r: [9, 10], on: 'a.face' }, { at: [2, 195, 8], r: [26, 36] }, { at: [2, 156, 8], r: [24, 24] }, { at: [-28, 196, 8], r: [16, 22] }, { at: [32, 192, 8], r: [18, 22] }],
    },
    {
      name: 'The red ribbons',
      upright: 'Crossed like the sign for infinity. One ends the circle, the other starts it again.',
      reversed: 'The last knot always takes the longest, because after that it’s done.',
      spots: [{ at: [-2.7, 304, 12], r: [32, 20] }, { at: [-2.7, 40, 12], r: [30, 20] }],
    },
    {
      name: 'The man',
      upright: 'Aquarius, for air. He has thought it all through and has no further questions.',
      reversed: 'He has one more thought. He has been having one more thought since March.',
      spots: [{ at: [-78, 300, 21], r: [26, 32] }],
    },
    {
      name: 'The eagle',
      upright: 'Scorpio, for water, risen as high as it goes: deep feeling that can see a long way.',
      reversed: 'From up there every last flaw shows. Nobody else has such eyes, or minds as much.',
      spots: [{ at: [68, 312, 17], r: [30, 22] }, { at: [92, 306, 17], r: [24, 26] }],
    },
    {
      name: 'The bull',
      upright: 'Taurus, for earth. The patient one, who pulled this the whole way.',
      reversed: 'One dull furrow left to plough, and he’s looking at you.',
      spots: [{ at: [-77, 50, 36], r: [28, 38] }],
    },
    {
      name: 'The lion',
      upright: 'Leo, for fire. He is proud of you, and he makes no secret of it.',
      reversed: 'He’d like the applause now, please, with a little of the work still to do.',
      spots: [{ at: [68, 52, 38], r: [40, 42] }],
    },
    {
      name: 'The laurel wreath',
      upright: 'Laurel, for victory, in the shape of the Fool’s nought. The end fits the beginning.',
      reversed: 'Lovely, and closed. You could stay in here and admire it for years.',
      spots: [{ at: [84, 184, 8], r: [18, 60] }, { at: [-87, 184, 8], r: [18, 60] }, { at: [60, 276, 8], r: [26, 34] }, { at: [-64, 276, 8], r: [26, 34] }, { at: [34, 302, 8], r: [18, 16] }, { at: [-38, 302, 8], r: [18, 16] }, { at: [72, 112, 8], r: [20, 34] }, { at: [-76, 112, 8], r: [20, 34] }, { at: [-54, 66, 8], r: [24, 22] }, { at: [38, 56, 8], r: [20, 18] }],
    },
    {
      name: 'The clouds',
      upright: 'Everything stands on air here, even the bull. Nothing needs holding up any more.',
      reversed: 'Head in these, and the last form still lying on the kitchen table.',
      spots: [{ at: [66, 2, 24], r: [46, 18] }, { at: [-71, 2, 24], r: [40, 18] }, { at: [0, -80, -158], r: [150, 50] }, { at: [79, 345, -35], r: [40, 22] }, { at: [-73, 345, -35], r: [40, 22] }],
    },
    {
      name: 'The open sky',
      upright: 'It’s the same blue inside the wreath as out. The frame was only for the occasion.',
      reversed: 'A lot of open space, once this is done. That may be what’s holding you up.',
      spots: [{ at: [0, 0.31, -0.951], r: [0.14, 0.05], on: 'sky' }, { at: [0, 0, -1], r: [0.14, 0.3], on: 'sky' }],
    },
  ],
};
export default notes;
