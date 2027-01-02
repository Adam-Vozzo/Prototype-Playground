import { clamp, Rng, smooth } from '../core/rng';

/** Everything flat in the game is painted here, once, at load: ink, washes, brush strokes, stamps. */

export const INK = '#1b2145', PAPER = '#f1e7d0', RED = '#c23a28', SEA = '#1f7a86', LAMP = '#f2a14e';
type Ctx = CanvasRenderingContext2D;
export function sheet(w: number, h: number): [HTMLCanvasElement, Ctx] { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return [c, c.getContext('2d')!]; }

/** Smooth 1D noise, −1…1. */
export function wobble(r: Rng, step: number): (x: number) => number {
  const v = Array.from({ length: 256 }, () => r.range(-1, 1));
  return (x) => { const f = x / step, i = Math.floor(f), t = f - i, u = t * t * (3 - 2 * t); return v[i & 255]! * (1 - u) + v[(i + 1) & 255]! * u; };
}
/** Soft 2D value noise, 0…1, summed over a few sizes. */
export function clouds(r: Rng, size: number): (x: number, y: number) => number {
  const n = 64, v = Float32Array.from({ length: n * n }, () => r.next());
  const at = (x: number, y: number): number => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b), g = (p: number, q: number): number => v[((q & 63) << 6) | (p & 63)]!; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - w) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * w; };
  return (x, y) => at(x / size, y / size) * 0.55 + at(x / size * 2.1 + 9, y / size * 2.1) * 0.28 + at(x / size * 4.7, y / size * 4.7 + 5) * 0.17;
}

export const rgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];

interface Stroke { w: number; h: number; color: string; seed?: number; /** 0 loaded with paint … 1 nearly dry. */ dry?: number; /** How much the ends thin out. */ taper?: number; alpha?: number; bend?: number }
/** One pull of a wide flat brush, left to right. Bristles run dry towards the end; paint gathers at the edges. */
export function stroke({ w, h, color, seed = 1, dry = 0.4, taper = 0.3, alpha = 1, bend = 0 }: Stroke): HTMLCanvasElement {
  const [c, x] = sheet(w, h), r = new Rng(seed), im = x.createImageData(c.width, c.height), D = im.data, [R, G, B] = rgb(color);
  const top = wobble(r, w * 0.16), low = wobble(r, w * 0.13), hair = new Float32Array(c.height), start = new Float32Array(c.height), stop = new Float32Array(c.height), mix = clouds(r, h * 0.9);
  let run = r.next();
  for (let y = 0; y < c.height; y++) {
    if (y % 2 === 0) run = run * 0.45 + r.next() * 0.55;
    hair[y] = run; start[y] = r.range(0, 0.035) + (1 - Math.sin((y / c.height) * Math.PI)) * 0.035; stop[y] = 1 - r.range(0, 0.1) - (1 - Math.sin((y / c.height) * Math.PI)) * 0.06;
  }
  const grain = wobble(r, 9), grain2 = wobble(r, 23);
  for (let i = 0; i < c.width; i++) {
    const u = i / c.width, thin = 1 - taper * Math.pow(Math.abs(u - 0.42) / 0.58, 2.4), mid = c.height / 2 + Math.sin(u * Math.PI) * bend * h * 0.2, half = c.height * 0.44 * thin;
    const a = mid - half + top(i) * h * 0.05, b = mid + half + low(i) * h * 0.06;
    for (let y = 0; y < c.height; y++) {
      if (y < a - 1 || y > b + 1) continue;
      const v = (y - a) / Math.max(1, b - a), hy = Math.min(c.height - 1, Math.max(0, Math.round(v * (c.height - 1)))), e = Math.min(y - a, b - y);
      let k = clamp(e + 1, 0, 1) * smooth(start[hy]! - 0.012, start[hy]! + 0.012, u) * (1 - smooth(stop[hy]! - 0.02, stop[hy]! + 0.02, u));
      // Streaks open where the brush has run out.
      const thirst = dry * smooth(0.12, 1, u) * 1.5, lack = hair[hy]! * 0.75 + (grain(i + hy * 7) * 0.5 + 0.5) * 0.25;
      k *= 1 - smooth(1.02 - thirst, 1.12 - thirst * 0.7, lack + grain2(i * 0.7 + hy * 3) * 0.08);
      if (k <= 0) continue;
      const pool = smooth(6, 0, e) * 0.2 + (mix(i, y) - 0.5) * 0.35, o = (y * c.width + i) * 4;
      D[o] = R * (1 - pool * 0.6); D[o + 1] = G * (1 - pool * 0.6); D[o + 2] = B * (1 - pool * 0.45); D[o + 3] = 255 * k * alpha * clamp(0.9 + pool, 0, 1);
    }
  }
  x.putImageData(im, 0, 0); return c;
}

