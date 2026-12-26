/**
 * The Cards: every nine seconds a card falls, and that is the bar line. In it a music box plays exactly what is punched: a row of holes, read four times,
 * and then the next row. Two chords on a reed organ. Hunted, it is read at double speed, with the press. Once the Reader has run out of cards the
 * box has nothing to go by, and for the first time it is late.
 */
import { ALWAYS, tune, type Mind, type Piece } from '../score.ts';

const BAR = 9,
  SLOT = BAR / 18;
const TRACKS = [12, 15, 17, 19, 22, 24, 27, 29];
const CHORDS = [
  [-24, -5, 3],
  [-26, -2, 5],
  [-28, -4, 0],
  [-29, -5, 2],
];
/** Which holes are in card `n`. The same card always has the same holes. */
function punched(n: number) {
  const holes: [number, number][] = [];
  let k = (n * 2654435761) >>> 0;
  const r = () => ((k = (Math.imul(k ^ (k >>> 15), 2246822519) + 0x9e3779b9) >>> 0) / 4294967296);
  r();
  let at = Math.floor(r() * 8);
  for (let s = 0; s < 18; s++) {
    if (r() > (s % 3 === 0 ? 0.78 : 0.42)) continue;
    at = Math.max(0, Math.min(7, at + Math.floor(r() * 5) - 2));
    holes.push([s, TRACKS[at]]);
    if (r() < 0.14) holes.push([s, TRACKS[(at + 3) % 8] - 24]);
  }
  return holes;
}
const bar = (m: Mind) => Math.floor(m.t / BAR);

export const cards: Piece = {
  do: 69,
  gain: 1.22,
  fierce: 1.15,
  wet: 0.28,
  pulse: BAR,
  beds: () => ({ 'bed.cards': 1 }),
  layers: [
    {
      ...ALWAYS,
      hunted: 1,
      lines: [
        function* (m) {
          yield Math.ceil(m.t / BAR) * BAR - m.t;
          for (;;) {
            m.note('card', 0, { gain: 0.9, pan: 0.2 });
            m.note('card', -5, { gain: 0.35, pan: 0.3, after: 0.09 });
            yield BAR;
          }
        },
      ],
    },
    {
      on: [54, 100],
      off: [36, 90],
      hunted: 0,
      lines: [
        function* (m) {
          yield Math.ceil(m.t / BAR) * BAR - m.t;
          for (;;) {
            const loose = m.has('#reader');
            for (const [s, k] of punched(Math.floor(bar(m) / 4))) m.note('tine', k, { gain: s % 6 ? 0.6 : 0.85, pan: (k - 20) / 14, after: s * SLOT + (loose ? m.between(0, 0.19) + 0.05 * Math.sin(s) + 0.05 : 0) });
            yield BAR;
          }
        },
      ],
    },
    {
      on: [54, 90],
      off: [54, 130],
      lines: [
        function* (m) {
          yield Math.ceil(m.t / BAR) * BAR - m.t;
          for (;;) {
            const c = CHORDS[bar(m) % 4],
              warm = m.has('#reader') ? 1 : 0;
            c.forEach((k, i) => m.note('organ', i === 2 && k === 3 ? k + warm : k, { gain: 0.75, dur: 5.6, up: 1.3, down: 2.2, after: 0.25 + i * 0.08, pan: (i - 1) * 0.3 }));
            yield BAR;
          }
        },
      ],
    },
    { ...ALWAYS, hunted: 0, lines: [tune('tine', 3, SLOT, [81, 160], { gain: 0.75, up8: 12 })] },
  ],
  hunted: [
    function* (m) {
      yield Math.ceil(m.t / BAR) * BAR - m.t;
      for (;;) {
        const holes = punched(1000 + (Math.floor(bar(m) / 2) % 5));
        for (let r = 0; r < 2; r++) for (const [s, k] of holes) m.note('tine', k + (r ? 1 : 0), { gain: s % 3 ? 0.65 : 0.95, pan: (k - 20) / 14, after: (r * 18 + s) * (SLOT / 2) });
        yield BAR;
      }
    },
    function* (m) {
      yield Math.ceil(m.t / BAR) * BAR - m.t;
      for (let i = 0; ; i++) {
        const p = i % 6;
        if (p === 0 || p === 2 || p === 3) m.note('press', 0, { gain: p ? 0.6 : 1 });
        if (p === 5) m.note('organ', -24 + (Math.floor(i / 12) % 4), { gain: 1.1, dur: 0.24, up: 0.02, down: 0.08 });
        yield SLOT / 2;
      }
    },
  ],
};
