/**
 * Eleven fights and three endings. `phase` 0 is the silence before; sound.ts sees to that. Each phase says something new and doesn't just get louder.
 * A phase is looked at on the bar line, so a change always lands on a one.
 */
import { ALWAYS, RHYTHM, TUNE, type Line, type Mind, type Piece } from '../score.ts';

const fight = (o: Omit<Piece, 'layers' | 'beds'> & { beds?: Piece['beds']; lines: Line[] }): Piece => ({ wet: 0.25, beds: () => ({ 'bed.dread': 0.7 }), ...o, layers: [{ ...ALWAYS, lines: o.lines }] });
type Hit = [inst: string, semis: number, gain: number, pan?: number];
/** Plays a row of steps `s` seconds apart. A step is a hit, some hits or nothing. */
function* row(m: Mind, s: number, steps: (Hit | Hit[] | 0)[]) {
  for (const h of steps) {
    if (h) for (const [inst, k, gain, pan] of (Array.isArray(h[0]) ? h : [h]) as Hit[]) m.note(inst, k, { gain, pan });
    yield s;
  }
}

/** The Snarl: one rope, in seven, that has tied itself round its own bar line. When it is worried it plays against itself, three steps behind. */
const snarl = fight({
  do: 38,
  gain: 1.05,
  pulse: 0.17 * 7,
  lines: [
    function* (m) {
      const knot = [0, 0, 3, 0, 5, 1, 0, 0, 0, 3, 6, 5, 3, 1];
      for (let b = 0; ; b++) {
        const s = [0.175, 0.175, 0.165, 0.15][m.phase] ?? 0.15;
        for (let p = 0; p < 7; p++) {
          const k = knot[(p + (b % 2) * 7) % 14];
          if (p === 0 || p === 3 || p === 5) m.note('rope', k, { gain: p ? 1 : 1.35, pan: -0.25 });
          if (p === 0 || (m.phase === 1 && p === 5)) m.note('drum', 0, { gain: p ? 0.7 : 1.2 });
          if (m.phase === 2) {
            // Its own tail.
            const j = (p + 4) % 7;
            if (j === 0 || j === 3 || j === 5) m.note('cord', knot[(j + (b % 2) * 7) % 14] + 19, { gain: 0.9, pan: 0.5 });
            if (p % 2) m.note('tap', 12, { gain: 0.6, pan: 0.3 });
          }
          if (m.phase >= 3) {
            // Pulled tight: everything on the one rope, and it is singing.
            if (p % 2 === 0 && p) m.note('drum', 5, { gain: 0.5 });
            m.note('chop', k + 12, { gain: 0.55, pan: p % 2 ? 0.4 : -0.4 });
            if (p === 0 && b % 2 === 0) m.note('string', knot[(b / 2) % 14] + 36, { gain: 0.6, dur: s * 14, up: 0.05, down: 0.3 });
          }
          yield s;
        }
        if (b % 4 === 3) m.note('strain', 26 + (b % 3) * 3, { gain: 0.9, pan: m.between(-0.6, 0.6) });
      }
    },
  ],
});

/** The Carder: an engine with three arms, each a voice. Every arm you stop takes its voice with it, and what is left goes faster. */
const carder = fight({
  do: 43,
  gain: 1,
  pulse: 0.8,
  beds: () => ({ 'bed.dread': 0.5, 'bed.drifts': 1.2 }),
  lines: [
    function* (m) {
      for (let i = 0; ; i++) {
        const ph = Math.max(1, m.phase),
          s = 0.2 / (1 + (ph - 1) * 0.16),
          p = i % 8;
        // The engine never stops.
        m.note(p % 4 ? 'tap' : 'press', p % 4 ? 0 : 0, { gain: p % 4 ? 0.55 : 0.8 });
        if (p === 0) m.note('sub', -7, { gain: 0.5 });
        if (ph < 2 && (p === 0 || p === 3 || p === 6)) m.note('anvil', [24, 27, 24, 31][Math.floor(i / 8) % 4], { gain: 0.75, pan: -0.6 });
        if (ph < 3 && p % 2) m.note('chop', [12, 13, 12, 15][Math.floor(i / 2) % 4], { gain: 0.9, pan: 0.6 });
        if ((ph > 1 ? p % 2 === 0 : p === 2 || p === 5) && i % 32 < 28) m.note('chop', [0, 0, -2, 1, 0, 5, 3, 1][Math.floor(i / 4) % 8], { gain: ph > 2 ? 1.2 : 1 });
        yield s;
      }
    },
  ],
});

