import * as THREE from 'three';
import fontUrl from '../assets/sign.woff2?url';
import type { LegKind } from '../core/types';
import { shared } from '../paint/materials';

/**
 * Every sign's lettering, painted once onto one texture (shared.tSigns) and cut up with uv(). Text is real: Japanese expressway green, blue, yellow
 * and amber dots. The font is a subset of M PLUS 1p ExtraBold (SIL OFL, assets/sign-LICENSE.txt), so it looks the same on every device.
 */
const SIZE = 2048, TALL = 3200, SLOTS = 9, PAD = 5, FONT = 'MW Sign';
export type Uv = readonly [number, number, number, number];
export const GREEN = '#0d6a47', BLUE = '#1b4fa3', WHITE = '#f6f3e6', INK = '#1c2030';
type C = CanvasRenderingContext2D;
interface Cell { x: number; y: number; w: number; h: number; uv: Uv; draw: (c: C, w: number, h: number) => void; back?: string }

const face = (px: number): string => `800 ${px}px "${FONT}", "Hiragino Sans", "Yu Gothic", "Noto Sans CJK JP", sans-serif`;
/** Text squeezed to fit `max` px, centred on (x, y) unless told otherwise. */
function text(c: C, t: string, x: number, y: number, px: number, max: number, align: CanvasTextAlign = 'center', space = 0): void {
  c.font = face(px); c.textAlign = 'left'; c.textBaseline = 'middle'; c.letterSpacing = `${space}px`;
  const w = c.measureText(t).width - space, k = Math.min(1, max / w), left = align === 'center' ? x - (w * k) / 2 : align === 'right' ? x - w * k : x;
  c.save(); c.translate(left, y); c.scale(k, 1); c.fillText(t, 0, 0); c.restore(); c.letterSpacing = '0px';
}
const round = (c: C, x: number, y: number, w: number, h: number, r: number): void => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const poly = (c: C, ...p: number[]): void => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i]!, p[i + 1]!); c.closePath(); };

/** What each kind of leg is called on a sign, its colour, and its pictogram drawn in a 100 × 100 box. */
const KINDS: Record<LegKind, { en: string; jp: string; fill: string; ink: string; draw: (c: C) => void }> = {
  duel: { en: 'RACE', jp: '勝負', fill: '#d8402c', ink: '#fff6e8', draw: (c) => { c.save(); c.translate(50, 50); c.transform(1, 0, -0.16, 1, 0, 0); c.font = face(74); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('V', -26, -6); c.fillText('S', 27, 12); c.restore(); c.lineWidth = 7; c.strokeStyle = '#ffd35a'; c.beginPath(); c.moveTo(68, 0); c.lineTo(46, 46); c.lineTo(58, 50); c.lineTo(34, 100); c.stroke(); } },
  parking: { en: 'REST AREA', jp: '休憩所', fill: '#1f57b5', ink: '#ffffff', draw: (c) => { c.lineWidth = 6; c.strokeStyle = '#fff'; round(c, 6, 6, 88, 88, 14); c.stroke(); c.font = face(84); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P', 52, 54); } },
  courier: { en: 'DELIVERY', jp: '配達', fill: '#e8a92c', ink: '#2a1d10', draw: (c) => { round(c, 10, 30, 80, 62, 5); c.fill(); poly(c, 10, 28, 24, 10, 76, 10, 90, 28); c.fill(); c.fillStyle = '#e8a92c'; c.fillRect(43, 10, 14, 34); c.fillRect(10, 27, 80, 4); } },
  patrol: { en: 'POLICE', jp: '取締中', fill: '#f3f0e6', ink: '#151a2c', draw: (c) => { c.fillRect(14, 74, 72, 16); c.fillStyle = '#d8281f'; c.beginPath(); c.moveTo(24, 70); c.lineTo(24, 50); c.arc(50, 50, 26, Math.PI, 0); c.lineTo(76, 70); c.fill(); c.strokeStyle = '#d8281f'; c.lineWidth = 7; for (const [a, b, d, e] of [[50, 16, 50, 2], [22, 26, 12, 14], [78, 26, 88, 14], [14, 48, 0, 44], [86, 48, 100, 44]] as const) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); } } },
  boss: { en: 'BOSS', jp: '頂上決戦', fill: '#3a1238', ink: '#ffd35a', draw: (c) => { poly(c, 6, 24, 28, 52, 50, 12, 72, 52, 94, 24, 84, 78, 16, 78); c.fill(); c.fillRect(16, 82, 68, 10); } },
  cruise: { en: 'QUIET', jp: '流し', fill: '#0a5238', ink: '#f6f3e6', draw: (c) => { poly(c, 38, 34, 62, 34, 94, 96, 6, 96); c.fill(); c.fillStyle = '#0a5238'; for (const [y, h, w] of [[38, 8, 4], [52, 12, 6], [72, 20, 9]] as const) c.fillRect(50 - w / 2, y, w, h); c.fillStyle = '#ffd98a'; c.beginPath(); c.arc(76, 16, 14, 0, 7); c.fill(); c.fillStyle = '#0a5238'; c.beginPath(); c.arc(70, 11, 12, 0, 7); c.fill(); } },
};
/** A fat arrow in a 100-box, pointing up, turned by `a`. */
function arrow(c: C, x: number, y: number, size: number, a: number): void { c.save(); c.translate(x, y); c.rotate(a); c.scale(size / 100, size / 100); poly(c, 0, -50, 42, 0, 15, 0, 15, 50, -15, 50, -15, 0, -42, 0); c.fill(); c.restore(); }

