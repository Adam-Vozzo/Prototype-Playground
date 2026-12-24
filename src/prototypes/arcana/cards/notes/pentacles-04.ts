import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'A coin rolls away. He listens for where it stops.',
  notes: [
    {
      name: 'The coin that got away',
      upright: 'He’s seen it. To pick it up he’d have to let go of the other four.',
      reversed: 'Leave it where it is. Somebody will come by who needs it more.',
      spots: [{ at: [0, 0, 0], r: [8, 6], on: 'stray' }],
    },
    {
      name: 'The pigeon',
      upright: 'It owns nothing at all, and it goes wherever it likes.',
      reversed: 'It has only come this close because you’ve stopped shooing.',
      spots: [{ at: [-1, 0, 0], r: [14, 11], on: 'pigeon.body' }],
    },
    {
      name: 'The coin on his crown',
      upright: 'Money, on his mind quite literally. He can’t nod, or bow, or look up.',
      reversed: 'Let it fall. Necks are for turning, and there’s a whole city to look at.',
      spots: [{ at: [0, 17.3, 1], r: 18, on: 'crown.coin' }],
    },
    {
      name: 'The crown',
      upright: 'Notched like a castle wall. He has built a small fortress and put it on his head.',
      reversed: 'A wall round the head keeps out thieves, and most news.',
      spots: [{ at: [0, 2.6, 6], r: [11, 4.6], on: 'crown.gold' }],
    },
    {
      name: 'His guarded face',
      upright: 'He looks left, he looks right, and there’s nobody. The watchman he pays is himself.',
      reversed: 'He has sat up with his money the way others sit up with a sick child.',
      spots: [{ at: [0, 4, 6], r: [10, 8], on: 'm.beard' }],
    },
    {
      name: 'The coin in his arms',
      upright: 'Held over the heart like a shield. What’s behind it is safe, and out of reach.',
      reversed: 'His arms are loosening. It aches at first, as anything does that was clenched.',
      spots: [{ at: [0, 0, 1], r: [23, 24], on: 'hugged' }],
    },
    {
      name: 'The coins under his feet',
      upright: 'Nobody can pull the ground from under him, and he can’t take a single step.',
      reversed: 'Lift one foot. The coin will stay put, and you’ll be walking.',
      spots: [{ at: [-1, -1, 1], r: [21, 13], on: 'underL' }, { at: [0, -1, 1], r: [21, 13], on: 'underR' }, { at: [-26, 80, 55], r: [14, 14] }, { at: [11, 80, 57], r: [14, 14] }],
    },
    {
      name: 'His robe and black fur',
      upright: 'Enough for the hardest winter. He put money by for this, and he was right to.',
      reversed: 'He wears it in fine weather too. It’s a lot to hug somebody through.',
      spots: [{ at: [-44, 164, 2], r: [18, 40] }, { at: [40, 162, 10], r: [18, 44] }, { at: [-4, 134, 62], r: [40, 16] }, { at: [-14, 106, 62], r: [32, 18] }, { at: [26, 104, 62], r: [16, 26] }],
    },
    {
      name: 'The city behind him',
      upright: 'It trades, quarrels and laughs, and it made him rich. He has his back to it.',
      reversed: 'Turn round. Behind those windows are people who knew you before the crown.',
      spots: [{ at: [124, 12, -434], r: [36, 58] }, { at: [176, -4, -430], r: [42, 42] }, { at: [-142, 0, -436], r: [66, 52] }],
    },
    {
      name: 'The weeds',
      upright: 'Life, uninvited. It found the one crack in all this paving, and it didn’t ask.',
      reversed: 'Something was always going to grow here, as soon as you stopped being so tidy.',
      spots: [{ at: [-42, 51, 226], r: [16, 10] }, { at: [-58, 52, 218], r: [14, 9] }, { at: [-18, 50, 246], r: [10, 7] }],
    },
    {
      name: 'The empty terrace',
      upright: 'Swept, solid and paid for. It has room for forty guests and a seat for one.',
      reversed: 'A table would fit here, and some friends. It would only cost you an evening.',
      spots: [{ at: [0, 47, 150], r: [95, 40] }, { at: [0, 47, 230], r: [75, 30] }],
    },
    {
      name: 'The pale sky',
      upright: 'Nothing is coming. He keeps an eye on it all the same.',
      reversed: 'It has been a fine day since morning. You were looking out for thieves.',
      spots: [{ at: [0, 0.2, -0.97], r: [0.24, 0.24], on: 'sky' }, { at: [0.16, -0.04, -0.98], r: [0.07, 0.12], on: 'sky' }, { at: [-0.16, -0.04, -0.98], r: [0.07, 0.12], on: 'sky' }],
    },
  ],
};
export default notes;
