/**
 * The Drowned Landing: a lake at the bottom of a well, with the light coming down into it through a net. Under the net the Stair goes on down in
 * the clear water, tread after tread, with its rail and somebody's lamps. What is overhead is the Ropewalk's hole (thrums.ropewalk, walk.ts); from
 * up there one looks down on all of this, so nothing may cross the opening. Everything here is the green of deep water but the lamps.
 */
import { gauge, lastLights } from './soundings';
import { flat, silhouettes } from './air';
import { blend } from './dress';
import { c, k, onWall, type Coat, type Mason, type P, type ShapeKit } from './bits';
import { panel } from './walk';

const TAU = Math.PI * 2,
  /** Middle of the hole overhead, how wide it is at the bottom of its throat, and the lake's level. */
  X = 4,
  Z = -8,
  HOLE = 8.5,
  LAKE = 11.3,
  /** Inside of the walls. */
  W = 19.4,
  D = 15.4;
const PALE = 0xe4f0dc;
/** What one walks on is the palest thing there is, but for the light. */
const board: Coat = { tex: 'plank', tint: PALE, solid: 'wood', cell: 3, glow: 0.12 },
  stone: Coat = { tex: 'quaystone', tint: 0xb8dccc, solid: 'stone', cell: 3.4, glow: 0.06 },
  wood: Coat = { tex: 'plank', tint: 0x6cbc9c, solid: 'wood', cell: 3, glow: 0.2 },
  rope: Coat = { tex: 'roving', tint: 0x8cc4b0, solid: false, cell: 99, glow: 0.14 };

/** The colour of the air: black at the lake's bed, deep green at its level, pale where the light comes in. By height, and by how far from the light. */
const air = (x: number, y: number, z: number) => {
  const near = Math.max(0, 1 - Math.hypot(x - X, z - Z) / 27),
    up = y < LAKE ? blend(0x03201e, 0x0e6458, (y / LAKE) ** 1.4) : blend(0x15705f, 0x3cb494, Math.min(1, (y - LAKE) / 18));
  return blend(up, 0xa8f4cc, y < LAKE ? near * 0.12 : near * 0.62);
};

/** Seven treads of it, going down to the east. How high the top of each is. */
const STEP = 3.4,
  tread = (i: number) => 10.5 - i * 1.5,
  /** Which of them lies under a place, or the lake's bed. */
  bed = (x: number, z: number) => {
    const i = Math.floor((x + 7.7 + STEP / 2) / STEP);
    return z > -12.4 && z < 3.2 && i >= 0 && i < 7 ? tread(i) : 0;
  };

