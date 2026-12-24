import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'Dust settles on his knees. Nobody dares to say so.',
  notes: [
    {
      name: 'The level stare',
      upright: 'He has heard every excuse there is, and he’ll still hear you out.',
      reversed: 'Staring a thing down works on people. It has never worked on facts.',
      spots: [{ at: [-0.4, 7.6, 8.3], r: [9, 6.5], on: 'p.face' }],
    },
    {
      name: 'The closed crown',
      upright: 'Closed over the top and set with stones all round. There’s nobody above him to ask.',
      reversed: 'No one above him, so no one to say “are you sure?”',
      spots: [{ at: [0.1, 5, 9.8], r: [10.5, 7.5], on: 'crown.gold' }],
    },
    {
      name: 'The white beard',
      upright: 'Years, worn down to the chest where everyone can count them. He has earned the chair.',
      reversed: '“We have always done it like this” is mostly a very long beard.',
      spots: [{ at: [0, -12, 10.5], r: [7.5, 16], on: 'beard0' }],
    },
    {
      name: 'The ankh',
      upright: 'His sceptre is the old sign for life. Good rules are there to keep something alive.',
      reversed: 'The sign for life, held in a fist. Open your hand a little and see what stays.',
      spots: [{ at: [0, 32, 1], r: [7, 7], on: 'sceptre' }, { at: [0, 13, 1], r: [4.5, 14], on: 'sceptre' }, { at: [1, -6, 0], r: [6.5, 6], on: 'fingers' }],
    },
    {
      name: 'The golden orb',
      upright: 'The world, in the palm of his hand. He is careful with it, because it’s heavy.',
      reversed: 'Smaller than he thinks. Most of the world has never been in anybody’s hand.',
      spots: [{ at: [0.2, 4, 0.4], r: [6, 8], on: 'orb' }],
    },
    {
      name: 'The rams’ heads',
      upright: 'Four on the throne and one on his shoulder: Aries, the sign that likes to go first.',
      reversed: 'Two rams on a narrow path can stand there until winter. Somebody has to step back.',
      spots: [{ at: [-62, 126, 47], r: [32, 30] }, { at: [70, 126, 46], r: [30, 30] }, { at: [-68, 303, -48], r: [22, 34] }, { at: [72, 303, -47], r: [22, 34] }, { at: [41, 206, -7], r: [18, 17] }],
    },
    {
      name: 'The armour',
      upright: 'Iron under the robe, down to the toes. He sleeps lightly so that others can sleep.',
      reversed: 'That war has been over for some years. Your feet must be killing you.',
      spots: [{ at: [32, 105, 56], r: [20, 44] }, { at: [36, 44, 72], r: [22, 22] }, { at: [-10, 58, 62], r: [16, 38] }, { at: [-58, 175, 8], r: [18, 18] }],
    },
    {
      name: 'The red robes',
      upright: 'Red on red. He feels all of it, and he still sits up straight.',
      reversed: 'Temper, neatly folded and worn as a robe of office.',
      spots: [{ at: [-14, 128, 56], r: [36, 38] }, { at: [-22, 198, -4], r: [48, 34] }, { at: [34, 178, 0], r: [40, 24] }, { at: [6, 90, 45], r: [22, 30] }],
    },
    {
      name: 'The stone throne',
      upright: 'Cut square, out of the mountain. A thing that doesn’t move can be leaned on.',
      reversed: 'No cushion. He has confused being uncomfortable with being right.',
      spots: [{ at: [-36, 285, -62], r: [36, 36] }, { at: [44, 285, -62], r: [36, 36] }, { at: [4, 305, -62], r: [70, 24] }, { at: [-62, 78, 34], r: [22, 46] }, { at: [70, 78, 34], r: [22, 46] }, { at: [3, 24, 40], r: [122, 20] }, { at: [3, 70, 20], r: [50, 40] }, { at: [3, 250, -62], r: [74, 66] }],
    },
    {
      name: 'The thin river',
      upright: 'Easy to miss: one line of feeling, running along behind the throne.',
      reversed: 'He hasn’t turned round to look at it in years. It’s still there.',
      spots: [{ at: [-135, 20, -167], r: [30, 11] }, { at: [148, 20, -189], r: [30, 11] }],
    },
    {
      name: 'The bare country',
      upright: 'Nothing soft and nothing hidden. Out here you always know where you stand.',
      reversed: 'Nothing grows here, and he calls that order.',
      spots: [{ at: [-145, 140, -275], r: [60, 100] }, { at: [150, 150, -261], r: [60, 110] }, { at: [0, 0, 140], r: [130, 50] }, { at: [0, 130, -300], r: [700, 110] }, { at: [0, 5, 60], r: [420, 30] }],
    },
    {
      name: 'The orange sky',
      upright: 'Heat, and nowhere to hide from it. What he decides, he decides in full view.',
      reversed: 'It has been about to storm for years. Everyone has learned to talk quietly.',
      spots: [{ at: [-0.14, 0.287, -0.948], r: [0.08, 0.05], on: 'sky' }, { at: [0, 0.34, -0.94], r: [0.24, 0.13], on: 'sky' }, { at: [0, 0.18, -0.98], r: [0.24, 0.14], on: 'sky' }, { at: [0, 0.3, -0.95], r: [1.5, 0.3], on: 'sky' }],
    },
  ],
};
export default notes;
