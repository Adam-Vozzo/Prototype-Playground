import { clamp, lerp } from '../core/rng';
import type { Mood, PlaceId, Rgb, Weather } from '../core/types';

/**
 * A swatch as it should look on the paper, turned back into light through the painter's tone curve and paper colour (paint/painter.ts: keep the
 * numbers here near the ones there). `strength` waters it down.
 */
const PAPER = [[0.025, 0.965], [0.03, 0.955], [0.075, 0.9]] as const, S = 0.18;
const ink = (hex: string, strength = 1): Rgb => {
  const v = parseInt(hex, 16);
  return [16, 8, 0].map((b, i) => {
    const want = clamp((((v >> b) & 255) / 255 - PAPER[i]![0]) / PAPER[i]![1], 0, 0.99); let c = want;
    for (let k = 0; k < 4; k++) c += want - lerp(c, c * c * (3 - 2 * c), S); // undo the gentle S-curve
    return (-Math.log(1 - Math.min(0.985, c * c)) / 1.55) * strength;
  }) as Rgb;
};
/** Light that falls on things: hue from the swatch, strength in linear light. */
const light = (hex: string, strength: number): Rgb => { const v = parseInt(hex, 16); return [16, 8, 0].map((b) => Math.pow(((v >> b) & 255) / 255, 2.2) * strength) as Rgb; };

/** keyDir is worked out from the moon and sun. */
type Key = Omit<Mood, 'keyDir' | 'cloudCover' | 'drift'>;