/** Dowager Shears: a sarabande, very correct, with the blade on the second beat. Then two at once. */
const dowager = fight({
  do: 48,
  gain: 1.15,
  pulse: 0.54 * 3,
  beds: () => ({ 'bed.dread': 0.35, 'bed.creel': 0.8 }),
  lines: [
    function* (m) {
      const bass = [0, -2, -4, -5, 0, 3, -4, -5],
        air = [
          [12, 15, 14],
          [14, 17, 15],
          [15, 12, 8],
          [11, 14, 19],
          [12, 19, 20],
          [22, 19, 15],
          [20, 17, 15],
          [14, 11, 7],
        ];
      for (let b = 0; ; b++) {
        const s = m.phase >= 3 ? 0.4 : m.phase === 2 ? 0.46 : 0.54,
          i = b % 8;
        m.note('brass', bass[i] - 12, { gain: 0.8 });
        m.note('tine', air[i][0] + 12, { gain: 0.9, pan: -0.3 });
        if (m.phase >= 2) for (let q = 0; q < 6; q++) m.note('block', bass[i] + [12, 19, 24, 19, 15, 19][q], { gain: 0.55, after: (q * s) / 2, pan: q % 2 ? 0.5 : -0.5 });
        yield s;
        m.note('shearing', bass[i] + 31, { gain: 0.85, pan: b % 2 ? 0.5 : -0.5, after: -0.19 + 0.19 });
        m.note('tine', air[i][1] + 12, { gain: 1, pan: 0.1 });
        m.note('drum', bass[i], { gain: 0.8 });
        yield s * 1.5;
        m.note('tine', air[i][2] + 12, { gain: 0.6, pan: 0.3 });
        if (m.phase >= 3) m.note('shearing', bass[i] + 26, { gain: 0.6, pan: b % 2 ? -0.5 : 0.5 });
        yield s * 0.5;
      }
    },
  ],
});

/** Master Murrey: three colours, three dances. Red goes in six and burns, blue goes in five and sinks, yellow slips about in threes. */
const murrey = fight({
  do: 43,
  gain: 1,
  pulse: 0.2 * 6,
  beds: () => ({ 'bed.dye': 1.6 }),
  lines: [
    function* (m) {
      for (let b = 0; ; b++) {
        const ph = Math.max(1, m.phase);
        if (ph === 1) {
          const k = [0, 0, 1, 0, 8, 7, 1, 0][b % 8];
          yield* row(m, 0.2, [[['drum', 0, 1.1], ['valve', k + 12, 0.8, -0.4]], ['hiss', 0, 0.7, 0.5], ['tap', 7, 0.6], [['drum', 7, 0.8], ['kettle', k + 24, 0.7, 0.4]], ['hiss', 0, 0.7, -0.5], ['chop', k + 12, 0.7]]);
        } else if (ph === 2) {
          const k = [0, -2, 3, -2][b % 4];
          yield* row(m, 0.29, [[['sub', k - 5, 1.3], ['valve', k + 7, 0.7, -0.5]], ['bubble', k + 24, 0.9, 0.3], ['gulp', k + 7, 0.8], ['bubble', k + 31, 0.9, -0.3], [['gulp', k + 10, 0.8], ['kettle', k + 12, 0.5, 0.5]]]);
        } else {
          const k = [0, 4, 7, 6, 11, 9, 4, 2][b % 8],
            t = 0.135;
          yield* row(m, t, [[['drum', 0, 1], ['kettle', k + 24, 0.7]], ['bubble', k + 28, 0.8, 0.5], ['bubble', k + 31, 0.8, -0.5], ['chop', k + 12, 0.8], ['bubble', k + 28, 0.8, 0.6], ['hiss', 0, 0.8], [['drum', 6, 0.8], ['valve', k + 19, 0.5]], ['bubble', k + 35, 0.8, -0.6]]);
        }
      }
    },
  ],
});

