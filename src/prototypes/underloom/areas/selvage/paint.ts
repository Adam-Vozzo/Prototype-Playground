/**
 * Selvage's own sheets: one opaque atlas (windows, doors, signs, banners, shelves, pictures on walls), one cut-out atlas
 * (washing, papers, bunting), the street setts and the thread on the great bobbin. About 44 texels to the metre.
 */
import { cutouts, field, recipe, sheet, weather, type Ink } from '../../look/paint';

type Rect = [x: number, y: number, w: number, h: number];
type Pen = (c: Ink, w: number, h: number, r: () => number) => void;
type Tone = [number, number, number];
export type UV = [number, number][];

const rgb = (a: number, b: number, c: number) => `rgb(${a | 0},${b | 0},${c | 0})`;
const shade = (t: Tone, v: number) => rgb(t[0] * v, t[1] * v, t[2] * v);
const box = (c: Ink, col: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = col;
  c.fillRect(x | 0, y | 0, Math.max(1, w | 0), Math.max(1, h | 0));
};

/**
 * The town's writing: stitches worked over one running thread. Every letter is a few marks above, below
 * or across the line. You can't read it, but the same word looks the same everywhere.
 */
const letters = ['|^', 'x', '/v', 'oo', '|v', '^^', 'n', '\\v', '=', 'o^', 'vv', '|x', 'u', '/^', '.v', 'H'];
function stitched(c: Ink, word: string, x: number, y: number, s: number, ink: string) {
  const step = 5 * s;
  box(c, ink, x, y, word.length * step - s, s);
  for (let i = 0; i < word.length; i++) {
    const p = (dx: number, dy: number, w = 1, h = 1) => box(c, ink, x + i * step + dx * s, y + dy * s, w * s, h * s);
    for (const m of letters[(word.charCodeAt(i) * 7) % letters.length]) {
      if (m === '|') p(1, -4, 1, 8);
      else if (m === '^') p(1, -3), p(3, -3), p(2, -4);
      else if (m === 'v') p(1, 3), p(3, 3), p(2, 4), p(2, 1);
      else if (m === 'x') for (const k of [0, 1, 2, 3]) p(k, k - 2), p(k, 1 - k);
      else if (m === '/') for (const k of [0, 1, 2]) p(k + 1, 1 - k * 2, 1, 2);
      else if (m === '\\') for (const k of [0, 1, 2]) p(k + 1, k * 2 - 4, 1, 2);
      else if (m === 'o') p(0, -4, 3, 1), p(0, -2, 3, 1), p(0, -4, 1, 3), p(2, -4, 1, 3);
      else if (m === 'n') p(0, -4, 4, 1), p(0, -4, 1, 4), p(3, -4, 1, 4);
      else if (m === 'u') p(0, 4, 4, 1), p(0, 1, 1, 4), p(3, 1, 1, 4);
      else if (m === '=') p(0, -3, 4, 1), p(0, 3, 4, 1);
      else if (m === 'H') p(0, -4, 1, 8), p(3, -4, 1, 8);
      else p(1, -2, 2, 1);
    }
  }
}

