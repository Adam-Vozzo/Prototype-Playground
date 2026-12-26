/** Rooms, as they sound when somebody claps. Pure: makes the two channels a convolver wants. */
import { Biquad, random } from './dsp.ts';

export type Space = 'small' | 'hall' | 'shaft' | 'sky' | 'soft' | 'nave' | 'tank' | 'works';
interface Room {
  /** Seconds to nothing. */
  tail: number;
  /** Hz: where the walls start to swallow, at the start of the tail and the end. */
  bright: [number, number];
  /** Metres to the walls that answer first. */
  walls: number[];
  /** How loud those are against the tail. */
  early: number;
  /** A flutter between two walls: metres apart, how many times. */
  flutter?: [number, number];
  /** Seconds before the tail. */
  late: number;
  /** Seems this loud against the dry sound. */
  level: number;
}
export const spaces: Record<Space, Room> = {
  small: { tail: 0.55, bright: [5200, 1600], walls: [2.1, 2.9, 3.7, 5.2], early: 0.9, late: 0.004, level: 0.75 },
  soft: { tail: 0.32, bright: [2400, 700], walls: [3, 4.6], early: 0.4, late: 0.004, level: 0.4 },
  hall: { tail: 2.3, bright: [4200, 900], walls: [7, 9.5, 13, 17], early: 0.5, late: 0.02, level: 1 },
  works: { tail: 1.7, bright: [6000, 1900], walls: [4.5, 6.2, 9, 12.5, 14], early: 0.8, late: 0.01, level: 0.95 },
  nave: { tail: 4.2, bright: [5200, 1300], walls: [14, 19, 27], early: 0.35, late: 0.035, level: 1.1 },
  shaft: { tail: 2.9, bright: [3400, 800], walls: [3.5, 4.1], early: 0.7, flutter: [11, 9], late: 0.03, level: 1.05 },
  /** Nothing comes back but one far wall. */
  sky: { tail: 1.6, bright: [1500, 380], walls: [48, 71], early: 1.6, late: 0.12, level: 0.42 },
  tank: { tail: 2.8, bright: [1300, 420], walls: [5, 8, 11], early: 0.6, late: 0.008, level: 1.1 },
};
/** What each place is lined with, when size alone doesn't say. */
const lining: Record<string, Partial<Record<'small' | 'hall' | 'shaft' | 'sky', Space>>> = {
  drifts: { small: 'soft', hall: 'soft' },
  moth: { small: 'soft', hall: 'soft', shaft: 'small' },
  roll: { small: 'soft', hall: 'small' },
  dye: { small: 'works', hall: 'works' },
  cards: { hall: 'works' },
  harness: { hall: 'nave', shaft: 'nave' },
  treadles: { small: 'tank', hall: 'tank', shaft: 'tank' },
  reed: { hall: 'nave', shaft: 'shaft' },
};
/** `size` in metres: width, height, depth. */
export function spaceOf(region: string, [w, h, d]: readonly [number, number, number], open = false): Space {
  const kind = open ? 'sky' : h > 2.2 * Math.max(w, d) || (h > 24 && h > 1.4 * Math.max(w, d)) ? 'shaft' : w * h * d < 2600 ? 'small' : 'hall';
  return lining[region]?.[kind] ?? kind;
}
export function impulse(kind: Space, sr: number): [Float32Array, Float32Array] {
  const r = spaces[kind],
    n = Math.ceil(r.tail * 1.05 * sr),
    out: Float32Array[] = [];
  for (let c = 0; c < 2; c++) {
    const rand = random(977 + c * 131 + kind.length * 17),
      x = new Float32Array(n),
      low = new Biquad(),
      low2 = new Biquad(),
      late = Math.round(r.late * sr);
    let tail = 0;
    for (let i = late; i < n; i++) {
      const u = (i - late) / (n - late),
        s = (i - late) / sr;
      if (i % 64 === 0) {
        const f = r.bright[0] * (r.bright[1] / r.bright[0]) ** Math.sqrt(u);
        low.set('lowpass', f, 0.6, sr);
        low2.set('highpass', 110, 0.6, sr);
      }
      // Sixty dB down by the end, and it takes a moment to build.
      x[i] = low2.run(low.run(rand() * 2 - 1)) * 10 ** ((-3 * s) / r.tail) * Math.min(1, s / 0.012) * (1 - u * u * u);
      tail += x[i] * x[i];
    }
    const k = 1 / Math.sqrt(tail || 1);
    for (let i = 0; i < n; i++) x[i] *= k;
    // The first things to come back: single walls, a little different on each side.
    const hit = (metres: number, g: number, dull: number) => {
      const at = Math.round((metres / 171.5) * sr * (c ? 1.07 : 1)),
        w = Math.max(2, Math.round((sr / 9000) * (1 + dull)));
      for (let j = 0; j < w * 2 && at + j < n; j++) x[at + j] += (g * (0.5 - 0.5 * Math.cos((Math.PI * j) / w))) / w;
    };
    r.walls.forEach((m, i) => hit(m, (r.early * 0.5) / (1 + i * 0.35), kind === 'sky' ? 14 : 2 + i));
    if (r.flutter) for (let i = 1; i <= r.flutter[1]; i++) hit(r.flutter[0] * i, 0.4 * 0.72 ** i, 2 + i);
    out.push(x);
  }
  // The same energy whatever the shape; then as loud as that sort of room is.
  let e = 0;
  for (const x of out) for (const v of x) e += v * v;
  const g = (r.level * 1.1) / Math.sqrt(e / 2);
  for (const x of out) for (let i = 0; i < x.length; i++) x[i] *= g;
  return out as [Float32Array, Float32Array];
}
