import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'It has slipped back under. The rings go on widening.',
  notes: [
    {
      name: 'The crayfish',
      upright: 'Something from the very bottom of the mind, testing the air. It gets this far most nights.',
      reversed: 'Seen by decent light, it’s a crayfish. It was more afraid of you.',
      spots: [{ at: [0, 6, 0], r: [22, 34], on: 'cray.body' }, { at: [0, 0, 4], r: [14, 16], on: 'cray.handr' }, { at: [0, 0, 4], r: [14, 16], on: 'cray.handl' }],
    },
    {
      name: 'The dog',
      upright: 'The tame part of you. It knows this road by daylight, and it’s howling all the same.',
      reversed: 'It barks at a thing until it has had a sniff. Go up closer and let it.',
      spots: [{ at: [2, 0, 0], r: [8, 9], on: 'dog.head' }, { at: [-25, 132, -57], r: [16, 18] }, { at: [-30, 104, -50], r: [22, 28] }, { at: [-60, 95, -38], r: [22, 24] }, { at: [-60, 70, -36], r: [30, 18] }],
    },
    {
      name: 'The wolf',
      upright: 'The part that never came indoors. Same moon, same song, and it means every word.',
      reversed: 'A fear you fed because it frightened you. Try calling it by its name.',
      spots: [{ at: [36, 134, -47], r: [26, 15] }, { at: [46, 98, -51], r: [26, 34] }, { at: [68, 88, -52], r: [26, 28] }, { at: [94, 101, -64], r: [18, 34] }],
    },
    {
      name: 'The dew',
      upright: 'Fifteen drops, shaped like the Hebrew letter yod. Waite calls them the dew of thought.',
      reversed: 'What settled on you overnight. Read it in the morning, before you wipe it off.',
      spots: [{ at: [0, 0, 1], r: 12, on: 'dew7' }, ...[0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14].map((i) => ({ at: [0, 0, 1] as const, r: 12, on: `dew${i}` }))],
    },
    {
      name: 'The dreaming moon',
      upright: 'Eyes shut. All her light is borrowed, and it changes whatever it falls on.',
      reversed: 'She is sinking, and the shapes in the garden are going back to being shrubs.',
      spots: [{ at: [14, 284, -408], r: [40, 60] }, { at: [13, 279, -414], r: [82, 82] }],
    },
    {
      name: 'The rays',
      upright: 'Sixteen long and sixteen short. So much light, for something so hard to see by.',
      reversed: 'They reach a little further than last night. You can make out the edges of things.',
      spots: [{ at: [13.7, 382, -424], r: [22, 24] }, { at: [13, 279, -424], r: [134, 134] }],
    },
    {
      name: 'The two towers',
      upright: 'The last built things before the wild. One window each, and no telling who’s in there.',
      reversed: 'You took them for guards. They’re only towers, and the lamp is out in both.',
      spots: [{ at: [-155, 165, -560], r: [60, 80] }, { at: [158, 165, -555], r: [60, 80] }],
    },
    {
      name: 'The stones',
      upright: 'Ordinary pebbles by the water. In this light they could be eggs, or eyes.',
      reversed: 'Pebbles after all. You can stand on them.',
      spots: [{ at: [52, 41, -10], r: [30, 17] }, { at: [28, 37, -5], r: [12, 10] }, { at: [-100, 36, -10], r: [18, 12] }],
    },
    {
      name: 'The path',
      upright: 'Out of the pool, between dog and wolf, past the towers. You see one bend of it at a time.',
      reversed: 'The next stretch is showing. It’s shorter than it felt in the dark.',
      spots: [{ at: [18, 74, -128], r: [22, 26] }, { at: [-8, 56, -40], r: [28, 18] }, { at: [11, 58, -549], r: [44, 16] }, { at: [0, 66, -140], r: [140, 26] }, { at: [0, 52, -50], r: [130, 20] }],
    },
    {
      name: 'The blue mountains',
      upright: 'The path is making for them. By moonlight nobody can judge how far they are.',
      reversed: 'Still a long way off. At least they’ve stopped moving.',
      spots: [{ at: [24, 28, -1111], r: [60, 34] }, { at: [149, 32, -1125], r: [110, 70] }, { at: [-124, 27, -1101], r: [110, 70] }],
    },
    {
      name: 'The pool',
      upright: 'The old dark water that everything here once climbed out of, you included.',
      reversed: 'You’ve had a good look into it. What looked back was mostly you.',
      spots: [{ at: [-1, 26, 139], r: [150, 40] }, { at: [-1, 26, 80], r: [150, 22] }],
    },
    {
      name: 'The night',
      upright: 'As blue as day, and it’s the middle of the night. That is this card’s whole trick.',
      reversed: 'It’s paler at one end. You needn’t finish the thought tonight.',
      spots: [{ at: [0.01, 0.255, -0.971], r: [0.3, 0.07], on: 'sky' }, { at: [0.01, 0.1, -0.99], r: [0.3, 0.25], on: 'sky' }],
    },
  ],
};
export default notes;
