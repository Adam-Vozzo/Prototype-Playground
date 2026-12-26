/** Ravel's smock, laid out flat and drawn a texel at a time, with everything that has been sewn on it and chalk where there is room for more. */
import { random } from '../look/paint';
import { ink, pen, type Pen } from './pix';

export const SMOCK = { w: 150, h: 156 };
export interface Sewn {
  patches: number;
  spools: number;
  temper: number;
  pockets: number;
  pins: number;
  /** Tints of the notions worn, and how many there is room for. */
  worn: number[];
  room: number;
  head: string;
}

/** Is a point on the cloth, and on which piece: 1 body, 2 left sleeve, 3 right sleeve. Asked a hundred thousand times a picture, so it is cut out once. */
let cut: Uint8Array | null = null;
function piece(x: number, y: number) {
  if (x < 0 || y < 0 || x >= SMOCK.w || y >= SMOCK.h) return 0;
  cut ??= Uint8Array.from({ length: SMOCK.w * SMOCK.h }, (_, i) => pieceAt(i % SMOCK.w, Math.floor(i / SMOCK.w)));
  return cut[y * SMOCK.w + x];
}
function pieceAt(x: number, y: number) {
  const c = 66,
    t = (y - 16) / 118;
  const neck = Math.hypot((x - c) / 11, (y - 13) / 8) < 1;
  if (y >= 16 && y < 134 && !neck) {
    const half = 23 + 17 * Math.pow(t, 1.25) + (y > 128 ? Math.sin(x * 0.5) * 0.6 : 0);
    if (Math.abs(x - c) <= half) return 1;
  }
  for (const s of [-1, 1]) {
    // a tube from the shoulder out and down to the cuff
    const ax = c + s * 20,
      ay = 24,
      bx = c + s * 53,
      by = 74;
    const dx = bx - ax,
      dy = by - ay,
      L = Math.hypot(dx, dy),
      u = ((x - ax) * dx + (y - ay) * dy) / L,
      v = Math.abs((x - ax) * dy - (y - ay) * dx) / L;
    if (u > -6 && u < L && v < 9.5 + u * 0.045) return s < 0 ? 2 : 3;
  }
  return 0;
}
/** Where the patches go, the order they are found in: middle of each, and size. */
const PATCHES: [number, number, number, number][] = [
  [52, 50, 15, 13], [83, 104, 16, 15], [31, 52, 12, 12], [78, 38, 13, 12], [48, 112, 15, 16], [102, 56, 12, 13], [66, 86, 14, 12], [96, 122, 13, 12],
  [55, 27, 11, 10], [35, 124, 13, 11], [84, 66, 13, 13], [22, 66, 11, 11], [66, 124, 14, 12], [47, 72, 12, 11], [110, 68, 11, 11], [66, 64, 12, 11],
];
const CLOTHS: [string, string, string, 'plain' | 'check' | 'dots' | 'stripe'][] = [
  ['#8d5a3e', '#a06c4b', '#6f4430', 'check'], ['#7d8f73', '#92a386', '#64755c', 'plain'], ['#c7b48a', '#d6c59e', '#a8956c', 'dots'], ['#5f7a8c', '#7690a1', '#4b6474', 'stripe'],
  ['#9a7048', '#b18558', '#7b5735', 'plain'], ['#8a5c6a', '#a1717f', '#6d4653', 'dots'], ['#b8a878', '#cabb8d', '#94855a', 'check'], ['#58705f', '#6d8674', '#45594b', 'stripe'],
];
const chalk = '#8b8672';