/** A puddle of thin colour that dried: soft inside, darker at the rim. For behind words over the picture. */
export function blot(w: number, h: number, color: string, seed = 3, alpha = 0.8, rag = 0.13): HTMLCanvasElement {
  const [c, x] = sheet(w, h), r = new Rng(seed), im = x.createImageData(c.width, c.height), D = im.data, [R, G, B] = rgb(color), edge = clouds(r, Math.min(w, h) * 0.5), body = clouds(r, h * 0.35);
  for (let y = 0; y < c.height; y++) for (let i = 0; i < c.width; i++) {
    const px = Math.min(i, c.width - i) / Math.min(w, h), py = Math.min(y, c.height - y) / Math.min(w, h), corner = 0.36;
    const q = px < corner && py < corner ? corner - Math.hypot(corner - px, corner - py) : Math.min(px, py), d = q - 0.03 - edge(i, y) * rag * 1.6;
    if (d <= 0) continue;
    const k = smooth(0, 0.012, d), rim = 1 - smooth(0.008, 0.06, d), o = (y * c.width + i) * 4, m = body(i, y) - 0.5;
    D[o] = R * (1 - rim * 0.2); D[o + 1] = G * (1 - rim * 0.2); D[o + 2] = B * (1 - rim * 0.1); D[o + 3] = 255 * k * clamp(alpha * (0.92 + rim * 0.2 + m * 0.3), 0, 1);
  }
  x.putImageData(im, 0, 0); return c;
}

/** A whole side of the picture laid in with night-blue ink: wet and mottled by the edge of the glass, dry bristles where it stops. What menus are written on. Laid from the left. */
export function inkSide(w: number, h: number, seed: number): HTMLCanvasElement {
  const [c, x] = sheet(w, h), r = new Rng(seed), im = x.createImageData(c.width, c.height), D = im.data, big = clouds(r, h * 0.55), mid = clouds(r, 46), edge = wobble(r, 54), lean = wobble(r, 130), tuft = wobble(r, 15), hair = wobble(r, 3.2);
  for (let y = 0; y < c.height; y++) {
    const run = 0.5 + tuft(y) * 0.3 + hair(y) * 0.2, stop = 0.87 + edge(y) * 0.022 + lean(y + 300) * 0.05 + tuft(y + 900) * 0.022 + hair(y + 500) * 0.014;
    for (let i = 0; i < c.width; i++) {
      const u = i / c.width, dry = smooth(0.66, 1, u), o = (y * c.width + i) * 4, m = big(i, y) - 0.5, n = mid(i, y) - 0.5;
      const k = (1 - smooth(stop - 0.012, stop + 0.02, u)) * (1 - dry * smooth(0.56, 0.78, run + n * 0.7) * 0.7); if (k <= 0) continue;
      const v = m * 40 + n * 12; D[o] = 20 + v * 0.7 + dry * 8; D[o + 1] = 25 + v * 0.8 + dry * 8; D[o + 2] = 66 + v * 1.3 + dry * 14; D[o + 3] = 255 * k * (0.965 - dry * 0.07 + n * 0.04);
    }
  }
  x.putImageData(im, 0, 0); return c;
}
/** The same, turned so it comes up from the bottom: for glass held upright. */
export function upright(c: HTMLCanvasElement): HTMLCanvasElement { const [t, x] = sheet(c.height, c.width); x.translate(0, c.width); x.rotate(-Math.PI / 2); x.drawImage(c, 0, 0); return t; }
/** Water marks and granulation only, no colour of its own: laid over a flat tint it turns it into a wash. */
export function wetness(w: number, h: number, seed: number): HTMLCanvasElement {
  const [c, x] = sheet(w, h), r = new Rng(seed), im = x.createImageData(c.width, c.height), D = im.data, big = clouds(r, h * 0.7), mid = clouds(r, 16);
  for (let y = 0; y < c.height; y++) for (let i = 0; i < c.width; i++) { const n = big(i, y), m = mid(i, y) - 0.5, tide = smooth(0.035, 0, Math.abs(n - 0.56)) * 0.12, v = (n - 0.5) * 0.9 + m * 0.22 + (1 - y / c.height) * 0.1 - tide - 0.05, o = (y * c.width + i) * 4, lit = v > 0 ? 255 : 0; D[o] = lit; D[o + 1] = lit; D[o + 2] = lit ? 245 : 40; D[o + 3] = 255 * clamp(Math.abs(v) * (lit ? 0.95 : 0.5), 0, 0.6); }
  x.putImageData(im, 0, 0); return c;
}
/** An evening sky in a few wet passes, for behind a car on a card. */
export function eveningWash(w: number, h: number, seed: number): HTMLCanvasElement {
  const [c, x] = sheet(w, h), r = new Rng(seed), im = x.createImageData(c.width, c.height), D = im.data, big = clouds(r, h * 0.6), mid = clouds(r, 20), stops = [[74, 92, 178], [150, 124, 190], [238, 160, 140], [250, 206, 150]] as const;
  for (let y = 0; y < c.height; y++) for (let i = 0; i < c.width; i++) {
    const n = big(i, y) - 0.5, t = clamp(y / c.height * 1.15 + n * 0.34, 0, 0.999) * 3, j = Math.floor(t), f = smooth(0.15, 0.85, t - j), a = stops[j]!, b = stops[j + 1]!, o = (y * c.width + i) * 4, cloud = smooth(0.6, 0.64, big(i * 0.7 + 90, y * 2.1 + 40)) * (1 - y / c.height) * 0.75, g = (mid(i, y) - 0.5) * 12;
    for (let q = 0; q < 3; q++) { const v = a[q]! + (b[q]! - a[q]!) * f; D[o + q] = v + ([255, 214, 200][q]! - v) * cloud + g; } D[o + 3] = 255;
  }
  x.putImageData(im, 0, 0); return c;
}

