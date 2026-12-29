import { daySeconds } from './geography.ts';

export const seasons = ['autumn', 'winter', 'spring', 'summer'] as const;
export type Season = (typeof seasons)[number];
export const seasonName = { autumn: 'Autumn', winter: 'Winter', spring: 'Spring', summer: 'Summer' };
export type Calendar = { seed: number; time: number; farm?: { epoch: number } };
export const seasonLength = daySeconds;
export const yearLength = 4 * seasonLength;
const clamp = (x: number) => Math.max(0, Math.min(x, 1));
function fade(x: number, a: number, b: number) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
function roll(seed: number, n: number) {
  let x = Math.imul(seed ^ Math.imul(n, 0x9e3779b9), 0x21f0aaad);
  x = Math.imul(x ^ (x >>> 16), 0x735a2d97);
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}
export const age = (s: Calendar) => Math.max(0, s.time - (s.farm?.epoch ?? 0));
export const seasonOf = (s: Calendar) => seasons[Math.floor(age(s) / seasonLength) % 4];
export const seasonAt = (s: Calendar) => Math.floor(age(s) / seasonLength);
export const stormCount = 4;
// Snow squalls are visible on the horizon before the heaviest wind arrives.
// Each year gets different fronts. Time scrubbing and reloads give the same forecast.
export function front(seed: number, year: number, i: number) {
  const id = year * 97 + i * 2;
  const start = seasonLength + (i * seasonLength) / stormCount + 45 + Math.floor(roll(seed, id + 32) * 69);
  return { start, end: start + 82 + Math.floor(roll(seed, id + 33) * 48) };
}
export type Weather = ReturnType<typeof climate>;
export function climate(s: Calendar) {
  const t = age(s),
    y = t % yearLength,
    year = Math.floor(t / yearLength);
  const part = y / seasonLength,
    season = seasons[Math.floor(part)],
    progress = part % 1;
  const snow = fade(part, 0.914, 1.176) * (1 - fade(part, 1.895, 2.205));
  const bloom = fade(part, 2.012, 2.23) * (1 - fade(part, 2.82, 3.18));
  const sun = fade(part, 2.8, 3.14) * (1 - fade(part, 3.76, 4));
  const leaf = part > 3 ? fade(part, 3.72, 4) : 1 - fade(part, 0.78, 1.14);
  let rain = 0,
    flurry = 0,
    storm = -1,
    nextStorm = -1,
    untilStorm = Infinity,
    untilCalm = 0;
  if (part < 2.14) {
    for (let i = 0; i < stormCount; i++) {
      const { start, end } = front(s.seed, year, i);
      if (y < start) {
        nextStorm = i;
        untilStorm = start - y;
        break;
      }
      if (y < end) {
        storm = i;
        untilCalm = end - y;
        break;
      }
    }
    if (part > 0.88) {
      const baseline =
        (0.22 + 0.17 * Math.cos(t * 0.031)) * fade(part, 0.9, 1.001) * (1 - fade(part, 1.93, 2.13));
      flurry = Math.max(
        baseline,
        storm >= 0 ? 0.5 + 0.5 * fade(untilCalm, 0, 12) : 0.5 * fade(untilStorm, 32, 0),
      );
    }
  }
  const slot = Math.floor(t / 255),
    local = t % 255;
  const onset = 43 + roll(s.seed, slot + 90) * 91;
  const duration = 40 + roll(s.seed, slot + 87) * 70;
  if (season !== 'winter' && (season !== 'summer' || roll(s.seed, slot + 95) > 0.53)) {
    rain =
      fade(local, onset - 17, onset) *
      (1 - fade(local, onset + duration - 19, onset + duration)) *
      (1 - fade(snow, 0.02, 0.29)) *
      (season === 'spring' ? 1 : 0.69);
  }
  const wind = clamp(0.18 + 0.07 * Math.sin(t * 0.02) + flurry * 0.83 + rain * 0.46);
  return {
    season,
    year: year + 1,
    progress,
    snow,
    bloom,
    sun,
    leaf,
    rain,
    flurry,
    wind,
    storm,
    nextStorm,
    untilStorm,
    untilCalm,
    remaining: seasonLength - (y % seasonLength),
  };
}