/* ---------- windows and doors ---------- */
function pane(lit: boolean, inside?: Pen): Pen {
  return (c, w, h, r) => {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x += 2) {
        const a = Math.max(0, 1 - Math.hypot((x - w * 0.5) / w, (y - h * 0.62) / h) * 1.7 - r() * 0.12);
        c.fillStyle = lit ? rgb(150 + a * 105, 92 + a * 126, 48 + a * 100) : rgb(50 + a * 26, 45 + a * 24, 38 + a * 20);
        c.fillRect(x, y, 2, 1);
      }
    inside?.(c, w, h, r);
    if (!lit) for (let k = 0; k < 14; k++) box(c, 'rgba(190,176,148,.3)', w * 0.2 + k * 1.1, h * 0.1 + k * 1.2, 5, 1);
    const lead = lit ? 'rgba(64,38,24,.85)' : 'rgba(22,18,15,.9)';
    for (let i = -h; i < w + h; i += 9)
      for (let k = 0; k < h; k++) {
        box(c, lead, i + k * 0.62, k, 1, 1);
        box(c, lead, i + h - k * 0.62, k, 1, 1);
      }
    const oak = '#2e241c';
    for (const [x, y, k, t] of [
      [0, 0, w, 3],
      [0, h - 3, w, 3],
      [0, 0, 3, h],
      [w - 3, 0, 3, h],
      [w / 2 - 1, 0, 3, h],
      [0, h * 0.36, w, 2],
    ])
      box(c, oak, x, y, k, t);
  };
}
const curtains: Pen = (c, w, h) => {
  for (let y = 0; y < h; y++) {
    const k = Math.max(3, w * 0.36 * (1 - (y / h) ** 0.6 * 0.75));
    box(c, 'rgba(98,44,30,.72)', 0, y, k, 1);
    box(c, 'rgba(98,44,30,.72)', w - k, y, k, 1);
  }
  box(c, 'rgba(58,30,20,.9)', w * 0.4, h * 0.74, 9, 9);
  for (let i = 0; i < 9; i++) box(c, 'rgba(58,40,20,.9)', w * 0.4 + 4 + Math.sin(i) * i * 0.6, h * 0.74 - i, 2, 1);
};
/** Somebody at home: a long-eared shape over a table, reading. */
const lodger: Pen = (c, w, h) => {
  const ink = 'rgba(62,32,20,.88)';
  c.fillStyle = ink;
  c.beginPath();
  c.ellipse(w * 0.62, h * 0.55, 7, 8, 0.3, 0, 7);
  c.ellipse(w * 0.7, h * 0.86, 12, 14, 0, 0, 7);
  c.fill();
  for (let i = 0; i < 13; i++) box(c, ink, w * 0.62 + 3 + i * 0.5, h * 0.55 - 6 - i, 3, 1);
  box(c, ink, w * 0.2, h * 0.7, 9, 1);
  box(c, ink, w * 0.24, h * 0.62, 1, 5);
};
const goods: Pen = (c, w, h, r) => {
  for (const row of [h * 0.44, h * 0.92]) {
    box(c, '#3a261b', 0, row, w, 3);
    for (let x = 4; x < w - 8; ) {
      const k = 4 + r() * 7,
        t = 6 + r() * 12;
      box(c, r() < 0.5 ? '#6b4028' : '#49382c', x, row - t, k, t);
      box(c, 'rgba(255,214,150,.5)', x + 1, row - t + 1, 1, t - 2);
      if (r() < 0.5) box(c, '#3a261b', x + k * 0.3, row - t - 3, k * 0.4, 3);
      x += k + 1 + r() * 4;
    }
  }
};
/** A house button for a window: four holes, one of them stopped with rag. */
const button: Pen = (c, w, h, r) => {
  const disc = (x: number, y: number, k: number, col: string) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, k, 0, 7);
    c.fill();
  };
  box(c, '#4a3b2c', 0, 0, w, h);
  disc(w / 2, h / 2, w * 0.49, '#8a7658');
  disc(w / 2, h / 2, w * 0.38, '#5c4a35');
  for (let i = 0; i < 4; i++) {
    const x = w / 2 + (i % 2 ? 1 : -1) * w * 0.15,
      y = h / 2 + (i < 2 ? -1 : 1) * w * 0.15;
    disc(x, y, w * 0.115, '#2e241c');
    disc(x, y, w * 0.095, i === 2 ? '#6d4636' : '#ffdf9e');
  }
  for (let i = 0; i < 40; i++) box(c, 'rgba(30,22,16,.3)', r() * w, r() * h, 2, 1);
};
function door(lit: boolean, round = false): Pen {
  return (c, w, h, r) => {
    box(c, '#251d17', 0, 0, w, h);
    const k = (w - 6) / 5;
    for (let i = 0; i < 5; i++) {
      box(c, shade([106, 85, 66], 0.8 + r() * 0.25), 3 + i * k, 3, k - 1, h - 3);
      for (let j = 0; j < 14; j++)
        box(c, r() < 0.6 ? 'rgba(28,18,12,.4)' : 'rgba(255,226,190,.14)', 3 + i * k + r() * (k - 2), r() * h, 1, 4 + r() * 16);
    }
    if (round) {
      c.fillStyle = '#251d17';
      for (let y = 0; y < w / 2; y++) {
        const x = w / 2 - Math.sqrt(Math.max(0, (w / 2 - 3) ** 2 - (w / 2 - y) ** 2));
        c.fillRect(0, y, x | 0, 1);
        c.fillRect((w - x) | 0, y, w, 1);
      }
    }
    for (const y of [0.34, 0.8]) {
      box(c, '#1d1a18', 3, h * y, w * 0.74, 4);
      box(c, '#5d5348', 3, h * y, w * 0.74, 1);
      for (let x = 6; x < w * 0.7; x += 8) box(c, '#8a7a62', x, h * y + 1, 1, 1);
    }
    if (lit) {
      box(c, '#251d17', w * 0.27, h * 0.12, w * 0.46, w * 0.5);
      box(c, '#ffd58c', w * 0.27 + 2, h * 0.12 + 2, w * 0.46 - 4, w * 0.5 - 4);
      box(c, '#251d17', w * 0.5 - 1, h * 0.12, 2, w * 0.5);
      box(c, '#251d17', w * 0.27, h * 0.12 + w * 0.24, w * 0.46, 2);
    }
    box(c, '#c0a05c', w * 0.82, h * 0.54, 3, 5);
    for (let y = 0; y < 14; y++) box(c, `rgba(20,14,10,${0.5 - y * 0.035})`, 3, h - 1 - y, w - 6, 1);
  };
}
const louvre: Pen = (c, w, h, r) => {
  box(c, '#77756c', 0, 0, w, h);
  for (let y = 4; y < h - 4; y += 4) {
    box(c, shade([186, 182, 166], 0.85 + r() * 0.3), 3, y, w - 6, 2);
    box(c, '#45443e', 3, y + 2, w - 6, 1);
  }
  for (let i = 0; i < 9; i++) box(c, 'rgba(120,96,66,.7)', r() * w, r() * h, 2, 3);
  box(c, '#45443e', 0, h / 2 - 1, w, 3);
};

