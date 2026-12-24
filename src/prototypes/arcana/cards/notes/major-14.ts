import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The water falls, and never reaches the other cup.',
  notes: [
    {
      name: 'The triangle in a square',
      upright: 'Three inside four, spirit inside matter. Together they come to seven, like a whole week.',
      reversed: 'The fire is boxed in so neatly that nobody can warm their hands at it.',
      spots: [{ at: [-1, 1, 2], r: [6, 6], on: 'seal' }],
    },
    {
      name: 'The pouring water',
      upright: 'It runs at a slant that water never would. Given patience, things that don’t mix will.',
      reversed: 'Poured too fast. A good part of every effort is ending up in the pool.',
      spots: [{ at: [-13, 200, 55], r: [15, 13] }, { at: [6, 211, 55], r: [16, 13] }],
    },
    {
      name: 'The two cups',
      upright: 'What you have, and what you need. Nothing gets lost on the way between them.',
      reversed: 'One always gives and the other always takes. Try swapping them for a week.',
      spots: [{ at: [-2, 6, -2], r: [9, 8], on: 'cupL' }, { at: [-2, -5, -2], r: [9, 8], on: 'cupL' }, { at: [-3, 5, 2], r: [9, 8], on: 'cupR' }, { at: [-3, -6, 2], r: [9, 8], on: 'cupR' }],
    },
    {
      name: 'The sun on the brow',
      upright: 'The old sign of the sun. All this mixing is done with a clear head.',
      reversed: 'You are trying to think your way into balance. The water knows more about it.',
      spots: [{ at: [0, 0, 0], r: [6, 6], on: 'sun' }],
    },
    {
      name: 'The angel',
      upright: 'Neither man nor woman, says Waite: two halves that have stopped quarrelling.',
      reversed: 'Eyes closed, hoping it will come out even. Pouring like this has to be watched.',
      spots: [{ at: [0, 2, 5], r: [8, 9], on: 'a.face' }, { at: [0, 6, 0], r: [22, 22], on: 'a.face' }],
    },
    {
      name: 'The foot in the pool',
      upright: 'One foot in, one on the bank. Feel it all, and keep somewhere dry to stand.',
      reversed: 'All your weight has been on one foot for months. No wonder everything tilts.',
      spots: [{ at: [-9.6, 50, 32], r: [16, 20] }, { at: [42, 55, 5], r: [26, 16] }],
    },
    {
      name: 'The white robe',
      upright: 'White, so that every splash would show. There isn’t one.',
      reversed: 'Spotless, and very tired of being careful.',
      spots: [{ at: [-6, 125, 28], r: [34, 58] }, { at: [-6, 225, 18], r: [44, 20] }, { at: [-50, 205, 20], r: [18, 26] }, { at: [46, 226, 20], r: [18, 16] }],
    },
    {
      name: 'The irises',
      upright: 'Named after Iris, the rainbow, who ran messages between heaven and earth.',
      reversed: 'Watered every single day. They would have liked a day off.',
      spots: [{ at: [70.7, 141, -29], r: [20, 20] }, { at: [52, 102, -20], r: [18, 20] }, { at: [84, 80, -50], r: [44, 46] }],
    },
    {
      name: 'The red wings',
      upright: 'Such wings, on someone standing so still. The strength is there, and it’s resting.',
      reversed: 'Half open, as if to leave. Part of you is somewhere else, and the other part knows.',
      spots: [{ at: [-80, 268, -20], r: [34, 40] }, { at: [80, 268, -20], r: [34, 40] }, { at: [-88, 205, -35], r: [44, 34] }, { at: [92, 205, -35], r: [44, 34] }],
    },
    {
      name: 'The path to the crown',
      upright: 'It bends from the pool up to a crown of light. The middle way is seldom straight.',
      reversed: 'You keep running at it and walking back. It asks for a pace you can hold.',
      spots: [{ at: [-167, 114, -898], r: [70, 60] }, { at: [-144, 45, -480], r: [90, 34] }, { at: [-76, 39, -231], r: [70, 20] }, { at: [-227, 90, -851], r: [60, 40] }],
    },
    {
      name: 'The pool',
      upright: 'Feeling, memory, sleep: all that lies under the surface. One toe at a time is fine.',
      reversed: 'Stay in too long and even warm water goes cold. Come out and dry off.',
      spots: [{ at: [-10, 25, 150], r: [160, 50] }, { at: [-5, 26, 60], r: [160, 24] }],
    },
    {
      name: 'The grey sky',
      upright: 'Mild and even, with nothing going on in it. You may find that restful.',
      reversed: 'After a lot of too much, ordinary weather feels like this at first.',
      spots: [{ at: [0.048, 0.38, -0.922], r: [0.3, 0.12], on: 'sky' }, { at: [-0.05, -0.02, -0.998], r: [0.05, 0.05], on: 'sky' }],
    },
  ],
};
export default notes;
