/**
 * The Snips' Gallery: a theatre that somebody lined with velvet to the roof and nobody has played in since. One great window, with the white of the
 * Fringe in it, lights the far corner like a stage; five boxes go up the walls; and the audience hangs over it all, asleep. The curtains are old
 * rose. The one red thing is the cloth from the Ropewalk, which goes on in here, in the corner the light falls into: that is the way up.
 */
import { laid } from '../../../look/paint';
import { flat, silhouettes } from './air';
import { shears } from './edging';
import { blend, dolls } from './dress';
import { c, fold, k, marks, onWall, type Coat, type Mason, type P, type ShapeKit } from './bits';

const CREAM = 0xffe8c4,
  RED = 0xd8402c,
  GOLD = 0xf4b84c;
const cloth: Coat = { tex: 'roving', solid: false, cell: 99 },
  board: Coat = { tex: 'plank', tint: 0xffcc9c, solid: 'wood', cell: 3, glow: 0.1 },
  gilt: Coat = { tex: 'plain', tint: GOLD, solid: false, cell: 99, glow: 0.24 };
/** The colour of the curtains by height: wine in the dark at the bottom, old rose, and at the top nothing much but the air. */
const TONE: [number, number][] = [[0, 0x8c3450], [7, 0xb84c58], [18, 0xd86c60], [32, 0xf09478], [43, 0xe89c80]];
const TIERS = [10.4, 20.6, 31];
const tone = (y: number) => {
  const i = Math.max(1, TONE.findIndex(([h]) => h >= y)),
    [[a, p], [b, q]] = [TONE[i - 1], TONE[i]];
  return blend(p, q, Math.min(1, Math.max(0, (y - a) / (b - a))));
};

/** Where a curtain is open, along it and up: from, to, from, to. Its top edge hangs in a swag. */
type Gap = [a: number, b: number, lo: number, hi: number];
/** A curtain along a line on the floor, with the room on its left hand: one pleat after another, out and back. */
function curtain(m: Mason, line: P[], y0: number, y1: number, o: { gaps?: Gap[]; deep?: number; each?: number; tint?: (y: number) => number; plain?: boolean; thin?: boolean } = {}) {
  const deep = o.deep ?? 0.75,
    each = o.each ?? 2,
    run: number[] = [0];
  for (let i = 1; i < line.length; i++) run.push(run[i - 1] + c.dist(line[i - 1], line[i]));
  const all = run[run.length - 1],
    n = Math.round(all / each),
    /** A place along it, `out` from the wall. */
    at = (s: number, out: number, y: number): P => {
      const q = Math.min(all, Math.max(0, s)),
        i = Math.max(1, run.findIndex((v) => v >= q - 1e-6)),
        [a, b] = [line[i - 1], line[i]],
        l = run[i] - run[i - 1] || 1,
        t = (q - run[i - 1]) / l;
      return [c.mix(a[0], b[0], t) + ((b[2] - a[2]) / l) * out, y, c.mix(a[2], b[2], t) - ((b[0] - a[0]) / l) * out];
    },
    rnd = c.chance(m, ...line[0], 12),
    // Not two pleats are as wide or as deep as each other.
    edge = Array.from({ length: n + 1 }, (_, i) => (i === 0 || i === n ? (i * all) / n : ((i + (rnd() - 0.5) * 0.7) * all) / n)),
    fat = edge.map(() => deep * (0.55 + rnd() * 0.6));
  for (let i = 0; i < n; i++) {
    const [s0, s3] = [edge[i], edge[i + 1]],
      mid = (s0 + s3) / 2;
    let parts: [number, number, boolean][] = [[y0, y1, false]];
    for (const [a, b, lo, hi] of o.gaps ?? [])
      if (mid > a && mid < b) {
        const u = (mid - a) / (b - a),
          top = hi - Math.min(2.6, (b - a) * 0.16) * (1 - (2 * u - 1) ** 2) ** 0.5 + Math.min(1.2, (b - a) * 0.08);
        parts = parts.flatMap(([p, q, h]): [number, number, boolean][] => (top <= p || lo >= q ? [[p, q, h]] : [[p, lo, h], [top, q, true]]));
      }
    for (const [lo, hi, hung] of parts) {
      if (hi - lo < 0.4) continue;
      // In tiers, each hung over the head of the one below it and hemmed with braid: all round the room at the same heights.
      const cuts = [lo, ...TIERS.filter((v) => !o.plain && v > lo + 1.6 && v < hi - 1.6), hi];
      for (let j = 0; j + 1 < cuts.length; j++) {
        const [a, b] = [cuts[j], cuts[j + 1]],
          hem = !o.plain && a > 1 && b - a > 3,
          t = (o.tint ?? tone)((a + b) / 2),
          p = (u: number, y: number, more = 0): P => {
            const out = [0.12, 0.96, 1, 0.12][u] * fat[i] * c.mix(1.14, 0.78, (y - a) / (b - a)) + (hem ? 0.16 * (1 - (y - a) / (b - a)) : 0);
            // The hem hangs lowest where the cloth is fullest.
            return at(s0 + (s3 - s0) * [0, 0.34, 0.68, 1][u], out + 0.05 + more, y - (hem && y === a ? [0, 0.4, 0.4, 0][u] : 0));
          };
        // Where one comes close it has its ribs, at their own size; higher up it is only colour.
        const near = b < 21 || !!o.plain,
          W = near ? (s3 - s0) / 1.4 : 1,
          V = near ? 1.4 : 5;
        for (const [u, k0] of [[0, 0.86], [1, 1.06], [2, 0.72]]) {
          m.quad(p(u + 1, a), p(u, a), p(u, b), p(u + 1, b), { ...cloth, ...(near && { tex: 'corduroy' }), tint: c.shade(t, (near ? 1.08 : 1) * k0 * (0.94 + (i % 3) * 0.05)), glow: 0.34 + Math.min(0.3, a * 0.01), solid: o.thin ? false : 'cloth' }, [[(u / 3 + 0.33) * W, a / V], [(u / 3) * W, a / V], [(u / 3) * W, b / V], [(u / 3 + 0.33) * W, b / V]]);
          if (!hem) continue;
          const [f, g] = [p(u, a, 0.05), p(u + 1, a, 0.05)];
          m.quad(g, f, [f[0], f[1] + 0.42, f[2]], [g[0], g[1] + 0.42, g[2]], { ...gilt, tint: c.shade(blend(GOLD, t, 0.3), k0), glow: 0.36 });
          // From right under it one looks up into the lining.
          const [wf, wg] = [u, u + 1].map((v) => at(s0 + (s3 - s0) * [0, 0.34, 0.68, 1][v], 0, a));
          m.quad(wg, wf, p(u, a), p(u + 1, a), { ...cloth, tint: c.shade(t, 0.5), glow: 0.3 });
        }
      }
      const p = (u: number): P => at(s0 + ((s3 - s0) * u) / 3, 0.2 + 0.7 * fat[i] * (u % 3 ? 1 : 0.3), lo);
      if (hung) c.tube(m, [p(0), p(1), p(2), p(3)], 0.13, gilt, { n: 4, caps: false });
    }
  }
}