/* ---------- signs, banners, paper ---------- */
const board =
  (word: string, ink: string, ground: Tone, mark?: Pen): Pen =>
  (c, w, h, r) => {
    box(c, '#2a2018', 0, 0, w, h);
    for (let y = 2; y < h - 2; y++) box(c, shade(ground, 0.86 + r() * 0.2), 2, y, w - 4, 1);
    box(c, ink, 4, 4, w - 8, 1);
    box(c, ink, 4, h - 5, w - 8, 1);
    const s = 2,
      room = mark ? h - 4 : 0;
    stitched(c, word, room + (w - room - word.length * 5 * s) / 2, h / 2, s, ink);
    if (mark) {
      c.save();
      c.translate(6, 7);
      mark(c, h - 14, h - 14, r);
      c.restore();
    }
    for (let i = 0; i < 24; i++) box(c, 'rgba(36,26,18,.35)', r() * w, r() * h, 1 + r() * 4, 1);
  };
const bone = '#ead9ae';
/** One arm of the fingerpost, pointed at the far end. */
const arm =
  (ground: Tone, picture: (c: Ink) => void): Pen =>
  (c, w, h, r) => {
    for (let y = 0; y < h; y++) box(c, y < 1 || y > h - 2 ? '#2a2018' : shade(ground, 0.86 + r() * 0.2), 0, y, w, 1);
    picture(c);
    for (let i = 0; i < 7; i++) box(c, bone, 78 + i * 2, 4 + i, 2, h - 8 - i * 2);
  };
const kettleMark: Pen = (c, w, h) => {
  box(c, bone, w * 0.2, h * 0.4, w * 0.55, h * 0.55);
  box(c, bone, w * 0.34, h * 0.22, w * 0.28, 2);
  box(c, bone, w * 0.75, h * 0.46, w * 0.25, 2);
  box(c, bone, w * 0.42, h * 0.02, 2, 2);
};
const lensMark: Pen = (c, w, h) => {
  c.strokeStyle = bone;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(w / 2, h / 2, w * 0.42, 0, 7);
  c.stroke();
  box(c, bone, w * 0.42, h * 0.4, 3, 3);
};
const threeMark: Pen = (c, w, h) => {
  for (const x of [0, 0.36, 0.72]) {
    box(c, bone, w * x, h * 0.25, 4, 6);
    box(c, bone, w * x, h * 0.25 + 7, 1, 3);
    box(c, bone, w * x + 3, h * 0.25 + 7, 1, 3);
  }
};
/** Woven banner: a figure built out of steps, as cloth has to. */
const banner =
  (ground: string, ink: string, rows: string[]): Pen =>
  (c, w, h, r) => {
    box(c, ground, 0, 0, w, h);
    for (let y = 0; y < h; y += 2)
      for (let x = (y / 2) % 2; x < w; x += 2) box(c, r() < 0.5 ? 'rgba(0,0,0,.13)' : 'rgba(255,240,210,.07)', x, y, 1, 1);
    box(c, ink, 3, 2, 1, h - 4);
    box(c, ink, w - 4, 2, 1, h - 4);
    const k = Math.floor((w - 12) / 7),
      x0 = ((w - k * 7) / 2) | 0;
    rows.forEach((row, j) => [...row].forEach((q, i) => q === '#' && box(c, ink, x0 + i * k, 12 + j * k, k, k)));
    stitched(c, 'selva', x0 + 1, 24 + rows.length * k, 1, ink);
    for (let i = 0; i < 12; i++) box(c, 'rgba(30,22,14,.18)', r() * w, h * 0.6 + r() * h * 0.4, 2, 6 + r() * 14);
  };
const bellRows = ['...#...', '..###..', '..###..', '.#####.', '.#####.', '#######', '...#...'];
const eyeRows = ['...#...', '...#...', '..#.#..', '.#...#.', '.#.#.#.', '.#...#.', '..#.#..', '...#...', '...#...'];
const nibRows = ['.#...#.', '.##.##.', '#######', '#.###.#', '#######', '.#####.', '..#.#..', '.##.##.'];
const combRows = ['#######', '#.#.#.#', '#.#.#.#', '#.#.#.#', '#.#...#', '#.#.#.#', '#######'];

