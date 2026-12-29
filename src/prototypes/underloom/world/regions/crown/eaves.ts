/**
 * The Eaves: a roof torn open like a book. In by a gully between two slopes of wet slate, dark, water coming down it, and gold on the lead at its end.
 * There the slope on the left has been ripped off its rafters, and behind it the great roof and the mill's gable have gone in the same tear, from the
 * foot to the top: what is left stands to both sides of it, and in the middle there is the King Post, the masts, and the valley under them.
 *
 *   the gully     x 12.2 to 14.4, up from the door (y 0, z 22) to the leads (y 4, z 8.5)
 *   the saddle    the roof on its west: whole in the south, bare rafters in the north; under its torn end somebody has slung a sail
 *   the leads     y 4: the corner, the copper rod, and the edge
 *   the launder   copper, y 4 to 10, to the upper door in what is left of the mill's corner; under it, on the same truss, the tie beam down to the lower one
 *   the page      the great roof's slates, east of the tear: up to the ledge at y 16.7
 *   the gable     its empty windows carry a stair to y 30; there the tear goes through it, and one jumps, with the wind behind one
 */
import { drape } from '../../kits/line';
import { b, beam, bears, c, chance, dark, deck, deco, dist, duck, iron, k, knee, lead, mix, mixP, porch, rod, shade, slab, slates, timber, tube, turned, wall, type Coat, type Kit, type Mason, type P } from './roof';
import { GREEN, SILL, spill, tie, tongue, wet } from './mouths';

const W = Math.PI / 2,
  /** One sheet of slates or boards, metres. */
  S = 2.4,
  /** Rafters against the light: as good as black, and wet. */
  black: Coat = { ...timber, tint: 0x5c5654, cell: 6 },
  boards: Coat = { ...duck, tint: 0x8c8782 },
  /** Copper that water has run over every day since: the only metal up here that is bright. */
  bright: Coat = { tex: 'brass', tint: 0xff9a56, solid: 'metal', cell: 2.2, glow: 0.12 },
  stone: Coat = { ...wall, tint: 0xb4b8bc, cell: 2.6 };

type Run = [from: number, to: number];
/** What is left of a stretch once these others are out of it. */
const minus = (run: Run, others: Run[]) =>
  others.reduce<Run[]>((left, [p, q]) => left.flatMap(([a, e]) => (q <= a || p >= e ? [[a, e] as Run] : ([[a, p], [q, e]] as Run[]).filter(([s, t]) => t - s > 0.004))), [run]);
/**
 * Slates on boards, in courses, between four corners: low left, low right, high right, high left, seen from outside. `runs` says from where to where a course
 * goes (0..1 along it), so that a torn roof is torn the way slates tear. It has a thickness, and boards underneath.
 */
function courses(m: Mason, [A, B, C, D]: [P, P, P, P], n: number, runs: (row: number, v: number) => Run[], o: { coat?: Coat; under?: boolean; each?: number; thick?: number } = {}) {
  const coat = { ...(o.coat ?? slates), cell: 99 },
    at = (u: number, v: number): P => mixP(mixP(A, B, u), mixP(D, C, u), v),
    wide = Math.max(dist(A, B), dist(D, C)),
    high = Math.max(dist(A, D), dist(B, C)),
    e1 = B.map((q, i) => q - A[i]),
    e2 = D.map((q, i) => q - A[i]),
    n0 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]],
    l = Math.hypot(...n0),
    t = o.thick ?? 0.2,
    in_ = (p: P): P => p.map((q, i) => q - (n0[i] / l) * t) as P,
    rows = Array.from({ length: n }, (_, j) => runs(j, (j + 0.5) / n)),
    edge = deco({ ...dark, tint: 0x565254 });
  rows.forEach((row, j) => {
    const [v0, v1] = [j / n, (j + 1) / n];
    for (const [a, e] of row) {
      const cells = Math.max(1, Math.round(((e - a) * wide) / (o.each ?? 2.2)));
      for (let i = 0; i < cells; i++) {
        const [u0, u1] = [a + ((e - a) * i) / cells, a + ((e - a) * (i + 1)) / cells],
          uv = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [(u * wide) / S, (v * high) / S] as [number, number]),
          q = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
        const moss = 0.97 + 0.065 * Math.sin(2 * j + i * 4.75) - 0.09 * Math.sin(5 * u0 + 2 * v0);
        m.quad(q[0], q[1], q[2], q[3], { ...coat, tint: shade(coat.tint ?? 0xffffff, moss) }, uv);
        if (o.under !== false) m.quad(in_(q[1]), in_(q[0]), in_(q[3]), in_(q[2]), { ...boards, cell: 99, solid: false }, [uv[1], uv[0], uv[3], uv[2]]);
      }
      if (o.under === false) continue;
      // Its thickness, wherever it ends in the air.
      const side = (p: P, q: P) => m.quad(in_(p), in_(q), q, p, edge);
      side(at(a, v1), at(a, v0));
      side(at(e, v0), at(e, v1));
      for (const [p, q] of minus([a, e], rows[j - 1] ?? [])) side(at(p, v0), at(q, v0));
      for (const [p, q] of minus([a, e], rows[j + 1] ?? [])) side(at(q, v1), at(p, v1));
    }
  });
}
/** A timber that broke: from where it is held to where it isn't, and there it is all splinters. */
function snapped(m: Mason, a: P, e: P, w: number, h: number, coat: Coat = black) {
  beam(m, a, e, w, h, coat);
  const l = dist(a, e),
    d = e.map((q, i) => (q - a[i]) / l),
    r = chance(m, ...e, 71),
    flat = Math.hypot(d[0], d[2]) || 1,
    s = [d[2] / flat, 0, -d[0] / flat];
  for (let i = 0; i < 3; i++) {
    const off = ((i - 1) * w) / 3.2,
      up = (r() - 0.5) * h * 0.5,
      long = 0.35 + r() * 0.6,
      p: P = [e[0] + s[0] * off - d[0] * 0.05, e[1] + up - d[1] * 0.05, e[2] + s[2] * off - d[2] * 0.05];
    m.bar(p, [p[0] + d[0] * long, p[1] + d[1] * long + (r() - 0.5) * 0.12, p[2] + d[2] * long], Math.min(w, h) * 0.24, deco({ ...coat, tint: shade(coat.tint!, 1.4) }), 3, 0.02);
  }
}
/** Where the tear goes, along the great roof: x of its two lips at a depth z. */
const tear = { east: (z: number) => 0.4 + z * 0.06, west: (z: number) => -8.6 - z * 0.1 };
/** The great roof is one plane, tear or no tear. */
export const FOOT = 0.5,
  LEADS = 4,
  LEDGE = 16.7,
  RISE = (LEDGE - LEADS) / 16.5,
  roofY = (z: number) => LEADS + (FOOT - z) * RISE;
/** The launder, along the middle of its floor. It leaves the tie at once, and from the leads one looks in between the two at the mouths they go to. */
export const LAUNDER: [P, P] = [[0.9, 4.02, 4.6], [-14.1, 10.03, 13.9]];
/** The gully's floor. */
export const GULLY: [P, P] = [[13.3, 0.02, 21], [13.3, LEADS, 8.5]];
/** Where the tear goes through the gable: the two edges one jumps between, and the rope with the ribbons over it. */
export const GAP = { from: -1.6, to: -5.4, y: 30, z: -19.8 };

