import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The tapping goes on after the mason has gone home.',
  notes: [
    {
      name: 'The mallet',
      upright: 'Three taps, then he stops to look. Good work has a lot of looking in it.',
      reversed: 'Louder than it needs to be. He wants it known how late he’s working.',
      spots: [{ at: [5, 1, 6], r: [9, 8], on: 'mallet' }],
    },
    {
      name: 'The mason',
      upright: 'The one who can actually do it. Today rank counts for less, and they look up to him.',
      reversed: 'He has started doing everybody’s part, and quite enjoys being cross about it.',
      spots: [{ at: [-70, 168, 8], r: [30, 28] }, { at: [-4, 5, 0], r: [10, 11], on: 'm.face' }, { at: [-64, 116, 5], r: [28, 30] }, { at: [-64, 74, 10], r: [19, 24] }, { at: [-93, 200, -15], r: [13, 20] }],
    },
    {
      name: 'The red bench',
      upright: 'It lifts him by the height of a chair, and that’s enough. Use whatever is to hand.',
      reversed: 'From up here you can see one side of the job. Get down and walk round it.',
      spots: [{ at: [-82, 40, 28], r: [22, 22] }, { at: [-36, 46, 10], r: [26, 24] }],
    },
    {
      name: 'The plan',
      upright: 'Drawn on something you can roll up. Have the argument now, before it’s in stone.',
      reversed: 'All three remember it differently. Unroll it again before the next block goes up.',
      spots: [{ at: [4, 128, 40], r: [16, 28] }],
    },
    {
      name: 'The monk',
      upright: 'He couldn’t carve a doorstep, but he knows what the whole building is for.',
      reversed: 'He nods at everything. Ask him what he thinks he has agreed to.',
      spots: [{ at: [-1, 8, 5], r: [11, 11], on: 'k.face' }, { at: [24, 158, 42], r: [16, 14] }, { at: [22, 38, 45], r: [22, 36] }],
    },
    {
      name: 'The spotted cloak',
      upright: 'The one who pays, dressed so that you’d know it. He has come in person, which counts for more.',
      reversed: 'Money does the talking in this meeting. It has never held a chisel.',
      spots: [{ at: [42, 128, 60], r: [30, 48] }, { at: [68, 182, 34], r: [22, 26] }, { at: [70, 104, 30], r: [22, 70] }, { at: [50, 72, 50], r: [26, 26] }],
    },
    {
      name: 'Three stone pentacles',
      upright: 'Carved into the arch, where nobody can spend them. This is pay that outlives you.',
      reversed: 'Three circles only sit this neatly if somebody measured. Somebody should measure again.',
      spots: [{ at: [0, 309, 0], r: 20 }, { at: [-25.5, 276.6, 0], r: 20 }, { at: [25.5, 276.6, 0], r: 20 }],
    },
    {
      name: 'The stone flower',
      upright: 'Small, and too high up for most people to see. He carved it properly all the same.',
      reversed: 'Hours went into these petals while the main arch waited.',
      spots: [{ at: [0, 230, 0], r: [28, 20] }],
    },
    {
      name: 'The pillar',
      upright: 'It holds up the middle of everything and gets none of the looks. Go and thank yours.',
      reversed: 'All the weight comes down here. If this is you, say so before it cracks.',
      spots: [{ at: [1, 64, 8], r: [14, 48] }, { at: [2, 168, 12], r: [18, 30] }],
    },
    {
      name: 'The great arch',
      upright: 'Two halves that would fall down on their own. They lean on each other and hold up a church.',
      reversed: 'One stone is out of true, and now every stone above it has an opinion.',
      spots: [{ at: [0, 352, 9], r: [38, 18] }, { at: [-56, 318, 8], r: [32, 24] }, { at: [56, 318, 8], r: [32, 24] }, { at: [-92, 272, 8], r: [26, 34] }, { at: [92, 272, 8], r: [26, 34] }],
    },
    {
      name: 'The dark nave',
      upright: 'The part they haven’t got to yet. It can wait, it has centuries.',
      reversed: 'The part each of them thought somebody else was doing.',
      spots: [{ at: [43, 215, -390], r: [22, 42] }, { at: [-47, 205, -390], r: [22, 46] }, { at: [-44, 90, -390], r: [22, 72] }],
    },
    {
      name: 'The swept floor',
      upright: 'Somebody sweeps up the chips every evening. That’s part of building a church too.',
      reversed: 'Three people have crossed it today, and no two of them together.',
      spots: [{ at: [0, 11, 133], r: [100, 50] }],
    },
  ],
};
export default notes;