const MESSAGES: Record<string, [string, string?]> = {
  wet: ['路面注意', '滑りやすい'], rain: ['大雨 注意', '速度 落とせ'], fog: ['霧 注意', '前照灯 点灯'], sleep: ['眠気 注意', '休憩を'], clear: ['渋滞 なし', '安全運転'], night: ['夜間工事中', '左右 注意'],
};
/** Amber lamps: text drawn tiny, then every pixel becomes a round bulb. */
function bulbs(c: C, w: number, h: number, lines: [string, string?]): void {
  const n = 4, cols = Math.floor(w / n), rows = Math.floor(h / n), t = document.createElement('canvas'); t.width = cols; t.height = rows;
  const q = t.getContext('2d', { willReadFrequently: true })!; q.fillStyle = '#fff'; text(q, lines[0], cols / 2, lines[1] ? rows * 0.34 : rows / 2, rows * (lines[1] ? 0.58 : 0.8), cols * 0.94);
  if (lines[1]) text(q, lines[1], cols / 2, rows * 0.79, rows * 0.36, cols * 0.94);
  const d = q.getImageData(0, 0, cols, rows).data; c.fillStyle = '#0b0b10'; c.fillRect(0, 0, w, h);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const a = d[(y * cols + x) * 4 + 3]! / 255; c.fillStyle = a > 0.42 ? (y > rows * 0.62 && lines[1] ? '#b8f08a' : '#ffb03a') : '#1b1714'; c.beginPath(); c.arc((x + 0.5) * n, (y + 0.5) * n, a > 0.42 ? n * 0.5 : n * 0.3, 0, 7); c.fill(); }
}

class Atlas {
  private canvas = document.createElement('canvas'); private c: C; readonly texture: THREE.CanvasTexture;
  private cells = new Map<string, Cell>(); private x = 0; private y = 0; private row = 0; private font: FontFace; private gone = false;
  private names: { key: string; cell: Cell }[] = [];
  /** Names painted since the sheet was last sent, and a little page to send one on: the whole sheet again is 26 MB, and a frame late. */
  private late: Cell[] = []; private page = document.createElement('canvas');
  constructor() {
    this.canvas.width = SIZE; this.canvas.height = TALL; this.c = this.canvas.getContext('2d')!;
    this.texture = new THREE.CanvasTexture(this.canvas); this.texture.colorSpace = THREE.SRGBColorSpace; this.texture.anisotropy = 8;
    this.fixed(); this.paint();
    this.font = new FontFace(FONT, `url(${fontUrl})`, { weight: '800' });
    void this.font.load().then((f) => { if (this.gone) return; document.fonts.add(f); this.paint(); }, () => { /* the system's own font will do */ });
  }
  ready(): Promise<unknown> { return this.font.loaded.catch(() => null); }
  private paint(): void { this.c.clearRect(0, 0, SIZE, TALL); for (const k of this.cells.values()) this.one(k); this.texture.needsUpdate = true; this.late.length = 0; }
  /** Before each picture: sends the names that are new. */
  send(r: THREE.WebGLRenderer): void {
    if (!this.late.length) return; r.initTexture(this.texture);
    for (const k of this.late) {
      const w = (this.page.width = k.w + PAD * 2), h = (this.page.height = k.h + PAD * 2), x = k.x - PAD, y = k.y - PAD; this.page.getContext('2d')!.drawImage(this.canvas, x, y, w, h, 0, 0, w, h);
      r.copyTextureToTexture(new THREE.Texture(this.page), this.texture, null, this.to.set(x, TALL - y - h)); // a canvas goes up bottom first
    }
    this.late.length = 0;
  }
  private to = new THREE.Vector2();