/** A trough of bright copper on sleepers, for the water off all this. */
function launder(m: Mason) {
  const [a, e] = LAUNDER,
    w = 1.9,
    l = dist(a, e),
    d = e.map((q, i) => (q - a[i]) / l),
    flat = Math.hypot(d[0], d[2]),
    s = [-d[2] / flat, d[0] / flat],
    at = (t: number, side: number, up: number): P => [a[0] + d[0] * t + s[0] * side, a[1] + d[1] * t + up, a[2] + d[2] * t + s[1] * side],
    // It has no end down there: its sides are beaten flat over the last two metres, and it goes on as a tongue on the lead.
    cuts = [0, 0.5, 1.1, 1.9, ...Array.from({ length: 6 }, (_, i) => 1.9 + ((l - 1.9) * (i + 1)) / 6)],
    rim = (t: number) => mix(0.025, 0.44, Math.min(1, t / 1.9) ** 0.8);
  for (let i = 0; i < cuts.length - 1; i++) {
    const [t0, t1] = [cuts[i], cuts[i + 1]],
      uv = (x: number, t: number): [number, number] => [x / S, t / S],
      up_ = (y: number, t: number) => (y === 0.44 ? rim(t) : y),
      strip = (x0: number, y0: number, x1: number, y1: number, coat: Coat, flip = false) => {
        const q: [P, P, P, P] = [at(t0, x0, up_(y0, t0)), at(t0, x1, up_(y1, t0)), at(t1, x1, up_(y1, t1)), at(t1, x0, up_(y0, t1))],
          v = [uv(x0 + y0, t0), uv(x1 + y1, t0), uv(x1 + y1, t1), uv(x0 + y0, t1)];
        if (flip) m.quad(q[1], q[0], q[3], q[2], coat, [v[1], v[0], v[3], v[2]]);
        else m.quad(q[0], q[1], q[2], q[3], coat, v);
      };
    // Floor, the two sides seen from in it, and all of it from without.
    strip(-w / 2, 0, w / 2, 0, bright);
    for (const q of [-1, 1]) {
      // The side has a rim as broad as a hand, for whoever comes up at it from the beam below.
      const [in_, up, out] = [(q * w) / 2, q * (w / 2 + 0.05), q * (w / 2 + 0.24)];
      strip(in_, 0, up, 0.44, { ...bright, tint: 0xffcf8a, solid: false }, q < 0);
      strip(up, 0.44, out, 0.44, { ...bright, tint: 0xffdca0 }, q < 0);
      strip(out, -0.12, out, 0.44, { ...bright, tint: 0xd8904a, glow: 0.05 }, q > 0);
    }
    strip(-w / 2 - 0.24, -0.12, w / 2 + 0.24, -0.12, { ...boards, cell: 3 }, true);
  }
  // Its sides, where they are cut off.
  for (const q of [-1, 1]) for (const t of [0, l]) m.quad(at(t, (q * w) / 2, 0), at(t, q * (w / 2 + 0.24), -0.12), at(t, q * (w / 2 + 0.24), rim(t)), at(t, q * (w / 2 + 0.05), rim(t)), deco({ ...bright, tint: 0xc07c40, double: true, cell: 99 }));
  tongue(m, (t, side) => [a[0] + (d[0] / flat) * t + s[0] * side, LEADS, a[2] + (d[2] / flat) * t + s[1] * side], w);
  // Two seams, where the sheets lap.
  for (const t of [1.9, 1.9 + (l - 1.9) / 2]) m.quad(at(t - 0.09, -w / 2, 0.012), at(t - 0.09, w / 2, 0.012), at(t + 0.09, w / 2, 0.012), at(t + 0.09, -w / 2, 0.012), deco({ ...bright, tint: 0x9a5a34, cell: 99 }));
  // Sleepers, on two raking spars.
  for (const q of [-1, 1]) beam(m, at(-0.1, q * 0.62, -0.5), at(l, q * 0.62, -0.5), 0.26, 0.46, black);
  for (let i = 0; i <= 8; i++) beam(m, at((i / 8) * (l - 0.4) + 0.2, -1.25, -0.2), at((i / 8) * (l - 0.4) + 0.2, 1.25, -0.2), 0.2, 0.17, deco(black));
  return at;
}

/** 36 x 36 x 44. */
export function eaves(m: Mason, r: Kit) {
  r.mark('spawn.kr-stair', 13.3, 0.52, 19.6, Math.PI);
  r.mark('spawn.kr-1', -10.7, 30.05, -19.62, 1.5);
  gully(m, r);
  leads(m, r);
  page(m);
  gable(m, r);
  corner(m, r);
  k.stackpots(m, 14.8, roofY(-10), -10, 4.4, { deep: 3 });
  r.mark('kite', -4, 24, 4);
  for (const p of [[4, 24, -4], [-12, 20, 8]]) r.mark('den', p[0], p[1], p[2]);

}

const RIDGE = { x: 7.5, y: 9.6 },
  /** The saddle's two slopes are drawn as if they went on to here; both are torn before that. */
  END = 7,
  SOUTH = 21.9;
const down = (z: number) => ((GULLY[0][2] - z) / (GULLY[0][2] - GULLY[1][2])) * LEADS;

