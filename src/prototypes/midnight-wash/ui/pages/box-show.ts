import { h } from '../../../../lib/dom';
import type { BoxBeat } from '../../audio/box';
import { clamp, Rng, smooth } from '../../core/rng';
import { clouds, INK, sheet, wobble } from '../paper';
import { PORTRAIT_SHAPE, portraitOf } from '../portraits';
import { charmSketch } from '../things';
import where from '../outlines.json?raw';
import all from '../outlines.webp?url';

/** Every car in the box, as a shadow, on one sheet (scripts/midnight-wash/outlines.mjs). */
const SHEET = JSON.parse(where) as { cols: number; w: number; h: number; cars: string[] };
let drawn: HTMLImageElement | null = null, coming: Promise<void> | null = null;
/** Fetches the sheet. Never fails: without it they're question marks, and it's asked for again next time. */
export const outlines = (): Promise<void> => (coming ??= (async () => { const i = new Image(); i.src = all; try { await i.decode(); drawn = i; } catch { coming = null; } })());
/** A few of them huddled together in the dark, `width` CSS pixels wide. */
export function huddle(ids: string[], width: number): HTMLCanvasElement {
  const k = 2, H = width / PORTRAIT_SHAPE, [c, x] = sheet(width * k, H * k); c.style.cssText = `display:block;width:${width}px;max-width:100%;aspect-ratio:${PORTRAIT_SHAPE}`; c.setAttribute('aria-hidden', 'true'); x.scale(k, k);
  void outlines().then(() => { if (!drawn) return; const spots = [[0.2, 0.02, 0.62], [0.52, 0.06, 0.62], [0.02, 0.24, 0.7], [0.34, 0.3, 0.72]].slice(-Math.min(4, ids.length)); spots.forEach(([X, Y, z], n) => { const at = SHEET.cars.indexOf(ids[(n * 7) % ids.length]!); if (at < 0) return; const [q, y] = sheet(SHEET.w, SHEET.h); y.drawImage(drawn!, (at % SHEET.cols) * SHEET.w, Math.floor(at / SHEET.cols) * SHEET.h, SHEET.w, SHEET.h, 0, 0, SHEET.w, SHEET.h); shade(y, SHEET.w, SHEET.h); x.globalAlpha = n < spots.length - 2 ? 0.55 : 1; x.drawImage(q, X! * width, Y! * H, z! * width, z! * H); x.globalAlpha = 1; x.fillStyle = '#ffdf96'; x.beginPath(); x.arc((X! + z! * 0.79) * width, (Y! + z! * 0.7) * H, 1.5, 0, 7); x.fill(); }); }); return c;
}
const shade = (x: CanvasRenderingContext2D, w: number, H: number): void => { x.globalCompositeOperation = 'source-in'; const g = x.createLinearGradient(0, H * 0.2, 0, H); g.addColorStop(0, '#2a1a4a'); g.addColorStop(0.5, '#120f30'); g.addColorStop(1, '#0a0922'); x.fillStyle = g; x.fillRect(0, 0, w, H); };

/**
 * What's behind the shutter. A steel shutter with a rope across it, tied the way a shrine ties off something that matters. You hang your charms on the
 * rope; it pulls tight, a light comes on behind the slit, and the cars still inside go past as shadows, each one knocking the charm as it goes.
 * It's only a show: the car was yours before it began (run/charms.ts), and the one that stops under the charm is always that one.
 *
 * Everything is worked out from one number, the seconds since you paid, so any moment of it can be drawn by itself. Nothing is measured or laid out
 * while it runs: five sheets painted beforehand, moved about.
 */

/** When things happen, in seconds. */
export const T = { down: -0.42, hang: 0.62, tight: 1.0, reel: 1.16, stall: 3.72, tip: 4.18, land: 4.46, snap: 5.02, burst: 5.1, name: 5.78, seal: 6.02, good: 6.3, bad: 6.44, done: 6.62 } as const;
/** When the light swells, closer and closer together. Never more than three in a second. */
const HEART = [1.16, 1.86, 2.46, 2.96, 3.38, 3.74, 4.1];
/** Where it waits, heart beating, if the car itself hasn't come yet. */
const HOLD = 4.98;
/** How many cars go past before yours. */
const PAST = 17;
/** Tests and film strips stop time here. */
export const film: { at: number | null } = { at: null };

const out3 = (u: number): number => 1 - (1 - clamp(u, 0, 1)) ** 3, io = (u: number): number => smooth(0, 1, u), gone = (t: number, at: number, for_: number): number => clamp((t - at) / for_, 0, 1);

/** How many cars have gone past by now. Fast, then slower, all but stopped with the one before yours under the charm, and then it tips over. */
export function reel(t: number): number {
  const hold = PAST - 0.6; // just short of half way between the two
  if (t <= T.reel) return 0;
  if (t < T.stall) { const u = (t - T.reel) / (T.stall - T.reel); return hold * (1 - (1 - u) ** 2.9) ; }
  if (t < T.tip) return hold + 0.07 * io((t - T.stall) / (T.tip - T.stall));
  // Rolls into its place, a little past, and back.
  const u = t - T.tip; return PAST - (PAST - hold - 0.07) * Math.exp(-u * 11) * Math.cos(u * 9.5);
}

interface Spot { x: number; y: number; s: number }
interface Bit { x: number; y: number; vx: number; vy: number; spin: number; turn: number; flip: number; size: number; kind: number; drag: number; late: number }