/** A box, as in a theatre: boards let into the wall, a rail of gilt under their edge and a swag of the red hung from it. */
function box(m: Mason, r: ShapeKit, side: 'n' | 's' | 'e' | 'w', x: number, y: number, w: number, d: number, bare?: [from: number, to: number]) {
  onWall(r, m, side, () => {
    m.box(x, y - 0.45, d / 2, w, 0.45, d, board, 'n');
    const [L, R] = [x - w / 2 - 0.05, x + w / 2 + 0.05];
    c.tube(m, [[L, y - 0.22, 0], [L, y - 0.22, d - 0.4], [L + 0.4, y - 0.22, d], [R - 0.4, y - 0.22, d], [R, y - 0.22, d - 0.4], [R, y - 0.22, 0]], 0.26, { ...gilt, solid: 'wood' }, { n: 6, caps: false });
    // Its belly: a shell of old plaster, back to the wall, in gores, with a gilt rib up every seam.
    const n = Math.max(4, Math.round(w / 1.3)),
      low = y < 4, // the lowest one comes down to the boards: nobody walks into it
      rows = 4,
      p = (i: number, t: number): P => [x + (i / n - 0.5) * w * (1 - 0.5 * t), y - 0.42 - Math.sin((t * Math.PI) / 2) * 2.3, d * 0.96 * Math.cos((t * Math.PI) / 2)],
      gore = (j: number, k0: number) => ({ ...flat(c.shade(blend(0xe08c68, 0x843850, (j + 0.5) / rows), k0), 0.3), tex: 'plain' as const, solid: low && ('wood' as const) }),
      rib: Coat = { ...gilt, tint: 0xe09430, glow: 0.45 };
    for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) m.quad(p(i, (j + 1) / rows), p(i + 1, (j + 1) / rows), p(i + 1, j / rows), p(i, j / rows), gore(j, i % 2 ? 1 : 0.86));
    for (let i = 0; i <= n; i++) c.tube(m, Array.from({ length: rows + 1 }, (_, j) => p(i, j / rows)), 0.07, rib, { n: 4, caps: false });
    // The two ends: fans, folded out of the corner by the wall.
    for (const s of [0, n])
      for (let j = 0; j < rows; j++) {
        const [a, b, o] = [p(s, j / rows), p(s, (j + 1) / rows), [p(s, 0)[0] + (s ? -0.3 : 0.3), y - 0.45, 0] as P];
        m.quad(...((s ? [b, a, o, o] : [a, b, o, o]) as [P, P, P, P]), { ...cloth, tex: 'corduroy', uv: 1.4, tint: c.shade(0xc05058, j % 2 ? 0.95 : 0.68), glow: 0.4, double: true, solid: low && 'cloth' });
        if (j) c.tube(m, [a, o], 0.05, rib, { n: 4, caps: false });
      }
    // Swags along the front and round both ends, each with its tassel where it is caught up.
    const swag = (a: P, b: P, deep: number, side: P) => {
      const at = (t: number, h: number, out: number): P => [c.mix(a[0], b[0], t) + side[0] * out, h, c.mix(a[2], b[2], t) + side[2] * out],
        dip = (t: number) => y - 0.55 - Math.sin(t * Math.PI) * deep;
      for (let j = 0; j < 6; j++) {
        const [t0, t1] = [j / 6, (j + 1) / 6];
        m.quad(at(t0, dip(t0), 0.26), at(t1, dip(t1), 0.26), at(t1, y - 0.2, 0.2), at(t0, y - 0.2, 0.2), { ...cloth, tex: 'corduroy', tint: c.shade(0xc04050, j % 2 ? 1 : 0.8), glow: 0.3, double: true }, [[t0 * 2, 0], [t1 * 2, 0], [t1 * 2, 0.7], [t0 * 2, 0.7]]);
        m.quad(at(t0, dip(t0) - 0.07, 0.28), at(t1, dip(t1) - 0.07, 0.28), at(t1, dip(t1) + 0.04, 0.28), at(t0, dip(t0) + 0.04, 0.28), { ...rib, double: true });
      }
      const q = at(0, y - 0.5, 0.3);
      c.turned(m, q[0], q[1] - 0.95, q[2], [[0, 0.2], [0.62, 0.12], [0.7, 0.17], [0.86, 0.13], [0.95, 0.03]], 6, rib, { caps: false });
    };
    const swags = Math.max(1, Math.round(w / 2.8)),
      ends = Math.max(1, Math.round(d / 2.4));
    // None where something is let down over the rail.
    for (let i = 0; i < swags; i++) if (!bare || (L + ((R - L) * (i + 1)) / swags < bare[0] || L + ((R - L) * i) / swags > bare[1])) swag([L + ((R - L) * i) / swags, 0, d], [L + ((R - L) * (i + 1)) / swags, 0, d], 0.9, [0, 0, 1]);
    for (let i = 0; i < ends; i++) {
      swag([L, 0, 0.2 + ((d - 0.2) * i) / ends], [L, 0, 0.2 + ((d - 0.2) * (i + 1)) / ends], 0.8, [-1, 0, 0]);
      swag([R, 0, d - ((d - 0.2) * i) / ends], [R, 0, d - ((d - 0.2) * (i + 1)) / ends], 0.8, [1, 0, 0]);
    }
  });
}