const shelf: Pen = (c, w, h, r) => {
  box(c, '#1c1510', 0, 0, w, h);
  const books: Tone[] = [
    [118, 86, 58],
    [92, 60, 44],
    [140, 122, 90],
    [70, 82, 70],
  ];
  for (let j = 0; j < 4; j++) {
    const y = ((j + 1) * h) / 4 - 3;
    box(c, '#6a5138', 0, y, w, 3);
    box(c, '#8a6c4a', 0, y, w, 1);
    for (let x = 2; x < w - 5; ) {
      const book = r() < 0.6,
        k = book ? 2 + r() * 3 : 5 + r() * 5,
        t = book ? 9 + r() * 7 : 6 + r() * 6;
      box(c, shade(book ? books[(r() * 4) | 0] : [150, 122, 84], 0.7 + r() * 0.5), x, y - t, k, t);
      box(c, 'rgba(255,235,200,.25)', x, y - t, 1, t);
      if (!book) box(c, '#3a2c20', x + 1, y - t - 2, k - 2, 2);
      x += k + (r() < 0.25 ? 4 : 1);
    }
  }
};
const rug =
  (a: string, b: string, ink: string): Pen =>
  (c, w, h, r) => {
    box(c, a, 0, 0, w, h);
    box(c, ink, 3, 3, w - 6, h - 6);
    box(c, b, 5, 5, w - 10, h - 10);
    for (let y = 8; y < h - 10; y += 10)
      for (let x = 8; x < w - 8; x += 10)
        for (let k = 0; k < 4; k++) {
          const q = (x + y) % 20 ? a : ink;
          box(c, q, x + 3 - k, y + k, 1 + k * 2, 1);
          box(c, q, x + k, y + 4 + k, 7 - k * 2, 1);
        }
    for (let i = 0; i < 260; i++) box(c, r() < 0.5 ? 'rgba(20,14,10,.3)' : 'rgba(255,240,214,.12)', r() * w, r() * h, 1, 2);
  };
/** What the great lens shows: the heddle, upside down and sharper than it is. */
const inverted: Pen = (c, w, h) => {
  for (let y = 0; y < h; y++) box(c, shade([214, 200, 166], 1 - (y / h) * 0.24), 0, y, w, 1);
  c.strokeStyle = '#f7edcf';
  for (const [x, s] of [
    [0.5, 1],
    [0.18, 0.7],
    [0.82, 0.8],
  ]) {
    c.lineWidth = 3 * s;
    c.beginPath();
    c.moveTo(w * x, 0);
    c.lineTo(w * x, h * 0.3);
    c.moveTo(w * x, h * 0.3 + 30 * s);
    c.lineTo(w * x, h);
    c.stroke();
    c.beginPath();
    c.ellipse(w * x, h * 0.3 + 15 * s, 7 * s, 15 * s, 0, 0, 7);
    c.stroke();
  }
};
const crateFace: Pen = (c, w, h, r) => {
  for (let i = 0; i < 4; i++) {
    box(c, shade([136, 110, 80], 0.8 + r() * 0.3), 0, (i * h) / 4, w, h / 4);
    box(c, '#3a2b1e', 0, ((i + 1) * h) / 4 - 1, w, 1);
  }
  for (const x of [0, w - 5]) {
    box(c, '#8f7452', x, 0, 5, h);
    box(c, '#3a2b1e', x ? x - 1 : 5, 0, 1, h);
  }
  stitched(c, 'fr', w / 2 - 5, h / 2, 1, '#3a2b1e');
};
/** Counted in stitches: one stroke each, the fifth across the rest. */
const number =
  (n: number): Pen =>
  (c, w, h) => {
    box(c, '#3a2e22', 0, 0, w, h);
    box(c, '#cdbb90', 2, 2, w - 4, h - 4);
    for (let i = 0; i < Math.min(4, n); i++) box(c, '#4a2d20', 5 + i * 4, 5, 2, h - 10);
    if (n > 4) for (let k = 0; k < 16; k++) box(c, '#8a3a26', 4 + k, 17 - k * 0.7, 1, 2);
  };
/** Ledger page pinned up: rows of marks and one drawing nobody has explained. */
const paper: Pen = (c, w, h, r) => {
  box(c, '#cdbd98', 0, 0, w, h);
  for (let y = 5; y < h * 0.45; y += 4) for (let x = 3; x < w - 5; x += 2 + r() * 3) box(c, '#584534', x, y, 1 + r() * 2, 1);
  c.strokeStyle = '#584534';
  c.beginPath();
  c.arc(w / 2, h * 0.7, w * 0.22, 0, 7);
  c.moveTo(w / 2, h * 0.5);
  c.lineTo(w / 2, h * 0.92);
  c.stroke();
  box(c, '#8a3a26', w / 2 - 1, 1, 3, 3);
};
const thimble: Pen = (c, w, h, r) => {
  box(c, '#8b9a88', 0, 0, w, h);
  for (let y = 0; y < h; y += 8)
    for (let x = 0; x < w; x += 8) {
      const at = (x + ((y / 8) % 2 ? 4 : 0)) % w;
      box(c, '#5f6f62', at, y + 2, 4, 4);
      box(c, '#48564c', at, y + 2, 4, 1);
      box(c, '#b4bfa8', at, y + 6, 4, 1);
    }
  for (let i = 0; i < 26; i++) box(
    c, r() < 0.6 ? 'rgba(66,92,80,.45)' : 'rgba(160,120,70,.3)', r() * w, r() * h, 1 + r() * 2, 6 + r() * 14
  );
};

