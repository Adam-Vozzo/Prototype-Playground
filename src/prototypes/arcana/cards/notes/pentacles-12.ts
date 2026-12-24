import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'Moss has begun to grow on one side of the horse.',
  notes: [
    {
      name: 'The coin he carries',
      upright: 'He holds it up, and he doesn’t gaze into it as the Page does. His eyes are on the work.',
      reversed: 'Held out for so long that it might as well be painted on.',
      spots: [{ at: [0, 0, 1], r: 20.5, on: 'coin.p' }],
    },
    {
      name: 'His steady face',
      upright: 'Visor up. He has seen the whole field, and he knows how many days it’ll take.',
      reversed: 'The same view through the same bit of steel, every day. Try turning your head.',
      spots: [{ at: [-1, 7, 6], r: [8, 9], on: 'k.face' }, { at: [-28, 270, 10], r: [22, 20] }],
    },
    {
      name: 'The oak leaves',
      upright: 'Oak, for the kind of strength that takes its time. He wears it, and so does the horse.',
      reversed: 'Picked fresh, back when all this was still a new idea.',
      spots: [{ at: [-45, 295, 10], r: [23, 21] }, { at: [87, 221, 6], r: [12, 16] }],
    },
    {
      name: 'The red harness',
      upright: 'Every strap buckled and then checked again. Dull habits are what hold a day together.',
      reversed: 'Every strap is pulled tight, and nobody’s going anywhere.',
      spots: [{ at: [-60, 124, 30], r: [9, 42] }, { at: [-104, 124, 36], r: [42, 8] }, { at: [-89, 142, 36], r: [8, 34] }, { at: [19, 181, 26], r: [16, 9] }, { at: [47, 162, 18], r: [17, 13] }],
    },
    {
      name: 'The great hooves',
      upright: 'As big as dinner plates. When one comes down, the whole field hears about it.',
      reversed: 'They’ve sunk in a little. It happens to anything that stands on soft ground for long.',
      spots: [{ at: [10, 14, 32], r: [19, 18] }, { at: [-118, 13, 15], r: [16, 18] }],
    },
    {
      name: 'His armour',
      upright: 'Full steel, for a day’s digging. Small jobs get the same care as battles.',
      reversed: 'It keeps everything off him, including anybody who asks how he’s doing.',
      spots: [{ at: [-19, 224, 45], r: [22, 24] }, { at: [-38, 172, 30], r: [16, 44] }, { at: [-38, 122, 45], r: [16, 36] }, { at: [8, 170, 39], r: [34, 16] }, { at: [27, 128, 47], r: [18, 32] }, { at: [36, 90, 52], r: [36, 14] }, { at: [12, 214, 42], r: [22, 13] }],
    },
    {
      name: 'The black horse',
      upright: 'The heaviest horse in the deck, and in no hurry. It gets there with the whole load.',
      reversed: 'It would walk on if he asked. He’s waiting for the horse to decide.',
      spots: [
        { at: [18, -2, 6], r: [16, 13], on: 'h.head' }, { at: [72, 224, 8], r: [18, 26] }, { at: [44, 148, 20], r: [20, 40] }, { at: [-92, 142, 28], r: [46, 48] }, { at: [-50, 110, 28], r: [36, 26] },
        { at: [8, 56, 28], r: [17, 48] }, { at: [-122, 62, 0], r: [16, 52] }, { at: [-14, 118, 40], r: [15, 58] },
      ],
    },
    {
      name: 'The far trees',
      upright: 'Ploughmen pick a tree at the far end and walk towards it. It keeps the furrow straight.',
      reversed: 'Exactly as far away as they were last spring.',
      spots: [{ at: [116, 13, -242], r: [28, 13] }, { at: [195, 19, -240], r: [17, 14] }],
    },
    {
      name: 'The ploughed field',
      upright: 'The first furrow looks like nothing. This is what a few hundred of them look like.',
      reversed: 'He keeps to the same furrow because he knows the way. It’s called a rut.',
      spots: [{ at: [122, -4, -178], r: [66, 16] }, { at: [-88, -16, -190], r: [82, 12] }, { at: [112, -8, -96], r: [60, 14] }],
    },
    {
      name: 'The firm grass',
      upright: 'Solid ground. He made sure of that before he put any weight on it.',
      reversed: 'Nothing will come up just here, with a horse parked on it day and night.',
      spots: [{ at: [0, 0, 138], r: [105, 42] }, { at: [0, 0, 52], r: [130, 16] }],
    },
    {
      name: 'The yellow day',
      upright: 'A long one, and he has left himself enough of it.',
      reversed: 'Perfect weather for starting. So was yesterday.',
      spots: [{ at: [0.19, 0.33, -0.93], r: [0.1, 0.13], on: 'sky' }, { at: [0.05, 0.42, -0.9], r: [0.3, 0.13], on: 'sky' }, { at: [-0.12, 0.17, -0.98], r: [0.12, 0.16], on: 'sky' }, { at: [0.23, -0.03, -0.97], r: [0.09, 0.2], on: 'sky' }, { at: [-0.06, -0.11, -0.99], r: [0.12, 0.08], on: 'sky' }],
    },
  ],
};
export default notes;
