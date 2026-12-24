import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'He has slowed his horse, so that you can keep up.',
  notes: [
    {
      name: 'The fallen crown',
      upright: 'It came off when he fell. Rank is the first thing to stop mattering.',
      reversed: 'You keep picking it up and dusting it. The king hasn’t asked for it back.',
      spots: [{ at: [-50.7, 16, 10], r: [17, 12] }],
    },
    {
      name: 'The child',
      upright: 'Holding out flowers, and looking. No one has told this one to be afraid.',
      reversed: 'The question that nobody answered at the time. It’s still being asked, politely.',
      spots: [{ at: [6, 6, 0], r: [13, 13], on: 'c.face' }, { at: [3, 2, 5], r: [20, 28], on: 'c.skirt' }],
    },
    {
      name: 'The maiden',
      upright: 'On her knees, with her face turned aside. Some goodbyes have to start like that.',
      reversed: 'Kneeling there long after he has ridden past. Somebody should help her up.',
      spots: [{ at: [90, 68, 31], r: [13, 15] }, { at: [91, 34, 24], r: [24, 32] }],
    },
    {
      name: 'The bishop',
      upright: 'Pleading, in cloth of gold. He is the only one who meets the rider standing up.',
      reversed: 'Bargaining. One more month, one more try, in better and better words.',
      spots: [{ at: [68, 143, -26], r: [16, 14] }, { at: [67, 163, -28], r: [16, 14] }, { at: [64, 112, -16], r: [28, 24] }, { at: [76, 66, -15], r: [22, 34] }, { at: [28, 14, -36], r: [26, 13] }],
    },
    {
      name: 'The skull',
      upright: 'It grins, as every skull does. There’s nothing personal in it.',
      reversed: 'You keep imagining this face, and what you imagine is worse. Have a proper look.',
      spots: [{ at: [-1, 7, 4], r: [7, 8], on: 'd.face' }],
    },
    {
      name: 'The banner',
      upright: 'A white rose on black. Waite calls it the mystic rose, and says that it means life.',
      reversed: 'You read the black and skip the rose. Look again at what he’s announcing.',
      spots: [{ at: [48, -46, 2], r: [46, 44], on: 'banner' }, { at: [1, -60, 0], r: [8, 60], on: 'banner' }],
    },
    {
      name: 'The black armour',
      upright: 'Plate from head to heel, and not one dent. Nobody has ever won this argument.',
      reversed: 'You’ve put armour on as well. It’s keeping in what wanted to leave.',
      spots: [{ at: [-5.6, -5, -3], r: [10, 13], on: 'd.armR.s' }, { at: [-6, 6, 0], r: [12, 9], on: 'd.helm' }, { at: [-5, 0.7, -2], r: [10, 11], on: 'd.foreR.s' }, { at: [-5, -22, 2], r: [12, 12], on: 'd.legR.s' }, { at: [-4, -6, 3], r: [8, 17], on: 'd.shinR.s' }, { at: [-3, -4, 1], r: [9, 12], on: 'd.footR.s' }],
    },
    {
      name: 'The fallen king',
      upright: 'He stood in the road and gave an order. It made no difference at all.',
      reversed: 'The part of you that still thinks this can be forbidden.',
      spots: [{ at: [-56, 33, -34], r: [26, 17] }, { at: [2, 47, -77], r: [34, 17] }, { at: [-73, 20, -22], r: [13, 11] }],
    },
    {
      name: 'The white horse',
      upright: 'White, clean and in no hurry. Things end at a walk, and you can hear them coming.',
      reversed: 'He’s at your door again, shifting from hoof to hoof. He is very good at waiting.',
      spots: [{ at: [12, -1, 5], r: [16, 28], on: 'h.head' }, { at: [6, 30, 10], r: [24, 26], on: 'h.mane' }, { at: [2, 0, 8], r: [28, 34], on: 'h.f1r' }, { at: [-6, 0, 10], r: [40, 34], on: 'h.saddle' }, { at: [2, -2, 4], r: [18, 14], on: 'h.f3r' }, { at: [0, 4, 0], r: [14, 28], on: 'h.f4l' }, { at: [-14, 0, 5], r: [34, 34], on: 'h.h1r' }],
    },
    {
      name: 'The boat',
      upright: 'One red sail on the river. Something is being taken across to the other bank.',
      reversed: 'It goes by very slowly, in case there’s something you would like to put on board.',
      spots: [{ at: [-129, 38, -425], r: [28, 28] }, { at: [40, 50, -600], r: [460, 90] }],
    },
    {
      name: 'The sun between towers',
      upright: 'Low, and past the river. This ending has a far side, and somebody has left a light on.',
      reversed: 'Ready to rise for days now. It only needs something else to set first.',
      spots: [{ at: [222, 200, -1102], r: [70, 60] }, { at: [0.11, 0.42, -0.9], r: [0.25, 0.14], on: 'sky' }, { at: [0.29, 0.25, -0.92], r: [0.08, 0.2], on: 'sky' }, { at: [-0.08, 0.33, -0.94], r: [0.08, 0.14], on: 'sky' }],
    },
    {
      name: 'The field',
      upright: 'King, bishop, girl and child, all on the same grass. It was always the same grass.',
      reversed: 'Ground where nothing is allowed to finish. Nothing much can be sown in it either.',
      spots: [{ at: [-12, 10, 140], r: [150, 46] }, { at: [-10, 9, 208], r: [150, 50] }, { at: [-20, 20, 30], r: [170, 20] }],
    },
  ],
};
export default notes;
