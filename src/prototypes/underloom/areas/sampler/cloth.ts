/**
 * Everything painted or sewn for the Sampler: calibration concrete, bone rulers, twisted thread, needle steel,
 * and counted cross-stitch, where one stitch is a few pixels and an alphabet is seven stitches tall.
 */
import { Easel } from '../../look/easel';
import { cutouts, field, random, recipe, sheet, weather, type Ink } from '../../look/paint';
import { ramps } from '../../look/pigments';
import * as plan from './plan';
import { stations } from './stations';

/* ---------- letters ---------- */

/** Seven rows of five stitches, each row one base-32 digit. */
const alphabet: Record<string, string> = {
  A: 'ehhvhhh', B: 'uhhuhhu', C: 'ehggghe', D: 'uhhhhhu', E: 'vgguggv', F: 'vgguggg', G: 'ehgnhhf', H: 'hhhvhhh', I: 'e44444e',
  J: '72222ic', K: 'hikokih', L: 'ggggggv', M: 'hrllhhh', N: 'hhpljhh', O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlid', R: 'uhhukih',
  S: 'fgge11u', T: 'v444444', U: 'hhhhhhe', V: 'hhhhha4', W: 'hhhllla', X: 'hha4ahh', Y: 'hhha444', Z: 'v1248gv',
  0: 'ehjlphe', 1: '4c4444e', 2: 'eh1248v', 3: 'v2421he', 4: '26aiv22', 5: 'vgu11he', 6: '68guhhe', 7: 'v124888', 8: 'ehhehhe', 9: 'ehhf12c',
  '.': '00000cc', '-': '000v000', '°': 'ciic000', "'": '4480000', '/': '01248g0', '+': '044v440', '&': 'cik8lid', ',': '0000c48', ':': '0cc0cc0',
}; // prettier-ignore
const lit = (ch: string, x: number, y: number) => !!((parseInt(alphabet[ch]?.[y] ?? '0', 32) >> (4 - x)) & 1);
export const lettersWide = (s: string, gap = 1) => s.length * (5 + gap) - gap;

/* ---------- counted cross-stitch ---------- */

type RGB = [number, number, number];
const hex = (c: number): RGB => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
export const floss = { linen: 0xd9d0c2, ink: 0x3a3444, ox: 0x8a3440, patina: 0x4f8078, bone: 0xf0e8d8, violet: 0x76708e, moss: 0x7c8a68, straw: 0xa88f5e };
export type Floss = keyof typeof floss;

/** A cloth of w x h stitches. Draw on it with whole stitches, then `paint` it into a canvas. */
class Cloth {
  w: number;
  h: number;
  private on: (Floss | null)[];
  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.on = Array(w * h).fill(null);
  }
  put(x: number, y: number, c: Floss | null) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.on[y * this.w + x] = c;
  }
  rect(x: number, y: number, w: number, h: number, c: Floss | null) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(x + i, y + j, c);
  }
  frame(x: number, y: number, w: number, h: number, c: Floss) {
    for (let i = 0; i < w; i++) this.put(x + i, y, c), this.put(x + i, y + h - 1, c);
    for (let j = 0; j < h; j++) this.put(x, y + j, c), this.put(x + w - 1, y + j, c);
  }
  /** `dash` stitches on, `dash` stitches off. */
  line(x0: number, y0: number, x1: number, y1: number, c: Floss, thick = 1, dash = 0) {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5);
    for (let i = 0; i <= n; i++) {
      if (dash && Math.floor(i / 1.5 / dash) % 2) continue;
      const x = x0 + ((x1 - x0) * i) / n,
        y = y0 + ((y1 - y0) * i) / n;
      for (let a = 0; a < thick; a++) for (let b = 0; b < thick; b++) this.put(x + a - (thick - 1) / 2, y + b - (thick - 1) / 2, c);
    }
  }
  ring(cx: number, cy: number, rx: number, ry: number, c: Floss, thick = 1, from = 0, to = Math.PI * 2) {
    const n = Math.ceil((rx + ry) * 5);
    for (let i = 0; i <= n; i++) {
      const a = from + ((to - from) * i) / n;
      for (let k = 0; k < thick; k++) this.put(cx + Math.cos(a) * (rx - k), cy + Math.sin(a) * (ry - k), c);
    }
  }
  text(s: string, x: number, y: number, c: Floss, scale = 1) {
    [...s].forEach((ch, i) => {
      for (let j = 0; j < 7; j++) for (let k = 0; k < 5; k++) if (lit(ch, k, j)) this.rect(x + (i * 6 + k) * scale, y + j * scale, scale, scale, c);
    });
  }
  middle(s: string, y: number, c: Floss, scale = 1) {
    this.text(s, Math.round((this.w - lettersWide(s) * scale) / 2), y, c, scale);
  }
  paint(ctx: Ink, ox: number, oy: number, px: number, seed: number, wear = 0.05) {
    const im = ctx.createImageData(this.w * px, this.h * px),
      r = random(seed),
      ground = hex(floss.linen);
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const f = this.on[y * this.w + x],
          worn = f && r() < wear,
          c = f && !worn ? hex(floss[f]) : ground;
        // Damp and handling: broad stains over cloth and thread alike.
        const old = 0.86 + 0.22 * field(x / this.w, y / this.h, 5, 6, seed) + (r() - 0.5) * 0.05;
        for (let j = 0; j < px; j++)
          for (let i = 0; i < px; i++) {
            let k = old;
            if (f && !worn) {
              // The X of a stitch: both diagonals catch the light, the gaps between are deep.
              const d = Math.min(Math.abs(i - j), Math.abs(i + j - px + 1));
              k *= d === 0 ? 1.16 : 0.8;
            } else k *= (i + j + x + y) % 2 ? 1 : 0.93;
            const q = ((y * px + j) * im.width + x * px + i) * 4;
            im.data[q] = c[0] * k;
            im.data[q + 1] = c[1] * k;
            im.data[q + 2] = c[2] * k;
            im.data[q + 3] = 255;
          }
      }
    ctx.putImageData(im, ox, oy);
  }
}