export function drawSmock(s: Sewn, canvas?: HTMLCanvasElement) {
  const p = pen(SMOCK.w, SMOCK.h, canvas),
    r = random(77);
  /* shadow on whatever it lies on */
  for (let y = 0; y < SMOCK.h - 3; y++) for (let x = 0; x < 132; x++) if (piece(x - 1, y - 3) && !piece(x, y)) p.dot(x, y, 'rgba(8,6,4,.55)');
  /* the cloth */
  for (let y = 0; y < 136; y++)
    for (let x = 0; x < 132; x++) {
      const k = piece(x, y);
      if (!k) continue;
      const edge = !piece(x - 1, y) || !piece(x + 1, y) || !piece(x, y - 1) || !piece(x, y + 1);
      // long soft folds, falling from the shoulders on the body and along the arm on the sleeves
      const u = k === 1 ? (x - 66) / (1 + (y - 16) / 150) : (x + y * (k === 2 ? 0.62 : -0.62)) * 1.1,
        fold = Math.sin(u * 0.34 + Math.sin(y * 0.03) * 1.4) * 0.5 + Math.sin(u * 0.13 + 2) * 0.5;
      const over = (x + y) % 2 ? 0.16 : 0,
        lit = fold + over + (k === 1 ? -Math.abs(x - 58) / 70 : k === 2 ? 0.1 : -0.35) + (r() - 0.5) * 0.5;
      p.dot(x, y, edge ? ink.void : lit > 0.45 ? '#4d5d64' : lit > 0.02 ? '#3f4d53' : lit > -0.5 ? '#354147' : '#2a3338');
    }
  /* seams, collar, placket, cuffs, hem */
  const run = (x0: number, y0: number, x1: number, y1: number, color: string) => {
    const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / 4);
    for (let i = 0; i < n; i++) p.line(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, x0 + ((x1 - x0) * (i + 0.55)) / n, y0 + ((y1 - y0) * (i + 0.55)) / n, color);
  };
  run(44, 18, 42, 60, '#6d7d80');
  run(88, 18, 90, 60, '#6d7d80');
  run(28, 130, 104, 130, '#7f8c8a');
  run(14, 66, 24, 80, '#7f8c8a');
  run(118, 66, 108, 80, '#7f8c8a');
  for (let i = 0; i <= 30; i++) {
    const a = Math.PI * (i / 30),
      x = Math.round(66 + Math.cos(a) * 12),
      y = Math.round(14 + Math.sin(a) * 9);
    p.box(x - 1, y, 3, 2, i % 2 ? '#93825c' : '#a8956c');
    p.dot(x, y + 2, ink.void);
  }
  p.box(65, 24, 1, 108, '#232b2f');
  p.box(66, 24, 1, 108, '#53646a');
  for (let y = 32; y < 60; y += 13) {
    p.disc(66, y, 3, ink.void);
    p.disc(66, y, 2.2, '#c7b48a');
    p.dot(65, y - 1, ink.ink);
    p.dot(66, y, ink.ink);
  }

  /* patches */
  PATCHES.forEach(([cx, cy, w, h], i) => {
    const x = cx - (w >> 1),
      y = cy - (h >> 1);
    if (i >= s.patches) {
      dashes(p, x, y, w, h, chalk);
      return;
    }
    const [a, b, c, kind] = CLOTHS[i % CLOTHS.length],
      whole = i < Math.floor(s.patches / 3) * 3;
    p.box(x + 1, y + 1, w, h, ink.void);
    p.box(x, y, w, h, a);
    for (let j = 0; j < h; j++)
      for (let q = 0; q < w; q++) {
        const mark = kind === 'check' ? ((q >> 2) + (j >> 2)) % 2 === 0 : kind === 'stripe' ? q % 4 === 0 : kind === 'dots' ? q % 4 === 1 && j % 4 === 1 : false;
        if (mark) p.dot(x + q, y + j, b);
        else if (r() < 0.16) p.dot(x + q, y + j, (q + j) % 2 ? b : c);
      }
    p.box(x, y + h - 1, w, 1, c);
    // three together make a stitch of health, and then they are sewn in saffron
    const thread = whole ? ink.thread : ink.bone;
    for (let q = 1; q < w - 1; q += 3) {
      p.box(x + q, y - 1, 1, 3, thread);
      p.box(x + q, y + h - 2, 1, 3, thread);
    }
    for (let j = 2; j < h - 1; j += 3) {
      p.box(x - 1, y + j, 3, 1, thread);
      p.box(x + w - 2, y + j, 3, 1, thread);
    }
  });

  /* pockets, along the hem */
  for (let i = 0; i < 5; i++) {
    const x = 30 + i * 15,
      y = 136;
    if (i >= s.pockets) dashes(p, x, y, 11, 12, '#6f6a58');
    else {
      p.box(x, y - 4, 11, 16, ink.void);
      p.box(x + 1, y - 4, 9, 15, '#3f4d53');
      p.box(x + 1, y - 4, 9, 4, '#53646a');
      p.box(x + 1, y, 9, 1, ink.void);
      p.disc(x + 5.5, y - 1, 1.4, '#c7b48a');
      run(x + 2, y + 9, x + 9, y + 9, '#93a09c');
    }
  }
  /* the strap for notions, shoulder to hip */
  for (let i = 0; i < 8; i++) {
    const x = Math.round(47 + i * 5.4),
      y = Math.round(20 + i * 11.2);
    if (i) p.line(x - 5, y - 10, x, y, '#6b5438', 2);
  }
  for (let i = 0; i < 8; i++) {
    const x = Math.round(47 + i * 5.4),
      y = Math.round(20 + i * 11.2);
    if (i >= s.room) continue;
    const tint = s.worn[i];
    p.disc(x + 1, y + 1, 4.6, ink.void);
    p.disc(x + 1, y + 1, 3.6, tint === undefined ? '#4d3c28' : '#' + tint.toString(16).padStart(6, '0'));
    if (tint === undefined) p.disc(x + 1, y + 1, 1.6, ink.void);
    else {
      p.dot(x - 1, y - 1, '#fff2cf');
      p.dot(x, y + 1, ink.void);
      p.dot(x + 2, y + 1, ink.void);
    }
  }
  /* pins, through the left cuff */
  for (let i = 0; i < 5; i++) {
    const x = 9 + i * 4,
      y = 82 + i * 2;
    if (i < s.pins) {
      p.line(x + 5, y - 13, x, y, ink.void, 2);
      p.line(x + 5, y - 13, x, y, '#d8d2bc');
      p.disc(x + 5, y - 14, 2.2, ink.void);
      p.disc(x + 5, y - 14, 1.6, ['#c65a4a', '#e2c25a', '#7d9fb2', '#8fae7a', '#c7b48a'][i]);
    } else for (let k = 0; k < 13; k += 3) p.dot(Math.round(x + (5 * k) / 13), y - k, chalk);
  }
  /* spools, on a cord from the right hip */
  p.line(100, 96, 128, 104, '#6b5438');
  for (let i = 0; i < 6; i++) {
    const x = 106 + (i % 3) * 8,
      y = 102 + Math.floor(i / 3) * 14 + (i % 3) * 2;
    if (i >= s.spools) dashes(p, x, y, 7, 10, '#6f6a58');
    else {
      p.box(x, y, 7, 10, ink.void);
      p.box(x, y, 7, 2, '#a57a48');
      p.box(x, y + 8, 7, 2, '#7d5a34');
      p.box(x + 1, y + 2, 5, 6, ink.thread);
      p.box(x + 1, y + 4, 5, 1, ink.thread2);
      p.box(x + 1, y + 6, 5, 1, ink.thread2);
      p.box(x + 5, y + 2, 1, 6, ink.thread3);
    }
  }
  crook(p, 140, 10, 142, s.temper, s.head);
  return p.canvas;
}
function dashes(p: Pen, x: number, y: number, w: number, h: number, color: string) {
  for (let q = 0; q < w; q++) if (q % 4 < 2) (p.dot(x + q, y, color), p.dot(x + w - 1 - q, y + h - 1, color));
  for (let j = 0; j < h; j++) if (j % 4 < 2) (p.dot(x, y + j, color), p.dot(x + w - 1, y + h - 1 - j, color));
}
/** Steel takes these colours one after another as it is heated and let cool. */
export const TEMPERS = ['#d8b45a', '#b0703a', '#8a4f72', '#4f6fa6', '#86a9ba'];

