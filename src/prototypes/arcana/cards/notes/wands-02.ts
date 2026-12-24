import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The globe goes round. The man has not moved.',
  notes: [
    {
      name: 'The globe',
      upright: 'The whole world, small enough to hold. Every plan looks this manageable from above.',
      reversed: 'A world with no weather, no strangers and no bill. No wonder he prefers this one.',
      spots: [{ at: [-32, 232, -26], r: [15, 17] }],
    },
    {
      name: 'Roses and lilies',
      upright: 'Red roses for wanting, white lilies for a clear head. A good plan takes both, crossed.',
      reversed: 'Desire and good sense, laid across each other like a barred door.',
      spots: [{ at: [-82, 73, -12], r: [28, 30] }],
    },
    {
      name: 'The staff in the ring',
      upright: 'What’s already built holds itself up. That leaves you a hand free.',
      reversed: 'This one isn’t going anywhere. Ask whether the ring is holding the wood, or you.',
      spots: [
        { at: [81, 44, -67], r: [12, 12] },
        { at: [81, 256, -70], r: [10, 41] },
        { at: [81, 186, -69], r: [10, 42] },
        { at: [82, 103, -70], r: [9, 49] },
        { at: [81, 294, -71], r: [15, 17] },
      ],
    },
    {
      name: 'Ships on the bay',
      upright: 'Proof that the water can be crossed. Some of these crews started with less.',
      reversed: 'They left while he was still improving the list.',
      spots: [
        { at: [-261, -107, -2558], r: [55, 62] },
        { at: [-573, -106, -2698], r: 64 },
        { at: [-444, -138, -2592], r: [242, 69] },
        { at: [-0.404, -0.09, -0.91], r: [0.33, 0.026], on: 'sky' },
      ],
    },
    {
      name: 'His eyes on the coast',
      upright: 'He looks up from the globe to the real thing. That’s the moment a plan begins.',
      reversed: 'So much looking. His eyes have made the crossing a hundred times without him.',
      spots: [{ at: [0.9, 7.8, 7], r: [6.5, 7.2], on: 'm.skull' }, { at: [9, 256, 5], r: [23, 16] }],
    },
    {
      name: 'The staff in his hand',
      upright: 'This one he could pick up and walk away with. Notice that his hand is on it already.',
      reversed: 'He has held it for so long that it’s holding him up.',
      spots: [
        { at: [-62, 177, -16], r: 11 },
        { at: [-67, 250, -20], r: [11, 38] },
        { at: [-67, 303, -19], r: [13, 38] },
        { at: [-68, 148, -20], r: [10, 36] },
        { at: [-22, 193, 4], r: [28, 13] },
      ],
    },
    {
      name: 'His red boots',
      upright: 'Good boots, and the toe is pointing out to sea.',
      reversed: 'The soles are as good as new, which tells you everything.',
      spots: [{ at: [-7, 40, 9], r: [15, 28] }, { at: [-25, 17, 10], r: [18, 9] }],
    },
    {
      name: 'The heavy cloak',
      upright: 'Wine-red, warm and paid for. You start this from a better place than you think.',
      reversed: 'Waite thought of Alexander here, sad in the middle of everything he owned.',
      spots: [{ at: [16, 140, 29], r: [32, 64] }, { at: [25, 62, 24], r: [27, 44] }, { at: [-23, 95, -31], r: [10, 59] }],
    },
    {
      name: 'The red-roofed house',
      upright: 'One red roof among the trees. You can go a long way if there’s somewhere to come home to.',
      reversed: 'A warm kitchen, and a chair with his name on it. It has talked him out of the trip before.',
      spots: [{ at: [177, -92, -1085], r: [24, 24] }],
    },
    {
      name: 'The country below',
      upright: 'Fields and woods, his as far as the shore, and blue hills after that. There’s more than one way out.',
      reversed: 'Comfortable enough to keep anyone indoors for life.',
      spots: [
        { at: [454, -22, -1822], r: [89, 47] },
        { at: [610, -4, -2662], r: [121, 64] },
        { at: [365, 20, -2689], r: [93, 79] },
        { at: [272, -74, -1768], r: [56, 154] },
        { at: [-106, -116, -1616], r: [48, 86] },
        { at: [0.011, -0.125, -0.992], r: [1.86, 0.059], on: 'sky' },
      ],
    },
    {
      name: 'The castle roof',
      upright: 'You built this, and it holds. That’s why you can afford to look further.',
      reversed: 'You know every crack in this floor. That’s how long you’ve been pacing.',
      spots: [{ at: [-2, 12, 98], r: [97, 41] }, { at: [113, 84, -82], r: 28 }, { at: [100, 23, -82], r: [38, 36] }, { at: [0.009, -0.601, -0.799], r: [1.52, 0.447], on: 'sky' }],
    },
    {
      name: 'The quiet sky',
      upright: 'No storm and no sign, which makes it good weather for deciding.',
      reversed: 'You’re waiting for it to clear. It’s as clear as it gets.',
      spots: [{ at: [0.089, 0.25, -0.964], r: 0.121, on: 'sky' }, { at: [0.01, 0.329, -0.944], r: [1.75, 0.387], on: 'sky' }],
    },
  ],
};
export default notes;