/** Dam Tinea: a lullaby. It is only when she wakes up angry that anybody runs. */
const tinea = fight({
  do: 48,
  gain: 0.95,
  pulse: 1.24,
  beds: (m) => ({ 'bed.moth': 1.2, 'bed.dread': m.phase > 1 ? 0.6 : 0 }),
  lines: [
    function* (m) {
      const song = [12, 15, 19, 17, 15, 14, 12, 7];
      for (let b = 0; ; b++) {
        if (m.phase <= 1) {
          m.note('button', song[b % 8] + 12, { gain: 1.6, pan: -0.3 });
          m.note('wing', b % 4 < 2 ? -12 : -9, { gain: 1.7, dur: 2.6, up: 1, down: 1.4, pan: 0.2 });
          yield 0.62;
          m.note('gilt', song[(b + 2) % 8] + 12, { gain: 1, pan: 0.4 });
          yield 0.62;
        } else {
          const s = m.phase > 2 ? 0.13 : 0.15,
            k = [0, 1, 3, 1][b % 4];
          for (let p = 0; p < 10; p++) {
            m.note('tap', p % 5 ? 7 : 0, { gain: p % 5 ? 0.5 : 0.9, pan: p % 2 ? 0.6 : -0.6 });
            if (p % 5 === 0 || p % 5 === 3) m.note('chop', k + (p > 4 ? 3 : 0), { gain: 1 });
            if (p % 5 === 0) m.note('drum', -12, { gain: 1.1 });
            if (p % 2 === 0) m.note('button', song[(b * 5 + p / 2) % 8] + 12, { gain: 0.8, pan: Math.sin(p) });
            yield s;
          }
          m.note('wing', k - 12, { gain: 1.1, dur: 1.4, up: 0.5, down: 0.8 });
        }
      }
    },
  ],
});

/** The Provost: change ringing. Six bells, every order there is, over the string you are standing on. In the third part Hob is talking and people sing. */
const provost = fight({
  do: 55,
  gain: 1,
  wet: 0.5,
  pulse: 0.3 * 6,
  beds: (m) => ({ 'bed.dread': m.phase > 2 ? 0 : 0.5, 'bed.harness': 1 }),
  lines: [
    function* (m) {
      // Plain hunt: neighbours change places, first from the front, then one in from it.
      const bells = [12, 11, 9, 7, 4, 0];
      let order = [0, 1, 2, 3, 4, 5];
      for (let b = 0; ; b++) {
        const ph = Math.max(1, m.phase),
          s = ph === 2 ? 0.23 : ph === 1 ? 0.3 : 0.42;
        for (const [i, k] of order.entries()) {
          m.note(ph === 2 && i % 2 ? 'anvil' : 'glove', bells[k], { gain: (i ? 0.85 : 1.1) * (ph > 2 ? 0.8 : 1), pan: (k - 2.5) / 4 });
          if (ph < 3 && (i === 0 || i === 3)) m.note('drum', -24, { gain: 1 });
          if (ph === 2) m.note('chop', [-12, -12, -11, -12, -9, -8][i], { gain: 0.75 });
          yield s;
        }
        const from = b % 2;
        for (let i = from; i < 5; i += 2) [order[i], order[i + 1]] = [order[i + 1], order[i]];
        order = [...order];
        // The hand stroke waits, for one bell.
        if (b % 2 && ph !== 2) yield s;
      }
    },
    function* (m) {
      const hymn = [
        [-12, 0, 4],
        [-7, 0, 5],
        [-10, -1, 5],
        [-12, -3, 4],
      ];
      for (let b = 0; ; b++) {
        if (m.phase >= 3) for (const [v, k] of hymn[b % 4].entries()) m.note('open', k, { gain: 0.72, dur: 5.6, up: 0.8, down: 1.2, pan: (v - 1) * 0.5 });
        else m.note('string', b % 2 ? -11 : -12, { gain: 1, dur: 5.6, up: 0.4, down: 0.7 });
        yield 5;
      }
    },
  ],
});

