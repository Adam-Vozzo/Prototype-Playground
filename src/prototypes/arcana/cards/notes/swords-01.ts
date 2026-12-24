import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The crown turns on the point and will not settle.',
  notes: [
    {
      name: 'The crown',
      upright: 'The point goes right through it. Truth outranks whoever is wearing the gold.',
      reversed: 'You won the argument, and you are still wearing it round the house.',
      spots: [{ at: [0.8, 2, 18], r: [30, 14], on: 'crown.gold' }],
    },
    {
      name: 'The olive branch',
      upright: 'Olive, for peace. A true word can end a quarrel as well as win it.',
      reversed: 'Peace, offered in the wrong words. Try again with half as many.',
      spots: [{ at: [-4.6, -41.9, 0.7], r: [12, 39], on: 'crown.olive' }],
    },
    {
      name: 'The palm branch',
      upright: 'The victor’s leaf. You have cut through to the answer, and you may enjoy that for a minute.',
      reversed: 'A victory you keep having to explain. If it were one, you could stop.',
      spots: [{ at: [14.4, -48.1, 1.1], r: [15, 31], on: 'crown.palm' }, { at: [13.5, -76, -0.3], r: [11, 23], on: 'crown.palm' }, { at: [3.9, -14.6, 0.8], r: [11, 14], on: 'crown.palm' }],
    },
    {
      name: 'The six sparks',
      upright: 'Six yods, the Hebrew letter that begins the name of God. Grace falls on a clear thought.',
      reversed: 'Six bright ideas at once. Catch one and write it down before you run after the next.',
      spots: [
        { at: [-0.9, 0.8, 1.5], r: [9, 11], on: 'y3' },
        { at: [-0.3, 0.9, 1.5], r: [9, 10], on: 'y4' },
        { at: [0, 0.3, 1.5], r: [10, 11], on: 'y5' },
        { at: [-0.7, 1.3, 1.5], r: [10, 11], on: 'y0' },
        { at: [-0.6, 0.4, 1.5], r: [10, 11], on: 'y1' },
        { at: [-0.8, 1.6, 1.5], r: [10, 10], on: 'y2' },
      ],
    },
    {
      name: 'The sword',
      upright: 'It has two edges. What you have just understood will cut both ways, so say it with care.',
      reversed: 'Used on everything, it goes blunt. Keep it for the one thing that needs saying.',
      spots: [{ at: [-0.3, 128.9, 2.1], r: [10, 72], on: 'sword' }, { at: [0.2, 32.8, 6.3], r: [44, 12], on: 'sword' }, { at: [-0.7, -32.6, 6.6], r: [9, 8], on: 'sword.pommel' }],
    },
    {
      name: 'The fist',
      upright: 'A clear idea has come to you whole. Now you have to hold it up, and it’s heavy.',
      reversed: 'Gripped so tight that nobody can look at it, and you least of all.',
      spots: [{ at: [7.3, 72.2, -6.4], r: [25, 25], on: 'hand.skin' }, { at: [4.3, 19.1, -15.6], r: [27, 21], on: 'hand.skin' }],
    },
    {
      name: 'The white light',
      upright: 'It breaks round the hand like a struck match: the second in which you finally see it.',
      reversed: 'Dazzled is easily mistaken for enlightened. Sleep before you send it.',
      spots: [{ at: [43, 98, 0], r: [12, 30] }, { at: [-24, 60, 0], r: [30, 9] }],
    },
    {
      name: 'The cloud',
      upright: 'The sword comes out of here. A muddle is where clear ideas get made.',
      reversed: 'The fog you are arguing from. Wait until you can see your own hand.',
      spots: [{ at: [-80, 158, 4], r: [26, 28] }, { at: [-76, 202, -8], r: [26, 19] }, { at: [-71, 101, 27], r: [29, 26] }, { at: [-88, 74, 23], r: [18, 18] }],
    },
    {
      name: 'The bare peaks',
      upright: 'Nothing grows up there. Truth has a magnificent view and very little shelter.',
      reversed: 'You have thought yourself a long way up, and the people it concerns are down here.',
      spots: [{ at: [-86, -137, -734], r: [100, 33] }, { at: [195, -184, -993], r: [105, 45] }, { at: [1433, -232, -1537], r: [309, 90] }, { at: [-598, -196, -1238], r: [187, 75] }],
    },
    {
      name: 'The thread of water',
      upright: 'Feeling, keeping its own quiet course below the argument.',
      reversed: 'What you left out of your reasons. It is still running, down there.',
      spots: [{ at: [115, -153, -613], r: [113, 18] }, { at: [-145, -152, -519], r: [84, 17] }, { at: [-229, -152, -286], r: [75, 56] }, { at: [-196, -152, -514], r: [87, 22] }],
    },
    {
      name: 'The empty plain',
      upright: 'Cleared ground, with nothing on it yet. That is just what a new idea wants.',
      reversed: 'Nothing takes root while you are still revising it.',
      spots: [
        { at: [2, -150, -434], r: [193, 48] },
        { at: [175, -115, -168], r: [194, 73] },
        { at: [-199, -152, -206], r: [222, 68] },
        { at: [436, -101, -355], r: [99, 55] },
        { at: [-292, -131, -406], r: [85, 32] },
      ],
    },
    {
      name: 'The grey air',
      upright: 'Air is what this suit is made of: thought. Up here there is nothing to hide behind.',
      reversed: 'The inside of your head, just now: a great deal of weather and no view.',
      spots: [
        { at: [-0.133, 0.172, -0.976], r: [0.084, 0.084], on: 'sky' },
        { at: [0.12, 0.136, -0.983], r: [0.066, 0.103], on: 'sky' },
        { at: [0.12, -0.081, -0.989], r: [0.066, 0.094], on: 'sky' },
        { at: [-0.002, 0.305, -0.952], r: [0.21, 0.1], on: 'sky' },
        { at: [0.66, 0.023, -0.751], r: [0.208, 0.217], on: 'sky' },
        { at: [-0.677, 0.023, -0.736], r: [0.189, 0.217], on: 'sky' },
        { at: [0.494, 0.237, -0.837], r: [0.27, 0.081], on: 'sky' },
        { at: [-0.498, 0.237, -0.834], r: [0.27, 0.081], on: 'sky' },
      ],
    },
  ],
};
export default notes;