function walls(m: Mason, r: ShapeKit) {
  const hidden: Coat = { ...flat(0x174844, 0.4), solid: 'stone' };
  for (const s of ['n', 's', 'e', 'w'] as const) r.wall(s, hidden, { reveal: { ...stone, tint: 0xa8d0c0 } });
  // At water level, haze. Above it the walk comes right up against the masonry.
  const rows = [0, 5, LAKE - 0.2, 15, 19.5, 24, 32];
  for (const side of ['n', 'e', 's', 'w'] as const) {
    const L = side === 'n' || side === 's' ? W : D,
      near = side === 's' || side === 'w',
      place = (x: number): [number, number] => (side === 'n' ? [x, -D] : side === 's' ? [-x, D] : side === 'e' ? [W, x] : [-W, -x]);
    for (let i = 1; i < rows.length; i++)
      panel(m, r, side, -L, L, rows[i - 1], rows[i], (x, y) => {
        const [px, pz] = place(x),
          t = air(px, y, pz);
        return y > LAKE ? { tex: near ? 'plaster' : 'quaystone', tint: blend(t, 0xc0f8d4, near ? 0.4 : 0.18), glow: near ? 0.5 : 0.38, solid: false, cell: 99, uv: 4 } : flat(t, 0.86);
      }, { w: near && i > 2 ? 5 : 4 });
  }
  // Two corners are rounded off: from over the water there is no box.
  for (const [cx, cz, q, a0] of [[W - 7, -D + 7, 7, 0], [-W + 4, -D + 4, 4, 90]] as const)
    for (let j = 1; j < rows.length; j++)
      for (let i = 0; i < 6; i++) {
        const p = (n: number, y: number): P => [cx + Math.cos(((a0 + n * 15) * Math.PI) / 180) * q, y, cz - Math.sin(((a0 + n * 15) * Math.PI) / 180) * q],
          [a, b] = [p(i, 0), p(i + 1, 0)];
        m.quad(p(i + 1, rows[j - 1]), p(i, rows[j - 1]), p(i, rows[j]), p(i + 1, rows[j]), { ...stone, tint: air((a[0] + b[0]) / 2, (rows[j - 1] + rows[j]) / 2, (a[2] + b[2]) / 2), glow: 0.46, cell: 99 });
      }
  const far = silhouettes(m, r, 0.92, 0.09);
  // The near ones are blind: a shallow arch, and nothing in it but damp.
  for (const [side, x, w, tint] of [['s', 2.6, 3.4, 0x2c9478], ['s', 12, 3.4, 0x237c68], ['w', -7.6, 3.4, 0x268470], ['s', -16, 2, 0x237c68], ['w', 12.4, 1.8, 0x2c9478]] as const)
    far.band(side, Array.from({ length: 13 }, (_, i): [number, number, number] => [x - Math.cos((i / 12) * Math.PI) * w, 12.02, 15.6 + Math.sin((i / 12) * Math.PI) * w * 0.9]), tint);
  // The courses return around the blind arches beside the climb. The
  // knees of the quay are down in the water, black up to the tide mark.
  for (const [side, centres, spring] of [['e', [-5.1, 1.6, 8.3], 17.2], ['n', [-9, -2.3, 4.4], 24.6]] as const)
    onWall(r, m, side, () => {
      const rim: Coat = { ...stone, solid: false, cell: 99, tint: 0x7cb0a4, glow: 0.28 };
      for (const x of centres) {
        const at = (i: number, radius: number, z: number): P => [x + radius * Math.cos(i * Math.PI / 17), spring + radius * Math.sin(i * Math.PI / 17), z];
        // Recesses backing the arches stop at the spring of the next one.
        for (let i = 0; i < 17; i++) {
          const a0 = at(i, 2.8, 0.074), a1 = at(i + 1, 2.8, 0.074);
          m.quad([a0[0], LAKE - 0.1, a0[2]], a0, a1, [a1[0], LAKE - 0.1, a1[2]],
            { ...rim, double: true, tint: 0x29545c, glow: 0.26, uv: 3.4 });
          const o = 0.31 + (i === 8 ? 0.12 : i % 3 * 0.028), b = i + 0.986,
            block = { ...rim, double: true, tint: c.shade(0x84b8ac, 0.84 + (i * 7 % 5) * 0.065) };
          m.quad(at(i, 2.76, o), at(i, 3.34, o), at(b, 3.34, o), at(b, 2.76, o), block);
          for (const radius of [2.76, 3.34]) m.quad(at(i, radius, 0), at(i, radius, o), at(b, radius, o), at(b, radius, 0), block);
        }
        for (const s of [-1, 1]) {
          const u = x + s * 3.05;
          m.box(u, LAKE - 0.5, 0.14, 0.56, spring - LAKE + 0.5, 0.32, rim);
          for (let y = spring - 0.25; y > LAKE; y -= 1.24)
            m.box(u, y, 0.16, 0.59, 0.09, 0.35, { ...rim, tint: 0x38685c });
          m.box(u, spring - 0.26, 0.18, 0.63, 0.25, 0.46, { ...rim, tint: 0xd2d6b0 });
        }
        for (let i = 0; i < 7; i++) {
          const a = x + 1.6 * Math.sin(i * 5.8), y = spring + 2.61 - (a - x) ** 2 * 0.19;
          m.quad([a, y, 0.15], [a + 0.12, y, 0.15], [a + 0.065, y - 0.61 - (i * 5 % 7) * 0.28, 0.15], [a, y, 0.15], { ...rim, tint: 0x305753, double: true });
        }
      }
    });
}