export class Show {
  readonly root = h('div', { class: 'mw-box-stage', 'aria-hidden': 'true' });
  private cam = h('div', { class: 'mw-box-cam' });
  private floor = h('canvas'); private spill = h('i', { class: 'mw-box-spill' }); private slit = h('canvas', { class: 'mw-box-slit' }); private door = h('canvas', { class: 'mw-box-door' }); private front = h('canvas', { class: 'mw-box-front' });
  private air = h('canvas', { class: 'mw-box-air' }); private flash = h('i', { class: 'mw-box-flash' }); private dark = h('i', { class: 'mw-box-dark' });
  /** Seconds since you paid. Before that: −9, closed and waiting. */
  t = -9; private running = false; private last = 0; private raf = 0; private tickAt = -9; private tickV = 0;
  private W = 0; private H = 0; private idle: Spot = { x: 0, y: 0, s: 1 }; private play: Spot = { x: 0, y: 0, s: 1 }; private from: Spot | null = null;
  /** The slit, in the stage's own pixels round its middle; how far the shutter reaches; where the rope hangs. */
  private w = 0; private tall = 0; private reach = { l: 0, r: 0, u: 0, d: 0 }; private rope = 0; private k = 1; private cell = 0;
  private cars: string[] = []; private order: number[] = []; private shapes: HTMLCanvasElement[] = []; private smears: HTMLCanvasElement[] = [];
  private straw!: HTMLCanvasElement; private warm!: HTMLCanvasElement; private charm!: HTMLCanvasElement; private paper!: HTMLCanvasElement; private bits: Bit[] = []; private petals: HTMLCanvasElement[] = [];
  /** True for as long as the car isn't here to be shown. */
  wait: () => boolean = () => false; /** How long it's been held up, in seconds. */ held = 0;
  /** Whoever's asking: a beat was reached. */
  onbeat: (what: BoxBeat | 'swap' | 'held' | 'late' | 'closed' | 'name' | 'seal' | 'good' | 'bad' | 'done', n: number) => void = () => {};

  constructor() { this.root.classList.add('is-idle'); this.cam.append(this.floor, this.spill, this.slit, this.door, this.front); this.root.append(this.cam, this.dark, this.flash, this.air); }

  /** The cars still inside. They're all drawn from one small sheet, and only the one that's yours, and whoever's beside it at the end, from their own pictures. */
  async load(ids: string[]): Promise<void> {
    this.cars = ids; this.big.clear(); await outlines(); if (this.cars !== ids) return; if (this.W) { this.shadows(); this.glints = []; this.hoard(); } this.draw();
  }
  private big = new Map<number, HTMLCanvasElement>();
  /** Shadows off the sheet: dark at the sill, a little of the night sky along the roof. */
  private shadows(): void {
    const { w, h: H, cars } = SHEET;
    this.shapes = this.cars.map((id) => {
      const [c, x] = sheet(w, H), at = cars.indexOf(id); if (at >= 0 && drawn) x.drawImage(drawn, (at % SHEET.cols) * w, Math.floor(at / SHEET.cols) * H, w, H, 0, 0, w, H); else { x.font = `${H * 0.7}px "MW Brush", serif`; x.textAlign = 'center'; x.fillText('?', w / 2, H * 0.86); } shade(x, w, H); return c;
    });
    // The same at speed: laid over itself along the way it's going. Nobody could tell it's a quarter of the size.
    const W4 = w / 4, H4 = H / 4; this.smears = this.shapes.map((q) => { const [c, x] = sheet(W4 * 1.7, H4); for (let i = 0; i < 36; i++) { x.globalAlpha = 0.085; x.drawImage(q, W4 * 0.35 + (((i * 7) % 36) / 35 - 0.5) * W4 * 0.64, 0, W4, H4); } return c; });
  }
  /** The ones you get a good look at, sharp. */
  private async sharpen(n: number): Promise<void> {
    const ids = this.cars, url = portraitOf(ids[n]!, 0); if (!url) return; const i = new Image(); i.src = url; try { await i.decode(); } catch { return; } if (this.cars !== ids || !this.W) return;
    const W = Math.min(680, Math.round(this.cell * 1.12 * this.k * 1.08)), H = Math.round(W / PORTRAIT_SHAPE), [c, x] = sheet(W, H); x.drawImage(i, 0, 0, W, H); shade(x, W, H); this.big.set(n, c);
  }
  /** All of them together in the dark, row behind row, for as long as nobody's opened it. */
  private hoard(): void {
    const { w, tall, k } = this, n = this.cars.length, [c, x] = sheet(w * k, tall * k); x.scale(k, k); x.drawImage(this.warm, 0, 0, w, tall); const q = new Rng(31), rows = n > 14 ? 3 : n > 5 ? 2 : 1; let at = 0;
    for (let r = 0; r < rows; r++) {
      const left = n - at, here = r === rows - 1 ? left : Math.round(left / (rows - r) * (r === 0 && rows > 1 ? 1.12 : 1)), near = rows === 1 ? 1 : r / (rows - 1), W = Math.min(tall * (0.74 + near * 0.3) * (rows === 1 ? 1.15 : 1), (w * 1.02) / Math.max(1, here * 0.66)), H = W / PORTRAIT_SHAPE, span = Math.min(w * 0.97 - W * 0.9, W * 0.94 * (here - 1)), foot = tall * (rows === 1 ? 0.95 : 0.66 + near * 0.3);
      for (let i = 0; i < here; i++) { const X = w / 2 + (here > 1 ? (i / (here - 1) - 0.5) * span : 0) - W / 2, Y = foot - H + q.range(-1, 1) * tall * 0.006; x.drawImage(this.shapes[at]!, X, Y, W, H); this.glints.push([X + W * 0.79, Y + H * 0.68, q.range(0.5, 1) * (0.5 + near * 0.5)]); at++; }
      // Dust in the lamplight between one row and the next.
      if (r < rows - 1) { const g = x.createLinearGradient(0, tall * 0.15, 0, foot); g.addColorStop(0, 'rgba(255,176,92,0)'); g.addColorStop(1, `rgba(240,140,84,${0.5 - r * 0.16})`); x.fillStyle = g; x.fillRect(0, 0, w, foot + 1); }
    }
    const e = x.createLinearGradient(0, 0, w, 0); for (const [p, a] of [[0, 0.95], [0.16, 0.25], [0.32, 0], [0.68, 0], [0.84, 0.25], [1, 0.95]] as const) e.addColorStop(p, `rgba(20,12,50,${a})`); x.fillStyle = e; x.fillRect(0, 0, w, tall); this.crowd = c;
  }
  private crowd: HTMLCanvasElement | null = null; /** Where a headlamp catches the light: x, y, how much. */ private glints: [number, number, number][] = [];

