import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The rain is thinner. Something red keeps time.',
  notes: [
    {
      name: 'The drop at the point',
      upright: 'Rain, running off the heart like a tear. Let it run. This is how it gets out.',
      reversed: 'One at a time now, with gaps between. You are allowed to feel better.',
      spots: [{ at: [-0.1, -0.8, 3.3], r: [10, 11], on: 'tear' }],
    },
    {
      name: 'Where they went in',
      upright: 'Three places, and you know each of them exactly. Being able to say where it hurts is a start.',
      reversed: 'They close from the inside, slowly, and it doesn’t help to keep checking.',
      spots: [{ at: [-0.9, 2.5, 2.1], r: [10, 6], on: 'cut1' }, { at: [-0.1, 3.1, 2.4], r: [9, 7], on: 'cut0' }, { at: [-3.1, 2, 1.9], r: [9, 7], on: 'cut2' }],
    },
    {
      name: 'The three hilts',
      upright: 'Swords are words and thoughts, and this is a heart. You can’t reason your way out of it.',
      reversed: 'Watch for the one hard beat. All three of them give way to it.',
      spots: [
        { at: [-0.1, 9.2, 3.1], r: [20, 18], on: 'b1.s' },
        { at: [3.9, 13.4, 3.7], r: [19, 15], on: 'b0.s' },
        { at: [-2.5, 12.6, 3.8], r: [19, 15], on: 'b2.s' },
        { at: [0.5, 53.4, 1.4], r: [9, 32], on: 'b1.s' },
        { at: [2.5, 54.8, 0.7], r: [11, 18], on: 'b0.s' },
        { at: [0.4, 52.8, 1.4], r: [11, 18], on: 'b2.s' },
      ],
    },
    {
      name: 'The points below',
      upright: 'It went the whole way through. Nobody sensible will say it was only a scratch.',
      reversed: 'Through, and out at the other side. That is a direction too.',
      spots: [
        { at: [-0.3, 133.4, 1.6], r: [11, 20], on: 'b1.low' },
        { at: [-0.9, 135.8, 1.7], r: [13, 17], on: 'b2.low' },
        { at: [-1, 134, 1.6], r: [13, 17], on: 'b0.low' },
        { at: [0.3, 99.7, 1.6], r: [13, 15], on: 'b1.low' },
      ],
    },
    {
      name: 'The heart',
      upright: 'Still red, still whole, still beating. It has been hurt, and it hasn’t stopped.',
      reversed: 'It never did stop. It has kept time for you all along, badly at first, then better.',
      spots: [
        { at: [-1.4, -17.1, 28.7], r: [42, 38], on: 'heart.body' },
        { at: [-32.2, 23.2, 27.1], r: [22, 28], on: 'heart.body' },
        { at: [32.8, 23.2, 27], r: [22, 28], on: 'heart.body' },
      ],
    },
    {
      name: 'The clouds',
      upright: 'Low and grey, and all that anyone could see from here today. Clouds do move on.',
      reversed: 'Thinner at the edges. A good hour doesn’t mean you have forgotten.',
      spots: [
        { at: [-110, 259, -323], r: [50, 34] },
        { at: [118, 256, -293], r: [39, 36] },
        { at: [48, 429, -243], r: [81, 67] },
        { at: [-120, 325, -283], r: [39, 54] },
        { at: [-191, 660, -747], r: [62, 74] },
        { at: [107, 318, -245], r: [37, 44] },
        { at: [60, 422, -244], r: [99, 113] },
        { at: [233, 401, -244], r: [72, 72] },
        { at: [825, 206, -747], r: [93, 170] },
        { at: [569, -318, -548], r: [168, 116] },
        { at: [-287, 431, -283], r: [104, 138] },
        { at: [-59, 359, -243], r: [71, 113] },
        { at: [-280, -328, -611], r: [141, 71] },
      ],
    },
    {
      name: 'The rain',
      upright: 'Grief, falling as it likes. Nobody is good at rain. You get wet, and later you dry.',
      reversed: 'It is easing off. Some of it did the ground good, though nobody could have told you that.',
      spots: [
        { at: [-58, 18, -120], r: [55, 55] },
        { at: [-0.129, -0.072, -0.989], r: [0.057, 0.095], on: 'sky' },
        { at: [0.129, -0.072, -0.989], r: [0.057, 0.095], on: 'sky' },
        { at: [0.098, -0.237, -0.967], r: [0.084, 0.084], on: 'sky' },
        { at: [0.469, -0.213, -0.857], r: [0.095, 0.19], on: 'sky' },
        { at: [0.682, -0.212, -0.7], r: [0.085, 0.076], on: 'sky' },
        { at: [-0.464, -0.249, -0.85], r: [0.104, 0.151], on: 'sky' },
        { at: [-0.648, -0.294, -0.703], r: [0.131, 0.113], on: 'sky' },
      ],
    },
    {
      name: 'The empty grey',
      upright: 'Nobody else is in the picture, because it feels like that. It isn’t true. Ring someone.',
      reversed: 'Room, at last, with nothing in it that you have to answer.',
      spots: [{ at: [2, 59, 170], r: [67, 20] }],
    },
  ],
};
export default notes;
