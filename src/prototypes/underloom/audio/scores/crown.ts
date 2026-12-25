/**
 * The Crown: wind in wires, and wires only know one chord: the overtones of a note too low to hear. Slates chime in a slow six, and the thunder is in the
 * music, always on the sixth. When Kitty has her string the air is still, and there is hardly anything: that is the reward.
 */
import { ALWAYS, tune, type Line, type Piece } from '../score.ts';

/** Overtones 4..16 of a D under the floor, as semitones from the D up here. They are not where a piano has them. */
const OVER = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16].map((k) => 12 * Math.log2(k / 8));
const S = 0.72;
const wire =
  (from: number, upto: number, pan: number): Line =>
  function* (m) {
    let at = from;
    yield m.between(0, 5);
    for (;;) {
      const n = m.between(6, 12);
      at = Math.max(from, Math.min(upto, at + m.pick([-2, -1, 1, 1, 2])));
      m.note('wire', OVER[at], { gain: m.has('#kite') ? 0.6 : 0.85, dur: n, up: n * 0.45, down: n * 0.5, pan });
      yield n * 0.7 + m.between(0, 3);
    }
  };

export const crown: Piece = {
  do: 74,
  gain: 0.88,
  fierce: 1.2,
  wet: 0.22,
  pulse: S,
  beds: (m) => ({ 'bed.still': m.has('#kite') ? 1.6 : 0, 'bed.crown': m.has('#kite') ? 0 : 1 }),
  layers: [
    { on: [70, 130], off: [50, 110], swell: 9, lines: [wire(0, 4, -0.5), wire(3, 8, 0.5), wire(6, 11, 0)] },
    {
      on: [50, 90],
      off: [80, 170],
      lines: [
        function* (m) {
          const roof = [0, 7, 2, 9, 5, 7];
          for (let i = 0; ; i++) {
            const p = i % 6,
              still = m.has('#kite');
            if (still ? p === 0 : p !== 5 && m.chance(p === 0 ? 0.95 : 0.6)) m.note('slate', roof[(p + Math.floor(i / 12)) % 6] - (p === 0 ? 12 : 0), { gain: p === 0 ? 0.85 : 0.55, pan: m.between(-0.7, 0.7) });
            if (p === 5 && !still && Math.floor(i / 6) % 3 === 1) m.note('thunder', 0, { gain: 0.75, pan: m.between(-0.8, 0.8) });
            yield S;
          }
        },
      ],
    },
    { ...ALWAYS, lines: [tune('slate', 0, 1.44, [80, 170], { gain: 0.8 })] },
    {
      ...ALWAYS,
      lines: [
        function* (m) {
          for (;;) {
            const n = m.between(8, 13);
            if (m.has('#kite') && m.chance(0.6)) m.note('string', m.pick([-12, -5, 0, 4, -8]), { gain: 0.85, dur: n, up: 3.5, down: 5 });
            yield n + m.between(2, 9);
          }
        },
      ],
    },
  ],
  hunted: [
    function* (m) {
      // It gallops.
      for (let i = 0; ; i++) {
        const p = i % 6;
        if (p !== 1 && p !== 4) m.note(p % 3 ? 'slate' : 'drum', p % 3 ? [0, 0, 3, 0, 0, 7][p] - 12 : p ? -29 : -36, { gain: p % 3 ? 0.6 : 0.9, pan: p % 2 ? 0.4 : -0.4 });
        yield 0.19 - 0.025 * m.hunt;
      }
    },
    function* (m) {
      const line = [-24, -21, -22, -17];
      for (let i = 0; ; i++) {
        m.note('chop', line[i % 4], { gain: 0.8, pan: -0.3 });
        m.note('chop', line[i % 4] + 7, { gain: 0.6, pan: 0.3, after: (0.19 - 0.025 * m.hunt) * 3 });
        if (i % 4 === 3) m.note('thunder', 0, { gain: 0.7 });
        yield (0.19 - 0.025 * m.hunt) * 6;
      }
    },
  ],
};