/** Round and round something with a soft pencil: what has the focus. A nine-slice. */
export function loop(color: string, seed: number): HTMLCanvasElement {
  const [c, x] = sheet(240, 120), r = new Rng(seed); x.lineCap = 'round'; x.lineJoin = 'round';
  for (const [col, w, a] of [['#10163c', 7, 0.35], [color, 3.2, 1]] as const) for (let k = 0; k < 2; k++) {
    const q = new Rng(seed + k), n = wobble(q, 34), m = wobble(q, 41), rad = 26, X0 = 9 + k * 4, Y0 = 9 + k * 3, X1 = 231 - k * 3, Y1 = 111 - k * 4; let t = 0; x.strokeStyle = col; x.lineWidth = w * (k ? 0.6 : 1); x.globalAlpha = a * (k ? 0.75 : 1); x.beginPath();
    const go = (px: number, py: number): void => { t += 6; x.lineTo(px + n(t) * 2.2, py + m(t) * 2.2); };
    const arc = (cx: number, cy: number, from: number): void => { for (let i = 0; i <= 6; i++) go(cx + Math.cos(from + (i / 6) * 1.571) * rad, cy + Math.sin(from + (i / 6) * 1.571) * rad); };
    for (let i = X0 + rad; i < X1 - rad; i += 6) go(i, Y0); arc(X1 - rad, Y0 + rad, -1.571); for (let i = Y0 + rad; i < Y1 - rad; i += 6) go(X1, i); arc(X1 - rad, Y1 - rad, 0); for (let i = X1 - rad; i > X0 + rad; i -= 6) go(i, Y1); arc(X0 + rad, Y1 - rad, 1.571); for (let i = Y1 - rad; i > Y0 + rad; i -= 6) go(X0, i); arc(X0 + rad, Y0 + rad, 3.1416); go(X0 + rad + 18, Y0 + 2);
    x.stroke();
  }
  void r; return c;
}

/** Bites random grain out of whatever's drawn, like ink that didn't take. */
export function worn(c: HTMLCanvasElement, seed: number, much = 0.5): HTMLCanvasElement {
  const x = c.getContext('2d')!, im = x.getImageData(0, 0, c.width, c.height), D = im.data, r = new Rng(seed), big = clouds(r, 26), fine = clouds(r, 3.2);
  for (let y = 0; y < c.height; y++) for (let i = 0; i < c.width; i++) { const o = (y * c.width + i) * 4 + 3; if (D[o]) { const n = big(i, y) * 0.55 + fine(i, y) * 0.45; D[o] = D[o]! * (1 - smooth(1 - much * 0.62, 1.05 - much * 0.5, n)) * (0.82 + big(i, y) * 0.3); } }
  x.putImageData(im, 0, 0); return c;
}

