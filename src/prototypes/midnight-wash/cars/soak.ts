import { Rng } from '../core/rng';

/**
 * What turns a sheet of flat paint into watercolour (cars/liveries.ts), once, when a car is made: some edges stay crisp and some run into their neighbours, pigment settles round the rim of a wash,
 * washes dry paler and deeper from place to place with the odd bloom, and the paper's tooth shows a little. Every design goes through it, so they all look painted by the same hand.
 */
const N = 512, CELL = 4;
/** One tile of everything that varies: how deep the wash dried, how wet it still was, whether it leans warm or cool, and the tooth of the paper. Made once. */
let tile: { deep: Float32Array; wet: Float32Array; warm: Float32Array; tooth: Float32Array; bare: Uint32Array } | null = null;
function makeTile(): NonNullable<typeof tile> {
  const rng = new Rng(4127), blank = (): Float32Array => new Float32Array(N * N);
  /** Adds soft noise with `cells` lumps across the tile. It meets itself at the edges. */
  const add = (to: Float32Array, cells: number, k: number): void => {
    const g = Float32Array.from({ length: cells * cells }, () => rng.next() - 0.5), step = cells / N, at = Int32Array.from({ length: N }, (_, i) => Math.floor(i * step)), ease = Float32Array.from({ length: N }, (_, i) => { const t = i * step - at[i]!; return t * t * (3 - 2 * t); });
    for (let y = 0; y < N; y++) { const a = at[y]! * cells, b = ((at[y]! + 1) % cells) * cells, v = ease[y]!; for (let x = 0; x < N; x++) { const c = at[x]!, d = (c + 1) % cells, u = ease[x]!, p = g[a + c]! + (g[a + d]! - g[a + c]!) * u, q = g[b + c]! + (g[b + d]! - g[b + c]!) * u; to[y * N + x]! += (p + (q - p) * v) * k; } }
  };
  const deep = blank(), wet = blank(), warm = blank(), tooth = blank(), rough = blank();
  add(deep, 5, 0.9); add(deep, 11, 0.7); add(deep, 27, 0.4); add(deep, 64, 0.22); add(wet, 7, 1.1); add(wet, 17, 0.8); add(wet, 50, 0.35); add(warm, 6, 1); add(warm, 19, 0.6); add(tooth, 256, 0.8); add(tooth, 128, 0.7); add(rough, 24, 1); add(rough, 60, 0.6);
  // Blooms: where a wet drop ran back into a drying wash. Pale inside, with a dark, crinkled rim.
  for (let i = 0; i < 9; i++) { const cx = rng.next() * N, cy = rng.next() * N, r = rng.range(18, 46), R = Math.ceil(r * 1.5);
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const k = (((cy + y) | 0) & (N - 1)) * N + (((cx + x) | 0) & (N - 1)), d = Math.hypot(x, y * 1.3) / r + rough[k]! * 0.75; deep[k]! += d < 1 ? -0.34 * (0.35 + 0.65 * d * d) : d < 1.16 ? 0.34 * (1 - (d - 1) / 0.16) : 0; } }
  // Where nobody painted, the car's own colour still gets the ghost of a wash, or it would look like plastic beside the art. Packed: a b g r.
  const bare = new Uint32Array(N * N); for (let k = 0; k < bare.length; k++) { const v = (deep[k]! + deep[(k * 2) % bare.length]! * 0.3) * 0.2 + tooth[k]! * 0.03; bare[k] = v > 0 ? ((Math.min(90, v * 280) << 24) | 0x180000) >>> 0 : ((Math.min(70, -v * 190) << 24) | 0xe2c4c4) >>> 0; }
  return { deep, wet, warm, tooth, bare };
}

let sheet: HTMLCanvasElement | OffscreenCanvas | null = null;
/** The ghost of a wash on its own, to lay over lettering so it isn't flatter than what it's written on. */
export function veil(c: CanvasRenderingContext2D): CanvasPattern {
  if (!sheet) { sheet = typeof document === 'undefined' ? new OffscreenCanvas(N, N) : document.createElement('canvas'); sheet.width = sheet.height = N; (sheet.getContext('2d') as CanvasRenderingContext2D).putImageData(new ImageData(new Uint8ClampedArray((tile ??= makeTile()).bare.buffer as ArrayBuffer), N, N), 0, 0); }
  return c.createPattern(sheet, 'repeat')!;
}

/** How a colour dries, from thin to thick: a deep one gets deeper and richer, a pale one barely changes, white stays paper. */
const LEVELS = 48, DRIED = (() => { const t = new Uint8ClampedArray(LEVELS * 256); for (let l = 0; l < LEVELS; l++) { const v = (l / (LEVELS - 1)) * 2 - 1, e = Math.exp(v * 0.42), m = 1 - 0.055 * Math.max(0, v); for (let c = 0; c < 256; c++) t[l * 256 + c] = 255 * m * Math.pow(c / 255, e) + (v < 0 ? -v * 9 * (1 - c / 255) : 0); } return t; })();

