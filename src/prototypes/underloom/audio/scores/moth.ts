/**
 * Moth Hollow: buttons that light up. One calls from the left with two or three notes; a while later something on the right gives them back, and it is
 * not quite an echo. Wings in the dark, low. When you're hunted there is a lamp, humming, and somebody walking towards you at a civil pace.
 */
import { ALWAYS, tune, type Piece } from '../score.ts';

const LIGHTS = [12, 14, 15, 19, 20, 24, 26, 27];

export const moth: Piece = {
  do: 48,
  gain: 1.9,
  fierce: 0.62,
  wet: 0.14,
  pulse: 0.62,
  beds: (m) => ({ 'bed.moth': 1, 'bed.live': m.has('#tinea') ? 1 : 0 }),
  layers: [
    {
      on: [50, 100],
      off: [40, 100],
      lines: [
        function* (m) {
          for (;;) {
            const n = m.pick([2, 3, 3, 4]),
              call = Array.from({ length: n }, () => m.pick(LIGHTS)),
              gap = m.pick([0.31, 0.62, 0.62]),
              side = m.pick([-0.85, 0.85]);
            call.forEach((k, i) => m.note('button', k, { gain: 0.8, pan: side, after: i * gap }));
            yield n * gap + m.between(1.3, 2.4);
            // The answer, further off, and one of its notes is somebody else's.
            const wrong = Math.floor(m.rand() * n);
            call.forEach((k, i) => m.note('button', i === wrong ? k + m.pick([-1, 1, 2]) : k, { gain: 0.42, pan: -side, after: i * gap * 1.06 }));
            yield n * gap + m.between(4, 10);
          }
        },
      ],
    },
    {
      on: [50, 90],
      off: [50, 140],
      swell: 9,
      lines: [
        function* (m) {
          for (;;) {
            const n = m.between(4, 8),
              pan = m.between(-0.7, 0.7);
            m.note('wing', m.pick([-12, -9, -5, -14]), { gain: 0.9, dur: n, up: n * 0.5, down: n * 0.45, pan });
            if (m.chance(0.35)) m.note('wing', m.pick([-2, 3]), { gain: 0.5, dur: n * 0.6, after: n * 0.3, pan: -pan });
            yield n + m.between(1, 7);
          }
        },
      ],
    },
    { ...ALWAYS, lines: [tune('button', 2, 0.93, [80, 170], { gain: 0.7, up8: 12 })] },
    {
      ...ALWAYS,
      lines: [
        function* (m) {
          // Grown wings, and light on them.
          for (;;) {
            if (m.has('#tinea')) {
              const from = m.pick([12, 16, 19]);
              for (const [i, k] of [0, 4, 7, 12, 7, 4].entries()) m.note('gilt', from + k, { gain: 0.4 - i * 0.03, after: i * 0.13, pan: -0.6 + i * 0.24 });
            }
            yield m.between(6, 15);
          }
        },
      ],
    },
  ],
  hunted: [
    function* (m) {
      // Left, right. It is in no hurry, but it is a little less in no hurry each time you look.
      for (let i = 0; ; i++) {
        m.note('shoe', i % 2 ? 10 : 7, { gain: 1.5, pan: i % 2 ? 0.25 : -0.25 });
        if (i % 4 === 0) m.note('drum', -12, { gain: 0.7 });
        yield 0.62 - 0.24 * m.hunt;
      }
    },
    function* (m) {
      for (;;) {
        m.note('lantern', 0, { gain: 0.4, dur: 5, up: 1.2, down: 1.6 });
        m.note('lantern', 6, { gain: 0.28, dur: 5, up: 1.8, down: 1.6, after: 0.8 });
        yield 4.4;
      }
    },
    function* (m) {
      const rise = [0, 1, 3, 6, 7, 6, 3, 1];
      for (let i = 0; ; i++) {
        m.note('button', rise[i % 8], { gain: 0.5, pan: Math.sin(i) * 0.6 });
        yield (0.62 - 0.24 * m.hunt) / 2;
      }
    },
  ],
};
