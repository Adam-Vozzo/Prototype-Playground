/**
 * The Harness: one string, held. That is all there is for most of it, and it changes only as a bow has to turn round. Handbells, a long way up.
 * When the Provost has let go, people sing: slowly, in four parts, the first voices in the game that are not frightened.
 */
import { ALWAYS, tune, type Piece } from '../score.ts';

const HYMN = [
  [-24, -12, -5, 4],
  [-19, -12, -3, 5],
  [-22, -10, -3, 5],
  [-17, -10, -5, 2],
  [-27, -12, -8, 4],
  [-31, -15, -8, 0],
  [-22, -10, -5, 2],
  [-24, -12, -8, 0],
];

export const harness: Piece = {
  do: 67,
  gain: 1.0,
  fierce: 1.1,
  wet: 0.55,
  beds: () => ({ 'bed.harness': 1 }),
  layers: [
    {
      on: [80, 150],
      off: [25, 70],
      swell: 10,
      hunted: 0,
      lines: [
        function* (m) {
          for (let i = 0; ; i++) {
            const n = m.between(9, 16),
              oct = i % 5 === 3 ? -12 : 0;
            m.note('string', oct, { gain: 0.85, dur: n, up: 3, down: 2.4 });
            if (i % 4 === 2) m.note('string', oct - 12, { gain: 0.5, dur: n * 0.7, up: 4, down: 4, after: n * 0.2, pan: 0.3 });
            yield n - 1.1;
          }
        },
      ],
    },
    {
      on: [40, 80],
      off: [60, 140],
      lines: [
        function* (m) {
          for (;;) {
            const n = m.pick([1, 2, 2, 3]);
            for (let i = 0; i < n; i++) m.note('glove', m.pick([0, 2, 7, 9, -5, 12]), { gain: 0.6 - i * 0.12, after: i * m.between(0.7, 1.3), pan: m.between(-0.6, 0.6) });
            yield m.between(6, 14);
          }
        },
        function* (m) {
          for (;;) {
            m.note('thin', m.pick([12, 14, 19, 7]), { gain: 0.4, pan: m.between(-0.9, 0.9) });
            yield m.between(5, 17);
          }
        },
      ],
    },
    {
      on: [70, 100],
      off: [30, 80],
      hunted: 0.15,
      lines: [
        function* (m) {
          for (let i = 0; ; i++) {
            const n = i % 4 === 3 ? 7.5 : 5.4;
            if (m.has('#provost')) for (const [v, k] of HYMN[i % 8].entries()) m.note(v === 3 && i % 8 > 3 ? 'open' : 'hymn', k, { gain: 0.36, dur: n + 0.7, up: 0.9, down: 1.3, pan: [-0.2, 0.35, -0.45, 0.1][v], after: v * 0.05 });
            yield n;
          }
        },
      ],
    },
    { ...ALWAYS, lines: [tune('glove', 5, 1.5, [80, 170], { gain: 0.6 })] },
  ],
  hunted: [
    function* (m) {
      // The string goes up. It has a long way to go, and then it is suddenly back at the bottom.
      for (let i = 0; ; i++) {
        const k = i % 9;
        m.note('string', -12 + k, { gain: 1, dur: 1.9, up: 0.12, down: 0.35 });
        m.note('string', -11 + k, { gain: 0.45, dur: 1.9, up: 0.3, down: 0.35, pan: 0.4 });
        yield 1.68;
      }
    },
    function* (m) {
      // A peal, out of order.
      const row = [12, 11, 7, 6, 4, 0];
      for (let i = 0; ; i++) {
        const k = i % 6;
        m.note('glove', row[(k * (Math.floor(i / 6) % 2 ? 5 : 1)) % 6], { gain: k ? 0.5 : 0.8, pan: k % 2 ? 0.5 : -0.5 });
        if (k === 0 || k === 3) m.note('drum', -31, { gain: 0.7 });
        yield 0.28;
      }
    },
  ],
};