/** In by the door, and the two slopes one walks up between. */
function gully(m: Mason, r: Kit) {
  const wet: Coat = { ...lead, tint: 0xa8b2bc, cell: 1.5 },
    { x: RX, y: TOP } = RIDGE,
    deepest = Math.max(0, down(SOUTH));
  porch(m, r, 'kr-stair', { side: 1.4, lamp: false, high: 0.5 });
  c.ramp(m, GULLY[0], GULLY[1], 2.9, 0.4, wet);
  slab(m, 11.8, 20.9, 14.8, 21.98, 0.02, wet, { lip: false });
  // The light that comes in over the torn edge, and lies on the wet lead at the end of all this dark like something one could pick up.
  const lies = (x: number, z: number): P => [x, down(z) + 0.02, z],
    sun: Coat = deco({ ...lead, tint: 0xffb866, glow: 1.3, cell: 2 });
  for (const [z0, z1, w0, w1] of [[12.9, 11.6, 0.14, 0.6], [11.6, 10.4, 0.6, 1], [10.4, 8.52, 1, 1]]) m.quad(lies(14.7 - 2.8 * w0, z0), lies(14.7, z0), lies(14.7, z1), lies(14.7 - 2.8 * w1, z1), sun);
  m.quad([11.9, LEADS + 0.02, 8.5], [14.68, LEADS + 0.02, 8.5], [14.3, LEADS + 0.02, 6.4], [9.6, LEADS + 0.02, 6.4], sun);
  m.quad([9.6, LEADS + 0.02, 6.4], [14.3, LEADS + 0.02, 6.4], [13.6, LEADS + 0.02, 4.4], [5.2, LEADS + 0.02, 4.4], sun);
  // The ends of the old roof ties come through the slate. One still spans
  // the gully. The next has rotted through where the water ran along it.
  for (const [z, h, broken] of [[17.5, 4.85, 0], [12.94, 5.85, 1]]) {
    const x = 12.25 - 4.75 * (h - down(z)) / (TOP - down(z));
    const a: P = [x - 0.5, h, z], e: P = [16.5, h - 0.24, z + 0.22];
    if (broken) {
      snapped(m, a, [11.98, h - 0.12, z], 0.38, 0.46);
      snapped(m, e, [14.43, h - 0.31, z + 0.13], 0.38, 0.46);
    } else beam(m, a, e, 0.38, 0.46, black);
    for (const [f, t] of [[x + 0.38, 11.96], [15.14, 14.54]]) {
      beam(m, [t, down(z) + 0.25, z], [f, h - 0.08, z + 0.09], 0.29, 0.34, black);
      for (const y of [0.26, 0.71]) {
        const q = mixP([t, down(z) + 0.25, z], [f, h - 0.08, z + 0.09], y);
        m.box(...q, 0.44, 0.15, 0.39, k.copper);
        m.bar([q[0], q[1] + 0.07, q[2] + 0.17], [q[0], q[1] + 0.07, q[2] + 0.24], 0.054, bright, 6);
      }
    }
  }
  // Two folded seams running up the valley. Feet and the water polish the copper.
  for (const s of [-1, 1]) {
    const x = 13.3 + s * 1.06;
    beam(m, [x, 0.04, 21], [x, LEADS + 0.03, 8.5], 0.12, 0.12, k.copper);
    for (let j = 0; j < 7; j++) {
      const z = 20.5 - j * 1.92;
      beam(m, [x - 0.15, down(z) + 0.065, z], [x + 0.15, down(z) + 0.065, z], 0.1, 0.08, bright);
    }
  }
  // A split gutter is still tied to the projecting rafters. Its broken mouth
  // catches the first bit of sky one sees from the stair.
  const run = (t: number, v: number): P => [16.65 - 0.75 * t - 0.36 * v, 8.74 - t * 1.6 - 0.24 * Math.sin(Math.PI * v), 21.5 - t * 12.6];
  for (let i = 0; i < 7; i++) {
    const t = i / 7;
    for (let j = 0; j < 4; j++) {
      const v = j / 4;
      const a = run(t, v), b = run(t + 1 / 7, v), d = run(t, v + 0.25), e = run(t + 1 / 7, v + 0.25);
      const lower = ([x, y, z]: P): P => [x, y - 0.06, z];
      m.quad(a, b, e, d, k.copper);
      m.quad(lower(b), lower(a), lower(d), lower(e), { ...k.copper, tint: 0x769586 });
      if (i === 6) m.quad(b, lower(b), lower(e), e, bright);
    }
    const [x, y, z] = run(t, 0.5);
    beam(m, [17.55, y - 0.96, z], [x - 0.2, y, z], 0.17, 0.19, black);
    beam(m, [17.55, y, z], [x - 0.32, y, z], 0.22, 0.15, black);
  }
  for (const v of [0, 1]) m.bar(run(0, v), run(1, v), 0.06, bright, 6);
  // East: up to a verge at the edge of everything.
  for (const [n, z] of [[7.4, 14.6], [14.6, SOUTH]]) courses(m, [[14.35, Math.max(0, down(n)) - 0.05, n], [14.35, Math.max(0, down(z)) - 0.05, z], [17.45, TOP + 0.6, z], [17.45, TOP + 0.6, n]], 8, () => [[0, 1]], { under: false });
  courses(m, [[14.35, LEADS - 0.05, -2], [14.35, LEADS - 0.05, 7.4], [17.45, TOP + 0.6, 7.4], [17.45, TOP + 0.6, -2]], 7, () => [[0, 1]], { under: false, coat: { ...slates, tint: 0xffd296, glow: 0.12 } });
  m.box(17.66, 0, 9.9, 0.56, TOP + 0.95, 24, { ...stone, cell: 6 }, 'b', { ...lead, cell: 6 });
  // West: the saddle. The higher, the further back it is torn, and on its far side more than on this.
  const long = SOUTH - END,
    east = (j: number, v: number) => (SOUTH - (8.8 + v * 1.6 + Math.sin(j * 2.3) * 0.5)) / long,
    west = (j: number, v: number) => (SOUTH - (13.6 - v * 3.2 + Math.sin(j * 1.9 + 1) * 0.6)) / long;
  courses(m, [[12.25, deepest - 0.05, SOUTH], [12.25, down(END) - 0.05, END], [RX, TOP, END], [RX, TOP, SOUTH]], 9, (j, v) => [[0, east(j, v)]]);
  courses(m, [[2.5, 3.4, END], [2.5, 3.4, SOUTH], [RX, TOP, SOUTH], [RX, TOP, END]], 9, (j, v) => (j === 2 ? [[1 - west(j, v), 0.62], [0.7, 1]] : j === 3 ? [[1 - west(j, v), 0.66], [0.73, 1]] : [[1 - west(j, v), 1]]));
  k.ridge(m, [RX, TOP + 0.14, SOUTH - 0.1], [RX, TOP + 0.14, 12.2], 0.5, { finials: false });
  // Its wall, under the far eave, and its end.
  m.box(3.06, 0.84, (SOUTH + 13.5) / 2, 0.6, 2.6, SOUTH - 13.7, { ...stone, foot: 0.5 }, 'b');
  m.quad([2.74, 0, SOUTH - 0.05], [11.9, 0, SOUTH - 0.05], [11.9, 0.3, SOUTH - 0.05], [2.74, 3.4, SOUTH - 0.05], { ...stone, cell: 4 });
  m.tri([2.74, 3.4, SOUTH - 0.05], [11.9, 0.3, SOUTH - 0.05], [RX, TOP - 0.12, SOUTH - 0.05], { ...stone, cell: 4 });
  // Bare rafters where the slates were. They lean, each its own way, and none of the pairs is whole.
  snapped(m, [RX, TOP - 0.2, 14], [RX - 0.3, TOP - 0.7, 8.9], 0.3, 0.46);
  for (const [z, e, w_, lean] of [[11.4, 0, 1, 0], [9.4, 0.98, 0.5, 0.1], [7.2, 0.3, 0.2, 0.3]]) {
    const foot = (x: number): P => [x, LEADS - 0.1, z],
      head = (x: number, t: number): P => [c.mix(x, RX - 0.15, t), c.mix(LEADS, TOP - 0.45 - (11.4 - z) * 0.09, t), z + lean * t];
    if (e) (e > 0.9 ? beam : snapped)(m, foot(12.35), head(12.35, e), 0.28, 0.4, black);
    if (w_) (w_ > 0.9 ? beam : snapped)(m, foot(3), head(3, w_), 0.28, 0.4, black);
  }
}

