/** One set of swatches for the worn smock and its picture in the basket. */
import { ink, type Pen } from '../../ui/pix';

/** Steel takes these colours one after another as it is heated and let cool. */
export const TEMPERS = ['#554e45', '#727374', '#405e7a', '#6e91ac', '#c1d6de'];
export const PINHEADS = ['#eb7955', '#f7ce54', '#86c3d5', '#a2cc84', '#ffe4bd', '#d78eac', '#71c7ad', '#ed9d40'];

/** What the coat is let down with. The first is the red of everything that is won: bands, strap, ribbon. */
export const HEM = ['#b32a1c', '#e0a63a', '#2a8d86', '#d9822b'];

const CLOTHS: [string, string, string, 'plain' | 'check' | 'dots' | 'stripe'][] = [
  ['#bc3523', '#ea5126', '#802518', 'check'], ['#178d8a', '#46c5b0', '#175658', 'stripe'], ['#c58119', '#ffcf53', '#98511b', 'dots'], ['#326eac', '#65abc3', '#223f71', 'stripe'],
  ['#438144', '#85b857', '#254f39', 'plain'], ['#b44263', '#eb7284', '#6d243f', 'dots'], ['#38839d', '#71c9d1', '#1e455f', 'check'], ['#cd5528', '#ef8f3e', '#7f2b1f', 'stripe'],
];

export function sew(p: Pen, i: number, patches: number, x: number, y: number, w: number, h: number, r: () => number) {
  const [a, b, c, kind] = CLOTHS[i % CLOTHS.length],
    whole = i < Math.floor(patches / 3) * 3;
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
}
