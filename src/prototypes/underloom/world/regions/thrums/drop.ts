/**
 * The Long Drop: the inside of a reel. One green thread has been wound round this shaft from the bottom to the top, nobody knows by whom or for how
 * long, and it is pale where the day comes in and nearly black where the water is. Down the middle hangs a string of lamps: somebody wanted to know
 * how deep it is, and let down one after another, and the last of them stands in the water, still lit. Two ways lead out, each in its own light: the
 * Landing's green door, and the drain at the bottom, which is warm.
 */
import { cage, skeins } from './soundings';
import { flat, silhouettes } from './air';
import { runCloth } from './cloth';
import { blend } from './dress';
import { c, fold, k, marks, onWall, well, type Coat, type Mason, type P, type ShapeKit } from './bits';

/** Half the shaft, the round of its corners, one turn of the thread, and where wool stops and wet stone begins. */
const W = 17.4,
  Q = 7,
  TURN = 2.9,
  WET = 21.6,
  /** Where the string of lamps hangs. */
  X = 5,
  Z = 2;
const board: Coat = { tex: 'plank', tint: 0xfff0c4, solid: 'wood', cell: 3, glow: 0.5 },
  wood: Coat = { tex: 'plank', tint: 0x78a884, solid: false, cell: 99, glow: 0.12 },
  pale: Coat = { tex: 'twist', tint: 0xf0f0b8, solid: false, cell: 99, glow: 0.4 };

/** How the thread looks, by height. It is the light that goes, not the colour. */
const TONE: [number, number][] = [[0, 0x122447], [10, 0x193750], [22, 0x165768], [36, 0x398070], [52, 0x81bf79], [70, 0xc0e08c], [88, 0xf0f4b4]];
const tone = (y: number) => {
  const i = Math.max(1, TONE.findIndex(([h]) => h >= y)),
    [[a, p], [b, q]] = [TONE[i - 1], TONE[i]];
  return blend(p, q, Math.min(1, Math.max(0, (y - a) / (b - a))));
};

interface Spot {
  x: number;
  z: number;
  /** Into the room. */
  nx: number;
  nz: number;
  /** Metres from the start. */
  s: number;
}
/** What is open in the winding: along a wall as seen from inside, and up. `torn`: its edge is ragged, and the sun comes in. */
interface Hole {
  side: 'n' | 's' | 'e' | 'w';
  a: number;
  b: number;
  lo: number;
  hi: number;
  torn?: boolean;
}
const SUNNY: Hole[] = [
  { side: 's', a: 2, b: 12, lo: 60, hi: 78, torn: true },
  { side: 'w', a: -9, b: 1, lo: 27, hi: 41, torn: true },
];
const SIDES = ['n', 'e', 's', 'w'] as const,
  /** From a wall's own measure (left to right from inside, and off it) to the room's. */
  put = (side: Hole['side'], x: number, out: number): [number, number, number, number] => (side === 'n' ? [x, -W + out, 0, 1] : side === 'e' ? [W - out, x, -1, 0] : side === 's' ? [-x, W - out, 0, -1] : [-W + out, -x, 1, 0]);

