/** Measuring: spectra, loudness in bands, onsets. */
export function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) ([re[i], re[j]] = [re[j], re[i]]), ([im[i], im[j]] = [im[j], im[i]]);
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len,
      wr = Math.cos(a),
      wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1,
        ci = 0;
      for (let k = i; k < i + len / 2; k++) {
        const q = k + len / 2,
          xr = re[q] * cr - im[q] * ci,
          xi = re[q] * ci + im[q] * cr;
        re[q] = re[k] - xr;
        im[q] = im[k] - xi;
        re[k] += xr;
        im[k] += xi;
        const t = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = t;
      }
    }
  }
}
const hanns = new Map();
/** Power spectrum of `n` samples from `at`, windowed. Bins of sr/n; they add up to the mean square. */
export function spectrum(x, at, n) {
  let w = hanns.get(n);
  if (!w) hanns.set(n, (w = Float64Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n))));
  const re = new Float64Array(n),
    im = new Float64Array(n);
  for (let i = 0; i < n; i++) re[i] = (x[at + i] ?? 0) * w[i];
  fft(re, im);
  const p = new Float64Array(n / 2);
  for (let i = 0; i < n / 2; i++) p[i] = (2 * (re[i] ** 2 + im[i] ** 2)) / (n * n * 0.375);
  return p;
}
/** Third-octave centres, 50 Hz to 10 kHz. */
export const thirds = Array.from({ length: 24 }, (_, i) => 50 * 2 ** (i / 3));
/** Power in each third-octave band. */
export function bands(p, sr) {
  const n = p.length * 2,
    out = new Float64Array(thirds.length);
  for (let i = 1; i < p.length; i++) {
    const b = Math.round(3 * Math.log2((i * sr) / n / 50));
    if (b >= 0 && b < out.length) out[b] += p[i];
  }
  return out;
}
export const db = (p) => 10 * Math.log10(p + 1e-14);
/** Frames of third-octave power, every `hop` seconds. */
export function bandFrames(x, sr, size = 2048, hop = 0.05) {
  const out = [],
    h = Math.round(hop * sr);
  for (let i = 0; i === 0 || i + size <= x.length; i += h) out.push(bands(spectrum(x, i, size), sr));
  return out;
}
export function centroid(p, sr) {
  let a = 0,
    b = 0;
  const n = p.length * 2;
  for (let i = 1; i < p.length; i++) (a += p[i] * Math.log2((i * sr) / n)), (b += p[i]);
  return b > 1e-13 ? 2 ** (a / b) : 0;
}
/** 0 a pure tone .. 1 noise. */
export function flatness(p) {
  let g = 0,
    a = 0,
    n = 0;
  for (let i = 2; i < p.length; i++) (g += Math.log(p[i] + 1e-14)), (a += p[i]), n++;
  return Math.exp(g / n) / (a / n + 1e-14);
}
/** Times where the sound gets suddenly louder, s. Spectral flux with a moving threshold. */
export function onsets(x, sr, { hop = 0.01, size = 1024, k = 1.6, apart = 0.06 } = {}) {
  const h = Math.round(hop * sr),
    flux = [];
  let was = null;
  for (let i = 0; i + size < x.length; i += h) {
    const b = bands(spectrum(x, i, size), sr).map((v) => Math.log(1 + v * 1e7));
    flux.push(was ? b.reduce((s, v, j) => s + Math.max(0, v - was[j]), 0) : 0);
    was = b;
  }
  const out = [],
    w = Math.round(0.6 / hop);
  for (let i = 2; i < flux.length - 2; i++) {
    const near = flux.slice(Math.max(0, i - w), i + w),
      mean = near.reduce((s, v) => s + v, 0) / near.length;
    if (flux[i] > mean * k + 0.8 && flux[i] >= flux[i - 1] && flux[i] > flux[i + 1] && (!out.length || i * hop - out.at(-1) > apart)) out.push(i * hop + size / sr / 2);
  }
  return out;
}
