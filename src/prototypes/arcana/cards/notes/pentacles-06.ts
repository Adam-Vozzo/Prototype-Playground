import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'He counts each coin out loud as it falls.',
  notes: [
    {
      name: 'The patch',
      upright: 'Somebody sat down one evening and sewed this. Help doesn’t always come as money.',
      reversed: 'He has been mended before, and he’d sooner you didn’t bring it up.',
      spots: [{ at: [54.9, 60.6, 111], r: [10, 9] }],
    },
    {
      name: 'The scales',
      upright: 'Fair to the ounce. He asks what’s needed, and what he can spare.',
      reversed: 'Every gift has been weighed, and you’re expected to remember the figure.',
      spots: [{ at: [71, 198, 28], r: [28, 28] }],
    },
    {
      name: 'The giving hand',
      upright: 'He lets the coins go gently, and from low down. How you give is part of the gift.',
      reversed: 'He opens his fingers slowly, so that everybody can watch.',
      spots: [{ at: [0, -4, 1], r: [9, 9], on: 'thumb' }, { at: [-34, 130, 46], r: [10, 18] }],
    },
    {
      name: 'The waiting hands',
      upright: 'Held out flat, with nothing hidden in them. Asking like this takes nerve.',
      reversed: 'It’s hard to eat with your palms turned up. Say what would really help.',
      spots: [{ at: [-30, 103, 52], r: [18, 11] }],
    },
    {
      name: 'His lowered eyes',
      upright: 'He looks at the person first, and only then at the coin.',
      reversed: 'He’s waiting for the thank-you, and it had better be a good one.',
      spots: [{ at: [1, 7, 7], r: [9, 9], on: 'm.face' }, { at: [5, 19, 4], r: [12, 9], on: 'hood' }],
    },
    {
      name: 'The bandaged beggar',
      upright: 'Sore head, darned cloak. He gets served first because he’s the worst off.',
      reversed: 'His eyes follow every coin. It’s hard to like a man while you need his money.',
      spots: [{ at: [-4, 10, 4], r: [10, 11], on: 'a.face' }, { at: [-70, 88, 78], r: [32, 54] }],
    },
    {
      name: 'The man in blue',
      upright: 'He hasn’t had anything yet, and he has put his hand up to say so. Quite right.',
      reversed: 'Told to be patient, by somebody with a full purse.',
      spots: [{ at: [5, 8, 2], r: [10, 11], on: 'b.face' }, { at: [57, 112, 110], r: [22, 38] }, { at: [64, 78, 110], r: [36, 38] }, { at: [18, 89, 76], r: [16, 9] }],
    },
    {
      name: 'The merchant’s red cloak',
      upright: 'Warm red wool with a ragged edge. He may have stood on the other side of this once.',
      reversed: 'Chosen to be seen from the street. The men in rags don’t get to choose who looks.',
      spots: [{ at: [32, 168, 18], r: [28, 42] }, { at: [-14, 168, 16], r: [22, 60] }, { at: [24, 120, 18], r: [22, 36] }, { at: [2, 66, 5], r: [24, 30] }],
    },
    {
      name: 'The bowl and the stick',
      upright: 'All that the two of them own, put down so that their hands are free.',
      reversed: 'They’ll want these again tomorrow, if a coin is all that happens today.',
      spots: [{ at: [-31, 32, 184], r: [12, 9] }, { at: [-56, 30, 180], r: [12, 9] }, { at: [6, 28.5, 208], r: [30, 11] }],
    },
    {
      name: 'The far castle',
      upright: 'His gate is a long way back. He came out here on his own two feet.',
      reversed: 'He’ll be home by supper. Nobody has asked where the other two sleep.',
      spots: [{ at: [186, 28, -465], r: [28, 30] }, { at: [-62, 10, -384], r: [34, 12] }, { at: [-196, 12, -384], r: [16, 18] }],
    },
    {
      name: 'The bare ground',
      upright: 'The same hard floor for all three. In another year he could be kneeling on it.',
      reversed: 'Two are on their knees and one isn’t. The ground is perfectly level.',
      spots: [{ at: [0, 28.5, 128], r: [88, 22] }, { at: [10, 28.5, 180], r: [75, 34] }, { at: [10, 40, -60], r: [100, 20] }],
    },
    {
      name: 'The six pentacles',
      upright: 'They hang over all three men alike. Money moves, and today it’s moving through him.',
      reversed: 'Six great ones overhead, and it’s only the small change that comes down.',
      spots: [{ at: [0, 0, 1], r: 23, on: 'c1' }, { at: [0, 0, 1], r: 23, on: 'c0' }, { at: [0, 0, 1], r: 23, on: 'c2' }, { at: [0, 0, 1], r: 23, on: 'c3' }, { at: [0, 0, 1], r: 23, on: 'c4' }, { at: [0, 0, 1], r: 23, on: 'c5' }, { at: [0, 0.16, -0.98], r: [0.22, 0.26], on: 'sky' }],
    },
  ],
};
export default notes;
