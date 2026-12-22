// Colour. A few swatches per time of day, blended in OKLab and stepped into flat bands, become one lookup table.
import type { Biome, Swatches } from './biomes.ts';
import type { Mood } from './world.ts';

export type Lab = readonly [number, number, number];
export type Rgb = [number, number, number];

const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.max(0, c) ** (1 / 2.4) - 0.055);

export function toLab(hex: string): Lab {
  const n = parseInt(hex.slice(1), 16);
  const r = lin(((n >> 16) & 255) / 255);
  const g = lin(((n >> 8) & 255) / 255);
  const b = lin((n & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export function toRgb([L, a, b]: Lab): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const f = (x: number) => Math.max(0, Math.min(1, gam(x)));
  return [
    f(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    f(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    f(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
}
export const mix = (a: Lab, b: Lab, t: number): Lab => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const lift = (c: Lab, k: number, add = 0): Lab => [Math.max(0, c[0] * k + add), c[1], c[2]];
const clamp = (x: number) => Math.max(0, Math.min(1, x));

export interface Inks {
  sky: Lab;
  haze: Lab;
  mid: Lab;
  near: Lab;
  sun: Lab;
  leaf0: Lab;
  leaf1: Lab;
  bloom: Lab;
  glow: Lab;
  water: Lab;
}

const RUST = toLab('#94502c');
const inksOf = (s: Swatches): Inks => ({
  sky: toLab(s.sky),
  haze: toLab(s.haze),
  mid: toLab(s.mid),
  near: toLab(s.near),
  sun: toLab(s.sun),
  leaf0: toLab(s.leaf[0]),
  leaf1: toLab(s.leaf[1]),
  bloom: toLab(s.bloom),
  glow: toLab(s.glow),
  water: toLab(s.water),
});

/** Swatches for any moment of the day. Time runs 0 dawn, 1 day, 2 dusk, 3 night, and wraps. */
export function inksAt(b: Biome, time: number): Inks {
  const t = ((time % 4) + 4) % 4;
  const i = Math.floor(t);
  const x = inksOf(b.times[i]);
  const y = inksOf(b.times[(i + 1) % 4]);
  const f = t - i;
  return blendInks(x, y, f);
}
export function blendInks(x: Inks, y: Inks, f: number): Inks {
  const out = {} as Inks;
  for (const k of Object.keys(x) as (keyof Inks)[]) out[k] = mix(x[k], y[k], f);
  return out;
}

export const LUT_W = 32;
export const LUT_H = 256;

/** How much of the haze a depth has taken on: a small ramp inside each band, a big step between bands. */
export const fogAt = (z: number, foggy: number) => {
  const band = Math.floor(z / 10);
  const f = band * 0.33 + ((z % 10) / 9) * 0.15;
  return clamp(f * (0.62 + foggy * 0.85));
};

/**
 * Columns are depth. Rows: plain surfaces first (4 shades × 3 tones × in shade or sun), then accent A by strength,
 * accent B by strength, then lit-from-within.
 */
export function buildLut(ink: Inks, mood: Mood, out: Uint8Array): void {
  const put = (x: number, y: number, c: Lab) => {
    const [r, g, b] = toRgb(c);
    const i = (y * LUT_W + x) * 4;
    out[i] = Math.round(r * 255);
    out[i + 1] = Math.round(g * 255);
    out[i + 2] = Math.round(b * 255);
    out[i + 3] = 255;
  };
  const wet = mood.wet;
  for (let z = 0; z < LUT_W; z++) {
    const f = fogAt(Math.min(29, z), mood.foggy);
    const ramp = f < 0.5 ? mix(ink.near, ink.mid, f * 2) : mix(ink.mid, ink.haze, f * 2 - 1);
    const con = 1 - f * 0.72; // contrast fades with distance
    const band = Math.min(2, Math.floor(z / 10));
    const sunny = mix(ramp, ink.sun, [0.2, 0.33, 0.4][band] + f * 0.1);
    for (let t = 0; t < 3; t++)
      for (let l = 0; l < 2; l++) {
        const base = l ? sunny : ramp;
        const step = t === 0 ? (l ? -0.115 : -0.05) : t === 2 ? (l ? 0.13 : 0.075 + wet * 0.03) : 0;
        const c = lift(base, 1, step * con);
        put(z, t * 2 + l, c);
        put(z, 6 + t * 2 + l, lift(c, 1, -(l ? 0.075 : 0.035) * con));
        put(z, 12 + t * 2 + l, lift(c, 1, (l ? 0.065 : 0.035) * con));
        put(z, 18 + t * 2 + l, mix(c, lift(mix(RUST, ramp, f * 0.7), l ? 1.12 : 0.62, step * con), 0.62));
        for (let q = 0; q < 16; q++) {
          const g = q / 15;
          const leaf = mix(ink.leaf0, ink.leaf1, g);
          const inShade = mix(mix(ink.near, leaf, 0.34 + g * 0.26), ramp, f * 0.72);
          const inSun = mix(mix(leaf, ink.sun, 0.12), ramp, f * 0.62);
          put(z, 24 + q * 6 + t * 2 + l, lift(l ? inSun : inShade, 1, step * con * 0.7));
          const petal = mix(ramp, ink.bloom, 0.3 + g * 0.7);
          put(z, 120 + q * 6 + t * 2 + l, lift(mix(lift(petal, l ? 1.04 : 0.72), ramp, f * 0.55), 1, step * con * 0.7));
        }
      }
    for (let q = 0; q < 16; q++) {
      const hot = mix(mix(ink.bloom, ink.glow, 0.35 + q * 0.043), ink.haze, f * 0.35);
      put(z, 216 + q, q > 12 ? lift(hot, 1, 0.05) : lift(hot, 0.72 + q * 0.025));
    }
  }
}

export const css = (c: Lab) => {
  const [r, g, b] = toRgb(c);
  return `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)})`;
};