/** Overhead: a tent of old sacking on ropes, drawn up to the light; the throat; the net in it; and what hangs over the net. */
function roof(m: Mason) {
  // Every so often, and into each corner.
  const round = [...Array.from({ length: 32 }, (_, i) => (i / 32) * TAU), ...[[W, D], [W, -D], [-W, D], [-W, -D]].map(([x, z]) => (Math.atan2(Z - z, x - X) + TAU) % TAU)].sort((a, b) => a - b),
    N = round.length,
    at = (i: number) => round[i % N] + (i >= N ? TAU : 0),
    /** Where the hole is, and where the roof meets the wall, that way out. */
    hole = (a: number, y = 32, q = HOLE): P => [X + Math.cos(a) * q, y, Math.max(-D, Z - Math.sin(a) * q)],
    wall = (a: number): P => {
      const [dx, dz] = [Math.cos(a), -Math.sin(a)],
        t = Math.min(dx > 0 ? (W - X) / dx : (-W - X) / dx, dz > 0 ? (D - Z) / dz : (-D - Z) / dz);
      return [X + dx * t, 30, Z + dz * t];
    };
  for (let i = 0; i < N; i++) {
    const [a, b] = [at(i), at(i + 1)],
      row = (e: number, t: number): P => {
        const [p, q] = [hole(e), wall(e)];
        return [c.mix(p[0], q[0], t), c.mix(p[1], q[1], t) - Math.sin(t * Math.PI) * 0.7, c.mix(p[2], q[2], t)];
      };
    if (c.dist(hole((a + b) / 2), wall((a + b) / 2)) < 3) continue;
    for (const [t0, t1] of [[0, 0.3], [0.3, 0.65], [0.65, 1]]) {
      m.quad(row(a, t0), row(b, t0), row(b, t1), row(a, t1), { tex: 'roving', tint: c.shade(blend(0xb8f8cc, 0x1f8470, Math.min(1, (t0 + t1) * 0.62)), i % 2 ? 1 : 0.9), glow: 0.56, solid: 'cloth', cell: 99 }, [[0, t0 * 5], [0.6, t0 * 5], [0.6, t1 * 5], [0, t1 * 5]]);
    }
    if (i % 2 === 0) c.tube(m, [0, 0.3, 0.65, 1].map((t): P => { const p = row(a, t); return [p[0], p[1] - 0.16, p[2]]; }), 0.2, rope, { n: 5, caps: false });
  }
  c.tube(m, Array.from({ length: 41 }, (_, i) => hole((i / 40) * TAU, 31.9, HOLE + 0.25)), 0.42, { ...rope, tint: 0xd4f4dc, glow: 0.4 }, { n: 6, caps: false });
  // The floor up there hangs down to two metres over this, on its lower side.
  const TOP = 33.9;
  // Its throat, and at the top of that the evening: honey, with a dark thing over the middle of it as big as a house.
  for (let i = 0; i < N; i++) {
    const [a, b] = [at(i), at(i + 1)],
      up = (e: number, y: number): P => [X + Math.cos(e) * (HOLE + (y - 32) * 0.7), y, Math.max(-D + 0.02, Z - Math.sin(e) * (HOLE + (y - 32) * 0.7))];
    m.quad(up(b, 31.9), up(a, 31.9), up(a, TOP), up(b, TOP), flat(i % 2 ? 0x9cf0c4 : 0x8ce4ba, 0.95));
    const ring = [0, 3.4, 6.6, 9.9],
      tone = [0xffe6b0, 0xfcecc0, 0xd4f4d0];
    for (let j = 1; j < ring.length; j++) {
      const p = (e: number, q: number): P => [X + Math.cos(e) * q, TOP, Math.max(-D + 0.02, Z - Math.sin(e) * q)];
      m.quad(p(a, ring[j - 1]), p(b, ring[j - 1]), p(b, ring[j]), p(a, ring[j]), flat(tone[j - 1], 1));
    }
  }
  const disc = (q: number, y: number, tint: number) => m.poly(Array.from({ length: 18 }, (_, i): P => [X + Math.sin((-i / 18) * TAU) * q, y, Z + Math.cos((-i / 18) * TAU) * q]), flat(tint, 1));
  disc(3.7, TOP - 0.05, 0x9cb8a4);
  disc(2.4, TOP - 0.1, 0x86a496);
  disc(1.1, TOP - 0.15, 0x728f86);
  disc(0.34, TOP - 0.2, 0xfff0b8);
  const cord = flat(0x4c8c7c, 0.9);
  // Flat, and only from below: from above it is the real one one sees.
  const strip = (p: [number, number], q: [number, number], w = 0.13, y = TOP - 0.3) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
      [dx, dz] = [((q[1] - p[1]) / l) * (w / 2), (-(q[0] - p[0]) / l) * (w / 2)],
      on = (x: number, z: number): P => [X + x, y, Math.max(-D + 0.03, Z + z)];
    m.quad(on(p[0] - dx, p[1] - dz), on(p[0] + dx, p[1] + dz), on(q[0] + dx, q[1] + dz), on(q[0] - dx, q[1] - dz), cord);
  };
  const ray = (i: number, n: number, q: number): [number, number] => [Math.cos((i / n) * TAU) * q, Math.sin((i / n) * TAU) * q];
  for (let i = 0; i < 20; i++) strip(ray(i, 20, 1.15), ray(i, 20, 9.8));
  for (const q of [1.15, 2.6, 4.1, 5.7, 7.5]) for (let i = 0; i < 24; i++) strip(ray(i, 24, q), ray(i + 1, 24, q), q < 2 ? 0.3 : 0.13, TOP - 0.33);
  // Ends of hemp have come through, and drip.
  for (const [deg, q, long, w] of [[8, 8.3, 13.6, 0.5], [21, 8.4, 8, 0.36], [152, 8.3, 11, 0.46], [171, 8.4, 6, 0.34], [205, 8.2, 16, 0.55], [222, 8.4, 9.4, 0.4], [318, 8.3, 7.4, 0.4], [334, 8.4, 12, 0.5]] as const) {
    const a = (deg / 360) * TAU,
      p = hole(a, 32, q);
    c.tube(m, [0, 0.25, 0.6, 0.85, 1].map((t): P => [p[0] + Math.sin(t * 3 + deg) * 0.12, 32.4 - long * t, p[2] + Math.cos(t * 4 + deg) * 0.12]), (t) => w * (t < 0.25 ? 0.5 + t * 2 : 1) * (1 - Math.max(0, t - 0.6) * 2.3) + 0.02, { ...rope, tint: 0xb8e4c8, glow: 0.34 }, { n: 6 });
  }
}

