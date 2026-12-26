/**
 * The great opponents: `boss.<id>.<name>`, as bosses/fight.ts asks for them. For each a throat, made of what it is made of; its warnings, one to a move,
 * under the move's own name (which gesture means what: warn.ts); and `wake`, `hurt` (it gives: the right place), `armour` (it rings: the wrong one, or the
 * wrong moment), `down`, `turn` (a new phase), `end` and `settle` (they part, the second time). None of them screams. Most are comforted, not killed: ends are quiet.
 */
import { air, Biquad, creak, grains, pipe, pluck, ring, rumble, sieve, tone, type Tape } from '../dsp.ts';
import { act, card, type Card, type Shelf } from './kit.ts';
import { clack, cloth, thud } from './shapes.ts';
import { warns, type Throat, type Warn } from './warn.ts';

type Curve = (u: number) => number;
const TAU = Math.PI * 2;
/** Partials that slide together. `parts`: [times the note, loudness]. */
function slide(d: Tape, t: number, dur: number, f: Curve, g: Curve, parts: readonly (readonly [number, number])[]) {
  const i0 = Math.round(t * d.sr),
    n = Math.min(d.x.length - i0, Math.round(dur * d.sr)),
    ph = parts.map(() => d.rand() * TAU),
    edge = 0.012 * d.sr;
  for (let i = 0; i < n; i++) {
    const u = i / n,
      w = (TAU * f(u)) / d.sr;
    let y = 0;
    for (let k = 0; k < parts.length; k++) y += Math.sin((ph[k] += w * parts[k][0])) * parts[k][1];
    d.x[i0 + i] += y * g(u) * Math.min(1, i / edge, (n - i) / edge);
  }
}
/** Rope under load: it catches and slips `rate` times a second, and what it is wound round answers at `f`, which moves. */
function strain(d: Tape, t: number, dur: number, f: Curve, g: Curve, rate: Curve, q = 11) {
  const i0 = Math.round(t * d.sr),
    n = Math.min(d.x.length - i0, Math.round(dur * d.sr)),
    box = [1, 1.62, 2.43].map((k) => ({ k, b: new Biquad() })),
    edge = 0.012 * d.sr;
  let next = 0,
    hit = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    if (i % 32 === 0) for (const { k, b } of box) b.set('bandpass', f(u) * k, q, d.sr);
    if (i >= next) ((hit = 0.65 + 0.35 * d.rand()), (next = i + (d.sr / rate(u)) * (0.9 + 0.2 * d.rand())));
    let y = 0;
    for (const { k, b } of box) y += b.run(hit) / k ** 0.6;
    hit *= 0.86;
    d.x[i0 + i] += y * g(u) * 3 * Math.min(1, i / edge, (n - i) / edge);
  }
}
/** A whole opponent's warnings. */
const all = (id: string, who: Throat, moves: Record<string, Warn>, o: Partial<Card> = {}): Shelf => Object.fromEntries(Object.entries(moves).map(([k, w]) => [`boss.${id}.${k}`, warns(who, w, o)]));

/* ---------- the Snarl: rope, as thick as a leg, with nothing to hold on to but itself ---------- */

