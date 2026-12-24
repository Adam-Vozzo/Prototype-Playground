import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'So much dust, and the pyramids are no nearer.',
  notes: [
    {
      name: 'The burning plume',
      upright: 'His head is on fire, and he couldn’t be happier about it.',
      reversed: 'From the front it looks magnificent. The smoke is all behind him.',
      spots: [{ at: [12.1, 6, 0], r: [13, 8], on: 'plume.s' }, { at: [14.3, -8.4, 1.8], r: [10, 9], on: 'plume.s' }],
    },
    {
      name: 'His quick glance',
      upright: 'He has looked at you once. That was the invitation.',
      reversed: 'He turns to see who’s impressed. He forgot to see who’s following.',
      spots: [{ at: [1.6, 6.3, 5.9], r: [6, 7.2], on: 'k.skull' }, { at: [3.2, 6.2, 10.2], r: [10, 5.8], on: 'beak.s' }],
    },
    {
      name: 'The short staff',
      upright: 'Held up like a torch. For all the armour, Waite says, he isn’t riding to war.',
      reversed: '“Charge!” he shouts, and only then looks round for a direction.',
      spots: [
        { at: [-0.3, 19.6, 1.4], r: [5.6, 17], on: 'staff' },
        { at: [-0.3, 6.8, 0.5], r: [9, 9], on: 'staff.leaf0' },
        { at: [0.8, -7.8, -0.7], r: 6.5, on: 'fistR' },
        { at: [65, 33, 3.1], r: [33, 56], on: 'wisp0' },
        { at: [-0.2, 7.3, 0.6], r: 6.7, on: 'staff.leaf2' },
      ],
    },
    {
      name: 'The green rein',
      upright: 'Green, and sewn with leaves: the one cool thing here. He might need it later.',
      reversed: 'It’s hanging rather loose. This is the part that you can do something about.',
      spots: [{ at: [6.7, 6.1, -13.6], r: [17, 10], on: 'h.reins' }, { at: [-20, 11.6, -6.5], r: 7.1, on: 'h.reins' }],
    },
    {
      name: 'The lifted hooves',
      upright: 'Both front feet off the ground: the second after you say yes.',
      reversed: 'Up isn’t the same direction as forward.',
      spots: [{ at: [-0.5, -9.4, -2.5], r: [10, 20], on: 'h.f3l' }, { at: [4.9, -4.2, -4.3], r: 10, on: 'h.f4l' }],
    },
    {
      name: 'The chestnut horse',
      upright: 'Chestnut, hot and wide awake. You can read the rider’s mood from the horse.',
      reversed: 'It has done this six times since morning. It would like to go somewhere now.',
      spots: [
        { at: [13.5, -0.4, -7.6], r: [21, 25], on: 'h.head' },
        { at: [4.8, 52, -5.4], r: [25, 18], on: 'blaze' },
        { at: [14, 3.3, -13.2], r: [26, 20], on: 'h.reins' },
        { at: [8.6, -11.4, -6], r: [25, 17], on: 'h.f2l' },
        { at: [1.9, -14.1, -2.1], r: [19, 31], on: 'h.h3l' },
        { at: [0.1, -24, -11.6], r: [31, 15], on: 'h.rump' },
        { at: [-8, -31, -8.6], r: [11, 32], on: 'h.tail' },
      ],
    },
    {
      name: 'The flames at his elbow',
      upright: 'He sets off so fast that his own sleeves have to follow him.',
      reversed: 'Something always comes loose when he leaves. He calls it style.',
      spots: [{ at: [5.2, 2.7, -0.8], r: [7.7, 15], on: 'rag1.s' }],
    },
    {
      name: 'The salamander coat',
      upright: 'Fire-lizards from collar to hem. Nobody wears this and plans a quiet week.',
      reversed: 'Is the hem cut like flames, or has it caught? He’s going too fast to tell.',
      spots: [
        { at: [3.5, 24, 9.6], r: [10, 12], on: 'coat' },
        { at: [10.7, -6.8, 17.1], r: [19, 12], on: 'skirt' },
        { at: [6.9, -3.2, -4.1], r: 7.4, on: 'cap' },
        { at: [-7.7, 1.4, -10.7], r: [13, 15], on: 'h.h1l' },
      ],
    },
    {
      name: 'The armour',
      upright: 'Under the fireworks there’s proper steel. He’s readier than he looks.',
      reversed: 'Armour on, spurs on, map at home on the table.',
      spots: [
        { at: [2.7, -8.4, 4.6], r: [7.2, 14], on: 'k.shinL.s' },
        { at: [3.1, 0.1, 4.4], r: [12, 6.8], on: 'k.footL.s' },
        { at: [6.2, 1.2, 1.2], r: [6.7, 10], on: 'lower' },
        { at: [0.9, 3.4, 4.9], r: [9, 5.5], on: 'k.armR.s' },
      ],
    },
    {
      name: 'The pyramids',
      upright: 'He’ll have passed them before he has wondered what they are.',
      reversed: 'Twenty years in one place, these took. He finds that hard to imagine.',
      spots: [{ at: [-127, -95, -673], r: [27, 25] }, { at: [-160, -75, -556], r: [25, 20] }, { at: [-92, -132, -796], r: [27, 18] }],
    },
    {
      name: 'The hot sand',
      upright: 'Too hot to stand still on, which suits him.',
      reversed: 'Every hoofprint is in the same place.',
      spots: [{ at: [3, 0, 142], r: [81, 33] }, { at: [0.02, -0.585, -0.811], r: [1.47, 0.431], on: 'sky' }],
    },
    {
      name: 'The empty sky',
      upright: 'Miles of it, and nobody in front of him.',
      reversed: 'His dust hangs here long after he has gone. That’s what the others ride through.',
      spots: [{ at: [-0.097, 0.35, -0.932], r: 0.099, on: 'sky' }, { at: [0.023, 0.312, -0.95], r: [1.81, 0.502], on: 'sky' }],
    },
  ],
};
export default notes;