/** The Stair: the last tread is the one you stand on, and then it goes on. Its rail goes with it, and the net's shadow lies across it. */
function stair(m: Mason, r: ShapeKit) {
  for (let i = 0; i < 7; i++) {
    const x = -7.7 + i * STEP,
      y = tread(i),
      deep = 1 - i * 0.085,
      t = c.shade(blend(PALE, 0x61c7be, 0.2 + i * 0.07), deep);
    m.box(x, 0, -4.6, STEP, y - 0.5, 15.2, { ...wood, tint: c.shade(0x4c9084, deep), cell: 5 }, 'bwt');
    m.box(x + 0.12, y - 0.5, -4.6, STEP + 0.24, 0.5, 15.6, { ...board, tint: t, cell: 3.4, glow: 0.5 }, 'b');
    m.box(x + STEP / 2 + 0.17, y - 0.28, -4.6, 0.19, 0.29, 15.34, flat(0xffdf99, 0.95));
    // One on every tread, and a rail post beside it.
    k.light(m, r, x + 1, y, 2.2, { kind: 'post', h: 2.7, size: 2, color: 0xffc46a, power: 4, reach: 10 });
    r.halo(x + 1, y + 1.7, 2.8, 0xffb04c, 5.5, 0.9, 0.1);
    // What comes up of it, on the skin of the water.
    if (i) r.halo(x + 1, LAKE + 0.25, 2.8 - i * 0.12, 0xffb450, 3.4 - i * 0.2, 0.55 - i * 0.05, 0.12);
  }
  // Two more, further than there are treads to see.
  lastLights(m, r, LAKE);
  const rail = (z: number, tint: number, last: number) => {
    const line = (x: number) => 14.1 - ((x + 9.4) / STEP) * 1.5;
    c.beam(m, [-9.6, line(-9.6), z], [last, line(last), z], 0.5, 0.36, { ...wood, tint });
    for (let x = -8.4; x < last - 0.4; x += 1.7) c.turned(m, x, bed(x, 0), z, [[0, 0.17], [0.5, 0.17], [0.62, 0.09], [1.5, 0.19], [line(x) - bed(x, 0) - 0.5, 0.08], [line(x) - bed(x, 0) - 0.1, 0.15]], 5, { ...wood, solid: false, tint, cell: 99 }, { caps: false });
  };
  rail(2.95, 0xa8d8c0, 14);
  rail(-12.1, 0x68a898, 14);
  // Where the rail ends: a post as thick as a chimney and a ball on it. The house it was made for had people in it who leaned here.
  for (const [z, y] of [[4.1, 12], [-12.1, 10.5]] as const) {
    const post = { ...wood, tint: 0xb4dcc8, cell: 3 };
    m.box(-9.9, y, z, 1.5, 0.9, 1.5, post, 'b');
    m.box(-9.9, y + 0.9, z, 1.1, 3.2, 1.1, { ...post, tint: 0x98c8b4 }, 'bt');
    m.box(-9.9, y + 4.1, z, 1.6, 0.4, 1.6, post);
    c.turned(m, -9.9, y + 4.5, z, [[0, 0.34], [0.2, 0.3], [0.45, 0.72], [0.95, 0.98], [1.5, 0.86], [1.9, 0.44], [2.05, 0.08]], 12, { tex: 'plain', tint: 0xc8ecd4, solid: 'wood', cell: 99, glow: 0.12 }, { caps: false });
  }
  // What the net leaves of the light: bright on the treads, and the net itself lying over them, broken at every edge.
  const lines: [P, P][] = [],
    spokes = 16 * 7;
  for (let i = 0; i < 16; i++) for (let q = 1.2; q < 8.2; q += 1) lines.push([[X + Math.cos((i / 16) * TAU) * q, 0, Z + 3.4 - Math.sin((i / 16) * TAU) * q], [X + Math.cos((i / 16) * TAU) * (q + 1), 0, Z + 3.4 - Math.sin((i / 16) * TAU) * (q + 1)]]);
  for (const q of [1.2, 3, 5, 7.2]) for (let i = 0; i < 28; i++) lines.push([[X + Math.cos((i / 28) * TAU) * q, 0, Z + 3.4 - Math.sin((i / 28) * TAU) * q], [X + Math.cos(((i + 1) / 28) * TAU) * q, 0, Z + 3.4 - Math.sin(((i + 1) / 28) * TAU) * q]]);
  for (const [n, [a, b]] of lines.entries()) {
    const y = bed((a[0] + b[0]) / 2, (a[2] + b[2]) / 2) + (n < spokes ? 0.02 : 0.045);
    if (y < 1 || bed(a[0], a[2]) !== bed(b[0], b[2])) continue;
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
      [dx, dz] = [((b[2] - a[2]) / l) * 0.06, (-(b[0] - a[0]) / l) * 0.06];
    m.quad([a[0] + dx, y, a[2] + dz], [a[0] - dx, y, a[2] - dz], [b[0] - dx, y, b[2] - dz], [b[0] + dx, y, b[2] + dz], { ...flat(0x3c8c7e, 0.55), double: true });
  }
}