  /** Paints everything for a page of this size. `hole` is where the ink isn't: the middle of it, and how wide. */
  layout(W: number, H: number, hole: { x: number; y: number; w: number; h: number }): void {
    this.W = W; this.H = H; const up = H > W, w = up ? Math.min(W * 0.94, 520) : Math.min(W * 0.74, H * 1.12, 860), tall = w / (up ? 1.62 : 2.3); this.w = w; this.tall = tall; this.cell = tall * 1.34;
    this.rope = -tall / 2 - tall * 0.3; this.play = { x: W / 2, y: up ? H * 0.45 : H * 0.56, s: 1 };
    const s = Math.min(1, (hole.w * 0.94) / w, (hole.h * 0.62) / tall); this.idle = { x: hole.x, y: hole.y + tall * s * 0.14, s };
    const at = [this.idle, this.play], foot = Math.min(...at.map((p) => (H - p.y) * (up ? 0.56 : 0.66) / p.s)); const sway = 24;
    this.reach = { l: Math.max(...at.map((p) => p.x / p.s)) + sway, r: Math.max(...at.map((p) => (W - p.x) / p.s)) + sway, u: Math.max(...at.map((p) => p.y / p.s)) + sway, d: Math.max(tall / 2 + 34, foot) };
    const { l, r, u, d } = this.reach, below = Math.max(...at.map((p) => (H - p.y) / p.s)) + sway; this.k = Math.min(2, devicePixelRatio || 1, Math.sqrt(3.4e6 / ((l + r) * (u + below))));
    const put = (c: HTMLCanvasElement, x: number, y: number, w_: number, h_: number): CanvasRenderingContext2D => { c.width = Math.round(w_ * this.k); c.height = Math.round(h_ * this.k); c.style.cssText = `left:${x}px;top:${y}px;width:${w_}px;height:${h_}px`; const g = c.getContext('2d')!; g.scale(this.k, this.k); g.translate(-x, -y); return g; };
    this.steel(put(this.door, -l, -u, l + r, u + d)); this.ground(put(this.floor, -l, d - 4, l + r, below - d + 4), d, below);
    put(this.slit, -w / 2, -tall / 2, w, tall); const hang = this.rope - 70; this.top = hang; put(this.front, -l, hang, l + r, tall * 1.15 + 70);
    this.spill.style.cssText = `left:${-w * 0.8}px;top:${d - 10}px;width:${w * 1.6}px;height:${Math.max(90, (below - d) * 1.5)}px`;
    const ak = Math.min(2, devicePixelRatio || 1); this.air.width = Math.round(W * ak); this.air.height = Math.round(H * ak); this.airK = ak;
    this.props(); this.shadows(); this.glints = []; if (this.shapes.length) this.hoard(); if (this.big.size) for (const n of [...this.big.keys()]) void this.sharpen(n); this.draw();
  }
  private top = 0; private airK = 1;

  // ───────── paint ─────────

