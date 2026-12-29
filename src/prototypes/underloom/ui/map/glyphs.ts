/** Everything on the map that isn't a room, drawn a texel at a time: doors by kind, beds, people, things left behind, pins, landmarks and you. */
import type { DoorKind } from '../../world/types';
import type { PinShape } from '../known';
import { ink, pen, type Pen } from '../pix';

const arts = {
  arch: ['.#####.', '##...##', '#.....#', '#.....#', '#.....#', '#.....#'],
  shutter: ['#######', '.......', '#######', '.......', '#######', '...#...'],
  lift: ['.#...#.', '.#...#.', '#######', '#.....#', '#.....#', '#######'],
  drop: ['...#...', '...#...', '...#...', '#..#..#', '.#.#.#.', '..###..', '...#...'],
  latch: ['#.....#', '#.....#', '#######', '#######', '#.....#', '#.....#'],
  seal: ['#.....#', '.#...#.', '..###..', '.#.#.#.', '..###..', '.#...#.', '#.....#'],
  // a short end of thread, hanging out of the seam
  end: ['##...', '..#..', '..#..', '.#...', '.#.#.', '..#..'],
  cross: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
  dot: ['.#.', '###', '.#.'],
  opening: ['.....#.....', '.....#.....', '....###....', '....#.#....', '..##...##..', '###.....###', '..##...##..', '....#.#....', '....###....', '.....#.....', '.....#.....'],
  bed: ['#..........', '#.##.......', '#.#########', '###########', '#.........#', '#.........#'],
  person: ['..###..', '..###..', '..###..', '...#...', '.#####.', '#.###.#', '#.###.#', '..#.#..', '..#.#..'],
  item: ['..###..', '.#####.', '##.#.##', '#######', '##.#.##', '.#####.', '..###..'],
  reachable: ['......#......', '..#.......#..', '.............', '.....###.....', '....#####....', '...##.#.##...', '#..#######..#', '...##.#.##...', '....#####....', '.....###.....', '.............', '..#.......#..', '......#......'],
  heddle: [
    '#...............#',
    '#################',
    '#..#..#.#.#..#..#',
    '#..#..#.#.#..#..#',
    '#..#..#.#.#..#..#',
    '#..#..#.#.#..#..#',
    '#..#..#.#.#..#..#',
    '#.###.#.#.#.###.#',
    '#.#.#.#.#.#.#.#.#',
    '#.###.#.#.#.###.#',
    '#..#..#.#.#..#..#',
    '#..#..#.#.#..#..#',
    '#..#..#.#.#..#..#',
    '#..#..#.#.#..#..#',
    '#################',
    '#...............#',
  ],
  cock: [
    '..........##.....',
    '.........####....',
    '##.......###.#...',
    '###......###.....',
    '.###....####.....',
    '.####..#####.....',
    '..##########.....',
    '...########......',
    '....######.......',
    '......##.........',
    '#.....##......#..',
    '###############.#',
    '#.....##......#..',
    '......##.........',
    '......##.........',
    '....######.......',
  ],
  lamps: [
    '..#.........#....',
    '..#...#.....#....',
    '.###..#....###...',
    '#####.#...#####..',
    '#.#.#.#...#.#.#..',
    '#.#.####..#.#.#..',
    '#######.#.#####..',
    '.###.##.#..###...',
    '.....#######.....',
    '......###........',
    '.................',
    '##..###..###..##.',
    '..##...##...##..#',
    '.................',
    '..###..###..###..',
    '##...##...##...##',
  ],
  // pin heads
  ball: ['.###.', '#####', '#####', '#####', '.###.'],
  square: ['######', '#....#', '#.##.#', '#.##.#', '#....#', '######'],
  bow: ['##...##', '###.###', '.#####.', '..###..', '.##.##.', '##...##'],
  crux: ['.##.', '####', '####', '.##.', '.##.'],
} satisfies Record<string, string[]>;
export type Art = keyof typeof arts;

