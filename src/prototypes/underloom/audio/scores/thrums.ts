/**
 * The Thrums: ends of rope, each swinging in its own time. Long ones slow and low, short ones quick and high, as ropes do; they fall in step about
 * once a minute and out again at once. After Wray is caught the thread in the walls is alive; after the pattern moves on by a row the great bob
 * has started, once every eight seconds.
 */
import { ALWAYS, tune, type Line, type Piece } from '../score.ts';

/** Sounds at each end of its swing, on that side. */
const swing =
  (inst: string, notes: number[], period: number, gain: number, wide: number): Line =>
  function* (m) {
    let side = 1,
      i = 0,
      push = 1;
    yield m.between(0, period);
    for (;;) {
      if (push > 0.28) m.note(inst, notes[i++ % notes.length], { gain: gain * push, pan: side * wide });
      side = -side;
      // It dies down, and somebody goes past.
      push *= 0.94;
      if (push < 0.14) push = 1;
      yield period * m.between(0.985, 1.015);
    }
  };
const FIVE = [1, 0, 0.55, 0.8, 0];

export const thrums: Piece = {
  do: 50,
  gain: 1.55,
  wet: 0.4,
  pulse: 0.31,
  beds: (m) => ({ 'bed.thrums': 1, 'bed.live': m.has('#caught') ? 0.6 : 0 }),
  layers: [
    { on: [60, 110], off: [35, 90], lines: [swing('rope', [-12, -12, -5, -12, -14, -5], 5.23, 0.9, 0.7), swing('cord', [-5, 0, -2, 0], 3.89, 0.8, 0.5), swing('cord', [3, 0, 5], 2.93, 0.62, 0.6)] },
    {
      on: [40, 80],
      off: [60, 150],
      lines: [
        swing('cord', [7, 10, 7, 5, 3], 2.21, 0.5, 0.8),
        function* (m) {
          // Water finds its way down, a step at a time.
          const down = [24, 22, 19, 17, 15, 12, 10, 7];
          for (;;) {
            let i = Math.floor(m.between(0, 3));
            const pan = m.between(-0.7, 0.7);
            for (let gap = m.between(0.5, 0.9); i < down.length; i += m.chance(0.3) ? 2 : 1, gap *= 1.12) {
              m.note('drip', down[i], { gain: 0.7, pan });
              yield gap;
            }
            yield m.between(7, 16);
          }
        },
      ],
    },
    { ...ALWAYS, lines: [tune('cord', 3, 1.15, [80, 160], { gain: 0.95 })] },
    {
      ...ALWAYS,
      lines: [
        function* (m) {
          for (;;) {
            if (m.has('#row')) m.note('bob', -24, { gain: 0.5 });
            yield 8;
          }
        },
        function* (m) {
          for (;;) {
            if (m.has('#caught')) m.note('harmonic', m.pick([12, 16, 19, 21, 24]), { gain: 0.55, pan: m.between(-0.8, 0.8) });
            yield m.between(3, 9);
          }
        },
      ],
    },
  ],
  hunted: [
    function* (m) {
      for (let i = 0; ; i++) {
        const v = FIVE[i % 5];
        if (v) m.note(i % 5 ? 'tap' : 'drum', i % 5 ? -10 : -12, { gain: v * 0.8, pan: i % 2 ? 0.2 : -0.2 });
        yield 0.31 - 0.05 * m.hunt;
      }
    },
    function* (m) {
      const line = [-12, -12, -9, -12, -7, -12, -14, -11];
      for (let i = 0; ; i++) {
        if (i % 5 === 0 || i % 5 === 3) m.note('rope', line[Math.floor(i / 2.5) % 8], { gain: 0.75 });
        yield 0.31 - 0.05 * m.hunt;
      }
    },
    function* (m) {
      for (;;) {
        m.note('strain', m.pick([0, 3, -2]) + 12, { gain: 0.7, pan: m.between(-0.8, 0.8) });
        yield m.between(2.5, 5);
      }
    },
  ],
};
