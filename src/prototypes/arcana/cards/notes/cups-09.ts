import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'Something behind the blue cloth is still thirsty.',
  notes: [
    {
      name: 'The drooping feather',
      upright: 'Pure show, and no use at all. Pleasure doesn’t need a reason to be in the picture.',
      reversed: 'It has flopped over one eye again, and he’ll tell you that he meant it to.',
      spots: [{ at: [14.5, -1.7, 0.6], r: [7, 13], on: 'quill0' }, { at: [9.1, 1.5, 0.6], r: [9, 7], on: 'quill1' }],
    },
    {
      name: 'The red hat',
      upright: 'Red, soft and a size too proud. He dressed up for nobody but himself, and it suits him.',
      reversed: 'A hat for being looked at. It’s worth asking who you put yours on for.',
      spots: [{ at: [3.3, 2.7, 12], r: [14, 7], on: 'ring' }],
    },
    {
      name: 'His smile',
      upright: 'The look of a man who made a wish and got it. He’s trying not to laugh.',
      reversed: 'It has been up since the guests arrived. Faces get tired of being pleased.',
      spots: [{ at: [0.7, 7.3, 8.4], r: [9, 7], on: 'm.face' }],
    },
    {
      name: 'The string of gold',
      upright: 'A little gold at the throat. He could wear more, and he knows when to stop.',
      reversed: 'Gold right up to the chin. It’s hard to say something plain through all that.',
      spots: [{ at: [0.5, 32.5, 7.5], r: [7.8, 3.2], on: 'gown' }],
    },
    {
      name: 'His folded arms',
      upright: 'Crossed, well fed and in no hurry. He isn’t shutting you out; he’s just finished.',
      reversed: 'They sit rather tightly over the chest. The feeling is in there, if you care to knock.',
      spots: [
        { at: [3.6, -16.6, -1.6], r: [10, 7], on: 'foreL' }, { at: [1.6, -5.1, -0.2], r: [12, 7], on: 'm.handL.s' }, { at: [-1.2, -4.7, 1.5], r: [12, 6], on: 'm.handR.s' },
        { at: [-8.7, -20.3, -0.2], r: [7, 11], on: 'puffR' }, { at: [9.1, -18.1, -1.2], r: [6, 12], on: 'puffL' },
      ],
    },
    {
      name: 'The white gown',
      upright: 'Yards of good cloth with plenty of room in it. He knew that there would be pudding.',
      reversed: 'Full, and still at the table. Enough was about two helpings ago.',
      spots: [{ at: [-7, 102, 51], r: [50, 35] }, { at: [-1.2, 8, 12.9], r: [16, 8], on: 'gown' }],
    },
    {
      name: 'The nine cups',
      upright: 'Nine in a row, like trophies. This is the wish card: say yours out loud, and be exact.',
      reversed: 'Which of them did you really want? Turn the rest upside down and see if you miss them.',
      spots: [
        { at: [-2, 281, -107], r: [14, 33] }, { at: [-98, 262, -87], r: [14, 32] }, { at: [-75, 266, -95], r: [14, 32] }, { at: [-51, 273, -102], r: [14, 32] },
        { at: [-27, 280, -107], r: [14, 33] }, { at: [23, 281, -107], r: [14, 33] }, { at: [48, 276, -103], r: [14, 33] }, { at: [72, 270, -96], r: [14, 32] },
        { at: [95, 262, -88], r: [14, 32] },
      ],
    },
    {
      name: 'The wooden bench',
      upright: 'A plain plank under all that finery. Contentment sits down wherever it is.',
      reversed: 'It has no back. You can look comfortable on it for about an hour.',
      spots: [{ at: [-56, 107, -9], r: [11, 12] }, { at: [-59, 70, 0], r: [10, 28] }, { at: [50, 107, -15], r: [9, 15] }, { at: [45, 54, 0], r: [11, 11] }],
    },
    {
      name: 'His shoes',
      upright: 'Feet flat and wide apart. Nobody is going to move him from here today.',
      reversed: 'Dressed to dance, and he hasn’t stood up all evening.',
      spots: [{ at: [-27, 50, 38], r: [17, 10] }, { at: [30, 50, 38], r: [17, 10] }],
    },
    {
      name: 'The blue cloth',
      upright: 'The cellar, the crumbs and the bills are all behind it. Tonight, that’s quite all right.',
      reversed: 'What he won’t show you. The smaller, truer wish is likely to be back here.',
      spots: [
        { at: [-97, 147, -67], r: [42, 81] }, { at: [100, 133, -66], r: [42, 89] }, { at: [74, 138, -80], r: [42, 90] }, { at: [-85, 91, -70], r: [41, 53] },
        { at: [-2, 235, -95], r: [140, 20] }, { at: [-118, 221, -76], r: [27, 27] }, { at: [106, 65, -59], r: [34, 31] },
      ],
    },
    {
      name: 'The yellow floor',
      upright: 'Swept and empty. The feast is over, with nothing left to do but enjoy it.',
      reversed: 'There’s room here for a second chair. Nobody seems to have thought of it.',
      spots: [{ at: [0, 41, 122], r: [440, 49] }],
    },
    {
      name: 'The yellow sky',
      upright: 'Yellow from end to end, like being inside a good mood.',
      reversed: 'So much gold that the cups hardly show against it. When everything shines, nothing does.',
      spots: [
        { at: [0.02, 0.14, -0.99], r: [0.22, 0.06], on: 'sky' }, { at: [-8.7, 45.3, 7], r: [326, 106], on: 'sky0' }, { at: [8.6, 22.4, 29.2], r: [344, 112], on: 'sky1' },
        { at: [0.02, 0.28, -0.96], r: [0.21, 0.07], on: 'sky' }, { at: [-0.52, 0.16, -0.84], r: [0.37, 0.15], on: 'sky' }, { at: [0.55, 0.16, -0.82], r: [0.37, 0.15], on: 'sky' },
      ],
    },
  ],
};
export default notes;