export const doorArt: Record<DoorKind, Art> = { arch: 'arch', shutter: 'shutter', lift: 'lift', drop: 'drop', latch: 'latch', seal: 'seal' };
export const pinArt: Record<PinShape, Art> = { ball: 'ball', square: 'square', bow: 'bow', cross: 'crux' };
export const pinHue: Record<PinShape, string> = { ball: '#e2c9a0', square: '#a9c98f', bow: '#d99aa6', cross: '#9dbfd6' };
export const pinWord: Record<PinShape, string> = { ball: 'Ball', square: 'Button', bow: 'Bow', cross: 'Cross' };

const made = new Map<string, HTMLCanvasElement>();
/** One mark, with a dark line round it so that it reads on any cloth. A pin gets its shaft. */
export function glyph(art: Art, color: string, shaft = false): HTMLCanvasElement {
  const key = art + color + shaft;
  let c = made.get(key);
  if (c) return c;
  const rows: string[] = [...arts[art]],
    w = rows[0].length;
  if (shaft) {
    const mid = (w - 1) >> 1;
    for (let i = 0; i < 5; i++) rows.push('.'.repeat(mid) + '|' + '.'.repeat(w - mid - 1));
  }
  const p = pen(w + 2, rows.length + 2),
    at = (x: number, y: number) => (rows[y]?.[x] ?? '.') !== '.';
  for (let y = -1; y <= rows.length; y++)
    for (let x = -1; x <= w; x++) if (!at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) || at(x - 1, y - 1) || at(x + 1, y - 1))) p.dot(x + 1, y + 1, ink.void);
  rows.forEach((r, y) =>
    [...r].forEach((ch, x) => {
      if (ch !== '.') p.dot(x + 1, y + 1, ch === '|' ? ink.iron5 : color);
    }),
  );
  made.set(key, (c = p.canvas));
  return c;
}
export function put(p: Pen, art: Art, color: string, x: number, y: number, anchor: 'mid' | 'foot' = 'mid', shaft = false) {
  const g = glyph(art, color, shaft);
  p.c.drawImage(g, Math.round(x - g.width / 2), Math.round(anchor === 'mid' ? y - g.height / 2 : y - g.height + 1));
}
/** A mark as an element, for lists and the key. */
export function mark(art: Art, color: string, scale = 2, shaft = false) {
  const g = glyph(art, color, shaft),
    c = document.createElement('canvas');
  c.width = g.width;
  c.height = g.height;
  c.getContext('2d')!.drawImage(g, 0, 0);
  c.className = 'ul-mapmark';
  c.style.width = g.width * scale + 'px';
  c.style.height = g.height * scale + 'px';
  c.setAttribute('aria-hidden', 'true');
  return c;
}
/** You: a needle's point, turned the way you face. `a` in the picture, 0 = up. */
export function youAreHere(p: Pen, x: number, y: number, a: number, r: number) {
  x = Math.round(x);
  y = Math.round(y);
  const s = Math.sin(a),
    c = -Math.cos(a);
  const inside = (px: number, py: number, k: number) => {
    // along and across the way you face
    const u = px * s + py * c,
      v = Math.abs(px * -c + py * s);
    return u <= r * k && u >= -r * 0.75 * k && v <= (r * k - u) * 0.46 && !(u < -r * 0.25 && v < (-r * 0.25 - u) * 0.9);
  };
  const R = Math.ceil(r) + 2;
  for (let j = -R; j <= R; j++)
    for (let i = -R; i <= R; i++) {
      if (inside(i, j, 1)) p.dot(x + i, y + j, i * -c + j * s > 0 ? '#cfc3a2' : '#fff6da');
      else if (inside(i - 1, j, 1) || inside(i + 1, j, 1) || inside(i, j - 1, 1) || inside(i, j + 1, 1)) p.dot(x + i, y + j, ink.void);
    }
}
