// Shared pixel tools. Every shape lands on one grid, with no softened edges.
export type Ink = number;
export const ink = (hex: string): Ink => {
  const v = parseInt(hex.slice(1, 7), 16);
  const a = hex.length > 7 ? parseInt(hex.slice(7, 9), 16) : 255;
  return ((a << 24) | ((v & 255) << 16) | (v & 0xff00) | (v >> 16)) >>> 0;
};
const order = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x: number, y: number) => (order[(x & 3) + (y & 3) * 4] + 0.5) / 16;
export function hash(x: number, y: number, s = 0) {
  let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function noise(x: number, y: number, s = 0) {
  const i = Math.floor(x), j = Math.floor(y);
  let u = x - i, v = y - j;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// Even-odd scan conversion, sampled at the middle of each pixel row.
const cuts: number[] = [];
export function scan(p: number[], top: number, bottom: number, run: (y: number, a: number, b: number) => void) {
  let lo = Infinity, hi = -Infinity;
  for (let i = 1; i < p.length; i += 2) { lo = Math.min(lo, p[i]); hi = Math.max(hi, p[i]); }
  const end = Math.min(bottom, Math.ceil(hi));
  for (let y = Math.max(top, Math.floor(lo)); y < end; y++) {
    const m = y + 0.5;
    cuts.length = 0;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      const y0 = p[j + 1], y1 = p[i + 1];
      if ((y0 <= m) !== (y1 <= m)) cuts.push(p[j] + (m - y0) / (y1 - y0) * (p[i] - p[j]));
    }
    cuts.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cuts.length; i += 2) {
      const a = Math.round(cuts[i]), b = Math.round(cuts[i + 1]);
      if (b > a) run(y, a, b);
    }
  }
}

export class Pix {
  readonly canvas = document.createElement('canvas');
  readonly data: Uint32Array;
  private readonly image: ImageData;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly copy: Uint32Array;
  constructor(readonly w: number, readonly h: number) {
    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx = this.canvas.getContext('2d')!;
    this.image = this.ctx.createImageData(w, h);
    this.data = new Uint32Array(this.image.data.buffer);
    this.copy = new Uint32Array(w * h);
  }
  clear() { this.data.fill(0); }
  set(x: number, y: number, c: Ink) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.data[y * this.w + x] = c;
  }
  poly(color: string, ...p: number[]) {
    const c = ink(color);
    scan(p, 0, this.h, (y, a, b) => { for (let x = a; x < b; x++) this.set(x, y, c); });
  }
  line(c: Ink, x0: number, y0: number, x1: number, y1: number, size = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n);
      for (let k = 0; k < size; k++) for (let j = 0; j < size; j++) this.set(x + j, y + k, c);
    }
  }
  outline(c: Ink) {
    const { data, copy, w, h } = this;
    copy.set(data);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = y * w + x;
      if (copy[k]) continue;
      if ((x && copy[k - 1]) || (x < w - 1 && copy[k + 1]) || (y && copy[k - w]) || (y < h - 1 && copy[k + w])) data[k] = c;
    }
  }
  flush() { this.ctx.putImageData(this.image, 0, 0); return this.canvas; }
}

// An original 5 by 7 alphabet. Each character stores seven five-bit rows.
const glyphs: Record<string, string> = {
  A: 'ehhvhhh', B: 'uhhuhhu', C: 'ehggghe', D: 'uhhhhhu', E: 'vgguggv', F: 'vgguggg', G: 'ehgnhhf',
  H: 'hhhvhhh', I: 'e44444e', J: '72222ic', K: 'hikokih', L: 'ggggggv', M: 'hrllhhh', N: 'hpljhhh',
  O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlid', R: 'uhhukih', S: 'fgge11u', T: 'v444444', U: 'hhhhhhe',
  V: 'hhhhha4', W: 'hhhllrh', X: 'hha4ahh', Y: 'hha4444', Z: 'v1248gv', 0: 'ehjlphe', 1: '4c4444e',
  2: 'eh1248v', 3: 'u11e11u', 4: '26aiv22', 5: 'vgu11he', 6: 'egguhhe', 7: 'v124888', 8: 'ehhehhe',
  9: 'ehhf11e', '.': '00000cc', ',': '0000448', '-': '000e000', "'": '4400000', '!': '4444404',
};
const words = new Map<string, HTMLCanvasElement>();
export function lettering(text: string, color: string, edge = '#050914') {
  const key = text + color + edge;
  const known = words.get(key);
  if (known) return known;
  if (words.size > 260) words.clear();
  const step = (ch: string) => ch === '.' || ch === ' ' ? 4 : 6;
  const wide = [...text].reduce((n, ch) => n + step(ch), 0);
  const pix = new Pix(wide + 1, 9);
  const c = ink(color);
  let x = 1;
  for (const ch of text.toUpperCase()) {
    const rows = glyphs[ch];
    if (rows) for (let y = 0; y < 7; y++) {
      const bits = parseInt(rows[y], 32);
      for (let k = 0; k < 5; k++) if (bits & (16 >> k)) pix.set(x + k - (ch === '.' ? 1 : 0), y + 1, c);
    }
    x += step(ch);
  }
  pix.outline(ink(edge));
  const made = pix.flush();
  words.set(key, made);
  return made;
}
// Keep the real words in the page for assistive tools, with pixels in front.
export function pixelText(el: HTMLElement, text: string, color = '#fff6d8', size = 2) {
  if (el.textContent === text) return;
  el.textContent = text;
  if (!text) return;
  const art = lettering(text, color), copy = document.createElement('canvas');
  copy.width = art.width;
  copy.height = art.height;
  copy.getContext('2d')!.drawImage(art, 0, 0);
  copy.className = 'cc-letters';
  copy.setAttribute('aria-hidden', 'true');
  copy.style.width = art.width * size + 'px';
  copy.style.height = art.height * size + 'px';
  el.append(copy);
}
