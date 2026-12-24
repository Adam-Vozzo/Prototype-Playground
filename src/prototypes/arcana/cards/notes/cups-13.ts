import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'Someone is crying in the cup. It might be anyone.',
  notes: [
    {
      name: 'The two angels',
      upright: 'One on each side with its wings up. Feelings as deep as these deserve a little ceremony.',
      reversed: 'Even angels work in pairs, and take turns. Who is keeping watch with you?',
      spots: [{ at: [-3.3, 7.3, 0.7], r: [10, 19], on: 'cup.angelL' }, { at: [2.9, 3.8, 0.9], r: [10, 19], on: 'cup.wingR1' }],
    },
    {
      name: 'The covered cup',
      upright: 'Lidded, like a chalice in church. What people tell her goes in, and it stays in.',
      reversed: 'Everyone else’s troubles, put away for safekeeping. A lid can also mean no more today.',
      spots: [
        { at: [0.4, 9.4, 12.7], r: [16, 23], on: 'cup' }, { at: [-0.04, 0.12, -0.99], r: [0.01, 0.02], on: 'sky' }, { at: [-0.9, -10.6, 8.4], r: [16, 9], on: 'cup' },
        { at: [-1.9, -28, 4.8], r: [9, 15], on: 'cup' }, { at: [-0.03, -0.03, -1], r: [0.04, 0.02], on: 'sky' },
      ],
    },
    {
      name: 'The red scallop',
      upright: 'A scallop, the shell that carried Venus ashore. It holds everything else together.',
      reversed: 'One small shell is keeping the whole cloak shut. That’s a lot to ask of it.',
      spots: [{ at: [-0.6, 0.5, 0.9], r: [3.8, 3.8], on: 'clasp' }],
    },
    {
      name: 'Her lowered gaze',
      upright: 'She looks until the cup begins to look back. Most of her magic is paying attention.',
      reversed: 'She can tell you what everyone here is feeling. Ask about her own and she has to think.',
      spots: [{ at: [3, 7.5, 5.6], r: [6, 7], on: 'q.face' }, { at: [5.4, 7.9, -6.2], r: [4.8, 7.4], on: 'hair' }],
    },
    {
      name: 'Her crown',
      upright: 'Tall, gold and set with pearls, which all begin as something that hurt.',
      reversed: 'The one who copes is always the one who wears this. It can come off at home.',
      spots: [{ at: [8.1, 3.8, 3.4], r: [12, 8], on: 'crown.gold' }],
    },
    {
      name: 'The cloak of ripples',
      upright: 'Cut from the sea, by the look of it. She wears the depths as others wear wool.',
      reversed: 'You can’t see where the cloak ends and the water starts. Neither can she, this week.',
      spots: [
        { at: [10, 86, 46], r: [23, 43] }, { at: [4.7, -24.2, 15.2], r: [4.5, 13.4], on: 'cape.cloth' }, { at: [6.2, -10.7, 11.9], r: [3.6, 11.4], on: 'cape.cloth' },
        { at: [28, 72, 56], r: [22, 24] },
      ],
    },
    {
      name: 'Her white gown',
      upright: 'White, and it takes on the blue of whatever is near. She lets people leave a mark.',
      reversed: 'Wet at the hem, and she says that it’s nothing. That is usually how it begins.',
      spots: [{ at: [-15, 129, 32], r: [42, 20] }, { at: [-47, 81, 11], r: [23, 37] }, { at: [-23, 90, 35], r: [22, 39] }, { at: [-2.7, -11.3, 5.3], r: [11, 11], on: 'bodice.cloth' }],
    },
    {
      name: 'The carved throne',
      upright: 'Children of the sea climb all over it. She looks after them too, and they’re stone.',
      reversed: 'Even the chair wants something from her. The stone ones, at least, can wait.',
      spots: [
        { at: [67, 286, 6], r: [16, 23] }, { at: [11, 285, -58], r: [16, 22] }, { at: [74, 88, 21], r: [17, 42] }, { at: [48, 291, -37], r: [45, 21] },
        { at: [82, 221, 6], r: [15, 59] }, { at: [77, 156, -18], r: [18, 43] }, { at: [61, 218, -35], r: [25, 38] },
      ],
    },
    {
      name: 'The pebbles',
      upright: 'Every colour, and worn smooth. Small troubles look like this after enough water.',
      reversed: 'You’ve picked up one for every person you worry about. Check your pockets.',
      spots: [{ at: [2, 43, 48], r: [60, 13] }, { at: [44, 44, 104], r: [39, 12] }, { at: [74, 50, 101], r: [15, 12] }, { at: [-66, 41, 51], r: [26, 10] }, { at: [79, 41, 126], r: [14, 8] }],
    },
    {
      name: 'The cliff',
      upright: 'Solid ground, just behind her. She can go this deep because she knows where it is.',
      reversed: 'Walk up there for an hour, alone. From the top, the tide is just water going in and out.',
      spots: [{ at: [170, 111, -296], r: [22, 86] }, { at: [-89, 71, -262], r: [24, 42] }, { at: [-121, 48, -241], r: [20, 17] }],
    },
    {
      name: 'The water',
      upright: 'Shallow here, and very deep further out. She sits where the one turns into the other.',
      reversed: 'It comes in a little further each time you say that you don’t mind.',
      spots: [{ at: [-3, 38, 212], r: [81, 36] }, { at: [-66.2, 38.5, 123.8], r: [56, 21], on: 'tide1' }, { at: [-111, 38, -85], r: [34, 31] }, { at: [133, 38, -115], r: [13, 29] }],
    },
    {
      name: 'The sky',
      upright: 'Calm, with the odd thin cloud. Nothing up there is asking her for anything.',
      reversed: 'Look up for a minute. None of that is your job.',
      spots: [
        { at: [-0.02, 0.28, -0.96], r: [0.21, 0.08], on: 'sky' }, { at: [128.3, 24, 5.1], r: [166, 166], on: 'wisp0' }, { at: [-0.12, 0, -0.99], r: [0.06, 0.11], on: 'sky' },
        { at: [0.2, 0.1, -0.97], r: [0.03, 0.11], on: 'sky' }, { at: [0.03, 0.35, -0.94], r: [0.21, 0.06], on: 'sky' }, { at: [-0.51, 0.16, -0.84], r: [0.37, 0.2], on: 'sky' },
        { at: [0.55, 0.16, -0.82], r: [0.37, 0.2], on: 'sky' },
      ],
    },
  ],
};
export default notes;
