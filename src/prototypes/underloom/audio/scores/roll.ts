/**
 * The Roll: the good room, kept for visitors. A piano nobody opens, and gilt. Every note comes back half a second late from between the folds, so that
 * nothing you hear is quite what was played. Nothing here hunts and nothing here says so. When the truth is out, the echo arrives on time: it was a second
 * hand on the same keys.
 */
import { ALWAYS, TUNE, RHYTHM, type Mind, type Piece } from '../score.ts';

const B = 0.66;
/** Played, and played again by the cloth. */
function twice(m: Mind, inst: string, k: number, gain: number, after = 0) {
  const honest = m.has('#truth');
  m.note(inst, k, { gain, after, pan: -0.35 });
  m.note(inst, honest ? k + 12 : k, { gain: gain * (honest ? 0.4 : 0.55), after: after + (honest ? 0 : 0.5), pan: 0.55 });
}
const WALTZ = [
  [0, 16, 19],
  [-3, 16, 19],
  [2, 14, 21],
  [-5, 14, 17],
  [0, 16, 21],
  [5, 14, 17],
  [-5, 11, 17],
  [0, 12, 16],
];

export const roll: Piece = {
  do: 45,
  gain: 2.0,
  wet: 0.2,
  pulse: B,
  beds: (m) => ({ 'bed.roll': 1, 'bed.hum': m.has('#truth') ? 0.9 : 0 }),
  layers: [
    {
      on: [50, 90],
      off: [40, 100],
      lines: [
        function* (m) {
          // It starts a waltz, and thinks better of it.
          for (;;) {
            const from = m.pick([0, 0, 4]),
              n = m.pick([3, 4, 4, 8]);
            for (let i = 0; i < n; i++) {
              const [bass, mid, top] = WALTZ[(from + i) % 8],
                slow = i === n - 1 ? 1.15 : 1;
              twice(m, 'piano', bass, 0.8);
              yield B * slow;
              m.note('piano', mid, { gain: 0.42, pan: -0.2 });
              m.note('piano', top, { gain: 0.4, pan: -0.1 });
              yield B * slow;
              if (i < n - 1) m.note('piano', mid, { gain: 0.34, pan: -0.2 });
              yield B * slow;
            }
            yield m.between(5, 14);
          }
        },
      ],
    },
    {
      on: [40, 80],
      off: [50, 130],
      lines: [
        function* (m) {
          const shelf = [24, 28, 31, 33, 36, 40];
          for (;;) {
            const n = m.pick([1, 2, 3, 5]);
            let at = Math.floor(m.rand() * 6);
            for (let i = 0; i < n; i++) {
              twice(m, 'gilt', shelf[at], 0.95 - i * 0.07, i * B);
              at = Math.max(0, Math.min(5, at + m.pick([-1, -1, 1])));
            }
            yield n * B + m.between(4, 10);
          }
        },
        function* (m) {
          for (;;) {
            const n = m.between(6, 10);
            yield m.between(9, 22);
            m.note('cello', m.pick([0, 7, 9, 4]), { gain: 0.5, dur: n, up: 2.4, down: 3.6, pan: 0.1 });
            yield n;
          }
        },
      ],
    },
    {
      ...ALWAYS,
      lines: [
        function* (m) {
          yield m.between(25, 60);
          for (;;) {
            for (let i = 0; i < 6; i++) {
              if (i !== 2) twice(m, 'piano', TUNE[i], 0.75);
              yield RHYTHM[i] * B * 1.5;
            }
            yield m.between(80, 170);
          }
        },
      ],
    },
  ],
};
