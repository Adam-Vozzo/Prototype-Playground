import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'Hooves on sand, all day. The hills come no nearer.',
  notes: [
    {
      name: 'The cup held level',
      upright: 'Out in front and dead level. The offer matters more to him than the armour does.',
      reversed: 'He’s so careful not to spill it that he hasn’t handed it to anyone.',
      spots: [{ at: [0.5, 17.9, 9.6], r: [18, 22], on: 'cup' }, { at: [0.4, -27.2, 9.4], r: [18, 13], on: 'cup' }, { at: [-4.5, -3.7, 1.1], r: [6.4, 5.8], on: 'grasp' }],
    },
    {
      name: 'The winged helmet',
      upright: 'Wings like those of Hermes, the messenger. His best thoughts are a little off the ground.',
      reversed: 'Wings on the hat and his head in the clouds. Somebody else is reading the map.',
      spots: [{ at: [13.6, -2.4, -1], r: [16, 12], on: 'crestR.f' }],
    },
    {
      name: 'His face',
      upright: 'Visor up, eyes ahead. He wants you to be able to see that he means it.',
      reversed: 'He’s looking past the cup, and past you. He is listening to how it will sound.',
      spots: [{ at: [-3.9, 5.7, 4.3], r: [5.8, 5.1], on: 'k.face' }],
    },
    {
      name: 'The wing at his heel',
      upright: 'A feather where others wear a spur. He wouldn’t dream of hurrying the horse.',
      reversed: 'Made for flying off. Watch how well it works as soon as things get ordinary.',
      spots: [{ at: [9.8, -2.7, -0.7], r: [10.9, 5.7], on: 'heelR.f' }],
    },
    {
      name: 'The red fish',
      upright: 'Red fish in blue waves, and the steel is underneath. Most people wear it the other way round.',
      reversed: 'All the fish are sewn on. It’s a lovely sea, and nobody ever got wet in it.',
      spots: [
        { at: [-18.4, -12.2, -4.4], r: [8, 12], on: 'skirtR' }, { at: [-10, 7.2, -4.1], r: [8, 9], on: 'coat' }, { at: [-11.5, 20.1, -5.4], r: [5.8, 8.7], on: 'coat' },
        { at: [-19.7, -29, -4], r: [8, 9], on: 'skirtR' }, { at: [-18.3, -23.3, 5.7], r: [5.1, 12.8], on: 'stripR' },
      ],
    },
    {
      name: 'His armour',
      upright: 'Full steel, and no weapon anywhere. He came to ask, so he left the sword at home.',
      reversed: 'Charm can be armour as well. You’ve been shown a great deal and told very little.',
      spots: [
        { at: [-7.8, -7.7, -2.7], r: [10, 8], on: 'k.pauldron.R' }, { at: [-9.1, 1.8, 2.5], r: [11, 11], on: 'k.beak' }, { at: [-5.9, -1.2, -0.8], r: [13, 6], on: 'k.vambrace.R' },
        { at: [-6.2, 0.4, 1.1], r: [11, 17], on: 'k.shinR.s' }, { at: [-8.3, 12.7, 20.4], r: [19, 11], on: 'rein1' }, { at: [-2.1, -3.3, 10.6], r: [13, 6], on: 'k.footR.s' },
      ],
    },
    {
      name: 'The grey horse',
      upright: 'Neck arched, hooves lifted one by one. It walks like someone carrying a full tray.',
      reversed: 'One knee up since this morning. It’s a handsome way of not arriving.',
      spots: [
        { at: [15.5, -5.5, 5.8], r: [14, 21], on: 'h.head' }, { at: [13.4, 45.3, 11.2], r: [26, 15], on: 'h.locks1' }, { at: [49.4, -5.4, 15], r: [13, 24], on: 'h.body' },
        { at: [8.9, 4.6, 10.5], r: [19, 25], on: 'h.h1r' }, { at: [3.9, -27.1, 4.5], r: [13, 8], on: 'h.f2r' }, { at: [10.2, -10.9, 4.2], r: [13, 20], on: 'h.f4r' },
        { at: [4.4, -3.9, 3.3], r: [9, 28], on: 'h.h4l' },
      ],
    },
    {
      name: 'The stream',
      upright: 'Not deep. You’d wet your ankles and feel a little foolish, and then you’d be across.',
      reversed: 'Two steps wide, and he’s still describing it. Ask him what day he means to cross.',
      spots: [{ at: [98, 1, 12], r: [37, 16] }, { at: [70, 1, -51], r: [37, 10] }, { at: [-63, 0, -120], r: [88, 11] }],
    },
    {
      name: 'The orange rocks',
      upright: 'Hot, jagged country, and he rides past it at a walk. He has nothing to prove to it.',
      reversed: 'The hard part, seen from a flattering distance. He’ll write a poem about it.',
      spots: [{ at: [136, 44, -201], r: [67, 39] }, { at: [-0.4, 1.2, 0.2], r: [43, 25], on: 'b7.trunk' }],
    },
    {
      name: 'The far trees',
      upright: 'A row of trees by the water. Somebody lives out there, and this could be for them.',
      reversed: 'Where he has just come from. Someone back there got the same speech.',
      spots: [{ at: [-65, 16, -194], r: [46, 15] }, { at: [-123, 17, -193], r: [27, 15] }],
    },
    {
      name: 'The yellow sand',
      upright: 'Dry ground, with a stream going through it. He brings water where it’s wanted.',
      reversed: 'Dry for miles, which is why any drop looks like love.',
      spots: [{ at: [-5, 4, 145], r: [434, 58] }],
    },
    {
      name: 'The sky',
      upright: 'High and clear, with hardly any wind. The day is behaving itself, for the cup’s sake.',
      reversed: 'Blue, wide and full of promise. You can’t hold a sky to anything.',
      spots: [
        { at: [0.08, 0.42, -0.9], r: [0.25, 0.15], on: 'sky' }, { at: [0.24, 0.26, -0.94], r: [0.1, 0.16], on: 'sky' }, { at: [-0.11, 0.2, -0.97], r: [0.08, 0.11], on: 'sky' },
        { at: [0.24, -0.07, -0.97], r: [0.07, 0.07], on: 'sky' }, { at: [-0.08, -0.11, -0.99], r: [0.07, 0.05], on: 'sky' }, { at: [0.12, 0.2, -0.97], r: [0.05, 0.07], on: 'sky' },
        { at: [-0.54, 0.19, -0.82], r: [0.42, 0.29], on: 'sky' }, { at: [0.66, 0.19, -0.72], r: [0.42, 0.29], on: 'sky' },
      ],
    },
  ],
};
export default notes;
