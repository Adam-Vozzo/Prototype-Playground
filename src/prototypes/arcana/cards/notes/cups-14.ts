import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'Dry shoes. Under the stone, something knocks.',
  notes: [
    {
      name: 'The gold fish',
      upright: 'The sea’s creature, worn at the heart in gold. He hasn’t forgotten where he comes from.',
      reversed: 'He had the feeling cast in gold and hung it on a chain. It doesn’t move much now.',
      spots: [{ at: [-2.3, 27.1, 22.4], r: [3.1, 5.3], on: 'amulet' }],
    },
    {
      name: 'The untouched cup',
      upright: 'He holds it, and it stays full. Knowing how you feel isn’t the same as pouring it out.',
      reversed: 'Nobody has seen him drink from it in years. He’ll tell you it’s full.',
      spots: [{ at: [-0.3, 7.2, 4.1], r: [6.2, 5.8], on: 'cup' }, { at: [-0.2, -7.2, 0.5], r: [5.1, 4.2], on: 'p.handR.s' }, { at: [0, -8.8, 3.4], r: [5.8, 4.6], on: 'cup' }],
    },
    {
      name: 'The short sceptre',
      upright: 'Short, and loosely held. He could end the argument with it, and mostly he needn’t.',
      reversed: 'When he won’t say what he feels, he tells you what to do instead.',
      spots: [{ at: [0.5, 13.4, 2.1], r: [5.5, 8.8], on: 'sceptre' }, { at: [-0.6, -7.2, -0.3], r: [4.9, 4.9], on: 'p.handL.s' }, { at: [-0.5, -8.6, 1.6], r: [3.6, 3.9], on: 'sceptre' }],
    },
    {
      name: 'His dry shoes',
      upright: 'Shoes like fish scales, and not a drop on them. He lives on the water and stays above it.',
      reversed: 'Still dry, and he’s proud of it. Ask him how he is, and he’ll show you the shoes.',
      spots: [{ at: [-2.2, 10.4, 11.1], r: [10, 16], on: 'shoe.near' }, { at: [-4.1, 4.7, 17.4], r: [14, 8], on: 'shoe.away' }],
    },
    {
      name: 'His crown',
      upright: 'Wide, heavy and perfectly level, on a sea that isn’t. That takes practice.',
      reversed: 'He won’t bend his head, in case it slips. It makes him hard to talk to.',
      spots: [{ at: [-3.4, 4.7, 10.1], r: [13, 7], on: 'crown.gold' }],
    },
    {
      name: 'His calm face',
      upright: 'His eyes go to whatever moves, and come back. Calm people do notice; they just don’t jump.',
      reversed: 'The jaw is set. Somewhere in that head a cupboard door has already slammed.',
      spots: [{ at: [-2, 7.3, 5.7], r: [7, 7], on: 'p.face' }],
    },
    {
      name: 'His robes',
      upright: 'Blue for the deep water, red along the edge for the fire. He keeps the two of them folded.',
      reversed: 'A little red shows at the edge of all that calm. Sarcasm is about that wide.',
      spots: [
        { at: [4.9, -12.2, 4.2], r: [13, 12], on: 'chest.cloth' }, { at: [-5.7, -5.1, 14.5], r: [12, 13], on: 'lap.cloth' }, { at: [6.6, -17.8, 13.6], r: [14, 17], on: 'lap.cloth' },
        { at: [-5.9, -20.8, 13.3], r: [12, 12], on: 'lap.cloth' }, { at: [5, -8.2, 10.4], r: [5.9, 10.8], on: 'lapel.cloth' },
        { at: [-9.2, -33.1, 22.5], r: [9, 16], on: 'cape.cloth' }, { at: [-9.4, -51.3, 24], r: [9, 14], on: 'cape.cloth' }, { at: [8.7, -4.5, 4.2], r: [13, 7], on: 'collar.cloth' },
        { at: [-0.9, -9.5, 17.4], r: [8, 8], on: 'cape.cloth' },
      ],
    },
    {
      name: 'The leaping fish',
      upright: 'The feeling itself, up in the air where anyone can see it. Waite calls it a dolphin.',
      reversed: 'The thing he didn’t say, coming up for air behind his back.',
      spots: [{ at: [-3.7, 0.8, 3.5], r: [20, 14], on: 'f0.body' }],
    },
    {
      name: 'The red ship',
      upright: 'Red sails, leaning over and righting again. Others get through because he holds still.',
      reversed: 'Someone is having a rough crossing. He’s sure they’ll manage, and he has said so twice.',
      spots: [{ at: [-1.6, 64.1, 1.5], r: [30, 45], on: 'ship.mast1' }, { at: [-8.9, 33.9, -9.5], r: [27, 27], on: 'ship.sail1' }],
    },
    {
      name: 'The stone throne',
      upright: 'A slab of stone, afloat, which stone doesn’t do. Keeping calm feels a lot like that.',
      reversed: 'It’s very steady, and very far from anybody. You’d need a boat to comfort him.',
      spots: [
        { at: [-30.6, 81, -14], r: [8, 8], on: 'throne.rolls' }, { at: [-23.5, 89.3, -14], r: [10, 10], on: 'throne.back.s' },
        { at: [25.4, 87.3, -14], r: [11, 15], on: 'throne.back.s' }, { at: [27.4, 41.4, 18], r: [8, 7], on: 'throne.rolls' },
        { at: [27.7, 26.2, 14.2], r: [5, 18.7], on: 'throne.rolls' }, { at: [7.1, 8.2, 41.6], r: [26.5, 4], on: 'throne.base' },
        { at: [-26.2, 8.9, 40.2], r: [13.3, 4], on: 'throne.base' }, { at: [31.6, 8.9, 19.4], r: [10, 8], on: 'throne.base' },
      ],
    },
    {
      name: 'The rolling sea',
      upright: 'It never stops moving, and he never asked it to. He only asked where he could sit.',
      reversed: 'All the rolling that he won’t do himself. Someone close to him is getting seasick.',
      spots: [{ at: [0, 33, 198], r: [365, 38] }, { at: [1, 30, 89], r: [469, 21] }, { at: [-140, -11, -383], r: [77, 51] }, { at: [172, -10, -358], r: [60, 50] }],
    },
    {
      name: 'The pearl sky',
      upright: 'Pale, high and unbothered. He takes his manners from it.',
      reversed: 'No thunder yet, only the thick white quiet that comes before.',
      spots: [
        { at: [-0.14, 0.25, -0.96], r: [0.12, 0.15], on: 'sky' }, { at: [-0.13, 0.38, -0.92], r: [0.21, 0.09], on: 'sky' }, { at: [0.14, 0.32, -0.94], r: [0.21, 0.13], on: 'sky' },
        { at: [0.18, 0.05, -0.98], r: [0.04, 0.11], on: 'sky' }, { at: [-0.16, 0, -0.99], r: [0.04, 0.13], on: 'sky' }, { at: [-0.54, 0.12, -0.83], r: [0.38, 0.27], on: 'sky' },
        { at: [0.55, 0.11, -0.83], r: [0.38, 0.27], on: 'sky' },
      ],
    },
  ],
};
export default notes;
