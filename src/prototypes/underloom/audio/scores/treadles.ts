/**
 * The Treadles: under water. Once a minute a pedal the size of a street goes down, and you feel it more than hear it. Between them, glass lamps
 * rubbed with a wet finger and a hull that bends. When the Treadler has been asked to stop there is no more thud, and somebody goes for a walk.
 */
import { ALWAYS, tune, type Piece } from '../score.ts';

export const treadles: Piece = {
  do: 38,
  gain: 1.08,
  fierce: 1.15,
  wet: 0.5,
  pulse: 0.9,
  beds: (m) => ({ 'bed.treadles': 1, 'bed.live': m.has('#treadler') ? 0.5 : 0 }),
  layers: [
    {
      on: [60, 110],
      off: [40, 100],
      swell: 9,
      lines: [
        function* (m) {
          const lamps = [24, 27, 31, 34, 29, 36];
          let i = 0;
          for (;;) {
            i = (i + m.pick([1, 2, 5])) % 6;
            m.note('bowl', lamps[i] + (m.has('#treadler') && lamps[i] === 27 ? 1 : 0), { gain: m.between(0.6, 0.9), pan: m.between(-0.6, 0.6) });
            if (m.chance(0.3)) m.note('bowl', lamps[i] + 7, { gain: 0.35, after: m.between(1.2, 2), pan: m.between(-0.6, 0.6) });
            yield m.between(4.5, 9);
          }
        },
      ],
    },
    {
      on: [50, 90],
      off: [60, 150],
      swell: 9,
      lines: [
        function* (m) {
          for (;;) {
            m.note('hull', m.pick([0, 5, 7, -2, 12]), { gain: 0.9, pan: m.between(-0.5, 0.5) });
            yield m.between(7, 15);
          }
        },
      ],
    },
    {
      ...ALWAYS,
      hunted: 1,
      lines: [
        function* (m) {
          yield 21;
          for (;;) {
            if (!m.has('#treadler')) m.note('thump', 0, { gain: 1.3 });
            yield 60;
          }
        },
        function* (m) {
          const walk = [0, 7, 12, 7, 4, 7, 9, 7];
          for (let i = 0; ; i++) {
            const out = Math.floor(i / 32) % 4 > 1;
            if (m.has('#treadler') && out) m.note('cord', walk[i % 8] + 12, { gain: i % 2 ? 0.4 : 0.6, pan: i % 2 ? 0.25 : -0.25 });
            if (m.has('#treadler') && m.chance(0.12)) m.note('drip', m.pick([36, 40, 43, 48]), { gain: 0.6, pan: m.between(-0.8, 0.8) });
            yield 0.9;
          }
        },
      ],
    },
    { ...ALWAYS, lines: [tune('hull', 4, 2.6, [90, 180], { gain: 0.9, up8: 12 })] },
  ],
  hunted: [
    function* (m) {
      // Seven, because you keep expecting eight.
      const line = [0, -1, 0, 3, -1, 0, -1, 1, -1, 0, 3, -1, 6, -1];
      for (let i = 0; ; i++) {
        const k = line[i % 14];
        if (k >= 0 || i % 7 === 0) m.note('gulp', Math.max(0, k), { gain: i % 7 ? 0.7 : 1 });
        if (i % 7 === 0 || i % 7 === 4) m.note('sub', -2, { gain: 0.6 });
        yield 0.29 - 0.05 * m.hunt;
      }
    },
    function* (m) {
      for (;;) {
        m.note('hull', m.pick([13, 18, 12]), { gain: 0.6, pan: m.between(-0.7, 0.7) });
        yield m.between(3, 6);
      }
    },
  ],
};
