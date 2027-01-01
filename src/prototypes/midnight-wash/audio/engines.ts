import type { CarId } from '../core/types';

/** What an engine is made of. Read by engine.worklet.js. Fractions are of one full cycle (two turns of the crank). */
export interface EngineVoice {
  seed: number;
  /** When each cylinder fires, how loud it is, how much longer its runner is (seconds), and which pipe it goes down. */
  fire: number[]; even: number[]; late: number[]; bank: number[];
  /** How long one puff lasts, and the average of all the intake strokes (so it can be taken away). */
  width: number; mean: number;
  /** Sharpness of the puff off and on the throttle. */
  hard: [number, number];
  idle: number; red: number;
  /** Echo time in ms, how much comes back, how dull. One or two pipes. */
  pipes: [number, number, number][];
  /** [Hz, Q, level] of box, floor and boot. They stay put while the revs climb. */
  formants: [number, number, number][];
  direct: number;
  /** How much brighter than the pressure inside the pipe it sounds from outside. */
  edge: number;
  /** Silencer opening in Hz, shut and open. */
  dark: number; bright: number;
  drive: number; breath: number;
  /** Airbox: low Hz, high Hz, level, share of the high one. */
  intake: [number, number, number, number];
  /** Unevenness at idle. */
  lope: number;
  crackle: number;
  turbo: number; whistle: [number, number]; flutter: number;
  gain: number;
}

const make = (n: number, v: Omit<EngineVoice, 'fire' | 'even' | 'late' | 'bank' | 'mean'> & Partial<Pick<EngineVoice, 'even' | 'late' | 'bank'>>): EngineVoice => {
  const fire = Array.from({ length: n }, (_, i) => i / n), even = v.even ?? fire.map(() => 1);
  return { ...v, fire, even, late: v.late ?? fire.map(() => 0), bank: v.bank ?? fire.map((_, i) => i % 2), mean: even.reduce((a, b) => a + b, 0) * 0.3 * (2 / Math.PI) };
};

export const ENGINES: Record<string, EngineVoice> = {
  // Light twin-cam four on open throttles. A dry rasp low down; past two thirds the airbox takes over and it sings.
  hachi: make(4, {
    seed: 11, even: [1, 0.9, 1.05, 0.93], late: [0, 2.2e-4, 1e-4, 3.4e-4], bank: [0, 0, 0, 0], width: 0.17, hard: [0.2, 0.8], idle: 900, red: 7900,
    pipes: [[5.6, 0.5, 1500]], formants: [[210, 1.4, 0.35], [520, 1.8, 0.8], [1080, 2, 0.9], [2100, 2.2, 0.55]], edge: 2.6, direct: 0.35, dark: 650, bright: 4200, drive: 1.1, breath: 0.5, intake: [360, 1150, 0.5, 0.7], lope: 0.7, crackle: 0.8, turbo: 0, whistle: [0, 0], flutter: 0, gain: 0.155,
  }),
  // Old straight six on carburettors: two pipes of three, a burble at low revs and a silky moan on top.
  kitsune: make(6, {
    seed: 23, even: [1, 0.82, 0.96, 0.86, 1.04, 0.8], late: [0, 5e-4, 2e-4, 6e-4, 1e-4, 4e-4], width: 0.15, hard: [0.1, 0.65], idle: 750, red: 7300,
    pipes: [[8.8, 0.55, 1200], [9.7, 0.55, 1200]], formants: [[130, 1.4, 0.6], [310, 1.8, 0.55], [690, 1.9, 0.8], [1450, 2, 0.5]], edge: 1.8, direct: 0.35, dark: 540, bright: 3300, drive: 0.9, breath: 0.35, intake: [230, 760, 0.62, 0.6], lope: 1, crackle: 1, turbo: 0, whistle: [0, 0], flutter: 0, gain: 0.265,
  }),
  // Two rotors, two turbos. Long hard puffs with nothing between them: braap at idle, a buzz that climbs for ever, a whistle over it.
  suisei: make(4, {
    seed: 37, even: [1, 0.72, 1.06, 0.76], late: [0, 3e-4, 1e-4, 5e-4], bank: [0, 0, 0, 0], width: 0.2, hard: [0.45, 1], idle: 850, red: 8900,
    pipes: [[6.9, 0.62, 1900]], formants: [[175, 1.5, 0.45], [560, 2.2, 0.8], [1240, 2.2, 0.7], [2350, 2.4, 0.4]], edge: 2.2, direct: 0.35, dark: 650, bright: 3700, drive: 1.6, breath: 0.4, intake: [290, 900, 0.25, 0.5], lope: 1.9, crackle: 1.1, turbo: 0.8, whistle: [3000, 0.02], flutter: 0.5, gain: 0.185,
  }),
  // Big turbo six. All chest: a growl with the half-orders showing, and the turbo sneezing when you lift.
  raijin: make(6, {
    seed: 41, even: [1.08, 0.78, 1, 0.74, 1.05, 0.82], late: [0, 7e-4, 2e-4, 9e-4, 3e-4, 6e-4], width: 0.15, hard: [0.2, 0.8], idle: 820, red: 7700,
    pipes: [[7.7, 0.6, 1350], [8.9, 0.6, 1350]], formants: [[100, 1.4, 0.9], [235, 1.9, 0.6], [560, 2, 0.75], [1180, 2.2, 0.55]], edge: 2.2, direct: 0.35, dark: 560, bright: 3000, drive: 1.7, breath: 0.5, intake: [180, 620, 0.3, 0.5], lope: 1.1, crackle: 0.7, turbo: 1, whistle: [2500, 0.014], flutter: 1.2, gain: 0.245,
  }),
  // Three tiny cylinders doing their best.
  hako: make(3, {
    seed: 53, even: [1, 0.8, 0.92], late: [0, 4e-4, 2e-4], bank: [0, 0, 0], width: 0.18, hard: [0.2, 0.75], idle: 950, red: 8700,
    pipes: [[4.4, 0.5, 1700]], formants: [[240, 1.6, 0.35], [600, 2, 0.8], [1300, 2.2, 0.75], [2350, 2.4, 0.35]], edge: 2.6, direct: 0.35, dark: 680, bright: 3600, drive: 0.9, breath: 0.3, intake: [420, 1300, 0.35, 0.5], lope: 1.3, crackle: 0.35, turbo: 0, whistle: [0, 0], flutter: 0, gain: 0.21,
  }),
};

