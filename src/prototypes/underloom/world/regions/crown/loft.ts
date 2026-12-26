/**
 * The Kite Loft: a boat, keel up, that somebody uses for a roof. Its ribs come down to the floor on both sides, one steps over what ties them; it is dry in here,
 * and warm, and what hangs in the middle of it is a kite as big as the room allows, yellow, with the lamp behind it. A third of it is not sewn yet.
 *
 *   south    both doors          west   the hole in the planks, with the way on in it: the only cold light
 *   north    the names           north-east   the shelf Pim got on to (3.4)          east   the stove, and oilskins
 */
import { beam, c, chance, deco, duck, flight, iron, k, mix, timber, tube, turned, type Coat, type Kit, type Mason, type P } from './roof';
import { spline } from './turns';

const W = Math.PI / 2,
  /** Half its section: out from the keel, and up. */
  CUT: [number, number][] = [[9.72, 0], [9.68, 1.2], [9.42, 3.4], [8.7, 5.5], [7.2, 7.6], [4.8, 9.5], [2.2, 10.7], [0, 11.1]],
  planks: Coat = { tex: 'limewood', tint: 0xb88a62, solid: 'wood', foot: 0, cell: 3.4 },
  boards: Coat = { tex: 'washedoak', tint: 0xa8845e, solid: 'wood', foot: 0, cell: 3 },
  rib: Coat = { ...timber, tint: 0x9a7452, cell: 99 },
  silk: Coat = { tex: 'rag', tint: 0xffae1c, solid: false, double: true, cell: 99, uv: 1.8, glow: 0.95 },
  hemp: Coat = { tex: 'twist', tint: 0xe8d8b0, solid: false, uv: 0.4, cell: 99 };

function hull(m: Mason) {
  const Z = [-9.6, -5.6, -1.6, 1.6, 5.6, 9.6],
    side = (s: number, i: number, z: number): P => [s * CUT[i][0], CUT[i][1], z];
  for (const s of [-1, 1])
    for (let i = 0; i < CUT.length - 1; i++)
      for (let j = 0; j < Z.length - 1; j++) {
        // The hole in it.
        if (s < 0 && i === 1 && j === 2) continue;
        const [a, b, e, d] = [side(s, i, Z[j]), side(s, i, Z[j + 1]), side(s, i + 1, Z[j + 1]), side(s, i + 1, Z[j])],
          coat = { ...planks, tint: [0xb88a62, 0xa87c58, 0xc4966c][(i + j) % 3] };
        m.quad(...((s > 0 ? [a, b, e, d] : [b, a, d, e]) as [P, P, P, P]), coat);
      }
  const line = (s: number): P[] => CUT.map(([x, y]) => [s * (x - 0.1), y ? y - 0.06 : -0.1, 0]);
  for (const z of [-7.6, -4.4, -1.75, 1.75, 4.4, 7.6]) for (const s of [-1, 1]) tube(m, line(s).map((p): P => [p[0], p[1], z]), (t) => 0.27 - 0.08 * t, { ...rib, solid: false }, { n: 5, caps: false });
  // Keel, and a stringer to each side.
  beam(m, [0, 10.95, -9.7], [0, 10.95, 9.7], 0.5, 0.5, rib);
  for (const s of [-1, 1]) beam(m, [s * 7, 7.55, -9.7], [s * 7, 7.55, 9.7], 0.16, 0.3, deco(rib));
  // What ties it: high up, and over the floor, worn where one steps.
  for (const z of [1.75, 7.6]) beam(m, [-8, 6.6, z], [8, 6.6, z], 0.34, 0.4, rib);
  for (const z of [-1.75, 5.6]) for (const s of [-1, 1]) beam(m, [s * 9.7, 0.08, z], [s * 0.1, 0, z], 0.4, 0.3, rib);
  // The hole: a sill, a frame, three bars.
  const f: Coat = { ...rib, tint: 0xd8b88c };
  beam(m, [-9.62, 1.28, -1.7], [-9.62, 1.28, 1.7], 0.6, 0.16, f);
  beam(m, [-9.4, 3.56, -1.7], [-9.4, 3.56, 1.7], 0.36, 0.2, f);
  for (const z of [-1.62, 1.62]) beam(m, [-9.68, 1.2, z], [-9.42, 3.5, z], 0.2, 0.3, f);
  for (const z of [-0.8, 0, 0.8]) m.bar([-9.6, 1.2, z], [-9.34, 3.45, z], 0.045, iron, 5);
  // It has been papered over, twice, and the day comes through that; and one sheet has let go at a corner.
  const X = (y: number) => -9.72 + ((y - 1.2) / 2.2) * 0.26;
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      const [z0, z1, y0, y1] = [-1.6 + i * 0.8, -0.8 + i * 0.8, 1.3 + j * 0.72, 2.02 + j * 0.72];
      if (i === 1 && j === 1) {
        // The size of one eye.
        const [zm, ym, e] = [z0 + 0.42, y0 + 0.4, 0.09];
        for (const [a, b, p, q] of [[z0, z1, y0, ym - e], [z0, z1, ym + e, y1], [z0, zm - e, ym - e, ym + e], [zm + e, z1, ym - e, ym + e]]) pane(m, X, a, b, p, q, 0xe6eef8);
      } else pane(m, X, z0, z1, y0, y1, [0xdce6f4, 0xcad8ea, 0xf0f2ee][(i * 2 + j) % 3]);
    }
}

