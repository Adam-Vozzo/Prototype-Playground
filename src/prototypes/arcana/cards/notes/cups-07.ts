import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'He reaches, and the cloud is cold and quite empty.',
  notes: [
    {
      name: 'His open hand',
      upright: 'Stretched out and touching nothing. Wonder and greed look much the same from behind.',
      reversed: 'Pick one, and close your fingers. The other six will forgive you.',
      spots: [{ at: [-0.5, -6.4, 0.1], r: [6.5, 6], on: 'm.handR.s' }],
    },
    {
      name: 'The man in the dark',
      upright: 'All in shadow, so that he could be anyone. He wants the lot, and he has two hands.',
      reversed: 'His arm is tired and his feet are cold. People choose quite quickly after that.',
      spots: [
        { at: [-4.1, 14.9, -11.7], r: [12, 12], on: 'm.mop' }, { at: [-1.8, 18.2, -12.1], r: [15, 20], on: 'm.coat' }, { at: [-2.4, -10.4, -13.4], r: [18, 26], on: 'm.tails' },
        { at: [-5, -15, 1.8], r: [12, 7], on: 'm.sleeveR' }, { at: [-0.9, 32.7, -9.4], r: [13, 8], on: 'm.collar' },
      ],
    },
    {
      name: 'The skull',
      upright: 'Death, just below the winner’s wreath. It’s printed under every prize, to help you choose.',
      reversed: 'You’ve read the small print, and you’re still standing here. Good. Now you can decide.',
      spots: [{ at: [32, 169, -27], r: [16, 10] }],
    },
    {
      name: 'The castle',
      upright: 'A place of your own, high up, with a flag. Nobody has mentioned the heating bill.',
      reversed: 'No road goes up to it. If you want a house, start with a door and four walls.',
      spots: [{ at: [-88, 217, -35], r: [17, 31] }, { at: [-84, 178, -23], r: [23, 20] }, { at: [-87, 143, -47], r: [11, 16] }],
    },
    {
      name: 'The laurel wreath',
      upright: 'Victory, and heavier than it looks. Read the cup before you put this on.',
      reversed: 'You could stop competing for this. Nobody would notice, and you’d sleep.',
      spots: [{ at: [33, 208, -36], r: [25, 24] }, { at: [0, 0, 0.4], r: [24, 23], on: 'crown.w' }, { at: [-0.5, -20, 0.6], r: [22, 11], on: 'crown.w' }, { at: [33, 142, -47], r: [14, 16] }],
    },
    {
      name: 'The snake',
      upright: 'Wisdom, or temptation. It’s the same snake, and it speaks very well.',
      reversed: 'It has slid out of its own cup to look into the next one. Wanting does that.',
      spots: [
        { at: [60, 389, -99], r: [14, 11] }, { at: [3.3, 2.4, 1.4], r: [10, 14], on: 'snake.11' }, { at: [0.9, 2.1, -1.1], r: [8, 10], on: 'snake.head' },
        { at: [79, 359, -95], r: [26, 24] }, { at: [78, 319, -117], r: [22, 36] },
      ],
    },
    {
      name: 'The figure in the sheet',
      upright: 'Nobody can say what is under the cloth. Many readers believe that it’s you.',
      reversed: 'Lift the sheet. Knowing is plainer than glowing, and you can do something with it.',
      spots: [{ at: [-0.3, 35.2, 5.8], r: [20, 20], on: 'veil0.s' }, { at: [-0.4, 14.8, 10.8], r: [40, 15], on: 'veil0.s' }, { at: [7, 269, -104], r: [23, 41] }, { at: [7, 239, -111], r: [21, 21] }],
    },
    {
      name: 'The blue head',
      upright: 'A beautiful face with its eyes shut: someone to love, who’ll agree to stay a dream.',
      reversed: 'It smiles at whoever is looking. That was never quite the same as liking you.',
      spots: [{ at: [-70, 348, -90], r: [22, 27] }, { at: [-71, 309, -100], r: [24, 26] }, { at: [-73, 260, -119], r: [24, 26] }],
    },
    {
      name: 'The jewels',
      upright: 'Riches, heaped past the brim. It’s surprising how little of it you could wear at once.',
      reversed: 'Think what you’d give up for each stone. The pile gets smaller quite quickly.',
      spots: [{ at: [-23, 203, -21], r: [19, 17] }, { at: [-23, 178, -19], r: [22, 19] }, { at: [-22, 143, -43], r: [15, 22] }, { at: [1.9, -22.5, 1.8], r: [6, 17], on: 'chain.s' }],
    },
    {
      name: 'The dragon',
      upright: 'A fear, sitting where a wish should be. It’s small enough to hold, if you look.',
      reversed: 'Up close it’s about the size of a cat. The worst case often is.',
      spots: [
        { at: [-7.6, 3.1, 10.3], r: [19, 20], on: 'worm.body' }, { at: [3.9, 22.2, 5.2], r: [16, 19], on: 'worm.neck.s' }, { at: [-13, 9.1, 0.1], r: [10, 14], on: 'worm.wingL.s' },
        { at: [72, 160, -92], r: [16, 12] }, { at: [80, 150, -39], r: [17, 27] },
      ],
    },
    {
      name: 'The cloud',
      upright: 'What all seven stand on. Lovely to look at, and nobody has ever built on it.',
      reversed: 'Thinner than it was. Here and there you can see straight through to the day.',
      spots: [
        { at: [87, 88, -1], r: [32, 24] }, { at: [14, 100, 4], r: [40, 18] }, { at: [132, 274, -204], r: [43, 58] }, { at: [-120, 281, -201], r: [39, 35] },
        { at: [-70, 210, -166], r: [33, 44] }, { at: [3, 135, -78], r: [141, 56] },
      ],
    },
    {
      name: 'The sky',
      upright: 'Blue above the cloud and blue below. None of this is happening anywhere in particular.',
      reversed: 'Plain daylight, the one thing this picture was hoping to avoid.',
      spots: [
        { at: [0.01, 0.32, -0.95], r: [0.2, 0.09], on: 'sky' }, { at: [96, -271, -1208], r: [261, 122] }, { at: [219, -316, -967], r: [196, 181] },
        { at: [-314, -289, -1208], r: [70, 261] }, { at: [-0.5, 0.25, -0.83], r: [0.35, 0.12], on: 'sky' }, { at: [0.5, 0.25, -0.83], r: [0.35, 0.12], on: 'sky' },
      ],
    },
  ],
};
export default notes;
