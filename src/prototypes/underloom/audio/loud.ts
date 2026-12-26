/** How loud a thing sounds, not how big its samples are: BS.1770 weighting, in dB. Pure; the oven and the checks share it. */
export function weigh(x: Float32Array, sr: number) {
  // Coefficients for any sample rate: a shelf for the head, then a high-pass for ears.
  const stage = (b: [number, number, number], a: [number, number], v: Float32Array) => {
    let z1 = 0,
      z2 = 0;
    for (let i = 0; i < v.length; i++) {
      const y = b[0] * v[i] + z1;
      z1 = b[1] * v[i] - a[0] * y + z2;
      z2 = b[2] * v[i] - a[1] * y;
      v[i] = y;
    }
  };
  const y = x.slice();
  let k = Math.tan((Math.PI * 1681.974450955533) / sr),
    Q = 0.7071752369554196,
    a0 = 1 + k / Q + k * k;
  const Vh = 10 ** (3.999843853973347 / 20),
    Vb = Vh ** 0.4996667741545416;
  stage([(Vh + (Vb * k) / Q + k * k) / a0, (2 * (k * k - Vh)) / a0, (Vh - (Vb * k) / Q + k * k) / a0], [(2 * (k * k - 1)) / a0, (1 - k / Q + k * k) / a0], y);
  k = Math.tan((Math.PI * 38.13547087602444) / sr);
  Q = 0.5003270373238773;
  a0 = 1 + k / Q + k * k;
  stage([1, -2, 1], [(2 * (k * k - 1)) / a0, (1 - k / Q + k * k) / a0], y);
  return y;
}
const db = (p: number) => -0.691 + 10 * Math.log10(p + 1e-12);
/** Mean power of each window, as loudness. */
export function windows(x: Float32Array, sr: number, seconds: number, hop = seconds / 4) {
  const y = weigh(x, sr),
    n = Math.max(1, Math.round(seconds * sr)),
    h = Math.max(1, Math.round(hop * sr)),
    out: number[] = [];
  for (let i = 0; i === 0 || i + n <= y.length; i += h) {
    let s = 0;
    for (let j = i; j < i + n && j < y.length; j++) s += y[j] * y[j];
    out.push(db(s / n));
  }
  return out;
}
/** The loudest fifth of a second: how loud a single sound seems. */
export const punch = (x: Float32Array, sr: number) => Math.max(...windows(x, sr, 0.2, 0.05));
/** Loudness of a long stretch, silences left out, as broadcasters measure it (LUFS). */
export function overall(x: Float32Array, sr: number) {
  const w = windows(x, sr, 0.4, 0.1).filter((v) => v > -70),
    mean = (v: number[]) => db(v.reduce((s, l) => s + 10 ** ((l + 0.691) / 10), 0) / Math.max(1, v.length));
  if (!w.length) return -99;
  const gate = mean(w) - 10;
  return mean(w.filter((v) => v > gate));
}