const pane = (m: Mason, X: (y: number) => number, z0: number, z1: number, y0: number, y1: number, tint: number) => m.quad([X(y0), y0, z1], [X(y0), y0, z0], [X(y1), y1, z0], [X(y1), y1, z1], { tex: 'paper', tint, glow: 0.85, solid: false, cell: 99, double: true, uv: 1.5 });

/** Askew, one wing down on the rafter so that it can be got at, and seen from the door at that end. */
function kite(m: Mason) {
  const [top, tip, left, right, mid]: P[] = [[-0.2, 8.7, -2.6], [4, 2.86, -3.2], [-2.5, 4.3, -3.2], [4.6, 8.5, -2.5], [1.2, 6.6, -2.7]],
    // A sail between three corners: `u` along its foot, `v` up to its peak.
    piece = (a: P, b: P, p: P, tint: number, n = 4) => {
      const at = (u: number, v: number): P => [0, 1, 2].map((q) => mix(mix(a[q], b[q], u), p[q], v) + (q === 2 ? 0.75 * Math.sin(u * Math.PI) * Math.sin(Math.min(1, v + 0.12) * Math.PI) : 0)) as P;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) m.quad(at(i / n, j / n), at((i + 1) / n, j / n), at((i + 1) / n, (j + 1) / n), at(i / n, (j + 1) / n), { ...silk, tint });
    };
  piece(left, mid, top, 0xffc02c);
  piece(mid, right, top, 0xff9c14);
  piece(mid, right, tip, 0xffb824);
  // The fourth is only pinned along the top, and hangs down on the rafter.
  const hang = (u: number, v: number): P => [mix(left[0], mid[0], u) + 0.5 * v * (1 - u), mix(left[1], mid[1], u) - v * (2.5 + 0.9 * u + 0.3 * Math.sin(u * 9)), mix(left[2], mid[2], u) + 0.3 * Math.sin(v * 5 + u * 6) * v];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) m.quad(hang(i / 4, (j + 1) / 3), hang((i + 1) / 4, (j + 1) / 3), hang((i + 1) / 4, j / 3), hang(i / 4, j / 3), { ...silk, tint: 0xf0a020, glow: 0.7 });
  const spar: Coat = { ...rib, tint: 0xe0b880, solid: false };
  m.bar(tip, [top[0] - 0.06, top[1] + 0.3, top[2]], 0.11, spar, 6);
  m.bar(left, mid, 0.08, spar, 5, 0.1);
  m.bar(mid, right, 0.1, spar, 5, 0.08);
  for (const [a, e] of [[left, top], [right, top], [right, tip], [left, tip]]) m.bar(a, e, 0.035, hemp, 4);
  for (const p of [left, right, top, mid]) m.bar([p[0], p[1] - 0.14, p[2]], [p[0], p[1] + 0.14, p[2]], 0.17, { ...hemp, tint: 0xf8ecd0 }, 6);
  for (const [p, x, y, z] of [[left, -7, 7.7, 1.7], [right, 7, 7.7, 1.7], [top, 0.2, 10.8, -4.4]] as const) m.bar(p, [x, y, z], 0.03, hemp, 4);
  // Its tail, with bows, over to the shelf and along the edge of that.
  const tail = spline([tip, [4.2, 2.1, -3.7], [3.7, 2.9, -4.2], [4.2, 3.9, -4.5], [5.6, 3.1, -4.2], [7.6, 3.6, -4.3], [8.8, 2.2, -4]], 18);
  tube(m, tail, 0.03, hemp, { n: 4, caps: false });
  for (let i = 2; i < 18; i += 3) {
    const [x, y, z] = tail[i];
    for (const s of [-1, 1]) m.tri([x, y, z + 0.03], [x + s * 0.4, y - 0.2, z + 0.06], [x + s * 0.36, y + 0.22, z + 0.06], { ...silk, tint: i % 2 ? 0xffb020 : 0xfff0cc, glow: 0.7 });
  }
  // The thread it is being sewn with, and a reel of that, which is what one sits at.
  tube(m, spline([hang(0.5, 1), [-0.9, 1.8, -1.6], [-0.7, 1.1, 0.8], [0.2, 0.9, 2.8]], 9), 0.025, { ...hemp, tint: 0xffc850 }, { n: 3, caps: false });
}