/** Dry ground, round the south and the west. */
function quay(m: Mason, r: ShapeKit) {
  const top: Coat = { tex: 'plaster', tint: 0x3c7c6c, solid: 'stone', cell: 4 },
    side: Coat = { ...stone, tint: 0x74ac9c, foot: 0.5, uv: 4 };
  m.box(5, 0, 11.4, 28.8, 12, 8, side, 'bes', top);
  m.box(-14.4, 0, 0, 10, 12, 30.8, side, 'bnsw', top);
  // Flags, each as wide as two of us are tall, and worn.
  const rnd = c.chance(m, 4, 1, 2);
  for (const [x0, x1, z0, z1, nx, nz] of [[-9.3, 19.4, 7.6, 15.4, 11, 3], [-19.4, -9.5, -15.4, 15.4, 4, 12]] as const)
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const [a, b] = [c.mix(x0, x1, i / nx) + 0.05, c.mix(x0, x1, (i + 1) / nx) - 0.05],
          [e, f] = [c.mix(z0, z1, j / nz) + 0.05, c.mix(z0, z1, (j + 1) / nz) - 0.05],
          y = 12.02 + rnd() * 0.035;
        m.quad([a, y, f], [b, y, f], [b, y, e], [a, y, e], { tex: 'plaster', tint: c.shade(0xd4f4d8, 0.84 + rnd() * 0.16), solid: false, cell: 3, uv: 3, glow: 0.12 });
      }
  // A kerb, worn round.
  const kerb: Coat = { tex: 'plain', tint: 0xc4e8c8, solid: false, cell: 6, glow: 0.1 };
  c.tube(m, [[19.4, 11.86, 7.5], [10, 11.86, 7.5], [0, 11.86, 7.5], [-8.6, 11.86, 7.5], [-9.4, 11.86, 6.9], [-9.4, 11.86, 5], [-9.4, 11.86, 0], [-9.4, 11.86, -8], [-9.4, 11.86, -15.4]], 0.22, kerb, { n: 6 });
  for (const [x, z] of [[1.6, 8.6], [-10.6, -8.8]]) c.turned(m, x, 12, z, [[0, 0.4], [0.2, 0.3], [0.7, 0.26], [0.86, 0.42], [1.06, 0.4], [1.14, 0.2]], 9, { tex: 'iron', tint: 0x6c9088, solid: 'metal', cell: 99 }, { caps: 'top' });
  r.mark('bed', 14.6, 12, 12, -Math.PI / 2);
}