/** The corner one stops at; and beside it, under what is left of the saddle, the place where they sat and counted. */
function leads(m: Mason, r: Kit) {
  const top: Coat = { ...lead, tint: 0xdfe4e6, cell: 1.6 };
  slab(m, -0.9, FOOT - 0.4, 14.7, 8.5, LEADS, top, { open: 'nes', thick: 0.5 });
  slab(m, 2.9, 8.5, 11.9, 14, LEADS, { ...boards, cell: 1.8 }, { open: 'nes', thick: 0.5 });
  // What it lies on: a wall, set back, and joists out over the edge.
  m.box(1, 0.84, 4.3, 0.8, 2.26, 7.4, { ...stone, foot: 0.6 }, 'tb');
  m.box(1.95, 0.84, 8.6, 2.5, 2.26, 0.8, { ...stone, foot: 0.6 }, 'tb');
  // Under the dry boards as well: from the Lightning Walk one looks up at this side of it.
  m.box(3.2, 0.84, 11.3, 0.6, 2.66, 4.9, { ...stone, foot: 0.6 }, 'b');
  // And the walls on trees, laid across from the mill to nowhere: they were here before the roof was.
  const sill: Coat = { ...black, tint: 0x6e6660 };
  beam(m, [-3.2, 0.43, 8.7], [17.2, 0.43, 8.7], 1.1, 0.82, sill);
  beam(m, [1, 0.42, -4.6], [1, 0.42, 8.1], 1, 0.8, sill);
  beam(m, [3.06, 0.42, 9.3], [3.06, 0.42, 21.8], 1, 0.8, sill);
  beam(m, [-17.6, 0.42, 11.9], [-8.6, 0.42, 11.9], 0.9, 0.8, sill);
  beam(m, [-10.75, 0.4, 10.4], [-10.75, 0.4, 21.8], 0.8, 0.78, sill);
  m.quad([-0.86, 3.44, 0.2], [2.9, 3.44, 0.2], [2.9, 3.44, 8.9], [-0.86, 3.44, 8.9], deco({ ...boards, tint: 0x6c6a68 }));
  for (let z = 0.6; z < 8.6; z += 1.3) beam(m, [-1.3, 3.34, z], [1, 3.34, z], 0.26, 0.32, deco(black));
  c.brokenEdge(m, [-0.8, LEADS - 0.03, 0.3], [-0.8, LEADS - 0.03, 3.2], { ...lead, tint: 0xc4ccd2 }, { reach: 0.8, deep: 0.3, each: 0.7 });
  // The rest: the saddle's end wall, a sail from its rafters, and dry boards.
  m.poly([[3.1, LEADS, 13.96], [11.9, LEADS, 13.96], [7.5, 9.3, 13.96]].reverse() as P[], { ...boards, tint: 0x9a8f86, cell: 2 });
const [p, q, u, v]: P[] = [[9.4, 7.1, 13.6], [9.4, 7.1, 8.4], [3.2, 6.9, 12.8], [2.6, 6.6, 8.2]];
  drape(m, 4, 4, (s, t) => {
    const w = mixP(mixP(p, q, s), mixP(u, v, s), t);
    return [w[0], w[1] - 0.5 * Math.sin(t * Math.PI) * (0.6 + 0.4 * Math.sin(s * Math.PI)), w[2]];
  }, { tex: 'weave', tint: 0xe8d4b0 }, { wide: 5.2, high: 6.4 });
  for (const [f, g] of [[p, q], [u, v]]) tube(m, [f, g], 0.06, deco(bears.rope), { n: 5 });
  m.bar([3.2, LEADS, 12.8], [3.2, 7, 12.8], 0.08, { ...timber, cell: 99 }, 5);
  m.bar([2.6, LEADS, 8.2], [2.6, 6.7, 8.2], 0.08, { ...timber, cell: 99 }, 5);
  m.zone('shelter', 6.4, LEADS, 11, 7, 3, 5.6);
  k.nook(m, r, 8.6, LEADS, 12.2, 'rope', { yaw: 2.4 });
  k.nook(m, r, 4.6, LEADS, 12.8, 'slater', { yaw: 3 });
  m.lamp(7, 5.4, 11.6, k.hue.glow, 9, 1.4);
  r.mark('page', 6.6, LEADS + 0.1, 12.6);
  // The copper rod, and on a slate that leans on its foot, what they counted: five strokes and a gap. In the gap, a hat.
  rod(m, r, 2.9, LEADS, 7.6, 9);
  // Beside the rod and not in front of the beam: from here one has to see that there are two ways.
  chalk(m, r, 4.3, LEADS, 7.9);
  // The light that lies at the end of the gully.
  m.lamp(12.9, 6.6, 7, 0xffb554, 11, 4.6);
  m.lamp(13.3, 5.5, 12.5, 0xffc078, 6.5, 1.4);
  m.lamp(9, 7.4, 1.6, 0xffb050, 9, 2);
  c.rubble(m, 10.4, LEADS, 1.6, 1.5, { ...slates, cell: 99 }, { n: 8, big: 0.5 });
}
/** A slate as big as a table, with chalk on it. */
function chalk(m: Mason, r: Kit, x: number, y: number, z: number) {
  m.at(x, y, z, Math.PI + 0.35, () => {
    m.quad([-0.8, 0, 0.42], [0.8, 0.02, 0.4], [0.72, 1.3, 0], [-0.76, 1.26, 0.02], { ...slates, tint: 0x70787f, cell: 99 }, [[0.1, 0.1], [0.32, 0.1], [0.32, 0.26], [0.1, 0.26]]);
    m.quad([0.8, 0.02, 0.32], [-0.8, 0, 0.34], [-0.76, 1.26, -0.06], [0.72, 1.3, -0.08], { ...slates, tint: 0x50565c, cell: 99 });
    const at = (u: number, v: number): P => [u, v, 0.43 - v * 0.32 + 0.012],
      line = (a: [number, number], e: [number, number], w = 0.022) => {
        const [dx, dy] = [e[0] - a[0], e[1] - a[1]],
          l = Math.hypot(dx, dy),
          [nx, ny] = [(-dy / l) * w, (dx / l) * w];
        m.quad(at(a[0] - nx, a[1] - ny), at(e[0] - nx, e[1] - ny), at(e[0] + nx, e[1] + ny), at(a[0] + nx, a[1] + ny), deco({ tint: 0xf2efe6, double: true, glow: 0.12 }));
      };
    for (const row of [0.94, 0.52]) {
      for (let i = 0; i < 5; i++) line([-0.62 + i * 0.15, row], [-0.59 + i * 0.15, row + 0.24]);
      if (row > 0.6) continue;
      // The hat.
      line([0.2, row + 0.02], [0.62, row + 0.04]);
      line([0.29, row + 0.04], [0.35, row + 0.2]);
      line([0.35, row + 0.2], [0.49, row + 0.21]);
      line([0.49, row + 0.21], [0.53, row + 0.04]);
    }
    r.mark('tally', 0, 0.8, 0.5);
  });
}

