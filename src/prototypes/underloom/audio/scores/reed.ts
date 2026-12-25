/**
 * The Reed: the Beat, from inside. One stroke every 2.75 seconds at the foot of the arm, and closer together in every room on the way up; in the Shed, where
 * the thread is, no sound at all. Each stroke lets go of two notes of the tune, and each time it is some other place that plays them.
 */
import { ALWAYS, RHYTHM, TUNE, type Mind, type Piece } from '../score.ts';

/** Seconds a stroke, room by room. */
const STROKE: Record<string, number> = { armfoot: 2.75, dents: 2.45, batten: 2.15, rowend: 1.9, fell: 1.7, hook: 1.5 };
export const stroke = (m: Mind) => STROKE[m.room] ?? 2.75;
const mute = (m: Mind) => m.room === 'shed';
/** Who plays: an instrument from everywhere you have been, with the octave it lives in. */
const EVERYONE: [string, number][] = [
  ['cord', 0], ['felt', 12], ['block', 24], ['valve', 0], ['button', 24], ['glove', 24], ['bowl', 12], ['tine', 24], ['slate', 24], ['piano', 0], ['thread', 12], ['bell', 12],
];

export const reed: Piece = {
  do: 50,
  gain: 0.68,
  fierce: 1.35,
  wet: 0.45,
  pulse: stroke,
  beds: (m) => ({ 'bed.reed': mute(m) ? 0 : 1 }),
  layers: [
    {
      ...ALWAYS,
      hunted: 0.7,
      lines: [
        function* (m) {
          for (let i = 0; ; i++) {
            const s = stroke(m);
            if (!mute(m)) {
              m.note('stamp', 0, { gain: 0.6 });
              m.note('sub', -24, { gain: 0.45 });
              // Two notes, whole, but shared out: nobody has the tune.
              const [inst, oct] = EVERYONE[Math.floor(i / 3) % EVERYONE.length],
                k = (i * 2) % 6;
              if (Math.floor(i / 12) % 3 !== 2)
                for (const j of [0, 1]) if (!(k + j === 5 && i % 2)) m.note(inst, TUNE[k + j] + oct, { gain: 1.25, after: s * (j ? 0.22 + 0.1 * RHYTHM[k] : 0.12), pan: j ? 0.4 : -0.4 });
            }
            yield s;
          }
        },
      ],
    },
    {
      on: [40, 80],
      off: [40, 90],
      swell: 9,
      lines: [
        function* (m) {
          for (;;) {
            const n = m.between(7, 11);
            if (!mute(m)) for (const k of [m.pick([24, 26, 31]), m.pick([33, 36, 38])]) m.note('wire', k, { gain: 0.7, dur: n, up: n * 0.4, down: n * 0.5, pan: m.between(-0.7, 0.7) });
            yield n * 0.8;
          }
        },
      ],
    },
    {
      on: [40, 70],
      off: [50, 100],
      swell: 9,
      lines: [
        function* (m) {
          const walk = [0, -4, -7, -5];
          for (let i = 0; ; i++) {
            const s = stroke(m) * 4;
            if (!mute(m)) for (const k of [0, 7, 15]) m.note('string', walk[i % 4] + k, { gain: 0.42, dur: s + 0.5, up: 1.4, down: 1.5, pan: (k - 7) / 20 });
            yield s;
          }
        },
      ],
    },
  ],
  hunted: [
    function* (m) {
      // The count of six.
      for (let i = 0; ; i++) {
        const p = i % 6;
        if (!mute(m)) m.note(p ? 'drum' : 'press', p === 3 ? -7 : -12, { gain: p === 0 ? 1.4 : p === 3 ? 1.3 : 0.9, pan: p % 2 ? 0.3 : -0.3 });
        yield stroke(m) / 6;
      }
    },
    function* (m) {
      const line = [0, 0, 3, 0, -2, 0, 5, 3];
      for (let i = 0; ; i++) {
        if (!mute(m)) m.note('chop', line[i % 8], { gain: 1.2 });
        yield stroke(m) / 3;
      }
    },
  ],
};