/** Once round the shaft, left to right as one stands in it, with a corner of the line at every edge of every hole. */
function round(holes: Hole[]): Spot[] {
  const list: Spot[] = [],
    F = W - Q;
  for (const side of SIDES) {
    const cuts = new Set<number>([-F, F]);
    for (let i = 1; i < 7; i++) cuts.add(-F + (i * 2 * F) / 7);
    for (const h of holes) if (h.side === side) for (const v of [h.a, h.b, ...(h.torn ? [c.mix(h.a, h.b, 0.33), c.mix(h.a, h.b, 0.67)] : [])]) if (Math.abs(v) < F) cuts.add(v);
    const flatPart = [...cuts].sort((a, b) => a - b).filter((v, i, all) => !i || v - all[i - 1] > 0.02);
    for (const v of flatPart) {
      const [x, z, nx, nz] = put(side, v, 0);
      list.push({ x, z, nx, nz, s: 0 });
    }
    // And round the corner to the next.
    for (let i = 1; i < 5; i++) {
      const t = (i / 5) * (Math.PI / 2),
        [x, z] = put(side, F + Math.sin(t) * Q, Q - Math.cos(t) * Q),
        [, , ax, az] = put(side, 0, 0),
        [, , bx, bz] = put(SIDES[(SIDES.indexOf(side) + 1) % 4], 0, 0);
      list.push({ x, z, nx: ax * Math.cos(t) + bx * Math.sin(t), nz: az * Math.cos(t) + bz * Math.sin(t), s: 0 });
    }
  }
  list.push({ ...list[0] });
  for (let i = 1; i < list.length; i++) list[i].s = list[i - 1].s + Math.hypot(list[i].x - list[i - 1].x, list[i].z - list[i - 1].z);
  return list;
}
const on = (q: Spot, out: number, y: number): P => [q.x + q.nx * out, y, q.z + q.nz * out];

/** The winding. */
function wound(m: Mason, r: ShapeKit) {
  const rnd = c.chance(m, 3, 1, 4, 1),
    doors: Hole[] = [];
  for (const side of SIDES) onWall(r, m, side, (_, list) => void list.forEach((d) => doors.push({ side, a: d.x - d.w / 2 - 0.3, b: d.x + d.w / 2 + 0.3, lo: d.y - 0.3, hi: d.y + d.h + 0.3 })));
  const holes = [...doors, ...SUNNY],
    line = round(holes),
    all = line[line.length - 1].s,
    /** The holes a stretch of the line crosses, with how far each has frayed there. */
    open = line.slice(1).map((q, i) => {
      const p = line[i],
        [x, z] = [(p.x + q.x) / 2, (p.z + q.z) / 2];
      return holes.filter((h) => {
        const [, , nx, nz] = put(h.side, 0, 0),
          along = h.side === 'n' ? x : h.side === 'e' ? z : h.side === 's' ? -x : -z;
        return (p.nx + q.nx) * nx + (p.nz + q.nz) * nz > 1.9 && along > h.a && along < h.b;
      }).map((h): [number, number] => (h.torn ? [h.lo + rnd() * 1.6, h.hi - rnd() * 2.2] : [h.lo, h.hi]));
    });
  const rows = Math.ceil(88 / TURN),
    /** Its round: [height, out of the wall] of one turn. */
    shape: [number, number][] = [[0, 0.04], [0.2, 0.3], [0.74, 0.36], [1, 0.04]];
  for (let j = -1; j < rows; j++)
    for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]],
        base = (o: Spot) => (j + o.s / all) * TURN,
        mid = base(p) + TURN / 2,
        wet = mid < WET,
        k1 = 0.92 + (((j * 7) % 5) + 5) % 5 * 0.035;
      for (let u = 0; u < 3; u++) {
        const [[h0, o0], [h1, o1]] = [shape[u], shape[u + 1]];
        let parts: [number, number][] = [[Math.max(0, h0 * TURN + mid - TURN / 2), Math.min(87, h1 * TURN + mid - TURN / 2)]];
        for (const [lo, hi] of open[i - 1]) parts = parts.flatMap(([a, b]): [number, number][] => (lo >= b || hi <= a ? [[a, b]] : [[a, Math.min(b, lo)], [Math.max(a, hi), b]]));
        for (const [a, b] of parts) {
          if (b - a < 0.03) continue;
          const f = (y: number, o: Spot): P => {
              // Its own height along the thread, which climbs one turn in once round.
              const t = (y - (mid - TURN / 2)) / TURN,
                out = c.mix(o0, o1, Math.min(1, Math.max(0, (t - h0) / (h1 - h0))));
              return on(o, out, y + (y > 0.01 && y < 86.9 && !open[i - 1].length ? base(o) - base(p) : 0));
            },
            t = c.shade(tone((a + b) / 2), [0.48, 1.03, 0.91][u] * k1),
            v = (y: number) => (y - mid) / 2.2,
            s0 = p.s / 3;
          m.quad(f(a, p), f(a, q), f(b, q), f(b, p), wet ? { tex: 'quaystone', tint: blend(t, 0x90acde, 0.12), solid: false, cell: 99, glow: 0.28 } : { tex: 'roving', tint: t, solid: false, cell: 99, glow: 0.26 + mid * 0.004 }, [[v(a), s0], [v(a), q.s / 3], [v(b), q.s / 3], [v(b), s0]].map(([y, x]): [number, number] => (wet ? [x, y] : [y, x])));
        }
      }
    }
  // To touch, the corners are round as well, and along the flats one is stopped by the turns, which stand out from the wall behind.
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]];
    if (Math.abs(p.nx * p.nz) + Math.abs(q.nx * q.nz) > 0.001) {
      m.quad(on(p, 0.02, 0), on(q, 0.02, 0), on(q, 0.02, 87), on(p, 0.02, 87), { ...flat(0x1c4c40, 0.4), solid: 'cloth' });
      continue;
    }
    let parts: [number, number][] = [[0, 87]];
    for (const [lo, hi] of open[i - 1]) parts = parts.flatMap(([a, b]): [number, number][] => (lo >= b || hi <= a ? [[a, b]] : [[a, Math.min(b, lo)], [Math.max(a, hi), b]]));
    const [a, b] = [on(p, 0.15, 0), on(q, 0.15, 0)];
    for (const [lo, hi] of parts)
      if (hi - lo > 0.3) m.at((a[0] + b[0]) / 2, lo, (a[2] + b[2]) / 2, Math.atan2(a[2] - b[2], b[0] - a[0]), () => m.clip(0, 0, 0, Math.hypot(b[0] - a[0], b[2] - a[2]), hi - lo, 0.1, 'cloth'));
  }
  // Every dozen metres a pale one: whoever did this was counting.
  for (const y of [10.6, 22.8, 34.4, 57.4, 69.2, 81])
    for (let i = 1; i < line.length; i++) {
      if (open[i - 1].some(([lo, hi]) => y > lo - 0.4 && y < hi + 0.4)) continue;
      const [p, q] = [line[i - 1], line[i]];
      // Nor through the cloth that hangs between the two folds.
      if (y > 22 && y < 46 && p.nz > 0.9 && (p.x + q.x) / 2 < -8 && (p.x + q.x) / 2 > -11.2) continue;
      c.tube(m, [on(p, 0.51, y), on(q, 0.51, y)], 0.23, { ...pale, glow: 0.65, tint: blend(0xffdf87, tone(y), y < 40 ? 0.47 : 0.18) }, { n: 5, caps: false });
    }
  return line;
}

