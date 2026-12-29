/**
 * One painted 512 px sheet for every prop, so a prop is one draw call (two if part of it glows).
 * Most tiles are near neutral: the vertex tint gives the hue, two per prop and no more.
 */
import * as T from 'three';
import { field, random, sheet, weather, type Ink } from '../../look/paint';

type Rnd = () => number;
type Painter = (c: Ink, w: number, h: number, r: Rnd) => void;
export type TileName = keyof typeof tiles;
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
const SIZE = 512,
  PAD = 2;
const g = (v: number, warm = 6) => `rgb(${Math.min(255, v + warm) | 0},${v | 0},${Math.max(0, v - warm) | 0})`;
const dot = (c: Ink, x: number, y: number, w = 1, h = 1) => c.fillRect(x | 0, y | 0, w, h);
function fill(c: Ink, w: number, h: number, v: number, warm = 6) {
  c.fillStyle = g(v, warm);
  c.fillRect(0, 0, w, h);
}
/** Long scratches along the grain. */
function grain(c: Ink, w: number, h: number, r: Rnd, n: number, across = false) {
  for (let i = 0; i < n; i++) {
    c.fillStyle = r() < 0.65 ? 'rgba(46,32,24,.28)' : 'rgba(255,240,214,.2)';
    const l = 5 + r() * 22;
    if (across) dot(c, r() * w - 4, r() * h, l, 1);
    else dot(c, r() * w, r() * h - 4, 1, l);
  }
}
/** Rain and rust that ran down from the top. */
function runs(c: Ink, w: number, h: number, r: Rnd, n: number, ink = 'rgba(40,30,24,.22)', from = 0) {
  c.fillStyle = ink;
  for (let i = 0; i < n; i++) {
    const x = r() * w,
      l = h * (0.2 + r() * 0.6);
    dot(c, x, from, 1 + (r() < 0.3 ? 1 : 0), l);
  }
}
function chips(c: Ink, w: number, h: number, r: Rnd, n: number, ink: string) {
  c.fillStyle = ink;
  for (let i = 0; i < n; i++) {
    const x = r() * w,
      y = r() * h;
    dot(c, x, y, 1 + r() * 3, 1 + r() * 2);
    if (r() < 0.5) dot(c, x + 1, y + 1, 2, 1);
  }
}
function rivet(c: Ink, x: number, y: number) {
  c.fillStyle = 'rgba(20,16,14,.55)';
  dot(c, x, y + 1, 3, 3);
  c.fillStyle = g(214);
  dot(c, x, y, 2, 2);
  c.fillStyle = g(244);
  dot(c, x, y);
}
/** Threads you can count, drawn at a slight angle and crossing now and then. */
function wound(c: Ink, w: number, h: number, r: Rnd) {
  fill(c, w, h, 96);
  for (let y = -4; y < h + 4; y += 2) {
    const v = 150 + r() * 80,
      lean = 2 + r() * 2;
    c.fillStyle = g(v, 4);
    for (let x = 0; x < w; x += 4) dot(c, x, y + (x / w) * lean, 4, 1);
  }
  for (let i = 0; i < 4; i++) {
    c.fillStyle = g(228, 4);
    const y = r() * h,
      s = (r() - 0.5) * 0.7;
    for (let x = 0; x < w; x++) dot(c, x, y + x * s, 1, 1);
  }
}

