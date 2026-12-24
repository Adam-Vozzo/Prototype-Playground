import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The coin is warm. Somebody has only just let go.',
  notes: [
    {
      name: 'The thumb',
      upright: 'Laid lightly along the rim. An offer like this needs no more grip than that.',
      reversed: 'Press any harder and you’ll find out how far a coin can jump.',
      spots: [{ at: [23, 71, 24], r: [10, 7], on: 'hand.skin' }],
    },
    {
      name: 'The gold coin',
      upright: 'One coin, the seed of a whole suit: money, work, body, home. It is ready to be planted.',
      reversed: 'Waite called this “the evil side of wealth”: a coin that ends up owning you.',
      spots: [{ at: [-0.4, 57, 3], r: 49, on: 'coin' }],
    },
    {
      name: 'The open hand',
      upright: 'It shines, it asks for nothing, and it is holding still. The next move is yours.',
      reversed: 'Still held out, after all this time. Did you take the offer for a trick?',
      spots: [{ at: [15, 168, 20], r: [50, 20] }, { at: [84, 197, 24], r: [20, 34] }, { at: [-30, 166, 20], r: [24, 22] }],
    },
    {
      name: 'The cloud',
      upright: 'All four aces come out of a cloud. Beginnings seldom show you where they started.',
      reversed: 'You can’t see who the hand belongs to. Where money is concerned, it’s fair to ask.',
      spots: [{ at: [-74, 226, -4], r: [36, 42] }, { at: [-70, 168, 14], r: [34, 34] }, { at: [-72, 122, 8], r: [38, 26] }],
    },
    {
      name: 'The white lilies',
      upright: 'White lilies, for a clean motive. You want the thing itself, and nothing sly.',
      reversed: 'White shows every mark. Look at your reasons again, if you keep having to explain them.',
      spots: [
        { at: [-84, -24, -41], r: [19, 17] }, { at: [-80, -52, -41], r: [20, 24] }, { at: [-83, -40, -354], r: [68, 32] },
        { at: [66, -22, -39], r: [16, 18] }, { at: [68, -56, -40], r: [18, 24] }, { at: [109, -46, -47], r: [14, 28] }, { at: [122, -44, -346], r: [18, 24] },
      ],
    },
    {
      name: 'The blue mountain',
      upright: 'Cold and a long way off. The coin is for this: the thing you’d like to climb.',
      reversed: 'The big plan, kept so far off that you never quite have to start.',
      spots: [{ at: [172, -234, -1780], r: [36, 30] }],
    },
    {
      name: 'The arch of roses',
      upright: 'The way out is in full flower, and there’s no gate in it. The garden is where you begin.',
      reversed: 'You’ve admired it from this side for years. It was made for walking through.',
      spots: [{ at: [79, 24, -511], r: [42, 17] }, { at: [44, -22, -511], r: [15, 48] }, { at: [118, -22, -511], r: [15, 48] }],
    },
    {
      name: 'The rose hedge',
      upright: 'Red roses for desire, with thorns to guard it. Behind a hedge like this, things can grow.',
      reversed: 'It keeps trouble out. Lately it has been keeping you in as well.',
      spots: [{ at: [4, -48, -511], r: [38, 28] }, { at: [-110, -48, -511], r: [94, 28] }, { at: [168, -46, -511], r: [46, 28] }],
    },
    {
      name: 'The yellow path',
      upright: 'Plain and already trodden. It starts right where you’re standing.',
      reversed: 'It seems to narrow the longer you look at it. Try walking instead.',
      spots: [{ at: [26, -76, -262], r: [40, 34] }, { at: [68, -76, -480], r: [28, 46] }, { at: [4, -76, -111], r: [40, 34] }, { at: [-14, -76, -60], r: [32, 24] }],
    },
    {
      name: 'The lawn',
      upright: 'Good soil, the dullest thing in the picture and the only part that can grow anything.',
      reversed: 'You’re waiting for a harvest, and nobody has dug the beds yet.',
      spots: [{ at: [-70, -76, -200], r: [80, 60] }, { at: [110, -76, -200], r: [70, 60] }],
    },
    {
      name: 'The quiet sky',
      upright: 'No sign, no trumpet. Good offers do tend to turn up on an ordinary day.',
      reversed: 'You keep searching it for a sign, with one held out right in front of you.',
      spots: [{ at: [-0.02, 0.2, -0.98], r: [0.17, 0.12], on: 'sky' }, { at: [0.05, 0.34, -0.94], r: [0.24, 0.16], on: 'sky' }],
    },
  ],
};
export default notes;