/** The picture for a station, about 34 stitches square, middle at (x, y). */
const pictures: Record<string, (c: Cloth, x: number, y: number) => void> = {
  start(c, x, y) {
    c.ring(x, y, 16, 16, 'straw', 2);
    c.ring(x, y, 12, 12, 'ox');
    c.rect(x - 2, y - 20, 5, 4, 'ink');
    c.line(x - 7, y, x + 7, y, 'patina', 2);
    c.line(x, y - 7, x, y + 7, 'patina', 2);
  },
  bench(c, x, y) {
    c.ring(x, y, 13, 13, 'ox', 3);
    for (const [a, b] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) c.rect(x + a - 1, y + b - 1, 3, 3, 'ink');
    c.line(x - 17, y + 16, x + 17, y - 16, 'violet', 2);
    c.rect(x + 15, y - 19, 5, 5, 'straw');
  },
  running(c, x, y) {
    for (let i = -2; i < 2; i++) c.rect(x + i * 9 + 1, y - 1, 6, 3, 'ox');
    for (let i = -18; i <= 18; i++) c.put(x + i, y + 7 + Math.cos((i / 9) * Math.PI * 2) * 3, 'violet');
    for (let i = -18; i <= 18; i += 2) c.rect(x + i, y - 12, 1, i % 6 === 0 ? 6 : 3, 'ink');
    c.rect(x - 18, y - 13, 37, 1, 'ink');
  },
  ladder(c, x, y) {
    c.line(x - 8, y + 18, x - 6, y - 18, 'ox', 2);
    c.line(x + 8, y + 18, x + 6, y - 18, 'ox', 2);
    for (let i = -14; i <= 16; i += 6) c.line(x - 7, y + i, x + 7, y + i, 'ink', 2);
    for (const [a, b] of [[-15, 4], [15, -4]]) c.line(x + a, y + b, x + a, y + b - 8, 'patina'), c.line(x + a - 2, y + b - 6, x + a, y + b - 8, 'patina'), c.line(x + a + 2, y + b - 6, x + a, y + b - 8, 'patina');
  },
  chain(c, x, y) {
    for (let i = -1; i < 2; i++) c.ring(x + i * 12, y + Math.abs(i) * -3 + 2, 8, 5, i ? 'patina' : 'ox', 2);
    c.line(x - 19, y - 14, x + 19, y - 14, 'ink', 1, 2);
    c.line(x, y - 14, x, y - 4, 'ink');
  },
  cross(c, x, y) {
    c.line(x - 14, y + 14, x + 14, y - 14, 'ox', 5);
    c.line(x - 14, y - 14, x + 14, y + 14, 'ink', 5);
    for (const [a, b] of [[0, -16], [0, 16], [-16, 0], [16, 0]]) c.rect(x + a - 1, y + b - 1, 3, 3, 'patina');
  },
  knot(c, x, y) {
    for (let i = 0; i < 220; i++) {
      const a = (i / 220) * Math.PI * 4;
      const q = 9 + 5.5 * Math.cos(1.5 * a);
      c.rect(x + Math.sin(a) * q - 1, y - Math.cos(a) * q - 1, 2, 2, i % 73 < 34 ? 'ox' : 'patina');
    }
  },
  terrarium(c, x, y) {
    c.ring(x, y + 4, 15, 20, 'violet', 2, Math.PI, Math.PI * 2);
    c.line(x - 15, y + 4, x - 15, y + 13, 'violet', 2);
    c.line(x + 15, y + 4, x + 15, y + 13, 'violet', 2);
    c.rect(x - 18, y + 14, 37, 3, 'ink');
    c.rect(x - 1, y - 21, 3, 4, 'ink');
    for (const s of [-1, 0, 1]) for (let i = 0; i < 14; i++) c.put(x + s * (2 + (i * i) / 22), y + 13 - i * (s ? 1 : 1.4), 'moss'), c.put(x + s * (3 + (i * i) / 22), y + 13 - i, 'moss');
    c.rect(x + 7, y + 11, 4, 3, 'ox');
  },
  beat(c, x, y) {
    for (let i = -8; i <= 8; i++) c.rect(x - 4 - (i + 8) * 0.45, y + i, 9 + Math.floor((i + 8) * 0.9), 1, 'ox');
    c.rect(x - 14, y + 9, 29, 3, 'ox');
    c.rect(x - 2, y + 13, 5, 3, 'ink');
    c.rect(x - 1, y - 12, 3, 3, 'ink');
    for (let i = -16; i <= 16; i += 4) c.rect(x + i, y - 20, 1, 7, 'violet');
    c.rect(x - 18, y - 21, 37, 2, 'violet');
  },
};