const tiles = {
  /** Side of a crate: four boards and a stencilled hook. */
  crate: [
    64,
    64,
    (c, w, h, r) => {
      for (let i = 0; i < 4; i++) {
        c.fillStyle = g(150 + r() * 46, 9);
        c.fillRect(0, i * 16, w, 16);
        c.fillStyle = g(228, 9);
        c.fillRect(0, i * 16 + 1, w, 1);
        c.fillStyle = g(58, 8);
        c.fillRect(0, i * 16, w, 1);
      }
      grain(c, w, h, r, 90, true);
      weather(c, 44, 3);
      // The mark: a crochet hook and a bar, half worn away.
      c.fillStyle = 'rgba(46,38,34,.72)';
      const mark = ['..xxxx..', '.xx..xx.', '.xx...x.', '.xx.....', '..xx....', '...xx...', '...xx...', '...xx...', '...xx...', '........', 'xxxxxxxx'];
      mark.forEach((row, y) => [...row].forEach((v, x) => v === 'x' && r() > 0.12 && dot(c, 20 + x * 3, 16 + y * 3, 3, 3)));
    },
  ],
  crateLid: [
    64,
    64,
    (c, w, h, r) => {
      for (let i = 0; i < 5; i++) {
        const y = Math.round(i * 12.8);
        c.fillStyle = g(158 + r() * 50, 9);
        c.fillRect(0, y, w, 13);
        c.fillStyle = i === 3 ? g(18, 4) : g(62, 8);
        c.fillRect(0, y, w, i === 3 ? 4 : 1);
        c.fillStyle = g(90, 6);
        for (const x of [5, 57]) dot(c, x, y + 6, 2, 2);
      }
      grain(c, w, h, r, 80, true);
      weather(c, 48, 4);
    },
  ],
  wood: [
    64,
    64,
    (c, w, h, r) => {
      fill(c, w, h, 176, 9);
      for (let x = 0; x < w; x++) {
        c.fillStyle = `rgba(50,34,26,${0.05 + 0.16 * field(x / w, 0.3, 14, 1, 5)})`;
        c.fillRect(x, 0, 1, h);
      }
      grain(c, w, h, r, 110);
      c.fillStyle = g(70, 9);
      for (const [x, y] of [[14, 20], [46, 44]]) {
        dot(c, x, y, 4, 6);
        c.fillStyle = g(112, 9);
        dot(c, x + 1, y + 1, 2, 3);
      }
      weather(c, 40, 5, true);
    },
  ],
  iron: [
    64,
    64,
    (c, w, h, r) => {
      fill(c, w, h, 150, 3);
      weather(c, 90, 11);
      chips(c, w, h, r, 30, 'rgba(30,24,22,.35)');
      chips(c, w, h, r, 14, 'rgba(255,240,220,.3)');
      runs(c, w, h, r, 14, 'rgba(120,52,26,.3)');
    },
  ],
  brass: [
    64,
    64,
    (c, w, h, r) => {
      fill(c, w, h, 186, 12);
      weather(c, 70, 29);
      c.fillStyle = 'rgba(255,248,220,.35)';
      for (let y = 6; y < h; y += 16) c.fillRect(0, y, w, 2);
      c.fillStyle = 'rgba(40,28,18,.35)';
      for (let y = 9; y < h; y += 16) c.fillRect(0, y, w, 1);
      chips(c, w, h, r, 26, 'rgba(60,40,24,.35)');
    },
  ],
  /** Glaze that ran: dark and shiny to the shoulder, bare clay under it. Tint colours the glaze, not the clay. */
  glaze: [
    128,
    64,
    (c, w, h, r) => {
      fill(c, w, h, 186, 10);
      weather(c, 40, 37);
      c.fillStyle = 'rgba(80,60,46,.3)';
      for (let y = 40; y < h; y += 5) c.fillRect(0, y, w, 1);
      let l = 38;
      for (let x = 0; x < w; x++) {
        if (x % 5 === 0) l = 32 + r() * 7 + (r() < 0.28 ? 16 : 0);
        c.fillStyle = g(116 + 22 * field(x / w, 0.1, 9, 1, 8), 2);
        c.fillRect(x, 0, 1, l);
        c.fillStyle = g(74, 2);
        c.fillRect(x, l - 2, 1, 2);
      }
      // Kiln light: a few hard squares of shine.
      c.fillStyle = 'rgba(255,252,238,.75)';
      for (const x of [18, 82]) {
        c.fillRect(x, 8, 3, 11);
        c.fillRect(x + 4, 10, 1, 7);
      }
      c.fillStyle = 'rgba(255,252,238,.2)';
      for (const x of [44, 108]) c.fillRect(x, 6, 6, 18);
    },
  ],
  clay: [
    32,
    32,
    (c, w, h, r) => {
      fill(c, w, h, 190, 12);
      weather(c, 60, 39);
      chips(c, w, h, r, 14, 'rgba(70,48,36,.35)');
    },
  ],
  rope: [
    32,
    64,
    (c, w, h) => {
      fill(c, w, h, 92, 8);
      for (let y = -w; y < h; y += 6)
        for (let x = 0; x < w; x++) {
          c.fillStyle = g(206 - (x % 8) * 5, 10);
          c.fillRect(x, y + ((x / 2) | 0), 1, 4);
        }
    },
  ],
  wound: [64, 64, wound],
  /** Hide stretched over a hoop, thumbed dark in the middle. */
  hide: [
    128,
    128,
    (c, w, h, r) => {
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const d = Math.hypot(x - 63.5, y - 63.5) / 64,
            n = field(x / w, y / h, 7, 7, 43) * 0.6 + field(x / w, y / h, 19, 19, 44) * 0.4;
          let v = 216 - 34 * Math.max(0, 1 - d * 1.7) - 40 * Math.max(0, d - 0.72) * 3 + (n - 0.5) * 46 + r() * 8;
          if (Math.abs(d - 0.5) < 0.012) v -= 26;
          c.fillStyle = g(v, 9);
          c.fillRect(x, y, 1, 1);
        }
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        rivet(c, 62.5 + Math.cos(a) * 58, 62.5 + Math.sin(a) * 58);
      }
      // One long mend, sewn up.
      c.fillStyle = 'rgba(70,46,34,.7)';
      for (let i = 0; i < 26; i++) {
        dot(c, 78 + i, 40 + i * 0.6, 2, 1);
        if (i % 4 === 0) dot(c, 78 + i + 1, 38 + i * 0.6, 1, 6);
      }
    },
  ],
  /** The wall of a drum: painted staves, worn where knees and cords have rubbed. */
  drum: [
    128,
    64,
    (c, w, h, r) => {
      for (let i = 0; i < 12; i++) {
        const x = Math.round(i * 10.67);
        c.fillStyle = g(150 + r() * 40, 5);
        c.fillRect(x, 0, 11, h);
        c.fillStyle = g(78, 5);
        c.fillRect(x, 0, 1, h);
      }
      grain(c, w, h, r, 90);
      weather(c, 54, 47, true);
      chips(c, w, h, r, 26, 'rgba(236,214,180,.5)');
    },
  ],
  /** Cast bell metal: raised bands, a line of marks nobody reads, green in the creases. */
  bell: [
    128,
    64,
    (c, w, h, r) => {
      fill(c, w, h, 164, -1);
      weather(c, 74, 51);
      for (const y of [10, 14, 44, 56]) {
        c.fillStyle = g(222, 2);
        c.fillRect(0, y, w, 1);
        c.fillStyle = g(82, 0);
        c.fillRect(0, y + 1, w, 2);
      }
      for (let x = 3; x < w; x += 7) {
        c.fillStyle = 'rgba(30,32,28,.55)';
        const k = (r() * 4) | 0;
        dot(c, x, 48, 1, 6);
        if (k > 0) dot(c, x + 1, 48 + k, 3, 1);
        if (k > 1) dot(c, x + 3, 49, 1, 4);
        if (k > 2) dot(c, x + 1, 53, 2, 1);
      }
      runs(c, w, h, r, 34, 'rgba(226,248,232,.24)', 16);
      runs(c, w, h, r, 22, 'rgba(26,26,22,.26)', 14);
    },
  ],
  /** Sacking, with a seam and a patch. */
  sack: [
    64,
    64,
    (c, w, h, r) => {
      for (let y = 0; y < h; y += 2)
        for (let x = 0; x < w; x += 2) {
          c.fillStyle = g(((x + y) / 2) % 2 ? 196 + r() * 16 : 164 + r() * 20, 9);
          c.fillRect(x, y, 2, 2);
        }
      weather(c, 54, 57);
      c.fillStyle = 'rgba(52,36,28,.75)';
      for (let y = 0; y < h; y += 5) {
        dot(c, 31, y, 1, 5);
        dot(c, 29, y + 1, 5, 1);
      }
      c.fillStyle = 'rgba(120,92,70,.6)';
      c.fillRect(8, 38, 14, 16);
      c.fillStyle = 'rgba(240,226,196,.8)';
      for (let i = 0; i < 14; i += 3) {
        dot(c, 8 + i, 38, 1, 2);
        dot(c, 8 + i, 53, 1, 2);
        dot(c, 7, 39 + i, 2, 1);
        dot(c, 21, 39 + i, 2, 1);
      }
    },
  ],
  /** Rings stitched onto the dummy's chest. */
  butt: [
    64,
    64,
    (c, w, h, r) => {
      const inks = ['#8f2f3c', '#d8ccb0', '#8f2f3c', '#d8ccb0'];
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const d = Math.hypot(x - 31.5, y - 31.5) + Math.sin(Math.atan2(y - 32, x - 32) * 9) * 0.6;
          if (d > 30) {
            c.fillStyle = g(((x >> 1) + (y >> 1)) % 2 ? 196 : 172, 9);
          } else c.fillStyle = inks[Math.min(3, Math.floor(d / 7.6))];
          c.fillRect(x, y, 1, 1);
          if (d < 30 && ((x >> 1) + (y >> 1)) % 2 && r() < 0.8) {
            c.fillStyle = 'rgba(30,18,18,.16)';
            c.fillRect(x, y, 1, 1);
          }
        }
      weather(c, 50, 59);
      c.fillStyle = 'rgba(44,30,26,.8)';
      for (const [x, y] of [[27, 24], [40, 38], [22, 41], [35, 29], [48, 21]]) dot(c, x, y, 2, 2);
    },
  ],
  /** Iron basket slats with fire behind them. */
  coals: [
    64,
    64,
    (c, w, h, r) => {
      const inks = ['#1d110d', '#4c1a10', '#9b3516', '#e07a28', '#ffd27a'];
      for (let y = 0; y < h; y += 2)
        for (let x = 0; x < w; x += 2) {
          const n = field(x / w, y / h, 8, 8, 63) * 0.7 + field(x / w, y / h, 19, 19, 64) * 0.3 + (r() - 0.5) * 0.12;
          c.fillStyle = inks[Math.max(0, Math.min(4, Math.floor((n - 0.22) * 8)))];
          c.fillRect(x, y, 2, 2);
        }
    },
  ],
  /** Lantern pane: bright low down where the wick is, sooty at the top. */
  pane: [
    32,
    64,
    (c, w, h, r) => {
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const d = Math.hypot((x - 16) / 15, (y - 42) / 36),
            v = d + (r() - 0.5) * 0.08;
          c.fillStyle = v < 0.3 ? '#fff3c8' : v < 0.52 ? '#ffd98c' : v < 0.78 ? '#eda24a' : v < 1 ? '#a85e2a' : '#4c2a1a';
          c.fillRect(x, y, 1, 1);
        }
    },
  ],
  /** Thick green glass with a coil of filament in it. */
  bulb: [
    64,
    64,
    (c, w, h, r) => {
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const v = field(x / w, y / h, 6, 5, 67);
          c.fillStyle = v > 0.62 ? '#a9c9a8' : v > 0.4 ? '#8fb397' : '#749a86';
          c.fillRect(x, y, 1, 1);
        }
      for (let i = 0; i < 4; i++) {
        c.fillStyle = 'rgba(248,255,236,.9)';
        dot(c, 5 + i * 16, 12, 2, 12);
        dot(c, 8 + i * 16, 15, 1, 6);
      }
      for (let k = 0; k < 170; k++) {
        const x = (k / 170) * 64,
          y = 38 + Math.sin(k * 0.5) * 6 + r();
        c.fillStyle = k % 3 ? '#fbffe0' : '#d6f7d0';
        dot(c, x, y, 2, 2);
      }
    },
  ],
  /** Straight strips of slip paper, pinned up; four to a sheet. */
  notes: [
    64,
    64,
    (c, w, h, r) => {
      c.clearRect(0, 0, w, h);
      const inks = [
        ['#d9ccac', '#54483c'],
        ['#cbbf9f', '#6b3230'],
        ['#ddd6c2', '#3f4f4a'],
        ['#c4b48c', '#4a3c30'],
      ];
      inks.forEach(([paper, ink], i) => {
        const x = (i % 2) * 32,
          y = (i >> 1) * 32;
        c.fillStyle = paper;
        c.fillRect(x, y, 32, 32);
        c.fillStyle = 'rgba(90,66,44,.28)';
        for (let k = 0; k < 10; k++) dot(c, x + r() * 30, y + r() * 30, 1 + r() * 4, 1 + r() * 2);
        c.fillStyle = ink;
        dot(c, x + 5, y + 7, 12 + r() * 9, 2);
        for (let j = 12; j < 25; j += 3) {
          let at = 5;
          while (at < 26) {
            const l = 2 + r() * 4;
            dot(c, x + at, y + j, Math.min(l, 27 - at), 1);
            at += l + 1.6;
          }
        }
        c.fillStyle = i === 1 ? '#8f2f3c' : ink;
        if (i % 2) dot(c, x + 20, y + 25, 6, 4);
      });
    },
  ],
  /** Big plates with riveted seams and long stains: the diver's bell. */
  plates: [
    128,
    128,
    (c, w, h, r) => {
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 2; i++) {
          c.fillStyle = g(150 + r() * 34, -2);
          c.fillRect(i * 64, j * 64, 64, 64);
        }
      weather(c, 78, 71);
      runs(c, w, 64, r, 26, 'rgba(228,250,234,.25)');
      c.save();
      c.translate(0, 64);
      runs(c, w, 64, r, 26, 'rgba(228,250,234,.25)');
      runs(c, w, 64, r, 14, 'rgba(110,50,28,.3)');
      c.restore();
      for (const y of [0, 64]) {
        c.fillStyle = 'rgba(20,20,18,.6)';
        c.fillRect(0, y, w, 1);
        c.fillStyle = 'rgba(240,255,244,.35)';
        c.fillRect(0, y + 1, w, 1);
        for (let x = 4; x < w; x += 10) rivet(c, x, y + 5);
      }
      for (const x of [0, 64]) {
        c.fillStyle = 'rgba(20,20,18,.55)';
        c.fillRect(x, 0, 1, h);
        for (let y = 14; y < h; y += 10) if (y % 64 > 10) rivet(c, x + 4, y);
      }
    },
  ],
  /** Four worn cloths sewn together. */
  quilt: [
    64,
    64,
    (c, w, h) => {
      const inks = [
        [146, 62, 54],
        [196, 180, 146],
        [92, 108, 100],
        [170, 134, 92],
      ];
      for (let y = 0; y < h; y += 2)
        for (let x = 0; x < w; x += 2) {
          const i = ((x / 16) | 0) + ((y / 16) | 0) * 3,
            k = ((x + y) / 2) % 2 ? 1 : 0.86,
            [a, b, d] = inks[(i * 5 + ((y / 16) | 0)) % 4];
          const stripe = i % 3 === 1 && x % 8 < 2 ? 0.8 : 1;
          c.fillStyle = `rgb(${(a * k * stripe) | 0},${(b * k * stripe) | 0},${(d * k * stripe) | 0})`;
          c.fillRect(x, y, 2, 2);
        }
      weather(c, 50, 73);
      c.fillStyle = 'rgba(240,228,200,.7)';
      for (let k = 0; k < 4; k++)
        for (let i = 0; i < 64; i += 4) {
          dot(c, i, k * 16, 2, 1);
          dot(c, k * 16, i, 1, 2);
        }
    },
  ],
  /** Round window with a cross bar. */
  port: [
    32,
    32,
    (c, w, h) => {
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const d = Math.hypot(x - 15.5, y - 15.5);
          c.fillStyle = d > 14 ? '#3c3a30' : Math.abs(x - 15.5) < 1 || Math.abs(y - 15.5) < 1 ? '#4a3a26' : d < 7 ? '#ffe9b4' : d < 11 ? '#f3bf6c' : '#c98440';
          c.fillRect(x, y, 1, 1);
        }
    },
  ],
  /** Muslin gone thin: whole in places, open weave in others, hem rotted to strings. Cut out. */
  gauze: [
    96,
    192,
    (c, w, h, r) => {
      c.clearRect(0, 0, w, h);
      const holes = Array.from({ length: 5 }, () => [r() * w, 50 + r() * 100, 2 + r() * 5]);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const n = field(x / w, y / h, 5, 9, 81) * 0.65 + field(x / w, y / h, 13, 23, 83) * 0.35,
            warp = x % 2 === 0,
            weft = y % 2 === 0;
          // Thinner toward the foot, where hands and heads go through it.
          const thin = n < 0.36 + 0.2 * (y / h);
          if (thin && !warp && !weft) continue;
          if (holes.some(([a, b, d]) => Math.hypot(x - a, (y - b) * 0.6) < d + n * 3) && !(warp && r() < 0.35)) continue;
          if (y > 158 && !(x % 3 === 0 && y < 160 + 32 * field(x / w, 0.5, 31, 1, 82))) continue;
          const weave = warp === weft ? 14 : -6;
          c.fillStyle = g(176 + n * 52 + weave - 34 * (y / h) ** 2 + r() * 8, 7);
          c.fillRect(x, y, 1, 1);
        }
      // Drawn threads: a band of hemstitch, because somebody once cared.
      for (const y of [12, 146]) {
        c.fillStyle = g(232, 8);
        c.fillRect(0, y, w, 2);
        c.fillStyle = g(120, 8);
        for (let x = 1; x < w; x += 4) dot(c, x, y + 2, 2, 2);
      }
      c.fillStyle = g(226, 8);
      c.fillRect(0, 0, w, 4);
    },
  ],
  /** A denser tuft than the strokes sheet has, for the ball in the middle. Cut out. */
  fluff: [
    64,
    64,
    (c, _w, _h, r) => {
      c.clearRect(0, 0, 64, 64);
      for (let i = 0; i < 190; i++) {
        let turn = r() * 6.283,
          x = 32 + Math.cos(turn) * r() * 13,
          y = 34 + Math.sin(turn) * r() * 11;
        const v = 146 + r() * 104;
        c.fillStyle = g(v, 6);
        for (let k = 0; k < 7 + r() * 13; k++) {
          dot(c, Math.max(1, Math.min(62, x)), Math.max(1, Math.min(62, y)));
          turn += (r() - 0.5) * 0.8;
          x += Math.cos(turn);
          y += Math.sin(turn) * 0.9;
        }
      }
    },
  ],
  /** The same stuff packed: curls lying every way. */
  wool: [
    32,
    32,
    (c, w, h, r) => {
      c.fillStyle = g(196, 6);
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        let turn = r() * 6.283,
          x = r() * w,
          y = r() * h;
        c.fillStyle = g(158 + r() * 92, 6);
        for (let k = 0; k < 7; k++) {
          dot(c, ((x | 0) + w) % w, ((y | 0) + h) % h);
          turn += 0.5;
          x += Math.cos(turn);
          y += Math.sin(turn);
        }
      }
    },
  ],
  /** Steamed dough with a knot of thread. */
  bun: [
    32,
    32,
    (c, w, h, r) => {
      fill(c, w, h, 214, 10);
      weather(c, 44, 87);
      for (let i = 0; i < 9; i++) {
        c.fillStyle = 'rgba(150,104,66,.45)';
        dot(c, r() * w, 18 + r() * 14, 2 + r() * 4, 1);
      }
    },
  ],
} satisfies Record<string, [number, number, Painter]>;