const rope: Throat = {
  slide(d, t, dur, k, g) {
    // The fibres, and under them the note of the whole rope, which is what one follows.
    strain(d, t, dur, (u) => 250 * k(u), g, (u) => 44 * k(u));
    slide(d, t, dur, (u) => 125 * k(u), (u) => 0.5 * g(u), [[1, 0.8], [2, 0.7], [3, 0.35], [4, 0.2]]);
  },
  knock(d, t, k, g, gap) {
    pluck(d, t, 78 * k, { gain: 1.1 * g, dur: Math.min(0.45, gap * 1.2 + 0.05), decay: 0.8, dark: 0.55, at: 0.3, bend: 1.12 });
    thud(d, t, 170 * k, Math.min(0.32, gap + 0.06), 0.9 * g);
    clack(d, t, 300 * k, 0.45 * g, 0.09);
  },
  tock(d, t, k, g) {
    clack(d, t, 420 * k, 1.4 * g, 0.14);
    thud(d, t, 240, 0.1, 0.9 * g);
  },
};
const snarl: Shelf = {
  ...all('snarl', rope, {
    slap: { way: 'beat', long: 0.85, beat: 0.28 },
    sweep: { way: 'jump', long: 0.85 },
    twist: { way: 'duck', long: 1 },
    clap: { way: 'away', long: 0.95, k: 1.25, pairs: true },
    drop: { way: 'away', long: 1.15, k: 0.75, comes: 'above' },
    bulge: { way: 'jump', long: 0.45, k: 0.8, far: 3 },
    swing: { way: 'away', long: 1.15, comes: 'past' },
    fish: { way: 'beat', long: 0.95, k: 1.3, beat: 0.26 },
    haul: { way: 'away', long: 0.95, k: 0.9, comes: 'along' },
    whip: { way: 'jump', long: 0.75, k: 1.4 },
    pound: { way: 'beat', long: 0.95, k: 0.75, beat: 0.26 },
  }),
  /** Turn over turn pulling tight, from the inside out, and it has got up. */
  'boss.snarl.wake': card(-15, (d, long) => {
    strain(d, 0, long * 0.86, (u) => 120 + 190 * u * u, (u) => 0.3 + 0.7 * u, (u) => 7 + 45 * u * u);
    slide(d, 0, long * 0.86, (u) => 48 + 42 * u, (u) => 0.5 * u, [[1, 1], [2, 0.6], [3, 0.3]]);
    for (const u of [0.42, 0.62, 0.76, 0.86]) (pluck(d, long * u, 60 + 40 * u, { gain: 0.9, dur: long * 0.2, dark: 0.6, at: 0.3 }), thud(d, long * u, 120, 0.2, 0.8 * u));
    return long;
  }, { rank: 8, takes: 1, loose: 0, reach: 70, long: 2.8 }),
  'boss.snarl.squeeze': card(-15, (d) => (strain(d, 0, 0.8, (u) => 330 - 90 * u, (u) => 1 - 0.7 * u, (u) => 60 - 42 * u), cloth(d, 0, 0.5, 0.25, 420), 0.82), { rank: 8 }),
  /** Loose turns: it goes in. */
  'boss.snarl.hurt': card(-18, (d) => (thud(d, 0, 125, 0.2, 1), air(d, 0, { f0: 620, f1: 240, q: 0.6, dur: 0.16, gain: 0.7, attack: 0.008 }), sieve(d, 'lowpass', 900), 0.24), { rank: 7, takes: 3 }),
  /** A turn so tight that it is as good as wire. */
  'boss.snarl.armour': card(-18, (d) => (pluck(d, 0, 392, { gain: 1, dur: 0.8, decay: 3, dark: 0.05, at: 0.08 }), pluck(d, 0, 587, { gain: 0.7, dur: 0.7, decay: 3, dark: 0.05, at: 0.08 }), ring(d, 0, 'plank', 980, { dur: 0.3, gain: 1, loose: 0.02 }), sieve(d, 'highpass', 300), 0.75), { rank: 7, takes: 3 }),
  /** All of it at once, on to the floor, and the last few turns after. */
  'boss.snarl.down': card(-13.5, (d) => {
    thud(d, 0, 105, 0.5, 1.4);
    rumble(d, 0, { dur: 0.7, f: 260, gain: 0.7, up: 0.01 });
    for (const [t, g] of [[0.16, 0.7], [0.3, 0.5], [0.4, 0.35], [0.52, 0.2]]) (thud(d, t, 130, 0.16, g), cloth(d, t, 0.14, g * 0.3, 420));
    return 0.9;
  }, { rank: 8, reach: 60 }),
  /** It lets go of one thing after another. */
  'boss.snarl.turn': card(-14.5, (d) => {
    for (const [i, t] of [0, 0.34, 0.62, 0.84].entries()) (pluck(d, t, 52 * 1.19 ** i, { gain: 1.2, dur: 0.8, dark: 0.4, at: 0.25, bend: 1.2 }), clack(d, t, 260 + 60 * i, 0.8, 0.1));
    strain(d, 0.9, 0.8, (u) => 180 + 160 * u, (u) => 0.7 * (1 - u * 0.4), (u) => 22 + 40 * u);
    return 1.8;
  }, { rank: 8, takes: 1, reach: 70 }),
  /** Rope slipping through rope, slower, until there is only the loose end; and somebody touches that. */
  'boss.snarl.end': card(-24, (d) => {
    creak(d, 0, { dur: 1.5, rate: [24, 4], f: [170, 280, 430], gain: 0.6, up: 0.1, down: 0.8 });
    cloth(d, 0.1, 1.5, 0.35, 320);
    pluck(d, 1.95, 196, { gain: 0.7, dur: 1.3, dark: 0.6 });
    return 3.2;
  }, { rank: 8, takes: 1, loose: 0 }),
  'boss.snarl.settle': card(-25, (d) => (cloth(d, 0, 0.8, 0.35, 320), pluck(d, 0.5, 196, { gain: 0.7, dur: 1.2, dark: 0.6 }), pluck(d, 0.78, 294, { gain: 0.45, dur: 1.2, dark: 0.6 }), 2), { rank: 6, takes: 1, loose: 0 }),
};

