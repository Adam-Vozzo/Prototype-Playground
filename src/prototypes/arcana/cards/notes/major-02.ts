import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The veil moves, and there is no wind.',
  notes: [
    {
      name: 'Her face',
      upright: 'She has heard the question. She’s waiting to see if you already know the answer.',
      reversed: 'You asked six other people before you came to her. She has been counting.',
      spots: [{ at: [-0.2, 6.6, 7.8], r: [6.5, 8], on: 'p.face' }],
    },
    {
      name: 'The crown of the moon',
      upright: 'A full disc between two horns, as Isis wore it: the moon in every phase at once.',
      reversed: 'A heavy thing, and she never takes it off. Even the wise need an evening of not knowing.',
      spots: [{ at: [-0.2, 20, 6.9], r: [18, 8.5], on: 'disc0' }],
    },
    {
      name: 'The cross on her breast',
      upright: 'A cross of the sun, on a woman of the moon. She has room for both of them.',
      reversed: 'Worn right over the heart, where a feeling is easily mistaken for a rule.',
      spots: [{ at: [-0.4, -0.5, 0.8], r: [6, 7.5], on: 'cross' }],
    },
    {
      name: 'The scroll',
      upright: 'TORA, the law, half under her cloak. Some things are said and some are only implied.',
      reversed: 'A secret, tucked further in. It used to protect somebody; now it’s just taking up room.',
      spots: [{ at: [2, 0, 5.5], r: [24, 15], on: 'tora' }],
    },
    {
      name: 'The moon at her feet',
      upright: 'Tides, dreams and changing moods, resting by her foot like a cat.',
      reversed: 'Moods, kept underfoot and politely ignored. They pull at the water all the same.',
      spots: [{ at: [48, 75, 100], r: [10, 30] }, { at: [24, 44, 104], r: [26, 13] }, { at: [-14, 56, 100], r: [9, 16] }],
    },
    {
      name: 'Her gown, turning to water',
      upright: 'Cloth at the knee, water at the hem. It’s said that every stream in the deck starts here.',
      reversed: 'It runs off quietly while you’re talking. What isn’t heard finds another way out.',
      spots: [{ at: [-16, 72, 62], r: [28, 32] }, { at: [20, 80, 55], r: [34, 40] }, { at: [-30, 28, 75], r: [52, 16] }, { at: [40, 28, 85], r: [40, 16] }, { at: [80, 17, 95], r: [40, 22] }, { at: [82, 15, 190], r: [30, 38] }, { at: [-34, 150, 50], r: [16, 44] }, { at: [30, 160, 40], r: [18, 60] }, { at: [0, 178, 25], r: [26, 24] }],
    },
    {
      name: 'The pomegranates',
      upright: 'Split open and full of seed. Persephone ate a few and belonged to two worlds.',
      reversed: 'Ripe, a good while ago. What you know and never use goes soft in the bowl.',
      spots: [{ at: [0, 294, -44], r: [20, 17] }, { at: [-47, 266, -44], r: [15, 15] }, { at: [51, 264, -44], r: [14, 15] }, { at: [-49, 195, -44], r: 14 }, { at: [53, 195, -44], r: 13 }, { at: [-58, 110, -44], r: [10, 14] }, { at: [60, 110, -44], r: [9, 14] }],
    },
    {
      name: 'The two pillars',
      upright: 'Boaz the dark and Jachin the pale, from Solomon’s temple. She won’t take a side.',
      reversed: 'Yes or no, dark or light: you keep asking her to choose. She lives in the gap.',
      spots: [{ at: [-86, 186, -25], r: [26, 80] }, { at: [87, 186, -27], r: [28, 80] }, { at: [-86, 348, -21], r: [54, 20] }, { at: [86, 348, -21], r: [54, 20] }, { at: [-88, 300, -21], r: [33, 32] }, { at: [90, 300, -21], r: [33, 32] }, { at: [-88, 60, -25], r: [34, 60] }, { at: [88, 60, -25], r: [32, 60] }, { at: [-222, 200, -100], r: [42, 200] }, { at: [222, 200, -100], r: [42, 200] }],
    },
    {
      name: 'The veil',
      upright: 'Only cloth, between you and what you half know. It lifts for people who sit still.',
      reversed: 'Something keeps tapping on the other side. You have turned the music up.',
      spots: [{ at: [-40, 305, -44], r: [16, 20] }, { at: [38, 305, -44], r: [18, 20] }, { at: [0, 325, -45], r: [60, 14] }, { at: [-44, 232, -44], r: [20, 24] }, { at: [40, 232, -44], r: [22, 24] }, { at: [-55, 150, -44], r: [12, 40] }, { at: [58, 150, -44], r: [10, 40] }],
    },
    {
      name: 'The sea',
      upright: 'All that you know without having been told, as far as the horizon.',
      reversed: 'Flat and polite today. That much water is never doing nothing.',
      spots: [{ at: [380, -27, -1310], r: [75, 100] }, { at: [-400, -27, -1310], r: [65, 100] }, { at: [0, -60, -1310], r: [2200, 110] }],
    },
    {
      name: 'The stone floor',
      upright: 'A place to sit down and say nothing. There’s room on it for one more.',
      reversed: 'Swept and empty. Keep people at this distance and after a while they stop coming.',
      spots: [{ at: [-45, 20, 205], r: [70, 45] }, { at: [-85, 20, 60], r: [50, 14] }, { at: [40, 20, 260], r: [70, 40] }, { at: [0, 15, 60], r: [420, 28] }],
    },
    {
      name: 'The first stars',
      upright: 'Dusk, and one or two are out already. This is the hour when you notice things.',
      reversed: 'A handful of stars, and you’re asking for a floodlight. Let your eyes get used to it.',
      spots: [{ at: [0.13, 0.4, -0.9], r: [0.1, 0.08], on: 'sky' }, { at: [0, 0.38, -0.92], r: [0.24, 0.1], on: 'sky' }, { at: [0, 0.15, -0.98], r: [0.26, 0.2], on: 'sky' }, { at: [0, 0.3, -0.95], r: [1.5, 0.35], on: 'sky' }],
    },
  ],
};
export default notes;