/** The two places where it has parted: the evening outside, flat behind the wall, and the loose ends. */
function windows(m: Mason, r: ShapeKit) {
  const hidden: Coat = { ...flat(0x1c4c40, 0.4), solid: 'cloth' };
  r.daylight();
  for (const s of ['n', 'e'] as const) r.wall(s, hidden, { reveal: { ...board, tint: 0x9cc8a0 } });
  const rnd = c.chance(m, 8, 2, 8);
  for (const { side, a, b, lo, hi } of SUNNY) {
    const [x0, x1, y0, y1] = [a - 0.6, b + 0.6, lo - 0.3, hi + 0.3];
    r.wall(side, hidden, { to: y0 });
    r.wall(side, hidden, { from: y1 });
    onWall(r, m, side, () => {
      m.quad([-18, y0, 0], [x0, y0, 0], [x0, y1, 0], [-18, y1, 0], hidden);
      m.quad([x1, y0, 0], [18, y0, 0], [18, y1, 0], [x1, y1, 0], hidden);
      for (let i = 0; i < 7; i++) {
        const [p, q] = [c.mix(y0 - 5, y1 + 5, i / 7), c.mix(y0 - 5, y1 + 5, (i + 1) / 7)];
        m.quad([x0 - 3, p, -0.4], [x1 + 3, p, -0.4], [x1 + 3, q, -0.4], [x0 - 3, q, -0.4], flat(blend(0xffc468, 0xffecb0, i / 6), 1));
      }
      m.clip((x0 + x1) / 2, y0, -0.3, x1 - x0, y1 - y0, 0.2, 'cloth');
      // Loose ends: out of both edges, and down from the top.
      for (let y = lo + 0.8; y < hi - 1; y += TURN)
        for (const [x, s] of [[a, 1], [b, -1]]) {
          const long = 1.4 + rnd() * 2;
          c.tube(m, c.spline([[x - s * 0.5, y, 0.2], [x + s * long * 0.6, y - 0.2, 0.3], [x + s * long, y - 0.8 - rnd(), 0.32], [x + s * (long + 0.2), y - 2.2 - rnd() * 2, 0.3]], 6), (t) => 0.42 * (1 - t) ** 0.6 + 0.04, { tex: 'roving', tint: c.shade(tone(y), 0.9), solid: false, cell: 99, glow: 0.4 }, { n: 6 });
        }
      c.strands(m, [a, hi - 1, 0.24], [b, hi - 1, 0.24], 7, { tint: blend(tone(hi), 0xfff0b0, 0.3), wide: 2 });
    });
    r.mark('sun', ...((): P => {
      const [x, z] = put(side, (a + b) / 2, 1.6);
      return [x, (lo + hi) / 2, z];
    })(), 5.4);
  }
  const far = silhouettes(m, r, 1, -0.37);
  far.line('s', [[1, 63], [6, 65], [13, 70]], 0.9, 0xe8d49c);
  far.line('w', [[-10, 36], [-4, 32], [2, 30.6]], 0.8, 0xecc88c);
  // Where they fall: across the shaft, on the wound thread, the low one just beside the Landing's door.
  m.lamp(14.6, 53, -9, 0xffe49c, 15, 5);
  m.lamp(2.6, 25, -14.2, 0xffd890, 14, 4.4);
}