/** The Crook, standing up, with one of its heads on. */
export function crook(p: Pen, x: number, top: number, foot: number, temper: number, head: string) {
  const bone = ['#d8cfae', '#c2b790', '#9c9170'];
  for (let y = top + 16; y < foot; y++) {
    p.box(x - 2, y, 5, 1, ink.void);
    p.box(x - 1, y, 1, 1, bone[0]);
    p.box(x, y, 1, 1, y % 23 === 0 ? bone[2] : bone[1]);
    p.box(x + 1, y, 1, 1, bone[2]);
  }
  // binding, one band for each temper, chalk rings for those to come
  for (let i = 0; i < 5 && foot > 60; i++) {
    const y = foot - 34 + i * 6;
    if (i < temper) {
      p.box(x - 3, y, 7, 4, ink.void);
      p.box(x - 2, y, 5, 3, TEMPERS[i]);
      p.box(x - 2, y, 5, 1, '#fff2cf');
    } else for (const q of [-3, 3]) p.box(x + q, y + 1, 1, 2, chalk);
  }
  const m = { '#': '#d8cfae', o: '#9c9170', '-': '#e9b44c', x: '#b9b4a2', s: '#7d8a90' };
  const rows = heads[head] ?? heads.plain;
  const g = pen(rows[0].length + 2, rows.length + 2);
  g.art(1, 1, rows, m);
  // dark line round it
  const at = (i: number, j: number) => rows[j]?.[i] !== undefined && rows[j][i] !== '.';
  for (let j = -1; j <= rows.length; j++) for (let i = -1; i <= rows[0].length; i++) if (!at(i, j) && (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1))) g.dot(i + 1, j + 1, ink.void);
  p.c.drawImage(g.canvas, x - 11, top - 4);
}
/** 20 wide; the shaft comes in at the tenth column. */
const heads: Record<string, string[]> = {
  plain: [
    '....######..........',
    '...##oooo##.........',
    '..##......##........',
    '..#........##.......',
    '..#.........#.......',
    '..##........#.......',
    '...#........##......',
    '............##......',
    '...........##o......',
    '...........##.......',
    '..........##o.......',
    '..........##........',
    '.........##o........',
    '.........##.........',
    '.........##.........',
    '.........---........',
    '.........---........',
    '.........##.........',
    '.........##.........',
    '.........##.........',
    '.........##.........',
  ],
  teasel: [
    '..x..x..x..x..x.....',
    '..x..x..x..x..x.....',
    '..x..x..x..x..x.....',
    '..xx.x..x..x.xx.....',
    '...x.xx.x.xx.x......',
    '...xx.x.x.x.xx......',
    '....x.x.x.x.x.......',
    '....#########.......',
    '....#oooooooo#......',
    '....##########......',
    '.....o######o.......',
    '......-####.........',
    '......----#.........',
    '.......####.........',
    '.........##.........',
    '.........---........',
    '.........---........',
    '.........##.........',
    '.........##.........',
    '.........##.........',
    '.........##.........',
  ],
  gaff: [
    '..........x.........',
    '.........xx.........',
    '.........xx.........',
    '.........xs.........',
    '.........xs.........',
    '.........xs.........',
    '.........xs.........',
    '....x....xs.........',
    '....xx...xs.........',
    '.....xx..xs.........',
    '......xxxxs.........',
    '.......xxss.........',
    '.........##.........',
    '.........---........',
    '.........---........',
    '.........---........',
    '.........##.........',
    '.........##.........',
    '.........##.........',
    '.........##.........',
    '.........##.........',
  ],
  weight: [
    '......xxxxxxxx......',
    '....xxssssssssxx....',
    '...xxs........sxx...',
    '...xs..........sx...',
    '..xxs....##....sxx..',
    '..xs.....##.....sx..',
    '..xs....----....sx..',
    '..xs....----....sx..',
    '..xxs....##....sxx..',
    '...xs....##....sx...',
    '...xxs...##...sxx...',
    '....xxsssssssxx.....',
    '......xxxxxxx.......',
    '.........##.........',
    '.........---........',
    '.........---........',
    '.........##.........',
    '.........##.........',
    '.........##.........',
    '.........##.........',
    '.........##.........',
  ],
};
export function headPicture(id: string) {
  const p = pen(26, 34);
  crook(p, 13, 6, 34, 0, id);
  return p.canvas;
}