/* ---------- painted on walls ---------- */
/** A fresh coat, for a picture to go on. */
const lime = () => rgb(226, 220, 208);
/** A picture painted straight on the wall a good while ago: the wall has started to come through again, more so towards the foot. */
const flaked =
  (draw: Pen): Pen =>
  (c, w, h, r) => {
    box(c, lime(), 0, 0, w, h);
    draw(c, w, h, r);
    // A line round it, as round anything one has taken trouble over.
    for (const [x, y, k, t] of [[3, 3, w - 6, 2], [3, h - 5, w - 6, 2], [3, 3, 2, h - 6], [w - 5, 3, 2, h - 6]]) box(c, '#8f4a42', x, y, k, t);
    for (let i = 0; i < (w * h) / 55; i++) box(c, lime(), r() * w, h * Math.sqrt(r()), 1 + r() * 4, 1 + r() * 3);
  };
const disc = (c: Ink, col: string, x: number, y: number, a: number, b = a) => {
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(x, y, a, b, 0, 0, 7);
  c.fill();
};
/** The kettle, as big as a cart, with its steam going the way one should. */
const bigKettle: Pen = (c, w, h) => {
  const red = '#b8412f',
    pale = '#f2dfb4';
  c.lineWidth = 7;
  c.strokeStyle = red;
  c.beginPath();
  c.arc(w * 0.36, h * 0.44, w * 0.2, Math.PI * 1.05, Math.PI * 1.95);
  c.stroke();
  c.beginPath();
  c.moveTo(w * 0.52, h * 0.72);
  c.quadraticCurveTo(w * 0.68, h * 0.66, w * 0.7, h * 0.46);
  c.stroke();
  disc(c, red, w * 0.36, h * 0.7, w * 0.25, h * 0.22);
  box(c, red, w * 0.2, h * 0.86, w * 0.32, h * 0.08);
  disc(c, red, w * 0.36, h * 0.44, 5);
  c.lineWidth = 3;
  c.strokeStyle = pale;
  c.beginPath();
  c.ellipse(w * 0.36, h * 0.53, w * 0.15, 4, 0, 0, 7);
  c.stroke();
  for (let i = 0; i < 5; i++) disc(c, pale, w * (0.2 + i * 0.08), h * 0.72 + (i % 2) * 6, 4);
  // Steam: three curls, one after another, to the right.
  c.strokeStyle = pale;
  c.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.arc(w * (0.72 + i * 0.085), h * (0.32 - i * 0.05), 8 + i * 2, Math.PI, Math.PI * 2.3);
    c.stroke();
  }
};
/** Tulips, or perhaps thistles, in a row: what people paint under a window. */
const flowers: Pen = (c, w, h) => {
  for (let i = 0; i < 6; i++) {
    const x = (i + 0.5) * (w / 6);
    box(c, '#6f8a5e', x - 1, h * 0.4, 3, h * 0.6);
    disc(c, '#6f8a5e', x - 6, h * 0.72, 6, 3);
    disc(c, '#6f8a5e', x + 7, h * 0.8, 6, 3);
    disc(c, i % 2 ? '#d08a4a' : '#8f6a92', x, h * 0.28, 8, 8);
    for (const s of [-6, 0, 6]) disc(c, i % 2 ? '#d08a4a' : '#8f6a92', x + s, h * 0.14, 3, 6);
  }
};
/** A needle and its thread, going along. */
const needle: Pen = (c, w, h) => {
  c.strokeStyle = '#8a7ba6';
  c.lineWidth = 4;
  c.beginPath();
  for (let x = 0; x <= w * 0.62; x += 4) c.lineTo(x, h * 0.5 + Math.sin(x * 0.09) * h * 0.26);
  c.stroke();
  for (let x = 0; x < w * 0.5; x++) box(c, '#e8dcc0', w * 0.5 + x, h * 0.5 + 3 - (x / w) * h * 0.5, 1, 5 - (x / w) * 8);
};
const W = 512,
  H = 384;