/** What of the loom's frame comes through here: under dust sheets, all of it. */
function sheets(m: Mason) {
  // The Post, as a pair of curtains nobody ever drew: against the north wall, and up through the roof.
  curtain(m, [[-0.5, 0, -15.4], [-0.5, 0, -9.7], [12.3, 0, -9.7], [12.3, 0, -10.2]].reverse() as P[], 0.02, 43, { deep: 0.6, each: 1.9, tint: (y) => blend(tone(y), 0x5c2848, 0.3) });
  curtain(m, [[12.3, 0, -10], [12.3, 0, -15.4]].reverse() as P[], 0.02, 17.2, { deep: 0.4, tint: (y) => blend(tone(y), 0x5c2848, 0.3) });
  curtain(m, [[12.3, 0, -8.9], [12.3, 0, -15.4]].reverse() as P[], 18.05, 43, { plain: true, deep: 0.4, tint: (y) => blend(tone(y), 0x5c2848, 0.3) });
  // What one climbs is the rail itself, not its cover. It lies across the floor from wall to wall, as high as two of us, and the beam along the north, three times that.
  for (const [x0, x1, z0, z1, y, top] of [[1.52, 10.48, -9.6, 15.4, 2.05, 0xf0b090], [-23.4, -0.4, -15.4, -10.8, 6.05, 0xc86c68]] as const) m.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], { ...cloth, tint: top, cell: 6, glow: 0.24, uv: 3 });
  // Both have their edges planed off under the cloth. It is stretched over that, so it carries out to its hem.
  m.clip(6, 0.6, 2.9, 8.96, 1.45, 25, 'cloth');
  m.clip(-11.9, 4.6, -13.1, 23, 1.45, 4.6, 'cloth');
  curtain(m, [[1.95, 0, 15.4], [1.95, 0, -9.6]], 0.02, 2.05, { thin: true, deep: 0.3, each: 1.3, tint: () => 0xc05060 });
  curtain(m, [[10.05, 0, -9.6], [10.05, 0, 15.4]], 0.02, 2.05, { thin: true, deep: 0.3, each: 1.3, tint: () => 0xc05060 });
  curtain(m, [[-0.4, 0, -10.95], [-23.4, 0, -10.95]], 0.02, 6.05, { deep: 0.42, tint: (y) => blend(tone(y), 0x5c2848, 0.25) });
}

/** Overhead: the curtains go on, drawn up from every wall to one ring, where a chandelier was. */
function roof(m: Mason, r: ShapeKit) {
  r.ceiling({ ...flat(0xa84848, 0.5), solid: 'wood' }, { y: 43.4 });
  const N = 36,
    [X, Z] = [2, 0],
    wall = (a: number): P => {
      const [dx, dz] = [Math.cos(a), Math.sin(a)],
        t = Math.min(dx > 0 ? (23.4 - X) / dx : (-23.4 - X) / dx, dz > 0 ? 15.4 / dz : -15.4 / dz);
      return [X + dx * t, 39.4, dz * t];
    },
    row = (i: number, t: number): P => {
      const a = (i / N) * Math.PI * 2,
        q = wall(a),
        h: P = [X + Math.cos(a) * 1.5, 43, Z + Math.sin(a) * 1.5];
      return [c.mix(h[0], q[0], t), c.mix(43, 39.4, t) - Math.sin(t * Math.PI) * 1.5 - (i % 2) * 0.7 * Math.sin(t * Math.PI), c.mix(h[2], q[2], t)];
    };
  for (let i = 0; i < N; i++)
    for (const [t0, t1] of [[0, 0.35], [0.35, 0.7], [0.7, 1]]) m.quad(row(i, t0), row(i + 1, t0), row(i + 1, t1), row(i, t1), { ...cloth, tint: c.shade(blend(0xc05c50, 0xff9c78, t1), i % 2 ? 1 : 0.8), glow: 0.5 }, [[0, t0 * 3], [0.5, t0 * 3], [0.5, t1 * 3], [0, t1 * 3]]);
  c.turned(m, X, 41.2, Z, [[0, 0.2], [0.3, 1], [0.8, 1.7], [1.9, 1.6]], 14, gilt, { caps: false });
}

/** The stalls follow the bleached walk. Three metres clear of its braid,
 * then up into the wings. The short bank rolls back down before the boxes. */