/** The great roof, on both sides of the tear, and what is under it. */
function page(m: Mason) {
  const n = 20,
    high = -16,
    X1 = 17.5,
    z = (v: number) => FOOT + (high - FOOT) * v,
    a: P = [0, LEADS - 0.03, FOOT],
    d: P = [0, LEDGE, high],
    rag = (j: number, s: number) => Math.sin(j * 2.1 + s) * 0.5 + Math.sin(j * 5.3 + s * 2) * 0.35;
  // East: whole but for two holes. One goes up it.
  const E = -3;
  courses(m, [[E, a[1], a[2]], [X1, a[1], a[2]], [X1, d[1], d[2]], [E, d[1], d[2]]], n, (j, v) => {
    const u = (x: number) => (x - E) / (X1 - E),
      from = u(tear.east(z(v)) + rag(j, 1));
    return j === 6 || j === 7 ? [[from, u(3.4 + rag(j, 4) * 0.4)], [u(5.2 + rag(j, 2) * 0.4), 1]] : [[from, 1]];
  });
  // West: hung up by its top, and only as far down as it held.
  const w0 = 5,
    WX = -5.4;
  courses(m, [[-17.9, roofY(z(w0 / n)), z(w0 / n)], [WX, roofY(z(w0 / n)), z(w0 / n)], [WX, d[1], d[2]], [-17.9, d[1], d[2]]], n - w0, (j, v) => {
    const u = (x: number) => (x + 17.9) / (WX + 17.9),
      to = u(tear.west(z((w0 + v * (n - w0)) / n)) + 0.8 + rag(j, 3));
    return j < 4 ? [[0, to * [0.3, 0.42, 0.78, 0.9][j]]] : [[0, to]];
  });
  // Purlins, snapped where the tear crossed them; rafters on both its lips. Black against the light.
  for (const [v, e, w] of [[0.14, -2.6, 0], [0.42, -1, -8.2], [0.66, -4.4, -6.6], [0.88, -1.4, -4.6]]) {
    const at = (x: number, up = 0): P => [x, roofY(z(v)) - 0.62 + up, z(v)];
    snapped(m, at(5), at(e, -0.25), 0.36, 0.5);
    if (w) snapped(m, at(-17.8), at(w, -0.35), 0.36, 0.5);
  }
  const rafter = (x: number, v0: number, v1: number, sag = 0) => snapped(m, [x, roofY(z(v0)) - 0.4, z(v0)], [x + sag, roofY(z(v1)) - 0.4 - Math.abs(sag), z(v1)], 0.26, 0.36);
  rafter(-1.5, 1, 0.56, -0.4);
  rafter(-0.4, 0, 0.3);
  rafter(-0.9, 1, 0.74);
  rafter(-1.9, 0.02, 0.17, 0.3);
  rafter(-7.2, 1, 0.24, 0.5);
  rafter(-6, 1, 0.62, 0.3);
  rafter(-9.4, 1, 0.12);
  rafter(-12.6, 1, 0.06, 0.3);
  // Two shores hold it up from the stub of floor over there.
  for (const x of [-16.8, -11.4]) beam(m, [x, LEADS, -13.4], [x, roofY(-7.4) - 0.6, -7.4], 0.4, 0.4, black);
  // The loft floors under the slates, broken where the tear is, and the wall behind them.
  slab(m, 0.6, -21.2, X1, FOOT - 0.3, LEADS - 0.08, { ...boards, tint: 0x6e6864, cell: 5 }, { lip: false, thick: 0.4 });
  slab(m, -17.9, -21.2, -8, -12.6, LEADS, { ...boards, tint: 0x6e6864, cell: 5 }, { lip: false, thick: 0.4 });
  c.brokenEdge(m, [0.74, LEADS - 0.14, -20.8], [0.74, LEADS - 0.14, 0], { ...boards, tint: 0x7c7672 }, { reach: 1.3, deep: 0.4, each: 1.5 });
  c.brokenEdge(m, [-17.6, LEADS - 0.02, -12.62], [-8, LEADS - 0.02, -12.62], { ...boards, tint: 0x7c7672 }, { reach: 1.2, deep: 0.4, each: 1.5 });
  for (const z of [-17.6, -12.4, -7.2]) beam(m, [0.2, LEADS - 0.66, z], [X1, LEADS - 0.66, z], 0.34, 0.4, deco(black));
  for (const z of [-19, -14.8]) beam(m, [-17.8, LEADS - 0.6, z], [-7.4, LEADS - 0.6, z], 0.34, 0.4, deco(black));
  const back: Coat = { ...stone, tint: 0x7e848c, cell: 5, foot: 0.7 };
  workrooms(m, -17.9, -6.9, [1, 0, 1], back);
  workrooms(m, -1.1, 13.9, [2, 1, 1, 0], back);
  m.box(15.75, 0.8, -21.5, 3.7, LEDGE - 1.3, 0.6, back, 'tb');
  for (const [x0, x1] of [[-17.9, -5.2], [-3, 17.6]]) beam(m, [x0, 0.42, -21.35], [x1, 0.42, -21.35], 1, 0.8, { ...black, tint: 0x6e6660 });
  // Its west end, or one would look right through under the slates.
  m.quad([X1 + 0.3, 0, -1.9], [X1 + 0.3, 0, -21.6], [X1 + 0.3, LEDGE, -21.6], [X1 + 0.3, LEDGE, -16], { ...stone, cell: 5 });
  m.tri([X1 + 0.3, 0, -1.9], [X1 + 0.3, LEDGE, -16], [X1 + 0.3, roofY(-1.9), -1.9], { ...stone, cell: 5 });
}

/** The wall behind the lofts, from x0 to x1: tall windows between piers. In each there is still a light (1), or there isn't (0), or there is no glass and one sees out (2). */
function workrooms(m: Mason, x0: number, x1: number, lit: number[], coat: Coat) {
  const w = (x1 - x0) / lit.length,
    Z = -21.5,
    y = LEADS - 0.5,
    top = LEDGE - 0.5,
    [gap, sill, head] = [w * 0.56, y + 1.5, 8.8];
  m.box((x0 + x1) / 2, 0.8, Z, x1 - x0, y - 0.8, 0.6, coat, 'tb');
  lit.forEach((k, i) => {
    const x = x0 + w * (i + 0.5),
      [l, r] = [x - gap / 2, x + gap / 2];
    m.arch(x, y, Z, w, top - y, gap, head, 0.6, coat, 6);
    m.box(x, y, Z, gap + 0.5, sill - y, 0.86, { ...coat, tint: 0x9aa0a6, cell: 99 }, 'b');
    if (k < 2) {
      const [low, high] = k ? [0xffb45c, 0xc86a34] : [0x46566a, 0x2c3644];
      m.quad([l - 0.1, sill, Z - 0.16], [r + 0.1, sill, Z - 0.16], [r + 0.1, y + head + 0.1, Z - 0.16], [l - 0.1, y + head + 0.1, Z - 0.16], { solid: 'stone', double: true, glow: k ? 0.8 : 0.3 }, undefined, { tint: [low, low, high, high] });
    }
    // Its iron, and one bar of that hanging.
    for (const t of [0.33, 0.67]) m.bar([mix(l, r, t), sill, Z - 0.02], [mix(l, r, t) + (k > 1 ? 0.3 : 0), y + head - (k > 1 ? 3 : 0.5), Z - 0.02], 0.06, deco(black), 4);
    for (const h of [1.9, 3.8, 5.7]) if (k < 2 || h < 3) m.box(x, sill + h, Z - 0.02, gap, 0.1, 0.1, deco(black));
    if (k === 1) m.lamp(x, sill + 2, Z + 1.6, 0xffb060, 8, 1);
  });
  // Piers, stepped, and a course along the top of them.
  for (let i = 0; i <= lit.length; i++) {
    const x = Math.min(x1 - 0.45, Math.max(x0 + 0.45, x0 + w * i));
    m.box(x, 0.8, Z + 0.5, 0.9, y - 0.8, 0.6, { ...coat, cell: 99 }, 'b');
    m.box(x, y, Z + 0.4, 0.7, 6.4, 0.4, { ...coat, cell: 99 }, 'b');
  }
  m.box((x0 + x1) / 2, top - 1.5, Z + 0.4, x1 - x0, 0.34, 0.3, { ...coat, tint: 0x9aa0a6 });
}