function border(c: Cloth, inset: number) {
  const { w, h } = c;
  c.frame(inset, inset, w - inset * 2, h - inset * 2, 'ink');
  c.frame(inset + 5, inset + 5, w - inset * 2 - 10, h - inset * 2 - 10, 'violet');
  // A vine that turns every six stitches, as every sampler since the first has had.
  const run = (n: number, at: (i: number, o: number, f: Floss) => void) => {
    for (let i = 0; i < n; i++) {
      const k = i % 6;
      at(i, k < 3 ? 2 : 4, 'moss');
      if (k === 1) at(i, 3, 'ox');
      if (k === 4) at(i, 3, 'patina');
    }
  };
  run(w - inset * 2 - 6, (i, o, f) => (c.put(inset + 3 + i, inset + o, f), c.put(w - inset - 4 - i, h - inset - 1 - o, f)));
  run(h - inset * 2 - 6, (i, o, f) => (c.put(w - inset - 1 - o, inset + 3 + i, f), c.put(inset + o, h - inset - 4 - i, f)));
}

const B = { w: 66, h: 92, px: 3, cols: 5 };
recipe('sm-banners', () =>
  sheet(B.w * B.px * B.cols, B.h * B.px * 2, (ctx) => {
    stations.forEach((s, i) => {
      const c = new Cloth(B.w, B.h);
      border(c, 2);
      pictures[s.id](c, 33, 34);
      const words = s.name.replace('The ', '').toUpperCase().split(' ');
      words.forEach((word, k) => c.middle(word, 72 - (words.length - 1) * 10 + k * 10, 'ink'));
      c.paint(ctx, (i % B.cols) * B.w * B.px, Math.floor(i / B.cols) * B.h * B.px, B.px, 40 + i);
    });
    // The tenth panel is the numbers for the five French knots.
    const c = new Cloth(B.w, B.h);
    for (let i = 0; i < 5; i++) {
      const x = 2 + (i % 2) * 32,
        y = 2 + Math.floor(i / 2) * 30;
      c.frame(x, y, 28, 28, 'violet');
      c.frame(x + 2, y + 2, 24, 24, 'moss');
      c.text(String(i + 1), x + 7, y + 4, 'ox', 3);
    }
    c.paint(ctx, 4 * B.w * B.px, B.h * B.px, B.px, 99);
  }),
);
export type Rect = [number, number][];
const rect = (u0: number, v0: number, u1: number, v1: number): Rect => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
export function bannerUv(id: string): Rect {
  const i = stations.findIndex((s) => s.id === id),
    x = i % B.cols,
    y = Math.floor(i / B.cols);
  return rect(x / B.cols, 1 - (y + 1) / 2, (x + 1) / B.cols, 1 - y / 2);
}
export function numeralUv(n: number): Rect {
  const x = 2 + ((n - 1) % 2) * 32,
    y = 2 + Math.floor((n - 1) / 2) * 30,
    W = B.w * B.cols,
    H = B.h * 2;
  return rect((4 * B.w + x) / W, 1 - (B.h + y + 28) / H, (4 * B.w + x + 28) / W, 1 - (B.h + y) / H);
}

/* ---------- for the dream before the waking: the same stitches, and not a letter ---------- */

