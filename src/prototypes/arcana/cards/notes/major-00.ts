import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'One foot in the air, and the dog holding its breath.',
  notes: [
    {
      name: 'The white rose',
      upright: 'Wanting, with the greed washed out. He holds it lightly and asks it for nothing.',
      reversed: 'Innocence, kept up a little too long. By now you do know what things cost.',
      spots: [{ at: [0, 14, 4], r: [9, 7.5], on: 'rose' }, { at: [0, 2, 3], r: [9, 7], on: 'rose' }, { at: [0, -6, 3], r: 7, on: 'rose' }],
    },
    {
      name: 'The red feather',
      upright: 'Death wears one like it, and so does the child in the Sun: one life, at different ages.',
      reversed: 'High spirits, worn for show. It shakes at every step he doesn’t take.',
      spots: [{ at: [0, 12, -8], r: [9, 8], on: 'feather' }],
    },
    {
      name: 'The bag',
      upright: 'All he owns, tied shut. Some say the Magician’s four tools are in there, still unused.',
      reversed: 'Packed, unpacked and packed again. One more pair of socks won’t make this safe.',
      spots: [{ at: [-0.7, -17, 6], r: [8.5, 9.5], on: 'bag' }],
    },
    {
      name: 'His upturned face',
      upright: 'Chin up, eyes on the sky. He trusts the day to put something under his feet.',
      reversed: 'He looks anywhere but at the edge. The dog has mentioned it, more than once.',
      spots: [{ at: [3.6, 6.7, 5], r: [7.5, 8.5], on: 'p.face' }, { at: [-4, 9, 0], r: [9, 10], on: 'p.face' }],
    },
    {
      name: 'The dog',
      upright: 'Instinct, hopping at his heels. It will come along, and it would like a word first.',
      reversed: 'It has been pulling at your boot for weeks, and you know what it’s pointing at.',
      spots: [{ at: [10, 19, -10.8], r: [24, 30], on: 'dog.body' }, { at: [92, 72, 44], r: [22, 24] }],
    },
    {
      name: 'The stick on his shoulder',
      upright: 'A wand, though he hasn’t noticed. He’s using all that power to carry a bag.',
      reversed: 'Your best gift, put to work as a luggage rack. It was cut for more than this.',
      spots: [{ at: [1, 24, 0], r: [6, 5], on: 'wand' }, { at: [0.5, -1, 0], r: 6, on: 'wand' }, { at: [1, 12, 0], r: 5, on: 'wand' }, { at: [1, 36, 0], r: 5, on: 'wand' }],
    },
    {
      name: 'The yellow boots',
      upright: 'Good boots, hardly worn. One is planted, and the other has already left.',
      reversed: 'Still on the same spot of rock. Boots like these are getting bored.',
      spots: [{ at: [2.8, 0, 4], r: [10, 6], on: 'p.footR.s' }, { at: [0, -11, 0], r: [7.5, 14], on: 'p.shinR.s' }, { at: [0, -14, 0], r: [8.5, 15], on: 'p.shinL.s' }],
    },
    {
      name: 'The flowered coat',
      upright: 'Half the garden came with him. Whatever he turns into is still in flower.',
      reversed: 'A coat this loud is good at one thing: nobody looks at your knees.',
      spots: [{ at: [-0.4, 7, 7], r: [13, 17], on: 'p.body.s' }, { at: [0, 15, 4], r: [22, 8], on: 'p.body.s' }, { at: [1.7, -10, 9], r: [22, 18], on: 'p.skirt' }, { at: [3, -8, -7.5], r: [12, 18], on: 'p.sleeveR' }, { at: [-4, -8, -8], r: [14, 15], on: 'p.sleeveL' }],
    },
    {
      name: 'The white sun',
      upright: 'It stands at his back. It knows where he came from, and how he’ll come home again.',
      reversed: 'It shines on good starts and bad ones alike, so don’t read it as a yes.',
      spots: [{ at: [0.176, 0.26, -0.945], r: 0.03, on: 'sky' }, { at: [0.161, 0.25, -0.95], r: 0.085, on: 'sky' }],
    },
    {
      name: 'The cliff',
      upright: 'The known ground stops here. He walks as if something below had promised to catch him.',
      reversed: 'A real drop. Nobody ever fell off by looking at it first.',
      spots: [{ at: [-74, 46, 17], r: [24, 16] }, { at: [20, 44, 30], r: [95, 18] }, { at: [-46, 24, 50], r: [36, 22] }, { at: [45, 0, 55], r: [90, 50] }, { at: [101, 100, -25], r: [36, 45] }, { at: [-173, -430, -1076], r: [90, 120] }, { at: [190, 40, -20], r: [110, 55] }],
    },
    {
      name: 'The ice peaks',
      upright: 'Cold and high and far. The Hermit is up there somewhere, nine cards from now. No hurry.',
      reversed: 'The troubles you can see from here are the distant ones. The near one is underfoot.',
      spots: [{ at: [-178, -38, -735], r: [55, 75] }, { at: [-84, -10, -741], r: [70, 60] }, { at: [67, -2, -739], r: [80, 55] }, { at: [200, 40, -745], r: [70, 70] }, { at: [330, 125, -752], r: [40, 50] }, { at: [0, -60, -740], r: [900, 110] }],
    },
    {
      name: 'The yellow sky',
      upright: 'The colour of a mind wide awake. The whole morning is still unused.',
      reversed: 'So much open air that you can’t choose a direction. Any one will do.',
      spots: [{ at: [0.03, 0.33, -0.945], r: [0.24, 0.12], on: 'sky' }, { at: [0.07, 0.1, -0.99], r: [0.26, 0.24], on: 'sky' }, { at: [0, 0.3, -0.95], r: [1.5, 0.35], on: 'sky' }],
    },
  ],
};
export default notes;
