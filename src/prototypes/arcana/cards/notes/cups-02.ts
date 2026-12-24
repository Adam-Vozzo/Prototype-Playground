import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'One toast, two silences. The lion looks from face to face.',
  notes: [
    {
      name: 'His reaching hand',
      upright: 'He has a cup in one hand, and the other goes out to her. Someone always has to go first.',
      reversed: 'Still out there, in mid-air. Meet it, or tell him kindly that you won’t.',
      spots: [{ at: [-0.7, -5.7, 3], r: [6.5, 4.1], on: 'm.handR.s' }],
    },
    {
      name: 'The two cups',
      upright: 'Level with each other, to the inch. Nobody in this picture is doing anyone a favour.',
      reversed: 'Two cups the same size, and still one arm is more tired than the other.',
      spots: [
        { at: [0.1, 23.3, 11], r: [15, 19], on: 'hers' }, { at: [0.1, -23.7, 7.7], r: [15, 13], on: 'hers' }, { at: [-1, 23.3, 11], r: [15, 19], on: 'his' },
        { at: [-0.9, -23.7, 7.7], r: [15, 13], on: 'his' },
      ],
    },
    {
      name: 'The two snakes',
      upright: 'Hermes put his staff between two fighting snakes, and they wound round it in peace.',
      reversed: 'At the top they lean away from each other again. A truce needs renewing.',
      spots: [{ at: [0.1, 44.3, 1], r: [12, 16], on: 'cad' }, { at: [0.1, 65.5, 1.1], r: [23, 12], on: 'cad' }, { at: [0.1, 23.2, 0.9], r: [11, 16], on: 'cad' }],
    },
    {
      name: 'Her laurel wreath',
      upright: 'Laurel, for someone who has won things already. She isn’t here to be completed.',
      reversed: 'Victory’s leaves. Lovely to wear, and no help at all when you ought to say sorry.',
      spots: [{ at: [-5.9, 15, 4.6], r: [13.3, 5.3], on: 'w.hair' }],
    },
    {
      name: 'His red roses',
      upright: 'Red roses, worn where everybody can see them. He has made up his mind and doesn’t hide it.',
      reversed: 'Roses on the outside, thorns against the skin. Charm can pinch the one who wears it.',
      spots: [{ at: [8.5, 0.2, 4.6], r: [11.8, 3.8], on: 'roses' }],
    },
    {
      name: 'The winged lion',
      upright: 'Passion with wings on: strong enough to bite, light enough to lift you both.',
      reversed: 'The roar that neither of you has let out. It hangs there over every polite sentence.',
      spots: [{ at: [0, -0.6, 13], r: [24, 27], on: 'cad.face' }, { at: [-30.1, -18.5, -2], r: [40, 26], on: 'cad.wings.primR' }, { at: [34.4, -18, -3.2], r: [40, 26], on: 'cad.wings.primL' }],
    },
    {
      name: 'Her blue mantle',
      upright: 'The colour of the open sky, over a dark lining. She lets him see both sides of it.',
      reversed: 'Dark on the inside. There is something sewn into the lining that she hasn’t told him.',
      spots: [
        { at: [-18.9, 26.1, 0], r: [7, 8], on: 'mantle' }, { at: [-13.9, -0.9, -8.1], r: [4.6, 20], on: 'mantle' }, { at: [-1.8, -34.3, -13.2], r: [4.5, 23.9], on: 'mantle' },
        { at: [4.3, -33.6, 14.9], r: [3.3, 23.7], on: 'mantle' },
      ],
    },
    {
      name: 'The woman',
      upright: 'She looks him in the eye and stands her ground. Interest, without any hurry.',
      reversed: 'Cup out, chin level, a tidy explanation ready. She’d rather be asked how she is.',
      spots: [
        { at: [-1.3, 5.3, 6], r: [6, 9.3], on: 'w.face' }, { at: [-14, -20.3, 5.7], r: [14, 28], on: 'w.skirt' }, { at: [-14.3, -48.4, 5.9], r: [15, 14], on: 'w.skirt' },
        { at: [-5.4, -16.3, 4.4], r: [13, 10], on: 'w.armpuff' }, { at: [-2.9, 18.3, 2.5], r: [13, 9], on: 'w.hair' },
      ],
    },
    {
      name: 'The man',
      upright: 'One foot forward and his head a little bowed. He came all this way to ask.',
      reversed: 'All in yellow and rather overdressed. He has prepared a speech where a question would do.',
      spots: [
        { at: [2.9, 4.9, 5.9], r: [6, 8], on: 'm.face' }, { at: [8.7, -7.8, 3.3], r: [14, 14], on: 'm.capL' }, { at: [13.5, -6.2, 7.4], r: [17, 13], on: 'kilt' },
        { at: [3.8, -8.6, 1.2], r: [8, 19], on: 'm.shinL.s' }, { at: [3.4, -23.1, -0.6], r: [9, 14], on: 'm.shinR.s' }, { at: [8.3, 2.2, 4.4], r: [11, 7], on: 'roses' },
      ],
    },
    {
      name: 'The house on the hill',
      upright: 'A red roof, far off. Nobody has said the word home yet, and there it is.',
      reversed: 'The plans ran on ahead to the curtains. Come back down; there’s someone in front of you.',
      spots: [{ at: [32, 61, -409], r: [35, 23] }, { at: [-4, 22, -342], r: [73, 38] }, { at: [0.14, -0.15, -0.98], r: [0.03, 0.04], on: 'sky' }, { at: [-161, 1, -358], r: [37, 20] }],
    },
    {
      name: 'The bare floor',
      upright: 'Room for a crowd, and just the two of them on it. That’s the whole guest list.',
      reversed: 'Nothing on it to trip over, and nothing to talk about. The distance is about two steps.',
      spots: [{ at: [2, 35, 124], r: [412, 46] }],
    },
    {
      name: 'The sky',
      upright: 'Wide open and nearly empty. Good weather for saying what you mean.',
      reversed: 'Perfectly fair. You can’t blame the weather for the chill.',
      spots: [
        { at: [-0.03, 0.29, -0.95], r: [0.2, 0.1], on: 'sky' }, { at: [105.4, 21, 7.7], r: [130, 159], on: 'sky0' }, { at: [0.14, 0.34, -0.93], r: [0.08, 0.08], on: 'sky' },
        { at: [-0.17, 0.11, -0.98], r: [0.04, 0.11], on: 'sky' }, { at: [0.17, 0.04, -0.98], r: [0.03, 0.16], on: 'sky' }, { at: [-0.01, -0.06, -1], r: [0.04, 0.06], on: 'sky' },
        { at: [-0.51, 0.12, -0.85], r: [0.35, 0.26], on: 'sky' }, { at: [0.51, 0.12, -0.85], r: [0.35, 0.26], on: 'sky' },
      ],
    },
  ],
};
export default notes;