/** Four hundred, in twenty rows, and a line through all of them but thirty-one. Pim's is the one at the end, on a slant. */
function names(m: Mason) {
  m.box(-3.6, 0.6, -9.3, 6.8, 6.2, 0.16, { tex: 'limewood', tint: 0xf4e6c8, cell: 3, solid: 'wood' });
  for (const [a, e] of [[[-7.1, 0.55, -9.2], [-0.1, 0.55, -9.2]], [[-7.1, 6.85, -9.2], [-0.1, 6.85, -9.2]]] as [P, P][]) beam(m, a, e, 0.3, 0.16, deco(rib));
  const q = chance(m, 4, 0, 4, 400),
    z = -9.205;
  for (let j = 0; j < 20; j++) {
    const y = 6.45 - j * 0.29;
    let from = -1;
    for (let i = 0; i <= 20; i++) {
      const x = -6.75 + i * 0.32,
        n = j * 20 + i,
        open = i === 20 || n % 13 === 6;
      if (i < 20) {
        const w = 0.14 + q() * 0.11;
        m.quad([x, y, z], [x + w, y + (q() - 0.5) * 0.04, z], [x + w, y + 0.1, z], [x, y + 0.1, z], deco({ tint: [0x3a3230, 0x4a3a34, 0x2c3440][n % 3], cell: 99 }));
      }
      if (!open && from < 0) from = x;
      if (open && from >= 0) {
        const e = x - 0.08;
        m.quad([from - 0.06, y + 0.03, z + 0.01], [e, y + 0.05, z + 0.01], [e, y + 0.075, z + 0.01], [from - 0.06, y + 0.055, z + 0.01], deco({ tint: 0xb04030, cell: 99 }));
        from = -1;
      }
    }
  }
  m.quad([-0.62, 0.72, -9.2], [-0.34, 0.8, -9.2], [-0.36, 0.92, -9.2], [-0.64, 0.84, -9.2], deco({ tint: 0xb06a20, cell: 99 }));
}