/** A square seal, the way you sign a painting: cream characters cut out of vermilion. */
export function seal(text: string, size: number, seed = 5, color = RED, round = false): HTMLCanvasElement {
  const [c, x] = sheet(size, size), r = new Rng(seed), n = [...text], cols = Math.ceil(n.length / 2) || 1, rows = n.length === 1 ? 1 : 2, m = size * 0.07;
  const w1 = wobble(r, 11);
  x.fillStyle = color; x.beginPath();
  if (round) for (let a = 0; a < 6.284; a += 0.05) x.lineTo(size / 2 + Math.cos(a) * (size * 0.46 + w1(a * 40)), size / 2 + Math.sin(a) * (size * 0.46 + w1(a * 40 + 90)));
  else { const e = (t: number): number => m + w1(t) * size * 0.012; for (let t = m; t < size - m; t += 3) x.lineTo(t, e(t)); for (let t = m; t < size - m; t += 3) x.lineTo(size - e(t + 200), t); for (let t = size - m; t > m; t -= 3) x.lineTo(t, size - e(t + 400)); for (let t = size - m; t > m; t -= 3) x.lineTo(e(t + 600), t); }
  x.closePath(); x.fill();
  x.globalCompositeOperation = 'destination-out'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const cell = (size - m * 2.6) / Math.max(rows, cols); x.font = `${cell * (n.length === 1 ? 0.86 : 0.98)}px "MW Ink", serif`;
  // Seals read top to bottom, right to left.
  n.forEach((ch, i) => { const col = Math.floor(i / rows), row = i % rows, X = size / 2 + ((cols - 1) / 2 - col) * cell, Y = size / 2 + (row - (rows - 1) / 2) * cell; x.fillText(ch, X, Y + cell * 0.04); });
  return worn(c, seed + 1, 0.42);
}

/** Paint on paper: a rectangle of wash with a hand-cut edge, for swatches and map grounds. */
export function wash(x: Ctx, X: number, Y: number, w: number, h: number, color: string, seed: number, alpha = 0.8): void { const c = blot(w, h, color, seed, alpha, 0.05); x.drawImage(c, X, Y); }

const url = (c: HTMLCanvasElement): Promise<string> => new Promise((ok) => c.toBlob((b) => ok(b ? URL.createObjectURL(b) : ''), 'image/png'));

/** Paints the whole set and hands it to CSS as --mw-… variables. */
export async function stationery(root: HTMLElement, signal: AbortSignal): Promise<void> {
  const side = inkSide(820, 460, 77);
  const set: Record<string, HTMLCanvasElement> = {
    side, 'side-up': upright(side), evening: eveningWash(560, 220, 21), wet: wetness(320, 160, 33),
    go: stroke({ w: 520, h: 130, color: '#b02f1f', seed: 6, dry: 0.3, taper: 0.22 }), ink: stroke({ w: 520, h: 120, color: INK, seed: 9, dry: 0.4, taper: 0.2 }),
    line: stroke({ w: 460, h: 22, color: RED, seed: 15, dry: 0.75, taper: 0.7, bend: 0.4 }), mark: stroke({ w: 420, h: 70, color: '#f3c34f', seed: 19, dry: 0.5, taper: 0.1, alpha: 0.75 }),
    nerve: stroke({ w: 520, h: 56, color: '#59c4cf', seed: 27, dry: 0.42, taper: 0.45 }), you: stroke({ w: 640, h: 36, color: '#f8ecd0', seed: 31, dry: 0.3, taper: 0.35 }), them: stroke({ w: 640, h: 36, color: '#ee5a3e', seed: 34, dry: 0.3, taper: 0.35 }),
    track: stroke({ w: 640, h: 60, color: '#0b0a14', seed: 31, dry: 0.1, taper: 0.3, alpha: 0.75 }), stain: stroke({ w: 560, h: 200, color: '#13111d', seed: 73, dry: 0.34, taper: 0.08, alpha: 0.8 }), strip: stroke({ w: 1200, h: 84, color: '#13111d', seed: 41, dry: 0.14, taper: 0.05, alpha: 0.84 }), veil: stroke({ w: 640, h: 130, color: '#13111d', seed: 88, dry: 0.3, taper: 0.1, alpha: 0.8 }),
    puddle: blot(260, 260, '#13111d', 3, 0.66, 0.05), ring: loop('#ffd98a', 5),
    'wipe': stroke({ w: 900, h: 700, color: '#131a42', seed: 51, dry: 0.36, taper: 0 }),
  };
  await Promise.all(Object.entries(set).map(async ([k, c]) => { const u = await url(c); if (signal.aborted) URL.revokeObjectURL(u); else { root.style.setProperty(`--mw-${k}`, `url("${u}")`); signal.addEventListener('abort', () => URL.revokeObjectURL(u)); } }));
}