const fancies = {
  /** Bands of running stitch, no two the same length, over hills. */
  hills(c: Cloth) {
    for (let k = 0; k < 7; k++) {
      const f = (['ox', 'violet', 'patina', 'straw'] as const)[k % 4],
        len = 3 + (k % 3) * 2;
      for (let x = 10; x < 56; x++) if (Math.floor((x + k * 2) / len) % 3 < 2) for (const e of k % 2 ? [0] : [0, 1]) c.put(x, 16 + k * 10 + e + Math.sin(x * 0.13 + k * 0.9) * 3.4, f);
    }
  },
  /** A tree with everything in it. */
  tree(c: Cloth) {
    c.rect(32, 40, 3, 34, 'straw');
    for (let k = 0; k < 5; k++) for (const s of [-1, 1]) {
      const y = 62 - k * 9, l = 19 - k * 2.6;
      c.line(33, y, 33 + s * l, y - 8, 'moss', 2);
      for (let i = 1; i < 4; i++) c.rect(33 + (s * l * i) / 3 - 1, y - (8 * i) / 3 - 4, 3, 3, i === 2 ? 'ox' : 'moss');
    }
    c.ring(33, 18, 4, 4, 'ox', 2);
    c.rect(14, 74, 39, 2, 'patina');
    for (const s of [-1, 1]) {
      const x = 33 + s * 15;
      c.rect(x - 3, 66, 7, 4, 'violet');
      c.rect(x + s * 3, 63, 3, 4, 'violet');
      c.rect(x - s * 5, 65, 2, 3, 'violet');
      c.rect(x, 70, 1, 4, 'ink');
    }
  },
  /** Links, hung in rows. */
  chain(c: Cloth) {
    for (let k = 0; k < 5; k++) for (let i = 0; i < 4; i++) c.ring(15 + i * 12, 18 + k * 14 + (i % 2) * 3, 7, 4.5, (['patina', 'ox', 'violet'] as const)[(k + i) % 3], 2);
  },
  /** Crosses in crosses. */
  crosses(c: Cloth) {
    c.line(16, 24, 50, 58, 'ox', 5);
    c.line(50, 24, 16, 58, 'violet', 5);
    for (const [x, y] of [[33, 18], [33, 64], [11, 41], [55, 41]]) for (const [a, b] of [[0, 0], [-2, -2], [2, 2], [-2, 2], [2, -2]]) c.rect(x + a - 1, y + b - 1, 2, 2, 'patina');
    for (let i = 0; i < 9; i++) c.line(11 + i * 5, 74, 14 + i * 5, 77, 'straw', 1), c.line(14 + i * 5, 74, 11 + i * 5, 77, 'straw', 1);
  },
  /** A house, a moon, and two trees: somebody's home. */
  house(c: Cloth) {
    for (let i = 0; i < 14; i++) c.rect(33 - 14 + i, 44 - i, 2 * (14 - i) + 1, 1, 'ox');
    c.frame(21, 45, 25, 26, 'ink');
    c.frame(22, 46, 23, 24, 'violet');
    c.rect(30, 58, 7, 13, 'ox');
    for (const x of [25, 38]) c.rect(x, 50, 4, 5, 'straw');
    c.rect(10, 71, 47, 2, 'moss');
    for (const x of [13, 53]) for (let i = 0; i < 12; i++) c.rect(x - i / 3, 58 + i, 1 + Math.floor((i * 2) / 3), 1, 'moss');
    c.ring(50, 20, 5, 5, 'straw', 3);
    for (const [x, y] of [[14, 18], [24, 26], [36, 15], [16, 34]]) c.rect(x - 1, y, 3, 1, 'patina'), c.rect(x, y - 1, 1, 3, 'patina');
  },
  /** A bell, and the lower half of it not worked yet. */
  bell(c: Cloth) {
    c.ring(33, 16, 3, 3, 'ink', 1);
    for (let i = 0; i < 40; i++) {
      const half = i < 6 ? 3 + i * 1.5 : 11 + (i > 26 ? (i - 26) ** 1.5 * 0.16 : i * 0.09);
      if (i < 22) c.rect(33 - half, 20 + i, half * 2 + 1, 1, 'straw');
      else if (i % 3 === 0) c.put(33 - half, 20 + i, 'ink'), c.put(33 + half, 20 + i, 'ink');
      if (i === 21) c.rect(33 - half, 20 + i, half * 1.1, 2, 'straw');
    }
    for (let i = 0; i < 7; i++) c.line(33 + Math.cos(-2.8 + i * 0.41) * 24, 30 + Math.sin(-2.8 + i * 0.41) * 24, 33 + Math.cos(-2.8 + i * 0.41) * 27, 30 + Math.sin(-2.8 + i * 0.41) * 27, 'ox');
    for (let x = 14; x < 54; x += 3) c.put(x, 66, 'ink');
  },
};
export type Panel = keyof typeof fancies;
const panels = Object.keys(fancies) as Panel[];
recipe('sm-samplers', () =>
  sheet(B.w * B.px * 3, B.h * B.px * 2, (ctx) =>
    panels.forEach((id, i) => {
      const c = new Cloth(B.w, B.h);
      border(c, 2);
      fancies[id](c);
      c.paint(ctx, (i % 3) * B.w * B.px, Math.floor(i / 3) * B.h * B.px, B.px, 140 + i, 0.08);
    }),
  ),
);
export function panelUv(id: Panel): Rect {
  const i = panels.indexOf(id),
    y = Math.floor(i / 3);
  return rect((i % 3) / 3, 1 - (y + 1) / 2, ((i % 3) + 1) / 3, 1 - y / 2);
}
/** What is on the Hoop then: no map, only a rose of everything one can do with a needle. */
recipe('sm-hoop', () =>
  sheet(768, 768, (ctx) => {
    const c = new Cloth(192, 192),
      f = ['ox', 'patina', 'violet', 'straw'] as const;
    c.ring(96, 96, 90, 90, 'moss', 2);
    for (let i = 0; i < 72; i++) c.rect(95 + Math.cos((i / 72) * Math.PI * 2) * 84, 95 + Math.sin((i / 72) * Math.PI * 2) * 84, 3, 3, f[i % 2]);
    c.ring(96, 96, 77, 77, 'violet');
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2,
        [x, y] = [96 + Math.cos(a) * 60, 96 + Math.sin(a) * 60];
      c.ring(x, y, 12, 12, f[i % 4], 2);
      for (const q of [0, 1.57, 3.14, 4.71]) c.rect(x + Math.cos(q + a) * 5 - 1, y + Math.sin(q + a) * 5 - 1, 3, 3, f[(i + 1) % 4]);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      c.line(96 + Math.cos(a) * 12, 96 + Math.sin(a) * 12, 96 + Math.cos(a) * 40, 96 + Math.sin(a) * 40, i % 2 ? 'patina' : 'ox', 4);
      c.line(96 + Math.cos(a) * 40, 96 + Math.sin(a) * 40, 96 + Math.cos(a + 0.39) * 30, 96 + Math.sin(a + 0.39) * 30, 'moss', 2);
      c.line(96 + Math.cos(a + 0.785) * 40, 96 + Math.sin(a + 0.785) * 40, 96 + Math.cos(a + 0.39) * 30, 96 + Math.sin(a + 0.39) * 30, 'moss', 2);
    }
    c.ring(96, 96, 9, 9, 'straw', 4);
    c.paint(ctx, 0, 0, 4, 177, 0.09);
  }),
);

