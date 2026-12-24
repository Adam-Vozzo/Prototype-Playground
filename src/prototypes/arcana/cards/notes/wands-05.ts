import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'Between two blows it goes quiet. That is worse.',
  notes: [
    {
      name: 'Where the staves cross',
      upright: 'Five staves, one good moment from making a star. They’d have to step back to see it.',
      reversed: 'They always cross in the same place. Somebody ought to say what it is.',
      spots: [{ at: [-3.2, 106, -0.4], r: [16, 19], on: 'wb' }],
    },
    {
      name: 'The boy in the brown hat',
      upright: 'He holds his staff like an oar. He came to work and found a fight going on.',
      reversed: 'Hat on, eyes down. He hasn’t told anyone what he really thinks.',
      spots: [{ at: [-5, 1.8, 7.3], r: [18, 14], on: 'hat' }, { at: [-2.4, 1, -2.3], r: [18, 25], on: 'b.foreR.s' }, { at: [-22, 123, -38], r: [21, 22] }],
    },
    {
      name: 'The boy in spots',
      upright: 'He dressed for a party, and he may be the only one who read this correctly.',
      reversed: 'He has turned his back on us. That’s how you can tell he minds.',
      spots: [{ at: [0.6, 14.6, -8.7], r: [11, 13], on: 'e.hair' }, { at: [1.1, 17.5, -7], r: [19, 27], on: 'e.body.s' }, { at: [50, 116, 32], r: [23, 17] }],
    },
    {
      name: 'The boy with the band',
      upright: 'One hand on his hip: he’s enjoying this, and he isn’t half as cross as he looks.',
      reversed: 'Arm up, mouth shut. He has been waiting since the start for someone to ask him.',
      spots: [{ at: [-7.6, 13.3, 2.3], r: [14, 15], on: 'a.hair' }, { at: [-9, 14.1, -3.3], r: [16, 26], on: 'a.body.s' }, { at: [-87, 110, -60], r: 27 }],
    },
    {
      name: 'The one in black',
      upright: 'Highest reach, worst view. There’s one of him in every meeting.',
      reversed: 'He has been muttering at the back since it began. He may well be right.',
      spots: [{ at: [4.7, 9.9, 3.2], r: [13, 15], on: 'c.skull' }, { at: [11, 163, -92], r: [18, 43] }],
    },
    {
      name: 'The boy in green',
      upright: 'He has an open hand to spare. He’d stop, if somebody else stopped first.',
      reversed: 'A raised hand, and everyone took it for agreement.',
      spots: [
        { at: [2.8, 7.5, 5.6], r: [11, 14], on: 'd.skull' },
        { at: [-1.3, -7.2, 0.5], r: [9, 10], on: 'd.handL.s' },
        { at: [75, 185, -68], r: [16, 23] },
        { at: [81, 144, -58], r: [16, 30] },
      ],
    },
    {
      name: 'The raised staves',
      upright: 'Swung wide, on purpose. Waite calls this mimic warfare, and nobody is being hit.',
      reversed: 'Raised, and held there. An argument you don’t have is heavy on the arms.',
      spots: [
        { at: [-0.4, 104, 5.6], r: [14, 39], on: 'wa' },
        { at: [-0.3, 11.2, 4.1], r: [12, 54], on: 'wa' },
        { at: [-3.2, 87, 4.6], r: [14, 39], on: 'wd' },
        { at: [-4.3, 97, 1.1], r: [14, 44], on: 'we' },
        { at: [0.152, -0.037, -0.988], r: [0.02, 0.076], on: 'sky' },
      ],
    },
    {
      name: 'Their planted feet',
      upright: 'Every one of them is standing firm, on the same hill, for the same reason.',
      reversed: 'Dug in so deep that they’ve forgotten which side they were on.',
      spots: [
        { at: [-1.3, -1.8, 7.7], r: [18, 9], on: 'e.footL.s' },
        { at: [-10, 55, -66], r: [34, 16] },
        { at: [-91, 63, -60], r: [27, 16] },
        { at: [87, 54, 0], r: [24, 12] },
        { at: [-45, 87, -40], r: 26 },
        { at: [66, 61, -108], r: [44, 29] },
      ],
    },
    {
      name: 'The hilltop',
      upright: 'It’s flat up here. Nobody has the higher ground, so the best point might win.',
      reversed: 'Look how much has been trodden down by people who say that nothing’s wrong.',
      spots: [{ at: [7, 51, 134], r: [79, 28] }, { at: [-0.003, -0.593, -0.805], r: [1.51, 0.443], on: 'sky' }],
    },
    {
      name: 'The blue sky',
      upright: 'A lovely day for it. All the noise is coming from below.',
      reversed: 'So still that you can hear everyone being polite.',
      spots: [{ at: [-0.019, 0.256, -0.966], r: 0.098, on: 'sky' }, { at: [-0.003, 0.28, -0.96], r: [1.76, 0.451], on: 'sky' }],
    },
  ],
};
export default notes;
