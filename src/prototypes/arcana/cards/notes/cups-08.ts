import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'He climbs all night and is still beside the cups.',
  notes: [
    {
      name: 'The eclipsed moon',
      upright: 'An eclipse, with its eyes lowered. Even the moon looks away politely while he goes.',
      reversed: 'It opens its eyes each time you look back. It has seen you not leave before.',
      spots: [{ at: [-125, 345, -983], r: [59, 59] }],
    },
    {
      name: 'His red boots',
      upright: 'He took his boots and left the gold. That tells you which one he needed.',
      reversed: 'One foot up on the bank and one still down here. It’s a hard way to stand for long.',
      spots: [{ at: [-2.5, -24.3, -2.7], r: [10, 15], on: 'bootL' }, { at: [-3.1, 0.1, 0.5], r: [12, 13], on: 'm.footR.s' }, { at: [-2.8, -7.2, -3.6], r: [9, 11], on: 'm.shinL.s' }],
    },
    {
      name: 'The gap in the row',
      upright: 'One cup is missing. It’s a small gap, and he can’t think about anything else.',
      reversed: 'You keep looking at the gap and forgetting the eight. Count them once more, slowly.',
      spots: [{ at: [17, 88, 50], r: [14, 18] }],
    },
    {
      name: 'His staff',
      upright: 'Something to lean on, because he’s going on foot and by himself. He knows it’s steep.',
      reversed: 'You’ve leaned on “one day” for quite a while. It takes your weight, and it goes nowhere.',
      spots: [{ at: [-0.5, 38.9, 1.7], r: [9, 24], on: 'staff' }, { at: [-1.1, -15.1, -2.3], r: [10, 16], on: 'm.foreR.s' }],
    },
    {
      name: 'The man leaving',
      upright: 'He shows you his back, and it isn’t rude. Some goodbyes only work facing forwards.',
      reversed: 'Every few steps he looks round. The heart doesn’t walk at the same speed as the feet.',
      spots: [{ at: [-4.9, 6.1, -7.8], r: [16, 13], on: 'm.hair' }],
    },
    {
      name: 'The red cloak',
      upright: 'Red for the wish that gets you out of the door. The rest of him is tired already.',
      reversed: 'Put on a month ago and never hung up. It’s hard to rest with your coat on.',
      spots: [{ at: [-10.2, 3.8, -14.5], r: [25, 32], on: 'm.cloak' }, { at: [-7.5, 2.7, 0.3], r: [18, 20], on: 'drape0' }],
    },
    {
      name: 'The stacked cups',
      upright: 'Eight of them, stacked with care, and none of them broken. That’s what makes it hard.',
      reversed: 'They still look like home from here. If you’re staying, unpack, and put one on the table.',
      spots: [
        { at: [-36, 40, 46], r: [18, 34] }, { at: [-73, 41, 46], r: [18, 34] }, { at: [0, 40, 46], r: [18, 34] }, { at: [37, 39, 46], r: [18, 35] },
        { at: [75, 38, 46], r: [18, 35] }, { at: [-55, 97, 46], r: [17, 32] }, { at: [-19, 97, 46], r: [17, 32] }, { at: [55, 96, 46], r: [17, 33] },
      ],
    },
    {
      name: 'The stones up the slope',
      upright: 'Flat stones, one above the other. Nobody promised him steps, and here they are.',
      reversed: 'They were here last night as well. It’s only the first one that you keep not climbing.',
      spots: [{ at: [114, 117, -130], r: [23, 11] }, { at: [122, 136, -184], r: [21, 12] }, { at: [117, 100, -94], r: [20, 12] }, { at: [107, 63, -79], r: [29, 16] }],
    },
    {
      name: 'The mountains',
      upright: 'High, dark, and no sign of what’s on top. He is going because of that.',
      reversed: 'They look worse at night, and worse from below. Judge them when you’re a little way up.',
      spots: [
        { at: [208, 164, -575], r: [58, 49] }, { at: [121, 216, -587], r: [54, 23] }, { at: [36, 136, -532], r: [38, 61] }, { at: [-138, 128, -763], r: [67, 56] },
        { at: [-158, 79, -709], r: [64, 38] },
      ],
    },
    {
      name: 'The dark water',
      upright: 'Still water, black rocks. He could name every one of them, which is part of why he’s going.',
      reversed: 'Out goes the tide, and back it comes. You’ve been doing the same, with luggage.',
      spots: [{ at: [-138, 42, -394], r: [33, 46] }, { at: [-116, 42, -502], r: [66, 39] }, { at: [13, 77, -226], r: [24, 48] }],
    },
    {
      name: 'The sand',
      upright: 'Flat, dry and easy to stand on. That’s what he is giving up, and he knows it.',
      reversed: 'There’s a worn place where you stand each evening. It’s starting to look like an answer.',
      spots: [{ at: [-2, 8, 101], r: [418, 28] }, { at: [1, 40, 46], r: [470, 31] }, { at: [28, 8, 80], r: [105, 29] }],
    },
    {
      name: 'The night sky',
      upright: 'A few stars and one thin cloud. He left at night so that nobody would have to wave.',
      reversed: 'It’s always at night that you decide to go. Try deciding something before lunch.',
      spots: [
        { at: [0.06, 0.18, -0.98], r: [0.22, 0.17], on: 'sky' }, { at: [-10.2, 22.2, 2.2], r: [321, 134], on: 'wisp0' }, { at: [0.01, 0.28, -0.96], r: [0.21, 0.12], on: 'sky' },
        { at: [-0.48, 0.18, -0.86], r: [0.36, 0.2], on: 'sky' }, { at: [0.57, 0.18, -0.8], r: [0.36, 0.2], on: 'sky' },
      ],
    },
  ],
};
export default notes;