/** The Hoop's floor: a map of the whole place, one stitch to 0.7 m. North is up. */
recipe('sm-map', () =>
  sheet(768, 768, (ctx) => {
    const n = 192,
      c = new Cloth(n, n),
      k = 1 / 0.72,
      X = (x: number) => n / 2 + x * k * 0.98,
      Z = (z: number) => n / 2 + (z + 2) * k * 0.98;
    const box = (o: { x: number; z: number; w: number; d: number }, f: Floss) =>
      c.frame(Math.round(X(o.x - o.w / 2)), Math.round(Z(o.z - o.d / 2)), Math.round(o.w * k), Math.round(o.d * k), f);
    c.ring(96, 96, 94, 94, 'ink', 1);
    c.ring(96, 96, 92, 92, 'moss', 2, 0, Math.PI * 2);
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      c.rect(96 + Math.cos(a) * 89 - 1, 96 + Math.sin(a) * 89 - 1, 2, 2, i % 2 ? 'ox' : 'patina');
    }
    c.ring(96, 96, 86, 86, 'violet', 1);
    c.ring(X(plan.hoop.x), Z(plan.hoop.z), 17, 17, 'straw', 2);
    c.line(X(0) - 5, Z(34), X(0) + 5, Z(34), 'ox', 2);
    c.line(X(0), Z(34) - 5, X(0), Z(34) + 5, 'ox', 2);
    for (const o of [plan.gate, plan.bench, plan.beat]) box(o, 'violet');
    box(plan.apron, 'ink');
    box({ x: plan.lane.x, z: (plan.lane.from + plan.lane.to) / 2, w: plan.lane.w, d: plan.lane.from - plan.lane.to }, 'ink');
    let z = plan.dashes.from;
    for (const g of plan.dashes.gaps) {
      z -= g;
      c.line(X(plan.dashes.x), Z(z), X(plan.dashes.x), Z(z - plan.dashes.long), 'ox', 3);
      z -= plan.dashes.long;
    }
    box(plan.ladder, 'ink');
    box(plan.knot, 'ink');
    box(plan.terrarium, 'moss');
    box({ ...plan.terrarium, w: plan.terrarium.w - 5, d: plan.terrarium.d - 5 }, 'moss');
    box(plan.landing, 'ink');
    box(plan.chain, 'ink');
    c.ring(X(plan.cross.x), Z(plan.cross.z), 21, 21, 'ink', 2);
    c.line(X(-9), Z(-6), X(9), Z(12), 'ox', 3);
    c.line(X(9), Z(-6), X(-9), Z(12), 'ox', 3);
    c.line(X(plan.needle.tip[0]), Z(plan.needle.tip[2]), X(-40), Z(-67), 'violet', 1);
    for (const a of [0, 1, 2]) c.ring(X(33 + a * 7), Z(-41 - a), 5, 3, 'patina');
    for (let a = 0; a < 8; a++) c.line(X(plan.terrarium.x), Z(plan.terrarium.z), X(plan.terrarium.x + Math.cos(a * 0.785) * 15), Z(plan.terrarium.z + Math.sin(a * 0.785) * 17), 'violet', 1, 2);
    const say = (s: string, x: number, zz: number) => {
      const w = lettersWide(s);
      c.rect(X(x) - w / 2 - 1, Z(zz) - 5, w + 2, 9, null);
      c.text(s, Math.round(X(x) - w / 2), Math.round(Z(zz) - 4), 'ink');
    };
    say('RUNNING', -37, 20);
    say('LADDER', -31, -53);
    say('CROSS', 0, 21);
    say('KNOTS', 3, -33);
    say('CHAIN', 38, -34);
    say('ANIMALS', 38, 1);
    say('BENCH', -20, 51);
    say('BEAT', 20, 51);
    c.paint(ctx, 0, 0, 4, 77, 0.09);
  }),
);

/* ---------- painted matter ---------- */

const grey = (v: number, warm = 0) => `rgb(${(v + warm) | 0},${v | 0},${(v - warm) | 0})`;

