import type { CardNotes } from '../../contracts';

const notes: CardNotes = {
  whisper: 'Their footprints go up to the wall, and stop.',
  notes: [
    {
      name: 'The bell at his neck',
      upright: 'Lepers once carried a bell, so that people could step aside. Somebody could step closer.',
      reversed: 'It used to mean “keep away”. Tonight it tells a friend where to find you.',
      spots: [{ at: [-1.2, -9.6, 3], r: [6, 7], on: 'bell' }],
    },
    {
      name: 'His bandaged head',
      upright: 'He’s hurt, and somebody tied this on for him. There has been one kind pair of hands.',
      reversed: 'It’s healing under there. You can stop checking.',
      spots: [{ at: [-4, 10, 3], r: [10, 11], on: 'm.face' }],
    },
    {
      name: 'Her bent head',
      upright: 'She sees the next step and nothing else. It’s how people get through, and how they miss things.',
      reversed: 'Head down got you through the worst of it. It also took you straight past the door.',
      spots: [{ at: [-0.5, 10, 5], r: [8, 11], on: 'w.face' }],
    },
    {
      name: 'The bare feet',
      upright: 'Three bare feet in the snow, and one boot between them. This is need, and there’s no lesson in it.',
      reversed: 'First shoes, then soup, then plans. Let people help you in that order.',
      spots: [{ at: [-3, 1, 5], r: [11, 9], on: 'm.footL.s' }, { at: [-3, 0, 2], r: [12, 7], on: 'w.footR.s' }, { at: [-3, 0, 3], r: [9, 8], on: 'w.footL.s' }, { at: [-4, -1, 0], r: [12, 10], on: 'boot' }],
    },
    {
      name: 'Light on the snow',
      upright: 'Gold has fallen right under their feet, and neither of them has seen it.',
      reversed: 'Stand in it for a minute. Nobody is going to charge you for it.',
      spots: [{ at: [50, 12.8, 38], r: [20, 9], on: 'b0.light' }, { at: [0, 12.8, 20], r: [72, 20], on: 'b0.light' }, { at: [0, 12.8, 20], r: [72, 20], on: 'b1.light' }],
    },
    {
      name: 'The man on crutches',
      upright: 'Two bits of wood do what his leg won’t. He has stopped being proud about it, and he’s moving.',
      reversed: 'Lean on them, and on people, for as long as it takes. Then a week longer.',
      spots: [{ at: [-1, 74, 2], r: [13, 20], on: 'crutchR' }, { at: [0, 30, 2], r: [12, 28], on: 'crutchR' }, { at: [0, 66, 2], r: [11, 28], on: 'crutchL' }, { at: [0, 25, 2], r: [10, 24], on: 'crutchL' }, { at: [-3, -12, 5], r: [15, 21], on: 'smock.cloth' }],
    },
    {
      name: 'Her shawl and skirts',
      upright: 'More holes than wool, and she has pulled it tight. Making do takes strength as well.',
      reversed: 'It’s still full of holes, but it has begun to dry.',
      spots: [{ at: [-10, -32, 8], r: [18, 24], on: 'shawl.cloth' }, { at: [-13, -58, 8], r: [18, 17], on: 'shawl.cloth' }, { at: [-3, -10, 8], r: [14, 14], on: 'shawl.cloth' }, { at: [-6, -20, 4], r: [17, 18], on: 'green.cloth' }],
    },
    {
      name: 'The step between them',
      upright: 'She walks ahead, he falls behind. Trouble makes people lonely, even two at a time.',
      reversed: 'Whoever was out here with you knows what it was like. Go in together.',
      spots: [{ at: [-5, 108, 10], r: [15, 34] }],
    },
    {
      name: 'The church window',
      upright: 'Five gold coins in coloured glass. The warmth behind them is real, and a few steps away.',
      reversed: 'It shines just as it did last night. What’s new is that you’ve stopped under it.',
      spots: [{ at: [0, 52, 0], r: [35, 60], on: 'b0.window.glass' }, { at: [0, 52, 0], r: [35, 60], on: 'b1.window.glass' }],
    },
    {
      name: 'The dark wall',
      upright: 'No door anywhere on this side. When you’re cold, every building looks like this.',
      reversed: 'There’s a door after all, round the corner, and it isn’t locked.',
      spots: [
        { at: [100, 120, -92], r: [36, 72] }, { at: [-100, 130, -92], r: [40, 80] }, { at: [98, 340, -92], r: [40, 130], on: 'b0.wall' }, { at: [-98, 340, -92], r: [40, 130], on: 'b0.wall' }, { at: [0, 130, -92], r: [80, 60], on: 'b0.wall' },
        { at: [0, 130, -92], r: [140, 80], on: 'b1.wall' }, { at: [98, 340, -92], r: [40, 130], on: 'b1.wall' }, { at: [-98, 340, -92], r: [50, 130], on: 'b1.wall' },
      ],
    },
    {
      name: 'The snow',
      upright: 'Weather isn’t personal, though it feels that way when you’re the one out in it.',
      reversed: 'It’s easing off. You can hear your own steps again.',
      spots: [{ at: [0, 12.5, 135], r: [105, 44] }, { at: [-95, 14, 30], r: [40, 34] }, { at: [95, 14, 30], r: [40, 34] }],
    },
  ],
};
export default notes;
