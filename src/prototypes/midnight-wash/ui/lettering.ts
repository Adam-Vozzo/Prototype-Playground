import { clamp, Rng, smooth } from '../core/rng';
import { clouds, sheet, stroke, wobble } from './paper';

interface Letter { ch: string; size: number; dx: number; dy: number; turn: number }
/** Hand-set: every letter has its own size, tilt and place on the line, the way a sign painter would. */
const TOP: Letter[] = [...'Midnight'].map((ch, i) => ({ ch, size: [1.42, 0.96, 1, 1.02, 0.94, 1.02, 1.04, 1.06][i]!, dx: [0, -6, -2, -1, -2, -3, -4, -3][i]!, dy: [6, 2, -2, 0, 2, -3, -2, -8][i]!, turn: [-0.05, 0.02, -0.025, 0.015, -0.03, 0.02, -0.02, 0.035][i]! }));
const LOW: Letter[] = [...'Wash'].map((ch, i) => ({ ch, size: [1.5, 1.04, 1.08, 1.2][i]!, dx: [0, -14, -4, -4][i]!, dy: [4, 2, 0, -4][i]!, turn: [-0.04, 0.03, -0.03, 0.04][i]! }));

/**
 * The title, lettered with a loaded brush: gouache cream with the bristles showing, a warm bleed round it as if a lamp
 * were behind the paper, and one long red stroke underneath.
 */
export function title(scale = 2): HTMLCanvasElement {
  const W = 760 * scale, H = 400 * scale, [c, x] = sheet(W, H), [m, y] = sheet(W, H), r = new Rng(77);
  const set = (list: Letter[], X: number, Y: number, base: number): number => {
    let at = X;
    for (const l of list) {
      const size = base * l.size * scale; y.font = `${size}px "MW Brush", serif`; y.fillStyle = '#fff';
      y.save(); y.translate(at + l.dx * scale, Y + l.dy * scale); y.rotate(l.turn); y.transform(1, 0, -0.09, 1, 0, 0); y.lineWidth = 3.4 * scale; y.lineJoin = 'round'; y.strokeStyle = '#fff'; y.strokeText(l.ch, 0, 0); y.fillText(l.ch, 0, 0); y.restore();
      at += y.measureText(l.ch).width + (l.dx + 2) * scale;
    }
    return at;
  };
  y.textBaseline = 'alphabetic';
  set(TOP, 34 * scale, 158 * scale, 118); const end = set(LOW, 262 * scale, 342 * scale, 146);
  // Bristle streaks along the pull of the brush, a wobbly cut edge, and paint pooled at the rims.
  const im = y.getImageData(0, 0, W, H), D = im.data, src = new Uint8ClampedArray(D), bx = wobble(r, 34 * scale), by = wobble(r, 27 * scale), fx = wobble(r, 5 * scale), hair = wobble(r, 1.6 * scale), long = wobble(r, 70 * scale), pool = clouds(r, 60 * scale);
  const A = (px: number, py: number): number => { const i = Math.round(px), j = Math.round(py); return i < 0 || j < 0 || i >= W || j >= H ? 0 : src[(j * W + i) * 4 + 3]! / 255; };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const o = (j * W + i) * 4, px = i + by(j) * 1.7 * scale + fx(j * 1.3 + i * 0.4) * 0.7 * scale, py = j + bx(i) * 1.7 * scale + fx(i * 1.1) * 0.5 * scale;
    const a = A(px, py); if (!a) { D[o + 3] = 0; continue; }
    const s = 3.2 * scale, near = (A(px - s, py) + A(px + s, py) + A(px, py - s) + A(px, py + s)) / 4, rim = 1 - near;
    const along = i * 0.34 + j * 0.94, streak = hair(along) * 0.5 + 0.5, thirst = smooth(0.1, 1, long(i * 0.9 - j * 0.35 + 730)) * 0.72;
    const gap = smooth(1.06 - thirst * 0.55, 1.2 - thirst * 0.5, streak + pool(i, j) * 0.35), n = pool(i, j);
    const warm = smooth(0.25, 0.75, n + (j / H - 0.5) * 0.5);
    D[o] = 255 - rim * 8; D[o + 1] = 246 - warm * 20 - rim * 26; D[o + 2] = 226 - warm * 52 - rim * 40;
    D[o + 3] = 255 * a * clamp(1 - gap * 0.92, 0, 1);
  }
  y.putImageData(im, 0, 0);
  // Night bleeding out behind the letters, then the lamp.
  x.save(); x.filter = `blur(${15 * scale}px)`; x.globalAlpha = 0.8; x.drawImage(tinted(m, '#0e1338'), 0, 5 * scale); x.drawImage(tinted(m, '#0e1338'), 0, 5 * scale); x.filter = `blur(${5 * scale}px)`; x.globalAlpha = 0.6; x.drawImage(tinted(m, '#e0703a'), 1.5 * scale, 3 * scale); x.restore();
  const line = stroke({ w: (end - 200 * scale), h: 30 * scale, color: '#d5452c', seed: 63, dry: 0.7, taper: 0.55, bend: -0.5 });
  x.save(); x.translate(240 * scale, 362 * scale); x.rotate(-0.022); x.drawImage(line, 0, 0); x.restore();
  x.drawImage(m, 0, 0);
  // Flicks off the brush.
  for (let i = 0; i < 26; i++) { const a = r.range(0, 6.28), d = r.range(20, 120) * scale, px = end + Math.cos(a) * d * 0.7 + 6 * scale, py = 300 * scale + Math.sin(a) * d * 0.45, q = Math.pow(r.next(), 3) * 3.4 * scale + 0.5 * scale; if (px > W - 4 || py > H - 4) continue; x.globalAlpha = r.range(0.5, 0.95); x.fillStyle = r.chance(0.75) ? '#fbeed0' : '#d5452c'; x.beginPath(); x.ellipse(px, py, q * r.range(0.8, 1.6), q, a, 0, 7); x.fill(); }
  return c;
}

function tinted(m: HTMLCanvasElement, color: string): HTMLCanvasElement { const [c, x] = sheet(m.width, m.height); x.drawImage(m, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); return c; }

/** A word brushed in one go, for headings: ink that runs dry, slightly uneven. `ink` is any CSS colour. */
export function brushed(text: string, px: number, ink: string, seed = 1, font = '"MW Brush"'): HTMLCanvasElement {
  const dpr = 2, [p, q] = sheet(8, 8); q.font = `${px * dpr}px ${font}, serif`; const w = q.measureText(text).width + px * dpr * 0.4; void p;
  const [c, x] = sheet(w, px * dpr * 1.5), r = new Rng(seed); x.font = q.font; x.fillStyle = ink; x.textBaseline = 'middle'; x.fillText(text, px * dpr * 0.15, c.height * 0.52);
  const im = x.getImageData(0, 0, c.width, c.height), D = im.data, hair = wobble(r, 2.4), long = wobble(r, 160), n = clouds(r, 40);
  for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { const o = (j * c.width + i) * 4 + 3; if (!D[o]) continue; const thirst = smooth(0, 1, long(i + j * 0.3)); D[o] = D[o]! * (1 - 0.75 * smooth(1.1 - thirst * 0.6, 1.25 - thirst * 0.5, hair(j * 0.9 + i * 0.14) * 0.5 + 0.5 + n(i, j) * 0.4)) * (0.86 + n(i, j) * 0.2); }
  x.putImageData(im, 0, 0); c.style.height = `${c.height / dpr}px`; c.style.width = `${c.width / dpr}px`; return c;
}
