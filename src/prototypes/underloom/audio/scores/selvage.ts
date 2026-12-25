/**
 * Selvage: home, in seven. A figure on plucked thread that the town has been humming so long nobody hears it, a second thread that wanders over it, and the
 * town bell. It changes as the world does, eight times, a voice at a time, and the last of them is wrong on purpose.
 */
import { ALWAYS, step, tune, type Line, type Mind, type Piece } from '../score.ts';

const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const FIGURE = [0, 3, 5, 7, 10, 12];
/** Pulses in two bars; after the row moves a stitch has been dropped and nobody can say where. */
const bar = (m: Mind) => (m.has('#row') ? 13 : 14);
const beat = (m: Mind) => (m.has('#treadler') ? 0.31 : m.has('#caught') ? 0.28 : 0.29);
const flat = (m: Mind, voice: number) => (m.has('#row') && voice % 2 ? -0.25 : 0);

const figure: Line = function* (m) {
  let turn = FIGURE.map((_, i) => [0, 4, 2, 5, 3, 6][i]);
  for (let n = 0; ; n++) {
    const len = bar(m),
      b = beat(m),
      rest = Math.floor(n / 2) % 4 === 3;
    for (let p = 0; p < len; p++) {
      const slot = FIGURE.indexOf(p);
      if (slot >= 0 && !rest) {
        m.note('thread', step(DORIAN, turn[slot]) - 12 + flat(m, 0), { gain: 0.72, pan: -0.25 });
        if (m.has('#caught') && slot % 2 === 0) m.note('thin', step(DORIAN, turn[slot] + 2) + flat(m, 1), { gain: 0.34, pan: 0.4, after: b });
      }
      if (p === 0 && n % 2 === 0) m.note('bell', step(DORIAN, n % 8 ? 4 : 0) - 12, { gain: 0.42 });
      if (m.has('#farthing') && !rest && (p === 4 || p === 11)) m.note('block', step(DORIAN, turn[p % 6] + 4) + flat(m, 3), { gain: 0.4, pan: 0.6 });
      yield b;
    }
    if (n % 8 === 7) turn = turn.map((d) => (m.chance(0.4) ? Math.floor(m.rand() * 7) : d));
  }
};
const walk: Line = function* (m) {
  let at = 4;
  for (let i = 0; ; i++) {
    if (m.chance(i % 2 ? 0.16 : 0.32)) {
      at = Math.max(0, Math.min(9, at + Math.floor(m.rand() * 5) - 2));
      m.note('thread', step(DORIAN, at) + flat(m, 1), { gain: 0.62, pan: 0.3 });
    }
    yield beat(m);
  }
};
const CHORDS = [
  [-24, -17, -9],
  [-26, -14, -10],
  [-19, -12, -7],
  [-24, -12, -5],
];