function stalls(m: Mason, runner: P[], east: number, south: number) {
  const west = -17, back = -15, apron = 11, grain = laid('plank'),
    wood: Coat = { tex: 'plank', tint: 0xb87468, solid: 'wood', cell: 5 },
    level = (a: number, b: number, n: number, s: number) => m.quad([a, 0, s], [b, 0, s], [b, 0, n], [a, 0, n], wood);
  level(-east, west, -south, south);
  level(0, east, -south, south);
  level(west, 0, -south, back);
  level(west, 0, apron, south);
  // The sill of the long rail runs into the wall. Carry the boards under
  // the hem there too, for a camera looking along the backs of the boxes.
  m.quad([-east, 0, south + 0.6], [east, 0, south + 0.6], [east, 0, south], [-east, 0, south], { ...wood, solid: false, cell: 99 });

  const rise = (x: number, z: number) => {
    let near = Infinity;
    for (let i = 1; i < runner.length; i++) {
      const [a, , b] = runner[i - 1], dx = runner[i][0] - a, dz = runner[i][2] - b,
        u = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
      near = Math.min(near, Math.hypot(x - a - u * dx, z - b - u * dz));
    }
    const end = Math.min(1, (x - west) / 5, -x / 5),
      // Keep the second balcony out of reach from the floor.
      wing = z < 0 ? Math.min(1.8, (near - 4.9) * 0.32, (z - back) * 0.45)
        : Math.min(1, (near - 4.9) * 0.44, (apron - z) * 0.6);
    return Math.max(0, wing) * end * end * (3 - 2 * end);
  };
  const rows = Array.from({ length: 1 - west }, (_, i) => Array.from({ length: 2 * (apron - back) + 1 }, (_, j): P => {
    const x = west + i, z = back + j / 2;
    return [x, rise(x, z), z];
  }));
  for (let i = 1; i < rows.length; i++) for (let j = 1; j < rows[i].length; j++) {
    const corners: [P, P, P, P] = [rows[i - 1][j], rows[i][j], rows[i][j - 1], rows[i - 1][j - 1]];
    m.quad(...corners, wood, corners.map(([x, , z]) => [x / grain, -z / grain]), { tint: corners.map(([, y]) => blend(wood.tint!, 0x804050, y / 1.8)) });
  }
  // Petals lie on the same diagonal as the boards, including at the rounded ends.
  return (x: number, z: number) => {
    if (x <= west || x >= 0 || z <= back || z >= apron) return 0;
    const i = Math.floor(x - west), j = Math.floor(2 * (z - back)), u = x - west - i, v = 2 * (z - back) - j,
      sw = rows[i][j + 1][1], ne = rows[i + 1][j][1];
    return u + v < 1 ? rows[i][j][1] * (1 - u - v) + sw * v + ne * u
      : rows[i + 1][j + 1][1] * (u + v - 1) + sw * (1 - u) + ne * (1 - v);
  };
}

/** Velvet worn pale across the crown and the front of the cushion. One chair
 * repeated in the room's existing batches, with a broad seat to land on. */
function chair(m: Mason, tint: number, fallen: boolean) {
  const frame: Coat = { ...board, solid: false, tint: 0x874852, glow: 0.18 },
    velvet: Coat = { ...cloth, tex: 'corduroy', tint, glow: 0.45, uv: 1.6 },
    worn = { ...velvet, tint: blend(tint, 0xffc49c, 0.4) },
    braid = { ...gilt, tint: 0xeca86c, glow: 0.42 },
    foot = fallen ? 0 : -0.28;
  for (const s of [-1, 1]) m.box(s * 0.39, foot, 0, 0.12, 0.25 - foot, 0.61, frame, fallen ? 't' : 'bt');
  const pad = (x: number): P[] => [[x, 0.2, -0.35], [x, 0.2, 0.37], [x, 0.25, 0.42],
    [x, 0.31, 0.42], [x, 0.36, 0.35], [x, 0.36, -0.35]],
    left = pad(-0.47), right = pad(0.47);
  for (const [i, coat] of [frame, braid, velvet, worn, worn].entries()) m.quad(left[i], right[i], right[i + 1], left[i + 1], coat);
  m.poly(left, velvet);
  m.poly(right.reverse(), velvet);
  m.quad([0.47, 0.2, -0.35], [-0.47, 0.2, -0.35], [-0.47, 0.36, -0.35], [0.47, 0.36, -0.35], frame);
  const section = (x: number, h: number): P[] => [
    [x, 0.24, -0.19], [x, h - 0.09, -0.245], [x, h - 0.05, -0.255],
    [x, h, -0.32], [x, h - 0.03, -0.42], [x, 0.22, -0.35],
  ];
  let prev = section(-0.46, 0.84);
  m.poly(prev, frame);
  for (const [x, h] of [[-0.32, 0.98], [0, 1.03], [0.32, 0.98], [0.46, 0.84]]) {
    const next = section(x, h);
    for (const [i, coat] of [velvet, braid, worn, frame, frame].entries()) m.quad(prev[i], next[i], next[i + 1], prev[i + 1], coat);
    prev = next;
  }
  m.poly(prev.reverse(), frame);
  m.quad([-0.052, 0.66, -0.216], [0, 0.60, -0.21], [0.052, 0.66, -0.216], [0, 0.72, -0.22], braid);
}