/** Lets a piece of the sheet run and dry. `ground`: the car's own paint, 0–255. */
export function soak(c: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, seed: number, ground: readonly number[]): void {
  const { deep, wet, warm, tooth, bare: full } = (tile ??= makeTile()), img = c.getImageData(x0, y0, w, h), P = img.data, Q = new Uint32Array(P.buffer), lw = Math.ceil(w / CELL) + 1, lh = Math.ceil(h / CELL) + 1, row = lw * 4;
  // The same picture, small and soft: what every bit of paint has round it, thinned by how much paint there is. Every other dot is enough to tell.
  let S = new Float32Array(row * lh), B = new Float32Array(row * lh);
  for (let y = 0; y < h; y += 2) { const r = ((y / CELL) | 0) * lw; for (let x = y & 2 ? 1 : 0; x < w; x += 2) { const i = (y * w + x) * 4, a = P[i + 3]!; if (!a) continue; const o = (r + ((x / CELL) | 0)) * 4, k = a / 1020; S[o]! += P[i]! * k; S[o + 1]! += P[i + 1]! * k; S[o + 2]! += P[i + 2]! * k; S[o + 3]! += a * 0.25; } }
  // The last row and column hang over the edge: fill them in from their neighbours.
  const lastX = Math.floor(w / CELL) - 1, lastY = Math.floor(h / CELL) - 1; for (let y = 0; y < lh; y++) for (let x = y > lastY ? 0 : lastX + 1; x < lw; x++) for (let k = 0; k < 4; k++) S[y * row + x * 4 + k] = S[Math.min(y, lastY) * row + Math.min(x, lastX) * 4 + k]!;
  for (const step of [4, row]) { const n = S.length; for (let i = 0; i < n; i++) { const v = S[i]!; B[i] = v * 0.44 + ((i < step ? v : S[i - step]!) + (i + step >= n ? v : S[i + step]!)) * 0.28; } [S, B] = [B, S]; }
  const ox = (seed * 97) & (N - 1), oy = (seed * 193) & (N - 1), gl = ground[0]! * 0.3 + ground[1]! * 0.55 + ground[2]! * 0.15, line = new Float32Array(row);
  // On black paint a pale wash is a smear, not a wash: thin it.
  const thin = gl < 90 ? 0.25 + gl / 120 : 1, bare = thin === 1 ? full : full.map((q) => ((q & 0xff) < 0x40 ? q : (((q >>> 24) * thin) << 24) | (q & 0xffffff)));
  for (let y = 0; y < h; y++) {
    const fy = Math.max(0, (y + 0.5) / CELL - 0.5), ly = Math.min(lh - 2, fy | 0), ty = fy - ly, r0 = ly * row, ny = ((y + oy) & (N - 1)) * N, my = (((y >> 1) + oy * 3) & (N - 1)) * N;
    for (let k = 0; k < row; k++) { const v = S[r0 + k]!; line[k] = v + (S[r0 + row + k]! - v) * ty; }
    for (let x = 0; x < w; x++) {
      const fx = x < 2 ? 0 : (x - 1.5) / CELL, lx = fx | 0, tx = fx - lx, o = lx * 4, j = y * w + x, n = ny + ((x + ox) & (N - 1)), a0 = line[o + 3]!, ba = a0 + (line[o + 7]! - a0) * tx;
      if (ba < 0.5) { Q[j] = bare[n]!; continue; }
      const i = j * 4, m = my + (((x >> 1) + ox) & (N - 1)), c0 = line[o]!, c1 = line[o + 1]!, c2 = line[o + 2]!, br = c0 + (line[o + 4]! - c0) * tx, bg = c1 + (line[o + 5]! - c1) * tx, bb = c2 + (line[o + 6]! - c2) * tx;
      let a = P[i + 3]!, r = P[i]!, g = P[i + 1]!, b = P[i + 2]!; if (a < 255) { const k = a / 255; r *= k; g *= k; b *= k; }
      // Wet into wet: here and there an edge lets go and runs.
      let run = wet[n]! * 1.3 + wet[m]! * 0.5 + 0.12; run = run < 0.06 ? 0.06 : run > 0.58 ? 0.58 : run; r += (br - r) * run; g += (bg - g) * run; b += (bb - b) * run; a += (ba - a) * run;
      // Pigment gathers just inside the rim, wherever a wash is darker than what's round it.
      const rim = (br - r) * 0.3 + (bg - g) * 0.55 + (bb - b) * 0.15 + (gl * (a - ba)) / 255; let v = deep[n]! * 0.75 + deep[m]! * 0.55 + tooth[n]! * 0.2; if (rim > 0) v += rim * 0.022 * (1.2 - run);
      const lev = (v < -1 ? 0 : v > 1 ? LEVELS - 1 : ((v + 1) * 0.5 * (LEVELS - 1)) | 0) << 8, lean = warm[m]! * 15;
      if (a < 254) { if (a < 1) { Q[j] = bare[n]!; continue; } const k = 255 / a; r *= k; g *= k; b *= k; }
      r += lean; b -= lean; r = DRIED[lev + (r < 0 ? 0 : r > 255 ? 255 : r | 0)]!; g = DRIED[lev + (g > 255 ? 255 : g | 0)]!; b = DRIED[lev + (b < 0 ? 0 : b > 255 ? 255 : b | 0)]!;
      // Where the paint runs out, what shows through is the same wash as the bare metal beside it.
      if (a < 250) { const q = bare[n]!, u = (q >>> 24) * (1 - a / 255), k = 1 / (a + u); r = (r * a + (q & 255) * u) * k; g = (g * a + ((q >>> 8) & 255) * u) * k; b = (b * a + ((q >>> 16) & 255) * u) * k; a += u; }
      Q[j] = ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
    }
  }
  c.putImageData(img, x0, y0);
}