/** The night as eight paintings. Minutes after 21:00. */
const KEYS: [number, Key][] = [
  // 21:00 Blue hour. The west still holds apricot over lilac; windows full.
  [0, {
    zenith: ink('20398e'), mid: ink('4c74c4'), horizon: ink('b0aedc'), glow: ink('f2c0a0', 0.5), haze: ink('7484c0'), hazeDensity: 0.00115,
    ambientUp: light('7c98f0', 0.5), ambientDown: light('a07ab0', 0.22), key: light('ffb08e', 0.4), lamp: [1, 0.62, 0.3],
    cloudLit: ink('fcd0ae'), cloudShade: ink('5c78bc'), cloudRim: ink('ffecc0'), underglow: ink('c0788c', 0.3), clouds: [0.95, 0.75, 0, 0.8],
    sunGlow: ink('ffce8a'), far: ink('3c4c94'), water: ink('4668b0'), moonAt: [46, 9, 0], sunAt: [-20, -2.5, 0.8], stars: 0.1, windows: 0.8, electric: 0.9,
  }],
  // 22:05 The violet goes out of it. A line of ember left on the horizon.
  [62, {
    zenith: ink('162c7c'), mid: ink('34509e'), horizon: ink('8a7cb8'), glow: ink('f8b070', 0.65), haze: ink('5062a4'), hazeDensity: 0.0012,
    ambientUp: light('648af0', 0.4), ambientDown: light('886ca0', 0.19), key: light('b9a4f0', 0.26), lamp: [1, 0.61, 0.29],
    cloudLit: ink('a698cc'), cloudShade: ink('364a94'), cloudRim: ink('ffbc94'), underglow: ink('c0707a', 0.4), clouds: [0.95, 0.65, 0, 0.7],
    sunGlow: ink('f09468', 0.75), far: ink('28397a'), water: ink('28468c'), moonAt: [50, 9, 0.6], sunAt: [-22, -4.5, 0.42], stars: 0.55, windows: 0.75, electric: 1,
  }],
  // 23:30 Full night: ultramarine, a big warm moon, the town burning low.
  [150, {
    zenith: ink('10206a'), mid: ink('20388e'), horizon: ink('4c5cae'), glow: ink('ffba60', 0.7), haze: ink('38488e'), hazeDensity: 0.00125,
    ambientUp: light('5f80f0', 0.34), ambientDown: light('8a6090', 0.17), key: light('b4c8ff', 0.3), lamp: [1, 0.6, 0.28],
    cloudLit: ink('6484cc'), cloudShade: ink('283c8a'), cloudRim: ink('f2dcb4'), underglow: ink('d08058', 0.4), clouds: [1, 0.5, 0, 0.5],
    sunGlow: [0, 0, 0], far: ink('1c2a68'), water: ink('1e327c'), moonAt: [5, 17, 1], sunAt: [-22, -8, 0], stars: 1, windows: 0.55, electric: 1,
  }],
  // 01:00 Deepest: indigo leaning violet, few windows, the signs still on.
  [240, {
    zenith: ink('0f1a5a'), mid: ink('222e80'), horizon: ink('4a4c9c'), glow: ink('f4a45e', 0.55), haze: ink('343c80'), hazeDensity: 0.0013,
    ambientUp: light('6276ea', 0.31), ambientDown: light('90588e', 0.17), key: light('aebcff', 0.28), lamp: [1, 0.59, 0.27],
    cloudLit: ink('5c78c4'), cloudShade: ink('253380'), cloudRim: ink('eedcc0'), underglow: ink('c46a70', 0.4), clouds: [0.95, 0.55, 0, 0.4],
    sunGlow: [0, 0, 0], far: ink('1a2460'), water: ink('1b2a70'), moonAt: [-4, 17, 1], sunAt: [22, -8, 0], stars: 1, windows: 0.34, electric: 1,
  }],
  // 02:15 The empty cold hour: Prussian blue and sea green, a small white moon going down.
  [315, {
    zenith: ink('0a2a5e'), mid: ink('145084'), horizon: ink('4b92aa'), glow: ink('d8c088', 0.4), haze: ink('2c6488'), hazeDensity: 0.00135,
    ambientUp: light('4a9ae4', 0.32), ambientDown: light('4e6c9c', 0.18), key: light('b4f0ff', 0.32), lamp: [1, 0.63, 0.32],
    cloudLit: ink('4a86a8'), cloudShade: ink('1a4478'), cloudRim: ink('e6eee4'), underglow: ink('6c8a90', 0.35), clouds: [0.9, 0.4, 0, 0.8],
    sunGlow: [0, 0, 0], far: ink('123a68'), water: ink('14497a'), moonAt: [-17, 13, 1], sunAt: [20, -8, 0], stars: 1, windows: 0.2, electric: 1,
  }],
  // 03:35 The first lift: cobalt and clean, with a seam of lemon where the land ends. No pink yet.
  [395, {
    zenith: ink('133f8c'), mid: ink('3274b2'), horizon: ink('a8d2dc'), glow: ink('f6e4b0', 0.35), haze: ink('6ca4c8'), hazeDensity: 0.0014,
    ambientUp: light('70b4f4', 0.42), ambientDown: light('6e8cc0', 0.25), key: light('ffe4c0', 0.18), lamp: [1, 0.67, 0.38],
    cloudLit: ink('8ebcd8'), cloudShade: ink('3f76ae'), cloudRim: ink('fff2c8'), underglow: ink('90b0c8', 0.25), clouds: [0.95, 0.45, 0, 0.9],
    sunGlow: ink('fce49c', 0.75), far: ink('265e9c'), water: ink('3684b4'), moonAt: [-34, 7, 0.4], sunAt: [20, -5, 0.62], stars: 0.35, windows: 0.22, electric: 0.85,
  }],
  // 04:20 Rose and lemon mist; birds.
  [440, {
    zenith: ink('4c80cc'), mid: ink('90c0e4'), horizon: ink('f8c8c4'), glow: ink('ffe29a', 0.45), haze: ink('c4b8dc'), hazeDensity: 0.0014,
    ambientUp: light('a8b8f8', 0.68), ambientDown: light('d49ab0', 0.36), key: light('ffb48c', 0.65), lamp: [1, 0.72, 0.45],
    cloudLit: ink('ffd6bc'), cloudShade: ink('a09edc'), cloudRim: ink('fff2b8'), underglow: ink('f0a0a8', 0.25), clouds: [1, 0.5, 0, 0.9],
    sunGlow: ink('ffe08a'), far: ink('5c7cc0'), water: ink('8ea0d4'), moonAt: [-40, 5, 0.1], sunAt: [19, 0.3, 0.9], stars: 0, windows: 0.2, electric: 0.5,
  }],
  // 05:00 Sunrise. Clean blue, gold light, clouds as big as mountains.
  [480, {
    zenith: ink('2f7ad0'), mid: ink('78cce8'), horizon: ink('fdeec0'), glow: ink('ffd890', 0.3), haze: ink('bcd2ea'), hazeDensity: 0.00095,
    ambientUp: light('a4ccff', 0.95), ambientDown: light('d8ac9c', 0.5), key: light('ffcc84', 1.5), lamp: [1, 0.78, 0.55],
    cloudLit: ink('fff2d6'), cloudShade: ink('a2b6ea'), cloudRim: ink('fffbe0'), underglow: ink('ffc090', 0.2), clouds: [1, 0.55, 0, 0.7],
    sunGlow: ink('ffd878'), far: ink('4c86c4'), water: ink('66b0d8'), moonAt: [-44, 4, 0], sunAt: [15, 8.5, 1], stars: 0, windows: 0.1, electric: 0.2,
  }],
];

