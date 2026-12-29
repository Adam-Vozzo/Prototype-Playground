import type { Point } from './course';

export const TAU = Math.PI * 2;
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function surface(w: number, h: number) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  const ctx = el.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

/** The same orthographic transform is used for rasterization, picking and aiming. */
export class Camera {
  scale = 1;
  tilt = .51;
  lift = 1;
  angle = Math.PI / 4;
  c = 1;
  s = 0;
  cx = 0;
  cy = 0;

  point(p: Point) {
    return {
      x: this.cx + (p.x * this.c - p.z * this.s) * this.scale,
      y: this.cy + ((p.x * this.s + p.z * this.c) * this.tilt - p.y * this.lift) * this.scale,
    };
  }

  direction(x: number, y: number) {
    const z = y / this.tilt, len = Math.hypot(x, z) || 1;
    return { dx: (x * this.c + z * this.s) / len, dz: (z * this.c - x * this.s) / len };
  }
}

// Packed colours used by the ground drawing. Zero RGB is opaque ink.
export const grey = (n: number) => 0xff000000 | (n * 0x010101);
export const rgb = (n: number) => 0xff000000 | (n >> 16) | (n & 0xff00) | ((n & 255) << 16);

/** Compare a guide sample with the nearest solid surface at that pixel. */
export function hiddenAt(depth: Float32Array, width: number, x: number, y: number, height: number) {
  const col = Math.round(x), row = Math.round(y);
  return col >= 0 && col < width && row >= 0 && row * width < depth.length
    && depth[row * width + col] > height + .035;
}

export function outline(ctx: CanvasRenderingContext2D, source: HTMLCanvasElement, colour: string) {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (const [x, y] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) ctx.drawImage(source, x, y);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(source, 0, 0);
}
