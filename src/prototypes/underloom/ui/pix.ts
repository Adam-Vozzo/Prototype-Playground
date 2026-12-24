/**
 * Drawing the interface by hand. Everything metal, cloth or paper in the interface is painted here one texel at a
 * time and scaled up with hard edges, so it belongs to the same world as the painted textures.
 */
import { random } from '../look/paint';

export const ink = {
  void: '#0f0c09',
  ink: '#1c1711',
  iron: '#2c2822',
  iron2: '#423b32',
  iron3: '#625847',
  iron4: '#8d8069',
  iron5: '#b7a888',
  green: '#4b6b5e',
  green2: '#7c9d88',
  brass: '#7b5c2b',
  brass2: '#b98d45',
  brass3: '#ddbb74',
  bone: '#e6dcc0',
  bone2: '#b3a686',
  bone3: '#7d735c',
  thread: '#e9b44c',
  thread2: '#bd8230',
  thread3: '#7e5220',
  rust: '#7c3a28',
  rust2: '#a5543a',
  threat: '#d9482b',
  cloth: '#26201a',
  cloth2: '#2f2820',
  cloth3: '#3a3228',
  sage: '#9dbb86',
};

export type Pen = ReturnType<typeof pen>;

/** A small canvas and the handful of marks we make on it. All coordinates are whole texels. */
export function pen(w: number, h: number, canvas: HTMLCanvasElement = document.createElement('canvas')) {
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  const box = (x: number, y: number, bw: number, bh: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(x, y, bw, bh);
  };
  const dot = (x: number, y: number, color: string) => box(x, y, 1, 1, color);
  return {
    canvas,
    c,
    w,
    h,
    box,
    dot,
    clear: () => c.clearRect(0, 0, w, h),
    /** Straight line with no smoothing. */
    line(x0: number, y0: number, x1: number, y1: number, color: string, thick = 1) {
      x0 = Math.round(x0);
      y0 = Math.round(y0);
      x1 = Math.round(x1);
      y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0),
        dy = -Math.abs(y1 - y0),
        sx = x0 < x1 ? 1 : -1,
        sy = y0 < y1 ? 1 : -1;
      c.fillStyle = color;
      for (let e = dx + dy; ; ) {
        c.fillRect(x0, y0, thick, thick);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * e;
        if (e2 >= dy) {
          e += dy;
          x0 += sx;
        }
        if (e2 <= dx) {
          e += dx;
          y0 += sy;
        }
      }
    },
    /** Filled disc, or a ring when `inner` is given. */
    disc(cx: number, cy: number, r: number, color: string, inner = -1) {
      c.fillStyle = color;
      for (let y = Math.floor(cy - r); y <= cy + r; y++)
        for (let x = Math.floor(cx - r); x <= cx + r; x++) {
          const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
          if (d <= r && d > inner) c.fillRect(x, y, 1, 1);
        }
    },
    /** Raised metal: light on top and left, dark under. */
    plate(x: number, y: number, bw: number, bh: number, base = ink.iron2, hi = ink.iron4, lo = ink.void) {
      box(x, y, bw, bh, lo);
      box(x, y, bw - 1, bh - 1, base);
      box(x, y, bw - 1, 1, hi);
      box(x, y, 1, bh - 1, ink.iron3);
      box(x + 1, y + bh - 2, bw - 2, 1, ink.iron);
    },
    /** A hole cut into metal. */
    well(x: number, y: number, bw: number, bh: number, fill = ink.void) {
      box(x - 1, y - 1, bw + 2, bh + 2, ink.iron3);
      box(x - 1, y - 1, bw + 1, bh + 1, ink.void);
      box(x, y, bw, bh, fill);
    },
    /** Slotted screw head, 3 x 3. */
    screw(x: number, y: number, slant = 0) {
      box(x, y, 3, 3, ink.iron4);
      dot(x, y, ink.iron5);
      dot(x + 2, y + 2, ink.iron);
      dot(x + 1, y + 1, ink.void);
      dot(slant ? x : x + 2, y + (slant ? 0 : 0), ink.void);
      dot(slant ? x + 2 : x, y + 2, ink.void);
    },
    /** Speckle what's already there so no surface is one flat colour. */
    grain(seed: number, amount: number, x = 0, y = 0, gw = w, gh = h) {
      const img = c.getImageData(x, y, gw, gh),
        d = img.data,
        r = random(seed);
      for (let i = 0; i < d.length; i += 4) {
        const v = (r() - 0.5) * amount * (r() < 0.12 ? 2.4 : 1);
        if (!d[i + 3]) continue;
        d[i] += v;
        d[i + 1] += v;
        d[i + 2] += v * 0.85;
      }
      c.putImageData(img, x, y);
    },
    /** Rows of characters to texels; `map` gives each character its colour. */
    art(x: number, y: number, rows: string[], map: Record<string, string>, flip = false) {
      rows.forEach((row, j) =>
        [...row].forEach((ch, i) => {
          if (map[ch]) dot(x + (flip ? row.length - 1 - i : i), y + j, map[ch]);
        }),
      );
    },
    url: () => canvas.toDataURL(),
  };
}

