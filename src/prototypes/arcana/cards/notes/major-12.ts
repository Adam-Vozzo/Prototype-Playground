import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The knot is loose. He has known it for some time.',
  notes: [
    {
      name: 'His calm face',
      upright: 'Waite saw deep entrancement in it. Look for pain and you won’t find any.',
      reversed: 'The patient face he keeps for visitors. Behind it he is counting the days.',
      spots: [{ at: [-0.9, 6, 0], r: [11, 13], on: 'm.face' }],
    },
    {
      name: 'The halo',
      upright: 'Light, round a head that has stopped arguing. He has seen something from down there.',
      reversed: 'The glow of being seen to suffer. It’s easily mistaken for wisdom.',
      spots: [{ at: [15, -3, 0], r: [6, 9], on: 'halo' }, { at: [0, 0, 0], r: 19, on: 'halo' }],
    },
    {
      name: 'The rope',
      upright: 'One ankle, one plain knot. It has the look of something he agreed to.',
      reversed: 'Nobody is holding the other end. Give it a tug.',
      spots: [{ at: [1.3, -37, 15], r: [14, 9], on: 'rope' }, { at: [0, -2, 8], r: [6, 11], on: 'm.footR.s' }],
    },
    {
      name: 'The folded leg',
      upright: 'Bent to make a figure 4, the number of steady things. Even upside down he’s at ease.',
      reversed: 'The free leg, still politely folded. It could have found the ground by now.',
      spots: [{ at: [-2.7, -26, 3], r: [9, 14], on: 'm.legL.s' }, { at: [-3, -2, 3], r: [10, 8], on: 'm.footL.s' }],
    },
    {
      name: 'The red hose',
      upright: 'Red for wanting things. It’s been hoisted out of the way, so that something else can lead.',
      reversed: 'All that fire, kept hanging in the air. It was meant for walking.',
      spots: [{ at: [0, -9, 3], r: [7, 19], on: 'm.shinR.s' }],
    },
    {
      name: 'The hidden hands',
      upright: 'Behind his back. He has decided to do nothing, and he is doing it thoroughly.',
      reversed: 'Tied, or only kept there? From the front it looks exactly the same.',
      spots: [{ at: [-3, -4, 1], r: [9, 8], on: 'm.foreR.s' }, { at: [3, -15, 0.5], r: [10, 8], on: 'm.armL.s' }],
    },
    {
      name: 'The blue tunic',
      upright: 'Blue for water, this card’s element. He lets it hold him, as you do when you float.',
      reversed: 'In up to the neck, and calling it patience.',
      spots: [{ at: [-0.6, 6, 7], r: [13, 17], on: 'm.body.s' }, { at: [-0.9, -6, 5], r: [15, 11], on: 'm.skirt' }],
    },
    {
      name: 'The leaves',
      upright: 'Green the whole time he hangs here. A pause can be a growing season.',
      reversed: 'They’ve had a whole summer while you made up your mind about starting.',
      spots: [{ at: [103, 266, -23], r: [34, 48] }, { at: [-95, 278, -24], r: [36, 50] }, { at: [-60, 366, -16], r: [30, 38] }, { at: [58, 366, -20], r: [32, 40] }, { at: [100, 336, -20], r: [26, 16] }, { at: [-28, 268, -18], r: [17, 20] }, { at: [58, 296, -20], r: [18, 16] }],
    },
    {
      name: 'The living cross',
      upright: 'A tau cross, shaped like a T, in living wood. What he gives up here isn’t wasted.',
      reversed: 'You took it for a gallows. It’s a tree, and trees can be climbed down.',
      spots: [{ at: [-9, 300, -14], r: [18, 18] }, { at: [-20, 315, -14], r: [150, 13] }, { at: [-9, 258, -20], r: [17, 40] }, { at: [-8, 10, -44], r: [24, 60] }, { at: [-8, -65, -45], r: [28, 50] }],
    },
    {
      name: 'The clouds',
      upright: 'To you they lie below him. To him they float overhead, as clouds should.',
      reversed: 'So far above everything that no one can reach him. Some people call that peace.',
      spots: [{ at: [183, -312, -729], r: [130, 66] }, { at: [-96, -312, -721], r: [130, 66] }],
    },
    {
      name: 'The empty sky',
      upright: 'Nothing in it at all. After a few days of that, you begin to hear yourself.',
      reversed: 'Blank for so long that waiting has started to look like a plan.',
      spots: [{ at: [0.182, -0.03, -0.983], r: [0.12, 0.2], on: 'sky' }, { at: [-0.1, -0.05, -0.99], r: [0.12, 0.22], on: 'sky' }, { at: [0.12, -0.2, -0.97], r: [0.14, 0.1], on: 'sky' }, { at: [0.03, 0.36, -0.92], r: [0.2, 0.1], on: 'sky' }],
    },
  ],
};
export default notes;