/** Overhead the thread runs together to where it was let in, and there is the day. */
function crown(m: Mason, r: ShapeKit, line: Spot[]) {
  r.ceiling({ ...flat(0xd8e8a0, 0.6), solid: 'wood' }, { y: 87.3 });
  const row = (q: Spot, t: number): P => {
    const l = Math.hypot(q.x, q.z);
    return [c.mix((q.x / l) * 6.4, q.x, t), 86.4 - 4.4 * t - Math.sin(t * Math.PI) * 1.1, c.mix((q.z / l) * 6.4, q.z, t)];
  };
  for (let i = 1; i < line.length; i++)
    for (const [t0, t1] of [[0, 0.3], [0.3, 0.62], [0.62, 1]]) m.quad(row(line[i], t0), row(line[i - 1], t0), row(line[i - 1], t1), row(line[i], t1), { tex: 'roving', tint: c.shade(blend(0xfcfcd0, tone(82), t1), i % 2 ? 1 : 0.88), solid: false, cell: 99, glow: 0.7 }, [[0, t0 * 4], [0.6, t0 * 4], [0.6, t1 * 4], [0, t1 * 4]]);
  m.poly(Array.from({ length: 20 }, (_, i): P => [Math.sin((-i / 20) * Math.PI * 2) * 6.6, 86.5, Math.cos((-i / 20) * Math.PI * 2) * 6.6]), flat(0xfffce0, 1.15));
  c.tube(m, c.ring(0, 86.2, 0, 6.5, { n: 24 }), 0.4, pale, { n: 6, caps: false });
}

