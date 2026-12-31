import { clamp, lerp, smooth } from '../core/rng';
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
type Key = Omit<Mood, 'keyDir' | 'cloudCover' | 'drift' | 'lampsOut'>;

/** The night as twelve paintings: it stays night until 03:56, then climbs through a blue hour in stages, so the sunrise belongs to the last leg. Minutes after 21:00. */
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
  // 03:25 The darkest part of the night, just before it ends: teal under indigo, the moon nearly down.
  [385, {
    zenith: ink('0b2257'), mid: ink('124272'), horizon: ink('38788f'), glow: ink('c8bc90', 0.35), haze: ink('214e74'), hazeDensity: 0.0013,
    ambientUp: light('4488d4', 0.29), ambientDown: light('486498', 0.17), key: light('a4dcff', 0.24), lamp: [1, 0.64, 0.33],
    cloudLit: ink('3a7494'), cloudShade: ink('143a68'), cloudRim: ink('e2e8d4'), underglow: ink('5c7c88', 0.3), clouds: [0.9, 0.4, 0, 0.85],
    sunGlow: ink('fce49c', 0.8), far: ink('0f325c'), water: ink('123f6c'), moonAt: [-32, 6.5, 0.6], sunAt: [21, -8, 0.3], stars: 0.95, windows: 0.18, electric: 1,
  }],
  // 03:56 Still night, held as long as it can be. One thin seam of lemon where the land ends.
  [416, {
    zenith: ink('0e2962'), mid: ink('154b7d'), horizon: ink('44889c'), glow: ink('d8cc98', 0.32), haze: ink('28577e'), hazeDensity: 0.0013,
    ambientUp: light('4c90d9', 0.315), ambientDown: light('516ca0', 0.183), key: light('b9dcea', 0.215), lamp: [1, 0.65, 0.35],
    cloudLit: ink('46809e'), cloudShade: ink('184072'), cloudRim: ink('f6eec0'), underglow: ink('6c8c98', 0.27), clouds: [0.93, 0.43, 0, 0.88],
    sunGlow: ink('feeca2', 0.93), far: ink('123764'), water: ink('174776'), moonAt: [-35.8, 4.9, 0.22], sunAt: [20.4, -7.05, 0.8], stars: 0.73, windows: 0.23, electric: 1,
  }],
  // 04:10 The seam opens, lemon into apricot, under a sky still indigo.
  [430, {
    zenith: ink('142b6c'), mid: ink('23508f'), horizon: ink('6890ae'), glow: ink('e8cc94', 0.33), haze: ink('3a5f90'), hazeDensity: 0.0013,
    ambientUp: light('5c92e0', 0.38), ambientDown: light('6a74ac', 0.21), key: light('d8c8d0', 0.21), lamp: [1, 0.68, 0.4],
    cloudLit: ink('5a80ac'), cloudShade: ink('26478a'), cloudRim: ink('ffe0a8'), underglow: ink('b47c98', 0.3), clouds: [0.95, 0.46, 0, 0.9],
    sunGlow: ink('ffe494'), far: ink('1f4178'), water: ink('27528c'), moonAt: [-38, 4, 0], sunAt: [19.5, -5, 1], stars: 0.5, windows: 0.28, electric: 1,
  }],
  // 04:23 Blue and violet. The lowest clouds turn rose underneath; everything above them is still night.
  [443, {
    zenith: ink('213e88'), mid: ink('4463aa'), horizon: ink('a08cbc'), glow: ink('f4c0a0', 0.37), haze: ink('6672ac'), hazeDensity: 0.0013,
    ambientUp: light('7c96ec', 0.5), ambientDown: light('9484b4', 0.27), key: light('ecb0b0', 0.29), lamp: [1, 0.71, 0.45],
    cloudLit: ink('8c8cc0'), cloudShade: ink('425a9f'), cloudRim: ink('ffc8a0'), underglow: ink('f0849c', 0.42), clouds: [0.97, 0.48, 0, 0.9],
    sunGlow: ink('ffd48c'), far: ink('365292'), water: ink('4768a6'), moonAt: [-39, 3.5, 0], sunAt: [18.8, -3, 1], stars: 0.18, windows: 0.3, electric: 0.96,
  }],
  // 04:37 Lilac. The lamps have gone pale, and here and there one is out.
  [457, {
    zenith: ink('365fa9'), mid: ink('6c92cb'), horizon: ink('d2abc3'), glow: ink('fcd29c', 0.42), haze: ink('9896c6'), hazeDensity: 0.0013,
    ambientUp: light('96aaf4', 0.64), ambientDown: light('b890b4', 0.34), key: light('fcb098', 0.45), lamp: [1, 0.77, 0.55],
    cloudLit: ink('ccaeca'), cloudShade: ink('727fbe'), cloudRim: ink('ffe0b0'), underglow: ink('f4909c', 0.36), clouds: [0.98, 0.49, 0, 0.9],
    sunGlow: ink('ffd88c'), far: ink('4a66aa'), water: ink('6c86be'), moonAt: [-39.5, 3.2, 0], sunAt: [18.1, -0.7, 0.97], stars: 0.03, windows: 0.28, electric: 0.82,
  }],
  // 04:46 Rose and lemon mist; birds.
  [466, {
    zenith: ink('4c80cc'), mid: ink('90c0e4'), horizon: ink('f8c8c4'), glow: ink('ffe29a', 0.45), haze: ink('c4b8dc'), hazeDensity: 0.0013,
    ambientUp: light('a8b8f8', 0.68), ambientDown: light('d49ab0', 0.36), key: light('ffb48c', 0.65), lamp: [1, 0.72, 0.45],
    cloudLit: ink('ffd6bc'), cloudShade: ink('a09edc'), cloudRim: ink('fff2b8'), underglow: ink('f0a0a8', 0.25), clouds: [1, 0.5, 0, 0.9],
    sunGlow: ink('ffe08a'), far: ink('5c7cc0'), water: ink('8ea0d4'), moonAt: [-40, 3, 0], sunAt: [17.5, 1.9, 0.95], stars: 0, windows: 0.24, electric: 0.6,
  }],
  // 05:00 Sunrise. Clean blue, gold light, clouds as big as mountains.
  [480, {
    zenith: ink('2f7ad0'), mid: ink('78cce8'), horizon: ink('fdeec0'), glow: ink('ffd890', 0.3), haze: ink('bcd2ea'), hazeDensity: 0.00095,
    ambientUp: light('a4ccff', 0.95), ambientDown: light('d8ac9c', 0.5), key: light('ffcc84', 1.5), lamp: [1, 0.78, 0.55],
    cloudLit: ink('fff2d6'), cloudShade: ink('a2b6ea'), cloudRim: ink('fffbe0'), underglow: ink('ffc090', 0.2), clouds: [1, 0.55, 0, 0.7],
    sunGlow: ink('ffd878'), far: ink('4c86c4'), water: ink('66b0d8'), moonAt: [-44, 4, 0], sunAt: [15, 8.5, 1], stars: 0, windows: 0.1, electric: 0.2,
  }],
];