/** Wall of the calibration slabs: 8 m of board-marked panels, 40 texels to the metre. */
recipe('sm-wall', () =>
  sheet(320, 320, (c, r) => {
    const n = 320;
    c.fillStyle = grey(192, 4);
    c.fillRect(0, 0, n, n);
    // Shutter boards: every few pixels another shade, all the way down a panel.
    for (let j = 0; j < 2; j++)
      for (let x = 0; x < n; ) {
        const w = 2 + ((r() * 5) | 0);
        c.fillStyle = r() < 0.5 ? `rgba(58,50,56,${0.05 + r() * 0.15})` : `rgba(255,250,240,${r() * 0.1})`;
        c.fillRect(x, j * 160, w, 160);
        x += w;
      }
    // Water finds the same way down every year.
    for (let i = 0; i < 34; i++) {
      const x = (r() * n) | 0,
        y = r() < 0.7 ? (r() < 0.5 ? 6 : 166) : r() * n,
        l = 30 + r() * 120,
        dark = r() < 0.65;
      for (let k = 0; k < l; k += 4) {
        c.fillStyle = dark ? `rgba(44,38,46,${0.24 * (1 - k / l)})` : `rgba(240,234,224,${0.2 * (1 - k / l)})`;
        c.fillRect(x + ((r() * 2) | 0), (y + k) | 0, 2 + ((r() * 3) | 0), 4);
      }
    }
    for (const y of [0, 160]) {
      c.fillStyle = grey(206, 4);
      c.fillRect(0, y, n, 3);
      c.fillStyle = grey(84, 3);
      c.fillRect(0, y + 3, n, 2);
      c.fillStyle = 'rgba(40,34,42,.22)';
      c.fillRect(0, y + 5, n, 5);
    }
    for (const [x, y] of [[0, 0], [160, 0], [80, 160], [240, 160]]) {
      c.fillStyle = grey(112, 3);
      c.fillRect(x, y + 5, 1, 155);
      c.fillStyle = grey(198, 3);
      c.fillRect(x + 1, y + 5, 1, 155);
    }
    for (const [ox, oy] of [[0, 0], [160, 0], [80, 160], [240, 160]])
      for (const x of [24, 136])
        for (const y of [36, 124]) {
          const a = (ox + x) % n,
            b = oy + y;
          c.fillStyle = grey(52, 2);
          c.fillRect(a, b, 4, 3);
          c.fillStyle = 'rgba(48,36,38,.32)';
          for (let k = 0; k < 3; k++) c.fillRect(a + k + ((r() * 2) | 0), b + 3, 1, 6 + r() * 26);
        }
    weather(c, 30, 23, true);
  }),
);
/** Floor of a slab: 5 m of it, a mark every metre, crosses where they meet, one bold line every five. */
recipe('sm-top', () =>
  sheet(240, 240, (c, r) => {
    const n = 240;
    c.fillStyle = grey(212, 5);
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 25; i++) {
      c.fillStyle = r() < 0.5 ? `rgba(60,52,60,${r() * 0.07})` : `rgba(255,250,240,${r() * 0.07})`;
      c.fillRect((i % 5) * 48, ((i / 5) | 0) * 48, 48, 48);
    }
    c.fillStyle = 'rgba(60,52,64,.2)';
    for (let k = 1; k < 5; k++) for (let i = 0; i < n; i += 6) c.fillRect(k * 48, i, 1, 3), c.fillRect(i, k * 48, 3, 1);
    c.fillStyle = 'rgba(52,44,58,.6)';
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) c.fillRect(i * 48 - 3, j * 48, 7, 1), c.fillRect(i * 48, j * 48 - 3, 1, 7);
    c.fillStyle = 'rgba(66,54,66,.55)';
    c.fillRect(0, 0, n, 2);
    c.fillRect(0, 0, 2, n);
    c.fillStyle = 'rgba(255,252,240,.3)';
    c.fillRect(2, 2, n - 2, 1);
    c.fillRect(2, 2, 1, n - 2);
    for (let i = 0; i < 40; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(48,42,50,.12)' : 'rgba(255,250,240,.12)';
      c.fillRect((r() * n) | 0, (r() * n) | 0, 2 + r() * 12, 1 + r() * 2);
    }
    weather(c, 34, 87);
  }),
);
/** Rulers: rows of five metres, 48 texels to the metre. Rows 0-12 count on; `ruler()` in kit.ts picks one. */
export const ruler = { rows: 14, px: 20, wide: 20 / 48 };
recipe('sm-ruler', () =>
  sheet(240, ruler.rows * ruler.px, (c, r) => {
    c.fillStyle = '#e2d9c6';
    c.fillRect(0, 0, 240, ruler.rows * ruler.px);
    for (let row = 0; row < ruler.rows; row++) {
      const y = row * ruler.px;
      for (let i = 0; i < 50; i++) {
        const x = Math.round(i * 4.8),
          bold = i % 50 === 0,
          metre = i % 10 === 0;
        c.fillStyle = bold ? '#7c2f39' : metre ? '#2f2a36' : 'rgba(52,46,58,.75)';
        c.fillRect(x, y, bold ? 3 : metre ? 2 : 1, bold ? 20 : metre ? 16 : i % 5 ? 4 : 8);
        if (!metre) continue;
        c.fillStyle = bold ? '#7c2f39' : '#2f2a36';
        [...String(row * 5 + i / 10)].forEach((ch, k) => {
          for (let q = 0; q < 7; q++) for (let p = 0; p < 5; p++) if (lit(ch, p, q)) c.fillRect(x + 5 + k * 6 + p, y + 9 + q, 1, 1);
        });
      }
      c.fillStyle = 'rgba(80,66,60,.6)';
      c.fillRect(0, y + ruler.px - 1, 240, 1);
      for (let i = 0; i < 12; i++) {
        c.fillStyle = 'rgba(110,90,70,.18)';
        c.fillRect((r() * 240) | 0, y + ((r() * 18) | 0), 3 + r() * 14, 1);
      }
    }
    weather(c, 26, 51);
  }),
);
/** Twisted thread. One turn of the ply per tile, u round it, v along it. */
recipe('sm-twist', () =>
  sheet(64, 64, (c, r) => {
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 64; x++) {
        const s = (((x + y) % 32) + 32) % 32,
          f = Math.sin((s / 32) * Math.PI);
        c.fillStyle = grey(78 + f * 118 + ((x * 3 - y) % 7 === 0 ? -20 : 0) + r() * 18, 4);
        c.fillRect(x, y, 1, 1);
      }
  }),
);
/** The needle: drawn steel, scratched lengthwise by everything it has been through. */
recipe('sm-steel', () =>
  sheet(128, 256, (c, r) => {
    c.fillStyle = grey(192, -2);
    c.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 260; i++) {
      c.fillStyle = r() < 0.55 ? `rgba(50,48,62,${r() * 0.22})` : `rgba(255,255,255,${r() * 0.22})`;
      c.fillRect((r() * 128) | 0, (r() * 256) | 0, 1, 10 + r() * 90);
    }
    for (let i = 0; i < 14; i++) {
      const x = r() * 128,
        y = r() * 256;
      c.fillStyle = 'rgba(96,58,44,.3)';
      for (let k = 0; k < 20; k++) c.fillRect((x + (r() - 0.5) * 10) | 0, (y + k * 1.6) | 0, 1 + r() * 3, 2);
    }
    weather(c, 38, 91, true);
  }),
);
/**
 * The edge of a carpet of moss, 6 m long and tiling along u. The upper part lies flat, whole at the top and down to
 * stray cushions at the bottom; the lower part is a fringe that stands up along the border.
 */