/* ---------- numerals: thin, a little crooked, like punched brass ---------- */
const digits: Record<string, string[]> = {
  '0': ['.##.', '#..#', '#..#', '#..#', '#..#', '#..#', '.##.'],
  '1': ['..#.', '.##.', '..#.', '..#.', '..#.', '..#.', '.###'],
  '2': ['.##.', '#..#', '...#', '..#.', '.#..', '#...', '####'],
  '3': ['###.', '...#', '...#', '.##.', '...#', '...#', '###.'],
  '4': ['#...', '#.#.', '#.#.', '#.#.', '####', '..#.', '..#.'],
  '5': ['####', '#...', '#...', '###.', '...#', '...#', '###.'],
  '6': ['..#.', '.#..', '#...', '###.', '#..#', '#..#', '.##.'],
  '7': ['####', '...#', '..#.', '..#.', '.#..', '.#..', '.#..'],
  '8': ['.##.', '#..#', '#..#', '.##.', '#..#', '#..#', '.##.'],
  '9': ['.##.', '#..#', '#..#', '.###', '...#', '..#.', '.#..'],
  ':': ['.', '.', '#', '.', '#', '.', '.'],
};
export function number(p: Pen, text: string, x: number, y: number, color: string, shade?: string) {
  for (const ch of text) {
    const g = digits[ch];
    if (!g) continue;
    if (shade) p.art(x + 1, y + 1, g, { '#': shade });
    p.art(x, y, g, { '#': color });
    x += g[0].length + 1;
  }
  return x;
}
export const numberWidth = (text: string) => [...text].reduce((n, ch) => n + (digits[ch]?.[0].length ?? 0) + 1, -1);

/* ---------- the things panels are made of ---------- */

/** Fill with plain weave: over, under. `hole` marks every fourth crossing, like cloth made for counting stitches. */
export function weave(p: Pen, x: number, y: number, w: number, h: number, a: string, b: string, c: string, hole?: string) {
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const over = ((x + i) >> 1) % 2 === ((y + j) >> 1) % 2;
      p.dot(x + i, y + j, over ? ((x + i) % 2 ? b : a) : (y + j) % 2 ? c : a);
    }
  if (hole) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((x + i) % 4 === 1 && (y + j) % 4 === 1) p.dot(x + i, y + j, hole);
}
export function cross(p: Pen, x: number, y: number, n: number, color: string) {
  for (let i = 0; i < n; i++) {
    p.dot(x + i, y + i, color);
    p.dot(x + n - 1 - i, y + i, color);
  }
}

/** Woven label with a running stitch just inside its edge: speech, hints, lists. 12-texel corners, 16-texel middle. */
function label(stitch: string) {
  const s = 40,
    p = pen(s, s);
  weave(p, 1, 1, s - 2, s - 2, ink.cloth, '#2a241d', '#211b15');
  p.box(1, 1, s - 2, 1, ink.iron3);
  p.box(1, s - 2, s - 2, 1, ink.void);
  // selvage: the turned edge is denser and a little lighter
  for (let i = 2; i < s - 2; i++) {
    p.dot(1, i, i % 2 ? ink.iron2 : ink.iron3);
    p.dot(s - 2, i, i % 2 ? ink.iron2 : ink.iron);
    if (i % 2) {
      p.dot(0, i, ink.iron2);
      p.dot(s - 1, i, ink.iron);
    }
  }
  p.grain(5, 8);
  // stitches of 5 with gaps of 3: eight to a repeat, so they join whatever the size
  for (let i = 9; i < s - 9; i += 8)
    for (const e of [5, s - 6]) {
      p.box(i, e + 1, 5, 1, ink.void);
      p.box(i, e, 5, 1, stitch);
      p.box(e + 1, i, 1, 5, ink.void);
      p.box(e, i, 1, 5, stitch);
    }
  for (const x of [4, s - 7])
    for (const y of [4, s - 7]) {
      cross(p, x + 1, y + 1, 3, ink.void);
      cross(p, x, y, 3, stitch);
    }
  return p.url();
}

/** Tarnished metal with a cut edge: panels that belong to a machine. */
function iron() {
  const s = 40,
    p = pen(s, s);
  p.box(1, 0, s - 2, s, ink.void);
  p.box(0, 1, s, s - 2, ink.void);
  p.box(1, 1, s - 2, s - 2, ink.iron2);
  p.box(1, 1, s - 2, 1, ink.iron4);
  p.box(1, 2, 1, s - 4, ink.iron3);
  p.box(2, s - 3, s - 4, 1, ink.iron);
  p.box(1, s - 2, s - 2, 1, ink.void);
  p.box(6, 6, s - 12, s - 12, ink.void);
  p.box(7, 7, s - 14, s - 14, ink.ink);
  p.box(7, s - 7, s - 13, 1, ink.iron3);
  p.box(s - 7, 7, 1, s - 13, ink.iron3);
  p.grain(9, 14);
  for (const x of [2, s - 5]) for (const y of [2, s - 5]) p.screw(x, y, x === y ? 1 : 0);
  return p.url();
}