/** The blue hour: the night's leans let go over these minutes, and the street lamps go out one here, two there, in the second half of it. */
const FIRST = 418, UP = 464, OUT_FROM = 447, OUT_BY = 470;

/** How each place leans the palette while it's dark: [what, swatch, how far]. */
type Lean = [Swatch, Rgb, number][];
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
  bayshore: [['horizon', ink('60809f'), 0.8], ['mid', ink('2f5282'), 0.8], ['zenith', ink('1a3262'), 0.8], ['haze', ink('345078'), 0.8], ['glow', ink('ff9c58', 0.7), 0.7], ['underglow', ink('d08a66', 0.5), 0.9], ['cloudLit', ink('5f84aa'), 0.8], ['cloudShade', ink('284872'), 0.8]],
  inner: [['horizon', ink('8c68a2'), 0.85], ['mid', ink('3e4a88'), 0.85], ['zenith', ink('20306a'), 0.8], ['haze', ink('3e467e'), 0.8], ['glow', ink('ff6a94', 0.8), 0.8], ['underglow', ink('cc5a90', 0.45), 0.9], ['cloudLit', ink('6880ac'), 0.8], ['cloudShade', ink('2f4076'), 0.8]],
  touge: [['horizon', ink('5a94a0'), 0.8], ['mid', ink('2c6284'), 0.8], ['zenith', ink('153c66'), 0.8], ['haze', ink('2c5c78'), 0.8], ['glow', ink('9ab8a8', 0.3), 0.7], ['underglow', ink('5a94a0', 0.5), 0.8], ['cloudLit', ink('5f9cb0'), 0.8], ['cloudShade', ink('22527a'), 0.8]],
  coast: [['horizon', ink('5c86b4'), 0.8], ['mid', ink('305e9c'), 0.8], ['zenith', ink('17387c'), 0.8], ['haze', ink('2e548c'), 0.8], ['glow', ink('c8a8a0', 0.3), 0.7], ['underglow', ink('6a8cc0', 0.5), 0.8], ['cloudLit', ink('6890c4'), 0.8], ['cloudShade', ink('264a8c'), 0.8]],
};