/** One lamp under another, as far as there was string, and then a little further. */
function string(m: Mason, r: ShapeKit) {
  m.bar([X, 0.4, Z], [X, 86.4, Z], 0.05, { ...pale, tint: 0xd8dca0 }, 4);
  const at = [78, 68.5, 59, 50, 41, 32, 23.4, 15, 7.4];
  at.forEach((y, i) => {
    c.turned(m, X, y - 0.5, Z, [[0, 0.12], [0.16, 0.42], [0.72, 0.46], [0.94, 0.24]], 8, { tex: 'plain', tint: 0xffe4a4, glow: 1.2, solid: false }, { caps: 'bottom' });
    c.turned(m, X, y + 0.4, Z, [[0, 0.72], [0.12, 0.62], [0.42, 0.16], [0.6, 0.08]], 8, { tex: 'plain', tint: 0x2c4c44, solid: false, cell: 99, glow: 0.1 }, { caps: 'bottom' });
    cage(m, X, y, Z);
    m.lamp(X, y, Z, 0xffd890, 21, i > 4 ? 3.6 : 2.4);
    r.halo(X, y, Z, 0xffdc94, i > 4 ? 6.5 : 5, 0.8, 0.05);
  });
  // The last one stands on the bottom, in the water to its waist.
  c.turned(m, X, 0.02, Z, [[0, 0.3], [0.1, 0.42], [0.72, 0.46], [0.94, 0.24]], 8, { tex: 'plain', tint: 0xffe4a4, glow: 1.2, solid: false }, { caps: false });
  c.turned(m, X, 0.92, Z, [[0, 0.72], [0.12, 0.62], [0.42, 0.16], [0.6, 0.08]], 8, { tex: 'plain', tint: 0x2c4c44, solid: false, cell: 99, glow: 0.1 }, { caps: 'bottom' });
  cage(m, X, 0.52, Z);
  m.clip(X, 0, Z, 1.15, 1.52, 1.15, 'glass');
  m.lamp(X, 1.4, Z, 0xffd890, 13, 4);
  r.halo(X, 0.6, Z, 0xffe09c, 8, 0.7, 0.12);
}

/** Something to stand on: pale boards on two knees out of the wall. In the wall's own measure; its top at y. */
function perch(m: Mason, r: ShapeKit, side: Hole['side'], x: number, y: number, w: number, d: number, o: { lamp?: -1 | 1 } = {}) {
  onWall(r, m, side, () => {
    m.box(x, y - 0.42, d / 2, w, 0.42, d, board, 'n');
    m.box(x, y - 0.5, d + 0.05, w + 0.1, 0.3, 0.16, { ...board, tint: 0xffcd77, solid: false, glow: 0.89 }, 'n');
    // Tied down with what was left of the thread, three turns at a time, and trodden pale in the middle.
    const ties = Math.max(2, Math.round(d / 2.4));
    for (let i = 0; i < ties; i++)
      for (let j = 0; j < 3; j++) {
        const z = c.mix(0.7, d - 0.6, i / (ties - 1)) + (j - 1) * 0.17;
        c.tube(m, [[x - w / 2 - 0.05, y - 0.5, z], [x - w / 2 - 0.05, y + 0.04, z], [x + w / 2 + 0.05, y + 0.04, z], [x + w / 2 + 0.05, y - 0.5, z], [x - w / 2 - 0.05, y - 0.5, z]], 0.085, { tex: 'twist', tint: c.shade(blend(tone(y + 8), 0x2c8c70, 0.4), 0.9 + j * 0.08), solid: false, cell: 99, glow: 0.3 }, { mitre: true, n: 5, caps: false });
      }
    m.quad([x - w * 0.24, y + 0.012, d - 0.1], [x + w * 0.2, y + 0.012, d - 0.1], [x + w * 0.27, y + 0.012, 0.1], [x - w * 0.28, y + 0.012, 0.1], { tex: 'roving', tint: 0xfff4d0, solid: false, cell: 99, glow: 0.55 });
    for (const s of w > 7 ? [-1, 0, 1] : [-1, 1]) {
      const X = x + s * (w / 2 - 0.7);
      c.tube(m, c.spline([[X, y - 0.62, d - 0.3], [X, y - 0.8, d * 0.5], [X, y - 1.4, d * 0.2], [X, y - 2.7, 0.1]], 7), (t) => 0.2 + t * 0.12, wood, { n: 6 });
    }
  });
  if (o.lamp) {
    const [X, Z] = put(side, x + o.lamp * (w / 2 - 0.4), 0.9);
    k.light(m, r, X, y, Z, { kind: 'post', h: 2.2, size: 1.1, color: 0xffd48c, power: 2.2, reach: 9 });
  }
}