/** How each place leans the palette while it's dark: [what, swatch, how far]. */
type Lean = [keyof Key, Rgb, number][];
const PLACES: Record<PlaceId, Lean> = {
  // Sodium and gas flares over a teal bay.
  bayshore: [['glow', ink('ffb450'), 0.7], ['horizon', ink('4e70a8'), 0.45], ['haze', ink('3a5a96'), 0.35], ['water', ink('1b4a86'), 0.4]],
  // Neon soaked into the sky: magenta low, violet above.
  inner: [['glow', ink('f0688c'), 0.65], ['horizon', ink('8a5cb4'), 0.6], ['mid', ink('38379a'), 0.45], ['haze', ink('5a4a9c'), 0.5], ['underglow', ink('e06a96'), 0.5], ['cloudShade', ink('38328a'), 0.4]],
  // Away from the town: bottle green and clean blue, mist in the valleys.
  touge: [['glow', ink('8fb0b4', 0.3), 0.75], ['horizon', ink('4a8ea6'), 0.5], ['mid', ink('185090'), 0.4], ['haze', ink('35688e'), 0.6], ['far', ink('12385e'), 0.5], ['underglow', ink('46809a', 0.3), 0.7]],
  // Open sea: cobalt and turquoise, hardly any town.
  coast: [['glow', ink('dcae88', 0.35), 0.6], ['horizon', ink('4a88c0'), 0.45], ['mid', ink('1c48a2'), 0.35], ['haze', ink('3560a0'), 0.45], ['water', ink('17559a'), 0.6], ['underglow', ink('6078b0', 0.3), 0.6]],
};
/** Rain: one low lid of cloud, coloured from below by whatever town is under it. */
const RAIN: Record<PlaceId, Lean> = {
  bayshore: [['horizon', ink('7a74aa'), 0.8], ['mid', ink('3f4a90'), 0.8], ['zenith', ink('232c70'), 0.8], ['haze', ink('57609e'), 0.8], ['glow', ink('ff9c58', 0.7), 0.7], ['underglow', ink('e89a62', 0.9), 0.9], ['cloudLit', ink('6c78bc'), 0.8], ['cloudShade', ink('333c86'), 0.8]],
  inner: [['horizon', ink('a85fa8'), 0.85], ['mid', ink('57409c'), 0.85], ['zenith', ink('2b2878'), 0.8], ['haze', ink('6a54a4'), 0.8], ['glow', ink('ff6a94', 0.8), 0.8], ['underglow', ink('f0609a', 0.9), 0.9], ['cloudLit', ink('7a70c4'), 0.8], ['cloudShade', ink('3c358c'), 0.8]],
  touge: [['horizon', ink('5a94a0'), 0.8], ['mid', ink('2c6284'), 0.8], ['zenith', ink('153c66'), 0.8], ['haze', ink('4a8096'), 0.8], ['glow', ink('9ab8a8', 0.3), 0.7], ['underglow', ink('5a94a0', 0.5), 0.8], ['cloudLit', ink('5f9cb0'), 0.8], ['cloudShade', ink('22527a'), 0.8]],
  coast: [['horizon', ink('5c86b4'), 0.8], ['mid', ink('305e9c'), 0.8], ['zenith', ink('17387c'), 0.8], ['haze', ink('4872aa'), 0.8], ['glow', ink('c8a8a0', 0.3), 0.7], ['underglow', ink('6a8cc0', 0.5), 0.8], ['cloudLit', ink('6890c4'), 0.8], ['cloudShade', ink('264a8c'), 0.8]],
};

