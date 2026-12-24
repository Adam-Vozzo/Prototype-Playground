import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The same words again. One monk hums something else.',
  notes: [
    {
      name: 'The blessing hand',
      upright: 'Two fingers up and the rest folded: some of it can be told, and some has to be lived.',
      reversed: 'It’s years since anybody asked what the folded fingers are keeping back. You could.',
      spots: [{ at: [0.7, -5, 1.4], r: [8, 9], on: 'p.handR.s' }, { at: [-64, 230, 1], r: [15, 28] }],
    },
    {
      name: 'The triple cross',
      upright: 'Three bars, like the rungs of a ladder. Somebody before you has tested each one.',
      reversed: 'A ladder you may only climb after asking nicely. It was a ladder before it was a rule.',
      spots: [{ at: [63, 258, -2], r: [18, 17] }, { at: [57, 200, 0], r: [10, 45] }],
    },
    {
      name: 'The triple crown',
      upright: 'Three crowns in one, for three worlds. Wearing it takes a straight neck and practice.',
      reversed: 'The hat has grown taller over the years, and the answers have grown shorter.',
      spots: [{ at: [0, 9, 10], r: [12, 13], on: 'crown.gold' }],
    },
    {
      name: 'The Hierophant',
      upright: 'His title means “one who shows holy things”. Ask him. He’s been hoping someone would.',
      reversed: 'He says the words beautifully. Listen for whether he still hears them.',
      spots: [{ at: [-0.2, 8, 7.7], r: [12, 9], on: 'p.face' }],
    },
    {
      name: 'The band of lamb’s wool',
      upright: 'The pallium: black crosses on white wool. Whoever wears it has a flock to look after.',
      reversed: 'Cross under cross under cross. Repeating a thing doesn’t make it any truer.',
      spots: [{ at: [0, 189, 2], r: [10, 18] }, { at: [0, 215, -8], r: [46, 10] }, { at: [0, 145, 50], r: [10, 30] }, { at: [0, 95, 62], r: [11, 24] }],
    },
    {
      name: 'The crossed keys',
      upright: 'The keys of heaven. One opens the teaching, and the other one opens you.',
      reversed: 'Lying on the floor in front of everyone. Who told you not to pick them up?',
      spots: [{ at: [3, 28, 82], r: [20, 20] }],
    },
    {
      name: 'The yellow yokes',
      upright: 'Worn over the shoulders, like an ox’s. What ties you to the work also helps you pull.',
      reversed: 'Cut to fit somebody else. Shrug, and see what stays on.',
      spots: [{ at: [-79, 12, 49], r: [10, 38] }, { at: [84, 12, 48], r: [10, 38] }, { at: [-84, -30, 58], r: [9, 22] }, { at: [96, -22, 55], r: [9, 24] }, { at: [-82, 40, 46], r: [22, 12] }, { at: [86, 40, 46], r: [22, 12] }],
    },
    {
      name: 'The monk in roses',
      upright: 'He came because he longs for something. The heart wants teaching as well.',
      reversed: 'On his knees out of love, or out of habit? From behind you can’t tell. Can he?',
      spots: [{ at: [-73, 83, 45], r: [20, 20] }, { at: [-78, 0, 55], r: [46, 58] }],
    },
    {
      name: 'The monk in lilies',
      upright: 'White lilies, for a clear head. He came to understand what the other came to feel.',
      reversed: 'He has a question, and he has been waiting for a good moment since the first day.',
      spots: [{ at: [78, 83, 42], r: [20, 20] }, { at: [78, 0, 55], r: [46, 58] }],
    },
    {
      name: 'The red robe',
      upright: 'Red, all the way to the floor. Faith was hot once, and someone has kept the coals in.',
      reversed: 'It still fits, and it still impresses. That tells you nothing about who’s inside.',
      spots: [{ at: [-34, 150, 50], r: [38, 62] }, { at: [34, 150, 50], r: [38, 62] }, { at: [0, 200, -5], r: [62, 34] }],
    },
    {
      name: 'The red carpet',
      upright: 'It leads straight up to him, one step after another. You begin at the beginning.',
      reversed: 'Laid so that everyone arrives the same way. You’re allowed to walk on the stone.',
      spots: [{ at: [3, -11, 118], r: [44, 34] }, { at: [2, 38, 81], r: [40, 20] }, { at: [2, -40, 140], r: [44, 24] }],
    },
    {
      name: 'The pillars',
      upright: 'The people who raised them are long dead, and they’re still holding the roof up for you.',
      reversed: 'Walk round behind one. The building goes on a good deal further than you were told.',
      spots: [{ at: [-94, 300, -55], r: [54, 100] }, { at: [97, 300, -54], r: [54, 100] }, { at: [-90, 140, -70], r: [54, 100] }, { at: [100, 140, -75], r: [54, 100] }, { at: [0, 400, -200], r: [170, 160] }, { at: [0, 280, -114], r: [60, 60] }, { at: [0, 250, -250], r: [700, 330] }],
    },
  ],
};
export default notes;
