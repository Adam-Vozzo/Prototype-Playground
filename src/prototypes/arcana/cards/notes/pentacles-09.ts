import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'Laughter behind the hedge. The falcon turns its head.',
  notes: [
    {
      name: 'The snail',
      upright: 'It carries its own house and asks nobody for a lift. There are worse ways to live.',
      reversed: 'At the first touch it’s back indoors. Somebody else in this garden does that too.',
      spots: [{ at: [0, -1, 2], r: [10, 7], on: 'snail.shell' }],
    },
    {
      name: 'The hooded falcon',
      upright: 'A hunter, sitting quietly on her hand. She trained the bird, and herself first.',
      reversed: 'It could be a mile up by now. It has worn that hood so long that it’s given up asking.',
      spots: [{ at: [2, 12, -4], r: [10, 13], on: 'falcon.body' }, { at: [2, 3, -2], r: [8, 9], on: 'falcon.head' }, { at: [48, 272, 28], r: [15, 24] }],
    },
    {
      name: 'The glove',
      upright: 'Thick leather, so that something fierce can sit close to her.',
      reversed: 'She keeps it on when she shakes hands.',
      spots: [{ at: [-3, -10, 0], r: [9, 13], on: 'cuff' }],
    },
    {
      name: 'Nine pentacles',
      upright: 'Six on this side, three on that, and she earned them. She remembers what each one took.',
      reversed: 'Everybody admires them, and nobody asks how many evenings they cost. You could say.',
      spots: [
        { at: [0, -2, 1], r: 16.5, on: 'c0' }, { at: [0, 0, 1], r: 16.5, on: 'c1' }, { at: [0, 0, 1], r: 16.5, on: 'c2' }, { at: [0, 0, 1], r: 16.5, on: 'c3' }, { at: [0, 0, 1], r: 16.5, on: 'c4' }, { at: [0, 0, 1], r: 16.5, on: 'c5' },
        { at: [0, 0, 1], r: 16.5, on: 'c6' }, { at: [0, 0, 1], r: 16.5, on: 'c7' }, { at: [0, 0, 1], r: 16.5, on: 'c8' },
      ],
    },
    {
      name: 'Her small smile',
      upright: 'Pleased, and by herself. The two go together better than you’ve been told.',
      reversed: 'It’s the face she keeps for visitors. It takes a while to put down afterwards.',
      spots: [{ at: [0, 5, 6], r: [9, 9], on: 'm.face' }, { at: [2, 280, 16], r: [22, 20] }],
    },
    {
      name: 'Her flowered robe',
      upright: 'Each red flower looks a bit like the sign for Venus. She dressed up, and for herself.',
      reversed: 'An hour to put on, and two hands to walk in. The old dress is still in the drawer.',
      spots: [{ at: [-2, 150, 23], r: [40, 70] }, { at: [-4, 72, 28], r: [38, 38] }, { at: [30, 56, 28], r: [30, 18] }, { at: [68, 45, 24], r: [28, 11] }, { at: [2, 218, 22], r: [40, 28] }],
    },
    {
      name: 'The two round trees',
      upright: 'One on either side, and the same height. She likes a thing to come out even.',
      reversed: 'Clipped every Saturday, for guests who only look at the bird.',
      spots: [{ at: [-104, 293, -219], r: [32, 36] }, { at: [115, 296, -217], r: [28, 36] }],
    },
    {
      name: 'The house on the hill',
      upright: 'Her own. She walked out of it this evening and didn’t have to tell anybody.',
      reversed: 'There are twelve chairs in there, and one of them gets used.',
      spots: [{ at: [174, 268, -534], r: [26, 28] }],
    },
    {
      name: 'The grapes',
      upright: 'Dark and ready. Behind each bunch is a day when she stayed to prune and missed the party.',
      reversed: 'They’re all ripe today, and that’s a lot of fruit for one person to pick.',
      spots: [{ at: [91, 162, -14], r: [22, 28] }, { at: [90, 203, -10], r: [26, 26] }, { at: [-78, 184, -12], r: [26, 30] }, { at: [84, 130, -14], r: [46, 100] }, { at: [-92, 140, -20], r: [40, 100] }],
    },
    {
      name: 'The path',
      upright: 'Nobody’s waiting and nobody’s late. She can go round twice if she likes.',
      reversed: 'Raked every morning, so you’d never see whether anybody came.',
      spots: [{ at: [0, 29.5, 142], r: [88, 38] }, { at: [0, 29.4, 68], r: [120, 13] }],
    },
    {
      name: 'The evening sky',
      upright: 'The good end of a long day. She isn’t doing another thing in it.',
      reversed: 'The light’s going, and she’s still picking off dead leaves.',
      spots: [{ at: [0.005, 0.283, -0.96], r: [0.22, 0.08], on: 'sky' }, { at: [0, 0.2, -0.98], r: [0.23, 0.16], on: 'sky' }],
    },
  ],
};
export default notes;