  private steel(x: CanvasRenderingContext2D): void {
    const { l, r, u, d } = this.reach, { w, tall } = this, W = l + r, rnd = new Rng(12), slat = 27;
    const g = x.createRadialGradient(0, -tall * 0.9, tall * 0.2, 0, -tall * 0.3, Math.max(w, tall * 2) * 0.95); g.addColorStop(0, '#6f8fae'); g.addColorStop(0.45, '#47618f'); g.addColorStop(1, '#232c5c'); x.fillStyle = g; x.fillRect(-l, -u, W, u + d);
    // Water has been running down it for years.
    const [c, y] = sheet(W / 3, (u + d) / 3), im = y.createImageData(c.width, c.height), D = im.data, big = clouds(rnd, 46), drip = clouds(rnd, 11), fine = clouds(rnd, 5);
    for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) { const o = (j * c.width + i) * 4, a = big(i, j) - 0.5, b = drip(i * 1.5, j * 0.09 + 20) - 0.5, v = a * 0.62 + b * 0.5 + (fine(i, j) - 0.5) * 0.16, rust = smooth(0.17, 0.3, b + a * 0.5) * 0.6; const lit = v > 0; D[o] = rust ? 176 : lit ? 205 : 14; D[o + 1] = rust ? 92 : lit ? 222 : 14; D[o + 2] = rust ? 74 : lit ? 236 : 52; D[o + 3] = 255 * clamp(rust ? rust * 0.5 : Math.abs(v) * (lit ? 0.6 : 0.95), 0, 0.6); }
    y.putImageData(im, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(c, -l, -u, W, u + d);
    for (let Y = d - 30; Y > -u - slat; Y -= slat) { const s = x.createLinearGradient(0, Y - slat, 0, Y); s.addColorStop(0, 'rgba(8,8,36,.5)'); s.addColorStop(0.13, 'rgba(255,236,206,.24)'); s.addColorStop(0.4, 'rgba(255,255,255,0)'); s.addColorStop(0.8, 'rgba(14,12,52,.2)'); s.addColorStop(1, 'rgba(8,8,36,.55)'); x.fillStyle = s; x.fillRect(-l, Y - slat, W, slat); x.fillStyle = 'rgba(15,15,48,.72)'; x.fillRect(-l, Y - 1, W, 1.8); }
    // The rail along the bottom, and its two handles.
    x.fillStyle = '#2b376b'; x.fillRect(-l, d - 30, W, 30); x.fillStyle = 'rgba(255,240,214,.3)'; x.fillRect(-l, d - 28, W, 3); x.fillStyle = INK; x.fillRect(-l, d - 31, W, 2.4); x.fillRect(-l, d - 3, W, 3);
    for (const s of [-1, 1]) { x.fillStyle = '#131a42'; x.beginPath(); x.roundRect(s * w * 0.3 - 30, d - 22, 60, 12, 6); x.fill(); x.strokeStyle = 'rgba(255,240,214,.35)'; x.lineWidth = 1.5; x.stroke(); }
    // A frame round the slit: old red lacquer, worn to wood at the corners.
    const a = -w / 2, b = -tall / 2, f = Math.max(9, tall * 0.055); x.save(); x.shadowColor = 'rgba(6,6,30,.75)'; x.shadowBlur = 16 * this.k; x.shadowOffsetY = 7 * this.k; x.fillStyle = '#a93022'; x.beginPath(); x.roundRect(a - f, b - f, w + f * 2, tall + f * 2, 7); x.fill(); x.restore();
    const red = x.createLinearGradient(0, b - f, 0, b + tall + f); red.addColorStop(0, 'rgba(255,170,110,.5)'); red.addColorStop(0.12, 'rgba(255,150,90,0)'); red.addColorStop(1, 'rgba(50,6,40,.5)'); x.fillStyle = red; x.beginPath(); x.roundRect(a - f, b - f, w + f * 2, tall + f * 2, 7); x.fill();
    x.strokeStyle = INK; x.lineWidth = 2.6; x.stroke(); for (const [p, q] of [[a - f / 2, b - f / 2], [a + w + f / 2, b - f / 2], [a - f / 2, b + tall + f / 2], [a + w + f / 2, b + tall + f / 2]] as const) { x.fillStyle = '#eab23c'; x.beginPath(); x.arc(p, q, f * 0.28, 0, 7); x.fill(); x.lineWidth = 1.4; x.stroke(); }
    x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.fillRect(a, b, w, tall); x.globalCompositeOperation = 'source-over'; x.strokeStyle = INK; x.lineWidth = 2.6; x.strokeRect(a, b, w, tall);
  }
  private ground(x: CanvasRenderingContext2D, d: number, below: number): void {
    const { l, r } = this.reach, W = l + r, g = x.createLinearGradient(0, d, 0, below); g.addColorStop(0, '#0c0d2c'); g.addColorStop(0.25, '#1b1d4a'); g.addColorStop(1, '#2b2a63'); x.fillStyle = g; x.fillRect(-l, d - 4, W, below - d + 4);
    const q = new Rng(4); for (let i = 0; i < 70; i++) { const y = d + (below - d) * q.next() ** 1.4, L = q.range(40, 260); x.fillStyle = q.chance(0.5) ? 'rgba(130,140,220,.1)' : 'rgba(6,6,30,.22)'; x.beginPath(); x.ellipse(q.range(-l, r), y, L, 1.5 + ((y - d) / (below - d)) * 6, 0, 0, 7); x.fill(); }
  }
  private props(): void {
    const k = this.k, { w, tall } = this, rnd = new Rng(9);
    // Light behind the slit, as if somebody had a lamp on in there.
    { const [c, x] = sheet(w * k, tall * k); x.scale(k, k); const g = x.createLinearGradient(0, 0, 0, tall); g.addColorStop(0, '#f08a4c'); g.addColorStop(0.42, '#ffc768'); g.addColorStop(0.74, '#ffe7ac'); g.addColorStop(0.75, '#a8553f'); g.addColorStop(1, '#57305c'); x.fillStyle = g; x.fillRect(0, 0, w, tall); const n = wobble(rnd, 40); for (let i = 0; i < 26; i++) { x.fillStyle = i % 2 ? 'rgba(255,246,214,.13)' : 'rgba(196,74,60,.1)'; x.beginPath(); x.ellipse(rnd.range(0, w), rnd.range(0, tall * 0.7), rnd.range(30, 120), rnd.range(8, 26), n(i) * 0.1, 0, 7); x.fill(); } const e = x.createLinearGradient(0, 0, w, 0); for (const [p, a] of [[0, 0.92], [0.2, 0.3], [0.36, 0], [0.64, 0], [0.8, 0.3], [1, 0.92]] as const) e.addColorStop(p, `rgba(28,14,58,${a})`); x.fillStyle = e; x.fillRect(0, 0, w, tall); this.warm = c; }
    // Two strands of straw, twisted.
    { const L = 84, R = 26, [c, x] = sheet(L * k * 2, R * k * 1.4); x.scale(k, k); x.translate(0, R * 0.2); for (let i = -2; i < 9; i++) { const X = i * 28; x.beginPath(); x.moveTo(X, R); x.bezierCurveTo(X + 4, R * 0.35, X + 18, R * 0.05, X + 34, 0); x.bezierCurveTo(X + 46, R * 0.1, X + 42, R * 0.7, X + 28, R); x.closePath(); const g = x.createLinearGradient(0, 0, 0, R); g.addColorStop(0, '#f6e2a8'); g.addColorStop(0.5, '#d9b468'); g.addColorStop(1, '#8a5f38'); x.fillStyle = g; x.fill(); x.strokeStyle = 'rgba(92,58,34,.55)'; x.lineWidth = 0.9; for (let j = 1; j < 5; j++) { x.beginPath(); x.moveTo(X + j * 6, R - 1); x.quadraticCurveTo(X + 8 + j * 5, R * 0.35, X + 32 + j * 2, 2); x.stroke(); } x.strokeStyle = INK; x.lineWidth = 1.7; x.beginPath(); x.moveTo(X, R); x.bezierCurveTo(X + 4, R * 0.35, X + 18, R * 0.05, X + 34, 0); x.stroke(); } x.strokeStyle = INK; x.lineWidth = 2; for (const y of [0, R]) { x.beginPath(); x.moveTo(-4, y); x.lineTo(L * 2 + 4, y); x.stroke(); } this.straw = c; }
    { const t = Math.max(92, tall * 0.62), c = charmSketch(t); this.charm = c; this.charmTall = t; }
    // A strip of white paper, folded into lightning.
    { const t = tall * 0.44, u = t / 4, [c, x] = sheet((u * 2.3) * k, (t + 4) * k); x.scale(k, k); x.translate(1, 1); x.lineJoin = 'round'; for (const [i, a] of [0, 0.62, 0, 0.62].entries()) { x.beginPath(); x.moveTo(a * u + 3, i * u); x.lineTo(a * u + u * 1.3, i * u); x.lineTo(a * u + u * 1.3 - 3, i * u + u * 1.08); x.lineTo(a * u, i * u + u * 1.08); x.closePath(); x.fillStyle = i % 2 ? '#d9d6ea' : '#fffaf0'; x.fill(); x.strokeStyle = INK; x.lineWidth = 1.5; x.stroke(); } this.paper = c; this.paperTall = t + 4; }
    // What comes out with the car: petals, gold leaf, and bits of the paper.
    const p = (n: number, f: (x: CanvasRenderingContext2D) => void): HTMLCanvasElement => { const [c, x] = sheet(n * 2, n * 2); x.scale(2, 2); f(x); return c; };
    const petal = (a: string, b: string) => (x: CanvasRenderingContext2D): void => { const g = x.createLinearGradient(4, 2, 18, 22); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.beginPath(); x.moveTo(12, 23); x.bezierCurveTo(0, 15, 2, 3, 9, 1.5); x.lineTo(12, 5); x.lineTo(15, 1.5); x.bezierCurveTo(22, 3, 24, 15, 12, 23); x.fill(); x.strokeStyle = 'rgba(150,40,70,.4)'; x.lineWidth = 1; x.stroke(); };
    const leaf = (a: string, b: string) => (x: CanvasRenderingContext2D): void => { const g = x.createLinearGradient(3, 3, 20, 20); g.addColorStop(0, a); g.addColorStop(0.5, b); g.addColorStop(1, a); x.fillStyle = g; x.beginPath(); x.moveTo(4, 6); x.lineTo(13, 3); x.lineTo(21, 9); x.lineTo(18, 20); x.lineTo(8, 21); x.closePath(); x.fill(); };
    this.petals = [p(24, petal('#ffe9ec', '#f7a6b4')), p(24, petal('#ffd0d8', '#ee7f97')), p(24, leaf('#c98a1e', '#ffe08a')), p(24, leaf('#ffcf5c', '#fff6cf')), p(24, (x) => { x.fillStyle = '#fffaf0'; x.fillRect(5, 8, 14, 9); x.strokeStyle = INK; x.lineWidth = 1; x.strokeRect(5, 8, 14, 9); })];
    const q = new Rng(21), big = Math.min(this.W, this.H); this.bits = Array.from({ length: 128 }, (_, i): Bit => { const a = q.range(-Math.PI, Math.PI), v = big * q.range(0.5, 2.7), fall = i > 92; return fall ? { x: q.range(-0.1, 1.1) * this.W, y: -q.range(20, this.H * 0.5), vx: q.range(-30, 10), vy: q.range(50, 105), spin: q.range(-2.2, 2.2), turn: q.range(0, 6), flip: q.range(1.4, 3.6), size: q.range(0.5, 0.95), kind: q.chance(0.75) ? (i & 1) : 2, drag: 0, late: q.range(0.3, 1.4) } : { x: this.play.x + Math.cos(a) * w * 0.5 * (i % 7) / 7, y: this.play.y + Math.sin(a) * tall * 0.7 * (i % 7) / 7, vx: Math.cos(a) * v * 1.25, vy: Math.sin(a) * v - big * 0.45, spin: q.range(-7, 7), turn: q.range(0, 6), flip: q.range(4, 12), size: q.range(0.6, 1.3) * (i % 9 ? 1 : 2.1), kind: [0, 1, 0, 2, 3, 1, 2, 4][i % 8]!, drag: q.range(2.6, 4.4), late: 0 }; });
  }
  private charmTall = 0; private paperTall = 0;