const cells: Record<string, [Rect, Pen]> = {
  lit: [[0, 0, 40, 56], pane(true)],
  home: [[42, 0, 40, 56], pane(true, curtains)],
  reader: [[84, 0, 40, 56], pane(true, lodger)],
  dark: [[126, 0, 40, 56], pane(false)],
  shop: [[168, 0, 104, 56], pane(true, goods)],
  button: [[274, 0, 56, 56], button],
  shutter: [[332, 0, 20, 56], louvre],
  crate: [[354, 0, 36, 36], crateFace],
  lens: [[392, 0, 64, 64], inverted],
  thimble: [[458, 0, 48, 64], thimble],
  door: [[0, 58, 56, 104], door(false)],
  doorlit: [[58, 58, 56, 104], door(true)],
  doorround: [[116, 58, 56, 104], door(false, true)],
  bell: [[174, 58, 40, 104], banner('#5d4a34', '#d8c79c', bellRows)],
  eye: [[216, 58, 40, 104], banner('#3f4f42', '#cbbd92', eyeRows)],
  nib: [[258, 58, 40, 104], banner('#6e3f2e', '#dcc89a', nibRows)],
  comb: [[300, 58, 40, 104], banner('#4a4238', '#c9b588', combRows)],
  shelf: [[342, 66, 80, 88], shelf],
  paper: [[424, 66, 30, 40], paper],
  n1: [[456, 66, 24, 24], number(1)],
  n2: [[482, 66, 24, 24], number(2)],
  n3: [[456, 92, 24, 24], number(3)],
  n4: [[482, 92, 24, 24], number(4)],
  n5: [[456, 118, 24, 24], number(5)],
  rugred: [[0, 164, 72, 92], rug('#74291f', '#8f4a35', '#32181a')],
  ruggreen: [[74, 164, 72, 92], rug('#2f6350', '#8a9a62', '#1c2f28')],
  mkettle: [[0, 257, 160, 126], flaked((c, w, h, r) => (c.translate(8, 6), bigKettle(c, w - 18, h - 14, r), c.translate(-8, -6)))],
  mflowers: [[162, 257, 160, 56], flaked(flowers)],
  mneedle: [[162, 316, 200, 60], flaked(needle)],
  town: [[148, 164, 140, 30], board('selvage', '#e6d6ac', [82, 62, 44])],
  stove: [[148, 196, 104, 28], board('oakum', bone, [98, 52, 38], kettleMark)],
  lenses: [[148, 226, 104, 28], board('tace', bone, [50, 74, 66], lensMark)],
  three: [[290, 164, 104, 28], board('three', bone, [92, 72, 44], threeMark)],
  gate: [[290, 194, 104, 28], board('sampler', '#d8cbb0', [70, 62, 72])],
  shaft: [[290, 224, 104, 28], board('no', '#cfe0b4', [44, 58, 42])],
  // The fingerpost: a picture on each arm, since not everybody who comes to town can read it.
  toCreel: [[396, 164, 104, 22], arm([92, 66, 40], (c) => [0, 1, 2].forEach((i) => (box(c, bone, 26 + i * 14, 4, 10, 2), box(c, bone, 28 + i * 14, 6, 6, 9), box(c, bone, 26 + i * 14, 15, 10, 2))))],
  toWorks: [[396, 187, 104, 22], arm([104, 48, 36], (c) => [[28, 5], [40, 8], [52, 3]].forEach(([x, y]) => (box(c, bone, x, y, 5, 17 - y), box(c, bone, x + 6, y, 5, 1))))],
  toMoth: [[396, 210, 104, 22], arm([54, 62, 74], (c) => (box(c, bone, 45, 3, 2, 4), box(c, bone, 41, 7, 10, 8), box(c, '#e9b44c', 44, 9, 4, 4), box(c, bone, 30, 15, 32, 1), box(c, bone, 30, 9, 1, 6), box(c, bone, 61, 9, 1, 6)))],
  // And one blue one, for what is under the boards: a line, let down through a floor.
  toBelow: [[396, 256, 104, 22], arm([34, 84, 142], (c) => (box(c, bone, 18, 9, 18, 3), box(c, bone, 52, 9, 18, 3), box(c, bone, 43, 1, 2, 14), box(c, bone, 40, 14, 8, 2), box(c, bone, 41, 16, 6, 3)))],
  toDowns: [[396, 233, 104, 22], arm([66, 82, 50], (c) => [0, 1, 2].forEach((k) => { for (let x = 0; x < 48; x++) box(c, bone, 22 + x, 8 + k * 4 - Math.round(Math.sin(((x + k * 9) / 48) * Math.PI) * 4), 1, 1); }))],
};

/** What is painted on walls, and how wide each is for its height. */
export const muralShape = (name: string) => cells[name][0][2] / cells[name][0][3];

/* ---------- cut-outs ---------- */
const linen: Tone = [214, 200, 168],
  slate: Tone = [120, 112, 104];
/** Hanging cloth: soft upright folds. */
const drape = (c: Ink, r: () => number, base: Tone, x: number, y: number, w: number, h: number) => {
  for (let i = 0; i < w; i++) box(c, shade(base, 0.78 + 0.2 * Math.sin(i * 0.55 + r() * 0.8) + r() * 0.06), x + i, y, 1, h);
};
/** Sleeves hang straight down: shirts are pegged by the shoulders here. */
const shirt =
  (col: Tone): Pen =>
  (c, w, h, r) => {
    drape(c, r, col, w * 0.25, 2, w * 0.5, h * 0.84);
    drape(c, r, col, w * 0.05, 3, w * 0.17, h * 0.62);
    drape(c, r, col, w * 0.78, 3, w * 0.17, h * 0.7);
    drape(c, r, col, w * 0.1, 2, w * 0.8, h * 0.16);
    c.clearRect(w * 0.42, 0, w * 0.16, 4);
    for (let y = 10; y < h * 0.7; y += 7) box(c, 'rgba(60,44,30,.8)', w * 0.5, y, 2, 2);
  };