/* ---------- Mr Snell: two blades and a pocket watch ---------- */

const edge = [[1, 0.8], [1.83, 0.55], [2.71, 0.35], [3.17, 0.22]] as const;
const blades: Throat = {
  slide(d, t, dur, k, g) {
    slide(d, t, dur, (u) => 940 * k(u), g, edge);
    // Two of them, a hair apart: that is what makes it steel and not a flute. No louder and no further: they would throb, and throbbing means 'duck'.
    slide(d, t, dur, (u) => 942 * k(u), (u) => 0.3 * g(u), edge);
    air(d, t, { f0: 3400 * k(0), f1: 3400 * k(1), q: 2, dur, gain: 0.5, up: 0.02, down: 0.02 });
  },
  knock(d, t, k, g, gap) {
    // The tape measure's catch, and the watch.
    ring(d, t, 'blade', 1500 * k, { dur: Math.min(0.26, gap + 0.06), gain: 1.3 * g, loose: 0.004 });
    clack(d, t, 820 * k, 0.5 * g, 0.07);
  },
  tock(d, t, k, g) {
    clack(d, t, 700 * k, 3 * g, 0.1);
    ring(d, t, 'blade', 2300 * k, { dur: 0.16, gain: 1.4 * g });
  },
  weight(d, t, dur, g) {
    slide(d, t, dur, (u) => 62 + 62 * u * u, (u) => 1.5 * g(u), [[1, 1], [2, 0.7], [3, 0.35], [4, 0.2]]);
  },
};
const snell: Shelf = {
  ...all('snell', blades, {
    nod: { way: 'beat', long: 0.9, beat: 0.24 },
    nod2: { way: 'beat', long: 0.65, beat: 0.24, k: 1.25 },
    point: { way: 'away', long: 1 },
    stride: { way: 'jump', long: 0.95, far: 2.2 },
    needle: { way: 'away', long: 1.15, k: 1.5, pairs: true },
    round: { way: 'duck', long: 0.95 },
    round2: { way: 'duck', long: 0.8, k: 1.2 },
    clean: { way: 'jump', long: 1.6, heavy: true },
    // Steel cuts through anything, and hurts if it is as loud as rope.
  }, { level: -13.5 }),
  /** He winds his watch, and is ready. */
  'boss.snell.wake': card(-17, (d, long) => {
    grains(d, 0, { dur: long * 0.4, rate: [16, 26], f: [2100, 2800], spread: 0.08, gain: [0.35, 0.5], len: 0.014, loose: 0.08 });
    for (let t = long * 0.48; t < long * 0.8; t += 0.2) ring(d, t, 'blade', 2500, { dur: 0.05, gain: 0.5 });
    slide(d, long * 0.45, long * 0.5, (u) => 620 + 420 * u, (u) => 0.7 * u * u, edge);
    ring(d, long * 0.95 - 0.04, 'blade', 1046, { dur: Math.max(0.05, long * 0.05 + 0.03), gain: 0.8 });
    return long;
  }, { rank: 8, takes: 1, loose: 0, reach: 60, long: 2.8 }),
  /** Waistcoat. */
  'boss.snell.hurt': card(-18, (d) => (thud(d, 0, 210, 0.13, 1), air(d, 0, { f0: 900, f1: 380, q: 0.6, dur: 0.13, gain: 0.9, attack: 0.006 }), sieve(d, 'lowpass', 1300), 0.18), { rank: 7, takes: 3 }),
  /** Steel. */
  'boss.snell.armour': card(-18, (d) => (ring(d, 0, 'blade', 1760, { dur: 0.7, gain: 1, loose: 0.006 }), 0.7), { rank: 7, takes: 3 }),
  'boss.snell.down': card(-14.5, (d) => {
    for (const [t, f, g] of [[0, 880, 1], [0.13, 1250, 0.6], [0.24, 1010, 0.45], [0.33, 1420, 0.3], [0.4, 1180, 0.2]]) ring(d, t, 'blade', f, { dur: 0.4, gain: g, loose: 0.02 });
    thud(d, 0, 150, 0.25, 1);
    return 0.85;
  }, { rank: 8, reach: 60 }),
  /** Both blades, one after the other, opened further than before. */
  'boss.snell.turn': card(-15, (d) => {
    for (const [t, f] of [[0, 587], [0.5, 784]] as const) (slide(d, t, 0.45, (u) => f * (0.94 + 0.06 * u), (u) => u * u, edge), ring(d, t + 0.45, 'blade', f, { dur: 1.3, gain: 0.7 }));
    for (let i = 0; i < 4; i++) ring(d, 1.1 + i * 0.25, 'blade', 2500, { dur: 0.05, gain: 0.35 });
    return 2.2;
  }, { rank: 8, takes: 1, loose: 0, reach: 60 }),
  /** The watch, slower; the shears, shut once, gently; and the watch has stopped. */
  'boss.snell.end': card(-25, (d) => {
    for (const t of [0, 0.4, 0.86, 1.42]) ring(d, t, 'blade', 2400, { dur: 0.05, gain: 0.5 });
    slide(d, 1.7, 0.5, (u) => 700 - 160 * u, (u) => 0.4 * Math.sin(Math.PI * u), edge);
    clack(d, 2.2, 520, 0.6, 0.09);
    ring(d, 2.2, 'blade', 523, { dur: 1, gain: 0.4, dull: 0.4 });
    return 3.2;
  }, { rank: 8, takes: 1, loose: 0 }),
  'boss.snell.settle': card(-25, (d) => (ring(d, 0, 'blade', 523, { dur: 1, gain: 0.5, dull: 0.4 }), ring(d, 0.35, 'blade', 784, { dur: 1.1, gain: 0.4, dull: 0.4 }), 1.5), { rank: 6, takes: 1, loose: 0 }),
  /** His blow: all of the shears, shut. The scissor birds have the small one. */
  'shears.snip': act((d) => (air(d, 0, { f0: 2400, f1: 5200, q: 1.4, dur: 0.06, gain: 0.9, up: 0.05, down: 0.01 }), ring(d, 0.05, 'blade', 1320, { dur: 0.35, gain: 1.2 }), clack(d, 0.05, 480, 1, 0.08), 0.42), { level: -14, rank: 8 }),
  /** Twelve metres of new cloth, thrown across and beaten up. */
  'reed.swish': act((d) => (air(d, 0, { f0: 500, f1: 1900, q: 0.8, dur: 0.5, gain: 0.8, up: 0.3, down: 0.15 }), grains(d, 0.1, { dur: 0.4, rate: [60, 120], f: [1800, 2600], spread: 0.3, gain: [0.1, 0.3], len: 0.008 }), thud(d, 0.5, 130, 0.25, 1), clack(d, 0.5, 340, 0.8, 0.14), 0.8), { level: -18, rank: 6, reach: 60 }),
};

