import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The fish has gone under. The cup is still talking.',
  notes: [
    {
      name: 'The fish',
      upright: 'A picture from deep in the mind, taking shape. Answer it before it thinks better of it.',
      reversed: 'It goes under at the first raised eyebrow. Ideas are shy, and so is whoever has them.',
      spots: [{ at: [-1.8, -0.2, 0.7], r: [9, 9], on: 'eye1' }],
    },
    {
      name: 'The cup',
      upright: 'Held out at arm’s length, the way you hold something that might splash.',
      reversed: 'Stare into it long enough and you only see yourself, a bit wobbly. Drink, or put it down.',
      spots: [{ at: [0.7, 14.7, 9.1], r: [18, 21], on: 'chalice' }, { at: [0.9, -27, 10.4], r: [18, 13], on: 'chalice' }, { at: [2.7, -6.4, -0.2], r: [5.4, 4.5], on: 'm.handR.s' }],
    },
    {
      name: 'The Page’s face',
      upright: 'Listening with the whole face, and too polite to ask how a fish can talk.',
      reversed: 'Eyes on the cup, so as not to meet yours. Something hurt, and a joke is on its way.',
      spots: [{ at: [0.9, 7.6, 6.2], r: [7, 8], on: 'm.face' }],
    },
    {
      name: 'The blue hat',
      upright: 'A hat with ideas of its own. You have to be young, or brave, to go out in that.',
      reversed: 'Somebody laughed at it once, and that was years ago. It’s a good hat.',
      spots: [{ at: [6, 3.1, 9.1], r: [15, 7], on: 'crown' }, { at: [-5.5, 4.3, 0.8], r: [5.6, 8.4], on: 'rag0' }],
    },
    {
      name: 'The long scarf',
      upright: 'It pours down from the hat like a small stream. On this one, everything turns to water.',
      reversed: 'Wound once round the throat, just where the plain sentence is stuck.',
      spots: [{ at: [9.6, 40.1, 3.7], r: [4.6, 14.3], on: 'scarf' }, { at: [-1, 28.4, 9.3], r: [11.9, 5.4], on: 'tunic' }, { at: [-13.6, 31.2, 5.9], r: [4, 7.1], on: 'scarf' }],
    },
    {
      name: 'The hand on the hip',
      upright: 'One hand on the hip, as if this happened every day. Half of courage is posture.',
      reversed: 'A pose, held a little too long. You can put the arm down; we like you.',
      spots: [{ at: [1.5, -4.5, 0.4], r: [5.7, 6.3], on: 'm.handL.s' }, { at: [8.2, -11.9, 3.5], r: [9, 14], on: 'puffL' }],
    },
    {
      name: 'The lily tunic',
      upright: 'Water lilies on long stems. What grows down in the deep is worn on the outside here.',
      reversed: 'A costume covered in flowers. Nobody thinks to ask a costume how it is.',
      spots: [{ at: [-1.6, 15.2, 9.8], r: [12, 14], on: 'tunic' }, { at: [1.9, -8.1, 14.3], r: [18, 12], on: 'lilies1' }, { at: [0.3, -10.9, 8.6], r: [11, 12], on: 'puffR' }],
    },
    {
      name: 'The soft boots',
      upright: 'Big soft boots, planted on the sand. A dreamer, and standing up quite well.',
      reversed: 'One step back and they’d be wet. You may dip a toe in; you may even take them off.',
      spots: [
        { at: [-24, 57, 12], r: [25, 31] }, { at: [30, 64, 32], r: [17, 23] }, { at: [42, 30, 22], r: [22, 15] }, { at: [-18, 93, 14], r: [15, 25] },
        { at: [-2.8, -30.4, 1.8], r: [6, 10], on: 'm.legL.s' },
      ],
    },
    {
      name: 'The starfish',
      upright: 'Left behind by the tide. The sea keeps handing over small odd things. Take one.',
      reversed: 'A long way from the water and saying nothing about it. Does that sound familiar?',
      spots: [{ at: [-62, 23, 162], r: [12, 7] }],
    },
    {
      name: 'The rolling sea',
      upright: 'A whole sea of feeling, just behind. It has sent one fish to begin with.',
      reversed: 'It has been rising behind that careful pose. It isn’t angry with you, only large.',
      spots: [{ at: [-116, 11, -286], r: [100, 44] }, { at: [119, 13, -272], r: [99, 43] }, { at: [13, -4, -340], r: [872, 45] }],
    },
    {
      name: 'The shore',
      upright: 'Soft ground, between the sensible land and the sea. Good ideas get found about here.',
      reversed: 'You can see where someone stood and nearly said it.',
      spots: [{ at: [-1, 20, 121], r: [425, 45] }],
    },
    {
      name: 'The pale sky',
      upright: 'Pale and empty, like a sheet of paper before the first word.',
      reversed: 'Blank. You’ve been staring at it and calling that work.',
      spots: [
        { at: [0.19, 0.14, -0.97], r: [0.06, 0.27], on: 'sky' }, { at: [-0.12, 0.27, -0.96], r: [0.09, 0.11], on: 'sky' }, { at: [0.03, 0.38, -0.93], r: [0.22, 0.14], on: 'sky' },
        { at: [-0.12, -0.07, -0.99], r: [0.08, 0.09], on: 'sky' }, { at: [-0.53, 0.14, -0.84], r: [0.38, 0.27], on: 'sky' }, { at: [0.57, 0.14, -0.81], r: [0.38, 0.27], on: 'sky' },
      ],
    },
  ],
};
export default notes;
