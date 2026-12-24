import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'Tap, tap. That star was finished hours ago.',
  notes: [
    {
      name: 'The hammer',
      upright: 'It’s light in his hand by now. The first thousand blows were the heavy ones.',
      reversed: 'Raised, and he can’t quite bring it down. Suppose this is the one that shows?',
      spots: [{ at: [0, 1, 12], r: [6.5, 5.5], on: 'hammer' }],
    },
    {
      name: 'The chisel',
      upright: 'Set upright, exactly where it should be. The care goes in before the noise.',
      reversed: 'One more little cut, then one more. It was a perfectly good star this morning.',
      spots: [{ at: [-1, -7, 3], r: [5, 6], on: 'chisel' }, { at: [-1, 0, 4], r: [5, 7], on: 'chisel' }],
    },
    {
      name: 'The coin on the bench',
      upright: 'Number seven, and it has all of him. The six before it don’t come into this.',
      reversed: 'The same star as yesterday. If it bores you, you may be ready for a harder one.',
      spots: [{ at: [7, -6, 1], r: [10, 9], on: 'work' }, { at: [0, 0, 1], r: [19, 16], on: 'work' }],
    },
    {
      name: 'His bent head',
      upright: 'What devotion looks like from outside: a man who hasn’t looked up for hours.',
      reversed: 'So close that the coin is all he sees. Sit back, and look at it from the door.',
      spots: [{ at: [0, 11, 4], r: [10, 11], on: 'm.face' }],
    },
    {
      name: 'The coin in the sand',
      upright: 'This one ended up on the floor, star and all. It taught him more than the others.',
      reversed: 'It’s nowhere near as bad as you remember. Pick it up and have another look.',
      spots: [{ at: [0, 0, 0], r: [23, 14], on: 'eighth' }],
    },
    {
      name: 'Six on the post',
      upright: 'Hung where he can see them, for the days when his hands won’t do as they’re told.',
      reversed: 'They face the road, and he keeps looking up to see if anybody has slowed down.',
      spots: [{ at: [0, 0, 1], r: 20.5, on: 'c2' }, { at: [0, 0, 1], r: 20.5, on: 'c0' }, { at: [0, 0, 1], r: 20.5, on: 'c1' }, { at: [0, 0, 1], r: 20.5, on: 'c3' }, { at: [0, 0, 1], r: 20.5, on: 'c4' }, { at: [0, 0, 1], r: 20.5, on: 'c5' }],
    },
    {
      name: 'The apprentice',
      upright: 'Nobody learns a trade alone. He’s laced in at the back, where he can’t reach by himself.',
      reversed: 'He could do with another pair of hands, and he’s too proud to turn round and ask.',
      spots: [{ at: [-44, 112, 22], r: [22, 36] }, { at: [-20, 124, 50], r: [24, 22] }, { at: [2, 88, 45], r: [24, 22] }, { at: [17, 62, 45], r: [16, 20] }, { at: [36, 43, 40], r: [22, 13] }, { at: [-19, 29, -30], r: [15, 9] }],
    },
    {
      name: 'The bench',
      upright: 'He sits astride it like a rider. It stays where it is, and he has come a long way.',
      reversed: 'The same bench since he started. His back would like a word.',
      spots: [{ at: [-68, 58, 12], r: [22, 13] }, { at: [-9, 61, 16], r: [55, 10] }, { at: [88, 60, 14], r: [24, 18] }, { at: [-68, 40, 8], r: [18, 20] }, { at: [58, 72, 0], r: [18, 13] }],
    },
    {
      name: 'The wooden post',
      upright: 'Look at the grain, slow years packed close together. That’s what makes it strong.',
      reversed: 'He’s running out of room on it. Some of these could go to the people who’d use them.',
      spots: [{ at: [98, 214, -20], r: [18, 40] }, { at: [94, 310, -20], r: [26, 100] }, { at: [94, 140, -20], r: [26, 80] }],
    },
    {
      name: 'The small white town',
      upright: 'It’ll still be there when he’s done. He’ll go down when he has something to bring.',
      reversed: 'Everybody who might want one of these lives there, and not one of them has been told.',
      spots: [{ at: [-166, -66, -636], r: [42, 28] }, { at: [-160, -96, -580], r: [56, 22] }],
    },
    {
      name: 'The sandy yard',
      upright: 'Gold chips all over the place. You can’t cut a star and keep the floor clean.',
      reversed: 'He sweeps it more than it needs. Sweeping is so much easier than starting.',
      spots: [{ at: [0, 22, 118], r: [100, 50] }, { at: [0, 21, 50], r: [120, 24] }],
    },
    {
      name: 'The blank sky',
      upright: 'Nothing up there to look at, which suits him. He has no idea what time it is.',
      reversed: 'It’s getting late, and he’s telling himself there’s light enough for one more.',
      spots: [{ at: [-0.05, 0.07, -0.99], r: [0.14, 0.16], on: 'sky' }, { at: [-0.04, 0.24, -0.97], r: [0.16, 0.14], on: 'sky' }, { at: [-0.1, -0.12, -0.99], r: [0.08, 0.08], on: 'sky' }],
    },
  ],
};
export default notes;