/** What stands in front of the way out is two spools of the same thread; the pen behind them is what was wound off a third, orange where the light of the drain gets at it. */
function spools(m: Mason, r: ShapeKit, z: number) {
  onWall(r, m, 'e', () => {
    // As thrums/bits.ts `well` puts its stumps: 1 by 2 and 5.9 high, 2.1 either side.
    const [out, h] = [5.5, 5.9],
      oval = (x: number, y: number, a: number, b: number): P[] =>
        Array.from({ length: 13 }, (_, i): P => {
          const t = (i / 12) * Math.PI * 2,
            f = (v: number) => Math.sign(v) * Math.abs(v) ** 0.6;
          return [x + f(Math.cos(t)) * a, y + (i / 12) * 0.5, out + f(Math.sin(t)) * b];
        });
    for (const s of [-1, 1]) {
      const x = z + s * 2.1;
      for (let i = 0; i < 9; i++) c.tube(m, oval(x + s * 0.12, 0.62 + i * 0.52, 0.54, 1.14), 0.29, { tex: 'roving', tint: c.shade(blend(0x3cac84, 0xf08c3c, s > 0 ? 0.16 : 0.3), 0.86 + ((i * 5) % 4) * 0.07), solid: false, cell: 99, glow: 0.3 }, { n: 6, caps: false });
      // Their cheeks, turned and pale.
      for (const y of [0.02, h - 0.42]) {
        const ring = oval(x + s * 0.12, y, 0.84, 1.5).map(([a, , b]): P => [a, y, b]);
        for (let i = 1; i < ring.length; i++) m.quad(ring[i], ring[i - 1], [ring[i - 1][0], y + 0.44, ring[i - 1][2]], [ring[i][0], y + 0.44, ring[i][2]], { ...board, solid: false, tint: 0xf0c890, cell: 99, double: true });
        m.poly(ring.slice(1).reverse().map(([a, , b]): P => [a, y + 0.44, b]), { ...board, solid: false, tint: 0xffe0a8, cell: 99, double: true });
      }
    }
    // The same hanks are visible on the inside. Each one dips under
    // the centre tie, the first still wet with water from the pipe.
    for (let i = 0; i < 8; i++) {
      const y = 0.36 + i * 0.64;
      c.tube(m, [[z - 1.81, y, 3.26], [z - 1, y - 0.08, 3.29], [z, y - 0.12, 3.34], [z + 1.1, y, 3.27], [z + 1.8, y + 0.08, 3.24]], 0.29,
        { tex: 'roving', tint: blend(0x244958, 0xedaa63, i / 7), glow: 0.18 + i * 0.042, solid: false, cell: 99 }, { n: 10, caps: false });
    }
    for (const dx of [-0.09, 0.09]) c.tube(m, Array.from({ length: 17 }, (_, j): P =>
      [z + dx + 0.03 * Math.sin(j), j * 0.32, 2.94 + (j % 2 ? 0.01 : 0.12)]), 0.063, { tex: 'twist', tint: 0x783d32, glow: 0.28, solid: false, cell: 99 }, { n: 6 });
    // The rim of the pen: rolled over, fat, and lit from inside.
    const W = 2.7,
      D = 4.1;
    c.tube(m, [[z - W, 5.2, 0], [z - W, 5.2, D - 0.7], [z - W + 0.7, 5.2, D], [z + W - 0.7, 5.2, D], [z + W, 5.2, D - 0.7], [z + W, 5.2, 0]], 0.46, { tex: 'roving', tint: 0xf4a458, solid: false, cell: 99, glow: 0.5 }, { n: 8, caps: false });
  });
}

