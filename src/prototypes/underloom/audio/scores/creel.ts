/**
 * The Creel: hundreds of bobbins on pegs, every one knocking in its own time, and over them string while it is being spun. Four knocks, four
 * speeds, never together. Until something hunts you: then the whole wall falls into step, which is far worse. After the row moves on, all the
 * wheels are turning and it is a working day.
 */
import { ALWAYS, tune, type Line, type Piece } from '../score.ts';

const GRID = 0.25;
/** A peg that knocks. In step with all the others only when you are hunted. */
const peg =
  (note: number[], period: number, gain: number, pan: number): Line =>
  function* (m) {
    let i = 0;
    yield m.between(0, period);
    for (;;) {
      m.note('block', note[i % note.length], { gain: gain * (i % 4 ? 0.75 : 1), pan });
      if (m.chance(0.22)) m.note('block', note[i % note.length], { gain: gain * 0.4, pan, after: GRID / 2 });
      i++;
      if (m.hunt > 0.3) {
        const n = Math.max(1, Math.round(period / GRID / 1.5)) * GRID;
        yield Math.ceil((m.t + n * 0.6) / GRID) * GRID - m.t;
      } else yield period * (m.has('#row') ? 0.8 : 1);
    }
  };

export const creel: Piece = {
  do: 60,
  gain: 1.3,
  wet: 0.32,
  pulse: GRID,
  beds: (m) => ({ 'bed.creel': m.has('#row') ? 1.4 : 1 }),
  layers: [
    { on: [50, 100], off: [30, 80], hunted: 1, lines: [peg([0, 0, 7, 0], 1.07, 0.7, -0.6), peg([4, 9], 1.43, 0.6, 0.6), peg([12, 7, 14], 1.91, 0.5, 0.2), peg([-5, -8], 2.77, 0.8, -0.2)] },
    {
      on: [50, 90],
      off: [50, 130],
      lines: [
        function* (m) {
          const chord = [
            [-12, -5],
            [-10, -3],
            [-15, -8],
            [-7, 0],
          ];
          for (let i = 0; ; i++) {
            const c = chord[i % 4],
              n = m.between(6, 9);
            m.note('spun', c[0], { gain: 0.8, dur: n, up: 2.5, down: 3.2, pan: -0.35 });
            m.note('spun', c[1] + (i % 3 ? 0 : 12), { gain: 0.6, dur: n * 0.8, up: 2, down: 3, after: 1.2, pan: 0.35 });
            yield n + m.between(-1, 4);
          }
        },
      ],
    },
    { ...ALWAYS, lines: [tune('thin', 4, 0.75, [70, 140], { gain: 0.8 })] },
    {
      ...ALWAYS,
      hunted: 0.6,
      lines: [
        function* (m) {
          // The drive: only once every wheel turns.
          const run = [0, 7, 12, 7, 4, 7, 14, 7];
          for (let i = 0; ; i++) {
            const lull = Math.floor(i / 32) % 3 === 2;
            if (m.has('#row') && !lull) {
              if (i % 4 === 0) m.note('box', -12, { gain: 0.6 });
              m.note('thread', run[(i + Math.floor(i / 32) * 3) % 8], { gain: i % 2 ? 0.35 : 0.55, pan: i % 2 ? 0.4 : -0.4 });
            }
            yield GRID;
          }
        },
      ],
    },
  ],
  hunted: [
    function* (m) {
      // Three and three and two.
      for (let i = 0; ; i++) {
        const p = i % 8;
        if (p === 0 || p === 3 || p === 6) m.note('box', p ? -7 : -12, { gain: p ? 0.8 : 1 });
        if (p % 2) m.note('tap', 12, { gain: 0.45, pan: p > 4 ? 0.5 : -0.5 });
        yield GRID;
      }
    },
    function* (m) {
      for (let i = 0; ; i++) {
        m.note('chop', [-12, -12, -9, -11][i % 4], { gain: 0.8 });
        m.note('chop', [-12, -12, -9, -11][i % 4], { gain: 0.5, after: GRID * 3 });
        yield GRID * 8;
      }
    },
  ],
};
