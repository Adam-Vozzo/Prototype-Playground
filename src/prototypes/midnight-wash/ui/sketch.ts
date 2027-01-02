import { Rng } from '../core/rng';
import type { Rgb } from '../core/types';
import { blot, clouds, INK, sheet, stroke, wobble } from './paper';

/** Side views in centimetres, nose at x = 0, tarmac at y = 0. Rough on purpose: they're what you'd draw on your knee. */
interface Side { l: number; h: number; top: [number, number][]; glass: [number, number][][]; wheels: [number, number][]; r: number; lines: [number, number][][]; lamp: [number, number, number, number]; tail: [number, number, number, number] }
const SIDES: Record<string, Side> = {
  hachi: { l: 418, h: 133, r: 30, wheels: [[78, 30], [318, 30]], lamp: [3, 60, 22, 11], tail: [398, 66, 17, 16],
    top: [[6, 28], [0, 42], [3, 64], [10, 73], [70, 82], [128, 89], [184, 130], [214, 133], [262, 132], [350, 101], [410, 99], [418, 88], [417, 54], [411, 30]],
    glass: [[[142, 91], [187, 125], [226, 127], [226, 92]], [[233, 92], [233, 127], [260, 126], [316, 100], [310, 92]]], lines: [[[6, 56], [412, 58]], [[134, 88], [138, 40], [150, 30]], [[229, 90], [232, 38]], [[206, 78], [220, 78]]] },
  kitsune: { l: 434, h: 127, r: 31, wheels: [[80, 31], [342, 31]], lamp: [10, 60, 24, 10], tail: [414, 62, 18, 11],
    top: [[8, 26], [0, 38], [4, 56], [18, 68], [90, 82], [178, 90], [224, 125], [262, 127], [300, 122], [410, 84], [430, 78], [434, 52], [426, 28]],
    glass: [[[190, 92], [227, 120], [258, 122], [262, 93]], [[269, 93], [266, 122], [292, 119], [344, 96], [340, 92]]], lines: [[[14, 52], [428, 54]], [[182, 89], [178, 40], [186, 29]], [[266, 92], [268, 38]], [[242, 78], [256, 78]], [[60, 84], [120, 92], [172, 92]]] },
  raijin: { l: 458, h: 139, r: 33, wheels: [[86, 33], [364, 33]], lamp: [2, 62, 20, 14], tail: [434, 72, 22, 15],
    top: [[4, 28], [0, 40], [0, 68], [8, 78], [90, 88], [152, 93], [202, 135], [236, 139], [300, 137], [360, 104], [408, 104], [410, 116], [452, 117], [450, 104], [458, 96], [457, 50], [452, 28]],
    glass: [[[166, 95], [206, 129], [242, 132], [244, 95]], [[251, 95], [250, 132], [296, 130], [338, 104], [336, 95]]], lines: [[[4, 58], [454, 58]], [[156, 92], [154, 42], [164, 30]], [[248, 94], [250, 36]], [[222, 80], [238, 80]], [[110, 28], [330, 28]]] },
  suisei: { l: 430, h: 122, r: 32, wheels: [[82, 32], [326, 32]], lamp: [24, 60, 34, 8], tail: [404, 58, 24, 9],
    top: [[10, 24], [0, 34], [6, 50], [36, 64], [92, 78], [152, 85], [208, 118], [240, 122], [276, 118], [342, 97], [396, 92], [424, 80], [430, 52], [420, 26]],
    glass: [[[166, 88], [210, 113], [240, 117], [276, 113], [326, 97], [312, 88]]], lines: [[[156, 85], [152, 42], [166, 28]], [[266, 88], [272, 38]], [[176, 46], [250, 50]], [[250, 74], [264, 74]]] },
  hako: { l: 330, h: 186, r: 27, wheels: [[58, 27], [266, 27]], lamp: [2, 76, 15, 15], tail: [318, 74, 11, 26],
    top: [[4, 26], [0, 38], [0, 84], [8, 98], [36, 108], [74, 176], [92, 186], [306, 186], [322, 178], [330, 110], [330, 50], [326, 26]],
    glass: [[[48, 112], [80, 168], [130, 170], [130, 112]], [[142, 112], [142, 170], [214, 170], [214, 112]], [[226, 112], [226, 170], [304, 170], [310, 112]]], lines: [[[2, 66], [328, 66]], [[136, 178], [136, 32]], [[220, 178], [220, 32]], [[146, 98], [158, 98]], [[142, 72], [216, 72]]] },
};

const hex = (c: Rgb): string => '#' + c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');