const washing =
  (col: Tone, stripe?: string): Pen =>
  (c, w, h, r) => {
    drape(c, r, col, 1, 2, w - 2, h - 6);
    for (let x = 1; x < w - 1; x++) c.clearRect(x, h - 4 - Math.round(2 + 2 * Math.sin(x * 0.3)), 1, 9);
    if (stripe) for (const y of [0.12, 0.17, 0.72, 0.77]) box(c, stripe, 1, h * y, w - 2, 2);
  };
const stockings: Pen = (c, w, h) => {
  for (const [x, l] of [
    [0.2, 0.92],
    [0.56, 0.8],
  ])
    for (let y = 2; y < h * l; y++)
      box(c, ((y / 4) | 0) % 2 ? '#c9b994' : '#6d3d2e', w * x, y, y > h * l - 7 ? w * 0.34 : w * 0.18, 1);
};
const combis: Pen = (c, w, h, r) => {
  drape(c, r, slate, w * 0.2, 2, w * 0.6, h * 0.5);
  drape(c, r, slate, w * 0.2, h * 0.48, w * 0.24, h * 0.48);
  drape(c, r, slate, w * 0.54, h * 0.48, w * 0.26, h * 0.42);
  box(c, '#cdbb90', w * 0.34, h * 0.2, w * 0.3, 7);
};
const bunting: Pen = (c, w, h) => {
  box(c, '#4a3c2c', 0, 1, w, 1);
  const cols = ['#8a4a36', '#c2ae7e', '#56675a', '#a08a5e'];
  for (let i = 0; i < 6; i++)
    for (let y = 0; y < h - 4; y++) {
      const k = (1 - y / (h - 4)) * (w / 6 - 3);
      box(c, cols[i % 4], (i + 0.5) * (w / 6) - k / 2, 2 + y, k, 1);
    }
};
const papers: Pen = (c, w, h, r) => {
  box(c, '#8a7a5c', 0, 1, w, 1);
  for (let i = 0; i < 9; i++) {
    const x = 2 + i * (w / 9) + r() * 3,
      t = 9 + r() * (h - 14),
      k = 7 + r() * 4;
    box(c, i % 4 === 1 ? '#a99a74' : '#d8caa4', x, 3, k, t);
    box(c, '#4a3828', x + k / 2, 1, 1, 3);
    for (let y = 6; y < t; y += 3) box(c, 'rgba(70,52,38,.75)', x + 1, y, k - 2 - r() * 3, 1);
  }
};
const drip: Pen = (c, w, h, r) => {
  for (let x = 0; x < w; x += 1 + ((r() * 3) | 0)) {
    const t = h * (0.2 + r() * r() * 0.8);
    for (let y = 0; y < t; y++)
      box(
        c, shade([104, 106, 72], 0.6 + 0.4 * (y / h) + r() * 0.15), x + (y > t * 0.5 && r() < 0.3 ? 1 : 0), y,
        r() < 0.35 ? 3 : 1, 1
      );
  }
};
const strands: Pen = (c, w, h, r) => {
  for (let x = 1; x < w; x += 2 + ((r() * 4) | 0)) box(
    c, shade([200, 186, 156], 0.75 + r() * 0.3), x, 0, 1, h * (0.35 + r() * 0.65)
  );
};
const chain: Pen = (c, _w, h) => {
  for (let y = 0; y < h; y += 8) {
    box(c, '#5c5040', 2, y, 4, 1);
    box(c, '#5c5040', 1, y + 1, 2, 4);
    box(c, '#8a7a60', 5, y + 1, 2, 4);
    box(c, '#5c5040', 2, y + 5, 4, 1);
    box(c, '#786850', 3, y + 5, 2, 3);
  }
};
const ladder: Pen = (c, w, h) => {
  box(c, '#8d7b58', 2, 0, 3, h);
  box(c, '#8d7b58', w - 5, 0, 3, h);
  for (let y = 5; y < h; y += 13) {
    box(c, '#8f7452', 0, y, w, 4);
    box(c, '#4a3828', 0, y + 3, w, 1);
  }
};
const cuts: Record<string, [Rect, Pen]> = {
  shirt: [[0, 0, 44, 52], shirt(linen)],
  rustshirt: [[46, 0, 44, 52], shirt([150, 84, 60])],
  sheet: [[92, 0, 72, 60], washing(linen, '#8a5a40')],
  greensheet: [[166, 0, 60, 60], washing([104, 118, 94])],
  socks: [[228, 0, 28, 44], stockings],
  combis: [[0, 62, 36, 62], combis],
  bunting: [[38, 62, 96, 22], bunting],
  papers: [[38, 88, 112, 36], papers],
  drip: [[152, 62, 60, 62], drip],
  strands: [[0, 126, 64, 128], strands],
  ladder: [[214, 62, 26, 128], ladder],
  chain: [[244, 48, 8, 128], chain],
  towel: [[68, 126, 30, 48], washing([176, 160, 128], '#56675a')],
  apron: [[100, 126, 40, 50], washing([128, 74, 54])],
};

