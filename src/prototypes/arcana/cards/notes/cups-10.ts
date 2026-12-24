import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'Somebody is holding the rainbow up. His arm aches.',
  notes: [
    {
      name: 'The little house',
      upright: 'Small, with a red roof and trees on either side. It’s big enough, which is the secret.',
      reversed: 'What goes on under a nice red roof is mostly washing up. That’s home, too.',
      spots: [{ at: [95, 147, -594], r: [30, 20] }],
    },
    {
      name: 'The children',
      upright: 'Too busy dancing to look up. They think every day has one of these in it.',
      reversed: 'They hear everything, you know. They dance a bit harder when the voices go up.',
      spots: [
        { at: [-1.3, -0.1, -1.5], r: [20, 16], on: 'b.handR.s' }, { at: [-7, 15.9, -5.2], r: [28, 63], on: 'b.body.s' }, { at: [-2.5, -0.9, -3.6], r: [22, 28], on: 'b.footR.s' },
        { at: [8, 7.2, -1.9], r: [32, 65], on: 'g.body.s' }, { at: [3.1, 0.1, 3.5], r: [23, 23], on: 'g.footR.s' },
      ],
    },
    {
      name: 'His arm around her',
      upright: 'One arm for the sky and one for her. He hasn’t let go of either.',
      reversed: 'An arm round the waist can hold someone, or hold them still. Ask her which it is.',
      spots: [{ at: [-0.9, -16.7, -3.1], r: [11, 9], on: 'm.foreR.s' }, { at: [-2.2, -1.8, -2.5], r: [10, 9], on: 'm.foreR.s' }],
    },
    {
      name: 'The man',
      upright: 'A red tunic and an arm flung up. He didn’t expect to be this happy, and it shows.',
      reversed: 'He points out the rainbow rather often. It saves talking about Tuesday.',
      spots: [
        { at: [-0.2, 14.1, -7.6], r: [13, 14], on: 'm.hair' }, { at: [-2.7, 15.3, -6.9], r: [21, 23], on: 'm.body.s' }, { at: [-4.1, -16.2, -10.8], r: [21, 21], on: 'm.skirt' },
        { at: [0.3, -6.8, -0.3], r: [12, 10], on: 'm.handL.s' }, { at: [2.9, -0.1, -2.1], r: [19, 11], on: 'm.foreL.s' }, { at: [-45, 44, -89], r: [21, 23] },
      ],
    },
    {
      name: 'The woman',
      upright: 'Her arm goes up on the other side. Between them they’ve made room for all of it.',
      reversed: 'Her arm has been up since the neighbours came out. Someone should tell her it can come down.',
      spots: [
        { at: [0.2, 13.9, -7.7], r: [13, 14], on: 'w.hair' }, { at: [-4.9, -2.7, -7.6], r: [21, 42], on: 'w.skirt' }, { at: [-0.7, -5.4, 1.6], r: [12, 12], on: 'w.handR.s' },
        { at: [-2, -12.9, 2.1], r: [19, 12], on: 'w.armR.s' }, { at: [-13.2, -51.5, -19.5], r: [27, 14], on: 'train' },
      ],
    },
    {
      name: 'The ten cups',
      upright: 'Ten, the full set, and well out of reach. Nobody owns this. You get to stand under it.',
      reversed: 'Perfectly spaced, and nobody can drink from them up there. Bring one down for the table.',
      spots: [
        { at: [-0.8, -0.5, 2], r: [13, 25], on: 'cup4' }, { at: [1.2, -0.4, 1.6], r: [12, 25], on: 'cup5' }, { at: [-0.2, 0.4, 2.6], r: [16, 25], on: 'cup0' },
        { at: [-75, 304, -79], r: [15, 25] }, { at: [-55, 318, -79], r: [13, 25] }, { at: [-0.3, -1.4, 1.9], r: [12, 25], on: 'cup3' },
        { at: [2.2, -0.6, 0.6], r: [12, 25], on: 'cup6' }, { at: [54, 320, -79], r: [13, 25] }, { at: [75, 304, -79], r: [15, 25] }, { at: [95, 285, -79], r: [16, 25] },
      ],
    },
    {
      name: 'The rainbow',
      upright: 'A promise, and the oldest one about water: the flood is over, and it won’t come back.',
      reversed: 'It takes rain and sun at once. A house where nobody may cry doesn’t get one.',
      spots: [
        { at: [-114, 255, -79], r: [26, 51] }, { at: [110, 255, -79], r: [26, 51] }, { at: [0, 358, -78], r: [82, 30] }, { at: [3, 14.8, 6.2], r: [40, 37], on: 'cup1' },
        { at: [-1.4, 16.8, 7.8], r: [39, 36], on: 'cup8' }, { at: [0, 335, -79], r: [89, 33] },
      ],
    },
    {
      name: 'The trees',
      upright: 'Planted by someone who meant to stay.',
      reversed: 'Grown close enough to keep the neighbours from seeing in. It works both ways.',
      spots: [
        { at: [-181, 139, -581], r: [37, 37] }, { at: [-144, 141, -637], r: [34, 37] }, { at: [-0.09, 0.01, -1], r: [0.02, 0.02], on: 'sky' }, { at: [42, 132, -528], r: [38, 36] },
        { at: [149, 150, -528], r: [50, 38] }, { at: [242, 146, -585], r: [18, 38] },
      ],
    },
    {
      name: 'The river',
      upright: 'It comes down past the house and on through the valley. There has always been enough.',
      reversed: 'Something keeps running under all this politeness. You can hear it when they stop to breathe.',
      spots: [
        { at: [-159, 63, -378], r: [51, 14] }, { at: [-121, 67, -405], r: [63, 32] }, { at: [42, 91, -536], r: [41, 26] }, { at: [-193, 76, -452], r: [66, 39] },
        { at: [165, 82, -446], r: [66, 49] },
      ],
    },
    {
      name: 'The plain ground',
      upright: 'Bare earth, and everyone standing on it together. Nothing else was needed.',
      reversed: 'It looks a little like a stage. You can come off it now; nobody paid.',
      spots: [{ at: [2, 40, 215], r: [356, 48] }],
    },
    {
      name: 'The clear sky',
      upright: 'Washed clean. It rained here not long ago, and you can tell by the light.',
      reversed: 'Not a cloud in it, so they say. Somebody remembers the weather differently.',
      spots: [
        { at: [0.01, 0.21, -0.98], r: [0.14, 0.12], on: 'sky' }, { at: [0.01, 0.43, -0.9], r: [0.22, 0.1], on: 'sky' }, { at: [0.01, 0.1, -0.99], r: [0.23, 0.05], on: 'sky' },
        { at: [-0.54, 0.26, -0.8], r: [0.38, 0.23], on: 'sky' }, { at: [0.54, 0.26, -0.8], r: [0.38, 0.23], on: 'sky' },
      ],
    },
  ],
};
export default notes;
