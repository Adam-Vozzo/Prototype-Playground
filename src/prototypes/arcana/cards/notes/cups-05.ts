import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'Two cups stand behind him. He can smell the wine.',
  notes: [
    {
      name: 'The red pool',
      upright: 'Wine, and it could be blood. What was spilled here mattered; let nobody tell you otherwise.',
      reversed: 'You know the shape of this stain by heart. You’re allowed to look at another bit of floor.',
      spots: [{ at: [-99, 11, 1], r: [14, 7] }, { at: [-118, 10, -94], r: [13, 8] }, { at: [-22, 11, -62], r: [14, 11], on: 'creep6' }],
    },
    {
      name: 'The green pool',
      upright: 'What ran out of this one is green. Not every loss here is the same loss.',
      reversed: 'The odd one out. Envy, perhaps, or something bitter that you’re better off without.',
      spots: [{ at: [-47, 11, 28], r: [22, 7] }],
    },
    {
      name: 'The three spilled cups',
      upright: 'Three of the five, on their sides. He has counted them again, and it’s still three.',
      reversed: 'Empty now, so they’re easy to pick up. You may want them for something else one day.',
      spots: [{ at: [-56, 26, 18], r: [32, 18] }, { at: [-71, 27, -40], r: [37, 17] }, { at: [-65, 28, -113], r: [34, 17] }],
    },
    {
      name: 'The two standing cups',
      upright: 'Upright, full and right behind him. They’ll wait; cups are good at that.',
      reversed: 'You’ve begun to see them from the corner of your eye. Two is a perfectly good number.',
      spots: [{ at: [79, 38, 34], r: [16, 35] }, { at: [74, 51, -43], r: [19, 31] }],
    },
    {
      name: 'His pale boots',
      upright: 'Toes towards the wine. The way home starts by turning these round.',
      reversed: 'Made for walking, and a little stiff. Shift your weight and see.',
      spots: [{ at: [22, 16, 18], r: [22, 10] }, { at: [35, 23, -8], r: [13, 16] }],
    },
    {
      name: 'His bowed head',
      upright: 'Grey in the hair, eyes on the floor. When you’re sad, the world is about this wide.',
      reversed: 'It turns a little, then a little more. Nobody turns round from grief all in one go.',
      spots: [{ at: [6.9, 11.1, -1.2], r: [9, 8], on: 'hair' }, { at: [5.4, 6, -6], r: [9, 7], on: 'hair' }],
    },
    {
      name: 'The black cloak',
      upright: 'Mourning, worn from neck to ankle. It’s heavy, and just now it’s also holding him up.',
      reversed: 'Loose at the neck by now. You’re carrying it more than wearing it.',
      spots: [{ at: [17.1, 65.6, 3], r: [13, 34], on: 'cloak' }, { at: [17.8, 32.3, 2.9], r: [14, 18], on: 'cloak' }, { at: [15.5, 88.2, 3.2], r: [10, 10], on: 'cloak' }],
    },
    {
      name: 'The bridge',
      upright: 'Solid stone, over the river and home. You needn’t cross today; it’s only good to know.',
      reversed: 'Nobody pulls this up at night. Cross when you like, and take the two cups with you.',
      spots: [{ at: [120, 34, -400], r: [40, 17] }],
    },
    {
      name: 'The small keep',
      upright: 'A tower among trees, still standing. Home has gone nowhere while you grieved.',
      reversed: 'Smaller than you remember, and knocked about a bit. So are you. It still has a door.',
      spots: [{ at: [-117, 36, -460], r: [29, 31] }, { at: [-163, 43, -429], r: [30, 32] }, { at: [-61, 24, -457], r: [37, 20] }],
    },
    {
      name: 'The river',
      upright: 'Feeling that keeps moving. It runs behind his back, where he can only hear it.',
      reversed: 'It never stopped for this, which felt unkind at first. Now it sounds like company.',
      spots: [
        { at: [-62, -2, -384], r: [32, 10] }, { at: [-149, -2, -314], r: [25, 11] }, { at: [-109, 1, -384], r: [85, 38] }, { at: [134, 22, -196], r: [27, 38] },
        { at: [-44, 2, -408], r: [39, 44] }, { at: [92, -2, -380], r: [48, 14] }, { at: [-375, -2, -262], r: [70, 13] },
      ],
    },
    {
      name: 'The bare ground',
      upright: 'Nothing grows just here. It’s where you stand when there’s nothing to be done yet.',
      reversed: 'It ends just behind him, and the grass begins. The bad part has an edge after all.',
      spots: [{ at: [2, 10, 111], r: [422, 30] }, { at: [3, 10, -25], r: [540, 29] }],
    },
    {
      name: 'The dull sky',
      upright: 'The colour of a day that can’t be bothered to rain.',
      reversed: 'It’s evening, that’s all. Everything looks final while the light is going.',
      spots: [
        { at: [-0.11, 0.14, -0.98], r: [0.1, 0.23], on: 'sky' }, { at: [0.12, 0.14, -0.98], r: [0.09, 0.25], on: 'sky' }, { at: [0.01, 0.3, -0.95], r: [0.2, 0.1], on: 'sky' },
        { at: [-0.51, 0.14, -0.85], r: [0.35, 0.25], on: 'sky' }, { at: [0.51, 0.14, -0.85], r: [0.35, 0.25], on: 'sky' },
      ],
    },
  ],
};
export default notes;
