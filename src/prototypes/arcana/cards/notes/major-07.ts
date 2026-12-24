import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The wheels turn. The city stays exactly as far away.',
  notes: [
    {
      name: 'The hand without reins',
      upright: 'Here is where the reins would be. He steers by knowing where he wants to go.',
      reversed: 'White knuckles, and nothing in the hand to pull on.',
      spots: [{ at: [58.5, 160, -62], r: [15, 15] }],
    },
    {
      name: 'The wand',
      upright: 'He lifts it by a finger and two sphinxes lie still. Will hardly ever needs to shout.',
      reversed: 'You can wave it harder. Nobody down there is looking.',
      spots: [{ at: [-74, 250, -45], r: [10, 18] }, { at: [-70, 205, -50], r: [9, 34] }, { at: [-63, 159, -58], r: [15, 14] }],
    },
    {
      name: 'The star on his brow',
      upright: 'Laurel for what he has won, and a star above it for where he’s going next.',
      reversed: 'Last year’s laurels. They’re very becoming, and they don’t know the road ahead.',
      spots: [{ at: [1, 300, -75], r: [18, 17] }, { at: [0, 273, -83], r: [20, 16] }],
    },
    {
      name: 'The moons on his shoulders',
      upright: 'Two faces: Urim and Thummim, a priest’s yes and no. He carries the pair of them.',
      reversed: 'One shoulder says go and the other says stay. You’ve been obeying them in turns.',
      spots: [{ at: [-42, 246, -85], r: [20, 20] }, { at: [41, 246, -85], r: [20, 20] }, { at: [-51, 200, -72], r: [18, 34] }, { at: [58, 200, -75], r: [19, 34] }],
    },
    {
      name: 'The square on his chest',
      upright: 'Four equal sides, the sign of earth. He was steady long before he was fast.',
      reversed: 'A shut box, right over the heart. What did you put in there so as to keep going?',
      spots: [{ at: [-0.3, 222, -69], r: [12, 11] }, { at: [-1, 205, -73], r: [30, 24] }],
    },
    {
      name: 'The belt of signs',
      upright: 'The zodiac round his waist and old figures below it. He leaves when the hour is right.',
      reversed: 'He has checked the stars, the date and the wind. He hasn’t asked the sphinxes.',
      spots: [{ at: [-2, 178, -74], r: [30, 11] }, { at: [1, 158, -77], r: [34, 13] }],
    },
    {
      name: 'The canopy of stars',
      upright: 'The night sky on four posts. It goes with him, so he can’t be lost for long.',
      reversed: 'Cloth stars, close enough to touch. You may be steering by your own ceiling.',
      spots: [{ at: [-54, 320, -60], r: [30, 18] }, { at: [55, 320, -60], r: [30, 18] }, { at: [-64, 275, -57], r: [17, 28] }, { at: [68, 275, -52], r: [17, 28] }, { at: [0, 325, -65], r: [50, 14] }, { at: [0, 285, -90], r: [60, 48] }],
    },
    {
      name: 'The black sphinx',
      upright: 'The part of you that asks why. It pulls to its own side, and he needs that pull.',
      reversed: '“We’ll go without you,” you said. So it has sat down.',
      spots: [{ at: [-67, 90, 32], r: [32, 40] }, { at: [-68, 35, 32], r: [42, 34] }, { at: [-15, 45, 0], r: [26, 30] }],
    },
    {
      name: 'The white sphinx',
      upright: 'The part that says yes to everything. Left alone, it would trot into the river.',
      reversed: 'Full of good intentions, and it hasn’t moved a paw.',
      spots: [{ at: [63, 90, 34], r: [32, 40] }, { at: [68, 35, 32], r: [42, 34] }, { at: [18, 45, 0], r: [26, 30] }],
    },
    {
      name: 'The car',
      upright: 'Stone takes some moving. On its front, a winged sun and an Indian sign for two made one.',
      reversed: 'Wings and wheels, and it’s still a block of stone. Something in there could stay behind.',
      spots: [{ at: [1, 115, -61], r: [60, 18] }, { at: [1, 88, -62], r: [26, 24] }, { at: [0, 95, -65], r: [66, 50] }, { at: [-84, 122, -55], r: [17, 50] }, { at: [81, 122, -54], r: [18, 50] }],
    },
    {
      name: 'The city and its river',
      upright: 'The walls he grew up behind. Every victory of his begins with leaving them.',
      reversed: 'You keep looking back to see if they’re waving from the wall.',
      spots: [{ at: [378, 115, -1334], r: [80, 90] }, { at: [-380, 100, -1334], r: [90, 90] }, { at: [186, 5, -430], r: [60, 40] }, { at: [-186, 3, -540], r: [70, 55] }, { at: [0, 100, -1334], r: [900, 110] }, { at: [0, 0, -560], r: [700, 60] }],
    },
    {
      name: 'The open country',
      upright: 'No road is marked on it. The road will be wherever he has been.',
      reversed: 'Every direction is still free, and that is exactly the trouble.',
      spots: [{ at: [-1, 10, 125], r: [120, 40] }, { at: [0, 5, 200], r: [120, 40] }, { at: [0, 0.35, -0.93], r: [0.24, 0.12], on: 'sky' }, { at: [0, 0.12, -0.99], r: [0.24, 0.16], on: 'sky' }, { at: [0, 10, 100], r: [420, 45] }, { at: [0, 0.3, -0.95], r: [1.5, 0.35], on: 'sky' }],
    },
  ],
};
export default notes;
