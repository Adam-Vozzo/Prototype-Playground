import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'The jaws are shut. Something is still growling.',
  notes: [
    {
      name: 'The open jaws',
      upright: 'All those teeth, and it licks her hand instead. That is strength as well.',
      reversed: 'The thing you nearly said is still in there, behind the teeth.',
      spots: [{ at: [-49, 152, 31], r: [12, 9] }, { at: [-60, 158, 30], r: [11, 9] }],
    },
    {
      name: 'Her bare hands',
      upright: 'No whip and no gloves. It lets her, because she isn’t afraid and she isn’t in a hurry.',
      reversed: 'Holding a mouth shut is tiring work, and most of the time the mouth is your own.',
      spots: [{ at: [1, -6, 2.4], r: [8, 6], on: 'w.handL.s' }, { at: [0.5, -3, 5], r: [6, 6], on: 'w.handR.s' }],
    },
    {
      name: 'Her calm face',
      upright: 'Eyes lowered, almost smiling. She has met this animal before, in herself.',
      reversed: 'Nobody could tell from that face what this is costing. You could tell one person.',
      spots: [{ at: [-42, 230, -5], r: [18, 19] }],
    },
    {
      name: 'The sign of infinity',
      upright: 'The Magician has one too, and makes things with it. She uses hers to be patient.',
      reversed: 'A quarrel without an end to it. You have it with yourself, at four in the morning.',
      spots: [{ at: [-70, 270, 3], r: [25, 19] }],
    },
    {
      name: 'The crown of leaves',
      upright: 'Leaves and small red flowers, still growing. Gentle things are tougher than they look.',
      reversed: 'Flowers in your hair, and claw marks up both arms. You needn’t look so composed.',
      spots: [{ at: [-56, 249, -3], r: [24, 14] }],
    },
    {
      name: 'The chain of roses',
      upright: 'It runs from her waist to the lion’s neck. A chain like this holds because both want it.',
      reversed: 'Sweetness, used as a lead. It frays if you only smile when you want something.',
      spots: [{ at: [24, 203, -3], r: [22, 24] }, { at: [18, 165, -4], r: [17, 24] }, { at: [-23, 188, 6], r: [20, 11] }],
    },
    {
      name: 'The tail',
      upright: 'Tucked between its legs. So the big beast was the frightened one all along.',
      reversed: 'You make yourself small as well, and then you call it being reasonable.',
      spots: [{ at: [43, 52, 16], r: [22, 12] }],
    },
    {
      name: 'The red lion',
      upright: 'Anger, hunger, fear: strong animals, all of them. You needn’t get rid of any.',
      reversed: 'Shut in, it paces. Let it say what it wants while it’s still asking politely.',
      spots: [{ at: [-3, 110, 46], r: [42, 52] }, { at: [64, 105, 36], r: [48, 38] }, { at: [-35, 155, 33], r: [26, 18] }, { at: [-15, 45, 30], r: [42, 18] }, { at: [80, 52, 25], r: [30, 26] }],
    },
    {
      name: 'The white gown',
      upright: 'White, right beside a wild animal, and there isn’t a mark on it.',
      reversed: 'You’ve kept it spotless by never coming near the thing. It would wash.',
      spots: [{ at: [-45, 65, -10], r: [32, 42] }, { at: [-48, 205, -20], r: [28, 24] }, { at: [-5, 200, 10], r: [28, 34] }, { at: [32, 140, -22], r: [22, 44] }, { at: [-20, 175, 0], r: [40, 30] }],
    },
    {
      name: 'The blue mountain',
      upright: 'Big, and in no hurry to prove it. Real strength tends to keep its voice down.',
      reversed: 'You’ve stared at it from here so long that it has grown. Go and put a hand on it.',
      spots: [{ at: [2, 86, 0], r: [32, 24], on: 'mount' }, { at: [285, -100, -690], r: [130, 46] }],
    },
    {
      name: 'The green country',
      upright: 'Good, quiet land. None of it was won by force, and look how it grew.',
      reversed: 'There’s grass, and nobody needs you for an hour. Lie down before you fall down.',
      spots: [{ at: [2, 20, 165], r: [120, 44] }, { at: [0, 28, 90], r: [140, 20] }, { at: [-110, 30, -130], r: [50, 28] }, { at: [110, 30, -60], r: [40, 24] }, { at: [0, 20, -180], r: [600, 42] }, { at: [0, 25, 60], r: [420, 34] }],
    },
    {
      name: 'The clear sky',
      upright: 'No thunder and no audience. Most courage happens on a day like this.',
      reversed: 'Fair weather outside, and quite another kind in you. It’s allowed to show.',
      spots: [{ at: [0.11, 0.23, -0.96], r: [0.08, 0.06], on: 'sky' }, { at: [-98, 512, -411], r: [90, 34] }, { at: [0, 0.4, -0.91], r: [0.24, 0.14], on: 'sky' }, { at: [0.06, 0.16, -0.98], r: [0.22, 0.2], on: 'sky' }, { at: [0, 0.3, -0.95], r: [1.5, 0.5], on: 'sky' }],
    },
  ],
};
export default notes;
