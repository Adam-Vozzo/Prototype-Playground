import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The cheering stops a little before he has passed.',
  notes: [
    {
      name: 'The laurel on his head',
      upright: 'Apollo’s leaf, kept for winners. Hold your head still and let them put it on.',
      reversed: 'Laurel dries out by the end of the week. What you did to earn it keeps.',
      spots: [{ at: [-8.4, 0.7, 0.3], r: [9, 4.4], on: 'laurel' }],
    },
    {
      name: 'The red ribbon',
      upright: 'Good news used to arrive like this, on horseback, with a bow on it.',
      reversed: 'This is the part he tied himself.',
      spots: [{ at: [-0.2, 0.7, 1.6], r: [8, 3.9], on: 'knot' }, { at: [13, 3.9, -0.1], r: [7.5, 3.8], on: 'tail0' }],
    },
    {
      name: 'The second wreath',
      upright: 'One for him, and one held up for everybody who isn’t riding.',
      reversed: 'Raised high, in case anyone missed the first. Who is he trying to convince?',
      spots: [
        { at: [-4.2, 114, 2], r: 24, on: 'staff.w' },
        { at: [23, 111, -64], r: [8, 24], on: 'h.f1r' },
        { at: [-3.6, -46, 2], r: [11, 36], on: 'staff.w' },
        { at: [-2.7, -4.6, 1], r: [6, 8], on: 'r.handR.s' },
        { at: [0.2, 4.6, 0], r: [11, 18], on: 'staff.w.leaf0' },
      ],
    },
    {
      name: 'His lifted chin',
      upright: 'He’s letting himself be looked at, which is harder than it seems.',
      reversed: 'He isn’t smiling. He’s listening for one voice, and it isn’t in the crowd.',
      spots: [{ at: [-4.6, 5.3, 3], r: 7.6, on: 'r.skull' }],
    },
    {
      name: 'The white horse',
      upright: 'White, for strength that has been taught manners. It did most of the walking.',
      reversed: 'That sideways look. The horse was there, and it knows how the day really went.',
      spots: [{ at: [14.2, 4.6, 8.3], r: [11, 25], on: 'h.head' }, { at: [18.4, 42, 8], r: [19, 16], on: 'h.neck' }, { at: [18.7, 17.7, 2.3], r: [16, 20], on: 'h.neck' }],
    },
    {
      name: 'The red cloak',
      upright: 'Red enough to be seen from the back row. Today is what the good coat is for.',
      reversed: 'It drags a long way behind him. Part of it is still in last year.',
      spots: [{ at: [-21, 10.2, -1.7], r: [11, 23], on: 'cloak' }, { at: [-25, -25, -14.3], r: 13, on: 'cloak' }, { at: [-18.2, 18.3, 9], r: [11, 7.9], on: 'cloak' }],
    },
    {
      name: 'The green cloth',
      upright: 'Trimmed by hand, right down to the hem. Someone sat up late so this would look easy.',
      reversed: 'It hides nearly the whole horse. People clap for the cloth and don’t ask what’s under it.',
      spots: [
        { at: [0.9, 54, 32], r: [36, 28], on: 'cap.r' },
        { at: [-24, 72, 33], r: [21, 39], on: 'cap.r' },
        { at: [52, 56, 29], r: 26, on: 'cap.r' },
        { at: [-2.4, -23, 4.1], r: [16, 13], on: 'r.legR.s' },
      ],
    },
    {
      name: 'The other staves',
      upright: 'They stand as straight as his. Nobody wins a thing like this alone.',
      reversed: 'No wreath on any of these. One of them may be yours.',
      spots: [
        { at: [0.272, 0.169, -0.947], r: [0.061, 0.085], on: 'sky' },
        { at: [-89, 257, -64], r: [35, 56] },
        { at: [-2, 268, -74], r: [13, 29] },
        { at: [0.335, 0.19, -0.923], r: [0.061, 0.11], on: 'sky' },
      ],
    },
    {
      name: 'The people on foot',
      upright: 'They walk while he rides, and some of them are singing. Learn their names.',
      reversed: 'They have their own roads home to think about. It’s nothing personal.',
      spots: [{ at: [137, 99, -71], r: [25, 67] }, { at: [92, 80, -108], r: [20, 47] }, { at: [-96, 165, -71], r: [38, 23] }],
    },
    {
      name: 'The road',
      upright: 'Sanded for the occasion, with petals on it. Enjoy it; it leads back to ordinary work.',
      reversed: 'After the parade somebody sweeps it, and then it’s just the way home.',
      spots: [{ at: [22, -41, 77], r: [71, 27] }, { at: [0.101, -0.675, -0.73], r: [1.51, 0.445], on: 'sky' }],
    },
    {
      name: 'The clear sky',
      upright: 'For once, nobody is standing in your light.',
      reversed: 'It looks just the same whether anyone claps or not.',
      spots: [{ at: [0.031, 0.384, -0.923], r: [0.098, 0.085], on: 'sky' }, { at: [0.126, 0.391, -0.912], r: [1.92, 0.435], on: 'sky' }],
    },
  ],
};
export default notes;