/** What is left of the flight above: treads in the wall, one here, one there, each with its lamp, up to the latch. */
function up(m: Mason, r: ShapeKit) {
  const list = [['e', 4.6, 14, 5, 4.4], ['e', -2.4, 16, 5, 4.4], ['e', -9.6, 18, 5.4, 4.4], ['n', 11, 20, 5, 4.4], ['n', 4.4, 22, 5, 4.4], ['n', -2.4, 24, 5, 4.4], ['n', -10.6, 25.4, 6, 4.4], ['w', 5.4, 26, 14, 4.2]] as const;
  for (const [i, [side, x, y, w, d]] of list.entries())
    onWall(r, m, side, () => {
      m.box(x, y - 0.5, d / 2, w, 0.5, d, { ...board, tint: c.shade(PALE, 1 - (i % 2) * 0.05) }, 'n');
      c.tube(m, [[x - w / 2 - 0.05, y - 0.27, d + 0.02], [x + w / 2 + 0.05, y - 0.27, d + 0.02]], 0.29, { tex: 'plain', tint: 0xa8dcb8, solid: 'wood', cell: 99, glow: 0.1 }, { n: 6 });
      m.box(x, y - 1.7, 0.2, w * 0.92, 1.2, 0.5, { ...wood, solid: false }, 'nt');
      const n = Math.max(2, Math.round(w / 4));
      for (let j = 0; j < n; j++) {
        const X0 = x - w / 2 + 0.7 + ((w - 1.4) * j) / (n - 1);
        // Paired piles down to the cistern bed. Set them a little farther
        // out around the bend, clear of the curve of the old masonry.
        if (side !== 'w') {
          const out = side === 'e' && X0 < -10 ? 1.06 : 0.38,
            wet: Coat = { ...stone, solid: false, tint: 0x356d68, cell: 5 },
            oak: Coat = { ...wood, solid: false, tint: 0x497069, glow: 0.12 };
          gauge(m, X0, y, out, LAKE);
          m.box(X0, 0, out, 1.25, LAKE + 0.38, 1.3, wet, 'b');
          m.box(X0, LAKE + 0.38, out, 0.85, y - LAKE - 0.88, 0.92, oak, 'tb');
          m.box(X0, LAKE + 0.21, out, 1.35, 0.36, 1.42, { ...wet, tint: 0x77a892 });
          m.box(X0, y - 1.12, out, 1.03, 0.6, 1.42, { ...oak, tint: 0x608a76 });
        }
        c.tube(m, [[X0, y - 3.8, 0], [X0, y - 2.7, 0.5], [X0, y - 1.5, 1.5], [X0, y - 0.85, d - 0.7], [X0, y - 0.6, d - 0.2]], (t) => 0.38 - t * 0.12, { ...wood, solid: false, tint: 0x68a494, cell: 99 }, { n: 6 });
      }
    });
  // On a line from one to the next, over nobody's head.
  for (const [x, y, z] of [[18.6, 14, 6.6], [18.6, 16, -4.4], [12.8, 20, -14.7], [-4.4, 24, -14.7]]) k.light(m, r, x, y, z, { kind: 'post', h: 2.6, power: 2, reach: 10 });
}