export const mossLip = { flat: [1, 0.36] as const, fringe: [0.3, 0.03] as const, long: 6 };
cutouts.add('sm-moss-lip');
recipe('sm-moss-lip', () => {
  const e = new Easel(256, 64, 311, 0.2).clear(),
    { w, r } = e;
  const jag = (x: number, s: number) => field(x / w, 0, 9, 1, s) * 0.65 + field(x / w, 0, 31, 1, s + 1) * 0.35;
  const cushion = (cx: number, cy: number, s: number, lo: number, hi: number) => {
    const t = (r() - 0.5) * 0.14;
    for (let y = -Math.ceil(s); y <= s; y++)
      for (let x = -Math.ceil(s); x <= s; x++) {
        const d = Math.hypot(x, y * 1.15) / s,
          Y = Math.round(cy + y);
        if (d > 0.85 + r() * 0.3 || Y < lo || Y >= hi) continue;
        const i = e.at(cx + x, Y),
          z = Math.sqrt(Math.max(0, 1 - d * d)) * s * 0.3;
        if (e.solid[i] && z < e.z[i]) continue;
        e.solid[i] = 1;
        e.z[i] = z;
        e.tone[i] = 0.42 + t + (r() - 0.5) * 0.16 + (1 - d) * 0.12;
      }
  };
  for (let n = 0; n < 900; n++) {
    const x = r() * w,
      y = r() * 40;
    if (y < 7 + jag(x, 5) * 27 + (r() < 0.05 ? 8 : 0)) cushion(x, y, 2.2 + r() ** 2 * 3.4, 0, 41);
  }
  for (let n = 0; n < 420; n++) {
    const x = r() * w,
      y = 45 + r() * 19;
    if (y > 60 - jag(x, 8) * 15) cushion(x, y, 1.8 + r() * 2, 45, 64);
  }
  return e.relief(0.08, 0.03).level(0.56, 0.11).done(ramps.moss, ramps.rust);
});