/** A sheet caught over the back, tucked into the seat and trailing down in folds. */
function cover(m: Mason, tint: number) {
  const linen = { ...cloth, tint, double: true, glow: 0.28 },
    fold = (i: number): P[] => {
      const x = (i - 3) * 0.17, h = 1.08 - 0.14 * (x / 0.51) ** 2,
        t = i % 2 ? 0.055 : 0, end = 0.04 + i * 0.023 + t;
      return [[x, 0.25 + t, -0.47 - t], [x, h, -0.45], [x, h + 0.02, -0.23], [x, 0.43 + t, -0.08],
        [x + 0.02, 0.38 + t, 0.44], [x + 0.05, end + 0.047, 0.51 + t], [x + 0.06, end, 0.52 + t]];
    };
  for (let j = 0; j < 6; j++) {
    const a = fold(j), b = fold(j + 1);
    for (let i = 0; i < a.length - 1; i++) m.quad(a[i], a[i + 1], b[i + 1], b[i], { ...linen, tint: c.shade(i === 5 ? 0xad7470 : tint, j % 2 ? 1 : 0.88) });
  }
}

function audience(m: Mason, runner: P[], boards: (x: number, z: number) => number) {
  const aisle = (x: number) => {
    const i = runner.findIndex((p) => p[0] >= x), [a, , b] = runner[i - 1], [u, , v] = runner[i];
    return c.mix(b, v, (x - a) / (u - a));
  };
  // A seat (o), a dust sheet (c) or a seat on its back (x).
  // The empty places make one gangway down the rake, across to the first box.
  // The short row faces the others from level boards, below the second jump.
  m.small(() => {
    for (const [row, offset, start, places] of [
      [0, -4.4, -16.6, 'ooo  ococooxooo'],
      [1, -6.9, -16.2, 'ocoo  oooocoox'],
      [2, -9.4, -15.7, 'ooxoo  ocoooo'],
      [3, 4.4, -17.9, 'oo   ooxoooccooo'],
    ] as const) for (let i = 0; i < places.length; i++) {
      const kind = places[i];
      if (kind === ' ') continue;
      const x = start + i * 1.05, z = aisle(x) + offset, y = boards(x, z),
        yaw = -Math.atan(aisle(x + 0.5) - aisle(x - 0.5)) + (offset > 0 ? Math.PI : 0),
        tint = [0xc84c62, 0xb44058, 0xd05c64, 0xac3650][(i + row) % 4];
      m.at(x, y, z, yaw, () => {
        if (kind === 'x') {
          // Toppled down the slope. Walk off the low end towards the aisle.
          const fall = boards(x + Math.sin(yaw) * 0.6, z + Math.cos(yaw) * 0.6) - y;
          c.tilted(m, 0, 0, 0, Math.PI, Math.atan(fall / 0.6), 0, () => {
            c.tilted(m, 0, 0.38, 0.4, 0.08, -Math.PI / 2, 0, () => chair(m, tint, true));
            m.clip(0, -0.1, -0.18, 0.94, 0.27, 0.85, 'wood');
            m.clip(0, -0.1, 0.12, 0.94, 0.89, 0.19, 'wood');
          });
          return;
        }
        chair(m, tint, false);
        m.clip(0, -0.27, 0.03, 0.95, 0.63, 0.74, 'cloth');
        m.clip(0, 0.35, -0.3, 0.92, 0.61, 0.2, 'cloth');
        if (kind === 'c') cover(m, row % 2 ? 0xd6a29a : 0xe4c8ae);
        // Braid and a tassel on the arm against the opening.
        for (const s of [-1, 1]) if (places[i + (offset > 0 ? -s : s)] === ' ') {
          const side = s * 0.48;
          m.box(side, 0.33, 0, 0.11, 0.23, 0.62, { ...board, solid: false, tint: 0x9c5460 }, 'b', gilt);
          c.turned(m, side, 0.14, 0.34, [[0, 0.08], [0.19, 0.03], [0.24, 0.06], [0.29, 0.02], [0.4, 0.02]], 5, gilt, { caps: false });
        }
      });
    }
  });
}

/** A length of the curtain that somebody let down over the rail of the box by the way out. After `#caught` a stitch has run in it, from the floor to the rail. */
function letDown(m: Mason, r: ShapeKit) {
  const [x, x0, x1, z, h] = [16.7, 13.7, 19.9, -10.08, 18],
    ran = r.flag('#caught'),
    w = 1.7,
    side = (from: number, to: number) => curtain(m, [[to, 0, z], [from, 0, z]], 0.02, h, { plain: true, deep: 0.3, each: 1.1, thin: true });
  if (ran) {
    side(x0, x - w / 2);
    side(x + w / 2, x1);
    k.run(m, r, x, 0, z + 0.32, w, h, { tint: tone, deep: 0.95, cloth: { tex: 'corduroy', uv: 1.6 }, floor: { tex: 'plank', tint: 0xb87468 } });
  } else side(x0, x1);
  // Over the rail, and what there is left of it on the boards behind.
  const n = 6,
    over: [number, number][] = [[18, -9.76], [18.042, -10.5], [18.036, -11.2], [18.03, -11.7], [18.02, -12.5]];
  for (let i = 0; i < n; i++)
    for (let j = 1; j < over.length; j++) {
      const [a, b] = [c.mix(x0, x1, i / n), c.mix(x0, x1, (i + 1) / n)],
        [[y, q], [v, g]] = [over[j - 1], over[j]];
      m.quad([a, y, q], [b, y, q], [b, v, g], [a, v, g], { ...cloth, tex: 'corduroy', tint: c.shade(tone(18), i % 2 ? 0.94 : 1.06), glow: 0.36 });
    }
}