/* ---------- the Treadler: an old woman, humming, at the bottom of a pond. Everything over 460 Hz stays in the water, so there is hardly anything there ---------- */

const mm = [[1, 0.9], [2, 0.6], [3, 0.22], [4, 0.08]] as const;
const gulp = (d: Tape, t: number, f: number, g: number) => tone(d, t, { f0: f, f1: f * 2.1, dur: 0.09, gain: g, attack: 0.012 });
const water: Throat = {
  slide(d, t, dur, k, g) {
    slide(d, t, dur, (u) => 150 * k(u) * (1 + 0.012 * Math.sin(TAU * 5 * u * dur)), g, mm);
    air(d, t, { f0: 300 * k(0), f1: 300 * k(1), q: 2.5, dur, gain: 0.5, up: 0.03, down: 0.03 });
  },
  knock(d, t, k, g, gap) {
    // Stones, and the water making way for them.
    tone(d, t, { f0: 300 * k, f1: 215 * k, dur: Math.min(0.42, gap + 0.08), gain: 1.2 * g, attack: 0.003 });
    tone(d, t, { f0: 150 * k, f1: 90 * k, dur: Math.min(0.42, gap + 0.08), gain: g });
    gulp(d, t + 0.03, 210 * k, 0.4 * g);
  },
  breath(d, t, dur, k, g) {
    const i0 = Math.round(t * d.sr),
      n = Math.round(dur * d.sr),
      a = new Biquad(),
      b = new Biquad();
    for (let i = 0; i < n; i++) {
      const u = i / n;
      if (i % 64 === 0) (a.set('bandpass', 190 * k * (1 + u), 0.8, d.sr), b.set('lowpass', 520 * k, 0.7, d.sr));
      d.x[i0 + i] += b.run(a.run(d.rand() * 2 - 1)) * 5 * g(u) * Math.min(1, i / 600);
    }
  },
  tock(d, t, k, g) {
    ring(d, t, 'pan', 210 * k, { dur: 0.22, gain: 3 * g, dull: 0.15 });
    tone(d, t, { f0: 330, f1: 260, dur: 0.14, gain: 1.8 * g, attack: 0.002 });
  },
};
/** Bubbles on their way up. */
const bubbles = (d: Tape, t: number, dur: number, rate: [number, number], g: number) => grains(d, t, { dur, rate, f: [190, 270], spread: 0.35, gain: [g, g * 0.5], len: 0.09, loose: 0.8, sort: 'bubble' });
const deep = { reach: 85, level: -10 };
const treadler: Shelf = {
  ...all('treadler', water, {
    stamp: { way: 'jump', long: 1.4, k: 0.85, far: 2.4 },
    draw: { way: 'away', long: 2, k: 0.8 },
    stones: { way: 'away', long: 1.6, k: 1.15, pairs: true },
    flap: { way: 'jump', long: 1.2, k: 1.05, far: 2.1 },
    puff: { way: 'behind', long: 1.3 },
    pat: { way: 'beat', long: 1.45, k: 1.1, beat: 0.32 },
    brush: { way: 'jump', long: 1.25, k: 1.2, far: 1.9 },
    shrug: { way: 'jump', long: 1.2, k: 0.95, far: 2.6 },
  }, deep),
  /** Hm? */
  'boss.treadler.wake': card(-13, (d, long) => {
    slide(d, 0, long * 0.6, (u) => 105 - 12 * u, (u) => Math.sin(Math.PI * u) ** 0.6, mm);
    slide(d, long * 0.64, long * 0.34, (u) => 125 + 70 * u * u, (u) => Math.sin(Math.PI * u) ** 0.5, mm);
    bubbles(d, 0, long * 0.9, [5, 12], 0.35);
    return long;
  }, { rank: 8, takes: 1, loose: 0, reach: 85, long: 2.6 }),
  /** Iron, or the back of her hand. */
  'boss.treadler.armour': card(-14, (d) => (ring(d, 0, 'pan', 230, { dur: 0.9, gain: 1, loose: 0.01 }), ring(d, 0, 'stone', 420, { dur: 0.25, gain: 0.6 }), 0.8), { rank: 7, takes: 3, reach: 70 }),
  'boss.treadler.down': card(-13, (d) => (tone(d, 0, { f0: 150, f1: 60, dur: 0.6, gain: 1.2, attack: 0.02 }), rumble(d, 0, { dur: 0.8, f: 260, gain: 0.7, up: 0.03 }), bubbles(d, 0.1, 0.7, [22, 8], 0.4), 0.95), { rank: 8, reach: 85 }),
  /** Oh. */
  'boss.treadler.turn': card(-12, (d) => (slide(d, 0, 0.8, (u) => 150 + 75 * Math.sin(Math.PI * Math.min(1, u * 1.3)), (u) => Math.sin(Math.PI * u) ** 0.5, mm), bubbles(d, 0.1, 0.8, [20, 9], 0.4), 1), { rank: 8, takes: 1, loose: 0, reach: 85 }),
  /** Somebody lets out a breath that has been held for eleven generations. It goes up. */
  'boss.treadler.end': card(-19, (d) => {
    slide(d, 0, 2.3, (u) => 165 * 0.72 ** u, (u) => 0.8 * Math.sin(Math.PI * Math.sqrt(u)) ** 0.8, mm);
    pipe(d, 0, 180, { dur: 2.4, gain: 0.4, breath: 1, up: 0.5, down: 1.6, sag: 0.8 });
    bubbles(d, 0.3, 2.6, [16, 3], 0.35);
    return 3.1;
  }, { rank: 8, takes: 1, loose: 0, reach: 85 }),
  'boss.treadler.settle': card(-19, (d) => (slide(d, 0, 0.5, () => 165, (u) => Math.sin(Math.PI * u) ** 0.6, mm), slide(d, 0.5, 1, (u) => 220 - 6 * u, (u) => Math.sin(Math.PI * Math.sqrt(u)), mm), bubbles(d, 0.6, 1, [8, 3], 0.3), 1.7), { rank: 6, takes: 1, loose: 0, reach: 85 }),
};

export const foes: Shelf = {
  ...snarl,
  ...snell,
  ...treadler,
  /** A cord as thick as a wrist, parting. */
  snap: act((d) => (air(d, 0, { f0: 2600, f1: 700, q: 0.7, dur: 0.05, gain: 1.4, attack: 0.0007 }), pluck(d, 0, 147, { gain: 1, dur: 0.4, dark: 0.15, at: 0.1, bend: 1.4 }), thud(d, 0, 200, 0.12, 0.7), 0.42), { level: -17, rank: 6, takes: 3, reach: 50 }),
};