/** The ledge under the mill's gable, the gable's empty windows, the stair they carry, and the jump at the top of it. */
function gable(m: Mason, r: Kit) {
  const Z = -19.9,
    [X0, X1] = [16.6, 0.6],
    rise = (GAP.y - 0.55 - LEDGE) / (X0 - X1),
    under = (x: number) => LEDGE + (X0 - x) * rise,
    top: Coat = { ...lead, tint: 0xd8dee2, cell: 2 };
  slab(m, -1.4, -21.6, 17.9, -15.9, LEDGE, top, { open: 'en', thick: 0.45 });
  slab(m, -17.84, -21.6, -5.8, -15.9, LEDGE, top, { open: 'wn', thick: 0.45 });
  m.at(X0, LEDGE, Z, W, () => c.stair(m, 0, 0, 0, 2, GAP.y - LEDGE, X0 - X1, { ...stone, cell: 3 }, { step: 0.38, side: false }));
  // Its own thickness and no more: what holds it up is under it.
  const soffit: Coat = { ...stone, tint: 0x8c9096, cell: 4, solid: false };
  m.quad([X1, under(X1), Z + 1], [X1, under(X1), Z - 1], [X0, LEDGE, Z - 1], [X0, LEDGE, Z + 1], soffit);
  m.quad([X1, under(X1), Z + 1], [X0, LEDGE, Z + 1], [X0, LEDGE + 0.38, Z + 1], [X1, GAP.y + 0.02, Z + 1], { ...stone, cell: 2 });
  m.quad([X0, LEDGE, Z - 1], [X1, under(X1), Z - 1], [X1, GAP.y + 0.02, Z - 1], [X0, LEDGE + 0.38, Z - 1], { ...stone, cell: 3 });
  // Three broad winders where the walk along the leads turns up the stairs.
  // They meet the cheek below its fourth step, so one can join from the side.
  for (const [x, w, z, d, h] of [[14.72, 2.8, -18.27, 1.3, 0.33], [14.48, 2.33, -18.54, 0.76, 0.66], [14.2, 1.94, -18.77, 0.37, 0.99]]) {
    m.box(x, LEDGE, z, w, h, d, stone, 'bn', { ...stone, tint: 0xdcccb4 });
  }
  // Outside the stair the stone has fallen away. A slater's windbreak
  // is still bolted to the cheek. High at the foot, in tatters at the top.
  const cheek = (u: number, h: number): P => [X0 - u * 16, under(X0 - u * 16) + h, Z - 1.09];
  for (let i = 0; i <= 8; i++) {
    const u = i / 8, h = 2.14 - 1.27 * u + Math.cos(i * 2.5) * 0.17;
    beam(m, cheek(u, -0.22), cheek(u, h), 0.19, 0.22, black);
    m.bar(cheek(u, h - 0.18), cheek(u, h + 0.02), 0.15, k.copper, 8);
    if (!i) continue;
    const p = (i - 1) / 8;
    beam(m, cheek(p, 0.24), cheek(u, 0.24), 0.23, 0.48, black);
    beam(m, cheek(p, 0.8), cheek(u, 0.8), 0.15, 0.14, k.copper);
    const top = Math.floor((h - 0.24) / 0.27);
    for (let j = 1; j < top; j++) {
      if (j > 2 && (3 * i + 7 * j) % 8 < 2) continue;
      const y = 0.33 + 0.27 * j, thick = (i + j) % 2 ? 0.095 : 0.14;
      beam(m, cheek(p, y), cheek(u, y + 0.04 * Math.sin(i + j)), thick, 0.184, { ...boards, tint: shade(0xb09c7c, 1 + 0.18 * Math.cos(i + j * 2)) });
    }
  }
  // Low brass studs on the other side lead the eye across the break.
  for (const x of [16.3, 12.93, 8.8, 4.7, 0.7]) {
    const y = under(x);
    turned(m, x, y - 0.18, Z + 0.94, [[0, 0.13], [0.94, 0.1], [1.07, 0.16], [1.15, 0.08]], 8, bright);
  }
  // Windows, each taller than the last, with the storm in them.
  const face = (xe: number, xw: number, y: number) => {
    m.tri([xw, y, Z + 0.5], [xe, y, Z + 0.5], [xw, under(xw), Z + 0.5], stone);
    m.tri([xe, y, Z - 0.5], [xw, y, Z - 0.5], [xw, under(xw), Z - 0.5], stone);
  };
  face(X0, 13, LEDGE);
  for (const [xe, xw, w] of [[13, 8.8, 2.4], [8.8, 4.7, 2.5], [4.7, 0.6, 2.5]]) {
    const H = under(xe) - LEDGE;
    m.arch((xe + xw) / 2, LEDGE, Z, xe - xw, H, w, H - 0.55, 1, stone, 6);
    face(xe, xw, LEDGE + H);
    m.box((xe + xw) / 2, LEDGE, Z, w, 0.5, 1.3, { ...stone, cell: 99 }, 'b');
    if (H > 4) {
      // What is left of the leading.
      m.bar([(xe + xw) / 2 + 0.1, LEDGE + 0.5, Z], [(xe + xw) / 2, LEDGE + H * 0.62, Z], 0.05, deco(iron), 4);
      m.bar([xe - 0.9, LEDGE + H * 0.42, Z], [xw + 0.9, LEDGE + H * 0.44, Z], 0.04, deco(iron), 4);
    }
  }
  // The landing, on the last pier, which has lost its west side.
  m.box(-0.5, GAP.y - 0.55, Z, 2.2, 0.55, 2.5, { ...stone, cell: 2 }, '', { ...lead, cell: 2 });
  for (const [y, h, w] of [[LEDGE, 3.2, 2], [LEDGE + 3.2, 2.6, 1.3], [LEDGE + 5.8, 3.4, 1.7], [LEDGE + 9.2, 3.6, 1.2]]) m.box(0.6 - w / 2, y, Z, w, h, 1.3, stone, 'b');
  // Over there: one more window, a chimney as thick as a room, and the hut's boards on both.
  const y1 = GAP.y - 0.62;
  for (const [y, h, w] of [[LEDGE, 3.4, 2.2], [LEDGE + 3.4, 3, 1.5], [LEDGE + 6.4, 2.6, 2], [LEDGE + 9, y1 - LEDGE - 9, 1.5]]) m.box(-8.2 + w / 2, y, Z - 0.4, w, h, 1.3, stone, 'b');
  m.arch(-11, LEDGE, Z - 0.4, 5.6, y1 - LEDGE, 3.8, 10.6, 1.1, stone, 7);
  m.bar([-11, LEDGE, Z - 0.4], [-11.1, LEDGE + 7, Z - 0.4], 0.05, deco(iron), 4);
  m.box(-15.7, LEDGE, Z - 0.1, 3.8, y1 - LEDGE, 2.6, { tex: 'ruinbrick', tint: 0xb8a49c, solid: 'stone', cell: 3 }, 'b');
  for (const y of [LEDGE + 4, LEDGE + 9.4]) m.box(-15.7, y, Z - 0.1, 4, 0.3, 2.8, { ...iron, cell: 99, solid: false });
  deck(m, -17.9, -21.9, GAP.to, -17.6, GAP.y, { bearers: 3 });
  for (const x of [-6.6, -10, -13.2]) knee(m, x, y1, Z + 0.3, 1.8, 2.4);
  // The split rafter crosses the chimney on its way out through the gable.
  beam(m, [-17.12, GAP.y - 0.18, Z + 0.35], [-17.12, 32.81, Z + 0.35], 0.46, 0.44, black);
  beam(m, [-17.12, 30.8, Z + 0.35], [-17.44, 32.53, Z + 2.28], 0.29, 0.32, black);
  m.box(-17.12, 32.22, Z + 0.35, 0.63, 0.22, 0.88, iron);
  porch(m, r, 'kr-1', { side: 1.4, coat: wall });
  // A rope over the gap, as high as one can reach, and what they tied to it so as to see the wind coming.
  const post = (x: number) => {
    beam(m, [x, GAP.y - 0.4, Z - 0.75], [x, GAP.y + 2.9, Z - 0.75], 0.2, 0.2, black);
    return [x, GAP.y + 2.6, Z - 0.75] as P;
  };
  const [p, q] = [post(GAP.from + 0.7), post(GAP.to - 0.7)];
  b.cable(m, p, q, { r: 0.05, sag: 0.2, bare: 'ab', hold: 'cable', coat: bears.rope });
  r.mark('ribbon', ...p);
  r.mark('ribbon', ...q);
  c.railing(m, [[-17.7, GAP.y, -17.8], [-9.4, GAP.y, -17.8]], { style: 'cord', tint: 0xb0aca0 });
  rod(m, r, 10.8, LEDGE, -16.7, 9);
  m.lamp(6, 22, -14, 0xd8e4f2, 16, 0.6);
}