const corners = (r: Rect, w: number, h: number): UV => {
  const u0 = (r[0] + 0.05) / w,
    u1 = (r[0] + r[2] - 0.05) / w,
    v0 = 1 - (r[1] + r[3] - 0.05) / h,
    v1 = 1 - (r[1] + 0.05) / h;
  return [
    [u0, v0],
    [u1, v0],
    [u1, v1],
    [u0, v1],
  ];
};
/** Corner UVs of a picture in the opaque atlas. */
export const cell = (name: string) => corners(cells[name][0], W, H);
/** Corner UVs of a picture in the cut-out atlas, and its shape (width / height). */
export const cut = (name: string) => corners(cuts[name][0], 256, 256);
export const shape = (name: string) => cuts[name][0][2] / cuts[name][0][3];

function atlas(w: number, h: number, all: Record<string, [Rect, Pen]>, grit: number) {
  return sheet(w, h, (c, r) => {
    for (const [[x, y, k, t], draw] of Object.values(all)) {
      c.save();
      c.translate(x, y);
      c.beginPath();
      c.rect(0, 0, k, t);
      c.clip();
      draw(c, k, t, r);
      c.restore();
    }
    weather(c, grit, 17);
  });
}
export function paintSelvage() {
  recipe('sv-town', () => atlas(W, H, cells, 26));
  recipe('sv-cut', () => atlas(256, 256, cuts, 30));
  cutouts.add('sv-cut');
  /** Limewash, a coat a year: soft clouds, and the strokes of a wide brush. Quiet, for walls one walks along. */
  recipe('sv-wash', () =>
    sheet(128, 128, (c, r) => {
      for (let y = 0; y < 128; y += 2)
        for (let x = 0; x < 128; x += 2) {
          const v = 218 + field(x / 128, y / 128, 3, 3) * 18 - 9 + field(x / 128, y / 128, 5, 20, 7) * 12 - 6 + r() * 4;
          box(c, rgb(v, v * 0.985, v * 0.96), x, y, 2, 2);
        }
      for (let i = 0; i < 46; i++) box(c, r() < 0.5 ? 'rgba(255,250,238,.10)' : 'rgba(92,70,84,.07)', r() * 128, r() * 128, 2 + r() * 3, 10 + r() * 26);
      weather(c, 10, 47);
    }),
  );
  /** Setts laid in fans, as if the street had been knitted. One street wide: down the middle, feet have rubbed them flat. */
  recipe('sv-setts', () =>
    sheet(256, 128, (c, r) => {
      const worn = (x: number) => Math.exp(-(((x - 128) / 42) ** 2)),
        joint = (x: number) => 128 + worn(x) * 32;
      for (let x = 0; x < 256; x += 4) box(c, shade([joint(x), joint(x) * 0.95, joint(x) * 0.87], 1), x, 0, 4, 128);
      for (let j = -1; j < 9; j++)
        for (let i = 0; i < 24; i++) {
          const x = i * 10.67 + (((j % 2) + 2) % 2) * 5.3,
            y = j * 16 + Math.abs((i % 6) - 3) * 4.2,
            flat = 1 - worn(x + 5) * 0.88,
            v = 166 + ((r() - 0.5) * 34 + field(x / 128, 0, 6, 1) * 10) * flat + (1 - flat) * 8;
          for (const o of [-128, 0]) {
            box(c, shade([v, v * 0.97, v * 0.9], 1), x, y + o, 9, 13);
            box(c, shade([v + 12 * flat, v * 0.97 + 11 * flat, v * 0.9 + 8 * flat], 1), x, y + o, 9, 2);
            box(c, shade([v - 26 * flat, v * 0.97 - 26 * flat, v * 0.9 - 26 * flat], 1), x, y + 11 + o, 9, 2);
          }
        }
      weather(c, 40, 91);
    }),
  );
  /** Thread wound on the great bobbin: tight rows with a few crossed. */
  recipe('sv-wound', () =>
    sheet(64, 64, (c, r) => {
      for (let y = 0; y < 64; y += 4) {
        const v = 140 + r() * 60;
        box(c, rgb(v, v * 0.92, v * 0.76), 0, y, 64, 3);
        box(c, rgb(v + 26, v * 0.92 + 24, v * 0.76 + 18), 0, y, 64, 1);
        box(c, '#423628', 0, y + 3, 64, 1);
      }
      for (let k = 0; k < 3; k++)
        for (let x = 0; x < 64; x++) box(c, k % 2 ? '#d8c69c' : '#7d6a4c', x, (x * 0.4 + k * 23 + r()) % 64, 1, 2);
      weather(c, 40, 33);
    }),
  );
}
