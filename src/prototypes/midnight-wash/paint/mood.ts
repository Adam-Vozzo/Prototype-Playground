import { clamp, lerp } from '../core/rng';
import type { Mood, PlaceId, Rgb, Weather } from '../core/types';

/** The night in colours. Minutes after 21:00. */
const KEYS: [number, Mood][] = [
  [0, { zenith: [0.035, 0.06, 0.17], mid: [0.1, 0.15, 0.32], horizon: [0.42, 0.3, 0.38], glow: [0.95, 0.5, 0.28], haze: [0.16, 0.17, 0.31], hazeDensity: 0.0011, ambientUp: [0.2, 0.27, 0.5], ambientDown: [0.17, 0.13, 0.17], key: [0.3, 0.38, 0.6], keyDir: [-0.5, 0.6, -0.4], lamp: [1, 0.62, 0.3], cloudLit: [0.52, 0.42, 0.52], cloudShade: [0.1, 0.13, 0.27], cloudCover: 0.5, stars: 0.35, windows: 0.75, electric: 1 }],
  [180, { zenith: [0.012, 0.026, 0.085], mid: [0.035, 0.07, 0.17], horizon: [0.13, 0.17, 0.28], glow: [0.6, 0.42, 0.34], haze: [0.07, 0.1, 0.19], hazeDensity: 0.0012, ambientUp: [0.13, 0.19, 0.36], ambientDown: [0.12, 0.1, 0.13], key: [0.36, 0.46, 0.66], keyDir: [0.2, 0.85, -0.4], lamp: [1, 0.6, 0.28], cloudLit: [0.3, 0.36, 0.5], cloudShade: [0.045, 0.07, 0.15], cloudCover: 0.45, stars: 1, windows: 0.4, electric: 1 }],
  [390, { zenith: [0.03, 0.075, 0.18], mid: [0.12, 0.2, 0.34], horizon: [0.42, 0.42, 0.46], glow: [0.8, 0.55, 0.42], haze: [0.2, 0.26, 0.38], hazeDensity: 0.0014, ambientUp: [0.22, 0.31, 0.48], ambientDown: [0.17, 0.16, 0.19], key: [0.4, 0.45, 0.6], keyDir: [0.6, 0.25, -0.7], lamp: [1, 0.66, 0.38], cloudLit: [0.6, 0.55, 0.62], cloudShade: [0.15, 0.21, 0.35], cloudCover: 0.5, stars: 0.5, windows: 0.3, electric: 0.9 }],
  [480, { zenith: [0.22, 0.45, 0.72], mid: [0.55, 0.7, 0.82], horizon: [1, 0.78, 0.55], glow: [1, 0.62, 0.34], haze: [0.78, 0.72, 0.7], hazeDensity: 0.001, ambientUp: [0.55, 0.65, 0.8], ambientDown: [0.42, 0.36, 0.34], key: [1.1, 0.78, 0.5], keyDir: [0.35, 0.16, -0.9], lamp: [1, 0.75, 0.5], cloudLit: [1, 0.86, 0.72], cloudShade: [0.52, 0.55, 0.7], cloudCover: 0.6, stars: 0, windows: 0.12, electric: 0.25 }],
];

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** The colours for one minute of the night in one place. The one source of truth for every pass. */
export function moodAt(clock: number, _place: PlaceId, weather: Weather): Mood {
  const c = clamp(clock, 0, 480);
  let i = 0; while (i < KEYS.length - 2 && c > KEYS[i + 1]![0]) i++;
  const [t0, a] = KEYS[i]!, [t1, b] = KEYS[i + 1]!, t = clamp((c - t0) / (t1 - t0), 0, 1);
  const out = {} as Record<string, unknown>;
  for (const k of Object.keys(a) as (keyof Mood)[]) { const x = a[k], y = b[k]; out[k] = typeof x === 'number' ? lerp(x, y as number, t) : mix(x as Rgb, y as Rgb, t); }
  const m = out as unknown as Mood;
  m.hazeDensity *= 1 + weather.fog * 3 + weather.rain * 1.2;
  m.stars *= 1 - weather.rain; m.cloudCover = lerp(m.cloudCover, 1, weather.rain * 0.8);
  return m;
}