/** Rain once it's light: slate and pearl with a crack of lemon, the same everywhere. */
const RAIN_DAY: Lean = [['zenith', ink('466692'), 0.85], ['mid', ink('7898b6'), 0.85], ['horizon', ink('e6e4c4'), 0.85], ['haze', ink('8ca4ba'), 0.85], ['glow', ink('f4e6b0', 0.4), 0.8], ['far', ink('4e6e96'), 0.8], ['water', ink('6c8cac'), 0.8],
  ['cloudLit', ink('bccbd4'), 0.9], ['cloudShade', ink('4c6a90'), 0.9], ['cloudRim', ink('fff4cc'), 0.8], ['underglow', ink('b8c4bc', 0.25), 0.9], ['ambientUp', light('a4c0dc', 0.6), 0.8], ['ambientDown', light('8c9cb0', 0.32), 0.8], ['key', light('f0e4c0', 0.7), 0.8], ['sunGlow', ink('fbeeb4'), 0.6]];
/** Fog in the dark is the dark, thicker. Only the lamps in it are light. */
const FOG: Record<PlaceId, Rgb> = { bayshore: ink('2b4a80'), inner: ink('3b3a80'), touge: ink('225470'), coast: ink('264f86') };

/** Mixing happens on the palette itself: the night is mixed afresh every frame, and new arrays each time would soon have to be swept up in the middle of a corner. */
const blend = (o: number[], to: readonly number[], t: number): void => { for (let i = 0; i < o.length; i++) o[i] = lerp(o[i]!, to[i]!, t); };
/** The same, in even steps to the eye. */
const steep = (o: number[], to: readonly number[], t: number): void => { for (let i = 0; i < o.length; i++) o[i] = lerp(Math.sqrt(o[i]!), Math.sqrt(to[i]!), t) ** 2; };
const water = (o: number[], by: number): void => { for (let i = 0; i < o.length; i++) o[i] = o[i]! * by; };
type Swatch = Exclude<{ [K in keyof Key]: Key[K] extends number ? never : K }[keyof Key], never>;
const SWATCHES = (Object.keys(KEYS[0]![1]) as (keyof Key)[]).filter((k): k is Swatch => Array.isArray(KEYS[0]![1][k]));
const NOT_INK = new Set<Swatch>(['clouds', 'moonAt', 'sunAt', 'lamp']);
/** An empty palette for moodAt() to fill. */
const palette = (): Mood => { const m = { keyDir: [0, 0, 0], hazeDensity: 0, stars: 0, windows: 0, electric: 0, cloudCover: 0, drift: 0, lampsOut: 0 } as unknown as Record<string, number | number[]>; for (const k of SWATCHES) m[k] = [...KEYS[0]![1][k]]; return m as unknown as Mood; };
const ORDER: PlaceId[] = ['bayshore', 'inner', 'touge', 'coast'];
export type PlaceMix = Record<PlaceId, number>;
export const only = (p: PlaceId): PlaceMix => ({ bayshore: 0, inner: 0, touge: 0, coast: 0, [p]: 1 });

/** Degrees right of ahead and up, as a direction with ahead = -Z. */
const point = (out: Rgb, az: number, el: number): void => { const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; out[0] = Math.sin(a) * Math.cos(e); out[1] = Math.sin(e); out[2] = -Math.cos(a) * Math.cos(e); };
const MOON: Rgb = [0, 0, 0], SUN: Rgb = [0, 0, 0], LID = [0.15, 0.1, 1, 0], MIST: [Swatch, number][] = [['haze', 0.95], ['horizon', 0.6], ['far', 0.4]];

