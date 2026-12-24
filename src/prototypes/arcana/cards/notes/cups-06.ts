import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The flowers are fresh. The house has been empty for years.',
  notes: [
    {
      name: 'The four cups in front',
      upright: 'Four cups of flowers and nothing to drink. These are only for being glad about.',
      reversed: 'The ones nearest to you, so that’s now. Somebody’s good old days are being made down here.',
      spots: [
        { at: [-21, 100, 129], r: [12, 11] }, { at: [-64, 100, 132], r: [12, 11] }, { at: [18, 100, 133], r: [12, 11] }, { at: [71, 100, 131], r: [12, 11] },
        { at: [-64, 88, 131], r: [20, 10] }, { at: [-21, 88, 129], r: [20, 10] }, { at: [18, 88, 131], r: [20, 10] }, { at: [71, 88, 131], r: [19, 10] },
        { at: [-64, 60, 128], r: [13, 25] }, { at: [-25, 60, 127], r: [13, 25] }, { at: [20, 60, 128], r: [13, 25] }, { at: [68, 60, 128], r: [13, 25] },
      ],
    },
    {
      name: 'The flower he offers',
      upright: 'A plain white flower, given for no reason. He isn’t even waiting for thanks.',
      reversed: 'The scent takes you straight back. Keep the flower, and come home before dark.',
      spots: [{ at: [-3.5, 1.1, -0.2], r: [15, 15], on: 'his.star' }, { at: [2.2, 1.4, 12.4], r: [20, 11], on: 'his.leaves' }, { at: [-2.4, -3.2, -1.6], r: [12, 24], on: 'b.handR.s' }],
    },
    {
      name: 'Her white mittens',
      upright: 'Somebody put these on her and pulled them straight. Being looked after is half this card.',
      reversed: 'Warm, and a bit useless. You can’t pick up anything new with these on.',
      spots: [{ at: [3.7, -17.3, -1.2], r: [8, 8], on: 'g.cuffL' }, { at: [-1.7, -6.8, 2.5], r: [5.4, 8.3], on: 'g.handR.s' }],
    },
    {
      name: 'The little girl',
      upright: 'She looks up and doesn’t ask what it’s for. You knew how to do this once.',
      reversed: 'You, at about six. She’d be surprised at what you worry about, and a little sorry for you.',
      spots: [
        { at: [-0.9, 11.9, 5.9], r: [9, 11], on: 'g.face' }, { at: [4.7, 14, 6.4], r: [13, 14], on: 'g.curls' }, { at: [8.9, 32.8, 9.4], r: [16, 12], on: 'g.shawl' },
        { at: [14.1, -10, 10.3], r: [18, 33], on: 'g.smock' }, { at: [2.4, 5.2, 6.5], r: [18, 10], on: 'shoeL' },
      ],
    },
    {
      name: 'The boy in the hood',
      upright: 'He bends right down so that she needn’t reach. Kindness mostly comes down to that.',
      reversed: 'Rather big for that hood by now. Who was it that needed you to stay small?',
      spots: [
        { at: [-7.8, 10.9, -4.6], r: [11, 10], on: 'b.hood' }, { at: [-8.2, 4.1, -3.6], r: [16, 15], on: 'b.hood' }, { at: [-14.3, -8.1, 4.1], r: [23, 22], on: 'b.tunic' },
        { at: [-21, 108, 125], r: [14, 19] }, { at: [-2.7, -10.6, -3], r: [15, 15], on: 'b.armR.s' },
      ],
    },
    {
      name: 'The stone shield',
      upright: 'The white cross of St Andrew, cut in stone. Some family was very proud here once.',
      reversed: 'An old family crest. You may keep the story and put down the argument.',
      spots: [{ at: [-69, 90, -66], r: [14, 15] }],
    },
    {
      name: 'The cup on its stone',
      upright: 'One set up high, for best. Every family has a memory that it keeps polished.',
      reversed: 'Put out of reach, so that it stays perfect. Take it down and look at the underside.',
      spots: [
        { at: [-72, 196, -75], r: [18, 17] }, { at: [-73, 171, -84], r: [9, 20] }, { at: [-70, 145, -76], r: [11, 14] }, { at: [-65, 228, -76], r: [16, 16] },
        { at: [-71, 211, -74], r: [25, 13] }, { at: [-64, 133, -63], r: [21, 8] }, { at: [-69, 87, -66], r: [25, 39] },
      ],
    },
    {
      name: 'The guard, walking off',
      upright: 'A man with a spear, going the other way. Nothing here needs defending, for once.',
      reversed: 'The grown-up has left, and nobody told the children. You can stop waiting for him.',
      spots: [{ at: [-0.7, 27.4, -6.3], r: [27, 53], on: 'w.body.s' }],
    },
    {
      name: 'The ivy',
      upright: 'Ivy for faithfulness. It hangs on long after everyone has moved out.',
      reversed: 'It holds the old wall up and pulls it apart at the same time. So does remembering.',
      spots: [{ at: [3, 73, -39], r: [22, 17] }, { at: [161, 71, -349], r: [26, 22] }],
    },
    {
      name: 'The old house',
      upright: 'The house you grew up in, or wish you had. The walls are the colour of late afternoon.',
      reversed: 'It was colder than this, and the roof let in water. Love it, and don’t move back in.',
      spots: [
        { at: [151, 214, -411], r: [58, 44] }, { at: [-5, 232, -356], r: [39, 41] }, { at: [-169, 255, -699], r: [43, 88] }, { at: [-69, 243, -705], r: [38, 113] },
        { at: [-118, 292, -690], r: [68, 43] }, { at: [12.2, 30.9, 6.6], r: [37, 25], on: 'g.shawl' },
      ],
    },
    {
      name: 'The courtyard',
      upright: 'Sun on sand, and all the time in the world. An afternoon used to be this big.',
      reversed: 'Always the same afternoon. Nobody gets any older in here, or any further.',
      spots: [{ at: [2, 38, 178], r: [372, 31] }, { at: [3, 48, 70], r: [466, 39] }, { at: [-125, 83, -182], r: [36, 53] }, { at: [135, 57, -195], r: [31, 31] }],
    },
    {
      name: 'The sky',
      upright: 'Summer holiday blue, the sort that only happened before you were ten.',
      reversed: 'It rained a good deal that year. You’ve been kind enough to leave it out.',
      spots: [
        { at: [0.01, 0.19, -0.98], r: [0.2, 0.12], on: 'sky' }, { at: [164.7, 27.6, 9.5], r: [171, 205], on: 'sky0' }, { at: [-0.5, 0.18, -0.85], r: [0.35, 0.14], on: 'sky' },
        { at: [0.5, 0.18, -0.85], r: [0.35, 0.14], on: 'sky' },
      ],
    },
  ],
};
export default notes;