/** Old Pike: mostly nothing. Two notes a semitone apart, each time a little less long to wait, and then the drums that everybody knew were coming. */
const pike = fight({
  do: 38,
  gain: 1,
  wet: 0.45,
  beds: () => ({ 'bed.treadles': 1.8 }),
  lines: [
    function* (m) {
      let wait = 3.4;
      for (;;) {
        const far = m.phase <= 1;
        m.note('hull', 0, { gain: 1.2, dur: 2 });
        m.note('sub', -2, { gain: 1 });
        yield Math.max(0.36, wait * 0.32);
        m.note('gulp', 1, { gain: 1.3 });
        m.note('sub', -1, { gain: 0.9 });
        if (!far)
          for (let i = 0; i < 6; i++) {
            m.note('drum', i % 3 ? 7 : 0, { gain: i % 3 ? 0.7 : 1.2, after: i * 0.21 });
            if (m.phase > 2 && i % 2) m.note('chop', i % 4 === 1 ? 12 : 13, { gain: 1, after: i * 0.21 });
          }
        yield Math.max(far ? 0.6 : 1.26, wait);
        wait = wait < 0.9 ? (far ? 3.8 : 2.4) : wait * 0.82;
        if (wait > 3 && m.chance(0.7)) yield m.between(1, 3);
      }
    },
  ],
});

/** The Treadler: her tail, every four seconds. Between them a song people used to work to, and with each part another voice of it can be heard. */
const treadler = fight({
  do: 38,
  gain: 1.45,
  wet: 0.4,
  pulse: 4,
  beds: () => ({ 'bed.treadles': 1.2 }),
  lines: [
    function* (m) {
      const song = [12, 12, 15, 17, 19, 17, 15, 12, 10, 12, 15, 12, 10, 7, 10, 12];
      for (let b = 0; ; b++) {
        const ph = Math.max(1, m.phase),
          s = 0.5;
        m.note('stamp', 0, { gain: 1 });
        m.note('sub', -5, { gain: 0.6, after: 0.05 });
        for (let q = 0; q < 8; q++) {
          const k = song[(b * 8 + q) % 16];
          if (q === 3 || q === 6) m.note('gulp', q === 3 ? 0 : 7, { gain: 0.7 });
          if (q) m.note(ph > 1 ? 'hymn' : 'cord', k + (ph > 1 ? 12 : 0), { gain: ph > 1 ? 0.55 : 0.8, dur: 0.62, up: 0.09, down: 0.22, pan: -0.3 });
          if (ph > 1 && q) m.note('hymn', k + 5, { gain: 0.45, dur: 0.62, up: 0.09, down: 0.22, pan: 0.35 });
          if (ph > 2) (m.note('open', k + 24, { gain: 0.45, dur: 0.62, up: 0.09, down: 0.22 }), m.note('drum', q % 2 ? 7 : 0, { gain: q % 2 ? 0.4 : 0.7 }));
          yield s;
        }
      }
    },
  ],
});

/** The Reader: says a phrase, and then says it back, and by the second part it has read ahead. In the third it is out of cards, and has to make one up. */
const reader = fight({
  do: 57,
  gain: 1.25,
  pulse: 0.17 * 16,
  beds: () => ({ 'bed.cards': 1.6, 'bed.dread': 0.35 }),
  lines: [
    function* (m) {
      let said: (number | null)[] = [];
      for (let b = 0; ; b++) {
        const ph = Math.max(1, m.phase),
          s = ph === 2 ? 0.145 : 0.165;
        if (b % 2 === 0) said = Array.from({ length: 16 }, (_, i) => (m.chance(i % 4 === 0 ? 0.9 : 0.5) ? m.pick([0, 3, 5, 7, 10, 12, 15]) : null));
        // Its answer: the same in the first part; backwards and before you have finished in the second.
        const back = ph === 1 ? said : [...said].reverse();
        m.note('card', 0, { gain: 1.1 });
        let late = 0;
        for (let p = 0; p < 16; p++) {
          const a = said[p],
            c = back[p];
          if (ph === 2 ? p % 3 === 0 : p % 4 === 0) m.note('press', 0, { gain: p ? 0.5 : 0.8 });
          if (ph < 3) {
            if (b % 2 === 0 && a !== null) m.note('tine', a + 12, { gain: 1, pan: -0.5 });
            if ((b % 2 || ph === 2) && c !== null) m.note('organ', ph === 2 ? c - 12 : c, { gain: 1.2, dur: s * 1.4, up: 0.01, down: 0.06, pan: 0.5 });
            if (p % 2) m.note('tap', 12, { gain: 0.45 });
            yield s;
          } else {
            // Looking for the next one, and there isn't one.
            if (a !== null && m.chance(0.75)) m.note(m.chance(0.5) ? 'tine' : 'felt', a + 12, { gain: 0.9, pan: m.between(-0.5, 0.5) });
            late = m.chance(0.2) ? s * m.pick([1, 2, 3]) : 0;
            yield s * m.between(0.85, 1.25) + late;
          }
        }
      }
    },
  ],
});