/** The colours for one minute of the night in one place (or part-way between two). The one source of truth for every pass. Pass an `m` to mix into, every frame. */
export function moodAt(clock: number, place: PlaceId | PlaceMix, weather: Weather, m: Mood = palette()): Mood {
  const c = clamp(clock, 0, 480), at = typeof place === 'string' ? only(place) : place;
  let i = 0; while (i < KEYS.length - 2 && c > KEYS[i + 1]![0]) i++;
  const t0 = KEYS[i]![0], a = KEYS[i]![1], t1 = KEYS[i + 1]![0], b = KEYS[i + 1]![1], t = clamp((c - t0) / (t1 - t0), 0, 1), even = c > 416 && c < 466;
  // Between dark and light, steps are even to the eye, not to the light meter; or all of the morning would come in its first minutes.
  for (const k of SWATCHES) { const o = m[k], from = a[k]; for (let j = 0; j < o.length; j++) o[j] = from[j]!; (even && !NOT_INK.has(k) ? steep : blend)(o, b[k], t); }
  m.hazeDensity = lerp(a.hazeDensity, b.hazeDensity, t); m.stars = lerp(a.stars, b.stars, t); m.windows = lerp(a.windows, b.windows, t); m.electric = lerp(a.electric, b.electric, t);
  // Places and rain speak loudest when it's dark, and fall silent for the sunrise.
  const lift = smooth(FIRST, UP, c), dark = clamp((c + 20) / 90, 0, 1) * (1 - lift), rain = weather.rain, fog = weather.fog;
  for (const p of ORDER) {
    const w = at[p]; if (w < 0.001) continue;
    for (const l of PLACES[p]) blend(m[l[0]], l[1], l[2] * w * dark);
    // The small hours are colder, rain or no rain.
    if (rain > 0) for (const l of RAIN[p]) blend(m[l[0]], l[1], l[2] * w * rain * lerp(0.78, 1, dark) * (1 - 0.35 * clamp((c - 270) / 80, 0, 1)) * (1 - lift));
    if (fog > 0) for (const l of MIST) blend(m[l[0]], FOG[p], Math.min(1, fog * 1.3) * l[1] * w * dark);
  }
  if (rain * lift > 0) for (const l of RAIN_DAY) steep(m[l[0]], l[1], l[2] * rain * lift);
  const wild = at.touge + at.coast, moon = m.moonAt[2] * (1 - rain) * (1 - rain);
  m.stars *= (1 - rain) * (1 - fog * 0.75) * lerp(0.7, 1, wild); m.moonAt[2] = moon; m.sunAt[2] *= 1 - rain * 0.85;
  blend(m.clouds, LID, rain); m.cloudCover = Math.max(rain, 0.5);
  m.drift = (480 - c) * 0.11;
  // On a wet morning people leave the lights on.
  m.electric = Math.min(1, m.electric + rain * lift * 0.3); m.windows += rain * lift * 0.2; m.lampsOut = clamp((c - OUT_FROM) / (OUT_BY - OUT_FROM), 0, 1) * (1 - rain * 0.6);
  // Mountain air is clear and full of stars; over the city the haze eats the clouds.
  m.clouds[0] *= 1 - 0.3 * at.touge * dark - 0.3 * at.inner * dark; m.clouds[1] *= 1 - 0.55 * at.touge * dark - 0.35 * at.inner * dark;
  m.hazeDensity *= (1 + fog * 3.2 + rain * 0.9) * (1 + at.touge * 0.25 * dark);
  // Fog swallows the clouds from the bottom of the sky up, and the moon behind it goes soft.
  m.clouds[0] *= 1 - fog * 0.6; m.clouds[1] *= 1 - fog * 0.6; m.clouds[3] *= 1 - fog * 0.5;
  water(m.key, 1 - rain * 0.7);
  // The key light comes from the moon until the sun has something to say. It's never quite level, so tops still catch it.
  // At dawn it changes sides quickly, and all but goes out while it does, so its glitter never slides across the sea.
  const turn = smooth(416, 434, c); water(m.key, 1 - 3.4 * turn * (1 - turn));
  const s = turn + clamp(1 - c / 70, 0, 1); point(MOON, m.moonAt[0], Math.max(m.moonAt[1], 24)); point(SUN, m.sunAt[0] * 1.6, Math.max(m.sunAt[1] * 2, 14));
  for (let j = 0; j < 3; j++) m.keyDir[j] = lerp(MOON[j]!, SUN[j]!, clamp(s, 0, 1));
  return m;
}

/** Eases from place to place and into weather, so a fork never snaps the sky to another colour. */
export class Night {
  readonly at: PlaceMix = only('bayshore');
  private weather: Weather = { rain: 0, wet: 0, fog: 0 };
  private fresh = true;
  private readonly now = palette();
  /** Take on the next place and weather at once. */
  snap(): void { this.fresh = true; }
  /** This frame's colours. The same object every time: read it now, or copy it. */
  mood(clock: number, place: PlaceId, weather: Weather, dt: number): Mood {
    const k = this.fresh ? 1 : 1 - Math.exp(-dt / 2.6), w = this.weather; this.fresh = false;
    for (const p of ORDER) this.at[p] = lerp(this.at[p], p === place ? 1 : 0, k);
    w.rain = lerp(w.rain, weather.rain, k); w.fog = lerp(w.fog, weather.fog, k); w.wet = weather.wet;
    return moodAt(clock, this.at, w, this.now);
  }
}