  private one(k: Cell): void {
    const c = this.c; c.save();
    if (k.back) { c.fillStyle = k.back; c.fillRect(k.x - PAD, k.y - PAD, k.w + PAD * 2, k.h + PAD * 2); }
    c.beginPath(); c.rect(k.x - PAD, k.y - PAD, k.w + PAD * 2, k.h + PAD * 2); c.clip(); c.translate(k.x, k.y); k.draw(c, k.w, k.h); c.restore();
  }
  private add(key: string, w: number, h: number, back: string | undefined, draw: Cell['draw']): Cell {
    if (this.x + w + PAD * 2 > SIZE) { this.x = 0; this.y += this.row; this.row = 0; }
    const x = this.x + PAD, y = this.y + PAD; this.x += w + PAD * 2; this.row = Math.max(this.row, h + PAD * 2);
    if (this.y + this.row > TALL) { console.warn('sign atlas is full', key); return this.cells.values().next().value!; }
    const k: Cell = { x, y, w, h, back, draw, uv: [x / SIZE, 1 - (y + h) / TALL, (x + w) / SIZE, 1 - y / TALL] };
    this.cells.set(key, k); return k;
  }
  uv(key: string): Uv { return (this.cells.get(key) ?? this.cells.get('green'))!.uv; }
  /** A road's name as it reads on a gantry. Painted the first time it's asked for, over the one used longest ago. */
  name(sign: readonly [string, string]): Uv {
    const key = sign.join('|'); let k = this.names.find((n) => n.key === key);
    if (!k) {
      k = this.names.shift()!; k.key = key; this.names.push(k);
      k.cell.draw = (c, w) => { c.fillStyle = WHITE; text(c, sign[0], w / 2, 76, 124, w - 36, 'center', 6); text(c, sign[1], w / 2, 163, 46, w - 60, 'center', 4); };
      this.one(k.cell); if (!this.late.includes(k.cell)) this.late.push(k.cell);
    }
    return k.cell.uv;
  }
  private fixed(): void {
    const all: Parameters<Atlas['add']>[] = [], A = (...a: Parameters<Atlas['add']>): void => { all.push(a); };
    for (let i = 0; i < SLOTS; i++) this.names.push({ key: '', cell: this.add(`name${i}`, 576, 192, GREEN, () => {}) });
    A('green', 24, 24, GREEN, () => {}); A('white', 24, 24, WHITE, () => {}); A('blue', 24, 24, BLUE, () => {});
    for (const [k, v] of Object.entries(KINDS)) A(`kind:${k}`, 384, 192, GREEN, (c, w, h) => {
      c.fillStyle = v.fill; round(c, 12, 14, w - 24, h - 28, 20); c.fill(); c.fillStyle = v.ink;
      c.save(); c.translate(30, 40); c.scale(1.12, 1.12); v.draw(c); c.restore();
      c.fillStyle = v.ink; text(c, v.en, 262, 78, 74, 206); text(c, v.jp, 262, 138, 44, 200, 'center', 4);
    });
    for (const m of ['500m', '250m', ''] as const) for (const a of [-1, 1] as const) A(`way:${m}${a < 0 ? 'L' : 'R'}`, 192, 192, GREEN, (c) => { c.fillStyle = WHITE; if (m) { arrow(c, 96, 68, 116, a * 0.75); text(c, m, 96, 160, 50, 176); } else arrow(c, 96, 98, 158, a * 0.62); });
    A('exit', 384, 64, GREEN, (c, w, h) => { c.fillStyle = WHITE; round(c, 4, 4, w - 8, h - 8, 8); c.fill(); c.fillStyle = GREEN; text(c, '分岐  JUNCTION', w / 2, h / 2 + 2, 40, w - 40, 'center', 3); });
    for (const [k, v] of Object.entries(MESSAGES)) A(`vms:${k}`, 448, 168, '#0b0b10', (c, w, h) => bulbs(c, w, h, v));
    for (const n of ['40', '50', '60', '80']) A(`limit:${n}`, 128, 128, undefined, (c) => { c.fillStyle = '#fbf9f0'; c.beginPath(); c.arc(64, 64, 63, 0, 7); c.fill(); c.strokeStyle = '#c92a20'; c.lineWidth = 15; c.beginPath(); c.arc(64, 64, 53, 0, 7); c.stroke(); c.fillStyle = '#1b3f92'; text(c, n, 64, 67, 66, 78); });
    A('chevron', 128, 128, '#f2c12c', (c) => { c.fillStyle = '#17161c'; poly(c, 26, -8, 66, -8, 112, 64, 66, 136, 26, 136, 72, 64); c.fill(); });
    A('stripes', 192, 48, '#f2c12c', (c) => { c.fillStyle = '#17161c'; for (let i = -1; i < 6; i++) { poly(c, i * 48, 60, i * 48 + 24, 60, i * 48 + 60, -12, i * 48 + 36, -12); c.fill(); } });
    A('beacon', 128, 128, '#17161c', (c) => { c.fillStyle = '#ffa21f'; arrow(c, 64, 64, 118, -Math.PI / 2); });
    for (const [k, t, u] of [['curve', '', ''], ['deer', '動物', '注意'], ['rocks', '落石', '注意']] as const) A(`warn:${k}`, 160, 160, undefined, (c) => {
      c.fillStyle = '#17161c'; poly(c, 80, 0, 160, 80, 80, 160, 0, 80); c.fill(); c.fillStyle = '#f7c52e'; poly(c, 80, 9, 151, 80, 80, 151, 9, 80); c.fill(); c.fillStyle = '#17161c';
      if (t) { text(c, t, 80, 62, 40, 84); text(c, u, 80, 103, 40, 84); } else { c.lineWidth = 13; c.strokeStyle = '#17161c'; c.beginPath(); c.moveTo(62, 122); c.bezierCurveTo(62, 76, 98, 92, 98, 52); c.stroke(); poly(c, 98, 28, 118, 58, 78, 58); c.fill(); } });
    for (const [k, jp, en] of [['bayshore', '汐見海底トンネル', 'SHIOMI UNDERSEA TUNNEL'], ['inner', '八重坂トンネル', 'YAESAKA TUNNEL'], ['touge', '霧見隧道', 'KIRIMI TUNNEL'], ['coast', '磯鳴トンネル', 'ISONARI TUNNEL']] as const) A(`bore:${k}`, 512, 112, '#2a3144', (c, w) => { c.fillStyle = WHITE; text(c, jp, w / 2, 42, 58, w - 40, 'center', 6); text(c, en, w / 2, 91, 24, w - 60, 'center', 3); });
    A('exitway', 192, 96, '#11824c', (c, w) => { c.fillStyle = '#f2fff4'; c.fillRect(w - 74, 12, 56, 72); c.fillStyle = '#11824c'; c.beginPath(); c.arc(136, 26, 9, 0, 7); c.fill(); c.strokeStyle = '#11824c'; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(134, 40); c.lineTo(126, 58); c.lineTo(142, 66); c.lineTo(138, 84); c.moveTo(126, 58); c.lineTo(108, 76); c.moveTo(134, 40); c.lineTo(152, 48); c.moveTo(133, 40); c.lineTo(114, 46); c.stroke(); c.fillStyle = '#f2fff4'; text(c, '非常口', 56, 50, 36, 92); });
    A('sos', 96, 128, '#1d8a4e', (c) => { c.fillStyle = '#fff'; text(c, 'SOS', 48, 38, 42, 82); text(c, '非常', 48, 78, 30, 80); text(c, '電話', 48, 108, 30, 80); });
    A('digits', 480, 64, GREEN, (c) => { c.fillStyle = WHITE; for (let i = 0; i < 10; i++) text(c, String(i), i * 48 + 24, 34, 60, 44); });
    for (const [k, jp, en, back] of [['pass', '霧見峠', '標高 842 m', '#5a3d22'], ['sea', '潮風街道', '日の出まで 28 km', '#1d5a86'], ['tsunami', '津波注意', '高台へ', '#1d5a86']] as const) A(`place:${k}`, 384, 176, back, (c, w, h) => { c.strokeStyle = c.fillStyle = WHITE; c.lineWidth = 6; round(c, 8, 8, w - 16, h - 16, 14); c.stroke(); text(c, jp, w / 2, 70, 82, w - 50, 'center', 4); text(c, en, w / 2, 135, 36, w - 60); });
    // Paint for the road: only the shape matters, the brush gives the colour.
    A('paint:slow', 192, 448, undefined, (c) => { c.fillStyle = '#fff'; c.save(); c.scale(1, 1.5); text(c, '徐', 96, 72, 176, 180); text(c, '行', 96, 224, 176, 180); c.restore(); });
    for (const n of ['40', '60', '80']) A(`paint:${n}`, 176, 288, undefined, (c) => { c.fillStyle = '#fff'; c.save(); c.scale(1, 1.9); text(c, n, 88, 78, 146, 168); c.restore(); });
    const lane = (key: string, turn: number): void => { A(`paint:${key}`, 128, 384, undefined, (c) => { c.fillStyle = '#fff'; if (!turn) { poly(c, 64, 6, 104, 146, 78, 146, 78, 378, 50, 378, 50, 146, 24, 146); c.fill(); return; } c.save(); if (turn < 0) { c.translate(128, 0); c.scale(-1, 1); } poly(c, 122, 92, 78, 176, 78, 128, 58, 160, 58, 378, 30, 378, 30, 134, 78, 72, 78, 12); c.fill(); c.restore(); }); };
    lane('ahead', 0); lane('left', -1); lane('right', 1);
    // The rest area.
    // Each cell has the shape of the board it goes on (world/parking/*.ts), or the letters come out squashed.
    for (const [k, t, back, ink] of [['menu', '月見そば 四百円', '#f1e4c4', INK], ['menu2', 'カレー丼 五百円', '#f1e4c4', INK], ['menu3', 'おでん あります', '#b8382a', WHITE], ['drinks', 'つめたい', '#1e5fae', WHITE], ['hot', 'あたたかい', '#c4392c', WHITE]] as const) A(`shop:${k}`, 320, 72, back, (c, w, h) => { c.fillStyle = ink; text(c, t, w / 2, h / 2 + 2, 50, w - 30, 'center', 2); });
    A('shop:tall', 96, 320, '#b8382a', (c) => { c.fillStyle = WHITE; [...'営業中'].forEach((t, i) => text(c, t, 48, 62 + i * 98, 82, 88)); });
    const P = (c: C, x: number, y: number, size: number): void => { c.fillStyle = WHITE; round(c, x, y, size, size, size * 0.12); c.fill(); c.fillStyle = BLUE; text(c, 'P', x + size / 2, y + size * 0.54, size * 0.92, size * 0.9); c.fillStyle = WHITE; };
    A('pa:bayshore', 456, 128, BLUE, (c, w) => { P(c, 14, 14, 100); text(c, '汐見', 280, 50, 72, 300, 'center', 6); text(c, 'SHIOMI PARKING AREA', 280, 102, 26, w - 160); });
    A('pa:inner', 810, 92, BLUE, (c, _w, h) => { P(c, 12, 11, h - 22); text(c, '八重坂', 250, h / 2 + 3, 74, 300, 'center', 10); c.fillRect(402, 16, 3, h - 32); text(c, 'YAESAKA', 430, 30, 34, 350, 'left', 3); text(c, 'PARKING AREA', 430, 66, 34, 350, 'left', 3); }); // long and low: everything on one line
    A('pa:touge', 504, 56, '#3a2417', (c, w, h) => { c.fillStyle = '#f0d9a4'; text(c, '霧見峠 茶屋', w / 2, h / 2 + 2, 44, w - 40, 'center', 8); });
    A('pa:coast', 502, 80, '#f3ead2', (c, w, h) => { c.fillStyle = '#b8382a'; c.fillRect(0, 0, w, 7); c.fillRect(0, h - 7, w, 7); c.fillStyle = '#1b3a5c'; text(c, '磯鳴漁港食堂', w / 2, h / 2 + 2, 56, w - 40, 'center', 6); });
    A('shop:coffee', 320, 72, '#3a2016', (c, w, h) => { c.fillStyle = '#ffd98a'; text(c, '珈琲 夜船', w / 2, h / 2 + 2, 56, w - 30, 'center', 8); });
    // Cloths over a doorway: one letter to each.
    for (const [k, t, w, back, ink] of [['soba', 'そばうどん', 490, '#233a6b', WHITE], ['dango', 'おだんご', 530, '#7a2b22', '#fff3dc'], ['diner', '食堂', 160, '#1e4a78', WHITE]] as const) A(`shop:${k}`, w, 72, back, (c, W_, h) => { c.fillStyle = ink; [...t].forEach((l, i) => text(c, l, ((i + 0.5) * W_) / t.length, h / 2 + 2, 60, 66)); });
    A('shop:amazake', 96, 320, '#f3ead2', (c) => { c.fillStyle = '#a3271c'; [...'甘酒'].forEach((t, i) => text(c, t, 48, 86 + i * 130, 84, 88)); });
    A('shop:tea', 96, 128, '#ffe2ac', (c) => { c.fillStyle = '#4a2413'; text(c, '茶', 48, 68, 84, 90); });
    const chalk = (key: string, head: string, rows: [string, string][]): void => A(key, 144, 224, '#23322c', (c, w) => { c.fillStyle = '#ffd98a'; text(c, head, w / 2, 32, 32, w - 20); c.fillStyle = '#e9efe4'; rows.forEach(([a, b], i) => { text(c, a, 12, 84 + i * 44, 25, 78, 'left'); text(c, b, w - 12, 84 + i * 44, 23, 46, 'right'); }); });
    chalk('shop:board', '本日の一杯', [['深煎り', '三百'], ['浅煎り', '三百'], ['ココア', '四百'], ['ドーナツ', '百']]); chalk('shop:catch', '今朝の魚', [['あじ', '四百'], ['さば', '五百'], ['いか焼き', '三百'], ['あら汁', '二百']]);
    // Fogged glass with a kitchen behind it: a bottle on the sill, a kettle, two heads bent over bowls.
    A('shop:steamy', 320, 144, '#f2b766', (c, w, h) => { const G = c.createLinearGradient(0, 0, 0, h); G.addColorStop(0, '#ffd894'); G.addColorStop(1, '#d98a45'); c.fillStyle = G; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(122,58,34,.55)'; for (const [x, s] of [[70, 1], [214, 0.92]] as const) { c.beginPath(); c.ellipse(x, 78, 19 * s, 22 * s, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(x, 146, 44 * s, 48 * s, 0, 0, 7); c.fill(); } c.fillStyle = 'rgba(70,64,40,.6)'; c.fillRect(128, 96, 14, 48); c.fillRect(132, 78, 6, 20); c.fillRect(276, 104, 26, 40); c.fillStyle = 'rgba(255,240,205,.38)'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse((i * 71) % w, 24 + ((i * 47) % 60), 44, 17, 0.2, 0, 7); c.fill(); } });
    A('neon:fish', 288, 180, undefined, (c) => { const line = (w: number, s: string): void => { c.lineWidth = w; c.strokeStyle = s; c.lineJoin = c.lineCap = 'round'; c.beginPath(); c.moveTo(20, 92); c.bezierCurveTo(70, 26, 160, 26, 212, 88); c.lineTo(266, 42); c.quadraticCurveTo(248, 92, 266, 140); c.lineTo(212, 94); c.bezierCurveTo(160, 156, 70, 156, 20, 92); c.moveTo(92, 56); c.quadraticCurveTo(116, 92, 92, 128); c.moveTo(136, 78); c.quadraticCurveTo(148, 92, 136, 106); c.moveTo(168, 78); c.quadraticCurveTo(180, 92, 168, 106); c.stroke(); }; line(13, '#1aa7b4'); line(6, '#c9fff6'); c.fillStyle = '#ffd98a'; c.beginPath(); c.arc(62, 80, 9, 0, 7); c.fill(); });
    A('shop:can', 192, 256, '#eef6ee', (c) => { const T = ['#c4392c', '#e8a92c', '#1e5fae', '#2f8a56', '#6b3b20', '#f0efe6']; for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { c.fillStyle = '#23303c'; c.fillRect(8 + i * 30, 12 + r * 60, 26, 46); c.fillStyle = T[(i * 2 + r * 3 + (i >> 1)) % 6]!; round(c, 12 + i * 30, 18 + r * 60, 18, 34, 4); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(14 + i * 30, 28 + r * 60, 14, 8); c.fillStyle = '#f7f4e8'; c.fillRect(8 + i * 30, 58 + r * 60, 26, 7); } });
    // Coming onto a two-way road: the yellow diamond's two arrows on a board you can read in the dark, and the blue disc on the island.
    A('twoway', 192, 244, '#f7c52e', (c, w, h) => { c.strokeStyle = c.fillStyle = '#17161c'; c.lineWidth = 7; round(c, 7, 7, w - 14, h - 14, 12); c.stroke(); arrow(c, 58, 92, 82, 0); c.fillRect(48, 120, 20, 34); arrow(c, 134, 96, 82, Math.PI); c.fillRect(124, 38, 20, 34); text(c, '対面通行', w / 2, 184, 42, w - 34); text(c, 'TWO-WAY', w / 2, 218, 26, w - 40, 'center', 2); });
    A('keep', 128, 128, '#17161c', (c) => { c.fillStyle = '#f6f3e6'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill(); c.fillStyle = '#1b56c4'; c.beginPath(); c.arc(64, 64, 55, 0, 7); c.fill(); c.fillStyle = '#f6f3e6'; arrow(c, 62, 66, 92, -Math.PI * 0.75); });
    // Bills, pasted in rows along the site hoardings of the Inner Loop: big flat shapes, meant to be read in half a second.
    A('bill:0', 128, 176, '#e8c33a', (c, w) => { c.fillStyle = '#c4392c'; c.beginPath(); c.arc(64, 74, 44, 0, 7); c.fill(); c.fillStyle = '#fff6e0'; text(c, '祭', 64, 78, 66, 70); c.fillStyle = INK; text(c, '八月十日', 64, 146, 30, w - 20); });
    A('bill:1', 128, 176, '#1d2f63', (c, w) => { c.fillStyle = '#f6dfa0'; c.beginPath(); c.arc(84, 50, 27, 0, 7); c.fill(); c.fillStyle = '#4c78b8'; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(20 + i * 44, 112 + (i % 2) * 6, 40, 14, 0, 0, 7); c.fill(); } c.fillStyle = WHITE; text(c, '夜の海', 64, 146, 36, w - 16); });
    A('bill:2', 128, 176, '#f1e6cf', (c, w) => { c.fillStyle = '#d9582f'; poly(c, 0, 0, 128, 0, 128, 66, 0, 112); c.fill(); c.fillStyle = '#fff6e0'; text(c, '大売出', 64, 40, 40, w - 14); c.fillStyle = '#23303c'; text(c, '三割引', 64, 138, 40, w - 18); });
    A('bill:3', 128, 176, '#2f7a63', (c, w) => { c.fillStyle = '#f4efe0'; c.beginPath(); c.ellipse(64, 78, 34, 42, 0, 0, 7); c.fill(); poly(c, 34, 60, 40, 18, 62, 42); c.fill(); poly(c, 94, 60, 88, 18, 66, 42); c.fill(); c.fillStyle = '#23303c'; c.beginPath(); c.arc(52, 70, 5, 0, 7); c.arc(77, 70, 5, 0, 7); c.fill(); c.fillStyle = WHITE; text(c, '猫さがす', 64, 148, 30, w - 14); });
    // Tallest first, so the shelves waste little.
    for (const a of all.sort((x, y) => y[2] - x[2])) this.add(...a);
  }
  dispose(): void { this.gone = true; this.texture.dispose(); document.fonts.delete(this.font); }
}
let atlas: Atlas | null = null;
/** The sign atlas, painted on first use. */
export function signs(): Atlas { if (!atlas) { atlas = new Atlas(); shared.tSigns.value = atlas.texture; } return atlas; }
export function disposeSigns(): void { atlas?.dispose(); atlas = null; shared.tSigns.value = null; }
/** One digit out of the 'digits' strip. */
export function digit(n: number): Uv { const [a, b, c, d] = signs().uv('digits'), w = (c - a) / 10; return [a + w * n, b, a + w * (n + 1), d]; }
