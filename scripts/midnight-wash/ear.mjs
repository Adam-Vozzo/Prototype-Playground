// Ears for a machine: loudness, peaks, balance, clicks and spectrogram pictures of rendered sound. Used by listen.mjs.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

export function wav(file, ch, sr) {
  const n = ch[0].length, k = ch.length, b = Buffer.alloc(44 + n * k * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * k * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(k, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * k * 2, 28); b.writeUInt16LE(k * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * k * 2, 40);
  for (let i = 0, o = 44; i < n; i++) for (let c = 0; c < k; c++, o += 2) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(ch[c][i] * 32767))), o);
  writeFileSync(file, b);
}

export function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len, half = len >> 1, C = new Float64Array(half), S = new Float64Array(half);
    for (let k = 0; k < half; k++) { C[k] = Math.cos(a * k); S[k] = Math.sin(a * k); }
    for (let i = 0; i < n; i += len) for (let k = 0; k < half; k++) { const p = i + k, q = p + half, x = re[q] * C[k] - im[q] * S[k], y = re[q] * S[k] + im[q] * C[k]; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; }
  }
}
export const mono = (ch) => ch.length < 2 ? ch[0] : ch[0].map((v, i) => (v + ch[1][i]) / 2);

/** Power spectra, one row per hop. */
export function frames(x, sr, size = 4096, hop = 2048) {
  const win = new Float64Array(size).map((_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size)), rows = [];
  for (let o = 0; o + size <= x.length; o += hop) { const re = new Float64Array(size), im = new Float64Array(size); for (let i = 0; i < size; i++) re[i] = x[o + i] * win[i]; fft(re, im); const p = new Float64Array(size / 2); for (let i = 0; i < size / 2; i++) p[i] = (re[i] ** 2 + im[i] ** 2) * (16 / 3) / size ** 2; rows.push(p); }
  return { rows, hz: sr / size, step: hop / sr };
}

function biquad(x, b, a) { const y = new Float64Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b[0] * x[i] + b[1] * x1 + b[2] * x2 - a[0] * y1 - a[1] * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; }
/** ITU-R BS.1770 loudness, gated. Also returns the short-term (3 s) curve. */
export function lufs(ch, sr) {
  const kw = ch.map((x) => {
    let K = Math.tan(Math.PI * 1681.974450955533 / sr); const Vh = 10 ** (3.999843853973347 / 20), Vb = Vh ** 0.4996667741545416, Q = 0.7071752369554196, d = 1 + K / Q + K * K;
    const s1 = biquad(x, [(Vh + Vb * K / Q + K * K) / d, 2 * (K * K - Vh) / d, (Vh - Vb * K / Q + K * K) / d], [2 * (K * K - 1) / d, (1 - K / Q + K * K) / d]);
    K = Math.tan(Math.PI * 38.13547087602444 / sr); const q = 0.5003270373238773, e = 1 + K / q + K * K;
    return biquad(s1, [1, -2, 1], [2 * (K * K - 1) / e, (1 - K / q + K * K) / e]);
  });
  const hop = Math.round(sr * 0.1), n = Math.floor(kw[0].length / hop), pw = new Float64Array(n);
  for (const y of kw) for (let i = 0; i < n; i++) { let s = 0; for (let j = i * hop; j < (i + 1) * hop; j++) s += y[j] * y[j]; pw[i] += s / hop; }
  const block = (k) => { const out = []; for (let i = 0; i + k <= n; i++) { let s = 0; for (let j = 0; j < k; j++) s += pw[i + j]; out.push(s / k); } return out; }, db = (p) => -0.691 + 10 * Math.log10(p + 1e-12), mean = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
  const m = block(4).filter((p) => db(p) > -70), rel = db(mean(m)) - 10;
  return { i: db(mean(m.filter((p) => db(p) > rel))), short: block(30).map(db) };
}
/** Peak between the samples: 4x windowed-sinc. Only looks near the loudest samples. */
export function truePeak(ch) {
  let top = 0;
  for (const x of ch) { let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); for (let i = 16; i < x.length - 16; i++) if (Math.abs(x[i]) > p * 0.8) for (const f of [0.25, 0.5, 0.75]) { let s = 0; for (let k = -15; k <= 16; k++) { const t = k - f, w = 0.5 + 0.5 * Math.cos(Math.PI * t / 16.5); s += x[i + k] * (Math.sin(Math.PI * t) / (Math.PI * t)) * w; } top = Math.max(top, Math.abs(s)); } top = Math.max(top, p); }
  return 20 * Math.log10(top + 1e-9);
}
export const BANDS = [[20, 60], [60, 150], [150, 400], [400, 1000], [1000, 2500], [2500, 6000], [6000, 16000]];
export function measure(ch, sr) {
  const x = mono(ch), F = frames(x, sr), L = lufs(ch, sr), half = F.rows[0].length, avg = new Float64Array(half);
  for (const r of F.rows) for (let i = 0; i < half; i++) avg[i] += r[i] / F.rows.length;
  const total = avg.reduce((a, b) => a + b, 0), db = (v) => 10 * Math.log10(v + 1e-14);
  const bands = Object.fromEntries(BANDS.map(([a, b]) => { let s = 0; for (let i = Math.ceil(a / F.hz); i < Math.min(half, b / F.hz); i++) s += avg[i]; return [`${a}-${b}`, +(db(s / total)).toFixed(1)]; }));
  const cent = F.rows.map((r) => { let a = 0, b = 1e-12; for (let i = 1; i < half; i++) { a += r[i] * i * F.hz; b += r[i]; } return a / b; });
  // A resonance: a sixth-octave band that stands far above what's on both sides of it, above 700 Hz, where it hurts. Comparing with the average
  // of both sides together would flag every place where a low-pass begins.
  const six = []; for (let f = 60; f < Math.min(15000, sr / 2.3); f *= 2 ** (1 / 6)) { let s = 0, n = 0; for (let i = Math.floor(f / F.hz / 1.0595); i <= Math.ceil(f / F.hz * 1.0595); i++) { s += avg[i]; n++; } six.push([f, db(s / n)]); }
  const spikes = six.map(([f, v], i) => { const side = (l) => (l.length ? l.reduce((a, q) => a + q[1], 0) / l.length : -120); return [Math.round(f), +(v - Math.max(side(six.slice(Math.max(0, i - 5), Math.max(0, i - 1))), side(six.slice(i + 2, i + 6)))).toFixed(1)]; }).filter(([f, v]) => f > 700 && v > 6);
  let sum = 0, sq = 0, pk = 0; for (const v of x) { sum += v; sq += v * v; pk = Math.max(pk, Math.abs(v)); }
  const rms = Math.sqrt(sq / x.length), short = L.short.filter((v) => v > -60).sort((a, b) => a - b), side = ch[1] ? ch[0].reduce((s, v, i) => s + (v - ch[1][i]) ** 2, 0) / 4 / x.length : 0;
  return { lufs: +L.i.toFixed(1), lra: +((short[Math.floor(short.length * 0.95)] ?? 0) - (short[Math.floor(short.length * 0.1)] ?? 0)).toFixed(1), truePeak: +truePeak(ch).toFixed(1), crest: +(20 * Math.log10(pk / (rms + 1e-9))).toFixed(1), dc: +(sum / x.length).toExponential(1), width: +(Math.sqrt(side) / (rms + 1e-9)).toFixed(2),
    centroid: Math.round(cent.reduce((a, b) => a + b, 0) / cent.length), centroidRange: [Math.round(Math.min(...cent)), Math.round(Math.max(...cent))], bands, spikes, clicks: clicks(x, sr), cent, six };
}
/** Jumps: a sample whose second difference dwarfs the 5 ms either side of it. Drums don't trip it; a cut waveform does. */
export function clicks(x, sr) {
  const n = Math.round(sr * 0.005), out = [], d = new Float64Array(x.length); for (let i = 2; i < x.length; i++) d[i] = Math.abs(x[i] - 2 * x[i - 1] + x[i - 2]);
  let run = 0; for (let i = 0; i < 2 * n; i++) run += d[i];
  for (let i = n; i < x.length - n - 1; i++) { run += d[i + n] - d[i - n]; if (d[i] > 0.02 && d[i] > (run / (2 * n)) * 22 && (!out.length || i / sr - out.at(-1) > 0.02)) out.push(+(i / sr).toFixed(3)); }
  return out;
}