/** 36 x 88 x 36. In at the north, y 46; to the Landing at the north, y 22; to the drain at the east, y 0. */
export function longdrop(m: Mason, r: ShapeKit) {
  windows(m, r);
  const line = wound(m, r);
  crown(m, r, line);
  string(m, r);
  skeins(m);
  r.mark('spawn.th-11', -5.04, 46.04, -12.35, 0.56);
  r.mark('spawn.th-17', -5.7, 22.04, -13.85, 0.65);
  const [a, b, p] = ['th-11', 'th-17', 'th-18'].map((id) => r.doors[id].at);
  // One comes out on boards no wider than one needs, and there is the edge, three steps on. To the right a long pair of them goes out over it, for whoever comes swinging back up.
  perch(m, r, 'n', a[0] + 0.52, a[1], 3.8, 3);
  perch(m, r, 'n', a[0] - 3.35, a[1], 3.9, 7.4);
  perch(m, r, 'n', b[0] - 1.2, b[1], 11, 5.4);
  k.light(m, r, a[0] + 3.4, a[1], a[2] + 1.6, { kind: 'post', power: 2.4 });
  // The Landing's own light, in its door.
  for (const [q, color, out] of [[b, 0x7cf0cc, 1.4]] as const) {
    m.lamp(q[0], q[1] + 1.8, q[2] + out, color, 11, 4);
    r.halo(q[0], q[1] + 1.6, q[2] + 0.7, color, 7, 0.6, 0.12);
  }
  k.light(m, r, b[0] + 3.4, b[1], b[2] + 1.6, { kind: 'post', power: 2.4 });
  fold(m, r, 'n', -9.6, b[1], a[1], { deep: 3, tall: -1, tex: 'corduroy', tint: 0xb8dc90, stitch: false, gate: { s: 1, from: 33, to: 34.9 } });
  // Between them hangs the same cloth, from a sleeper as high as the boards up there. After `#caught` a stitch has run in it, all the way.
  onWall(r, m, 'n', () => {
    m.box(-9.6, a[1] - 0.4, 0.5, 3.1, 0.4, 1, { ...board, tint: 0xc8d8a0 });
    runCloth(m, r, -9.6, b[1] + 0.02, 0.96, { x0: -11.15, x1: -8.05, top: a[1], w: 1.5, ran: r.flag('#caught'), tint: (y) => c.shade(0xb8dc90, 0.62 + ((y - 22) / 24) * 0.24), coat: { tex: 'corduroy', uv: 1.6 }, glow: 0.3, deep: 0.56 });
  });
  // Out of the bottom again without a line: round the wall to the Landing's door.
  for (const [side, x, y, w, d, lamp] of [['e', -6, 2.2, 5, 3.4, 0], ['e', -13, 4.4, 5, 3.6, 0], ['n', 9.6, 6.6, 5.6, 3.6, 1], ['n', 3.2, 8.8, 4.4, 3.4, 0], ['n', -2.6, 11, 4.4, 3.4, 0], ['n', -9.2, 13.2, 5.8, 3.6, -1], ['w', 13.2, 15.4, 4.4, 3.6, 0], ['w', 7.1, 17.6, 5.4, 3.4, 0], ['w', 13.6, 19.8, 4.4, 3.8, 0]] as const) perch(m, r, side, x, y, w, d, { lamp: lamp || undefined });
  for (const q of [[-1, 55, -6.6], [-4, 44, 3], [2, 33, -4], [3, 12, 3]] as P[]) {
    r.mark('ring', ...q);
    m.bar([q[0], q[1] + 0.5, q[2]], [q[0] * 0.8, 86.4, q[2] * 0.8], 0.055, { ...pale, tint: 0xffe08c }, 4);
    r.halo(q[0], q[1], q[2], 0xffd070, 3, 0.4, 0);
  }
  // Honest ropes, and long ones. Two of what hangs here is not.
  for (const [x, z, top, foot, q] of [[-16.2, 6.4, 85, 24, 0.3], [-16.3, -5.4, 85, 25, 0.26], [16.2, -1.6, 84, 20, 0.3], [16.1, 11.6, 84, 15, 0.26], [8.4, 16.2, 84, 30, 0.3], [-5.8, 16.3, 58, 11, 0.24]] as const) {
    const sway = (t: number) => Math.sin(t * 5 + x) * 0.3;
    c.tube(m, Array.from({ length: 8 }, (_, i): P => [x + sway(i / 7) * 0.4, c.mix(top, foot, i / 7), z + sway(i / 7)]), q, { tex: 'twist', tint: blend(0xf0e0a0, tone((top + foot) / 2), 0.4), solid: false, cell: 99, glow: 0.3 }, { n: 6 });
    m.card(x, foot - 1.6, z, 1.1, 1.8, Math.atan2(-x, -z), { tex: 'threads', tint: 0xd8dc9c, cell: 99, glow: 0.4 });
  }
  // The niche nobody sees going down: under the shelf by which they came, halfway up the fold. Two riggers sat here and counted the thuds.
  perch(m, r, 'n', -4.5, 33, 5.4, 3);
  r.mark('notion', -3.6, 33, -16);
  c.clutter(m, -2.6, 33, -16.6, 0, ['crate', 'bucket'], { n: 2, wide: 1.2 });
  onWall(r, m, 'n', () => {
    for (let i = 0; i < 27; i++) {
      const [x, y] = [-6.9 + (i % 14) * 0.3 + Math.floor((i % 14) / 5) * 0.22, 35.5 - Math.floor(i / 14) * 0.95];
      if (i % 5 === 4) m.quad([x - 1.3, y + 0.1, 0.47], [x - 1.24, y, 0.47], [x + 0.06, y + 0.5, 0.47], [x, y + 0.6, 0.47], { ...flat(0xfff4c8, 1), double: true });
      else m.quad([x, y, 0.42], [x + 0.09, y, 0.42], [x + 0.12, y + 0.62, 0.42], [x + 0.03, y + 0.62, 0.42], flat(0xfff4c8, 1));
    }
  });
  m.lamp(-4.4, 34.8, -15, 0xffd9a0, 8, 3);
  marks(r, 'perch', [[-2.4, 44.6, -13], [6.6, 29, 16]]);
  marks(r, 'tangle', [[-16.9, 36, 4], [16.9, 14, 9]]);
  // The bottom: a finger's breadth of black water over old stone, and all the lamps again in it.
  r.floor({ tex: 'quaystone', tint: 0x3c9c98, solid: 'stone', cell: 3, glow: 0.12 });
  r.water(0, 0.12, 0, 34.8, 34.8, 0.12, 0x0a4c50, { shallow: true, mirror: 0x2c9488 });
  well(m, r, 'th-18', 5.2, { tint: 0xd8b468 });
  spools(m, r, p[2]);
  r.mark('spare', p[0], p[1], p[2]);
  // Out of the drain comes the warm of the wax at its other end.
  m.lamp(p[0] - 1.6, 4.4, p[2], 0xffb664, 8, 2.15);
  m.lamp(p[0] - 7.6, 4.4, p[2], 0xff9c3c, 17, 5);
  r.halo(p[0] - 2.6, 6.4, p[2], 0xff9838, 13, 0.6, 0.16);
  // And lies on the water in front of the way in.
  r.halo(p[0] - 7.4, 0.4, p[2], 0xff8c30, 10, 0.5, 0.2);
  r.halo(p[0] - 1.4, 3.6, p[2], 0xffa040, 10, 0.75, 0.16);
}