/** A slip of rag paper: deckled edge, one corner foxed. */
function paper() {
  const s = 48,
    p = pen(s, s),
    r = random(31),
    A = '#d8cba9',
    B = '#cfc09b';
  p.box(1, 1, s - 2, s - 2, A);
  for (let i = 0; i < 260; i++) p.dot(2 + ((r() * (s - 4)) | 0), 2 + ((r() * (s - 4)) | 0), r() < 0.5 ? B : '#dfd4b5');
  for (let i = 1; i < s - 1; i++) {
    for (const [x, y] of [
      [i, 0],
      [i, s - 1],
      [0, i],
      [s - 1, i],
    ])
      if (r() < 0.55) p.dot(x, y, y === s - 1 || x === s - 1 ? '#8f7f5e' : B);
    p.dot(i, s - 2, r() < 0.6 ? '#a89972' : B);
    p.dot(s - 2, i, r() < 0.5 ? '#b3a47e' : B);
    if (r() < 0.2) p.dot(i, 1, '#bfae86');
  }
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.3,
      d = r() * 5;
    p.dot(Math.round(41 + Math.cos(a) * d), Math.round(41 + Math.sin(a) * d), i % 3 ? '#c4b189' : '#b39d72');
  }
  return p.url();
}

/** Small raised patch for buttons and keycaps. 6-texel corners. */
function patch(base: string, hi: string, lo: string) {
  const s = 18,
    p = pen(s, s);
  p.box(1, 0, s - 2, s, ink.void);
  p.box(0, 1, s, s - 2, ink.void);
  p.box(1, 1, s - 2, s - 2, base);
  p.box(1, 1, s - 2, 1, hi);
  p.box(1, s - 3, s - 2, 2, lo);
  p.grain(3, 9);
  return p.url();
}

/** Round cap for a thumb: a turned metal stud with a stitched rim. `on` is wound with thread, `pale` is bone. */
function stud(face: [string, string, string], rim: string, notch: string, down = false) {
  const n = 34,
    p = pen(n, n),
    c = n / 2;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = x + 0.5 - c,
        dy = y + 0.5 - c,
        d = Math.hypot(dx, dy),
        lit = (-dx * 0.55 - dy) / Math.max(1, d) + (down ? -0.9 : 0);
      if (d > c) continue;
      if (d > c - 1) p.dot(x, y, ink.void);
      else if (d > c - 3) {
        const turn = Math.floor(((Math.atan2(dy, dx) / Math.PI + 1) / 2) * 24);
        p.dot(x, y, turn % 2 ? notch : d > c - 2 && lit > 0.2 ? ink.iron5 : rim);
      } else if (d > c - 4) p.dot(x, y, ink.void);
      else p.dot(x, y, d > c - 5 && lit > 0.45 ? face[0] : dy * 0.8 + dx * 0.4 + (((x + y) & 1) * 1.6) > 3.5 ? face[2] : face[1]);
    }
  p.grain(17, 10);
  return p.url();
}

/** Texture tile for large backgrounds. */
function clothTile() {
  const p = pen(16, 16);
  weave(p, 0, 0, 16, 16, '#1d1813', '#211b15', '#18130f');
  p.grain(12, 7);
  return p.url();
}

let made: Record<string, string> | null = null;
/** CSS variables holding every painted surface. Painted once per page. */
export function surfaces(): Record<string, string> {
  if (made) return made;
  const u = (s: string) => `url(${s})`;
  return (made = {
    '--ul-label': u(label(ink.bone2)),
    '--ul-label-hot': u(label(ink.thread)),
    '--ul-iron': u(iron()),
    '--ul-paper': u(paper()),
    '--ul-patch': u(patch('#373026', '#5f5443', '#272119')),
    '--ul-patch-hover': u(patch('#443b2e', '#8d8069', '#2f281e')),
    '--ul-patch-down': u(patch('#221c15', '#17120d', '#2a231a')),
    '--ul-patch-on': u(patch('#cf9b3e', '#f2cf83', '#8d6124')),
    '--ul-key': u(patch('#d6cba9', '#f1e8cd', '#93865f')),
    '--ul-cloth': u(clothTile()),
    '--ul-stud': u(stud(['#6a5f4c', '#3a332a', '#2e2820'], ink.iron3, ink.iron)),
    '--ul-stud-down': u(stud(['#2a241c', '#1f1a14', '#262019'], ink.iron3, ink.iron, true)),
    '--ul-stud-on': u(stud(['#f6d487', '#dba545', '#bd8230'], ink.brass3, ink.thread3)),
    '--ul-stud-pale': u(stud(['#f6eed6', '#d6cba9', '#b9ad8a'], ink.iron5, ink.bone3)),
  });
}
