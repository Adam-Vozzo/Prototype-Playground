import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The bolt hangs in the air. It has hung there for years.',
  notes: [
    {
      name: 'The crown',
      upright: 'The tower wore it so as to be looked at. One knock, and it’s only a hat.',
      reversed: 'It has been rattling up there for some time. You’ve got used to the sound.',
      spots: [{ at: [0, 0, 0], r: [30, 26], on: 'crown' }],
    },
    {
      name: 'The lightning',
      upright: 'Drawn as an arrow, because it was aimed. The truth has found the one weak spot.',
      reversed: 'You saw the flash. You’re counting the seconds and calling it far away.',
      spots: [{ at: [43, 301, -18], r: [18, 16] }, { at: [70, 300, -18], r: [22, 26] }, { at: [20, 281, -19], r: [16, 13] }, { at: [88, 325, -18], r: [10, 30] }],
    },
    {
      name: 'The man in the red cape',
      upright: 'Head first, his cape still trying to look important. At least he’s out of there.',
      reversed: 'Halfway out, and going back for his things. Leave the things.',
      spots: [{ at: [1, 7, 4], r: [8, 9], on: 'm.face' }, { at: [-7, 9, -20], r: [14, 20], on: 'm.cloak' }, { at: [6, -4, 2], r: [16, 18], on: 'm.skirt' }, { at: [0, -9, 3], r: [12, 14], on: 'm.shinL.s' }, { at: [-94, 94, 45], r: [18, 16] }],
    },
    {
      name: 'The crowned woman',
      upright: 'She keeps her crown on all the way down. It was never what held her up.',
      reversed: 'She has known for months what’s wrong with the stairs. It’s awkward to bring up at dinner.',
      spots: [{ at: [3, 7, 4], r: [8, 9], on: 'w.face' }, { at: [-3, 10, 4], r: [14, 18], on: 'w.body.s' }, { at: [0, -20, 8], r: [18, 26], on: 'w.skirt' }],
    },
    {
      name: 'The falling lights',
      upright: 'Yods, the smallest letter in Hebrew, coming down like embers. Grace falls with the bricks.',
      reversed: 'A little light lands on you every day. You brush it off, thinking it’s ash.',
      spots: [{ at: [0, 0, 1], r: 9, on: 'y6' }, { at: [0, 0, 1], r: 9, on: 'y0' }, { at: [0, 0, 1], r: 9, on: 'y2' }, { at: [0, 0, 1], r: 9, on: 'y4' }, { at: [0, 0, 1], r: 9, on: 'y7' }, { at: [0, 0, 1], r: 9, on: 'y9' }, { at: [0, 0, 1], r: 9, on: 'y13' }, { at: [0, 0, 1], r: 9, on: 'y16' }, { at: [0, 0, 1], r: 9, on: 'y19' }, { at: [0, 0, 1], r: 9, on: 'y33' }],
    },
    {
      name: 'The fire',
      upright: 'Out of three windows and the roof. What went on in there can now be seen from the road.',
      reversed: 'You opened a window to let the smoke out. The smoke has a cause.',
      spots: [{ at: [-11, 246, -25], r: [16, 22] }, { at: [-21, 206, -26], r: [13, 20] }, { at: [2, 208, -19], r: [13, 20] }, { at: [-10, 286, -45], r: [46, 24] }, { at: [56, 267, -17], r: [24, 14] }],
    },
    {
      name: 'The tower',
      upright: 'Tall, grey and very sure of itself. It was built on something that wasn’t true.',
      reversed: 'Another year, another coat of paint. The cracks have learned to wait.',
      spots: [{ at: [-5, 150, -23], r: [36, 40] }, { at: [-5, 105, -21], r: [40, 34] }, { at: [-5, 220, -25], r: [34, 40] }],
    },
    {
      name: 'The rock',
      upright: 'The bolt never touched it. Whatever you put up next can stand on this.',
      reversed: 'You only ever worry about the top. Go down and see what it’s all standing on.',
      spots: [{ at: [0, 20, -4], r: [66, 40] }, { at: [0, -40, 0], r: [80, 50] }],
    },
    {
      name: 'The storm clouds',
      upright: 'They had been gathering for days, in full view of the upstairs windows.',
      reversed: 'It’s been about to rain for as long as you can remember. That is tiring in itself.',
      spots: [{ at: [143, 526, -331], r: [120, 60] }, { at: [-113, 545, -290], r: [110, 90] }, { at: [95, 218, -165], r: [70, 46] }, { at: [-97, 262, -146], r: [60, 40] }, { at: [-92, 60, -116], r: [50, 40] }, { at: [48, 339, -196], r: [40, 30] }],
    },
    {
      name: 'The sea',
      upright: 'A long way down, and softer than the rock. Some falls end in a swim.',
      reversed: 'It takes the cliff away by the spoonful. Nobody has noticed the spoon.',
      spots: [{ at: [256, -149, -510], r: [120, 60] }, { at: [-256, -149, -510], r: [140, 70] }],
    },
    {
      name: 'The black sky',
      upright: 'So dark that a single second of light is enough to show you everything.',
      reversed: 'Dark enough to call it a quiet night. Go outside and smell the air.',
      spots: [{ at: [-0.087, 0.33, -0.94], r: [0.06, 0.05], on: 'sky' }, { at: [0.1, 0.1, -0.98], r: [0.4, 0.5], on: 'sky' }],
    },
  ],
};
export default notes;
