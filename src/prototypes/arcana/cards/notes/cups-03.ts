import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'Round they go again. One of them has stopped laughing.',
  notes: [
    {
      name: 'Grapes behind her back',
      upright: 'A bunch kept for later, out of sight. A good host always has a second surprise.',
      reversed: 'Held behind her back. The others have seen it, and they’ll discuss it when she’s gone.',
      spots: [{ at: [2.3, -2.8, 3.8], r: [4.5, 6.4], on: 'grapes' }],
    },
    {
      name: 'The woman in white',
      upright: 'Grapes in black hair and a calm face. The quiet one, who remembers every birthday.',
      reversed: 'She has smiled all evening. Go and ask her how she is, away from the others.',
      spots: [
        { at: [-1.2, 8, 5.6], r: [7, 8], on: 'white.face' }, { at: [-3.8, 11.4, 4.7], r: [11, 13], on: 'white.face' }, { at: [-7.7, 12.3, 4.3], r: [13, 19], on: 'white.body.s' },
        { at: [-18.1, -21, 3.9], r: [13, 15], on: 'billow' }, { at: [-14.5, -45.2, 3.6], r: [7, 13], on: 'white.skirt' },
      ],
    },
    {
      name: 'The woman in tan',
      upright: 'Vine leaves in her hair, like a guest of Bacchus. She brought the wine and the noise.',
      reversed: 'She has told this story twice tonight. Listen for the part that she leaves out.',
      spots: [
        { at: [2.1, 7.9, 5.7], r: [5.5, 7.3], on: 'tan.face' }, { at: [5, 14.8, 8], r: [8, 10], on: 'wreathT' }, { at: [2.5, 10.3, 9.8], r: [14, 21], on: 'tunic' },
        { at: [2.8, -25.7, 14.3], r: [13, 16], on: 'tunic' }, { at: [3.1, -51.4, 9.8], r: [12, 10], on: 'tan.skirt' }, { at: [1.8, -3.9, 2.1], r: [4.5, 21], on: 'tan.foreL.s' },
      ],
    },
    {
      name: 'The woman in red',
      upright: 'Head thrown back, wrapped in the loudest colour here. She’d have danced without the music.',
      reversed: 'Most of the time you get her back. A circle looks very closed from the outside.',
      spots: [
        { at: [-3.8, 3.8, 0.8], r: [5.8, 7], on: 'red.face' }, { at: [-5.9, 10.1, -5.3], r: [8, 10], on: 'red.hair' }, { at: [-3.9, 17.9, -10.4], r: [15, 18], on: 'wrap' },
        { at: [-0.4, -27.4, -12.2], r: [16, 20], on: 'red.skirt' }, { at: [8.5, -41.8, -15.9], r: [19, 8], on: 'red.skirt' },
      ],
    },
    {
      name: 'The three cups',
      upright: 'Three cups at three heights, and one toast. Nobody has stopped to measure.',
      reversed: 'One more, to be sociable. Ask which of the three actually wanted it.',
      spots: [
        { at: [-7.7, 15.7, 6.6], r: [16, 16], on: 'cup2' }, { at: [-4.1, -13, 3.6], r: [14, 18], on: 'cup2' }, { at: [-3.6, 15.2, 9.7], r: [17, 17], on: 'cup1' },
        { at: [-0.3, 17.8, 11], r: [16, 16], on: 'cup0' }, { at: [-0.2, -16.6, 6.1], r: [15, 15], on: 'cup0' },
      ],
    },
    {
      name: 'The vine underfoot',
      upright: 'Grapes, with the party already inside them. Joy takes a summer to make.',
      reversed: 'Trailing just where they dance. More than one lovely evening has ended up on the floor.',
      spots: [{ at: [25, 44, 67], r: [12, 9] }, { at: [47, 48, 70], r: [13, 12] }, { at: [-18, 38, 71], r: [30, 6] }],
    },
    {
      name: 'The pumpkin',
      upright: 'The year’s work, fat and orange and finished. You may sit down on it.',
      reversed: 'Ripe weeks ago. Good things left lying about go soft, friendships included.',
      spots: [{ at: [72, 46, 76], r: [15, 13] }],
    },
    {
      name: 'Her yellow shoes',
      upright: 'Up on her toes already. Joy gets to the feet before the head has agreed to it.',
      reversed: 'Those will hurt in the morning. You could leave while it’s still nice.',
      spots: [{ at: [2.6, -1.4, 3], r: [6.4, 4.4], on: 'slipR' }, { at: [-2.3, -2.2, 0.9], r: [6.3, 3.9], on: 'slipL' }],
    },
    {
      name: 'The heaps of fruit',
      upright: 'More than three people could eat. It was always meant for passing round.',
      reversed: 'Plenty, and then some. After a point you’re only eating to have something to do.',
      spots: [{ at: [-92, 54, 18], r: [27, 24] }, { at: [99, 54, 1], r: [17, 26] }],
    },
    {
      name: 'The trodden ground',
      upright: 'Worn smooth. People have been meeting on this spot for years.',
      reversed: 'The same ring in the same dust. A circle can become a rut, very cheerfully.',
      spots: [{ at: [2, 34, 166], r: [370, 33] }, { at: [60, 33, 93], r: [433, 22] }],
    },
    {
      name: 'The sky',
      upright: 'Blue from end to end, with one cloud keeping well out of the way.',
      reversed: 'One cloud, and everybody has seen it. Say so; it’s less tiring than dancing round it.',
      spots: [
        { at: [154, 721, -893], r: [140, 66] }, { at: [-0.09, 0.31, -0.95], r: [0.12, 0.08], on: 'sky' }, { at: [0.01, 0.4, -0.92], r: [0.19, 0.05], on: 'sky' },
        { at: [-0.16, 0.08, -0.98], r: [0.03, 0.21], on: 'sky' }, { at: [0.17, 0.14, -0.97], r: [0.03, 0.19], on: 'sky' }, { at: [-0.51, 0.15, -0.85], r: [0.35, 0.26], on: 'sky' },
        { at: [0.51, 0.15, -0.85], r: [0.35, 0.26], on: 'sky' },
      ],
    },
  ],
};
export default notes;
