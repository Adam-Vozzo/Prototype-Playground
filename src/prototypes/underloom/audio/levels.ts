/** The mix, in one place. sound.ts and listen.mjs both read it. */

/** Where the sliders start; the levels in the bank are what is heard with them there. */
export const START = { sound: 0.8, music: 0.6 };
/** Out of the instruments, into the master. */
export const MUSIC = 1;
/** Out of the bank, into the master. */
export const SOUND = 1;
/** What music drops to while something is telling you that it is about to hit you. */
export const DUCK = 0.5;
/** Beds belong to the place and not to the music: they stay when the music slider is at nothing. */
export const BED = 1;
/** How loud a thing is at `d` metres if it can be heard for `reach`. */
export const fade = (d: number, reach: number) => Math.max(0, 1 - d / reach) ** 1.6;
/** Distance takes the top off, Hz. */
export const dull = (d: number, reach: number) => 16000 * Math.exp((-d * 2.6) / reach) + 450;
/** And leaves the echo. */
export const echo = (d: number) => 0.1 + 0.45 * Math.min(1, d / 26);
/** The desk's compressor. `soft` is the setting for reduced loudness. */
export const SQUASH = {
  usual: { threshold: -9, knee: 9, ratio: 5, attack: 0.004, release: 0.16 },
  soft: { threshold: -27, knee: 12, ratio: 6, attack: 0.006, release: 0.28 },
};
/** Browsers turn a compressor's output up by themselves, by this much (the specification's own sum). We take it off again. */
export function makeup({ threshold, knee, ratio }: { threshold: number; knee: number; ratio: number }) {
  // Where a full-scale sound would come out: the curve is flat, then a bend `knee` dB wide, then a slope of 1/ratio.
  const lin = (d: number) => 10 ** (d / 20),
    T = lin(threshold),
    slope = 1 / ratio;
  const bend = (x: number, k: number) => (x < T ? x : T + (1 - Math.exp(-k * (x - T))) / k);
  const slopeAt = (x: number, k: number) => {
    if (x < T) return 1;
    const y = x * 1.001;
    return (20 * Math.log10(bend(y, k) / bend(x, k))) / (20 * Math.log10(1.001));
  };
  let lo = 0.1,
    hi = 10000,
    k = 5;
  const end = lin(threshold + knee);
  for (let i = 0; i < 15; i++) {
    if (slopeAt(end, k) < slope) hi = k;
    else lo = k;
    k = Math.sqrt(lo * hi);
  }
  const at = 20 * Math.log10(bend(end, k)),
    full = at + slope * (0 - (threshold + knee));
  return (1 / lin(full)) ** 0.6;
}
