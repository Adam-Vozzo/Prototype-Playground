export type Ctx = CanvasRenderingContext2D;
export type Point = readonly [number, number];
export const R = Math.round;
export const DARK = '#100f24', SHADOW = '#191731', TEAL = '#457487', LIGHT = '#fff4b0';

export function surface(w: number, h: number): Ctx {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  const ctx = el.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

export function rect(c: Ctx, fill: string, x: number, y: number, w = 1, h = 1) {
  c.fillStyle = fill;
  c.fillRect(R(x), R(y), R(w), R(h));
}

export function line(c: Ctx, fill: string, x: number, y: number, a: number, b: number, w = 1, h = w) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(a - x), Math.abs(b - y))));
  c.fillStyle = fill;
  for (let i = 0; i <= n; i++) c.fillRect(R(x + (a - x) * i / n), R(y + (b - y) * i / n), w, h);
}

export function oval(c: Ctx, fill: string, x: number, y: number, rx: number, ry = rx) {
  c.fillStyle = fill;
  rx = R(rx); ry = Math.max(1, R(ry));
  for (let i = -ry; i <= ry; i++) {
    const w = R(rx * Math.sqrt(1 - i * i / ((ry + .22) ** 2)));
    c.fillRect(R(x) - w, R(y) + i, w * 2 + 1, 1);
  }
}

export function poly(c: Ctx, fill: string, pts: Point[]) {
  let low = Infinity, high = -Infinity;
  for (const p of pts) { low = Math.min(low, p[1]); high = Math.max(high, p[1]); }
  const xs: number[] = [];
  c.fillStyle = fill;
  for (let y = Math.ceil(low); y <= high; y++) {
    xs.length = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if ((a[1] <= y) !== (b[1] <= y)) xs.push(R(a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])));
    }
    xs.sort((a,b) => a - b);
    for (let i = 0; i < xs.length; i += 2) c.fillRect(xs[i], y, xs[i + 1] - xs[i] + 1, 1);
  }
}

export function band(c: Ctx, y0: number, y1: number, stops: [number, string][], x = -350, width = 1200) {
  const grad = c.createLinearGradient(0, y0, 0, y1);
  for (const [position, shade] of stops) grad.addColorStop(position, shade);
  c.fillStyle = grad;
  c.fillRect(x, y0, width, y1 - y0);
}

export function halo(c: Ctx, x: number, y: number, radius: number, color: string, strength = 1) {
  if (strength <= 0 || radius < 1) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha *= Math.min(1, strength);
  const g = c.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(.33, color + '61');
  g.addColorStop(1, color + '00');
  c.fillStyle = g;
  c.fillRect(R(x - radius), R(y - radius), R(radius * 2), R(radius * 2));
  c.restore();
}

export function star(c: Ctx, fill: string, x: number, y: number, r: number) {
  rect(c, fill, x - r, y, 2 * r + 1);
  rect(c, fill, x, y - r, 1, 2 * r + 1);
  if (r > 2) rect(c, fill, x - 1, y - 1, 3, 3);
}

export function rope(c: Ctx, fill: string, a: Point, b: Point, drop: number) {
  const steps = Math.ceil(Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) + drop);
  c.fillStyle = fill;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    c.fillRect(R(a[0] + (b[0] - a[0]) * t), R(a[1] + (b[1] - a[1]) * t + 4 * drop * t * (1 - t)), 1, 1);
  }
}

export function sprite(c: Ctx, pixels: string[], palette: Record<string, string>, x: number, y: number) {
  for (let i = 0; i < pixels.length; i++) {
    for (let j = 0; j < pixels[i].length; j++) {
      const col = palette[pixels[i][j]];
      if (col) rect(c, col, x + j, y + i);
    }
  }
}