type Loose = Record<string, number | number[]>;
const blend = (a: number | number[], b: number | number[], t: number): number | number[] => (typeof a === 'number' ? lerp(a, b as number, t) : a.map((v, i) => lerp(v, (b as number[])[i]!, t)));
const ORDER: PlaceId[] = ['bayshore', 'inner', 'touge', 'coast'];
export type PlaceMix = Record<PlaceId, number>;
export const only = (p: PlaceId): PlaceMix => ({ bayshore: 0, inner: 0, touge: 0, coast: 0, [p]: 1 });

/** Degrees right of ahead and up, as a direction with ahead = -Z. */
const point = (az: number, el: number): Rgb => { const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]; };

/** The colours for one minute of the night in one place (or part-way between two). The one source of truth for every pass. */
export function moodAt(clock: number, place: PlaceId | PlaceMix, weather: Weather): Mood {
  const c = clamp(clock, 0, 480), at = typeof place === 'string' ? only(place) : place;
  let i = 0; while (i < KEYS.length - 2 && c > KEYS[i + 1]![0]) i++;
  const [t0, a] = KEYS[i]!, [t1, b] = KEYS[i + 1]!, t = clamp((c - t0) / (t1 - t0), 0, 1), out: Loose = {};
  for (const k of Object.keys(a) as (keyof Key)[]) out[k] = blend(a[k], b[k], t);
  // Places and rain speak loudest when it's dark, and fall silent for the sunrise.
  const dark = clamp((c + 20) / 90, 0, 1) * (1 - clamp((c - 345) / 90, 0, 1)), { rain } = weather;
  for (const p of ORDER) {
    const w = at[p]; if (w < 0.001) continue;
    for (const [k, to, amt] of PLACES[p]) out[k] = blend(out[k]!, to, amt * w * dark);
    if (rain > 0) for (const [k, to, amt] of RAIN[p]) out[k] = blend(out[k]!, to, amt * w * rain * lerp(0.78, 1, dark));
  }
  const m = out as unknown as Mood;
  const wild = at.touge + at.coast, moon = m.moonAt[2] * (1 - rain) * (1 - rain);
  m.stars *= (1 - rain) * lerp(0.7, 1, wild); m.moonAt[2] = moon; m.sunAt[2] *= 1 - rain * 0.85;
  m.clouds = blend(m.clouds, [0.15, 0.1, 1, 0], rain) as Mood['clouds']; m.cloudCover = Math.max(rain, 0.5);
  m.drift = (480 - c) * 0.11;
  // Mountain air is clear and full of stars; over the city the haze eats the clouds.
  m.clouds[0] *= 1 - 0.3 * at.touge * dark - 0.3 * at.inner * dark; m.clouds[1] *= 1 - 0.55 * at.touge * dark - 0.35 * at.inner * dark;
  m.hazeDensity *= (1 + weather.fog * 3 + rain * 1.1) * (1 + at.touge * 0.25 * dark);
  m.key = m.key.map((v) => v * (1 - rain * 0.7)) as Rgb;
  // The key light comes from the moon until the sun has something to say. It's never quite level, so tops still catch it.
  const s = clamp((c - 330) / 70, 0, 1) + clamp(1 - c / 70, 0, 1), p = point(m.moonAt[0], Math.max(m.moonAt[1], 24)), q = point(m.sunAt[0] * 1.6, Math.max(m.sunAt[1] * 2, 14));
  m.keyDir = blend(p, q, clamp(s, 0, 1)) as Rgb;
  return m;
}

/** Eases from place to place and into weather, so a fork never snaps the sky to another colour. */
export class Night {
  readonly at: PlaceMix = only('bayshore');
  private weather: Weather = { rain: 0, wet: 0, fog: 0 };
  private fresh = true;
  /** Take on the next place and weather at once. */
  snap(): void { this.fresh = true; }
  mood(clock: number, place: PlaceId, weather: Weather, dt: number): Mood {
    const k = this.fresh ? 1 : 1 - Math.exp(-dt / 2.6), w = this.weather; this.fresh = false;
    for (const p of ORDER) this.at[p] = lerp(this.at[p], p === place ? 1 : 0, k);
    w.rain = lerp(w.rain, weather.rain, k); w.fog = lerp(w.fog, weather.fog, k); w.wet = weather.wet;
    return moodAt(clock, this.at, w);
  }
}