/** What somebody's done to theirs. Two people with the same car still don't sound alike: `size` is how big the pipes and the box behind them are, and the rest is × what the car came with. */
interface Tune { size: number; idle: number; red: number; rough?: number; dark?: number; bright?: number; drive?: number; breath?: number; honk?: number; lope?: number; crackle?: number; whistle?: [number, number]; flutter?: number; cylinders?: number; edge?: number; gain?: number }
const TUNES: Record<string, Tune> = {
  // The night nurse's little car, serviced on the dot. A sewing machine.
  aoi: { size: 0.68, idle: 1.05, red: 1.2, rough: 0.3, drive: 0.6, crackle: 0, honk: 0.6, edge: 0.8, gain: 1.2 },
  // The fish van on the same three cylinders: a hole in the exhaust and no time to fix it.
  nami: { size: 1.25, idle: 0.9, red: 0.92, rough: 1.9, dark: 0.9, bright: 1.05, drive: 2, lope: 1.6, crackle: 2.5, gain: 0.84 },
  // Thirty years of buses. It chugs.
  ogawa: { size: 1.55, idle: 0.6, red: 0.52, rough: 1.7, dark: 0.75, bright: 0.6, drive: 1.3, breath: 1.6, whistle: [900, 0.02], flutter: 0, lope: 1.4, cylinders: 4, gain: 1.1 },
  // The twins. The older one's is silk; the younger one's has no silencer.
  rin: { size: 0.92, idle: 1.05, red: 1.04, rough: 0.2, drive: 0.6, crackle: 0.1, honk: 0.8, bright: 0.85, gain: 1.06 },
  ran: { size: 1.02, idle: 1.1, red: 1.14, rough: 1.7, bright: 1.35, dark: 1.3, drive: 2.2, crackle: 3, honk: 1.7, edge: 1.3, gain: 0.64 },
  // Every record too low.
  baku: { size: 1.6, idle: 0.8, red: 0.8, rough: 1.2, dark: 0.55, bright: 0.5, drive: 1.8, breath: 0.6, honk: 0.6, gain: 0.91 },
  // Rain on an umbrella: more air than engine.
  amamiya: { size: 1.05, idle: 1, red: 0.78, rough: 0.4, bright: 0.7, dark: 0.9, drive: 0.35, breath: 5, whistle: [1700, 0.05], flutter: 0.6, gain: 1.07 },
  // Hers is in tune.
  koto: { size: 0.72, idle: 1.05, red: 1.12, rough: 0, drive: 0.7, crackle: 0, breath: 0.3, whistle: [4200, 0.006], flutter: 0, edge: 0.8 },
  // Older than the road, on whatever's in the tin.
  morita: { size: 1.75, idle: 0.75, red: 0.62, rough: 2.8, dark: 0.6, bright: 0.45, drive: 1.6, lope: 3, crackle: 2.2, honk: 0.7 },
  // Tow truck: a whistle you could hang washing on, and a sneeze after it.
  tetsu: { size: 1.05, idle: 0.85, red: 0.92, bright: 1.25, rough: 1.4, drive: 1.5, whistle: [3300, 0.055], flutter: 2.6, breath: 1.6, gain: 0.72 },
  // Always looking up. The airbox does the talking.
  hoshino: { size: 1.3, idle: 0.9, red: 0.94, rough: 0.4, drive: 0.5, breath: 0.5, honk: 3, crackle: 0.2, dark: 0.7, bright: 0.6, gain: 1.12 },
  // Black, polished, forty years of never being late.
  kuroda: { size: 1.5, idle: 0.72, red: 0.62, rough: 0.25, dark: 0.5, bright: 0.5, drive: 0.7, breath: 0.6, crackle: 0, whistle: [1500, 0.01], flutter: 0.3 },
  // All top end. You can hear him two bends away.
  yagi: { size: 0.78, idle: 1.2, red: 1.3, rough: 0.8, bright: 1.35, dark: 1.2, drive: 1.6, honk: 1.9, crackle: 2, edge: 1.2, gain: 0.78 },
  // One long high note, and nothing under it.
  shirakawa: { size: 0.66, idle: 1.1, red: 1.32, rough: 0.1, bright: 0.95, dark: 1.1, drive: 0.6, breath: 0.8, crackle: 0, whistle: [5200, 0.03], flutter: 0, edge: 0.7 },
};
/** A rival's own engine, always the same one. */
export function voiceFor(rival: string, car: CarId): EngineVoice {
  const v = voiceOf(car), T = TUNES[rival]; if (!T) return v;
  const mean = v.even.reduce((a, b) => a + b, 0) / v.even.length, x = (k: number | undefined): number => k ?? 1, n = T.cylinders ?? v.fire.length;
  const even = Array.from({ length: n }, (_, i) => mean + (v.even[i % v.even.length]! - mean) * x(T.rough)), sum = even.reduce((a, b) => a + b, 0);
  return {
    ...v, seed: v.seed + rival.length * 17 + rival.charCodeAt(0), fire: even.map((_, i) => i / n), even, late: even.map((_, i) => v.late[i % v.late.length]! * x(T.rough)), bank: even.map((_, i) => v.bank[i % v.bank.length]!), mean: sum * 0.3 * (2 / Math.PI),
    idle: v.idle * T.idle, red: v.red * T.red, pipes: v.pipes.map(([ms, back, dull]): [number, number, number] => [ms * T.size, back, dull * x(T.bright)]), formants: v.formants.map(([f, q, g]): [number, number, number] => [f / T.size, q, g]),
    dark: v.dark * x(T.dark), bright: v.bright * x(T.bright), drive: v.drive * x(T.drive), breath: v.breath * x(T.breath), edge: v.edge * x(T.edge), intake: [v.intake[0] / T.size, v.intake[1] / T.size, v.intake[2] * x(T.honk), v.intake[3]],
    lope: v.lope * x(T.lope), crackle: v.crackle * x(T.crackle), turbo: T.whistle ? 1 : v.turbo, whistle: T.whistle ?? v.whistle, flutter: T.flutter ?? v.flutter, gain: v.gain * x(T.gain),
  };
}

/** Rivals drive something of their own. Anything without a voice gets one by its name, always the same. */
export function voiceOf(id: CarId): EngineVoice {
  const v = ENGINES[id]; if (v) return v;
  const all = Object.values(ENGINES); let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return all[h % 4]!;
}

/**
 * For browsers without AudioWorklet: the same firing order as two wavetables, run through the same resonances. Duller, never silent.
 * Harmonic k of the cycle (k/2 per turn) gets what the puffs add up to there.
 */
export function wave(ctx: BaseAudioContext, v: EngineVoice): PeriodicWave {
  const N = 96, re = new Float32Array(N), im = new Float32Array(N);
  for (let k = 1; k < N; k++) {
    const roll = (1 - (k / N) ** 2) ** 2 / (1 + Math.pow((k * v.width) / 1.5, 2.6));
    v.fire.forEach((f, i) => { const a = 2 * Math.PI * k * f; re[k]! += Math.cos(a) * v.even[i]! * roll; im[k]! += Math.sin(a) * v.even[i]! * roll; });
  }
  return ctx.createPeriodicWave(re, im);
}
