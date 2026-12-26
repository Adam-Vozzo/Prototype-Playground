/**
 * The Drifts: something enormous asleep under the fleece, breathing in fifths, and now and then a note on a piano that has a blanket over it. Nothing
 * here ever tells you that you are hunted: snow doesn't. When the Carder stops the wind stops too, and the notes come closer together.
 */
import { ALWAYS, tune, type Piece } from '../score.ts';

const HIGH = [12, 14, 16, 19, 21, 24];

export const drifts: Piece = {
  do: 55,
  gain: 1.25,
  wet: 0.18,
  beds: (m) => ({ 'bed.still': m.has('#carder') ? 1 : 0, 'bed.live': m.has('#carder') ? 0.35 : 0, 'bed.drifts': m.has('#carder') ? 0 : 1 }),
  layers: [
    {
      on: [70, 130],
      off: [50, 120],
      swell: 10,
      lines: [
        function* (m) {
          for (;;) {
            // In.
            const warm = m.has('#carder'),
              n = m.between(5.5, 7.5);
            m.note('lungs', -12, { gain: 0.9, dur: n, up: n * 0.7, down: n * 0.3 });
            m.note('lungs', -5, { gain: 0.7, dur: n, up: n * 0.75, down: n * 0.25, pan: -0.4 });
            if (warm) m.note('lungs', 4, { gain: 0.5, dur: n, up: n * 0.8, down: n * 0.2, pan: 0.4 });
            yield n + 0.5;
            // And out, a step lower, longer.
            const o = n * 1.35;
            m.note('lungs', -14, { gain: 0.85, dur: o, up: 0.8, down: o * 0.8 });
            m.note('lungs', -7, { gain: 0.6, dur: o, up: 1, down: o * 0.8, pan: 0.4 });
            if (warm) m.note('lungs', 2, { gain: 0.45, dur: o, up: 1, down: o * 0.8, pan: -0.4 });
            yield o + m.between(1.5, 5);
          }
        },
      ],
    },
    {
      on: [45, 90],
      off: [40, 130],
      lines: [
        function* (m) {
          let at = 2;
          for (;;) {
            const near = m.has('#carder');
            at = Math.max(0, Math.min(5, at + m.pick([-2, -1, 1, 1, 2])));
            m.note('felt', HIGH[at], { gain: m.between(0.55, 0.9), pan: m.between(-0.5, 0.5) });
            if (m.chance(near ? 0.6 : 0.3)) m.note('felt', HIGH[Math.max(0, at - 2)], { gain: 0.45, after: near ? 0.75 : 1.4, pan: m.between(-0.5, 0.5) });
            yield near ? m.between(2.2, 4.5) : m.between(4.5, 10);
          }
        },
      ],
    },
    { ...ALWAYS, lines: [tune('felt', 1, 1.6, [80, 170], { gain: 0.85 })] },
  ],
};
