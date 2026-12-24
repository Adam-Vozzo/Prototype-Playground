import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The leaves are falling, and none of them lands.',
  notes: [
    {
      name: 'The thumb',
      upright: 'Laid flat along the wood: firm, and gentle too. That’s the way to hold a new idea.',
      reversed: 'Pressed down so hard that nothing can move. You’re gripping it when you could be using it.',
      spots: [{ at: [43, 30, 25], r: [9, 19], on: 'hand.skin' }],
    },
    {
      name: 'The hand',
      upright: 'A gift, held out by someone you can’t see. The only polite answer is to take it.',
      reversed: 'Still held out. Nobody withdrew the offer; you stopped looking at it.',
      spots: [{ at: [12.1, 54, 41], r: [27, 24], on: 'hand.skin' }, { at: [3.5, 10.9, 17.8], r: [21, 24], on: 'hand.skin' }],
    },
    {
      name: 'The loose leaves',
      upright: 'More of them than one branch can hold. Let a few go; the wood is making others.',
      reversed: 'Every one was an idea. They’re pretty on the way down, and you let them go by.',
      spots: [
        { at: [0.7, 0.7, 0.9], r: 7.3, on: 'leaf5.0' },
        { at: [-0.9, -0.5, 0.8], r: 7.3, on: 'leaf1.0' },
        { at: [-0.1, 1.8, 1], r: 7.6, on: 'leaf0.0' },
        { at: [0.2, 0.5, 0.9], r: 7.4, on: 'leaf2.0' },
        { at: [0.4, 0.4, 0.9], r: 7, on: 'leaf3.0' },
        { at: [-0.1, 0.1, 1.3], r: 6.7, on: 'leaf4.0' },
        { at: [-0.7, 0.5, 0.9], r: 6.9, on: 'leaf6.0' },
        { at: [0.2, -0.4, 1], r: 6.7, on: 'leaf7.0' },
      ],
    },
    {
      name: 'The three sprigs',
      upright: 'Three shoots from a branch with no roots. Life didn’t wait for better conditions.',
      reversed: 'Green on borrowed sap. Without earth, this is as far as it goes.',
      spots: [{ at: [-21, 21, 2.6], r: 14, on: 'twig1' }, { at: [-0.071, 0.229, -0.971], r: 0.026, on: 'sky' }, { at: [19, 19.9, 3.7], r: 13, on: 'twig2' }],
    },
    {
      name: 'The cut branch',
      upright: 'Wands are fire: will, work, desire. This is the first stick on the pile.',
      reversed: 'Good dry wood, and no flame. It has had enough thinking. It needs a match.',
      spots: [
        { at: [1.6, 177, 9.5], r: [14, 20], on: 'wand' },
        { at: [0.2, 123, 7.5], r: [12, 36], on: 'wand' },
        { at: [0.6, 68, 9], r: [11, 33], on: 'wand' },
        { at: [-1.6, -52, 5.7], r: [11, 16], on: 'wand' },
      ],
    },
    {
      name: 'The castle',
      upright: 'What this stick could turn into, if you start today and don’t mind the years.',
      reversed: 'You’ve chosen the curtains already. The first stone is still in the quarry.',
      spots: [{ at: [-177, -59, -826], r: [25, 33] }],
    },
    {
      name: 'The far hills',
      upright: 'A long way off, and quite real. First the spark, then the walking.',
      reversed: 'Far enough away to make a very good excuse.',
      spots: [{ at: [312, -205, -1342], r: [41, 34] }, { at: [-391, -220, -1488], r: [81, 28] }, { at: [-3, 63, -8], r: [15, 9] }],
    },
    {
      name: 'The white rays',
      upright: 'The hand gives off its own light. Whatever this is, it came to you already lit.',
      reversed: 'Bright, short and quickly over. A flash does that, unless you feed it.',
      spots: [
        { at: [-27, 39, 0], r: [24, 20], on: 'hand.rays0' },
        { at: [31.8, 62.3, 0], r: [26, 17], on: 'hand.rays0' },
        { at: [27.9, -41.5, 0], r: [32, 17], on: 'hand.rays0' },
        { at: [-38, -8, 0], r: [18, 34], on: 'hand.rays0' },
      ],
    },
    {
      name: 'The cloud',
      upright: 'Where does a good idea come from? This is as near as anyone has drawn it.',
      reversed: 'The idea has gone back into the fog it came from. Write it down in one plain sentence.',
      spots: [
        { at: [50, 106, 23], r: [38, 33], on: 'cloud' },
        { at: [52, 191, 2], r: [33, 30], on: 'cloud' },
        { at: [56, 153, 12], r: [29, 24], on: 'cloud' },
        { at: [30, 53, 0], r: [27, 22], on: 'cloud' },
      ],
    },
    {
      name: 'The river',
      upright: 'It crosses the whole view and never once stops to plan the route.',
      reversed: 'It’s still moving. You’re the one on the bank with your shoes on.',
      spots: [{ at: [56, -112, -221], r: [93, 35] }, { at: [-186, -112, -544], r: [77, 24] }, { at: [163, -112, -582], r: [68, 16] }],
    },
    {
      name: 'The green country',
      upright: 'Open ground with room in it, just when you’ve been handed something to plant.',
      reversed: 'Good soil, and nothing in it. It would take one afternoon and a pair of old gloves.',
      spots: [{ at: [-91, -110, -364], r: [137, 51] }, { at: [-0.009, -0.572, -0.82], r: [1.38, 0.405], on: 'sky' }],
    },
    {
      name: 'The pale sky',
      upright: 'A blank page, in the kindest of greys. Make the first mark a small one.',
      reversed: 'An empty page is perfect, and says nothing. Spoil it.',
      spots: [{ at: [0.09, 0.215, -0.972], r: 0.109, on: 'sky' }, { at: [-0.01, 0.252, -0.968], r: [1.63, 0.44], on: 'sky' }],
    },
  ],
};
export default notes;