/** The Old Kite: six-eight, in a gale, and lightning lands on the sixth. When it soars the tune goes at half the speed over the same storm. */
const kite = fight({
  do: 50,
  gain: 0.8,
  wet: 0.22,
  pulse: 0.17 * 6,
  beds: () => ({ 'bed.storm': 1 }),
  lines: [
    function* (m) {
      const bass = [0, 0, 3, -2, 0, 5, 3, -4],
        high = [12, 15, 19, 22, 24, 22, 19, 17];
      for (let b = 0; ; b++) {
        const s = 0.175,
          ph = Math.max(1, m.phase),
          k = bass[b % 8];
        for (let p = 0; p < 6; p++) {
          if (p === 0 || p === 3) m.note('drum', p ? 7 : 0, { gain: p ? 0.8 : 1.2 });
          if (ph !== 2) m.note('chop', k + [0, 0, 7, 0, 0, 12][p], { gain: p % 3 ? 0.6 : 0.95, pan: -0.3 });
          if (p === 5 && b % 2) m.note('bang', 0, { gain: 0.8, pan: m.between(-0.7, 0.7) });
          if (ph !== 2 && p % 3 === 0) m.note('brass', high[(b * 2 + p / 3) % 8], { gain: 0.6, pan: 0.3 });
          yield s;
        }
        if (ph >= 2 && b % 2 === 0) m.note('wire', high[(b / 2) % 8] + 12, { gain: 1.3, dur: s * 13, up: 0.5, down: 0.9 });
        if (ph === 2 && b % 2 === 0) m.note('string', k, { gain: 1.2, dur: s * 13, up: 0.4, down: 0.8 });
      }
    },
  ],
});

/**
 * Mr Snell: a waltz, with every courtesy, and eleven beats where there should be twelve. His watch keeps the time and the shears keep the place where the
 * last beat was. In the third part the tune is the one from home, and it is its last note that he cuts.
 */
const snell = fight({
  do: 50,
  gain: 1.12,
  pulse: 0.44 * 11,
  beds: () => ({ 'bed.reed': 0.7 }),
  lines: [
    function* (m) {
      const bass = [
          [0, -2, -4, -5],
          [3, 2, -4, -5],
        ],
        song = [
          [12, null, 15, 14, null, 10, 12, null, 8, 7, null],
          [19, null, 17, 15, null, 14, 17, null, 15, 14, null],
        ];
      for (let b = 0; ; b++) {
        const ph = Math.max(1, m.phase),
          B = [0.44, 0.44, 0.4, 0.38][ph] ?? 0.38,
          h = bass[b % 2];
        let home = 0,
          i = 0;
        for (let p = 0; p < 11; p++) {
          const bar = Math.floor(p / 3),
            q = p % 3;
          m.note('watch', 98, { gain: q ? 0.8 : 1.1, pan: 0.2 });
          if (q === 0) (m.note('piano', h[bar] - 12, { gain: 1.1, pan: -0.2 }), m.note('cello', h[bar] - 12, { gain: 0.8, dur: B * 2.6, up: 0.06, down: 0.4 }), m.note('drum', h[bar] - 5, { gain: ph > 1 ? 0.7 : 0.4 }));
          else for (const k of [3, 7]) m.note(ph > 1 ? 'chop' : 'piano', h[bar] + k, { gain: 0.62, pan: 0.15 });
          if (ph < 3) {
            const k = song[b % 2][p];
            if (k !== null) m.note('gilt', k + 12, { gain: 1.15, pan: 0.1 });
            if (ph === 2 && p % 2) m.note('block', (k ?? 12) + 12, { gain: 0.6, pan: 0.5 });
          } else if (p === home) {
            // From home, in the minor, because of who is playing it.
            if (i < 5 || p < 11) m.note('gilt', TUNE[i] + 12, { gain: 1.3 });
            m.note('cello', TUNE[i], { gain: 0.7, dur: RHYTHM[i] * B, up: 0.05, down: 0.2, pan: -0.3 });
            home += RHYTHM[i++];
          }
          if (p === 10) m.note('shearing', 36, { gain: 0.95, after: B - 0.19 });
          yield B;
        }
      }
    },
  ],
});

