import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The cat is still looking. She looked away first.',
  notes: [
    {
      name: 'The bee',
      upright: 'It could visit any flower in the world. It’s busy with this one.',
      reversed: 'It takes what it came for and goes. The flower is no smaller afterwards.',
      spots: [{ at: [-2.3, 1.3, -1.7], r: 6.1, on: 'bee.w-1' }],
    },
    {
      name: 'The black cat',
      upright: 'A witch’s animal in a guard’s place. The Queen keeps her darker side out front, in plain view.',
      reversed: 'It knows exactly who she’s jealous of. It isn’t going to say.',
      spots: [{ at: [12.6, -0.8, -0.7], r: [14, 20], on: 'cat.head' }, { at: [-19, 29, 80], r: [16, 17] }, { at: [14, 19, 60], r: [12, 11] }],
    },
    {
      name: 'The red shoe',
      upright: 'One red toe, under all that gold. She could be up and dancing in a second.',
      reversed: 'It has begun to tap. If you know her, you’ll know what that means.',
      spots: [{ at: [28, 46, 41], r: [10, 7] }],
    },
    {
      name: 'The sunflower',
      upright: 'They hunt for the sun all day long. The one in her hand has stopped hunting.',
      reversed: 'It has turned its face away. Flowers do that; they don’t mean it personally.',
      spots: [
        { at: [12.3, 3.9, 5], r: 14, on: 'sun.bloom' },
        { at: [0.7, 0.4, 2.4], r: [19, 20], on: 'seeds' },
        { at: [74, 198, 11], r: 19 },
        { at: [54, 163, 12], r: [11, 28] },
        { at: [0, 0, 0], r: [20, 20], on: 'wild0.bloom' },
        { at: [0, 0, 0], r: [20, 20], on: 'wild1.bloom' },
        { at: [0, 0, 0], r: [20, 20], on: 'wild2.bloom' },
        { at: [0, 0, 0], r: [20, 20], on: 'wild3.bloom' },
        { at: [0, 0, 0], r: [20, 20], on: 'wild4.bloom' },
        { at: [0, 0, 0], r: [20, 20], on: 'wild5.bloom' },
      ],
    },
    {
      name: 'Her crown',
      upright: 'Leaves and flowers are growing out of the gold. Her authority is still alive at the top.',
      reversed: 'It has slipped a little. Nobody noticed except her.',
      spots: [{ at: [-2.7, 4.1, 9.8], r: [11, 6], on: 'crown.gold' }],
    },
    {
      name: 'Her face',
      upright: 'Something over there interests her more than being looked at does.',
      reversed: 'She’s checking who else has come in, and what they’re wearing.',
      spots: [{ at: [0.2, 5.4, 6.1], r: [9, 9], on: 'q.skull' }],
    },
    {
      name: 'The red clasp',
      upright: 'Small and red, right at the throat, where the warm words come from.',
      reversed: 'Fastened tight. One sentence has been stuck behind it all week.',
      spots: [{ at: [-4, 226, -7], r: 8 }, { at: [0, 242, -46], r: [38, 15] }, { at: [-29, 222, -4], r: [18, 14] }, { at: [29, 222, -9], r: [15, 14] }],
    },
    {
      name: 'Her staff',
      upright: 'Held loosely, like an umbrella on a fine day. She knows how to use it.',
      reversed: 'The wood is still warm, even with the flame so low. Try blowing on it.',
      spots: [
        { at: [-51, 180, 25], r: [12, 11] },
        { at: [-63, 304, -16], r: [14, 18] },
        { at: [-56, 242, 1], r: [12, 41] },
        { at: [-48, 128, 34], r: [10, 44] },
        { at: [-39, 61, 53], r: [9, 29] },
      ],
    },
    {
      name: 'The four lions',
      upright: 'Two under her arms and two at her back. She leans on them like cushions.',
      reversed: 'Asleep, mostly. One careless remark, and all four will be on their feet.',
      spots: [
        { at: [-68, 93, 13], r: [17, 23] },
        { at: [70, 93, 15], r: [16, 23] },
        { at: [1, 325, -62], r: [43, 28] },
        { at: [60, 127, 12], r: [19, 12] },
        { at: [-71, 126, 12], r: [15, 11] },
        { at: [-36, 354, -62], r: [19, 39] },
        { at: [38, 341, -62], r: [17, 52] },
        { at: [-36, 276, -62], r: [15, 32] },
      ],
    },
    {
      name: 'The yellow gown',
      upright: 'Yellow as noon, and she takes up the whole chair. So may you.',
      reversed: 'She set out to be the sun, and feels like a lamp that somebody left on.',
      spots: [{ at: [-3, 166, -2], r: [41, 52] }, { at: [-8, 83, 26], r: 50 }, { at: [58, 68, 33], r: [22, 33] }],
    },
    {
      name: 'The stone step',
      upright: 'Only one step up. She likes to be within talking distance.',
      reversed: 'It’s one step up, and lately it feels like a stage.',
      spots: [{ at: [55, 29, 60], r: [46, 13] }, { at: [-0.009, -0.592, -0.806], r: [1.41, 0.415], on: 'sky' }],
    },
    {
      name: 'The blue sky',
      upright: 'She brought her own weather.',
      reversed: 'It’s big enough for more than one sun. Worth knowing on a bad day.',
      spots: [{ at: [-0.152, 0.292, -0.944], r: [0.062, 0.093], on: 'sky' }, { at: [-0.01, 0.281, -0.96], r: [1.69, 0.443], on: 'sky' }],
    },
  ],
};
export default notes;