/* ---------- each stitch, worked on a scrap of cloth ---------- */
const motifs: Record<string, string[]> = {
  running: ['...............', '...............', 'ooo.ooo.ooo.ooo', '...............', '...............', '.ooo.ooo.ooo.oo', '...............', '...............', 'ooo.ooo.ooo.ooo', '...............', '...............', '.ooo.ooo.ooo.oo', '...............', '...............', '...............'],
  tacking: ['...............', '.oo............', '..oo.....oo....', '...oo.....oo...', '....oo.....oo..', '.....oo.....oo.', '......oo.......', '...............', '.oo............', '..oo.....oo....', '...oo.....oo...', '....oo.....oo..', '.....oo.....oo.', '......oo.......', '...............'],
  catch: ['...............', 'o.....o.o.....o', '.o...o...o...o.', '..o.o.....o.o..', '...o.......o...', '..o.o.....o.o..', '.o...o...o...o.', 'o.....o.o.....o', '.o...o...o...o.', '..o.o.....o.o..', '...o.......o...', '..o.o.....o.o..', '.o...o...o...o.', 'o.....o.o.....o', '...............'],
  ladder: ['...oo.....oo...', '...oo.....oo...', '...ooooooooo...', '...oo.....oo...', '...oo.....oo...', '...ooooooooo...', '...oo.....oo...', '...oo.....oo...', '...ooooooooo...', '...oo.....oo...', '...oo.....oo...', '...ooooooooo...', '...oo.....oo...', '...oo.....oo...', '...............'],
  wick: ['.......o.......', '.......oo......', '......ooo......', '.....oooo......', '.....oo.oo.....', '....oo..oo.....', '....oo...oo....', '....o....oo....', '....oo...oo....', '.....oo.oo.....', '......ooo......', '.......b.......', '.......b.......', '.......b.......', '.......b.......'],
  bell: ['......ooo......', '......o.o......', '.....ooooo.....', '....oo...oo....', '...oo.....oo...', '...o.......o...', '...o.......o...', '...o.......o...', '..oo.......oo..', '..o.........o..', '.ooooooooooooo.', '......b.b......', '......bbb......', '...............', '...............'],
  toll: ['o.............o', '.o...ooooo...o.', '..o.oo...oo.o..', '....o.....o....', 'o..oo.....oo..o', '.o.o.......o.o.', '.o.o.......o.o.', 'o..o.......o..o', '...ooooooooo...', '......bbb......', '..o...bbb...o..', '.o....bbb....o.', 'o.............o', '...............', '...............'],
  plumb: ['.......b.......', '.......b.......', '.......b.......', '.......b.......', '......ooo......', '.....ooooo.....', '.....ooooo.....', '....ooooooo....', '....ooooooo....', '.....ooooo.....', '......ooo......', '.......o.......', '...............', 'bb.bbb.bbb.bbb.', '..b...b...b...b'],
  bias: ['............ooo', '...........oo.o', '..........oo..o', '........ooo..oo', '.......oo.o.oo.', '......oo..ooo..', '.....oo.o.oo...', '.....o..ooo....', '....oo.oo......', '....o.oo.......', '....ooo........', '...oo..........', '..oo...........', '.oo............', 'oo.............'],
  unpick: ['...............', '.r...........r.', '..r.........r..', '...rr..rr.rr...', '.....rr..r.....', '....r.r.r.r....', '....r..r..r....', '.....rr.r......', '....rr...rr....', '...r..r.r..r...', '..r.........b..', '.r...........b.', '..............b', '...............', '...............'],
};
/** A scrap of counted cloth in a hoop. Not learned: the hoop with only the chalk of a guess. */
export function motif(id: string | null) {
  const n = 25,
    p = pen(n, n),
    r = random(id ? id.length * 7 + id.charCodeAt(0) : 3);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const d = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2);
      if (d > 12.5) continue;
      if (d > 11.5) p.dot(x, y, ink.void);
      else if (d > 9.9) p.dot(x, y, id ? ((x + y) % 5 ? (y < 8 ? '#a57a48' : '#7d5a34') : '#5b4026') : '#3d342a');
      else p.dot(x, y, id ? ((x + y) % 2 ? '#d3c7a4' : r() < 0.2 ? '#bfb28c' : '#c9bc97') : (x + y) % 2 ? '#211b15' : '#1b1611');
    }
  if (id) {
    const m = { o: '#a55c1c', b: '#4d4335', r: '#a5341f' },
      sh = { o: 'rgba(90,70,40,.4)', b: 'rgba(90,70,40,.4)', r: 'rgba(90,70,40,.4)' };
    const rows = motifs[id] ?? [];
    p.art(5, 6, rows, sh);
    p.art(5, 5, rows, m);
  } else for (let i = 0; i < 16; i++) if (i % 2) p.dot(Math.round(12 + Math.cos((i / 16) * 6.28) * 5), Math.round(12 + Math.sin((i / 16) * 6.28) * 5), '#5b5344');
  return p.canvas;
}
/** Put a canvas on the page at a whole number of texels. */
export function hung(c: HTMLCanvasElement, scale: number, cls = '') {
  c.className = 'ul-hung ' + cls;
  c.style.width = c.width * scale + 'px';
  c.style.height = c.height * scale + 'px';
  c.setAttribute('aria-hidden', 'true');
  return c;
}