/** 48 x 44 x 32. In at the west, y 0; on to the Creel at the north, y 18. */
export function gallery(m: Mason, r: ShapeKit) {
  const n = r.doors['cr-thrums'].at,
    w = r.doors['th-10'].at,
    hidden: Coat = { ...flat(0x6c3444, 0.4), solid: 'cloth' };
  for (const s of ['n', 'e', 'w'] as const) r.wall(s, hidden, { reveal: { ...board, tint: 0xd8a078 } });
  // The window. What is out there is the Fringe: white, and the last of the threads against it.
  const [x0, x1, y0, y1] = [-3, 15, 12.4, 29];
  r.daylight();
  r.wall('s', hidden, { to: y0 });
  r.wall('s', hidden, { from: y1 });
  onWall(r, m, 's', () => {
    m.quad([-24, y0, 0], [x0, y0, 0], [x0, y1, 0], [-24, y1, 0], hidden);
    m.quad([x1, y0, 0], [24, y0, 0], [24, y1, 0], [x1, y1, 0], hidden);
    for (let i = 0; i < 8; i++) {
      const [p, q] = [c.mix(y0, y1, i / 8), c.mix(y0, y1, (i + 1) / 8)];
      m.quad([x0 - 1, p, -0.4], [x1 + 1, p, -0.4], [x1 + 1, q, -0.4], [x0 - 1, q, -0.4], flat(blend(0xfff4e0, 0xd0e2f8, i / 9)));
    }
    m.clip((x0 + x1) / 2, y0, -0.3, x1 - x0, y1 - y0, 0.2, 'cloth');
    // Its frame, and two bars.
    for (const x of [x0, x1]) m.box(x, y0, -0.1, 0.5, y1 - y0, 0.7, { ...board, cell: 5 }, 'tb');
    m.box((x0 + x1) / 2, y0 - 0.3, 0.05, x1 - x0 + 0.8, 0.35, 1.1, { ...board, cell: 5 });
    for (const x of [3, 9]) m.box(x, y0, -0.2, 0.26, y1 - y0, 0.26, { ...board, solid: false, cell: 9, tint: 0xe8b890 }, 'tb');
    m.box((x0 + x1) / 2, 20.4, -0.2, x1 - x0, 0.26, 0.26, { ...board, solid: false, cell: 9, tint: 0xe8b890 }, 'ew');
    // Some of the threads have got in, and are at rest.
    c.strands(m, [x0 + 0.4, y1, 0.3], [x1 - 0.4, y1, 0.3], 6, { tint: 0xffe8c8, wide: 1.8 });
  });
  const far = silhouettes(m, r, 1, -0.37);
  far.line('s', [[x0, 15.2], [4, 16.4], [9, 19.6], [x1, 25]], 0.7, 0xe6dcea);
  for (const [x, w, y] of [[-0.6, 1.1, 19], [5.4, 1.7, 21.6], [7.6, 0.8, 24], [12, 1.4, 20.6]]) far.band('s', [[x - w * 0.5, y + 7, 29], [x - w * 0.6, y + 5, 29], [x - w * 0.9, y, 29], [x + w * 0.6, y - 1, 29], [x + w * 0.5, y + 7, 29]], 0xf0dcd8);
  for (let i = 0; i < 4; i++) r.mark('sun', -(x0 + ((i + 0.5) * (x1 - x0)) / 4), 20.7, 14.2, 3.4);
  // The house curtain: from the west door round by the window and the boxes to the way out, and from the door the other way.
  const a = 4.6,
    arc = (x: number, z: number, q: number, from: number): P[] => [0, 1, 2, 3, 4].map((i): P => [x + Math.cos(((from - i * 22.5) * Math.PI) / 180) * q, 0, z + Math.sin(((from - i * 22.5) * Math.PI) / 180) * q]),
    [E, S] = [23.4, 15.4];
  // West wall south of the door, the corner, the south wall with its window, the corner, and the east up to the red cloth.
  const south: P[] = [[-E, 0, w[2] + 2], ...arc(-E + a, S - a, a, 180), ...arc(E - a, S - a, a, 90), [E, 0, -4.8]],
    len = (list: P[]) => list.slice(1).reduce((s, p, i) => s + c.dist(list[i], p), 0),
    first = len(south.slice(0, 6));
  curtain(m, south, 0.02, 41, { gaps: [[first + (-15.4 + E - a), first + (3.4 + E - a), 12.2, 29.4]] });
  curtain(m, [[E, 0, -11.2], [E, 0, -S]], 0.02, 17.4, {});
  curtain(m, [[E, 0, -11.2], [E, 0, -S]], 18.1, 41, {});
  curtain(m, [[E, 0, -S], [n[0] + 1.9, 0, -S]], 18.1, 41, {});
  curtain(m, [[n[0] + 1.9, 0, -S], [n[0] - 1.9, 0, -S]], 22, 41, {});
  curtain(m, [[E, 0, -S], [12.3, 0, -S]], 0.02, 17.4, {});
  curtain(m, [[-0.5, 0, -S], [-E, 0, -S]], 6.1, 41, {});
  curtain(m, [[-E, 0, -S], [-E, 0, w[2] - 2]], 0.02, 41, {});
  curtain(m, [[-E, 0, w[2] - 2], [-E, 0, w[2] + 2]], 4, 41, {});
  roof(m, r);
  sheets(m);
  shears(m, r);

  // The floor: wine-dark boards, and down the middle what the light has bleached, from the door to the first box.
  const runner: P[] = c.spline([[-23, 0, 0.3], [-19, 0, 0.6], [-14.5, 0, 3.4], [-8, 0, 3.4], [-1, 0, 1.4], [1.5, 0, 1]], 64);
  const boards = stalls(m, runner, E, S);
  audience(m, runner, boards);
  const band = (tint: number): Coat => ({ ...cloth, tint, glow: 0.22 });
  c.strip(m, c.beside(runner.map(([x, , z]): P => [x, 0.03, z]), 3.8, 0), [[0, 0.13, band(GOLD)], [0.13, 0.87, band(0xf8d8c0)], [0.87, 1, band(GOLD)]], { size: 4 });
  // What was thrown when the curtain came down: petals, no bigger than a hand, where nobody walks.
  const petals = c.chance(m, 6, 1, 6);
  for (let i = 0; i < 90; i++) {
    const [x, z, s, t] = [-21 + petals() * 42, 2 + (petals() < 0.5 ? -1 : 1) * (2.4 + petals() * 10), 0.05 + petals() * 0.07, petals() * 6];
    if (z > -9.4 && z < 15) m.at(x, 0.02 + (x > 1.8 && x < 10.2 ? 2.06 : boards(x, z)), z, t, () => m.quad([-s, 0.02, s * 0.8], [s * 1.2, 0.05, s * 0.4], [s, 0.01, -s], [-s * 0.6, 0.06, -s * 0.7], { ...flat(c.pick(petals, [0xd8485c, 0xf08c8c, 0xc83c44, 0xffc4a8]), 0.5), double: true }));
  }
  // The rail across the floor is dressed for a first night: swags along both its sides, caught up with gold.
  for (const [x, s] of [[1.95, -1], [10.05, 1]] as const) {
    const n = 9,
      [z0, z1] = [-9.4, 15.2],
      out = x + s * 0.5;
    c.tube(m, [[out - s * 0.12, 2.1, z0], [out - s * 0.12, 2.1, z1]], 0.1, gilt, { n: 5 });
    for (let i = 0; i < n; i++) {
      const [a, b] = [c.mix(z0, z1, i / n), c.mix(z0, z1, (i + 1) / n)],
        aisle = s < 0 && i === 3,
        dip = (t: number) => 2 - Math.sin(t * Math.PI) * (aisle ? 0.14 : 0.86 + (i % 2) * 0.12);
      if (aisle) {
        // A piece of the runner has gone over the low rail. The footlights
        // stand either side of the place worn pale by crossing it.
        const turn: P[] = [[1.32, 0.04, 0.45], [1.32, 0.24, 0.45], [1.35, 1.96, 0.45], [1.47, 2.18, 0.45], [1.83, 2.18, 0.45], [2.38, 2.1, 0.45], [4.18, 2.1, 0.45]];
        for (let j = 1; j < turn.length; j++) {
          const [x0, h0, z] = turn[j - 1], [x1, h1] = turn[j];
          for (const [p, q, tint] of [[-1.12, -0.98, GOLD], [-0.98, 0.98, 0xeab99a], [0.98, 1.12, GOLD]])
            m.quad([x0, h0, z + p], [x0, h0, z + q], [x1, h1, z + q], [x1, h1, z + p], { ...cloth, double: true, tint, glow: 0.38 });
        }
        for (const z of [a, b]) {
          c.turned(m, 1.19, 0, z, [[0, 0.28], [0.14, 0.22], [0.21, 0.12], [0.32, 0.24]], 10, gilt, { caps: 'top' });
          c.turned(m, 1.19, 0.31, z, [[0, 0.2], [0.13, 0.19], [0.23, 0.11], [0.26, 0.02]], 10, flat(CREAM, 1.25), { caps: 'top' });
          m.lamp(0.94, 0.64, z, 0xffbc80, 4.6, 2.8);
        }
      }
      for (let j = 0; j < 6; j++) {
        const [t, u] = [j / 6, (j + 1) / 6],
          p = (t: number, y: number, o: number): P => [out + s * o * Math.sin(t * Math.PI), y, c.mix(a, b, t)];
        for (const [f, g, k0] of [[0, 0.45, 1], [0.45, 1, 0.8]] as const) {
          const y = (t: number, f: number) => c.mix(2.06, dip(t), f);
          m.quad(p(t, y(t, g), 0.16), p(u, y(u, g), 0.16), p(u, y(u, f), 0.05 + f * 0.24), p(t, y(t, f), 0.05 + f * 0.24), { ...cloth, tint: c.shade(0xf09468, k0 * (j % 2 ? 1 : 0.86)), glow: 0.36, double: true }, [[t * 2, g], [u * 2, g], [u * 2, f], [t * 2, f]]);
        }
        m.quad(p(t, dip(t) - 0.09, 0.18), p(u, dip(u) - 0.09, 0.18), p(u, dip(u) + 0.03, 0.18), p(t, dip(t) + 0.03, 0.18), { ...gilt, double: true });
      }
      if (i) c.turned(m, out + s * 0.08, 1.02, a, [[0, 0.17], [0.62, 0.1], [0.7, 0.15], [0.86, 0.11], [1, 0.03]], 6, gilt, { caps: false });
    }
  }
  // The way in has its frame, or there would be bare wall on both sides of it.
  onWall(r, m, 'w', () => {
    const x = -w[2];
    for (const s of [-1, 1]) {
      m.box(x + s * 1.72, 0, 0.32, 0.84, 4.1, 0.64, { ...board, tint: 0xd89470 }, 'nb');
      m.box(x + s * 1.72, 0, 0.36, 0.94, 0.42, 0.72, { ...board, tint: 0x9c5c50 }, 'nb');
    }
    m.box(x, 3.5, 0.34, 4.5, 0.7, 0.7, { ...board, tint: 0xd89470, solid: false }, 'n');
    m.box(x, 4.2, 0.36, 4.8, 0.18, 0.84, gilt, 'n');
  });

  // Boxes: up the south side on foot, then nothing but rings.
  for (const [side, x, y, wide, d] of [['s', 14, 2.2, 6, 4], ['s', 7, 4.4, 5, 4], ['s', 0.4, 6.6, 5, 4], ['s', -7, 8.8, 6, 4.4]] as const) box(m, r, side, x, y, wide, d);
  box(m, r, 'n', n[0] + 2.4, n[1], 12.8, 5, [13.7, 19.9]);
  box(m, r, 'e', 6, 15, 7, 4.6);
  // The cloth turns back on itself here. Light catches the pile on the folds
  // polished by boots, but hardly reaches the recess behind them.
  fold(m, r, 'e', -8, 0, n[1], { deep: 2.8, tall: 1, tint: 0xb84038, tex: 'corduroy', stitch: false });
  onWall(r, m, 'e', () => {
    m.quad([-9.7, 0, 0.7], [-6.3, 0, 0.7], [-6.3, 41, 0.9], [-9.7, 41, 0.9], { ...cloth, tint: 0x681e31, glow: 0.11, cell: 2 });
    m.quad([-10.4, n[1] + 2.4, 1.2], [-5.6, n[1] + 2.4, 1.2], [-5.8, 41, 1], [-10.2, 41, 1], { ...cloth, tint: 0xf05038, glow: 0.5, cell: 9 });
  });

  onWall(r, m, 'e', () => {
    for (const side of [-1, 1]) {
      const x = -8 + side * 1.95, h = n[1] + (side > 0 ? 2.6 : 0);
      for (let j = -2; j <= 2; j++) {
        const angle = j * 0.59;
        c.tube(m, Array.from({ length: 15 }, (_, i): P => [
          x + 0.41 * Math.sin(angle), i * h / 14, 2.8 + 0.47 * Math.cos(angle) + 0.04 * Math.sin(i * 1.7 + j),
        ]), 0.14, { ...cloth, tex: 'corduroy', tint: j === -side ? 0xf58458 : j % 2 ? RED : 0xba3934, glow: 0.22 }, { n: 7 });
      }
      for (let i = 0; i < 5; i++) {
        const y = 0.32 + (i + (side > 0 ? 0.5 : 0)) * 3.9;
        if (y > h - 0.5) continue;
        c.tube(m, [[x - side * 0.47, y + 0.18, 2.45], [x - side * 0.51, y, 3.03], [x, y - 0.09, 3.48], [x + side * 0.5, y, 3.03], [x + side * 0.48, y + 0.16, 2.46]], 0.058, { ...gilt, tex: 'twist', tint: 0xe0ad84 }, { n: 6 });
      }
    }
  });
  m.lamp(19.6, 3.5, -8.7, 0xffb078, 6, 2.9);
  m.lamp(20.1, 17.6, -8.6, 0xffd4a4, 7, 2.35);

  // Rings on their lines, and the rods the audience hangs from.
  for (const p of [[-7, 20, 1], [5, 17.8, 4], [12.6, 23, -7.4], [18, 24, 5]] as P[]) {
    r.mark('ring', ...p);
    m.bar([p[0], p[1] + 0.5, p[2]], [p[0], 40.6, p[2]], 0.09, { ...gilt, tint: 0xffdca0 }, 4);
  }
  for (const p of [[-14, 30, -2], [-2, 33, 6], [6, 32, -6], [15, 34, 3], [2, 35, 0]] as P[]) {
    r.mark('perch', ...p);
    m.bar([p[0] - 1.8, p[1] + 0.3, p[2]], [p[0] + 1.8, p[1] + 0.3, p[2]], 0.13, gilt, 6);
    for (const s of [-1, 1]) m.bar([p[0] + s * 1.6, p[1] + 0.3, p[2]], [p[0] + s * 0.5, 42.6, p[2]], 0.05, { ...gilt, tint: 0xffdca0 }, 3);
  }
  dolls(m, [-23.2, 24, -6], [-4, 30, -15.2], CREAM);
  dolls(m, [-21, 13, 12], [-9, 18, 14], 0xd4dcf0, { h: 1.1 });
  letDown(m, r);
  marks(r, 'hoard', [[21, 15, 5]]);
  r.mark('bed', -20, 0, -7, Math.PI / 2);

  /* Light: the window, and where it falls; the hoard; a lamp by each way. */
  m.lamp(-6, 21, 9, 0xfff0d8, 36, 3.6);
  m.lamp(16, 8, -8, 0xffd0a0, 24, 5);
  m.lamp(17, 25, -7, 0xffd0a0, 22, 5);
  m.lamp(21, 17, 5, 0xffcc60, 11, 3);
  r.halo(21, 15.9, 5, 0xffcf60, 7, 0.7, 0.12);
  m.lamp(0, 32, 0, 0xffc0a0, 30, 1.6);
  k.light(m, r, -20.9, 0, -3.7, { kind: 'post', power: 2.6 });
  // And one over the bed, let down from the roof on a line, as the rings are: this corner is somebody's.
  m.bar([-20.2, 6.4, -7], [-20.2, 40.6, -7], 0.06, { ...gilt, tint: 0xffdca0 }, 4);
  k.light(m, r, -20.2, 6.5, -7, { kind: 'hang', drop: 1.2, size: 1.7, power: 6, reach: 17 });
  r.halo(-20.2, 5.3, -7, 0xffc478, 7, 0.45, 0.1);
  k.light(m, r, w[0] + 1.8, 0, w[2] + 2.7, { kind: 'post', power: 2.6 });
  k.light(m, r, n[0] - 1.6, n[1], n[2] + 4.4, { kind: 'post', power: 2.4 });
  for (const [x, y] of [[-16.2, 2.2], [-9, 4.4], [4.6, 8.8]]) k.light(m, r, x, y, 14.4, { kind: 'post', h: 2.2, power: 1.8, reach: 8 });
}
