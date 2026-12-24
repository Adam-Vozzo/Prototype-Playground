import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The noise was only his own staff, creaking.',
  notes: [
    {
      name: 'The bandage',
      upright: 'He has been hit before, and it mended. He knows what he can take.',
      reversed: 'The cut closed long ago. He keeps it wrapped so that he won’t forget who did it.',
      spots: [{ at: [3, 14.3, 7.9], r: [8, 3.8], on: 'bandage' }, { at: [-4, 19.1, -3.3], r: [8, 3.9], on: 'tufts' }],
    },
    {
      name: 'The sideways look',
      upright: 'He heard it before you did. Being tired hasn’t made him careless.',
      reversed: 'He’s watching the wrong field. What he’s waiting for has already happened.',
      spots: [{ at: [2, 5.5, 6.3], r: [7, 6.3], on: 'm.skull' }],
    },
    {
      name: 'His two hands',
      upright: 'Both on the wood. He knows to the ounce how much strength is left, and he’s saving it.',
      reversed: 'He can’t shake hands with anybody like that.',
      spots: [{ at: [-2.7, -3.3, 0.6], r: [5.5, 4.4], on: 'm.handR.s' }, { at: [2.5, -1, 0.1], r: [6.7, 4.4], on: 'm.handL.s' }],
    },
    {
      name: 'The rolled-up sleeves',
      upright: 'Pushed up past the elbow: there’s one more job to do.',
      reversed: 'Still rolled up, long after the work was done. You’re allowed to go in now.',
      spots: [{ at: [-5.3, -17.1, 3.1], r: [9, 10], on: 'rollR' }, { at: [-4, -0.8, -2], r: [8, 8], on: 'm.foreL.s' }],
    },
    {
      name: 'The staff he leans on',
      upright: 'A weapon this morning and something to lean on tonight. It’s good at both.',
      reversed: 'Take it away, and you’d find out which one was holding up the other.',
      spots: [
        { at: [-0.4, 294, 5.9], r: [13, 30], on: 'staff' },
        { at: [1.6, 152, 4.5], r: [9, 35], on: 'staff' },
        { at: [-1.2, 82, 3.1], r: [9, 41], on: 'staff' },
        { at: [-0.3, 19.5, 3.9], r: [9, 23], on: 'staff' },
        { at: [-0.3, 11.4, 0.4], r: 15, on: 'staff.leaf0' },
      ],
    },
    {
      name: 'The gap in the fence',
      upright: 'One staff short, and he’s standing in the space. He is the rest of the fence.',
      reversed: 'He’s sure that trouble will come in through here. It could also be the way out.',
      spots: [{ at: [43, 323, -160], r: [22, 40] }],
    },
    {
      name: 'The red tunic',
      upright: 'There’s fire in him still, banked low and kept for later.',
      reversed: 'It has faded on the side that faces the weather.',
      spots: [{ at: [-11.4, -9.8, 7.7], r: [10, 14], on: 'skirt' }, { at: [-1.6, 15, 7.6], r: 11, on: 'm.body.s' }, { at: [12.5, -9.6, 8.1], r: [8, 14], on: 'skirt' }],
    },
    {
      name: 'The eight staves',
      upright: 'A palisade. Every one is something he has already come through.',
      reversed: 'He counts them every night. It’s always eight, and he always counts again.',
      spots: [
        { at: [-52, 275, -159], r: [16, 71] },
        { at: [-110, 274, -158], r: [16, 78] },
        { at: [-89, 244, -168], r: [16, 71] },
        { at: [-26, 244, -167], r: [16, 64] },
        { at: [2, 275, -160], r: [16, 71] },
        { at: [-112, 102, -160], r: [13, 94] },
        { at: [-89, 85, -168], r: [13, 79] },
        { at: [-53, 102, -161], r: [13, 95] },
        { at: [-28, 85, -168], r: [13, 80] },
        { at: [2, 102, -158], r: [11, 87] },
        { at: [99, 292, -158], r: [13, 48] },
        { at: [115, 293, -168], r: [13, 48] },
        { at: [114, 180, -164], r: [14, 72] },
        { at: [102, 101, -161], r: [10, 80] },
        { at: [117, 68, -168], r: [11, 65] },
      ],
    },
    {
      name: 'His planted boots',
      upright: 'Worn in, turned down at the top. He could stand here until morning.',
      reversed: 'He stopped feeling his feet some time ago, and took it for patience.',
      spots: [
        { at: [4, 21, 3], r: [18, 17] },
        { at: [13, 40, 7], r: [18, 24] },
        { at: [69, 12, -48], r: 23 },
        { at: [18, 72, 12], r: [14, 30] },
        { at: [52, 71, 10], r: [15, 30] },
      ],
    },
    {
      name: 'The green hills',
      upright: 'Low, green, and nothing on them yet. It’s the “yet” that keeps him up.',
      reversed: 'At this distance it’s sheep. It’s nearly always sheep.',
      spots: [{ at: [247, -36, -534], r: [61, 32] }, { at: [-116, 41, -159], r: [39, 20] }, { at: [0.059, -0.195, -0.979], r: [1.83, 0.03], on: 'sky' }],
    },
    {
      name: 'The bare terrace',
      upright: 'Swept clean, with nothing to trip over. He knew that this was coming.',
      reversed: 'There isn’t even a chair. Who said you had to do this standing up?',
      spots: [{ at: [-40, 12, 78], r: [63, 37] }, { at: [0.048, -0.613, -0.788], r: [1.47, 0.434], on: 'sky' }],
    },
    {
      name: 'The daylight',
      upright: 'Still plenty of it. The long night is mostly something he expects.',
      reversed: 'A blue afternoon, used up on being ready.',
      spots: [{ at: [-0.021, 0.264, -0.964], r: [0.121, 0.099], on: 'sky' }, { at: [0.058, 0.294, -0.954], r: [1.78, 0.461], on: 'sky' }],
    },
  ],
};
export default notes;
