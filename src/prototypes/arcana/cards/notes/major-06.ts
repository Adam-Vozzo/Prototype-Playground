import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'Two glances, and neither one is answered.',
  notes: [
    {
      name: 'The serpent',
      upright: 'Temptation, wound round the tree of knowledge. No choice is real without it.',
      reversed: 'The whisper that turns two people from each other. Ask who gains if you listen.',
      spots: [{ at: [-90, 85, -35], r: [9, 16] }, { at: [-90, 42, -42], r: [11, 24] }],
    },
    {
      name: 'The space between them',
      upright: 'Two hands, almost touching. Love is chosen across a gap like this one.',
      reversed: 'A small distance that nobody mentions. It grows while you are being polite.',
      spots: [{ at: [6, 98, 20], r: [23, 14] }],
    },
    {
      name: 'The woman',
      upright: 'She looks up to the angel: feeling, reaching for something higher than itself.',
      reversed: 'Her eyes are somewhere else. There is something she has felt and not said.',
      spots: [{ at: [-56, 152, 8], r: [15, 18] }, { at: [-58, 88, 10], r: [27, 60] }, { at: [-55, 32, 8], r: [16, 30] }],
    },
    {
      name: 'The man',
      upright: 'He looks to her: reason, finding its way by way of love.',
      reversed: 'He watches her and waits to be noticed. It would be quicker to ask.',
      spots: [{ at: [66, 160, 10], r: [15, 18] }, { at: [68, 98, 10], r: [30, 60] }, { at: [68, 34, 8], r: [17, 32] }],
    },
    {
      name: 'The tree of fruit',
      upright: 'The pleasures of the senses, ripe and in reach. You are allowed to want them.',
      reversed: 'Wanting, dressed up as love. It tastes sweet, and it settles nothing.',
      spots: [{ at: [-98, 178, -20], r: [36, 38] }],
    },
    {
      name: 'The tree of flames',
      upright: 'Twelve flames for the twelve signs of the zodiac: passion that burns and doesn’t burn out.',
      reversed: 'Passion with nowhere to go. It scorches, or it goes out without a word.',
      spots: [{ at: [124, 128, -36], r: [16, 62] }, { at: [102, 202, -41], r: [32, 20] }],
    },
    {
      name: 'The angel',
      upright: 'Raphael, whose name means healing, blesses them both. Love answers to more than two.',
      reversed: 'The blessing still falls, but nobody feels it. You have lost sight of what you share.',
      spots: [{ at: [0, 284, -86], r: [30, 32] }, { at: [0, 214, -70], r: [84, 44] }],
    },
    {
      name: 'The cloud',
      upright: 'Heaven, come down as far as the garden. Something ordinary is being made holy.',
      reversed: 'It has drifted in between. What was clear between you needs saying again.',
      spots: [{ at: [6, 150, -52], r: [58, 30] }, { at: [4, 106, -46], r: [22, 13] }],
    },
    {
      name: 'The red mountain',
      upright: 'The climb ahead. It stands between them now, and they can go up it together.',
      reversed: 'The subject that both of you keep walking round.',
      spots: [{ at: [-10, 14, -400], r: [80, 58] }],
    },
    {
      name: 'The wings',
      upright: 'Red for warm blood, and wide enough to shelter two.',
      reversed: 'Shelter that has begun to feel like shade.',
      spots: [{ at: [-104, 262, -135], r: [44, 62] }, { at: [104, 262, -135], r: [44, 62] }],
    },
    {
      name: 'The sun',
      upright: 'Full daylight. Nothing here is hidden, and nothing needs to be.',
      reversed: 'It shines on everything, also on what you would rather not look at yet.',
      spots: [{ at: [0, 616, -894], r: [330, 330] }],
    },
    {
      name: 'The garden',
      upright: 'Eden, green and unguarded: trust, before anything has tested it.',
      reversed: 'Trust that has been walked on. Grass does come back, if you let it.',
      spots: [{ at: [0, 4, 80], r: [150, 34] }, { at: [0, 0, 190], r: [150, 60] }],
    },
  ],
};
export default notes;
