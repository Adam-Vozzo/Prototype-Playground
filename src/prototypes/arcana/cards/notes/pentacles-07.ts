import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'There are fresh holes in the earth, and no seeds.',
  notes: [
    {
      name: 'The seventh coin',
      upright: 'One has come off already. That’s his wage, and the rest can stay on and ripen.',
      reversed: 'Picked too early, because he couldn’t bear to wait.',
      spots: [{ at: [0, 0, 1], r: 19, on: 'c6' }],
    },
    {
      name: 'Six coins on the vine',
      upright: 'They ripen at the speed of fruit. Staring won’t hurry them, but do enjoy the view.',
      reversed: 'He’s counting them again. There are six, and there were six at breakfast.',
      spots: [{ at: [0, 0, 1], r: 19.5, on: 'c1' }, { at: [0, 0, 1], r: 19.5, on: 'c0' }, { at: [0, 0, 1], r: 19.5, on: 'c2' }, { at: [0, 0, 1], r: 19.5, on: 'c3' }, { at: [0, 0, 1], r: 19.5, on: 'c4' }, { at: [0, 0, 1], r: 19.5, on: 'c5' }],
    },
    {
      name: 'His long look',
      upright: 'Waite thought you could tell where his heart was: in that bush, with everything he has.',
      reversed: 'He’s thinking of another patch, the one that he never got round to planting.',
      spots: [{ at: [1, 11, 6], r: [9, 10], on: 'm.face' }],
    },
    {
      name: 'His folded hands',
      upright: 'Resting on the handle, doing nothing. Stopping to look is gardening too.',
      reversed: 'They itch to dig it all up and check. Keep them right there.',
      spots: [{ at: [0, -4, -3], r: [9, 8], on: 'm.handL.s' }],
    },
    {
      name: 'The hoe',
      upright: 'It has done its work, and now it’s holding him up. A good tool can do both.',
      reversed: 'He leans on it more every week. You can’t fix that with a sharper blade.',
      spots: [{ at: [0, 120, 3], r: [6, 40], on: 'hoe' }, { at: [0, 48, 3], r: [6, 40], on: 'hoe' }],
    },
    {
      name: 'His work clothes',
      upright: 'Dressed to get dirty, and he did. Nothing on that vine grew by wishing.',
      reversed: 'He put these on for a single season. Ask him when that was.',
      spots: [{ at: [44, 176, 50], r: [32, 40] }, { at: [-10, 226, 84], r: [26, 24] }, { at: [54, 224, 105], r: [22, 24] }, { at: [6, 84, 10], r: [15, 48] }, { at: [62, 90, 22], r: [13, 52] }],
    },
    {
      name: 'The creeping shoot',
      upright: 'One long shoot has set off by itself, away from the heap. Let it try.',
      reversed: 'This is where the strength is going. It’s charming, and it won’t ever fruit.',
      spots: [{ at: [-27, 36, 120], r: [26, 10] }, { at: [-74, 36, 124], r: [28, 11] }, { at: [18, 36, 128], r: [24, 10] }, { at: [58, 35, 164], r: [28, 11] }],
    },
    {
      name: 'The vine leaves',
      upright: 'Far more leaf than fruit. That’s quite usual, and it’s what pruning knives are for.',
      reversed: 'So green, and it has lived off your watering for years without a word.',
      spots: [
        { at: [-57, 190, -12], r: [36, 26] }, { at: [-62, 226, -20], r: [54, 26] }, { at: [-66, 80, 20], r: [46, 52] }, { at: [-78, 140, 10], r: [40, 60] }, { at: [-20, 72, 14], r: [24, 44] },
        { at: [-44, 44, 60], r: [28, 14] }, { at: [14, 42, 62], r: [14, 14] }, { at: [78, 42, 66], r: [18, 15] },
      ],
    },
    {
      name: 'The blue leaves',
      upright: 'Something else is coming up behind him, and he hasn’t noticed it yet.',
      reversed: 'The plan you dropped is doing rather well without you.',
      spots: [{ at: [104, 48, -30], r: [27, 20] }, { at: [50, 45, -45], r: [20, 9] }],
    },
    {
      name: 'The purple hills',
      upright: 'Other people’s fields. From here they always look easier to dig.',
      reversed: 'There may be better soil over there. You’d have to leave this patch to find out.',
      spots: [{ at: [106, -46, -692], r: [30, 14] }, { at: [176, -56, -655], r: [70, 18] }],
    },
    {
      name: 'The red earth',
      upright: 'Dug, dunged and dug again. The slow half of all this is out of sight.',
      reversed: 'Some ground says no, very politely, every single year. You may believe it.',
      spots: [{ at: [0, 29, 190], r: [80, 36] }, { at: [0, 29, 100], r: [100, 20] }],
    },
    {
      name: 'The plain sky',
      upright: 'No storm, no drought. All that’s missing is time.',
      reversed: 'He keeps glancing up, as if the trouble were rain.',
      spots: [{ at: [-0.07, 0.25, -0.96], r: [0.2, 0.2], on: 'sky' }, { at: [0.17, 0.12, -0.97], r: [0.1, 0.34], on: 'sky' }],
    },
  ],
};
export default notes;
