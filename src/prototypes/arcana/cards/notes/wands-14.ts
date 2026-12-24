import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'It is very hot beside the throne. No one says so.',
  notes: [
    {
      name: 'The salamander',
      upright: 'The fire-animal itself, at home by his chair. He’s calm enough for it to trust him.',
      reversed: 'The only one who still dares to cross the floor in front of him.',
      spots: [{ at: [-5.7, 6, -2], r: [19, 9], on: 'newt.body' }, { at: [12.2, 10.9, -2.3], r: [9, 8], on: 'newt.body' }],
    },
    {
      name: 'The gold lion',
      upright: 'Courage, worn on a chain. He keeps the roar for when it’s needed.',
      reversed: 'Such a small lion. It used to be enough.',
      spots: [{ at: [-12.4, 29, 19.4], r: [3.9, 4.8], on: 'chain' }, { at: [3.7, 1.8, -0.8], r: [6.9, 5.3], on: 'cap' }],
    },
    {
      name: 'The crown and its cap',
      upright: 'A crown of flames, and a cap beneath it to stop the rubbing. He means to wear it well.',
      reversed: 'The cap covers both his ears, and he has started to sleep in the crown.',
      spots: [{ at: [9.3, 5, 2.3], r: [12, 7.4], on: 'crown.gold' }, { at: [6.9, 6.7, -2.8], r: 6.3, on: 'cap' }],
    },
    {
      name: 'His profile',
      upright: 'He looks to where it’s going, and the rest of him leans the same way.',
      reversed: 'He’s looking past whoever is speaking.',
      spots: [{ at: [1.5, 6.9, 6], r: [4.2, 6.4], on: 'q.skull' }],
    },
    {
      name: 'His resting hand',
      upright: 'Closed, and at rest in his lap. It’s the kind of strength that can sit still.',
      reversed: 'A fist, when you look again.',
      spots: [{ at: [1.7, -7.2, 0.3], r: 4.7, on: 'q.handL.s' }],
    },
    {
      name: 'The flowering staff',
      upright: 'In leaf at the tip, and now and then a flame. He has never had to pull at it.',
      reversed: 'He has it by the throat. No wonder that nothing new has come up.',
      spots: [
        { at: [-84, 168, -30], r: [15, 12] },
        { at: [-83, 212, -50], r: [12, 32] },
        { at: [-79, 288, -75], r: [16, 20] },
        { at: [-85, 309, -83], r: [19, 15] },
        { at: [-71, 246, -62], r: [16, 13] },
        { at: [-83, 106, -14], r: [10, 55] },
        { at: [-84, 43, 4], r: [9, 24] },
      ],
    },
    {
      name: 'The beasts on the throne',
      upright: 'Lions for nerve. The salamanders bite their own tails: a thing seen through to the end.',
      reversed: 'Every beast behind him agrees with him. That’s the trouble with choosing them yourself.',
      spots: [
        { at: [53, 263, -102], r: 24 },
        { at: [47, 370, -100], r: [38, 31] },
        { at: [44, 304, -98], r: [39, 42] },
        { at: [92, 253, -116], r: [14, 100] },
        { at: [61, 178, 16], r: [17, 35] },
      ],
    },
    {
      name: 'The long mantle',
      upright: 'It reaches a good deal further than the chair does. So does his word.',
      reversed: 'People keep stepping on it, and he keeps blaming the people.',
      spots: [{ at: [38, 213, 12], r: [21, 26] }, { at: [61, 160, 11], r: [18, 41] }, { at: [65, 92, 27], r: [19, 45] }, { at: [80, 58, 39], r: [22, 20] }],
    },
    {
      name: 'The red robe',
      upright: 'Red to the floor, and he’s near the edge of the seat. He’d sooner do it than discuss it.',
      reversed: 'He sits the way a kettle sits.',
      spots: [
        { at: [-1.1, -15.1, 2.4], r: [14, 12], on: 'chest.cloth' },
        { at: [-38, 97, 19], r: [34, 46] },
        { at: [14, 134, 12], r: [26, 17] },
        { at: [-10.1, -5.2, 4.1], r: [7.7, 9], on: 'cape.cloth' },
        { at: [5.5, -3.8, 12.3], r: 6.6, on: 'cape.cloth' },
        { at: [-47, 173, -41], r: [25, 19] },
      ],
    },
    {
      name: 'The stone step',
      upright: 'Just high enough to see who’s standing at the back. He’ll ask them too.',
      reversed: 'Only he can see the way from up there, and he’s cross that nobody else can.',
      spots: [
        { at: [1, 39, 104], r: [68, 21] },
        { at: [43, 39, 154], r: [52, 19] },
        { at: [-13, 37, 185], r: [24, 12] },
        { at: [25, 86, 21], r: [40, 46] },
        { at: [-70, 47, -18], r: [24, 16] },
      ],
    },
    {
      name: 'The baked earth',
      upright: 'Orange, dry, and waiting for somebody to say what should be built on it.',
      reversed: 'Nothing has grown near this throne for a while. He puts it down to the soil.',
      spots: [{ at: [-69, 22, 126], r: [23, 21] }, { at: [0.014, -0.589, -0.808], r: [1.43, 0.419], on: 'sky' }],
    },
    {
      name: 'The blue sky',
      upright: 'It’s hot and clear, and he can see for days. That’s most of what he’s paid for.',
      reversed: 'No cloud dares. It might do him good to be rained on.',
      spots: [{ at: [-0.078, 0.295, -0.952], r: [0.083, 0.094], on: 'sky' }, { at: [0.017, 0.278, -0.96], r: [1.71, 0.451], on: 'sky' }],
    },
  ],
};
export default notes;
