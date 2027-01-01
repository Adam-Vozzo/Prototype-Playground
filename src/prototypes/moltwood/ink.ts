// A tiny indexed-pixel brush. Sprite surfaces are baked only when their poses occur.
export type Sheet = HTMLCanvasElement;
export function sheet(w: number, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}
export const ink = '#39263f';
const inks = new Map<string, number>();
export function pixel(hex: string): number {
  let n = inks.get(hex);
  if (n === undefined) {
    const c = parseInt(hex.slice(1), 16);
    n = ((c & 255) << 16 | c & 0xff00 | c >> 16 | 0xff000000) >>> 0;
    inks.set(hex, n);
  }
  return n;
}
export class Brush {
  w: number;
  h: number;
  ox: number;
  oy: number;
  data: Uint32Array;
  constructor(w: number, h: number, ox = 0, oy = 0) {
    this.w = w;
    this.h = h;
    this.ox = ox;
    this.oy = oy;
    this.data = new Uint32Array(w * h);
  }
  dot(c: string, x: number, y: number) {
    x = Math.round(x + this.ox);
    y = Math.round(y + this.oy);
    if (x >= 0 && x < this.w && y >= 0 && y < this.h) this.data[y * this.w + x] = pixel(c);
  }
  box(c: string, x: number, y: number, w: number, h: number) {
    const l = Math.max(0, Math.round(x + this.ox));
    const r = Math.min(this.w, Math.round(x + this.ox + w));
    if (r <= l) return;
    const top = Math.max(0, Math.round(y + this.oy));
    const bottom = Math.min(this.h, Math.round(y + this.oy + h));
    const p = pixel(c);
    for (let i = top * this.w; i < bottom * this.w; i += this.w) this.data.fill(p, i + l, i + r);
  }
  oval(c: string, x: number, y: number, rx: number, ry = rx) {
    if (rx < 0 || ry < 0) return;
    const top = Math.ceil(y - ry), end = Math.floor(y + ry);
    for (let i = top; i <= end; i++) {
      const r = Math.sqrt(Math.max(0, 1 - ((i - y) / (ry + .22)) ** 2)) * (rx + .25);
      this.box(c, Math.ceil(x - r), i, Math.floor(x + r) - Math.ceil(x - r) + 1, 1);
    }
  }
  line(c: string, x: number, y: number, u: number, v: number, w = 1) {
    const n = Math.max(1, Math.round(Math.max(Math.abs(u - x), Math.abs(v - y))));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const px = x + t * (u - x), py = y + t * (v - y);
      if (w === 1) this.dot(c, px, py);
      else this.box(c, px - (w - 1) * .5, py - (w - 1) * .5, w, w);
    }
  }
  stroke(c: string, width: number, ...p: number[]) {
    for (let i = 2; i < p.length; i += 2) this.line(c, p[i - 2], p[i - 1], p[i], p[i + 1], width);
  }
  poly(c: string, ...p: number[]) {
    let top = Infinity, bottom = -Infinity;
    for (let i = 1; i < p.length; i += 2) {
      top = Math.min(top, p[i]);
      bottom = Math.max(bottom, p[i]);
    }
    const xs: number[] = [];
    for (let y = Math.ceil(top); y <= bottom; y++) {
      xs.length = 0;
      for (let i = 0; i < p.length; i += 2) {
        const j = (i + 2) % p.length;
        const a = p[i + 1], b = p[j + 1];
        if ((a > y) !== (b > y)) xs.push(p[i] + (y - a) / (b - a) * (p[j] - p[i]));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i < xs.length - 1; i += 2) this.box(c, Math.ceil(xs[i]), y, Math.floor(xs[i + 1]) - Math.ceil(xs[i]) + 1, 1);
    }
    this.stroke(c, 1, ...p, p[0], p[1]);
  }
  outline(c: string) {
    const src = this.data;
    const v = pixel(c);
    const buf = src.slice();
    for (let y = 1; y < this.h - 1; y++) {
      for (let i = y * this.w + 1, end = i + this.w - 2; i < end; i++) {
        if (!buf[i] && (buf[i - 1] || buf[i + 1] || buf[i - this.w] || buf[i + this.w])) src[i] = v;
      }
    }
  }
  finish() {
    const out = sheet(this.w, this.h);
    out.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(this.data.buffer as ArrayBuffer), this.w, this.h), 0, 0);
    return out;
  }
}
export function paint(c: CanvasRenderingContext2D, s: Sheet, x: number, y: number, facing = 1, offsetY = 0) {
  if (facing < 0) {
    c.scale(-1, 1);
    c.drawImage(s, -Math.round(x) - (s.width >> 1), Math.round(y) - s.height + offsetY);
    c.scale(-1, 1);
  } else {
    c.drawImage(s, Math.round(x) - (s.width >> 1), Math.round(y) - s.height + offsetY);
  }
}
export class Atlas {
  bank = new Map<string, Sheet>();
  get(name: string, make: () => Sheet) {
    let s = this.bank.get(name);
    if (!s) {
      s = make();
      this.bank.set(name, s);
    }
    return s;
  }
  flash(s: Sheet) {
    return this.get('hit' + this.id(s), () => {
      const light = sheet(s.width, s.height);
      const c = light.getContext('2d')!;
      c.drawImage(s, 0, 0);
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = '#fff9da';
      c.fillRect(0, 0, s.width, s.height);
      return light;
    });
  }
  /** A pale impact frame keeps eyes, mouths and aiming details intact under rapid hits. */
  struck(s: Sheet) {
    return this.get('lit' + this.id(s), () => {
      const art = sheet(s.width, s.height);
      const c = art.getContext('2d')!;
      c.drawImage(s, 0, 0);
      c.globalCompositeOperation = 'source-atop';
      c.fillStyle = '#ffebac95';
      c.fillRect(0, 0, s.width, s.height);
      c.globalCompositeOperation = 'multiply';
      c.globalAlpha = .44;
      c.drawImage(s, 0, 0);
      return art;
    });
  }
  private ids = new WeakMap<Sheet, number>();
  private serial = 0;
  private id(s: Sheet) {
    if (!this.ids.has(s)) this.ids.set(s, this.serial++);
    return this.ids.get(s)!;
  }
}