/** 20 x 12 x 20. */
export function loft(m: Mason, r: Kit) {
  r.floor(boards);
  for (const s of ['n', 's'] as const) r.wall(s, { ...planks, tint: 0x9c7450 }, { reveal: duck });
  r.outlook();
  hull(m);
  // The mill's own split rafter comes through (world/frame.ts), and this is what has its end.
  m.box(1, 4, -9.36, 2, 2, 0.5, { ...rib, solid: 'wood' });
  for (const y of [4.3, 5.7]) m.box(1, y - 0.12, -9.07, 2.3, 0.24, 0.12, { ...iron, cell: 99, solid: false });
  // In here it has a skin of its own, and rope round it, thick in the middle.
  const N = 8;
  tube(m, Array.from({ length: N + 1 }, (_, i): P => [mix(1, -2.62, i / N), mix(5, 3.11, i / N), mix(-9.6, 10, i / N)]), 0.7, { ...rib, tex: 'blackoak', tint: 0xb09c84, solid: false }, { n: 9 });
  for (const t of [0.449, 0.898]) for (let i = -2; i <= 2; i++) {
    const at = (d: number): P => [mix(1, -2.62, t + d), mix(5, 3.11, t + d), mix(-9.6, 10, t + d)];
    tube(m, [at(i * 0.0085 - 0.004), at(i * 0.0085), at(i * 0.0085 + 0.004)], 0.86 - Math.abs(i) * 0.03, { ...hemp, tint: i % 2 ? 0xcbb890 : 0xb09c78 }, { n: 9 });
  }
  kite(m);
  names(m);
  // A rug, of what was left of other kites.
  for (let q = 0; q < 3; q++)
    for (let i = 0; i < 14; i++) {
      const at = (a: number, d: number): P => [3.2 + Math.cos(a) * d * 1.15, 0.012 + q * 0.008, 2 - Math.sin(a) * d],
        [a, e, d] = [(i / 14) * 2 * Math.PI, ((i + 1) / 14) * 2 * Math.PI, [3, 2.2, 1.2][q]];
      m.tri(at(0, 0), at(a, d), at(e, d), deco({ tex: 'cloth', tint: [0x6a4a44, 0xb8a890, 0x4c5a60][q], uv: 1.2 }));
    }
  // What is behind the kite; and one over the work.
  c.lamp(m, r, 1.8, 10.6, -5, { drop: 3.4, color: 0xffc860, reach: 16, power: 3.4 });
  m.lamp(0.4, 4.4, 4.4, 0xffc890, 12, 1.5);
  // Outside, through the hole.
  m.lamp(-8.2, 2.7, 0, 0xdce8f8, 9, 1.9);
  r.halo(-9.2, 2.4, 0, 0xe4ecf4, 2.8, 0.36);
  r.mark('bed', -6.4, 0, -5.6, W);
  // The stove has a belly, and a pipe that goes out through a plank.
  turned(m, 6.4, 0.24, 2.4, [[0, 0.5], [0.2, 0.94], [0.7, 1.12], [1.2, 1], [1.7, 0.66], [1.8, 0.78], [1.96, 0.74], [2.1, 0.22], [6.5, 0.22]], 10, { ...iron, tint: 0x6a6460 });
  for (let i = 0; i < 3; i++) m.bar([6.4 + Math.cos(i * 2.1) * 0.6, 0, 2.4 + Math.sin(i * 2.1) * 0.6], [6.4 + Math.cos(i * 2.1) * 0.5, 0.5, 2.4 + Math.sin(i * 2.1) * 0.5], 0.09, iron, 5);
  m.lamp(4.7, 1.4, 2.4, 0xff9a50, 12, 2.4);
  r.halo(5.2, 1.1, 2.4, 0xffa050, 1.9, 0.6, 0.2);
  m.quad([5.26, 0.7, 2], [5.26, 0.7, 2.8], [5.28, 1.4, 2.8], [5.28, 1.4, 2], deco({ tint: 0xffb060, glow: 1, double: true }));
  for (const z of [2.2, 2.4, 2.6]) m.bar([5.22, 0.7, z], [5.24, 1.4, z], 0.03, deco(iron), 4);
  m.zone('trigger', 5, 0, 2.4, 5, 2.6, 5, { id: 'warm' });
  // Pim's shelf, and the ladder to it.
  c.ledge(m, 6.4, 3.16, -6.9, 5.6, 0.24, 5, boards, { lip: 0xe0c090, open: 'sw' });
  for (const z of [-9, -4.8]) tube(m, spline([[4, 3.1, z], [6.6, 2.6, z], [8.4, 1.4, z], [9.4, 0.1, z]], 6), 0.17, rib, { n: 5 });
  flight(m, [0.1, 0, -7.6], [3.58, 3.4, -7.6], 1.8, boards);
  r.mark('pim', 7, 3.4, -7, -W);
  r.mark('names', -1, 2, -9.3);
  // Where it is made: a reel on its side for a table, three small ones to sit on, a coil.
  turned(m, 0.4, 0, 3.4, [[0, 1.1], [0.14, 1.1], [0.16, 0.5], [0.7, 0.5], [0.72, 1.25], [0.86, 1.25]], 12, { ...boards, tint: 0xd0a878, cell: 99 });
  for (const [x, z, s] of [[-1.5, 3.1, 0.5], [0.2, 5, 0.46], [2.2, 3.8, 0.5]] as const) turned(m, x, 0, z, [[0, s * 0.62], [0.08, s * 0.62], [0.1, s * 0.4], [s - 0.08, s * 0.4], [s - 0.06, s * 0.66], [s, s * 0.66]], 8, { ...boards, cell: 99 });
  m.quad([-0.5, 0.875, 2.9], [-0.1, 0.875, 4.2], [1.1, 0.875, 3.7], [0.7, 0.875, 2.6], { ...silk, glow: 0.4, double: false });
  k.nook(m, r, -7, 0, 6.6, 'rope', { s: 2.6, yaw: W });
  c.clutter(m, 8, 0, 5.2, 0.4, ['bucket', 'crate', 'sack'], { n: 3 });
  // Oilskins, on pegs, still in the shape of whoever they were.
  m.box(6, 3.4, 9.24, 3.4, 0.12, 0.3, { ...rib, solid: false });
  for (let i = 0; i < 4; i++) {
    const x = 4.8 + i * 0.8;
    m.quad([x - 0.2, 3.36, 9.2], [x + 0.2, 3.36, 9.2], [x + 0.34, 1.8, 8.9], [x - 0.34, 1.8, 8.9], deco({ tex: 'stormcloth', tint: [0x8a9a90, 0x6a7c88, 0x9a8a78, 0x7a8890][i], cell: 99, double: true }));
  }
  r.mark('lint', 8.4, 0, 7.8);
  r.mark('window', -9.4, 2, 0);
}