/** A car from the sketchbook, nose to the right. `part` lets the gauge draw the wash and the pencil on separate sheets. */
export function carSketch(id: string, paint: Rgb, width: number, part: 'all' | 'wash' | 'pencil' = 'all', pencil = INK): HTMLCanvasElement {
  const S = SIDES[id] ?? SIDES.hachi!, dpr = Math.min(3, Math.max(2, devicePixelRatio || 1)), W = width * dpr, k = (W * 0.92) / 460, H = 216 * k, [c, x] = sheet(W, H), r = new Rng(id.length * 91 + 7);
  const X = (v: number): number => W / 2 + (S.l / 2 - v) * k, Y = (v: number): number => H - (v + 12) * k;
  const body = (o = 0): void => { x.beginPath(); S.top.forEach(([a, b], i) => (i ? x.lineTo(X(a) + o, Y(b) + o) : x.moveTo(X(a) + o, Y(b) + o))); x.closePath(); };
  if (part !== 'pencil') {
    if (part === 'all') { x.globalAlpha = 0.5; x.drawImage(blot(S.l * k * 1.06, 30 * k, '#2a3158', 5, 0.8, 0.3), X(S.l) - S.l * k * 0.03, Y(16)); x.globalAlpha = 1; }
    // The wash never quite meets the line.
    x.save(); body(2.4 * dpr * 0.5); x.clip();
    const n = clouds(r, 46 * k), im = x.createImageData(c.width, c.height), D = im.data, col = paint.map((v) => v * 255);
    for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { const o = (j * c.width + i) * 4, h = (H - j) / k - 12, m = n(i, j) - 0.5, shade = 1 - Math.max(0, 0.36 - (h - 28) / 170) * 0.9 + m * 0.22; D[o] = col[0]! * shade; D[o + 1] = col[1]! * shade; D[o + 2] = Math.min(255, col[2]! * (shade * 0.85 + 0.15) + 8); D[o + 3] = 236 - Math.max(0, m) * 90; }
    const [b, bx] = sheet(W, H); bx.putImageData(im, 0, 0); x.drawImage(b, 0, 0); x.restore();
    for (const g of S.glass) { x.beginPath(); g.forEach(([a, b2], i) => (i ? x.lineTo(X(a), Y(b2)) : x.moveTo(X(a), Y(b2)))); x.closePath(); const f = x.createLinearGradient(0, Y(S.h), 0, Y(85)); f.addColorStop(0, '#8fb0cc'); f.addColorStop(1, '#2f3f72'); x.fillStyle = f; x.fill(); }
    x.fillStyle = '#fff0c4'; { const [a, b2, w, h] = S.lamp; x.fillRect(X(a + w), Y(b2 + h), w * k, h * k); } x.fillStyle = '#c93a2a'; { const [a, b2, w, h] = S.tail; x.fillRect(X(a + w), Y(b2 + h), w * k, h * k); }
    for (const [a, b2] of S.wheels) { x.fillStyle = '#232a4c'; x.beginPath(); x.arc(X(a), Y(b2), S.r * k, 0, 7); x.fill(); x.fillStyle = '#b9bccb'; x.beginPath(); x.arc(X(a), Y(b2), S.r * 0.55 * k, 0, 7); x.fill(); }
  }
  if (part !== 'wash') {
    x.lineCap = 'round'; x.lineJoin = 'round';
    const line = (pts: [number, number][], w: number, a: number, close = false): void => {
      for (let pass = 0; pass < 2; pass++) {
        const wx = wobble(r, 40), wy = wobble(r, 40), over = pass ? 1.2 : 0.8; x.strokeStyle = pencil; x.globalAlpha = a * (pass ? 0.45 : 0.9); x.lineWidth = w * k * (pass ? 0.7 : 1); x.beginPath(); let t = 0;
        const all = close ? [...pts, pts[0]!] : pts;
        all.forEach(([p, q], i) => { const [p0, q0] = all[Math.max(0, i - 1)]!, len = Math.hypot(p - p0, q - q0), n = Math.max(1, Math.round(len / 14)); for (let s = i ? 1 : n; s <= n; s++) { const u = s / n, px = p0 + (p - p0) * u, py = q0 + (q - q0) * u; t += len / n; const X1 = X(px) + wx(t) * over * k, Y1 = Y(py) + wy(t) * over * k; t === 0 || (i === 0) ? x.moveTo(X1, Y1) : x.lineTo(X1, Y1); } }); x.stroke();
      }
      x.globalAlpha = 1;
    };
    line(S.top, 3.2, 0.95, true); for (const g of S.glass) line(g, 2, 0.8, true); for (const l of S.lines) line(l, 1.6, 0.6);
    for (const [a, b] of S.wheels) { const ring = (rad: number): [number, number][] => Array.from({ length: 19 }, (_, i) => [a + Math.cos((i / 18) * 6.283) * rad, b + Math.sin((i / 18) * 6.283) * rad]); line(ring(S.r), 3, 0.95); line(ring(S.r * 0.55), 1.7, 0.7); for (let i = 0; i < 5; i++) line([[a, b], [a + Math.cos(i * 1.2566) * S.r * 0.5, b + Math.sin(i * 1.2566) * S.r * 0.5]], 1.4, 0.6); }
    if (part === 'all') { x.globalAlpha = 0.55; x.drawImage(stroke({ w: W * 0.94, h: 5 * k, color: INK, seed: 8, dry: 0.95, taper: 0.8 }), W * 0.03, Y(1)); x.globalAlpha = 1; }
  }
  c.style.width = `${width}px`; c.style.height = `${H / dpr}px`; c.setAttribute('aria-hidden', 'true'); return c;
}