/* ---------- the last thing you hear ---------- */

/** All six notes, once each place has said it: one voice, then two, then everybody. `how` is what became of the last note. */
const ending = (how: 'hold' | 'finish' | 'tie'): Piece => ({
  do: 57,
  gain: 1.35,
  wet: 0.4,
  beds: () => ({ 'bed.selvage': 0.8, 'bed.live': how === 'hold' ? 0.4 : 1, 'bed.hum': how === 'tie' ? 0.9 : 0 }),
  layers: [
    {
      ...ALWAYS,
      lines: [
        function* (m) {
          const U = how === 'hold' ? 1 : 0.86;
          // Everyone who has been missing a note, in the order they were met.
          const who: [string, number][][] = [
            [['thread', 0]],
            [['cord', -12], ['felt', 12]],
            [['thread', 0], ['block', 12], ['valve', -12]],
            [['button', 24], ['glove', 12], ['thread', 0], ['cello', -12]],
            [['tine', 24], ['bell', 0], ['bowl', 12], ['hymn', 0], ['slate', 24]],
            [['thread', 0], ['bell', 0], ['open', 0], ['piano', -12], ['gilt', 12], ['glove', 12]],
          ];
          const roots = [
            [-12, -5, 4],
            [-15, -3, 0],
            [-7, 0, 5],
            [-5, 2, 11],
          ];
          yield 1.5;
          for (let v = 0; v < 6 + (how === 'tie' ? 2 : 0); v++) {
            const band = who[Math.min(v, 5)];
            for (let i = 0; i < 6; i++) {
              // Whole, at last. Only the one that is never finished still stops short.
              if (!(how === 'hold' && v === 5 && i === 5)) for (const [inst, oct] of band) m.note(inst, TUNE[i] + oct, { gain: 0.95 / Math.sqrt(band.length), dur: RHYTHM[i] * U + 0.4, up: 0.12, down: 0.6, pan: Math.sin(oct + i) * 0.4 });
              if (v > 1 && (i === 0 || i === 3)) for (const k of roots[(v * 2 + (i ? 1 : 0)) % 4]) m.note(v > 3 ? 'hymn' : 'organ', k, { gain: 0.55, dur: 6 * U + 0.6, up: 1, down: 1.4, pan: (k + 2) / 20 });
              yield RHYTHM[i] * U;
            }
            if (v < 2) yield U * 3;
          }
          // How it ends.
          if (how === 'hold') {
            yield 3;
            // Not the note you want. It is still there; it is only that nobody comes down on it.
            m.note('harmonic', 19, { gain: 0.6 });
          } else for (const [i, k] of [-24, -12, -5, 0, 4, 12, 16].entries()) (m.note('open', k, { gain: 0.5, dur: 9, up: 1.5, down: 6, pan: (i - 3) / 5 }), m.note('bell', k + 12, { gain: 0.4, after: i * 0.16 }));
          yield 9;
          // Then it is an ordinary evening.
          for (;;) {
            if (m.chance(0.5)) m.note(m.pick(['thread', 'felt', 'gilt']), m.pick([0, 4, 7, 12, 14]), { gain: 0.4, pan: m.between(-0.6, 0.6) });
            yield m.between(2.5, 7);
          }
        },
      ],
    },
  ],
});

export const bosses: Record<string, Piece> = {
  snarl, carder, dowager, murrey, tinea, provost, pike, treadler, reader, kite, snell,
  'ending-hold': ending('hold'),
  'ending-finish': ending('finish'),
  'ending-tie': ending('tie'),
};
