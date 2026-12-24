import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'Every tool in its place, and dust in the cup.',
  notes: [
    {
      name: 'The sign of infinity',
      upright: 'A cord with no end to it. The power only passes through him, so it never runs dry.',
      reversed: 'Round it goes, and back to where it began. A plan can do that for years.',
      spots: [{ at: [-10, 269, -15], r: [25, 14] }],
    },
    {
      name: 'The raised wand',
      upright: 'Two ends alike, one for each world. He draws the spark out of the sky with it.',
      reversed: 'It has been up there so long that it’s become a pose. Something has to come down.',
      spots: [{ at: [0, 15, 2], r: [5.5, 9], on: 'rod' }, { at: [-1, -8, 1], r: [6.5, 12], on: 'rod' }],
    },
    {
      name: 'The pointing hand',
      upright: 'As above, so below. An idea is worth very little until it touches the ground.',
      reversed: 'He points, and everybody looks where he points. What is the other hand doing?',
      spots: [{ at: [0.8, -5, 2.7], r: [8, 9], on: 'm.handL.s' }],
    },
    {
      name: 'The snake belt',
      upright: 'A snake with its tail in its mouth: eternity, worn as something practical.',
      reversed: 'It lives on its own tail. You can feed on your own promise for only so long.',
      spots: [{ at: [0.1, 0.9, 11.3], r: [9, 5], on: 'snake' }],
    },
    {
      name: 'The sword',
      upright: 'Air: the clear thought, and the cut that makes a job possible. It lies within reach.',
      reversed: 'Clever words, kept handy behind everything else in case somebody asks for results.',
      spots: [{ at: [-6, 113, 14], r: [10, 8] }, { at: [-28, 112, 11], r: [14, 6] }],
    },
    {
      name: 'The staff',
      upright: 'Fire: the wish to begin. It has been cut and laid on a table, and it’s still in leaf.',
      reversed: 'It’s putting out leaves on a tabletop. Pick it up before it takes root there.',
      spots: [{ at: [0.6, 80, 3.8], r: [15, 9], on: 'staff' }, { at: [0, 95, 1], r: [11, 11], on: 'staff' }, { at: [0, 65, 3], r: [18, 7], on: 'staff' }, { at: [0, 45, 3], r: [18, 7], on: 'staff' }, { at: [0, 15, 3], r: [18, 7], on: 'staff' }],
    },
    {
      name: 'The cup',
      upright: 'Water. How you feel about the work is one of the tools as well.',
      reversed: 'Empty, by the look of it. Do you still love this, or only being good at it?',
      spots: [{ at: [0.4, 58, 12], r: [19, 15], on: 'cup' }, { at: [0, 24, 4.4], r: [12, 24], on: 'cup' }],
    },
    {
      name: 'The coin',
      upright: 'Earth. This is where an idea ends up: a thing you could drop on your foot.',
      reversed: 'The first trick anyone learns is how to make this vanish. Where does yours go?',
      spots: [{ at: [-1.7, 4.7, 0.7], r: [21, 12], on: 'coin' }],
    },
    {
      name: 'The roses and lilies',
      upright: 'Wild flowers, brought into a garden. Talent grows by itself; this is what tending does.',
      reversed: 'All arrangement, and very pretty. Somewhere behind it the work is still waiting.',
      spots: [{ at: [-4, 71, 72], r: [22, 18] }, { at: [0, 32, 78], r: [130, 38] }, { at: [0, 345, 42], r: [130, 24] }, { at: [-84, 285, 47], r: [22, 50] }, { at: [83, 275, 48], r: [24, 62] }, { at: [-124, 200, 40], r: [18, 160] }, { at: [118, 200, 38], r: [16, 160] }, { at: [-230, 35, 20], r: [115, 50] }, { at: [230, 35, 20], r: [115, 50] }],
    },
    {
      name: 'The Magician',
      upright: 'Red for wanting, over white for meaning well. All of his attention is in one place.',
      reversed: 'He’s watching you watch him. Good work tends to forget that there’s an audience.',
      spots: [{ at: [-0.2, 8, 7.9], r: [9.5, 12], on: 'm.face' }, { at: [0, 18, 12], r: [23, 20], on: 'tunic.cloth' }, { at: [-12, 105, -10], r: [54, 55] }, { at: [-50, 240, -20], r: [16, 30] }, { at: [44, 170, -9], r: [18, 18] }],
    },
    {
      name: 'The table',
      upright: 'Wherever you set to work is the middle of the world for an hour. This is his.',
      reversed: 'Laid so well that it seems a shame to disturb it. Disturb it.',
      spots: [{ at: [-62, 89, 44], r: [58, 18] }, { at: [-22, 66, 51], r: [16, 20] }],
    },
    {
      name: 'The bright garden',
      upright: 'There’s no sun in sight. The light in here comes from somebody getting on with it.',
      reversed: 'Lit like a stage. Most real work gets done in plainer light than this.',
      spots: [{ at: [150, 55, -544], r: [130, 50] }, { at: [-150, 15, -472], r: [120, 60] }, { at: [0, 0.2, -0.98], r: [0.24, 0.24], on: 'sky' }, { at: [0, 0.43, -0.9], r: [0.24, 0.1], on: 'sky' }, { at: [0, -5, 160], r: [320, 50] }, { at: [0, 0.2, -0.95], r: [1.5, 0.5], on: 'sky' }],
    },
  ],
};
export default notes;
