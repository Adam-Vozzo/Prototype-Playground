import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The wheel turns a quarter. Everyone is where they were.',
  notes: [
    {
      name: 'The sword',
      upright: 'A sharp mind, held at rest. When luck puts you on top, you get to decide things.',
      reversed: 'Somebody still has to make the cut. The wheel won’t do it for you.',
      spots: [{ at: [16, 298, 12], r: [11, 16] }, { at: [27, 316, 12], r: [10, 14] }],
    },
    {
      name: 'The sphinx',
      upright: 'She keeps her seat at the top because she asks questions and hangs on to nothing.',
      reversed: 'Today’s riddle: why does it always come back to this?',
      spots: [{ at: [-5, 284, 2], r: [15, 17] }, { at: [3, 242, 8], r: [34, 24] }],
    },
    {
      name: 'The snake',
      upright: 'Typhon, the old breaker of things, on his way down. Falling apart is part of the turn.',
      reversed: 'Down again, and by now you know every bend by name. That’s worth something.',
      spots: [{ at: [0.4, 1.8, -1], r: 5, on: 'snake.head' }, { at: [-60, 99, 6], r: [9, 9] }, { at: [-75, 108, 6], r: [16, 10] }, { at: [-92, 124, 8], r: [14, 16] }, { at: [-80, 143, 6], r: [16, 11] }, { at: [-88, 162, 6], r: [16, 14] }, { at: [-75, 183, 6], r: [12, 12] }],
    },
    {
      name: 'The jackal-headed one',
      upright: 'Hermanubis, who guides souls, on the way up. What rises puts its back into it.',
      reversed: 'He’s pushing against the turn. If he let go, it would carry him.',
      spots: [{ at: [91, 150, 6], r: [17, 24] }, { at: [76, 118, 15], r: [17, 24] }, { at: [54, 86, 9], r: [26, 18] }, { at: [0, 76, 11], r: [56, 11] }],
    },
    {
      name: 'The letters',
      upright: 'TARO, or ROTA, which is Latin for a wheel. In between, in Hebrew: the name of God.',
      reversed: 'Four letters, going round and round, and you keep reading them as the same word.',
      spots: [{ at: [-2.7, 212, 5], r: [12, 11] }, { at: [56, 155, 5], r: [12, 11] }, { at: [-2.7, 95, 5], r: [12, 11] }, { at: [-61.5, 155, 5], r: [12, 11] }, { at: [40.8, 196, 5], r: 11 }, { at: [40, 113, 5], r: 11 }, { at: [-45, 113, 5], r: 11 }, { at: [-45, 196, 5], r: 11 }],
    },
    {
      name: 'The four small signs',
      upright: 'Mercury, sulphur, water and salt, from the alchemist’s kitchen. Change has a recipe.',
      reversed: 'The same four things in the pot, and you hoped it would come out as something new.',
      spots: [{ at: [-2.7, 184, 5], r: [10, 12] }, { at: [27, 155, 5], r: [13, 9] }, { at: [-2.7, 125, 5], r: [11, 11] }, { at: [-33, 155, 5], r: [12, 9] }],
    },
    {
      name: 'The hub of the wheel',
      upright: 'Eight spokes lead to a middle that hardly moves. Stand there when you can.',
      reversed: 'You’re out on the rim, holding tight. It’s far less dizzy in the middle.',
      spots: [{ at: [-2.7, 155, 6], r: [16, 16] }, { at: [-2.7, 155, 5], r: [74, 74] }],
    },
    {
      name: 'The winged man',
      upright: 'Aquarius, one of the four fixed signs in the corners. Luck turns, and he reads on.',
      reversed: 'He has read this chapter before, and so have you.',
      spots: [{ at: [-71, 310, 14], r: [14, 14] }, { at: [-60, 275, 20], r: [30, 34] }, { at: [-36, 325, -8], r: [28, 24] }, { at: [-96, 315, 10], r: [20, 34] }],
    },
    {
      name: 'The eagle',
      upright: 'Scorpio, on its better days. From up here every turn looks like one part of a circle.',
      reversed: 'It saw this coming from a long way off. Seeing it coming was never the hard part.',
      spots: [{ at: [54, 310, 8], r: [17, 15] }, { at: [60, 280, 0], r: [32, 28] }, { at: [92, 315, 0], r: [26, 36] }, { at: [28, 325, -20], r: [18, 26] }],
    },
    {
      name: 'The bull',
      upright: 'Taurus, who takes his time. What has weight isn’t so easily thrown about by luck.',
      reversed: 'The whole sky goes round, and he has lain down on the same spot as last time.',
      spots: [{ at: [-36, 44, 46], r: [18, 20] }, { at: [-68, 35, 38], r: [38, 40] }, { at: [-23, 18, 34], r: [13, 14] }],
    },
    {
      name: 'The lion',
      upright: 'Leo: all that fire, lying down with a book. There’s a season for roaring.',
      reversed: 'Too proud to admit that he has lost his place.',
      spots: [{ at: [36, 42, 41], r: [16, 16] }, { at: [68, 36, 38], r: [34, 40] }, { at: [18, 22, 34], r: [15, 14] }],
    },
    {
      name: 'The clouds',
      upright: 'There’s no floor up here and no ceiling. Things change, and you’re still held.',
      reversed: 'Some of it really is only weather. Give it a week before you blame yourself.',
      spots: [{ at: [-77, 231, -20], r: [40, 32] }, { at: [80, 235, -30], r: [40, 34] }, { at: [0, 0, 36], r: [110, 34] }, { at: [-90, 80, -35], r: [40, 34] }, { at: [90, 85, -35], r: [40, 34] }, { at: [0, 0.35, -0.93], r: [0.26, 0.14], on: 'sky' }, { at: [0, 0.05, -0.99], r: [0.26, 0.3], on: 'sky' }, { at: [0, 0.1, -0.95], r: [1.5, 0.9], on: 'sky' }],
    },
  ],
};
export default notes;
