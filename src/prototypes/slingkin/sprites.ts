import { surface, TAU } from './stack';
import { star } from './sky';

type Ctx = CanvasRenderingContext2D;
type Cover = (x: number, y: number, w: number, h: number) => void;

export function oval(ctx: Ctx, x: number, y: number, w: number, h: number, colour: string, line = 0, dash = 0) {
  ctx.fillStyle = colour;
  w = Math.ceil(w);
  h = Math.max(1, Math.ceil(h));
  x = Math.round(x);
  y = Math.round(y);
  for (let i = -h; i <= h; i++) {
    const r = Math.round(Math.sqrt(1 - (i / h) ** 2) * w);
    if (!line) ctx.fillRect(x - r, y + i, r * 2 + 1, 1);
    else {
      const inner = Math.abs(i) < h - line ? Math.round(Math.sqrt(1 - (i / (h - line)) ** 2) * (w - line)) : 0;
      for (let j = -r; j <= r; j++) {
        if (Math.abs(j) < inner || (dash && Math.cos(Math.atan2(i / h, j / w) * dash) < -.42)) continue;
        ctx.fillRect(x + j, y + i, 1, 1);
      }
    }
  }
}

const ink = '#000';
const gemPixels = [
  '.....k.....',
  '....kwk....',
  '...kwwyk...',
  '..kwwyypk..',
  '.kwwyyyppk.',
  'kwyyyyyppok',
  'kyyyppppook',
  '.kyppppook.',
  '..kyppook..',
  '...kypok...',
  '....kyk....',
  '.....k.....',
];

function pixels(pattern: string[], palette: Record<string, string>) {
  const c = surface(pattern[0].length, pattern.length);
  pattern.forEach((row, i) => [...row].forEach((key, j) => {
    if (!palette[key]) return;
    c.fillStyle = palette[key];
    c.fillRect(j, i, 1, 1);
  }));
  return c.canvas;
}

export function diamond() {
  return pixels(gemPixels, { k: '#ffffff', w: '#ffffff', y: '#50ffdb', p: '#12d5ff', o: '#19a8ff' });
}

// A single golden apple represents a perfect run, from the score to the Orchard.
export function goldenFruit() {
  const fruit = pixels([
    '......s..ggg..',
    '......ssggg...',
    '..hhyy.sggyy..',
    '.hyywwyyyyyyg.',
    'hyywwyyyyyyyyo',
    'hywyyyyyyyyyyo',
    'hyyyyyyyyyyyyo',
    'hyyyyyyyyyyayo',
    '.yyyyyyyyyaao.',
    '.ayyyyyyyaaao.',
    '..aayyyaaaao..',
    '...oaa.aaao...',
    '....oo..oo....',
  ], { s: '#ffefd2', h: '#fffa96', w: '#fff', y: '#ffda2c', a: '#ffab16', o: '#ff791a', g: '#baff29' });
  fruit.className = 'sk-fruit';
  fruit.title = 'Golden fruit · 3 gems and a friend in one run within par + 2';
  fruit.setAttribute('role', 'img');
  fruit.setAttribute('aria-label', 'Golden fruit');
  return fruit;
}

export function drawGem(ctx: Ctx, sprite: HTMLCanvasElement, x: number, y: number, scale: number, t: number, cover?: Cover) {
  const w = Math.max(7, Math.round(scale * (.49 + .11 * Math.cos(t * 2.7))));
  const h = Math.max(9, Math.round(scale * .72));
  x = Math.round(x);
  y = Math.round(y + scale * .09 * Math.sin(t * 3));

  for (let j = 0; j <= h; j++) {
    const half = Math.ceil((1 - Math.abs(j * 2 / h - 1)) * w * .5);
    ctx.fillStyle = ink;
    ctx.fillRect(x - half - 1, y - (h >> 1) + j - 1, half * 2 + 3, 2);
    cover?.(x - half - 1, y - (h >> 1) + j - 1, half * 2 + 3, 2);
  }
  ctx.drawImage(sprite, x - (w >> 1), y - (h >> 1), w, h);
  const phase = Math.sin(t * 3.4);
  star(ctx, x - w * .66, y - h * .3, phase > .35 ? 2 : 0, '#ffffff');
  star(ctx, x + w * .6, y + h * .22, phase < -.3 ? 1 : 0, '#fff');
}

export function flag(ctx: Ctx, x: number, y: number, u: number, t: number, cover?: Cover) {
  x = Math.round(x);
  y = Math.round(y - u * .23);
  const h = Math.round(u * 2.48), w = Math.max(1, Math.round(u * .08));
  const top = y - h;
  ctx.fillStyle = ink;
  ctx.fillRect(x - w, top, 2 * w + 1, h);
  cover?.(x - w, top, 2 * w + 1, h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - w + 1, top, 2 * w - 1, h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - w + 1, top, w, h);
  const fw = Math.round(u * 1.31), fh = Math.round(u * .85);
  for (let a = 0; a <= fw; a++) {
    const f = a / fw;
    const rise = Math.round(Math.sin(f * 6 - t * 5) * f * u * .1 - f * u * .04);
    const b = top + Math.round(u * .18) + rise, off = Math.max(0, (f - .68) * 1.28);
    const end = fh - Math.round(off * fh);
    const start = Math.round(off * fh);
    ctx.fillStyle = ink;
    ctx.fillRect(x + a + w, b + start - 1, 1, end - start + 2);
    cover?.(x + a + w, b + start - 1, 1, end - start + 2);
    ctx.fillStyle = '#ff4800';
    ctx.fillRect(x + a + w, b + start, 1, end - start);
    ctx.fillStyle = f < .15 || (f > .5 && f < .61) ? '#ff5016' : '#ff5314';
    ctx.fillRect(x + a + w, b + start, 1, Math.round((end - start) * .72));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + a + w, b + start, 1, 1);
    if (f > .16 && f < .46) {
      // Bright central diamond stitched into the pennant.
      const length = Math.round(fh * (.21 - Math.abs(f - .31) * 1.4));
      ctx.fillStyle = '#fffcea';
      ctx.fillRect(x + a + w, b + Math.round(fh / 2) - length, 1, length * 2);
    }
  }
  oval(ctx, x, top, w + 1, w + 1, ink);
  oval(ctx, x, top, w, w, '#ffffff');
  ctx.fillStyle = '#fffbe5';
  ctx.fillRect(x - 1, top - 1, 2, 2);
}

export function burstRing(ctx: Ctx, x: number, y: number, unit: number, fraction: number, colour: string) {
  for (let i = 0; i < 18; i++) {
    const theta = i / 18 * TAU;
    const d = unit * (.5 + fraction * .9);
    const size = Math.ceil((1 - fraction) * unit * .17);
    ctx.fillStyle = colour;
    ctx.fillRect(Math.round(x + d * Math.cos(theta)), Math.round(y + d * Math.sin(theta) * .48), size, size);
  }
}
