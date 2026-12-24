import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The coin turns its face away whenever he blinks.',
  notes: [
    {
      name: 'The floating coin',
      upright: 'It hovers just above his fingers. He hasn’t got hold of it yet, and he’s delighted.',
      reversed: 'It has been hanging there all season. At some point you have to close your hands.',
      spots: [{ at: [0, 0, 1], r: 19.5, on: 'coin' }],
    },
    {
      name: 'His raised hands',
      upright: 'Open, and a little lower than the coin. That’s how to hold what you’re still learning.',
      reversed: 'Always just about to take it. He has practised the gesture beautifully.',
      spots: [{ at: [-1, -5, 1], r: [9, 8], on: 'p.handR.s' }, { at: [-1, -6, 1], r: [7, 9], on: 'p.handL.s' }],
    },
    {
      name: 'His rapt face',
      upright: 'The rest of the world has gone quiet for him. This is how good students look.',
      reversed: 'He has stared for so long that he’s stopped seeing it. Ask him what he’ll do first.',
      spots: [{ at: [-1, 7, 6], r: [8, 9], on: 'p.face' }],
    },
    {
      name: 'The red hat and scarf',
      upright: 'A great deal of red cloth for a small errand. He’s proud to have been sent.',
      reversed: 'He bought the outfit first. It’s a common way to begin, and to stop.',
      spots: [{ at: [-4, 3, 4], r: [18, 11], on: 'roll' }, { at: [-56, 276, -5], r: [22, 22] }, { at: [-52, 228, 10], r: [14, 28] }, { at: [-53, 176, 0], r: [13, 36] }, { at: [-20, 238, 12], r: [24, 11] }, { at: [2, 257, -3], r: [8, 16] }],
    },
    {
      name: 'His green tunic',
      upright: 'As green as the field. He has only just been planted.',
      reversed: 'Still green, and quite comfortable with it. Nobody asks much of a beginner.',
      spots: [{ at: [-13, 146, 34], r: [40, 34] }, { at: [-14, 200, 18], r: [28, 30] }, { at: [16, 216, 42], r: [32, 24] }],
    },
    {
      name: 'His boots',
      upright: 'Good stout ones, made for walking behind a plough. They’ll get their turn.',
      reversed: 'There isn’t a speck of mud on them.',
      spots: [{ at: [-2, 48, 11], r: [15, 24] }, { at: [-42, 48, 13], r: [16, 24] }, { at: [6, 30, 16], r: [22, 10] }, { at: [-56, 30, 14], r: [20, 10] }, { at: [1, 90, 13], r: [13, 26] }, { at: [-40, 90, 14], r: [13, 26] }],
    },
    {
      name: 'The flowers',
      upright: 'Red, white and yellow: small beginnings, already open. He’s standing in the middle of them.',
      reversed: 'The small, easy things were in bloom as well. He walked straight past them.',
      spots: [
        { at: [-26.5, 37, 131], r: [12, 13] }, { at: [-69, 36, 178], r: [12, 14] }, { at: [14, 35, 176], r: [12, 14] }, { at: [-33, 32, 62], r: [11, 12] }, { at: [44, 32, 116], r: [12, 13] }, { at: [-83, 33, 107], r: [12, 13] },
        { at: [-50, 31, 84], r: [10, 11] }, { at: [58, 32, 67], r: [16, 12] }, { at: [92, 24, 79], r: [10, 12] }, { at: [-97, 36, 50], r: [13, 13] }, { at: [12, 32, 64], r: [20, 13] }, { at: [-74, 33, 56], r: [16, 13] },
      ],
    },
    {
      name: 'The round trees',
      upright: 'They grew up close together. Learn beside people who know more than you.',
      reversed: 'These were saplings when he first said that he’d start.',
      spots: [{ at: [-96, 66, -140], r: [44, 32] }],
    },
    {
      name: 'The ploughed field',
      upright: 'Somebody has dug the first few furrows to show him how. The rest is his.',
      reversed: 'The neighbour’s. She had no idea what she was doing either, and began in March.',
      spots: [{ at: [128, -11, -172], r: [38, 11] }],
    },
    {
      name: 'The blue mountain',
      upright: 'It’s a long way off and it can stay there. Today’s job is right in front of his nose.',
      reversed: 'He has read every single book about climbing it.',
      spots: [{ at: [104, -68, -668], r: [66, 26] }, { at: [180, -76, -668], r: [80, 24] }],
    },
    {
      name: 'The meadow',
      upright: 'Soft, green and level. A kind place to make your first mistakes.',
      reversed: 'Very pleasant, and nothing has been sown. You could lie here for years.',
      spots: [{ at: [-4, 22, 172], r: [92, 44] }, { at: [0, 20, 60], r: [115, 26] }, { at: [30, 16, -40], r: [110, 22] }],
    },
    {
      name: 'The yellow sky',
      upright: 'Yellow from edge to edge: a whole morning, and nothing in it yet.',
      reversed: 'It’s been the same golden morning for weeks. He never looks at the time.',
      spots: [{ at: [0.15, 0.04, -0.99], r: [0.1, 0.18], on: 'sky' }, { at: [0.03, 0.3, -0.95], r: [0.22, 0.12], on: 'sky' }, { at: [-0.15, 0.05, -0.99], r: [0.06, 0.2], on: 'sky' }],
    },
  ],
};
export default notes;
