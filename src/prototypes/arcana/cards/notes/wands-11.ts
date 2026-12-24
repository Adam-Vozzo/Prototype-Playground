import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The leaf rolls up again. He was about to speak.',
  notes: [
    {
      name: 'The opening leaf',
      upright: 'An idea, at the size where a loud voice would frighten it. Keep looking.',
      reversed: 'It uncurled, nobody came, and it rolled itself up again.',
      spots: [
        { at: [34, 301, 17], r: [9, 11] },
        { at: [0.127, 0.244, -0.961], r: [0.016, 0.019], on: 'sky' },
        { at: [61, 244, 9], r: [8, 10] },
        { at: [64, 94, -14], r: [10, 11] },
        { at: [44, 77, -16], r: [9, 11] },
      ],
    },
    {
      name: 'The red feather',
      upright: 'A small flame, worn in the hat. That’s where you first see he’s on fire for something.',
      reversed: 'It points wherever the wind does.',
      spots: [{ at: [-0.4, 8.6, -0.4], r: [5.5, 7.2], on: 'plume' }],
    },
    {
      name: 'The lilac hat',
      upright: 'Tipped right back, so as not to miss anything. He hasn’t learned to look bored.',
      reversed: 'He’s wearing it for the adventure he’s going to have next week.',
      spots: [{ at: [-10.2, 1.3, 2.1], r: [12, 5], on: 'felt' }],
    },
    {
      name: 'His upturned face',
      upright: 'He asks his question, and then he waits. Most people leave out the second half.',
      reversed: 'Give him a minute, and he’ll be staring just as hard at something else.',
      spots: [{ at: [-0.8, 8.4, 6], r: [4.6, 5.8], on: 'p.skull' }, { at: [-8.7, 6.6, -2.3], r: 6.6, on: 'curls' }],
    },
    {
      name: 'His two hands',
      upright: 'One high and one low: the idea up at the top, the work down at the bottom.',
      reversed: 'He’s using both hands, in case he drops this one too.',
      spots: [{ at: [-3, -3.9, 0.3], r: [5.3, 4.8], on: 'p.handL.s' }, { at: [-3, -3.6, 0.1], r: [5.9, 4.9], on: 'p.handR.s' }],
    },
    {
      name: 'The tall staff',
      upright: 'Taller than he is, and still growing. He’s wise to look up at it.',
      reversed: 'He has a firm hold on it, and no idea what it’s for.',
      spots: [
        { at: [0.6, 144, 2.9], r: [8, 43], on: 'wand' },
        { at: [-0.3, 296, 5.4], r: [8, 14], on: 'wand' },
        { at: [1.3, 229, 3], r: [7.8, 24], on: 'wand' },
        { at: [-0.9, 49, 3.4], r: [6.9, 50], on: 'wand' },
      ],
    },
    {
      name: 'The salamanders',
      upright: 'They were said to live in fire. He’s dressed as the animal he’d like to become.',
      reversed: 'Look closely: tail and mouth don’t meet. None of these circles is finished.',
      spots: [
        { at: [-9.4, -1.2, 7.4], r: [10, 18], on: 'pleats' },
        { at: [-5.2, -14.3, 2.1], r: [9, 8], on: 'upR' },
        { at: [-4.9, -8.5, 0.4], r: [7.2, 4.3], on: 'lowR' },
        { at: [0, 5, 0], r: [30, 14], on: 'newt.body' },
      ],
    },
    {
      name: 'The flame-cut boots',
      upright: 'Fire at the cuff and sand under the sole. That’s enthusiasm with something to stand on.',
      reversed: 'Splendid boots. They’ve been to the end of the street eleven times.',
      spots: [{ at: [-10, 40, 21], r: [20, 30] }, { at: [21, 39, -13], r: [21, 30] }, { at: [-3.2, -28, 2.5], r: [10, 11], on: 'p.legR.s' }],
    },
    {
      name: 'The traveller’s cloak',
      upright: 'A messenger’s cloak. His news is strange, Waite says, and you can trust him.',
      reversed: 'He did have a message when he set out. He has been distracted twice since then.',
      spots: [
        { at: [-0.4, -1.6, 13.2], r: [10, 7.9], on: 'cowl' },
        { at: [-8.7, -36, 8.5], r: [7.1, 28], on: 'mantle' },
        { at: [-2, -5.8, -4.3], r: [7.2, 10], on: 'wrist' },
        { at: [-0.4, -57, 18.5], r: [5.9, 14], on: 'stripe' },
      ],
    },
    {
      name: 'The pyramids',
      upright: 'Somebody had an idea this size once, and then fetched the first stone.',
      reversed: 'Finished one block at a time, by people who were surely bored of it.',
      spots: [{ at: [228, -117, -938], r: [55, 29] }, { at: [92, -78, -726], r: [28, 31] }],
    },
    {
      name: 'The desert',
      upright: 'Dry country, so that one green leaf counts for a great deal.',
      reversed: 'There are plenty of tracks out of here. They all stop after ten paces.',
      spots: [{ at: [1, 8, 114], r: [81, 34] }, { at: [0.023, -0.591, -0.807], r: [1.47, 0.432], on: 'sky' }],
    },
    {
      name: 'The pale sky',
      upright: 'No signposts in it, and no opinion about what he ought to be.',
      reversed: 'So much room that he can’t decide which part to be excited about.',
      spots: [{ at: [-0.09, 0.32, -0.943], r: 0.097, on: 'sky' }, { at: [0.027, 0.287, -0.957], r: [1.77, 0.475], on: 'sky' }],
    },
  ],
};
export default notes;