export const selvage: Piece = {
  do: 57,
  gain: 1.4,
  fierce: 1.2,
  wet: 0.25,
  pulse: 0.29,
  beds: (m) => ({ 'bed.selvage': 1, 'bed.live': m.has('#arrived') ? 0.45 : 0, 'bed.treadles': m.has('#treadler') ? 0.35 : 0 }),
  layers: [
    { on: [70, 120], off: [25, 60], hunted: 0.5, lines: [figure] },
    { on: [50, 90], off: [30, 80], lines: [walk] },
    {
      on: [50, 90],
      off: [40, 100],
      lines: [
        // From the Drifts: a piano, once the Carder stops.
        function* (m) {
          const line = [7, 9, 12, 10, 7, 5, 3, 5];
          for (let i = 0; ; i++) {
            if (m.has('#carder')) m.note('felt', line[i % 8], { gain: 0.55, pan: 0.1 });
            yield beat(m) * (i % 2 ? 6 : 8);
          }
        },
        // From the Dye Works: chords that dare to move.
        function* (m) {
          for (let i = 0; ; i++) {
            const n = beat(m) * bar(m) * 2;
            if (m.has('#dyer')) CHORDS[i % 4].forEach((k, v) => m.note('organ', k + flat(m, v), { gain: 0.36, dur: n + 0.6, up: 1.2, down: 1.5, pan: (v - 1) * 0.3 }));
            yield n;
          }
        },
      ],
    },
    {
      // From the Harness: people, somewhere above.
      on: [28, 45],
      off: [80, 170],
      swell: 9,
      lines: [
        function* (m) {
          for (let i = 0; ; i++) {
            if (m.has('#provost')) CHORDS[i % 4].forEach((k, v) => m.note('hymn', k + 12 + flat(m, v + 1), { gain: 0.26, dur: 6.2, up: 1.4, down: 1.8, pan: (1 - v) * 0.4 }));
            yield 5.5;
          }
        },
      ],
    },
    { ...ALWAYS, lines: [tune('bell', 5, 0.87, [75, 150], { gain: 0.5 })] },
    {
      ...ALWAYS,
      lines: [
        // The shuttle stops here now.
        function* (m) {
          yield 30;
          for (;;) {
            if (m.has('#treadler')) (m.note('glove', 12, { gain: 0.35, pan: 0.6 }), m.note('glove', 7, { gain: 0.35, pan: 0.6, after: 0.5 }));
            yield m.between(50, 110);
          }
        },
      ],
    },
  ],
  hunted: [
    function* (m) {
      for (let i = 0; ; i++) {
        const p = i % 7;
        if (p % 3 === 0) m.note('drum', p ? -17 : -24, { gain: p ? 0.55 : 0.9 });
        if (p === 5) m.note('tap', -5, { gain: 0.5, pan: 0.4 });
        if (p === 0) m.note('rope', -24, { gain: 0.7 });
        yield beat(m) * (1 - 0.25 * m.hunt);
      }
    },
  ],
};

const LYDIAN = [0, 2, 4, 6, 7, 9, 11];
/** The Sampler: wide, in five, mostly silence. */
export const sampler: Piece = {
  do: 59,
  gain: 1.8,
  wet: 0.35,
  pulse: 0.42,
  beds: (m) => ({ 'bed.sampler': 1, 'bed.live': m.has('#caught') ? 0.6 : 0 }),
  layers: [
    {
      on: [60, 110],
      off: [40, 90],
      lines: [
        function* (m) {
          let turn = [0, 4, 2];
          for (let i = 0; ; i++) {
            const p = i % 10,
              n = Math.floor(i / 10),
              slot = [0, 4, 7].indexOf(p);
            if (slot >= 0 && Math.floor(n / 2) % 4 !== 3) m.note('thin', step(LYDIAN, turn[slot]) - 12, { gain: 0.7, pan: -0.3 });
            if (p === 0 && n % 2 === 0) m.note('bell', step(LYDIAN, n % 8 ? 4 : 0) - 12, { gain: 0.45 });
            if (p === 9 && n % 8 === 7) turn = turn.map((d) => (m.chance(0.4) ? Math.floor(m.rand() * 7) : d));
            yield 0.42;
          }
        },
      ],
    },
    {
      on: [40, 80],
      off: [40, 110],
      lines: [
        function* (m) {
          let at = 5;
          for (;;) {
            at = Math.max(1, Math.min(9, at + Math.floor(m.rand() * 5) - 2));
            m.note('harmonic', step(LYDIAN, at), { gain: 0.7, pan: 0.35 });
            yield 0.42 * m.pick([2, 3, 5, 5, 10]);
          }
        },
      ],
    },
    { ...ALWAYS, lines: [tune('thin', 5, 0.84, [70, 140], { gain: 0.7 })] },
  ],
  hunted: [
    function* (m) {
      for (let i = 0; ; i++) {
        const p = i % 5;
        if (p === 0 || p === 3) m.note('drum', p ? -19 : -24, { gain: p ? 0.6 : 0.9 });
        if (p === 2 || p === 4) m.note('tap', -7, { gain: 0.45, pan: p === 2 ? 0.4 : -0.4 });
        if (i % 10 === 0) m.note('rope', -24, { gain: 0.7 });
        yield 0.3 - 0.05 * m.hunt;
      }
    },
  ],
};
