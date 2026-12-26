/**
 * The Dye Works: valves. One lets go of a note and, further along the pipe, another answers a fifth above, both running out of steam. Every forty
 * seconds or so the colour changes, and the third with it: red is close and hot, blue is hollow, yellow is a grin. With Murrey out of the vat the
 * valves are half asleep and it drips in the major.
 */
import { ALWAYS, tune, type Mind, type Piece } from '../score.ts';

const HUE = [
  [0, 7, 1, 8, 12],
  [0, 7, 10, 3, 14],
  [0, 7, 4, 11, 14],
];
const hue = (m: Mind) => (m.has('#dyer') ? [0, 7, 4, 9, 14] : HUE[Math.floor(m.t / 41) % 3]);
const U = 0.46;

export const dye: Piece = {
  do: 43,
  gain: 0.82,
  fierce: 1.45,
  wet: 0.4,
  pulse: U,
  beds: (m) => ({ 'bed.dye': m.has('#dyer') ? 0.8 : 1, 'bed.live': m.has('#dyer') ? 0.5 : 0 }),
  layers: [
    {
      on: [60, 110],
      off: [30, 80],
      lines: [
        function* (m) {
          for (;;) {
            const h = hue(m),
              side = m.pick([-0.7, 0.7]),
              soft = m.has('#dyer') ? 0.75 : 1;
            m.note('valve', h[0], { gain: 0.95 * soft, pan: side });
            yield U * m.pick([2, 3, 3]);
            m.note('valve', h[1], { gain: 0.8 * soft, pan: -side });
            if (m.chance(0.45)) m.note('valve', h[m.pick([2, 3])] + 12, { gain: 0.45 * soft, after: U * 3, pan: side * 0.4 });
            yield U * m.pick([9, 12, 15]);
          }
        },
      ],
    },
    {
      on: [45, 90],
      off: [45, 120],
      lines: [
        function* (m) {
          // The boil, in a slow six.
          for (let i = 0; ; i++) {
            const h = hue(m),
              p = i % 6;
            if (p === 0) m.note('kettle', h[0] + 12, { gain: 0.6, pan: -0.3 });
            if (p === 3) m.note('kettle', h[1] + 12, { gain: 0.45, pan: 0.3 });
            if (p !== 0 && m.chance(0.72)) m.note('bubble', h[(i * 2) % 5] + 24, { gain: p === 3 ? 0.85 : 0.6, pan: m.between(-0.8, 0.8), after: m.between(0, 0.05) });
            yield U;
          }
        },
      ],
    },
    { ...ALWAYS, lines: [tune('valve', 0, 1.38, [75, 150], { gain: 0.75 })] },
    {
      ...ALWAYS,
      lines: [
        function* (m) {
          for (;;) {
            if (m.has('#dyer')) m.note('drip', m.pick([24, 28, 31, 33, 36]), { gain: 1, pan: m.between(-0.8, 0.8) });
            yield m.between(1.2, 4);
          }
        },
      ],
    },
  ],
  hunted: [
    function* (m) {
      // Pressure: three and three and two, and the pan creeping up a semitone a bar until it has to let go.
      for (let i = 0; ; i++) {
        const p = i % 8,
          bar = Math.floor(i / 8) % 6;
        if (p === 0 || p === 3 || p === 6) m.note('drum', p ? 5 : 0, { gain: p ? 0.6 : 0.85 });
        m.note('hiss', 0, { gain: p === 0 || p === 3 || p === 6 ? 0.8 : 0.35, pan: p % 2 ? 0.6 : -0.6 });
        if (p === 0) m.note('kettle', 12 + bar, { gain: 0.8 });
        if (p === 0 && bar === 5) m.note('valve', 24, { gain: 0.9 });
        yield 0.21 - 0.03 * m.hunt;
      }
    },
  ],
};
