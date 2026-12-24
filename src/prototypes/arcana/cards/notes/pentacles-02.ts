import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'He was dancing here before the tide went out.',
  notes: [
    {
      name: 'The two coins',
      upright: 'Two jobs, two bills, two people you love: whatever is going from hand to hand this week.',
      reversed: 'You only ever watch the one that’s in the air. The other has begun to slip.',
      spots: [{ at: [0, 0, 1], r: 20, on: 'c0' }, { at: [0, 0, 1], r: 20, on: 'c1' }],
    },
    {
      name: 'The green ribbon',
      upright: 'A figure of eight on its side, the sign for endless. There’s no last lap, so find a rhythm.',
      reversed: 'It used to hold things together. Now every loop brings you back where you started, tied.',
      spots: [{ at: [0, 0, 5], r: [17, 14], on: 'strand0' }, { at: [-78, 2, 0], r: [42, 34], on: 'strand1' }, { at: [78, -4, 0], r: [42, 34], on: 'strand1' }],
    },
    {
      name: 'His tall red hat',
      upright: 'Ridiculous, and still on. A bit of silliness helps when you’re balancing.',
      reversed: 'One more thing to keep upright, and nobody asked you to wear it.',
      spots: [{ at: [-3, 12, 6], r: [13, 16], on: 'crown' }],
    },
    {
      name: 'His sideways look',
      upright: 'One eye on one hand, never on the whole mess. That’s how two things get done at once.',
      reversed: 'He looks worried and hopes it reads as concentration.',
      spots: [{ at: [-1, 4, 6], r: [8, 8], on: 'j.face' }],
    },
    {
      name: 'His ragged tunic',
      upright: 'Cut in jagged points like a fool’s. The work is real, and he has decided to play at it.',
      reversed: 'It’s coming apart at the hem, which is where tiredness shows first.',
      spots: [{ at: [-1, -8, 10], r: [18, 13], on: 'rag0' }, { at: [-2, 16, 8], r: [12, 15], on: 'rag0' }],
    },
    {
      name: 'His dancing feet',
      upright: 'One of them is always off the ground. He stays up because he keeps moving.',
      reversed: 'He’d like to put the other foot down. So would you, and you’re allowed.',
      spots: [{ at: [-3, 0, 2], r: [10, 8], on: 'j.footL.s' }, { at: [0, 0, 1], r: [10, 8], on: 'shoeR' }, { at: [0, -10, 3], r: [7, 16], on: 'j.shinR.s' }, { at: [-2, -8, 0], r: [7, 16], on: 'j.shinL.s' }],
    },
    {
      name: 'The two ships',
      upright: 'One rides up while the other slides down. Fortunes do this, and ships are built for it.',
      reversed: 'Your cargo is still at sea, and you’ve been spending it already.',
      spots: [{ at: [-4, 5, 5], r: [14, 16], on: 's0.fore' }, { at: [6, 8, 0], r: [15, 18], on: 's0.hull' }, { at: [0, 6, 4], r: [15, 14], on: 's1.main' }],
    },
    {
      name: 'The great waves',
      upright: 'Enormous, and he dances with his back to them. Some of this is only weather.',
      reversed: 'They’ve been building behind you while you watched your hands.',
      spots: [{ at: [116, 34, -136], r: [46, 20] }, { at: [-94, 36, -148], r: [70, 18] }, { at: [10, 36, -148], r: [50, 14] }],
    },
    {
      name: 'The gulls',
      upright: 'They lean on the same wind that throws the ships about, and get carried for nothing.',
      reversed: 'They’ve gathered for whatever you’re about to drop.',
      spots: [{ at: [104, 542, -430], r: [28, 22] }, { at: [150, 522, -435], r: [44, 50] }, { at: [80, 526, -430], r: [28, 30] }],
    },
    {
      name: 'The bare quay',
      upright: 'Flat stone, the only thing here that keeps still. Push off from it.',
      reversed: 'It’s hard if you fall. Sit down on it before that.',
      spots: [{ at: [0, 30, 117], r: [100, 50] }],
    },
    {
      name: 'The big blue sky',
      upright: 'Fair, with a stiff breeze. Nothing is wrong today, it’s only busy.',
      reversed: 'Wide and empty, the way you remember your diary.',
      spots: [{ at: [0.13, 0.22, -0.97], r: [0.13, 0.2], on: 'sky' }, { at: [-0.12, 0.3, -0.94], r: [0.14, 0.2], on: 'sky' }, { at: [0, -0.04, -1], r: [0.24, 0.16], on: 'sky' }],
    },
  ],
};
export default notes;