  // ───────── one moment of it ─────────

  /** How much light there is behind the shutter, 0–1. */
  private glow(t: number): number {
    if (t < T.tight) return 0.4 + 0.08 * gone(t, T.hang, 0.2); if (t >= HOLD && t < T.snap) { const u = this.held % 1.05; return 0.28 + (this.held > 0 ? 0.5 * Math.exp(-u * 4.5) * Math.min(1, u * 12) : 0); } if (t > T.land) return 0.5 * (1 - 0.5 * io(gone(t, T.land, 0.2))) + 0.25 * (t > T.snap ? gone(t, T.snap, 0.08) * 3 : 0);
    const on = t < T.tight + 0.05 ? 1 : t < T.tight + 0.1 ? 0.35 : 1, base = (0.6 + 0.16 * gone(t, T.reel, 3)) * on; let beat = 0; for (const [i, at] of HEART.entries()) if (t >= at) beat = Math.max(0, Math.exp(-(t - at) * 6.5)) * (0.4 + (0.6 * i) / HEART.length); return Math.min(1, base + beat * 0.4);
  }
  /** Draws it as it is at `t`. */
  draw(t = this.t): void {
    if (!this.W) return; const { cam, play, idle } = this, go = t < 0 ? 0 : io(t / 0.58), up = gone(t, T.burst, 0.3);
    // The camera: over to the middle, closer and closer, holding its breath, and a knock when it goes.
    const a = this.from ?? idle, push = 1 + 0.075 * io(gone(t, T.reel, T.land - T.reel)) + 0.05 * io(gone(t, T.land, T.burst - T.land)), kick = t < T.burst ? 0 : Math.exp(-(t - T.burst) * 9) * Math.sin((t - T.burst) * 52) * 9 + 0, thump = Math.max(...[T.down + 0.42, T.hang, T.tight].map((at) => (t >= at && t < at + 0.5 ? Math.exp(-(t - at) * 13) * Math.cos((t - at) * 48) * 3 : 0)));
    const drop = t < 0 && t >= T.down ? 1 - gone(t, T.down, -T.down) ** 2.2 : 0, s = (a.s + (play.s - a.s) * go) * push;
    cam.style.transform = `translate(${(a.x + (play.x - a.x) * go).toFixed(2)}px, ${(a.y + (play.y - a.y) * go + kick + thump).toFixed(2)}px) scale(${s.toFixed(4)})`;
    // A dip before it flies, as if it took a breath.
    const dip = t > T.snap && t < T.burst ? 9 * io(gone(t, T.snap, 0.08)) : 0, lift = up > 0 ? (this.reach.u + this.reach.d) * 1.08 * (1 - (1 - up) ** 2.4) : drop * (this.reach.u + this.reach.d), ty = `translateY(${(dip - lift).toFixed(1)}px)`; this.door.style.transform = ty; this.slit.style.transform = ty;
    const open = up >= 1; this.cam.style.visibility = open ? 'hidden' : ''; this.floor.style.opacity = this.spill.style.opacity = ''; const L = this.glow(t); this.floor.style.opacity = String(1 - up); this.spill.style.opacity = (L * (1 - up) * 0.95).toFixed(3); this.spill.style.transform = `scale(${(0.8 + L * 0.26).toFixed(3)}, ${(0.55 + L * 0.5).toFixed(3)})`;
    this.dark.style.opacity = (t < 0 ? 0 : t < T.burst ? 0.42 * io(gone(t, 0.1, 0.9)) + 0.34 * io(gone(t, T.land + 0.04, 0.25)) : 0).toFixed(3);
    const f = t < T.burst ? 0 : t < T.burst + 0.07 ? 1 : 1 - out3(gone(t, T.burst + 0.07, 0.75)); this.flash.style.opacity = (f * 0.96).toFixed(3);
    if (!open) { this.window(t, L); this.ropes(t, up, this.k, this.w); }
    if (t < T.hang + 0.05) { const y = this.rope + 26 + 20; this.paid(t, { x: a.x + (play.x - a.x) * go, y: a.y + (play.y - a.y) * go + y * s, s }); } else this.fly(t);
  }
  private window(t: number, L: number): void {
    const { k } = this, x = this.slit.getContext('2d')!, p = reel(t), v = t > T.reel && t < T.land ? (reel(t + 0.008) - reel(t - 0.008)) / 0.016 : 0, W = this.slit.width, H = this.slit.height, land = T.land - 0.1;
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.drawImage(this.warm, 0, 0, W, H); const n = this.cars.length, still = this.crowd ? 1 - gone(t, T.reel, 0.26) : 0; if (still) { x.globalAlpha = still; x.drawImage(this.crowd!, 0, 0, W, H); x.globalAlpha = 1; }
    if (n && still < 1) {
      const cell = this.cell * k, mid = W / 2, fast = smooth(2.5, 8, Math.abs(v)), first = Math.floor(p - mid / cell - 1), last_ = Math.ceil(p + mid / cell + 1);
      for (let i = first; i <= last_; i++) {
        const c = this.order[((i % n) + n) % n]!, mine = i === PAST, X = mid + (i - p) * cell, off = t > land && !mine ? 1 - 0.8 * io(gone(t, land, 0.3)) : 1, grow = mine && t > land ? 1 + 0.07 * io(gone(t, land, 0.5)) : 1, shape = this.big.get(c) ?? this.shapes[c], smear = this.smears[c]; if (!shape || !smear) continue;
        const wid = cell * 1.12 * grow, hgt = wid / PORTRAIT_SHAPE, sw = cell * 1.12 * 1.7, sh = (cell * 1.12) / PORTRAIT_SHAPE, Y = H * 0.97 - hgt; // the wheels on the ground, wherever the picture ends
        if (fast < 1) { x.globalAlpha = (1 - fast) * off * (1 - still); x.drawImage(shape, X - wid / 2, Y, wid, hgt); } if (fast > 0) { x.globalAlpha = fast * 0.9 * (1 - still); x.drawImage(smear, X - sw / 2, H * 0.97 - sh, sw, sh); }
      }
      if (fast > 0.05) { x.globalAlpha = fast * 0.5; x.fillStyle = '#fff3cf'; for (let i = 0; i < 9; i++) { const y = H * (0.1 + 0.085 * i), l = W * (0.25 + 0.2 * ((i * 37) % 5) / 5), q = (((i * 0.37 - p * 0.83) % 1.6) + 1.6) % 1.6; x.fillRect(q * W - l, y, l, Math.max(1, k * (0.8 + (i % 3) * 0.6))); } }
    }
    // It's only as bright as whatever's on in there.
    x.globalAlpha = clamp(0.93 - L * 1.02, 0, 0.93); x.fillStyle = '#130f38'; x.fillRect(0, 0, W, H);
    // Here and there a headlamp catches what light there is.
    if (still) { x.globalCompositeOperation = 'lighter'; for (const [X, Y, a] of this.glints) { const r = this.tall * 0.05 * k * (0.6 + a), g = x.createRadialGradient(X * k, Y * k, 0, X * k, Y * k, r); g.addColorStop(0, `rgba(255,226,160,${0.85 * a * still})`); g.addColorStop(0.25, `rgba(255,186,96,${0.3 * a * still})`); g.addColorStop(1, 'rgba(255,160,80,0)'); x.globalAlpha = 1; x.fillStyle = g; x.fillRect(X * k - r, Y * k - r, r * 2, r * 2); } x.globalCompositeOperation = 'source-over'; }
    if (t > land) { const q = io(gone(t, land, 0.3)), g = x.createRadialGradient(W / 2, H * 0.6, this.cell * k * 0.3, W / 2, H * 0.6, this.cell * k * 0.95); g.addColorStop(0, 'rgba(18,12,50,0)'); g.addColorStop(1, 'rgba(18,12,50,.86)'); x.globalAlpha = q; x.fillStyle = g; x.fillRect(0, 0, W, H); }
    x.globalAlpha = 1; const s = x.createLinearGradient(0, 0, 0, H * 0.16); s.addColorStop(0, 'rgba(14,8,40,.75)'); s.addColorStop(1, 'rgba(14,8,40,0)'); x.fillStyle = s; x.fillRect(0, 0, W, H * 0.16);
  }
  private ropes(t: number, up: number, k: number, w: number): void {
    const x = this.front.getContext('2d')!, { l, r } = this.reach; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, this.front.width, this.front.height); x.setTransform(k, 0, 0, k, l * k, -this.top * k);
    const hung = t >= T.hang, tight = io(gone(t, T.tight, 0.1)), pull = hung && t < T.tight ? 20 * (1 - Math.exp(-(t - T.hang) * 14) * Math.cos((t - T.hang) * 24)) : 0, ring = t >= T.tight ? Math.exp(-(t - T.tight) * 8) * Math.sin((t - T.tight) * 70) * 7 : 0, strain = t > T.stall && t < T.land ? Math.sin(t * 92) * 1.1 : 0;
    const drop = t < 0 && t >= T.down ? 1 - gone(t, T.down, -T.down) ** 2.2 : 0, sag = (26 + pull) * (1 - tight) + 5 * tight + ring + strain, R = 26, half = w * 0.75, snap = gone(t, T.snap, 0.34), at = (X: number): number => { const u = Math.min(1, Math.abs(X) / half); return this.rope + sag * (1 - u ** 1.35) - Math.max(0, Math.abs(X) - half) * 0.05; };
    x.translate(0, -drop * (this.reach.u + this.reach.d));
    for (const side of [-1, 1]) {
      const end = side < 0 ? l : r; x.save();
      if (snap > 0) { const q = 1 - (1 - snap) ** 2; x.translate(side * end, at(end)); x.rotate(-side * (q * 1.25)); x.translate(-side * end, -at(end)); x.translate(side * q * 60, -Math.sin(snap * 3) * 30); x.globalAlpha = 1 - snap ** 3; }
      const step = 14, sw = step * k; for (let X = 0; X < end + step; X += step) { const a = side * X, y0 = at(a), y1 = at(a + side * step); x.save(); x.translate(a, y0); x.rotate(Math.atan2(y1 - y0, side * step) + (side < 0 ? Math.PI : 0)); if (side < 0) x.translate(-step, 0); const src = ((side < 0 ? 1e4 * 28 - X - step : X) % 28) * k; x.drawImage(this.straw, src + 28 * k, 0, sw + 1, this.straw.height, 0, -R * 0.7, step + 1 / k, R * 1.4); x.restore(); }
      for (const q of [0.34, 0.66]) { const a = side * w * q, b = at(a), sway = ring * 0.03 + 0.05 * side + (t > 0 ? Math.sin(t * 5 + q * 9) * 0.02 : 0) * (1 - snap), pw = (this.paper.width / this.paper.height) * this.paperTall; x.save(); x.translate(a, b + R * 0.3); x.rotate(sway); x.drawImage(this.paper, -pw / 2, 0, pw, this.paperTall); x.restore(); }
      x.restore();
    }
    // The charm. Every car that goes by flicks it, the way a peg flicks the pointer of a wheel.
    const c = this.charm, ch = this.charmTall, cw = (ch * 50) / 72; if (!hung || up > 0) { if (!hung) { x.strokeStyle = INK; x.lineWidth = 8; x.beginPath(); x.arc(0, at(0) + R * 0.95, 9, 0, 7); x.stroke(); x.strokeStyle = '#e9b544'; x.lineWidth = 4; x.stroke(); } return; }
    const swing = Math.max(0, t - this.tickAt), held = t > T.stall && t < T.tip + 0.02 ? -0.3 * io(gone(t, T.stall - 0.15, 0.5)) : 0, turn = (hung ? Math.exp(-(t - T.hang) * 5) * Math.sin((t - T.hang) * 17) * 0.3 : 0) + (this.tickAt > 0 ? -this.tickV * Math.exp(-swing * 7.5) * Math.cos(swing * 21) : 0) + held, hush = gone(t, T.snap, 0.08);
    const Y = at(0) + R * 0.35, size = 1 + hush * 0.1;
    x.save(); x.translate(0, Y); x.rotate(turn); x.scale(size, size); if (hush > 0) { x.shadowColor = '#fff0b8'; x.shadowBlur = 50 * k * hush; } x.drawImage(c, -cw / 2, -ch * 0.04, cw, ch); x.restore();
    if (hush > 0) { x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(0, Y + ch * 0.5, 0, 0, Y + ch * 0.5, ch * 1.3); g.addColorStop(0, `rgba(255,226,150,${0.8 * hush})`); g.addColorStop(1, 'rgba(255,180,90,0)'); x.fillStyle = g; x.fillRect(-ch * 1.3, Y - ch * 0.8, ch * 2.6, ch * 2.6); x.globalCompositeOperation = 'source-over'; }
  }
  private fly(t: number): void {
    const x = this.air.getContext('2d')!, d = t - T.burst; if (d < 0 || d > 7) { if (this.flown) { this.flown = false; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, this.air.width, this.air.height); } return; }
    this.flown = true; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, this.air.width, this.air.height); const K = this.airK;
    for (const b of this.bits) {
      const q = d - b.late; if (q < 0) continue; const e = b.drag ? (1 - Math.exp(-q * b.drag)) / b.drag : q, X = b.x + b.vx * e + Math.sin(q * 1.7 + b.turn) * 16 * Math.min(1, q), Y = b.y + b.vy * e + (b.drag ? 74 * (q - e) : 0); if (Y > this.H + 30 || X < -30 || X > this.W + 30) continue;
      const a = b.turn + b.spin * (b.drag ? e * 2 + q * 0.3 : q * 0.5), f = Math.cos(q * (b.drag ? b.flip * Math.exp(-q * 0.8) + 2 : b.flip) + b.turn), s = b.size * K; x.globalAlpha = Math.min(1, (6.6 - d) * 0.9); x.setTransform(Math.cos(a) * s * f, Math.sin(a) * s * f, -Math.sin(a) * s, Math.cos(a) * s, X * K, Y * K); x.drawImage(this.petals[b.kind]!, -12, -12, 24, 24);
    }
  }
  private flown = false;
  /** Where the charms come from, and how many: set before `start`. */
  purse = { x: 0, y: 0, n: 1 };
  /** The ones you pay with, one after another onto the same hook. */
  private paid(t: number, hook: Spot): void {
    const x = this.air.getContext('2d')!, K = this.airK, n = Math.min(14, this.purse.n); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, this.air.width, this.air.height); this.flown = true; if (t < 0 || t > T.hang) return;
    for (let i = 0; i < n; i++) { const u = gone(t, i * ((T.hang - 0.4) / Math.max(1, n - 1)), 0.4); if (u <= 0 || u >= 1) continue; const e = u * u * (3 - 2 * u), side = (i % 2 ? 1 : -1) * (18 + (i * 29) % 46), X = this.purse.x + (hook.x - this.purse.x) * e + Math.sin(u * Math.PI) * side, Y = this.purse.y + (hook.y - this.purse.y) * e - Math.sin(u * Math.PI) * (70 + (i * 17) % 60), h_ = (30 + (this.charmTall * hook.s - 30) * e * (i === n - 1 ? 1 : 0.6)) * K, a = (1 - e) * (i % 2 ? 1.7 : -1.5); x.setTransform(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), X * K, Y * K); x.drawImage(this.charm, (-h_ * 25) / 72, 0, (h_ * 50) / 72, h_); }
  }

  // ───────── running it ─────────

  /** Starts the show for the car that's already yours. `inside`: what was in there, yours too. `again`: the shutter has to come down first. */
  start(mine: string, again = false): void {
    const n = this.cars.indexOf(mine), rest = this.cars.map((_, i) => i).filter((i) => i !== n); for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j]!, rest[i]!]; }
    // Whoever's on the left of yours when it stops is somebody else, if there's anybody else. Yours is at 0, and PAST counts from there.
    const all = [n, ...rest], turn = PAST % all.length; this.order = all.map((_, i) => all[(((i - turn) % all.length) + all.length) % all.length]!);
    this.held = 0; void this.sharpen(n); void this.sharpen(this.order[(((PAST - 1) % all.length) + all.length) % all.length]!);
    this.from = again ? this.play : null; this.t = again ? T.down : 0; this.tickAt = -9; this.running = true; this.last = 0; this.root.classList.remove('is-over', 'is-idle'); this.onbeat(again ? 'down' : 'pay', 0); this.draw(); this.raf = requestAnimationFrame(this.frame);
  }
  /** Comes down in front of the picture, and waits. */
  enter(): void { this.from = null; this.t = T.down; this.running = true; this.last = 0; this.onbeat('down', 0); this.draw(); this.raf = requestAnimationFrame(this.frame); }
  private entering(t: number): void { if (t < -0.01) { this.t = t; this.draw(); return; } this.stop(); this.t = -9; this.draw(); this.onbeat('closed', 0); }
  /** From when you pay until there's something to press again. */
  get on(): boolean { return this.running && !this.root.classList.contains('is-idle') && this.t < T.done; }
  private frame = (now: number): void => {
    if (!this.running) return; if (!this.root.isConnected) { this.stop(); this.onbeat('off', 0); return; }
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0; this.last = now; if (film.at === null) this.step(this.t + dt); else if (film.at > this.t) this.step(film.at); this.raf = requestAnimationFrame(this.frame);
  };
  /** On to `t`, with everything that happens on the way. */
  step(t: number): void {
    if (this.root.classList.contains('is-idle')) { this.entering(t); return; }
    // Not without the car. It holds its breath instead, for as long as it takes.
    if (t >= HOLD && this.t < T.burst && this.wait()) { const on = this.t >= HOLD - 1e-6 ? Math.max(0, t - HOLD) : 0, a = Math.floor(this.held / 1.05); this.held += on; if (on && Math.floor(this.held / 1.05) !== a) this.onbeat('heart', 0.5); if (on && this.held - on < 0.9 && this.held >= 0.9) this.onbeat('late', 0); if (this.t >= HOLD - 1e-6) { this.t = HOLD; this.draw(); return; } t = HOLD; if (this.t < HOLD - 0.002) this.step(HOLD - 0.002); this.t = HOLD; this.draw(); this.onbeat('held', 0); return; }
    const was = this.t, hit = (at: number): boolean => was < at && t >= at, B = this.onbeat; this.t = t;
    { const n = Math.min(14, this.purse.n), gap = (T.hang - 0.4) / Math.max(1, n - 1); for (let i = 0; i < n - 1; i++) if (hit(0.4 + i * gap)) B('coin', i / n); }
    if (hit(0) && was < -0.01) B('pay', 0); if (hit(T.hang)) B('hang', 0); if (hit(T.hang + 0.2)) B('swap', 0); if (hit(T.tight)) B('tight', 0); if (hit(T.reel)) B('start', 0);
    const a = reel(was), b = reel(t); if (t < T.land && Math.floor(a + 0.5) !== Math.floor(b + 0.5)) { const v = clamp((b - a) / Math.max(0.001, t - was) / 16, 0, 1); this.tickAt = t; this.tickV = 0.24 + 0.3 * v; B('tick', 1 - v); }
    for (const [i, at] of HEART.entries()) if (hit(at)) B('heart', i / (HEART.length - 1)); if (hit(T.stall)) B('stall', 0); if (hit(T.land)) B('land', 0); if (hit(T.snap)) B('snap', 0); if (hit(T.burst)) B('burst', 0);
    for (const k of ['name', 'seal', 'good', 'bad', 'done'] as const) if (hit(T[k])) B(k, 0);
    this.draw(); if (t > T.burst + 7) { this.stop(); this.root.classList.add('is-over'); }
  }
  /** Straight to the moment it opens; if it has, to the end of it. */
  skip(): void { if (this.t < T.burst && this.wait()) { if (this.t < HOLD) { this.t = HOLD - 0.001; this.step(HOLD); } } else if (this.t < T.burst) { this.t = T.burst - 0.001; this.step(T.burst); } else if (this.t < T.done) this.step(T.done); }
  /** Carries on from where it was held up. */
  resume(): void { this.stop(); this.running = true; this.last = 0; this.raf = requestAnimationFrame(this.frame); }
  /** Opened without any of it, for anyone who'd rather things didn't move. */
  straight(): void { this.stop(); this.t = T.burst + 8; this.root.classList.remove('is-idle'); const r = this.root; let a = 1; const fade = (): void => { a -= 0.07; r.style.opacity = String(Math.max(0, a)); if (a > 0) requestAnimationFrame(fade); else { r.classList.add('is-over'); r.style.opacity = ''; } }; fade(); for (const k of ['burst', 'name', 'seal', 'good', 'bad', 'done'] as const) this.onbeat(k, 0); }
  stop(): void { this.running = false; cancelAnimationFrame(this.raf); }
}