const RAMP = [[8, 10, 34], [40, 26, 92], [112, 38, 120], [196, 60, 92], [240, 122, 60], [252, 200, 90], [255, 250, 215]];
const colour = (t) => { const u = Math.max(0, Math.min(0.9999, t)) * (RAMP.length - 1), i = u | 0, f = u - i; return RAMP[i].map((v, k) => v + (RAMP[i + 1][k] - v) * f); };
export function png(file, w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  const T = new Int32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; }), crc = (b) => { let c = -1; for (const v of b) c = T[(c ^ v) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(b)); return Buffer.concat([l, b, c]); }, head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
/** Spectrogram, log frequency 40 Hz–16 kHz upward, lines at 100, 1k, 10k and every 5 s, 80 dB of range. */
export function picture(file, x, sr, { w = 1400, h = 520, low = 40, high = 16000, size = 4096 } = {}) {
  const hop = Math.max(64, Math.floor((x.length - size) / w)), { rows, hz } = frames(x, sr, size, hop), rgb = Buffer.alloc(w * h * 3), top = Math.min(high, sr / 2.05);
  let max = 1e-12; for (const r of rows) for (const v of r) if (v > max) max = v;
  const secs = x.length / sr, W = Math.min(w, rows.length);
  for (let y = 0; y < h; y++) {
    const f = low * (top / low) ** (1 - y / h), f2 = low * (top / low) ** (1 - (y - 1) / h), a = Math.max(1, f / hz), b = Math.max(a + 1, f2 / hz), line = [100, 1000, 10000].some((g) => f <= g && f2 > g);
    for (let c = 0; c < W; c++) {
      const r = rows[c]; let v = 0; for (let i = Math.floor(a); i < b; i++) v = Math.max(v, r[i] ?? 0);
      if (b - a < 1.5) { const i = Math.floor(a), t = a - i; v = (r[i] ?? 0) * (1 - t) + (r[i + 1] ?? 0) * t; }
      let [R, G, B] = colour(1 + (10 * Math.log10(v / max + 1e-12)) / 80);
      const s = (c / W) * secs, tick = Math.floor(s / 5) !== Math.floor(((c - 1) / W) * secs / 5); if (line || (tick && y > h - 12)) { R = R * 0.5 + 90; G = G * 0.5 + 100; B = B * 0.5 + 110; }
      rgb.set([R, G, B], (y * w + c) * 3);
    }
  }
  png(file, w, h, rgb);
}