/** Marks people leave on a floor they practise on: chalk, scuffs, thread ends. Sixteen, 1.5 m square each. */
export const marks = ['arrow', 'ring', 'cross', 'tally', 'dash', 'spot', 'skid', 'boots', 'heel', 'drag', 'curl', 'tail', 'snips', 'feet', 'rub', 'plan'] as const;
export type Mark = (typeof marks)[number];
export function markUv(id: Mark): Rect {
  const i = marks.indexOf(id),
    [x, y] = [i % 4, Math.floor(i / 4)];
  return rect(x / 4, 1 - (y + 1) / 4, (x + 1) / 4, 1 - y / 4);
}
cutouts.add('sm-marks');
recipe('sm-marks', () =>
  sheet(288, 288, (c, r) => {
    const n = 72;
    // A stroke of dots: chalk skips over the grain, and so does a boot.
    const dots = (x0: number, y0: number, x1: number, y1: number, wide: number, keep: number, ink: string) => {
      const k = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
      c.fillStyle = ink;
      for (let i = 0; i <= k; i++) for (let j = 0; j < wide; j++) if (r() < keep) c.fillRect(Math.round(x0 + ((x1 - x0) * i) / k + (j - wide / 2) * 0.8), Math.round(y0 + ((y1 - y0) * i) / k + (j - wide / 2) * 0.8), 1, 1);
    };
    const chalk = '#f6f1e6',
      soot = '#75697a',
      path = (pts: [number, number][], wide: number, keep: number, ink: string) => pts.slice(1).forEach((p, i) => dots(...pts[i], ...p, wide, keep, ink)),
      round = (x: number, y: number, q: number, from = 0, to = 6.5): [number, number][] => Array.from({ length: 25 }, (_, i) => [x + Math.sin(from + ((to - from) * i) / 24) * q, y - Math.cos(from + ((to - from) * i) / 24) * q]);
    const wool = (pts: [number, number][], ink: string, under: string) => (path(pts.map(([x, y]) => [x + 1, y + 1]), 2, 1, under), path(pts, 2, 1, ink));
    const draw: Record<Mark, () => void> = {
      arrow: () => (path([[36, 66], [35, 8]], 3, 0.72, chalk), path([[21, 24], [35, 7], [51, 25]], 3, 0.72, chalk)),
      ring: () => (path(round(36, 36, 27), 3, 0.66, chalk), path(round(37, 35, 3), 2, 0.8, chalk)),
      cross: () => (path([[16, 15], [56, 58]], 3, 0.7, chalk), path([[57, 14], [15, 56]], 3, 0.7, chalk)),
      tally: () => {
        for (let k = 0; k < 4; k++) path([[14 + k * 7, 26 + r() * 3], [13 + k * 7, 48 - r() * 3]], 2, 0.74, chalk);
        path([[8, 45], [41, 29]], 2, 0.74, chalk);
        for (let k = 0; k < 2; k++) path([[50 + k * 7, 27], [49 + k * 7, 47]], 2, 0.74, chalk);
      },
      dash: () => [0, 1, 2, 3].forEach((k) => path([[4 + k * 18, 36], [14 + k * 18, 36 + (k % 2)]], 3, 0.72, chalk)),
      spot: () => (path([[36, 28], [36, 44]], 2, 0.8, chalk), path([[28, 36], [44, 36]], 2, 0.8, chalk)),
      skid: () => [0, 1, 2].forEach((k) => path([[28 + k * 8, 4 + k * 6], [27 + k * 8.5, 40 + k * 4], [24 + k * 10, 68]], 4 - k, 0.36, soot)),
      boots: () => [[22, 20], [34, 38], [44, 14], [50, 52]].forEach(([x, y], k) => path([[x, y], [x + 3 - k, y + 9]], 6, 0.34, soot)),
      heel: () => [0, 1].forEach((k) => path(round(26 + k * 18, 38 - k * 8, 7, 1.4, 4.9), 3, 0.5, soot)),
      drag: () => [0, 1].forEach((k) => path([[4, 28 + k * 14], [36, 31 + k * 13], [68, 26 + k * 15]], 2, 0.42, soot)),
      curl: () => wool([...round(30, 40, 13, 0.4, 5.6), ...round(36, 34, 8, 5.6, 9.4), [58, 20], [64, 26]], '#a23f4d', '#4d3440'),
      tail: () => wool([[6, 50], [18, 44], [28, 48], [38, 40], [50, 42], [60, 30], [66, 32]], '#8a3440', '#4d3440'),
      snips: () => [[14, 20, 9], [40, 30, -7], [26, 50, 8], [52, 54, 5], [54, 14, -6]].forEach(([x, y, l], k) => wool([[x, y], [x + l, y + 4 + k]], k % 2 ? '#5d938a' : '#a23f4d', '#443c4c')),
      feet: () => [[26, 58], [44, 44], [27, 28], [45, 14]].forEach(([x, y]) => (path([[x, y - 5], [x, y]], 5, 0.62, chalk), path([[x, y + 5], [x, y + 6]], 4, 0.62, chalk))),
      rub: () => {
        for (let k = 0; k < 420; k++) {
          const a = r() * 6.3,
            q = r() * 30;
          c.fillStyle = r() < 0.75 ? soot : chalk;
          c.fillRect(Math.round(36 + Math.sin(a) * q), Math.round(36 + Math.cos(a) * q * 0.6), 1 + r() * 3, 1);
        }
      },
      plan: () => (path([[10, 56], [22, 40], [34, 56]], 2, 0.76, chalk), path([[34, 56], [44, 30], [58, 44], [64, 18]], 2, 0.76, chalk), path(round(64, 14, 4), 2, 0.8, chalk)),
    };
    marks.forEach((id, i) => {
      c.save();
      c.translate((i % 4) * n, Math.floor(i / 4) * n);
      c.beginPath();
      c.rect(1, 1, n - 2, n - 2);
      c.clip();
      draw[id]();
      c.restore();
    });
  }),
);

/* ---------- words painted on things ---------- */

const words = new Map<string, { x: number; y: number; w: number }>();
const W = { size: 512, s: 3, row: 26 };
let pen = { x: 2, y: 2 };
/** Room for a word on the shared stencil sheet. Ask during the build, never inside `mason.part`. */
export function wordUv(text: string): { uv: Rect; ratio: number } {
  let at = words.get(text);
  if (!at) {
    const w = lettersWide(text) * W.s + 2;
    if (pen.x + w > W.size) pen = { x: 2, y: pen.y + W.row };
    words.set(text, (at = { x: pen.x, y: pen.y, w }));
    pen.x += w + 4;
  }
  const h = 7 * W.s + 2,
    n = W.size;
  return { uv: rect(at.x / n, 1 - (at.y + h) / n, (at.x + at.w) / n, 1 - at.y / n), ratio: at.w / h };
}
cutouts.add('sm-words');
recipe('sm-words', () =>
  sheet(W.size, W.size, (c, r) => {
    for (const [text, at] of words)
      [...text].forEach((ch, i) => {
        for (let j = 0; j < 7 * W.s; j++)
          for (let k = 0; k < 5 * W.s; k++) {
            if (!lit(ch, (k / W.s) | 0, (j / W.s) | 0) || r() < 0.06) continue;
            c.fillStyle = grey(214 + r() * 40, 3);
            c.fillRect(at.x + 1 + i * 6 * W.s + k, at.y + 1 + j, 1, 1);
          }
      });
  }),
);