// ───────── the car on the dashboard ─────────

/** The sticker's paint, before anything's knocked off it: half the work, and always the same. */
let wash: HTMLCanvasElement | null = null, washFor = '';
/**
 * Your car, painted on paper and cut out. The paint is how much of it is left: knocks wash it off from the tail forwards, down to bare primer,
 * and leave marks that stay until it's mended, at the same steps as on the model in cars/: scratches at 80%, a dent at 60, tape, a cracked window and a
 * bumper hanging off at 40, a dead tail lamp at 20, and at 5 it sags. Hot, it glows at the nose.
 */
export function carSticker(c: HTMLCanvasElement, id: string, paint: Rgb, width: number, body: number, hot = 0): void {
  const S = SIDES[id] ?? SIDES.hachi!, dpr = Math.min(3, Math.max(2, devicePixelRatio || 1)), W = Math.round(width * dpr), k = W / 496, H = Math.round((S.h + 46) * k), x = c.getContext('2d')!;
  c.width = W; c.height = H; c.style.width = `${W / dpr}px`; c.style.height = `${H / dpr}px`;
  const X = (v: number): number => W / 2 + (S.l / 2 - v) * k, Y = (v: number): number => H - (v + 27) * k, low = body < 0.3;
  const line = (p: [number, number][], g = x): void => { g.beginPath(); p.forEach(([a, b], i) => (i ? g.lineTo(X(a), Y(b)) : g.moveTo(X(a), Y(b)))); };
  const shape = (g = x): void => { line(S.top, g); g.closePath(); for (const [a, b] of S.wheels) { g.moveTo(X(a) + S.r * k, Y(b)); g.arc(X(a), Y(b), S.r * k, 0, 7); } };
  const hang = body < 0.4; // the back bumper's coming off
  if (body < 0.05) { x.translate(W / 2, H / 2); x.rotate(-0.06); x.translate(-W / 2, -H / 2); }
  // Cut out a little wide of the line, and inked round so it stands out on a pale sky too.
  x.lineJoin = x.lineCap = 'round'; x.strokeStyle = 'rgba(20,18,40,.9)'; x.lineWidth = 23 * k; shape(); x.stroke(); x.save(); x.shadowColor = 'rgba(14,12,22,.6)'; x.shadowBlur = 5 * dpr; x.shadowOffsetY = 1.5 * dpr; x.strokeStyle = low ? '#f0694a' : '#fbf4e2'; x.fillStyle = '#fbf4e2'; x.lineWidth = 15 * k; shape(); x.stroke(); x.restore(); x.fillStyle = body < 0.985 ? '#aaa4ba' : '#fbf4e2'; shape(); x.fill();
  // The wash, with a wet edge where it stops.
  const [p, g] = sheet(W, H);
  const which = [id, paint, width, dpr].join(); if (washFor !== which) { washFor = which; wash = carSketch(id, paint, (460 / 496 / 0.92) * width, 'wash'); }
  const src = wash!, sk = (src.width * 0.92) / 460; g.drawImage(src, W / 2 - src.width / 2, Y(0) - (src.height - 12 * sk));
  const from = X(S.l + 4), to = X(-4), edge = from + (to - from) * (1 - body), r = new Rng(41), n = wobble(r, 13 * k), m = wobble(r, 46 * k), at = (y: number): number => edge + (m(y) * 15 + n(y) * 4) * k;
  if (body < 0.985) {
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(-5, -5); for (let y = -5; y <= H + 5; y += 2) g.lineTo(at(y), y); g.lineTo(-5, H + 5); g.closePath(); g.fill();
    // Thin paint still there behind the edge, and a darker rim where it dried.
    g.globalCompositeOperation = 'source-atop'; g.strokeStyle = hex(paint.map((v) => v * 0.42) as Rgb); g.globalAlpha = 0.6; g.lineWidth = 5 * k; g.beginPath(); for (let y = -5; y <= H + 5; y += 2) g.lineTo(at(y), y); g.stroke(); g.globalAlpha = 1;
  }
  x.save(); shape(); x.clip(); x.globalAlpha = 0.16; x.drawImage(src, W / 2 - src.width / 2, Y(0) - (src.height - 12 * sk)); x.globalAlpha = 0.5; x.strokeStyle = INK; x.lineWidth = 1.8 * k; for (let i = -H; i < edge + H; i += 13 * k) { x.beginPath(); x.moveTo(Math.min(i, edge), H - Math.max(0, i - edge)); x.lineTo(Math.min(i + H, edge), Math.max(0, i + H - edge)); if (i < edge) x.stroke(); } x.globalAlpha = 1; x.drawImage(p, 0, 0);
  if (hot > 0) { const f = x.createRadialGradient(X(40), Y(74), 0, X(40), Y(74), 130 * k); f.addColorStop(0, `rgba(255,120,40,${0.95 * hot})`); f.addColorStop(0.45, `rgba(232,58,30,${0.7 * hot})`); f.addColorStop(1, 'rgba(232,58,30,0)'); x.fillStyle = f; x.fillRect(0, 0, W, H); }
  x.restore();
  // Ink on top.
  x.strokeStyle = INK; x.lineWidth = 4.6 * k; line(S.top); x.closePath(); x.stroke(); x.lineWidth = 2.6 * k; for (const q of S.glass) { line(q); x.closePath(); x.stroke(); } x.globalAlpha = 0.55; x.lineWidth = 2 * k; for (const q of S.lines) { line(q); x.stroke(); } x.globalAlpha = 1;
  for (const [a, b] of S.wheels) { const gone = X(a) < edge; x.beginPath(); x.arc(X(a), Y(b), S.r * k, 0, 7); x.fillStyle = gone ? '#6b7090' : '#1d2344'; x.fill(); x.lineWidth = 3 * k; x.strokeStyle = INK; x.stroke(); x.beginPath(); x.arc(X(a), Y(b), S.r * 0.56 * k, 0, 7); x.fillStyle = '#e9e4d8'; x.fill(); x.lineWidth = 2 * k; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(X(a), Y(b)); x.lineTo(X(a) + Math.cos(i * 1.2566 - 0.3) * S.r * 0.5 * k, Y(b) + Math.sin(i * 1.2566 - 0.3) * S.r * 0.5 * k); x.stroke(); } }
  // What it's been through.
  const mid = S.l * 0.56, tape = (a: number, b: number, l: number, turn: number): void => { x.save(); x.translate(X(a), Y(b)); x.rotate(turn); x.fillStyle = '#e9cd8c'; x.strokeStyle = 'rgba(70,50,20,.55)'; x.lineWidth = 1.4 * k; x.beginPath(); x.rect((-l / 2) * k, -7.5 * k, l * k, 15 * k); x.fill(); x.stroke(); x.restore(); };
  const bolt = (q: [number, number][], w: number, col: string): void => { x.strokeStyle = col; x.lineWidth = w * k; line(q); x.stroke(); };
  if (body < 0.8) { bolt([[mid + 34, 62], [mid - 20, 66], [mid - 66, 63]], 3, '#fbf4e2'); bolt([[mid + 20, 54], [mid - 34, 57]], 2.4, '#fbf4e2'); }
  if (body < 0.6) { bolt([[S.l - 16, 82], [S.l - 34, 66], [S.l - 20, 54]], 4.2, INK); bolt([[S.l - 34, 66], [S.l - 58, 70]], 3, INK); }
  if (body < 0.4) { tape(S.l - 46, 76, 58, 0.5); tape(S.l - 44, 74, 58, -0.55); const q = S.glass[0]!, cx = (q[0]![0] + q[2]![0]) / 2, cy = (q[0]![1] + q[1]![1]) / 2; for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; bolt([[cx, cy], [cx + Math.cos(a) * 15, cy + Math.sin(a) * 11], [cx + Math.cos(a + 0.25) * 30, cy + Math.sin(a + 0.25) * 17]], 2.2, '#fbf4e2'); } }
  if (body < 0.2) { const [a, b, w, h] = S.tail; x.fillStyle = '#2a2f52'; x.fillRect(X(a + w), Y(b + h), w * k, h * k); tape(S.l - 86, 92, 60, 0.12); }
  if (hang) { x.save(); x.translate(X(S.l - 4), Y(44)); x.rotate(-0.5); x.fillStyle = '#9aa0b8'; x.strokeStyle = INK; x.lineWidth = 3 * k; x.beginPath(); x.rect(-44 * k, -5 * k, 58 * k, 14 * k); x.fill(); x.stroke(); x.restore(); }
}