/** The mill's last corner: two doors, one over the other, and the copper and the beam that go to them. */
function corner(m: Mason, r: Kit) {
  // By the upper one: clear of its walls and turned to where the copper begins.
  r.mark('spawn.kr-2', -15.3, 10.02, 17.6, 2.3);
  const at = launder(m),
    ends: [P, P] = [[0.1, LEADS - 0.02, 8.1], [-12.6, 0.5, 18.7]],
    [a, e] = ends;
  // The tie beam: a tree, squared, with boards on it where people go.
  beam(m, [a[0] + 0.6, a[1] - 0.52, a[2] - 0.5], [e[0] - 0.6, e[1] - 0.52, e[2] + 0.5], 1.1, 0.9, black);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const [p, q] = [mixP(a, e, i / n), mixP(a, e, (i + 0.985) / n)],
      up = (i % 3) * 0.012;
    beam(m, [p[0], p[1] - 0.04 + up, p[2]], [q[0], q[1] - 0.04 + up, q[2]], 1.24, 0.08, { ...duck, tint: 0xf6eee0, cell: 1.6, glow: 0.06 + 0.2 * (i / n) });
  }
  // Its boards begin on the lead: a way starts here, and not only an edge.
  tie(m, [[2.7, LEADS + 0.03, 5.9], [1.5, LEADS + 0.03, 6.9], [0.05, LEADS + 0.03, 8.13]]);
  // What stands on the beam and holds the copper up.
  const long = dist(...LAUNDER);
  for (const [t, u, w] of [[0.24, 0.16, 1.25], [0.5, 0.44, 1.25], [0.76, 0.72, 1.25], [0.5, 0.2, 0.4], [0.76, 0.48, 0.4]]) {
    const foot = mixP(a, e, u);
    beam(m, [foot[0] - 0.36, foot[1] - 0.5, foot[2] - 0.42], at(t * long, w * 0.5, -0.6), 0.26, 0.3, deco(black));
  }
  storeys(m, r);
  const st: Coat = { ...stone, tint: 0xc0c0bc },
    q = chance(m, -14, 0, 12, 9);
  for (let i = 0; i < 6; i++) m.box(-16.9 + i * 1.04, 0, 12.4 + (q() - 0.5) * 0.24, 0.98, 0.7 + q() * 0.6, 0.6, { ...st, cell: 99 }, 'b');
  for (let i = 0; i < 4; i++) m.box(-11.1 + (q() - 0.5) * 0.2, 0, 13.2 + i * 0.94, 0.56, 0.6 + q() * 0.5, 0.88, { ...st, cell: 99 }, 'b');
  m.zone('shelter', -14.2, 0, 18, 6.4, 9, 7);
}

/**
 * What is left of the mill's end: one gable, two storeys, a mouth in each, both four metres wide. The stone between its posts has come down but for the toothing, and one
 * sees how the lower road carries the upper: the joists stick out under the copper, and the braces that hold them stand open, with boards behind.
 * On the west a pier of the old stone; on the east one cheek hung with slates from the roof to the floor, past both mouths.
 */