/** 40 x 32 x 32. Doors at y 12; the latch at the west, y 26. */
export function landing(m: Mason, r: ShapeKit) {
  r.floor({ ...flat(0x0a2a28, 0.35), solid: 'stone' });
  walls(m, r);
  roof(m);
  quay(m, r);
  stair(m, r);
  up(m, r);
  const s = r.doors['th-17'].at,
    t = r.doors['tr-door'].at,
    latch = r.doors['th-20'].at;
  r.water(0, LAKE, 0, 38.8, 30.8, LAKE, 0x104765, { mirror: 0x347688, murk: 0, glow: 0.28 });
  r.mark('spawn.th-17', s[0], 12.1, 10.63, -2.31);
  k.light(m, r, s[0] - 3.4, 12, s[2] - 1.6, { kind: 'post', power: 2.4 });
  k.light(m, r, t[0] + 1.4, 12, t[2] + 2.8, { kind: 'post', power: 2.4 });
  k.light(m, r, latch[0] + 1.4, latch[1], latch[2] - 2.6, { kind: 'post', power: 2.4 });

  /* Light: through the net, down on the water, and on into it. */
  m.lamp(X, 29, Z, 0xd8fbe0, 34, 5);
  m.lamp(X, 17, Z + 1, 0x8cf0d0, 26, 3.4);
  m.lamp(X - 1, 10.4, Z + 3, 0x7cf0d0, 15, 3);
  r.halo(X, 31, Z, 0xc8ffe0, 20, 0.5, 0.05);

  r.mark('lint', 17.6, 1.6, -4);
  r.mark('glim', 0, 5, -4);
  r.mark('door', ...(t as P));
}
