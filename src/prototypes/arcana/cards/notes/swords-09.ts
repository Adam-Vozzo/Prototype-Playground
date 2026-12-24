import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The square of light has moved along the wall.',
  notes: [
    {
      name: 'Her face in her hands',
      upright: 'A very old way to sit, in the small hours. Nearly everyone has, people you admire included.',
      reversed: 'The hands do come down in the end. Show your face to somebody who likes it.',
      spots: [{ at: [-1, -5.3, 1.1], r: [6, 7], on: 'w.handR.s' }, { at: [-7.2, 12, -5], r: [10, 8], on: 'w.hair' }, { at: [-2.4, -8.6, 0.3], r: [5, 10], on: 'w.foreR.s' }],
    },
    {
      name: 'The nightgown',
      upright: 'White linen, and she is shaking a little. Put something warm round your own shoulders.',
      reversed: 'Creased, and nothing worse. It was a long night, and you got through it in this.',
      spots: [{ at: [-12.6, 15.8, -1.8], r: [10, 18], on: 'gown' }, { at: [-4.5, 2.4, 4.3], r: [9, 9], on: 'sleeveR' }],
    },
    {
      name: 'The square of light',
      upright: 'The shape of a window. So there is an outside, and something in it is shining.',
      reversed: 'It has moved since you last looked. The night has been getting on with it all the time.',
      spots: [{ at: [-13, 393, -56], r: [24, 24] }, { at: [-14, 421, -57], r: [29, 23] }],
    },
    {
      name: 'The signs of the zodiac',
      upright: 'Stitched on the blue squares. The sky has gone on turning over her all this while.',
      reversed: 'Cancer, Scorpio, Taurus, round and round. None of them has been keeping score.',
      spots: [
        { at: [46, 88, 46], r: [7, 7] },
        { at: [78, 86, 46], r: [7, 7] },
        { at: [17, 57, 50], r: [7, 7] },
        { at: [78, 55, 49], r: [8, 8] },
        { at: [17, 88, 45], r: [7, 7] },
        { at: [46, 57, 51], r: [7, 7] },
      ],
    },
    {
      name: 'The quilt of roses',
      upright: 'Red roses, love’s own flower, sewn in one square at a time. She is wrapped up in them.',
      reversed: 'You are starting to notice them again. That is often how it begins to lift.',
      spots: [
        { at: [62, 87, 47], r: [7, 7] },
        { at: [60, 76, 50], r: [63, 46] },
        { at: [31, 42, 51], r: [46, 19] },
        { at: [41, 111, 24], r: [36, 14] },
        { at: [77, 87, 46], r: [38, 51] },
        { at: [105, 80, 50], r: [48, 48] },
        { at: [98, 101, 37], r: [23, 26] },
      ],
    },
    {
      name: 'The carved panel',
      upright: 'One man striking down another, carved right where she sleeps: the old fight that woke her.',
      reversed: 'It is only wood, and it can’t go any further than this. You may stop fighting it in bed.',
      spots: [{ at: [-49, 45, 44], r: [27, 18] }, { at: [-94, 43, 44], r: [25, 17] }],
    },
    {
      name: 'The pillow',
      upright: 'Pushed away hours ago. It will take you back without asking any questions.',
      reversed: 'Still warm. Lie down again; you have thought about it enough for one night.',
      spots: [{ at: [-97, 109, 24], r: [20, 20] }],
    },
    {
      name: 'The bed',
      upright: 'Soft and solid, and tonight she can’t lie down in it. Her whole body is keeping watch.',
      reversed: 'It has held you every night of this. Let it do the work for once.',
      spots: [
        { at: [-54, 91, -2], r: [43, 12] },
        { at: [-54, 86, 42], r: [45, 8] },
        { at: [-77, 71, 42], r: [57, 9] },
        { at: [-20, 34, 42], r: [9, 17] },
        { at: [-139, 106, 44], r: [15, 74] },
        { at: [-133, 150, -10], r: [21, 34] },
      ],
    },
    {
      name: 'The nine swords',
      upright: 'Nine worries, one above the other. Look: they hang behind her, and none of them touches her.',
      reversed: 'Once you have said them out loud, most of the nine turn out to be the same one.',
      spots: [
        { at: [21, 294, -48], r: [109, 22] },
        { at: [22, 333, -58], r: [110, 26] },
        { at: [21, 246, -49], r: [110, 39] },
        { at: [-60, 180, -58], r: [53, 46] },
        { at: [106, 173, -52], r: [40, 40] },
      ],
    },
    {
      name: 'The black wall',
      upright: 'In the small hours nothing has an edge, so it all looks enormous. That’s the dark doing it.',
      reversed: 'It’s the same room as in the daytime. Put a lamp on and see.',
      spots: [
        { at: [97, 381, -58], r: [52, 32] },
        { at: [-83, 384, -58], r: [44, 32] },
        { at: [-61, 120, -58], r: [40, 17] },
        { at: [109, 124, -58], r: [41, 14] },
        { at: [51, 417, -58], r: [38, 32] },
        { at: [164, 276, -58], r: [59, 132] },
        { at: [52, 409, -58], r: [139, 38] },
        { at: [-21, 395, -56], r: [136, 37] },
        { at: [-150, 277, -58], r: [35, 99] },
        { at: [215, 125, -58], r: [32, 32] },
      ],
    },
    {
      name: 'The stone floor',
      upright: 'Cold, and perfectly solid. If it all starts to spin, put both feet on it for a moment.',
      reversed: 'Right where you left it. Then the kettle, then the curtains, then somebody to tell.',
      spots: [{ at: [-5, 24, 129], r: [103, 34] }, { at: [-78, 24, 94], r: [113, 46] }, { at: [71, 24, 124], r: [114, 35] }, { at: [-19, 24, 97], r: [51, 28] }],
    },
  ],
};
export default notes;
