import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'They stopped an hour ago. He is still swinging.',
  notes: [
    {
      name: 'The frown',
      upright: 'He’s worried, and he’s staying. Up close, that’s what courage looks like.',
      reversed: 'He has stopped telling faces apart. Everyone who comes up the hill gets this one.',
      spots: [{ at: [0, 7.3, 8.3], r: [8, 10], on: 'm.skull' }],
    },
    {
      name: 'The upper hand',
      upright: 'He has it, quite literally. Now keep it loose, so that it lasts.',
      reversed: 'It’s lonely work, having the upper hand.',
      spots: [{ at: [-2.9, -5.7, -0.9], r: 5.5, on: 'm.handR.s' }, { at: [3.4, -7.5, -0.4], r: [6.1, 9], on: 'wristR' }],
    },
    {
      name: 'The odd shoes',
      upright: 'One shoe, one boot. Being right didn’t wait for him to get dressed.',
      reversed: 'He ran out so fast to defend himself that he never asked what the matter was.',
      spots: [{ at: [-90, 38, 0], r: [21, 10] }, { at: [42, 51, 13], r: [22, 17] }],
    },
    {
      name: 'His own staff',
      upright: 'Held across him like the bar on a door. It says no without hitting anybody.',
      reversed: 'He hasn’t put it down since breakfast. Look at the knuckles.',
      spots: [
        { at: [3.2, 258, 4.3], r: 14, on: 'staff' },
        { at: [2.9, 10.8, 1.9], r: [13, 12], on: 'staff.leaf0' },
        { at: [-0.1, 190, 4.5], r: [13, 14], on: 'staff' },
        { at: [-0.7, 124, 2.3], r: [13, 15], on: 'staff' },
        { at: [-0.8, 87, 3.1], r: [12, 15], on: 'staff' },
        { at: [2.4, -7.1, 0.6], r: 6.8, on: 'm.handL.s' },
        { at: [-1.6, 23, 3.5], r: [16, 15], on: 'staff' },
      ],
    },
    {
      name: 'The six staves',
      upright: 'Six against one, and every one of them has to aim uphill.',
      reversed: 'Six staves and not one face. Are they attacking you, or trying to get your attention?',
      spots: [
        { at: [-0.2, 403, 7.6], r: [12, 31], on: 'w2' },
        { at: [0.5, 471, 7.1], r: [13, 33], on: 'w0' },
        { at: [0.1, 452, 6.6], r: [11, 32], on: 'w1' },
        { at: [-0.4, 399, 7.2], r: [12, 31], on: 'w3' },
        { at: [-0.1, 444, 7.1], r: [12, 32], on: 'w4' },
        { at: [-2.1, 414, 6.9], r: [13, 32], on: 'w5' },
        { at: [-86, 101, 83], r: [9, 47] },
        { at: [-56, 71, 88], r: [9, 57] },
        { at: [-19, 22, 98], r: [10, 61] },
        { at: [7, 22, 98], r: [10, 61] },
        { at: [51, 71, 84], r: [10, 58] },
        { at: [71, 42, 92], r: [10, 51] },
        { at: [68, -12, 101], r: [10, 40] },
        { at: [82, -10, 105], r: [10, 40] },
        { at: [-46, -6, 104], r: [9, 40] },
      ],
    },
    {
      name: 'His wide stance',
      upright: 'Feet apart, knees loose: he can be pushed a good deal without being moved.',
      reversed: 'It’s a tiring way to stand. If you sat down, it would still be your hill.',
      spots: [{ at: [0.2, -3.5, 3.8], r: [7.6, 15], on: 'calfL' }, { at: [1.6, -27, 4.3], r: [7.6, 16], on: 'm.legR.s' }],
    },
    {
      name: 'The green tunic',
      upright: 'The same green as the hill. He belongs up here, and it shows.',
      reversed: 'Soaked through, laces undone, and he’d tell you that he’s perfectly comfortable.',
      spots: [{ at: [-4.8, 6.6, 7.3], r: [17, 22], on: 'blouse' }, { at: [0.3, -2.7, 6], r: [11, 9], on: 'capL' }, { at: [9.2, -3.6, 13.1], r: [14, 11], on: 'skirt' }],
    },
    {
      name: 'The bare rock',
      upright: 'What’s under the grass: the reason beneath the opinion.',
      reversed: 'Cracked in places. You know which of your arguments these are.',
      spots: [{ at: [40, -4, 81], r: [21, 26] }, { at: [-41, -14, 56], r: [78, 45] }, { at: [36, -4, 83], r: [63, 42] }],
    },
    {
      name: 'The high ground',
      upright: 'It’s a small hill, but it’s his, and everyone else has to come up it.',
      reversed: 'There’s barely room for one. Is it still worth this much trouble?',
      spots: [
        { at: [39, 34, 44], r: [14, 11] },
        { at: [4, 61, 90], r: [114, 19] },
        { at: [101, 19, 36], r: [29, 35] },
        { at: [-0.017, -0.284, -0.959], r: [0.95, 0.063], on: 'sky' },
      ],
    },
    {
      name: 'The sky at his back',
      upright: 'Nothing behind him but air, so nobody can come round the back.',
      reversed: 'All that open space behind him, and he hasn’t turned round once.',
      spots: [{ at: [0.062, 0.235, -0.97], r: [0.11, 0.099], on: 'sky' }, { at: [-0.017, 0.275, -0.961], r: [1.79, 0.473], on: 'sky' }],
    },
  ],
};
export default notes;