export const rects = {} as Record<TileName, Rect>;
let map: T.CanvasTexture | null = null;

/** Shelf packing, tallest first. Fixed, so UVs never change between builds. */
function layout() {
  const names = (Object.keys(tiles) as TileName[]).sort((a, b) => tiles[b][1] - tiles[a][1]);
  let x = 0,
    y = 0,
    row = 0;
  for (const k of names) {
    const [w, h] = tiles[k];
    if (x + w + PAD * 2 > SIZE) {
      x = 0;
      y += row;
      row = 0;
    }
    rects[k] = { x: x + PAD, y: y + PAD, w, h };
    x += w + PAD * 2;
    row = Math.max(row, h + PAD * 2);
  }
  if (y + row > SIZE) throw new Error('goods sheet is full');
}
layout();

function* paint(): Generator<void, void> {
  const el = document.createElement('canvas');
  let c = null as Ink | null;
  const made = sheet(SIZE, SIZE, (ink) => (c = ink));
  made.wrapS = made.wrapT = T.ClampToEdgeWrapping;
  made.anisotropy = 1;
  // Without anybody to see it (game/blind.ts) nothing is painted.
  for (const [i, k] of (Object.keys(tiles) as TileName[]).entries()) {
    if (!c) break;
    const [w, h, draw] = tiles[k],
      { x, y } = rects[k];
    el.width = w;
    el.height = h;
    const ink = el.getContext('2d', { willReadFrequently: true })!;
    (draw as Painter)(ink, w, h, random(100 + i * 7));
    // A border of its own edge pixels, so neighbours don't bleed in at a distance.
    for (const [dx, dy] of [[-PAD, 0], [PAD, 0], [0, -PAD], [0, PAD]]) c.drawImage(el, x + dx, y + dy);
    c.clearRect(x, y, w, h);
    c.drawImage(el, x, y);
    yield;
  }
  made.needsUpdate = true;
  map = made;
}
let painting: Generator<void, void> | null = null;
/** One more tile of it. False once all of them are there. The whole sheet at once is a tenth of a second: a room asks for it in pieces, before anything stands in it. */
export function paintGoods(): boolean {
  if (map) return false;
  return !(painting ??= paint()).next().done;
}
export function goodsSheet(): T.CanvasTexture {
  while (paintGoods());
  return map!;
}