function storeys(m: Mason, r: Kit) {
  const X = r.doors['kr-4'].at[0],
    half = r.doors['kr-4'].wide / 2,
    [W0, W1, E0, E1] = [-17.95, X - half, X + half, -11],
    Z = 21.68,
    st: Coat = { ...stone, tint: 0xc0c0bc },
    tree: Coat = { ...timber, tint: 0x8a8078, cell: 6 };
  // West: the pier, and the wall that goes on from it to the north.
  for (const [x1, y, h] of [[W1, 0, 12.6], [W1 - 0.5, 12.6, 1.6]]) m.box((W0 + x1 - 0.03) / 2, y, Z, x1 - 0.03 - W0, h, 0.6, st, 'b');
  for (const [z0, z1, h] of [[19.2, 21.4, 13.4], [16.9, 19.2, 12], [15, 16.9, 8.6], [13.4, 15, 5.2], [12.3, 13.4, 1.7]]) m.box(W0 + 0.3, 0, (z0 + z1) / 2, 0.6, h, z1 - z0, st, 'b');
  // The frame: a post on either side of both mouths, and three trees across, one over the other, let into the pier and hidden behind the slates.
  for (const x of [W1 - 0.2, E0 + 0.2]) beam(m, [x, 0, Z - 0.08], [x, 13.2, Z - 0.08], 0.4, 0.66, tree);
  beam(m, [W0 + 0.1, 3.27, Z - 0.05], [E1 - 0.14, 3.27, Z - 0.05], 0.56, 0.54, tree);
  beam(m, [W0 + 0.1, 9.68, Z], [E1 - 0.14, 9.68, Z], 0.58, 0.56, tree);
  beam(m, [W0 + 0.1, 13.27, Z], [E1 - 0.1, 13.27, Z], 0.5, 0.54, tree);
  // Between the storeys: boards, and on both sides of them the braces; and the stone that held to the posts.
  m.box(X, 3.54, Z, half * 2, 5.86, 0.12, { ...boards, tint: 0xe2d2ba, cell: 4, glow: 0.16 }, 'tb');
  for (const z of [Z - 0.2, Z + 0.17]) for (const s of [-1, 1]) beam(m, [X + s * (half - 0.1), 3.7, z], [X + s * 0.25, 9.3, z], 0.3, 0.22, tree);
  for (const [s, y, w, h] of [[-1, 3.54, 1.1, 1.1], [-1, 4.64, 0.6, 1.5], [-1, 6.14, 0.28, 1], [1, 3.54, 0.7, 0.7], [1, 4.24, 0.4, 1.2], [1, 8.3, 0.75, 1.1]]) m.box(X + s * (half + 0.04 - w / 2), y, Z, w + 0.08, h, 0.3, { ...st, cell: 99 }, '');
  // East: the cheek. It kicks out at its foot, as slates on a wall do, and the storm has had the corner of it.
  m.box((E0 + E1) / 2 + 0.04, 0, Z, E1 - E0 - 0.08, 11.9, 0.4, { ...boards, tint: 0x6c6664, cell: 4 }, 'b');
  const [x0, x1, y0, y1] = [E0 + 0.42, E1 + 0.12, 0.05, 11.9],
    torn = (j: number) => Math.max(0, Math.sin(j * 1.9) * 0.16) + (j > 9 ? (j - 9) * 0.1 : 0);
  courses(m, [[x1, y0, 21.2], [x0, y0, 21.2], [x0, y1, 21.34], [x1, y1, 21.34]], 13, (j) => [[torn(j), 1]], { each: 1, thick: 0.1 });
  courses(m, [[x0, y0, 21.985], [x1, y0, 21.985], [x1, y1, 21.98], [x0, y1, 21.98]], 13, (j) => [[0, 1 - torn(j)]], { each: 1, thick: 0.08 });
  courses(m, [[x1 + 0.02, y0, 21.98], [x1 + 0.02, y0, 21.22], [x1 + 0.02, y1, 21.36], [x1 + 0.02, y1, 21.98]], 13, (j) => (torn(j) > 0.1 ? [] : [[0, 1]]), { each: 1, thick: 0.1 });
  // The roof over both: what the gable kept hold of, a strip on each side, and between them no ridge any more.
  const top: P = [X, 18.4, 0],
    rise = 1.5,
    on = (x: number, z: number, down = 0): P => [x, top[1] - Math.abs(x - X) * rise - down, z];
  courses(m, [on(-17.97, 19.5), on(-17.97, 21.97), on(X - 0.3, 21.97), on(X - 0.3, 19.5)], 7, (j) => [[0.1 + 0.12 * j * (0.6 + 0.4 * Math.sin(j * 2.3)), 1]], { each: 1.2 });
  courses(m, [on(-9.9, 21.97), on(-9.9, 19.3), on(-13, 19.3), on(-13, 21.97)], 6, (j) => [[0, [1, 0.92, 1, 0.7, 0.55, 0.3][j]]], { each: 1.2 });
  beam(m, on(-17.7, Z, 0.5), on(X + 0.1, Z, 0.5), 0.4, 0.44, tree);
  snapped(m, on(-10, Z, 0.5), on(-13.1, Z, 0.5), 0.4, 0.44, tree);
  snapped(m, [X, 13.5, Z], [X, 16.6, Z], 0.34, 0.34, tree);
  snapped(m, on(-16.4, 21.9, 0.45), on(-16.4, 18.7, 0.45), 0.24, 0.3);
  snapped(m, on(-11.2, 21.9, 0.45), on(-11.2, 18.4, 0.45), 0.24, 0.3);
  // The upper floor, its joists out past its edge under the copper.
  deck(m, -17.3, 14.6, E1, 21.36, 10, { bearers: 3 });
  for (const [x, z] of [[-16.7, 14], [-15.7, 13.6], [-14.8, 13.1], [-13.6, 14.7], [-12.5, 14.5], [-11.6, 14.5]]) beam(m, [x, 9.36, z], [x, 9.36, 21.4], 0.26, 0.36, { ...tree, solid: false });
  slab(m, -17.35, 18.7, -11.6, 21.38, 13.3, { ...boards, cell: 4 }, { open: 'en', thick: 0.3 });
  c.brokenEdge(m, [-11.7, 13.26, 18.76], [-17.3, 13.26, 18.76], { ...boards, tint: 0x9a938c }, { reach: 0.7, deep: 0.25, each: 1.1 });
  beam(m, [-11.9, 9.95, 18.9], [-11.9, 13, 18.9], 0.22, 0.22, black);
  beam(m, [-11.3, 0.1, 14.9], [-11.3, 9.4, 14.9], 0.42, 0.42, black);
  beam(m, [-11.3, 4.6, 14.9], [-14.6, 9.3, 14.9], 0.28, 0.32, deco(black));
  // Short, and high up: from the leads one looks past it at the storey below.
  beam(m, [-11.3, 7.6, 14.9], [-11.3, 9.4, 16.4], 0.26, 0.3, deco(black));
  // The lower, which goes down to its sill.
  slab(m, -17.4, 12.2, E1, 19.9, 0.45, { ...lead, tint: 0xb4bcc4 }, { lip: false, thick: 0.45 });
  c.ramp(m, [(W0 + E1) / 2 + 0.3, 0.45, 19.86], [(W0 + E1) / 2 + 0.3, 0.008, 21.42], E1 - W0 - 0.66, 0.2, { ...lead, tint: 0xb4bcc4 });
  for (const y of [0, 10]) m.box(X, y - 0.04, Z, half * 2, 0.056, 0.58, { ...lead, cell: 99 }, 'b');
  // Two things go through: down there the tie, dry; up here the water, off the green ones' backs, and it wears the copper bright where it hurries.
  // The last of the boards lies in line with the umbrella's mast, so that one walks towards that and it stands in the opening.
  tie(m, [[-12.6, 0.52, 18.7], [-13.4, 0.5, 19.3], [-14.05, 0.32, 20.45], [X + SILL, 0.04, 21.98]]);
  // The trough comes in askew, and the corner between it and the boards is made good in copper.
  const lap: P[] = [[-13.5, 10.03, 14.92], [-14.72, 10.03, 12.95], [-16.3, 10.03, 14.75]];
  m.tri(lap[0], lap[1], lap[2], { ...bright, cell: S });
  m.tri(lap[2], lap[1], lap[0].map((q, i) => (i === 1 ? q - 0.02 : q)) as P, { ...boards, solid: false });
  beam(m, [-14.62, 10.16, 12.86], [-16.42, 10.16, 14.8], 0.2, 0.56, { ...bright, tint: 0xffdca0, cell: 3 });
  wet(m, 'bright', [[-14.8, 10.035, 14.7], [-14.85, 10.03, 16.4], [-14.9, 10.02, 18.2], [-14.8, 10.02, 19.8]], [1.9, 1.5, 1.05, 0.85], [0xff9a56, 0x7a4a30]);
  wet(m, 'green', [[-14.8, 10.025, 19.7], [-14.75, 10.025, 20.8], [X, 10.03, 21.98]], [0.85, 1, 1.05], [0x6c8878, GREEN]);
  spill(m, E1 - 0.04, -12.6, 10.02, 14.56);
  for (const y of [0.3, 10]) c.lamp(m, r, E0 + 0.2, y + 2.5, 21.2, { kind: 'wall', yaw: Math.PI, color: k.hue.glow, reach: 10, power: 1.7 });
  // One more, on a long cord from the joists: it is what one sees of the lower road from the foot of the copper.
  c.lamp(m, r, -13.1, 9.2, 19.5, { drop: 4.2, color: 0xffb45c, reach: 13, power: 2.6, size: 1.7 });
}
