import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The roses lean in. She hasn’t had her supper.',
  notes: [
    {
      name: 'The rabbit',
      upright: 'The old sign for plenty. It comes this close because nobody here makes sudden moves.',
      reversed: 'One more creature to look after. This one can find its own dandelions.',
      spots: [{ at: [-12, 4, -4], r: [22, 17], on: 'hare.body' }, { at: [10, 16, -4], r: [13, 26], on: 'hare.body' }],
    },
    {
      name: 'The coin in her lap',
      upright: 'Waite thought that she could see worlds in it. She can also see next week’s shopping.',
      reversed: 'She hasn’t put it down all day. Somebody else could hold it for an hour.',
      spots: [{ at: [0, 0, 1], r: 22.5, on: 'coin' }],
    },
    {
      name: 'Her lowered eyes',
      upright: 'She gives it her whole attention, and she’d do exactly the same for you.',
      reversed: 'Nobody has asked what she’s thinking, and she has stopped expecting it.',
      spots: [{ at: [3, 6, 4], r: [9, 8], on: 'q.face' }],
    },
    {
      name: 'Her crown',
      upright: 'Gold, with two red plumes, on top of all that mothering. She does run the place.',
      reversed: 'It’s heavier by the evening. Take it off, and the house will still be standing.',
      spots: [{ at: [6, 6, 6], r: [12, 11], on: 'crown.gold' }],
    },
    {
      name: 'The goat’s head',
      upright: 'A goat for Capricorn, the stubborn sort of earth. She rests an elbow on it.',
      reversed: 'Rubbed smooth on all those evenings when she said that she was fine.',
      spots: [{ at: [32, 146, 26], r: [15, 24] }],
    },
    {
      name: 'The green veil',
      upright: 'It runs from her crown down to the grass, as if the garden had asked to come along.',
      reversed: 'It has caught on the chair, the roses and everybody’s sleeves. No wonder she can’t get up.',
      spots: [{ at: [32, 238, -12], r: [15, 18] }, { at: [16, 254, 0], r: [11, 14] }, { at: [54, 198, -22], r: [12, 38] }, { at: [-2, 102, 40], r: [16, 38] }],
    },
    {
      name: 'Her red gown',
      upright: 'The warm colour in the middle of everything. You’d come in from the cold to this.',
      reversed: 'There are tears on the shoulder, and none of them are hers.',
      spots: [{ at: [-36, 118, 24], r: [25, 48] }, { at: [-50, 86, 30], r: [26, 15] }, { at: [-2, 214, 6], r: [24, 28] }, { at: [24, 188, 36], r: [28, 20] }, { at: [-54, 198, 0], r: [20, 32] }, { at: [2, 160, 30], r: [28, 14] }],
    },
    {
      name: 'The carved throne',
      upright: 'Fruit cut in stone, up the back and down the sides. Nobody leaves this house hungry.',
      reversed: 'Pears, grapes, apples, and not one of them that she can eat.',
      spots: [{ at: [60, 252, -45], r: [36, 46] }, { at: [76, 190, -25], r: [18, 56] }, { at: [56, 102, 10], r: [34, 48] }],
    },
    {
      name: 'The blue mountains',
      upright: 'There’s a whole country over there. She prefers to know one garden really well.',
      reversed: 'She used to walk there on Sundays, by herself.',
      spots: [{ at: [-206, 70, -863], r: [46, 24] }],
    },
    {
      name: 'Flowers at her side',
      upright: 'They come up wherever her light falls. People do that too.',
      reversed: 'They all lean on her. It’s sweet, and they were planted to stand up by themselves.',
      spots: [{ at: [-94, 101, -38], r: [27, 23] }, { at: [-112, 84, -35], r: [20, 30] }],
    },
    {
      name: 'The bower of roses',
      upright: 'Trained overhead, one year after another. Comfort like this is mostly upkeep.',
      reversed: 'Lovely from underneath. She could tell you exactly which bits still need doing.',
      spots: [
        { at: [16, 332, 9], r: [66, 18] }, { at: [10, 398, -130], r: [104, 20] }, { at: [-94, 300, 2], r: [22, 40] }, { at: [-104, 220, -4], r: [18, 70] }, { at: [94, 295, 4], r: [22, 46] }, { at: [97, 187, -7], r: [18, 100] }, { at: [-50, 250, -60], r: [44, 70] },
      ],
    },
    {
      name: 'The orange earth',
      upright: 'Warm, fed and raked over. Nobody thanks the soil, and it goes on holding them all up.',
      reversed: 'A field is given a year off now and then. She knows that, about fields.',
      spots: [{ at: [0, 31, 158], r: [88, 38] }, { at: [0, 46, 74], r: [110, 20] }],
    },
  ],
};
export default notes;
