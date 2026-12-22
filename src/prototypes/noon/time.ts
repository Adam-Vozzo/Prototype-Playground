/**
 * Where you stand is what time it is.
 *
 * The sun is nailed in place and the world is a small round band, so walking
 * east (+x) makes it later and walking west makes it earlier: 100 m to the hour,
 * 2400 m to the day. x = 0 and x = 2400 are both midnight. South is +z (the
 * side the sun is on), north is -z (the side shadows fall at noon).
 */
import { Vector3 } from 'three';

export const HOUR = 100;
export const ROUND = 24 * HOUR;
/** The land is a band. Past these it simply stops. */
export const NORTH = -400;
export const SOUTH = 400;
export const SUNRISE = 5;
export const SUNSET = 19;
/** Yesterday was the sea. This is how high it stood. */
export const SEA = 12;
const TILT = (30 * Math.PI) / 180;
const CT = Math.cos(TILT);
const ST = Math.sin(TILT);

/** 0 yesterday, 1 today, 2 tomorrow, 3 the day after. */
export type Day = 0 | 1 | 2 | 3;
export const DAY_NAMES = ['yesterday', 'today', 'tomorrow', 'the day after'] as const;

/** Once the day is whole its clock runs, and noon is no longer in one place: hours to add to every x. */
export const clock = { shift: 0 };
export const hourOf = (x: number) => (clock.shift > 0 ? (((x / HOUR + clock.shift) % 24) + 24) % 24 : x / HOUR);
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** -π/2 at sunrise, 0 at noon, π/2 at sunset; the night is squeezed into the rest. */
export function hourAngle(t: number): number {
  const d = t - 12;
  const a = Math.abs(d);
  if (a <= 7) return ((d / 7) * Math.PI) / 2;
  return Math.sign(d) * (Math.PI / 2 + (((a - 7) / 5) * Math.PI) / 2);
}

/** Unit vector pointing at the sun from hour t. */
export function sunDir(t: number, out = new Vector3()): Vector3 {
  const H = hourAngle(t);
  return out.set(-Math.sin(H), Math.cos(H) * CT, Math.cos(H) * ST);
}

/** 0 at night, 1 by day: how much the sun is there at all. */
export const daylight = (t: number) => smooth(-0.01, 0.09, sunDir(t, tmp).y);
const tmp = new Vector3();

const HOURS = ['midnight', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'noon', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'midnight'];
const MINUTES: Record<number, string> = { 5: 'five', 10: 'ten', 15: 'a quarter', 20: 'twenty', 25: 'twenty-five', 30: 'half' };

/** "twenty past four", "noon", "a quarter to midnight". To the nearest five minutes. */
export function wordClock(t: number): string {
  const total = Math.round((((t % 24) + 24) % 24) * 12) * 5;
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (m === 0) return h === 0 || h === 24 ? 'midnight' : h === 12 ? 'noon' : `${HOURS[h]} o’clock`;
  return m <= 30 ? `${MINUTES[m]} past ${HOURS[h]}` : `${MINUTES[60 - m]} to ${HOURS[h + 1]}`;
}

/** "in the morning" and so on. */
export function partOfDay(t: number): string {
  if (t < 4.4) return 'at night';
  if (t < 6.2) return 'at dawn';
  if (t < 11.6) return 'in the morning';
  if (t < 12.4) return '';
  if (t < 17) return 'in the afternoon';
  if (t < 20) return 'in the evening';
  return 'at night';
}

/** GLSL twin of sunDir, for lighting each fragment by its own local hour. */
export const SUN_GLSL = /* glsl */ `
vec3 sunDirAt(float t){
  float d=t-12., a=abs(d);
  float H=a<=7.?d/7.*1.5707963:sign(d)*(1.5707963+(a-7.)/5.*1.5707963);
  return vec3(-sin(H),cos(H)*${CT.toFixed(6)},cos(H)*${ST.toFixed(6)});
}`;
