/**
 * The Ropewalk: a round shaft hung with hemp, and one rope in it as thick as a road. It comes up out of the hole in the middle of the floor, lies
 * coiled round it, and then goes up the wall on pegs, turn after turn, with boards laid on it and lamps along it: that is the way. Over the
 * hole hangs the bob, dead still, and what it points at is somebody's lamps, a long way down under black water: the Drowned Landing lies
 * under here (thrums.landing, 36 m further down), and that is where it is. Above it is honey, below it the green of the deep.
 */
import { Vector3 } from 'three';
import { cradle, shoes } from './cradle';
import { pull } from './rod';
import { flat, silhouettes } from './air';
import { runCloth } from './cloth';
import { blend, festoon } from './dress';
import { c, k, marks, onWall, type Coat, type Mason, type P, type ShapeKit } from './bits';
import { laced } from '../../../player/holds';

const DEG = Math.PI / 180,
  TAU = Math.PI * 2,
  /** The rope's middle, from the middle of the shaft; the road on it is 4.8 wide. */
  R = 18.8,
  /** The hemp hangs on this circle, and behind it the wall is. */
  WALL = 22.9,
  /** The hole in the floor. */
  HOLE = 9.5;
const HEMP = 0xffc470,
  ROPE = 0xf0b874,
  OAK = 0x6a5452,
  RED = 0xcc4a36;
const timber: Coat = { tex: 'plank', tint: 0x9a7a66, solid: 'wood', cell: 2, glow: 0.05 },
  /** What one walks on: nothing in here is paler. */
  pale: Coat = { tex: 'plank', tint: 0xffe2b4, solid: 'wood', cell: 2.4, glow: 0.1 },
  peg: Coat = { tex: 'roving', tint: OAK, solid: false, cell: 99, glow: 0.06 };

/** Height of the road by angle: from east by way of north. Upward it goes on past 360. */
const turnY = (a: number) => (a <= 400 ? ((a - 212) / 188) * 22 : a <= 531 ? 22 + ((a - 400) / 131) * 12 : 34 + ((a - 531) / 179) * 8),
  at = (a: number, y = Math.max(0, turnY(a)), q = R): P => [Math.cos(a * DEG) * q, y, -Math.sin(a * DEG) * q];
/** The floor has given towards the lift, most at the edge of the hole: whoever comes out of the bucket looks down into it. How far, by place. */
const GIVE = 1.9,
  dish = (x: number, z: number) => {
    const q = Math.hypot(x, z);
    return q <= HOLE ? (-GIVE / 2) * (1 + x / HOLE) : (-GIVE / 2) * (1 + x / q) * Math.max(0, 1 - (q - HOLE) / 7.6);
  },
  /** A place on it, and `h` over it. */
  low = (a: number, h: number, q: number): P => {
    const [x, , z] = at(a, 0, q);
    return [x, dish(x, z) + h, z];
  };
/** What is left of it. In the gaps a short end still lies over its peg. */
const STRETCHES: [number, number][] = [[214, 259.5], [266.5, 322], [345, 400], [400, 455], [470, 531], [531, 629.5], [638.5, 710]],
  ENDS: [from: number, to: number, y: number][] = [[325.6, 332.4, 14.2], [333.6, 340.4, 15.3], [458.6, 465.4, 27.9]];

/** The colour of the air by height: the deep, the shade over the floor, the evening, the light under the roof. */
const AIR: [number, number][] = [[-36, 0x123c40], [-3, 0x4c6a68], [2, 0x7c5a54], [14, 0xb48462], [34, 0xe0a86c], [58, 0xf4c680], [80, 0xffe2a4]];
const air = (y: number) => {
  const i = Math.max(1, AIR.findIndex(([h]) => h >= y)),
    [[a, p], [b, q]] = [AIR[i - 1], AIR[i]];
  return blend(p, q, Math.min(1, Math.max(0, (y - a) / (b - a))));
};

/** An opening in the hemp: from angle to angle, from height to height. */
interface Gap {
  a: number;
  b: number;
  lo: number;
  hi: number;
}
const GAPS: Record<string, Gap> = {
  hatch: { a: -4.5, b: 9, lo: 0, hi: 4.2 },
  weights: { a: 189, b: 202.5, lo: 0, hi: 4.4 },
  /** The Stair's door and a flat place for a trader, under one hem. */
  north: { a: 99, b: 139.5, lo: 0, hi: 6 },
  /** The bed, and the way down behind its rope. */
  south: { a: 283.5, b: 324, lo: 0, hi: 8.2 },
  warrens: { a: 31.5, b: 58.5, lo: 21.4, hi: 29.6 },
  fray: { a: 162, b: 180, lo: 33.4, hi: 39.4 },
  fringe: { a: 342, b: 360, lo: 41.4, hi: 47 },
  gallery: { a: 9, b: 31.5, lo: 73.4, hi: 78.9 },
  /** The sun comes in twice: low over the Weights, and high from the south. */
  west: { a: 166.5, b: 202.5, lo: 18.6, hi: 31.4 },
  high: { a: 229.5, b: 265.5, lo: 47.4, hi: 70.6 },
};
const gaps = Object.values(GAPS),
  /** No hemp where the red cloth hangs. */
  CLOTH: Gap = { a: 0, b: 7, lo: 41, hi: 76.6 },
  /** The same with the folds on either side of it: nothing is slung across there. */
  FOLDS: Gap = { a: -5, b: 14, lo: 41, hi: 79 };
/** From the middle of the shaft to the wall of the box. */
const edge = (a: number) => 23.4 / Math.max(Math.abs(Math.cos(a * DEG)), Math.abs(Math.sin(a * DEG)));

interface Section {
  at: P;
  /** Half as wide and half as high. */
  A: number;
  B: number;
}
/** Three strands laid up together and pressed flat by its own weight. `keep` says by height round it (-1..1) and place what is seen. */
function cable(m: Mason, line: Section[], tint: number, keep: (up: number, y: number) => boolean, o: { lay?: number; long?: number; glow?: number; solid?: Coat['solid'] } = {}) {
  const V = line.map((q) => new Vector3(...q.at)),
    d = new Vector3(),
    s = new Vector3(),
    up = new Vector3(0, 1, 0);
  let long = o.long ?? 0;
  const rows = V.map((p, i) => {
    if (i) long += p.distanceTo(V[i - 1]);
    d.subVectors(V[i + 1] ?? p, V[i - 1] ?? p).normalize();
    s.crossVectors(up, d).normalize();
    const t = d.clone().cross(s),
      { A, B } = line[i];
    return {
      long,
      at: Array.from({ length: 10 }, (_, j) => {
        const a = (long / (o.lay ?? 10)) * TAU + (Math.floor(j / 3) * TAU) / 3 + [0, 0.35, 1.3][j % 3],
          q = [0.92, 0.99, 1][j % 3];
        return { p: p.clone().addScaledVector(s, Math.cos(a) * q * A).addScaledVector(t, Math.sin(a) * q * B), up: Math.sin(a) };
      }),
    };
  });
  const coat: Coat = { tex: 'roving', solid: o.solid ?? false, cell: 99, glow: o.glow ?? 0.1 };
  for (let i = 1; i < rows.length; i++)
    for (let j = 0; j < 9; j++) {
      const four = [rows[i - 1].at[j], rows[i - 1].at[j + 1], rows[i].at[j + 1], rows[i].at[j]];
      if (!keep((four[0].up + four[1].up + four[2].up + four[3].up) / 4, Math.max(...four.map((q) => q.p.y)))) continue;
      const u = (j % 3) / 3,
        [v0, v1] = [rows[i - 1].long / 3, rows[i].long / 3];
      m.quad(...(four.map((q) => q.p.toArray()) as [P, P, P, P]), { ...coat, tint: c.shade(tint, [0.62, 1.04, 0.88][j % 3]) }, [[u, v0], [u + 0.33, v0], [u + 0.33, v1], [u, v1]]);
    }
  return long;
}
/** How the rope lies under the road at an angle: flat on the floor, and rounder the higher it hangs. */
const under = (a: number, y = turnY(a)): Section => {
  const t = Math.min(1, Math.max(0, y / 2.4)),
    B = c.mix(0.3, 0.95, t);
  return { at: at(a, y - c.mix(0.12, B + 0.2, t)), A: c.mix(2.5, 2.3, t), B };
};

/** The road: boards on the rope, and what bears it. */
function road(m: Mason, r: ShapeKit) {
  const rnd = c.chance(m, 1, 2, 3, 4),
    lay = (a: number, b: number, y: (a: number) => number) => {
      const n = Math.max(2, Math.round((b - a) / 3)),
        on = (i: number, q: number, down = 0): P => at(c.mix(a, b, i / n), y(c.mix(a, b, i / n)) - down, q);
      // To touch: a flat back just under the boards (laid with them, below), and a belly for whoever hangs or jumps under it.
      const hid: Coat = { tex: 'roving', tint: c.shade(ROPE, 0.7), solid: 'wood', cell: 99 };
      for (let i = 0; i < n; i++) {
        // (From where the deck is still too low to get in under it, so that there is no way into the rope.)
        if (i % 2 || y(a + (b - a) * (i / n)) < 0.9) continue;
        const j = Math.min(n, i + 2);
        for (const [q0, d0, q1, d1] of [[2.3, 0.08, 1.5, 1.5], [1.5, 1.5, -1.5, 1.5], [-1.5, 1.5, -2.3, 0.08]]) m.quad(on(i, R + q0, d0), on(j, R + q0, d0), on(j, R + q1, d1), on(i, R + q1, d1), hid);
      }
      // Its ends are shut, or one would jump into it.
      for (const [i, w] of [[0, 1], [n, -1]])
        if (y(a + ((b - a) * i) / n) >= 1.2) m.quad(on(i, R - 1.5 * w, 1.5), on(i, R + 1.5 * w, 1.5), on(i, R + 2.3 * w, 0.08), on(i, R - 2.3 * w, 0.08), hid);
      // Boards, each as long as whoever sawed it had wood for.
      const each = 0.98 / (R * DEG),
        many = Math.round((b - a) / each);
      for (let i = 0; i < many; i++) {
        const [p, q] = [a + ((b - a) * (i + 0.05)) / many, a + ((b - a) * (i + 0.95)) / many],
          [lo, hi] = [R - 2.3 - rnd() * 0.24, R + 2.3 + rnd() * 0.24],
          coat: Coat = { ...pale, tint: c.shade(pale.tint!, 0.86 + rnd() * 0.15), solid: false, cell: 99 },
          v = (ang: number, rad: number, h: number): P => at(ang, y(ang) + h, rad),
          t = 0.13;
        m.quad(v(q, lo, 0), v(p, lo, 0), v(p, hi, 0), v(q, hi, 0), { ...coat, solid: 'wood' });
        const [p0, q0] = [a + ((b - a) * i) / many, a + ((b - a) * (i + 1)) / many];
        m.quad(v(q0, R - 2.3, -0.08), v(p0, R - 2.3, -0.08), v(p0, R + 2.3, -0.08), v(q0, R + 2.3, -0.08), hid);
        m.quad(v(q, lo, -t), v(p, lo, -t), v(p, lo, 0), v(q, lo, 0), { ...coat, tint: 0xc8a07c, cell: 99 });
        if (!i) m.quad(v(p, lo, -t), v(p, hi, -t), v(p, hi, 0), v(p, lo, 0), { ...coat, cell: 99, double: true });
        if (i === many - 1) m.quad(v(q, lo, -t), v(q, hi, -t), v(q, hi, 0), v(q, lo, 0), { ...coat, cell: 99, double: true });
      }
    },
    /** A peg as long as a boat, let into the wall, its head higher than its foot: the rope lies on it. */
    hang = (a: number, y = turnY(a)) => {
      const low = under(a, y),
        top = low.at[1] - low.B * 0.9;
      if (top < 1.2) return;
      const foot = at(a, top - 0.95, WALL + 0.2),
        head = at(a, top - 0.28, R - 3.1);
      m.bar(foot, head, 0.46, { ...peg, solid: 'wood' }, 6, 0.36);
      m.bar(c.mixP(foot, head, 0.95), c.mixP(foot, head, 1.03), 0.52, { ...peg, tint: 0x86685e, solid: 'wood' }, 6, 0.58);
    },
    /** Where it has parted: three strands, each gone thin, and they hang. */
    frayed = (a: number, way: number, y = turnY(a)) => {
      const s = under(a, y);
      for (let i = 0; i < 3; i++) {
        const q = R + (i - 1) * 1.25,
          drop = 2.4 + rnd() * 2.6,
          p = (da: number, h: number, dq = 0): P => at(a + way * da, s.at[1] + h, q + dq);
        c.tube(m, c.spline([p(-1.5, 0), p(1.4, 0.1), p(3.2, -0.5 - rnd()), p(3.8 + rnd(), -drop * 0.6, (i - 1) * 0.3), p(3.6 + rnd(), -drop, (i - 1) * 0.5)], 5), (t) => 0.68 * (1 - t) ** 0.7 + 0.05, { tex: 'roving', tint: c.shade(ROPE, 0.9 + i * 0.06), solid: false, cell: 99, glow: 0.1 }, { n: 5 });
        // The yarns it was laid from, apart again at the tip.
        const w = rnd();
        for (let j = 0; j < 4; j++) c.tube(m, [p(3.5 + j * 0.12, -drop * 0.72, (i - 1) * 0.4 + (j - 1.5) * 0.05), p(3.5 + j * 0.2 + w * 0.3, -drop, (i - 1) * 0.5 + (j - 1.5) * 0.2), p(3.3 + j * 0.3 + w * 0.4, -drop * (1.25 + ((w * 7 + j * 0.37) % 1) * 0.3), (i - 1) * 0.5 + (j - 1.5) * 0.34)], (t) => 0.09 - 0.05 * t, { tex: 'roving', tint: c.shade(ROPE, 1.02 + j * 0.05), solid: false, cell: 99, glow: 0.1 }, { n: 4 });
      }
    };
  // Down on the floor first: up over the edge of the hole, once round and most of another, and then it leaves the ground.
  // Its foot comes up out of the coils on the floor.
  let long = cable(m, [[199, -0.62, 0.5], [204, -0.42, 0.42], [209, -0.24, 0.34]].map(([a, y, B]): Section => ({ at: at(a, y), A: 2.5, B })).concat(under(214)), ROPE, (up) => up > 0.2, { lay: 12, solid: 'cloth' });
  for (const [a, b] of STRETCHES) {
    const n = Math.max(2, Math.round((b - a) / 4.6));
    long = cable(m, Array.from({ length: n + 1 }, (_, i) => under(a + ((b - a) * i) / n)), ROPE, (up) => up < 0.86, { long, lay: 12 });
    lay(a, b, turnY);
    const pegs = Math.max(1, Math.round((b - a) / 17));
    for (let i = 0; i < pegs; i++) {
      const p = a + ((b - a) * (i + 0.5)) / pegs;
      // None where the line comes up to the ring, or over a bed.
      if (Math.abs(p - 291) > 7) hang(p);
    }
  }
  for (const [a, b, y] of ENDS) {
    const n = 4;
    cable(m, Array.from({ length: n + 1 }, (_, i) => under(a + ((b - a) * i) / n, y)), ROPE, (up) => up < 0.86, { long, lay: 12 });
    lay(a, b, () => y);
    hang((a + b) / 2, y);
    shoes(m, at, (a + b) / 2, y);
  }
  for (const [a, w] of [[259.5, 1], [266.5, -1], [322, 1], [345, -1], [455, 1], [470, -1], [629.5, 1], [638.5, -1]]) frayed(a, w);
  // Lamps on a line along the inside of it, from post to post: from the floor one can see how far it goes, and where it doesn't.
  for (const [a, b] of STRETCHES) {
    const n = Math.max(2, Math.round((b - a - 6) / 14)),
      posts = Array.from({ length: n + 1 }, (_, i): P => {
        const ang = a + 3 + ((b - a - 6) * i) / n,
          y = Math.max(0, turnY(ang));
        m.bar(at(ang, y - 0.1, R - 2.2), at(ang, y + 1.5, R - 2.35), 0.075, peg, 5, 0.05);
        return at(ang, y + 1.46, R - 2.35);
      });
    for (let i = 1; i <= n; i++) festoon(m, r, posts[i - 1], posts[i], 0.3, 2.3);
  }
  for (const a of [236, 296, 372, 428, 500, 560, 612, 676]) m.lamp(...at(a, turnY(a) + 2.4, R - 0.6), 0xffb468, 17, 2.2);
}

/** Hemp, combed and hung up to wait: hank over hank round the whole shaft, three storeys of it, each over the next one's shoulders. */
function hanks(m: Mason) {
  const rnd = c.chance(m, 5, 5, 5, 5),
    N = 33,
    step = 360 / N,
    one = (a: number, w: number, y0: number, y1: number, q: number, tint: number, tied: boolean) => {
      const H = y1 - y0,
        round = Math.min(w * 0.5, H * 0.4),
        rows: number[] = (y0 > 13 ? [0, 0.2, 1] : [0, 0.1, 0.36, 1]).map((t) => y0 + round * t),
        // Its last few metres move in the draught out of the hole. Where they begin, or nowhere.
        loose = H > 11 ? y0 + 5.4 : -99,
        from = loose > 0 ? loose : y0 + round,
        body = Math.max(1, Math.round((y0 + H - 2.4 - from) / 17));
      if (loose > 0) rows.push(loose);
      for (let i = 1; i <= body; i++) rows.push(from + ((y0 + H - (tied ? 2.4 : 0) - from) * i) / body);
      if (tied) rows.push(y1 - 1, y1 + 0.1);
      const half = (y: number) => {
          const low = Math.min(1, (y - y0) / round),
            top = tied ? Math.min(1, Math.max(0, (y1 - y) / 2.4)) : 1;
          return (w / 2) * Math.sqrt(Math.max(0.02, 1 - (1 - low) ** 2)) * (0.5 + 0.5 * Math.sqrt(top));
        },
        fat = 0.55,
        p = (u: number, y: number): P => {
          const x = u * half(y),
            ang = a - (x / q) / DEG,
            out = fat * Math.sqrt(1 - Math.min(1, Math.abs(u)) ** 2 * 0.96) * (0.55 + 0.45 * Math.min(1, half(y) / (w / 2)));
          return at(ang, y, q - out - Math.sin(y * 0.4 + a) * 0.05);
        },
        // Two legs, and it hangs from its middle. High up nobody can tell: there it is three folds, and a storey under that four.
        cols: [number, number, number][] =
          y0 > 40 ? [[-1, -0.42, 0.8], [-0.42, 0.42, 1.03], [0.42, 1, 0.86]] : y0 > 13 ? [[-1, -0.6, 0.8], [-0.6, 0, 1.02], [0, 0.6, 0.94], [0.6, 1, 0.86]] : [[-1, -0.6, 0.8], [-0.6, -0.07, 1.02], [-0.07, 0.07, 0.5], [0.07, 0.6, 1.05], [0.6, 1, 0.86]];
      for (let i = 1; i < rows.length; i++) {
        const [lo, hi] = [rows[i - 1], rows[i]],
          mid = (lo + hi) / 2;
        for (const [u0, u1, k0] of cols) {
          const slit = k0 === 0.5,
            // The further up, the more of the evening is in front of it.
            far = Math.min(0.62, 0.1 + Math.max(0, mid) * 0.011),
            shade = slit ? (i < 4 ? 0.96 : 0.66) : k0 * (i < (y0 > 13 ? 2 : 3) ? 0.86 : 1),
            sway = hi <= loose + 0.01,
            // The wind takes more of it the further down it is.
            [v0, v1] = sway ? [(loose - lo) / 3.4, (loose - hi) / 3.4] : [(lo - from) / 3.4, (hi - from) / 3.4];
          m.quad(p(u0, lo), p(u1, lo), p(u1, hi), p(u0, hi), { tex: 'roving', tint: blend(c.shade(tint, shade), c.shade(air(mid), slit ? 0.9 : 1.02), far), glow: 0.34 + far * 0.45, solid: false, cell: 99, ...(sway && { sway }) }, [[u0 * w * 0.34, v0], [u1 * w * 0.34, v0], [u1 * w * 0.34, v1], [u0 * w * 0.34, v1]]);
        }
      }
    };
  for (const [tier, [top, hem]] of ([[78.4, 41.6], [45.4, 13.6], [17.7, 0.1]] as const).entries())
    for (let i = 0; i < N; i++) {
      const a = (i + (tier % 2) * 0.5) * step,
        w = 3.9 + rnd() * 0.7,
        near = i % 2,
        q = WALL - 0.1 - near * 0.34,
        tint = c.shade(c.pick(rnd, [HEMP, HEMP, 0xf0a858, 0xffdc98, 0xec9c68]), 0.9 + rnd() * 0.12),
        half = w / 2 / q / DEG;
      let pieces: [number, number, boolean][] = [[hem + rnd() * 1.3 + (tier < 2 ? near * 1.4 : near * 0.2), top + near * 0.1, true]];
      for (const g of [...gaps, CLOTH])
        if ([-360, 0, 360].some((o) => a + o + half * 0.72 > g.a && a + o - half * 0.72 < g.b))
          pieces = pieces.flatMap(([lo, hi, t]): [number, number, boolean][] => (g.hi <= lo || g.lo >= hi ? [[lo, hi, t]] : [[lo, g.lo - 0.05, false], [g.hi - 0.6 + rnd() * 0.5, hi, t]]));
      for (const [lo, hi, tied] of pieces) if (hi - lo > (tied ? 3.4 : 1.4)) one(a, w, lo, hi, q, tint, tied);
    }
  // One more beside the bed, where the wall would show.
  one(329, 3.4, 0.2, 16.6, WALL - 0.12, c.shade(HEMP, 0.94), true);
  // The line that keeps them to the wall. Where there is a way through, or the red cloth, it is made fast to a peg on either side.
  const line: Coat = { tex: 'twist', tint: 0xd89c64, solid: false, cell: 99, glow: 0.2 },
    q = WALL - 1.22;
  for (const y of [77.2, 44.2, 16.5]) {
    const free = (i: number) => {
        const [a, b] = [i * 7.5, i * 7.5 + 7.5];
        return ![...gaps, FOLDS].some((g) => g.lo < y + 1 && g.hi > y - 0.3 && [-360, 0, 360].some((o) => b + o > g.a + 1 && a + o < g.b - 1));
      },
      on = Array.from({ length: 48 }, (_, i) => free(i)),
      h = (i: number) => y - (i % 2) * 0.14;
    for (let i = 0; i < 48; i++) {
      if (!on[i]) continue;
      c.tube(m, [at(i * 7.5, h(i), q), at(i * 7.5 + 7.5, h(i + 1), q)], 0.15, line, { n: 3, caps: false });
      for (const [end, next] of [[i, i + 47], [i + 1, i + 1]]) {
        if (on[next % 48]) continue;
        const a = end * 7.5;
        m.bar(at(a, h(end) - 0.12, WALL + 0.3), at(a, h(end) + 0.16, q - 0.5), 0.17, peg, 6);
        // Two turns round it, and what was left over hangs down.
        m.at(...at(a, h(end), q), (a + 90) * DEG, () => {
          for (const z of [-0.13, 0.13]) c.tube(m, c.ring(0, 0, z, 0.25, { up: true, n: 6 }), 0.13, line, { n: 4, caps: false });
          c.tube(m, [[0.24, 0.05, 0.16], [0.29, -0.4, 0.2], [0.25, -0.95, 0.17]], (t) => 0.12 - 0.04 * t, line, { n: 5 });
        });
      }
    }
  }
}

/** The shaft is lined like a great drum. At the foot of the staves the
 * skirting follows each chord, with a rubbed lip where the hanks sweep it. */
function stave(m: Mason, a: number, b: number, h: number) {
  const oak: Coat = { ...timber, solid: false, cell: 4, tint: 0x755344 },
    panel = (lo: number, hi: number, q: number, coat: Coat) =>
      m.quad(at(b, lo, q), at(a, lo, q), at(a, hi, q), at(b, hi, q), coat);
  panel(0, h, WALL, { ...timber, solid: 'cloth', cell: 3, tint: 0x997460, glow: 0.15, foot: 0.3 });
  panel(0, 0.36, WALL - 0.09, oak);
  panel(0.36, 0.44, WALL - 0.09, { ...oak, tint: 0xb28860 });
  m.quad(at(b, 0.44, WALL - 0.09), at(a, 0.44, WALL - 0.09), at(a, 0.44, WALL), at(b, 0.44, WALL), oak);
}

/** The wall behind the hemp, round, with its openings; and what is let into it: back to the square of the room, floor, sides and roof. */
function round(m: Mason) {
  const S = 4.5,
    free = (a: number) => {
      let out: [number, number][] = [[0, 79]];
      for (const g of gaps) if ([-360, 0, 360].some((o) => a + o > g.a - 0.1 && a + S + o < g.b + 0.1)) out = out.flatMap(([lo, hi]): [number, number][] => (g.hi <= lo || g.lo >= hi ? [[lo, hi]] : [[lo, g.lo], [g.hi, hi]]));
      return out;
    };
  for (let i = 0; i < 360 / S; i++) {
    const a = i * S,
      two = i % 2 === 0 && String(free(a)) === String(free(a + S)),
      b = a + S * (two ? 2 : 1);
    for (const [lo, hi] of free(a)) {
      if (hi - lo < 0.05) continue;
      const start = lo === 0 ? Math.min(8.2, hi) : lo;
      if (lo === 0) stave(m, a, b, start);
      if (start === hi) continue;
      const n = Math.max(1, Math.ceil((hi - start) / 27));
      for (let j = 0; j < n; j++) {
        const [p, q] = [c.mix(start, hi, j / n), c.mix(start, hi, (j + 1) / n)];
        m.quad(at(b, p, WALL), at(a, p, WALL), at(a, q, WALL), at(b, q, WALL), { ...flat(blend(c.shade(air((p + q) / 2), 0.6), 0x54363c, 0.6), 0.7), solid: 'cloth' });
      }
    }
    if (two) i++;
  }
}
/** Where the drum opens at floor level, a pair of posts takes the cut
 * ends of the staves. The joists run back into the square of the building. */
function frameBay(m: Mason, g: Gap) {
  const oak: Coat = { ...timber, tint: 0x886046, cell: 4, solid: false },
    iron: Coat = { tex: 'iron', tint: 0x77645a, cell: 4, solid: false },
    h = g.hi - 0.34;
  for (const a of [g.a, g.b]) {
    const reach = edge(a) - WALL;
    m.at(...at(a, 0, WALL), a * DEG, () => {
      m.box(0, 0, 0, 0.42, h, 0.4, { ...oak, solid: 'wood' }, 'bt');
      m.box(0, 0, 0, 0.5, 0.55, 0.48, oak, 'b');
      for (const y of [0.43, h - 0.26]) {
        const w = y < 1 ? 0.52 : 0.44;
        m.box(0, y, 0, w, 0.13, w - 0.02, iron, 'bt');
        m.bar([-w / 2, y + 0.065, 0], [-w / 2 - 0.04, y + 0.065, 0], 0.047, { ...iron, tint: 0xe0ac60 }, 6);
      }
      m.box(reach / 2 - 0.12, h, 0, reach + 0.32, 0.34, 0.46, oak, 't');
      if (reach > 2) {
        m.box(reach / 2, 0, 0, reach, 0.44, 0.21, oak, 'bew');
        c.beam(m, [0.16, h - 1.16, 0], [1.38, h + 0.04, 0], 0.25, 0.25, oak, 'ns');
      }
    });
  }
}

/** The sides, the roof and, over the ground, the floor of an opening. */
function let_in(m: Mason, g: Gap, coat: Coat, roof: Coat, floor?: Coat) {
  if (!g.lo) frameBay(m, g);
  const n = Math.round((g.b - g.a) / 4.5),
    p = (a: number, y: number, far: boolean) => at(a, y, far ? edge(a) + 0.02 : WALL);
  for (const [a, s] of [[g.a, 1], [g.b, -1]]) m.quad(...((s > 0 ? [p(a, g.lo, false), p(a, g.lo, true), p(a, g.hi, true), p(a, g.hi, false)] : [p(a, g.lo, true), p(a, g.lo, false), p(a, g.hi, false), p(a, g.hi, true)]) as [P, P, P, P]), { ...coat, double: true });
  for (let i = 0; i < n; i++) {
    const [a, b] = [g.a + ((g.b - g.a) * i) / n, g.a + ((g.b - g.a) * (i + 1)) / n];
    m.quad(p(b, g.hi, true), p(a, g.hi, true), p(a, g.hi, false), p(b, g.hi, false), { ...roof, double: true });
    if (floor) m.quad(p(b, g.lo, false), p(a, g.lo, false), p(a, g.lo, true), p(b, g.lo, true), { ...floor, double: true });
  }
}
/** A flat piece of wall with the doors left out: in the wall's own measure, x0 to x1 and y0 to y1, `z` off it. */
export function panel(m: Mason, r: ShapeKit, side: 'n' | 's' | 'e' | 'w', x0: number, x1: number, y0: number, y1: number, coat: (x: number, y: number) => Coat, o: { w?: number; z?: number } = {}) {
  onWall(r, m, side, (_, doors) => {
    const n = Math.max(1, Math.round((x1 - x0) / (o.w ?? 1.4))),
      z = o.z ?? 0.05;
    for (let i = 0; i < n; i++) {
      const cuts = [c.mix(x0, x1, i / n), c.mix(x0, x1, (i + 1) / n)];
      for (const d of doors) if (d.y < y1 && d.y + d.h > y0) for (const v of [d.x - d.w / 2, d.x + d.w / 2]) if (v > cuts[0] + 0.02 && v < cuts[cuts.length - 1] - 0.02) cuts.push(v);
      cuts.sort((p, q) => p - q);
      for (let j = 1; j < cuts.length; j++) {
        const [a, b] = [cuts[j - 1], cuts[j]],
          d = doors.find((d) => Math.abs((a + b) / 2 - d.x) < d.w / 2 && d.y < y1 && d.y + d.h > y0);
        for (const [lo, hi] of d ? [[y0, d.y], [d.y + d.h, y1]] : [[y0, y1]]) if (hi - lo > 0.03) m.quad([a, lo, z], [b, lo, z], [b, hi, z], [a, hi, z], coat((a + b) / 2, (lo + hi) / 2));
      }
    }
  });
}

/** Where the net wore through under everybody who came off the bucket and went to look down: how far east of the middle, and half as wide as the hole that was cut. */
const PATCH = 5,
  WIDE = 1.55,
  /** Half of what the platter hangs in: a square of rope with its corners off. */
  FRAME = 1.92,
  within = (x: number, z: number, half: number) => Math.abs(x - PATCH) < half && Math.abs(z) < half;
/** What was the right size: a serving dish, hung in a frame of rope by hooks over its rim, and the frame made fast to the lip by four lines. The dish is in index.ts. */
function patch(m: Mason, ends: P[]) {
  const on = (x: number, z: number, h = 0): P => [x, dish(x, z) + h, z],
    tarred: Coat = { tex: 'twist', tint: 0xb87848, solid: false, cell: 99, glow: 0.12 },
    hemp: Coat = { ...tarred, tint: HEMP, glow: 0.2 },
    brass: Coat = { tex: 'plain', tint: 0xd8a45c, solid: false, cell: 99, glow: 0.16 },
    square = (half: number, cut: number, h: number): P[] => [[-half + cut, -half], [half - cut, -half], [half, -half + cut], [half, half - cut], [half - cut, half], [-half + cut, half], [-half, half - cut], [-half, -half + cut], [-half + cut, -half]].map(([x, z]) => on(PATCH + x, z, h));
  c.tube(m, square(FRAME, 0.42, -0.015), 0.13, hemp, { n: 6, caps: false });
  c.tube(m, square(FRAME + 0.16, 0.5, -0.07), 0.1, tarred, { n: 5, caps: false });
  // The mesh's cut ends are knotted on to it, and the tails hang down.
  for (const [i, [x, y, z]] of ends.entries()) {
    const dx = Math.max(-FRAME, Math.min(FRAME, x - PATCH)),
      dz = Math.max(-FRAME, Math.min(FRAME, z));
    m.box(PATCH + dx, y - 0.12, dz, 0.36, 0.22, 0.36, hemp);
    c.tube(m, [[PATCH + dx, y - 0.1, dz], [PATCH + dx * 1.04, y - 0.5, dz * 1.04 + 0.05], [PATCH + dx * 1.02, y - 0.8 - (i % 3) * 0.25, dz * 1.02 - 0.06]], (t) => 0.06 * (1 - t * 0.6), hemp, { n: 3 });
  }
  for (const s of [-1, 1])
    for (const [x, a] of [[FRAME - 0.2, 21], [0.2 - FRAME, 66]] as const) {
      // Four lines to the lip, each with a turn round it.
      const from = on(PATCH + x, s * (FRAME - 0.2), 0.08),
        to = low(s * -a, 0.04, HOLE + 0.1);
      c.tube(m, [from, c.mixP(from, to, 0.5).map((v, k) => (k === 1 ? v - 0.06 : v)) as P, to], 0.085, tarred, { n: 5 });
      m.box(from[0], from[1] - 0.3, from[2], 0.42, 0.28, 0.42, tarred);
      m.at(to[0], to[1], to[2], (s * -a * Math.PI) / 180, () => m.box(0, -0.28, 0, 0.56, 0.5, 0.36, tarred));
    }
  // Two hooks over each side of it, on a lashing.
  for (let k = 0; k < 4; k++)
    for (const s of [-1, 1]) {
      const p = (out: number, h: number): P => {
        const [x, z] = [out, s * 0.85],
          a = (k * Math.PI) / 2,
          [X, Z] = [PATCH + x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)];
        return on(X, Z, h);
      };
      c.tube(m, [p(FRAME + 0.16, 0), p(FRAME - 0.06, 0.08), p(FRAME - 0.3, 0.08), p(FRAME - 0.42, 0.04)], 0.055, brass, { n: 5 });
      m.at(...p(FRAME + 0.06, -0.06), (-k * Math.PI) / 2, () => m.box(0, 0, 0, 0.46, 0.18, 0.3, tarred));
    }
  // Nobody ever bought a new one: a little way round, somebody has darned it.
  const red: Coat = { tex: 'roving', tint: RED, solid: false, cell: 99, glow: 0.14 };
  for (let i = 0; i < 6; i++) {
    const v = -0.8 + i * 0.32;
    m.bar(on(1.9 + v, 4.7, 0), on(1.9 + v + 0.05, 6.4, 0), 0.055, red, 3);
    m.bar(on(1, 5.55 + v, 0.03), on(2.8, 5.55 + v - 0.05, 0.03), 0.055, red, 3);
  }
}

/** The floor, the hole in it, and what is under that. */
function ground(m: Mason) {
  // The rest of the rope, laid down round the hole, ring after ring, all the way out to the hemp. One walks on it, and it gives a little.
  const N = 42,
    wide = 1.06,
    rings = Math.floor((21.3 - HOLE) / wide);
  // Between the bucket and the hole everybody's feet have worn it pale.
  // Under the road and the hemp nobody sees that a rope is round.
  const round3 = [[0, 0, 0.34, 0.11, 0], [0.34, 0.11, 0.72, 0.11, 0.34], [0.72, 0.11, wide, 0, 0.72]],
    round2 = [[0, 0, 0.5, 0.11, 0], [0.5, 0.11, wide, 0, 0.34]];
  for (let j = 0; j < rings; j++) {
    const q = HOLE + 0.2 + j * wide,
      tint = c.shade([ROPE, 0xe09c5c, 0xf4c47c, 0xe8ac68][(j * 3 + (j >> 2)) % 4], 1.08 - (j / rings) * 0.16);
    for (let i = 0; i < N; i++) {
      const [a, b] = [(i / N) * 360, ((i + 1) / N) * 360],
        [v0, v1] = [(i * TAU * q) / N / 1.5, ((i + 1) * TAU * q) / N / 1.5];
      for (const [p0, h0, p1, h1, u] of j < 4 ? round3 : round2)
        m.quad(low(b, h0, q + p0), low(a, h0, q + p0), low(a, h1, q + p1), low(b, h1, q + p1), { tex: 'twist', tint: c.shade(tint, (u === 0.34 ? (j < 4 ? 1.06 : 0.92) : 0.74) * (i === 0 || i === N - 1 ? 1.16 : 1)), solid: false, cell: 99, glow: 0.24 }, [[u, v1], [u, v0], [u + 0.36, v0], [u + 0.36, v1]]);
    }
  }
  // Boards beyond it, under the wall and in the corners; and what bears a foot on the coils.
  const o = HOLE + 0.2 + rings * wide;
  for (const [q0, q1] of [[HOLE - 0.2, HOLE + 7.6], [HOLE + 7.6, o - 0.05]])
    for (let i = 0; i < N; i++) {
      const [a, b] = [(i / N) * 360, ((i + 1) / N) * 360];
      m.quad(low(b, -0.07, q0), low(a, -0.07, q0), low(a, -0.07, q1), low(b, -0.07, q1), { tex: 'roving', tint: 0x6a4c44, solid: 'cloth', cell: 99 });
    }
  // A step may not go past a corner of the box, or it cuts it off and there is a hole behind it.
  const steps = [...Array.from({ length: N + 1 }, (_, i) => (i / N) * 360), 45, 135, 225, 315].sort((a, b) => a - b).filter((a, i, l) => !i || a - l[i - 1] > 0.01);
  for (let i = 0; i < steps.length - 1; i++) {
    const [a, b] = [steps[i], steps[i + 1]];
    m.quad(at(b, 0, o), at(a, 0, o), at(a, 0, edge(a) + 0.6), at(b, 0, edge(b) + 0.6), { tex: 'plank', tint: c.shade(0xc09a80, 0.92 + ((i * 7) % 5) * 0.03), solid: 'wood', cell: 3.4 });
  }
  // Its lip, bound with rope, and its throat.
  const sunk = (pts: P[]): P[] => pts.map(([x, y, z]) => [x, y + dish(x, z), z]);
  c.tube(m, sunk(c.ring(0, -0.05, 0, HOLE - 0.02, { n: 48 })), 0.24, { tex: 'twist', tint: HEMP, solid: false, cell: 99, glow: 0.12 }, { n: 6, caps: false });
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 36; i++) {
      const p = (n: number, t: number): P => {
        const [x, y, z] = low(n * 10, 0, HOLE - 0.05);
        return [x * (1 - 0.13 * t), c.mix(y, -3.95, t), z * (1 - 0.13 * t)];
      };
      m.quad(p(i + 1, (j + 1) / 4), p(i, (j + 1) / 4), p(i, j / 4), p(i + 1, j / 4), { tex: 'roving', tint: c.shade(blend(0x9c9474, 0x2c9c8a, Math.min(1, 0.25 + j * 0.33)), i % 2 ? 1 : 0.9), solid: false, cell: 99, glow: 0.2 + j * 0.12 });
    }
  // The lake's north wall stands a little this side of the edge.
  m.quad([-10, -3.9, -7.1], [10, -3.9, -7.1], [10, -3.9, -10], [-10, -3.9, -10], { ...flat(0x2c6a62, 0.4), double: true });
  // A net over it, so that nobody goes the short way: a line from the lip to the ring, sixteen times, and five round.
  const cord: Coat = { tex: 'twist', tint: 0xf8e2b8, solid: false, cell: 99, glow: 0.3 };
  // Where the platter is let in it is cut, and each end tied to the platter's frame.
  const ends: P[] = [],
    whole = (line: P[], draw: (line: P[]) => void) => {
      let run: P[] = [];
      for (const [i, p] of line.entries()) {
        const out = !within(p[0], p[2], FRAME);
        if (out) run.push(p);
        if (out && i < line.length - 1) continue;
        if (run.length > 1) {
          draw(run);
          if (run[0] !== line[0]) ends.push(run[0]);
          if (run.at(-1) !== line.at(-1)) ends.push(run.at(-1)!);
        }
        run = [];
      }
    };
  for (let i = 0; i < 20; i++) whole(Array.from({ length: 121 }, (_, j) => low(i * 18, -0.1 * (j / 120), c.mix(HOLE, 1.15, j / 120))), (l) => m.bar(l[0], l.at(-1)!, 0.05, cord, 3));
  for (const q of [2.6, 4.1, 5.7, 7.5]) {
    const all = sunk(c.ring(0, -0.07, 0, q, { n: 180 }));
    whole(all, (l) => c.tube(m, l.filter((_, i) => i % 6 === 0 || i === l.length - 1), 0.045, cord, { n: 3, caps: false }));
  }
  patch(m, ends);
  // A finger and a half out.
  c.tube(m, sunk(c.ring(0.12, -0.06, 0.06, 1.15, { n: 18 })), 0.13, { tex: 'plain', tint: 0xe8b860, solid: false, cell: 99, glow: 0.25 }, { n: 6, caps: false });
  // The close mesh between the heavy stays carries a foot. Cut both on the very same edge round the breakable dish.
  const mesh: Coat = { tex: 'net', tint: 0xe5bd88, solid: 'cloth', cell: 99, double: true, glow: 0.15 },
    bear = (a: number, b: number, z0: number, z1: number, z2: number, z3: number) => {
      const v: P[] = [[a, z0], [a, z1], [b, z2], [b, z3]].map(([x, z]) => [x, dish(x, z) - 0.06, z]);
      m.quad(v[0], v[1], v[2], v[3], mesh, v.map(([x, , z]) => [x / 3, z / 3]));
    },
    cuts = [...Array.from({ length: 21 }, (_, i) => HOLE * Math.cos((i / 20) * Math.PI)), PATCH - WIDE, PATCH + WIDE].sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i],
      l = Math.sqrt(HOLE ** 2 - a ** 2), h = Math.sqrt(HOLE ** 2 - b ** 2);
    if (a >= PATCH - WIDE && b <= PATCH + WIDE) {
      bear(a, b, -l, -WIDE, -WIDE, -h);
      bear(a, b, WIDE, l, h, WIDE);
    } else bear(a, b, -l, l, h, -h);
  }
}

/** The bob: lead, in plates, and the mark on it is its weight. Hung to find out which way is down. */
function bob(m: Mason) {
  const lead = (tint: number): Coat => ({ tex: 'roving', tint, solid: false, cell: 99, uv: 5, glow: 0.05 }),
    n = 18,
    y = 3.4,
    // Height over the point, and radius.
    line: [number, number][] = [[1.5, 1.05], [4.2, 2.45], [7.1, 3.9], [10.2, 5.4], [12.9, 6.6], [15.6, 7.5]];
  const plates = (h0: number, q0: number, h1: number, q1: number, j: number, tint = 0x7c8690) => {
    for (let i = 0; i < n; i++) {
      const [a, b] = [((i + (j % 2) * 0.5) / n) * 360, ((i + 1 + (j % 2) * 0.5) / n) * 360];
      m.quad(at(a, y + h0, q0), at(b, y + h0, q0), at(b, y + h1, q1), at(a, y + h1, q1), lead(c.shade(tint, [1, 0.93, 1.05, 0.97, 0.9][(i * 3 + j * 2) % 5])));
    }
    c.tube(m, c.ring(0, y + h1, 0, q1 + 0.02, { n }), 0.09, { tex: 'roving', tint: 0x565c68, solid: false, cell: 99 }, { n: 4, caps: false });
  };
  for (let j = 1; j < line.length; j++) plates(...line[j - 1], ...line[j], j);
  c.turned(m, 0, y, 0, [...line.map(([h, q]): [number, number] => [h, q - 0.1]), [21, 7.25]], 10, { ...lead(0x3c3c44), solid: 'metal', cell: 99 }, { caps: false });
  c.turned(m, 0, y, 0, [[0, 0.1], [0.5, 0.5], [1.5, 1.05]], n, { tex: 'plain', tint: 0xf0bc68, solid: 'metal', glow: 0.22 }, { caps: false });
  // A band round its widest, for the eye; and its shoulder.
  c.turned(m, 0, y + 15.6, 0, [[0, 7.5], [0.4, 7.86], [1.4, 7.86], [1.8, 7.5]], n, { tex: 'plain', tint: 0xd8a45c, solid: 'metal', cell: 3, glow: 0.08 }, { caps: false });
  plates(17.4, 7.5, 21, 7.35, 0, 0x8a94a0);
  c.turned(m, 0, y + 21, 0, [[0, 7.35], [0.7, 7.2], [1.2, 6.75]], n, { ...lead(0x98a0a8), solid: 'metal' }, { caps: 'top', cap: { ...lead(0xc4c0b8), solid: 'metal', cell: 4 } });
  c.turned(m, 0, y + 22.2, 0, [[0, 2.55], [1.2, 2.25], [3.6, 1.8], [4.2, 2.4], [5.4, 2.4], [6, 1.05]], 14, { tex: 'plain', tint: 0xb88c5c, solid: 'metal', cell: 3 }, { caps: 'top' });
  c.tube(m, c.ring(0, y + 29, 0, 1.35, { up: true, n: 12 }), 0.4, { tex: 'plain', tint: 0x9c7850, solid: 'metal', cell: 99 }, { n: 6, caps: false });
  k.cord(m, [0, y + 30, 0], [0, 76.4, 0], { r: 0.5, tint: ROPE });
  // Forty tons, brushed on by somebody on a ladder. To the east, where the bucket comes down, and to the west.
  for (const s of [90, 270]) {
    const on = (x: number, h: number): P => {
      const q = c.mix(5.4, 7.5, (h - 10.2) / 5.4) + 0.12;
      return at(s - 90 + (x / q) / DEG, y + h, q);
    };
    const stroke = (x0: number, h0: number, x1: number, h1: number, w = 0.42) => {
      const l = Math.hypot(x1 - x0, h1 - h0),
        [dx, dh] = [(-(h1 - h0) / l) * (w / 2), ((x1 - x0) / l) * (w / 2)];
      m.quad(on(x0 - dx, h0 - dh), on(x1 - dx, h1 - dh), on(x1 + dx, h1 + dh), on(x0 + dx, h0 + dh), { ...flat(0xf2e0bc, 0.25), double: true });
    };
    stroke(-1.7, 11.2, -0.1, 14);
    stroke(-0.1, 11.2, -1.7, 14);
    stroke(0.55, 11.2, 0.55, 14);
    stroke(0.35, 11.4, 1.75, 11.4);
  }
}

/** Boards let into the wall in front of a door, on pegs: from x0 to x1 and z0 to z1, their top at y. `open`: the side towards the shaft. */
function deck(m: Mason, x0: number, x1: number, z0: number, z1: number, y: number, open: 'e' | 'w', net?: [number, number, number, number]) {
  const wide = 1.05,
    n = Math.round((z1 - z0) / wide),
    d = (z1 - z0) / n,
    out = open === 'w' ? x0 : x1,
    s = open === 'w' ? -1 : 1;
  const under = (a: number, b: number, e: number, f: number) => m.box((a + b) / 2, y - 0.5, (e + f) / 2, b - a, 0.48, f - e, { ...timber, tint: 0x7c6058, cell: 3 }),
    [X0, X1, Z0, Z1] = [x0 + 0.06, x1 - 0.06, z0 + 0.06, z1 - 0.06];
  if (!net) under(X0, X1, Z0, Z1);
  else {
    // The hatch the bob was let down by: a net over it now, and all the way down under one's soles.
    const [a, b, e, f] = net;
    under(X0, X1, Z0, e);
    under(X0, X1, f, Z1);
    under(X0, a, e, f);
    under(b, X1, e, f);
    m.clip((a + b) / 2, y - 0.3, (e + f) / 2, b - a, 0.28, f - e, 'wood');
    const cord: Coat = { tex: 'twist', tint: 0xffd890, solid: false, cell: 99, glow: 0.3 },
      sag = (x: number, z: number) => y - 0.05 - 0.1 * Math.sin(((x - a) / (b - a)) * Math.PI) * Math.sin(((z - e) / (f - e)) * Math.PI);
    for (const [from, to, line] of [[a, b, (v: number, t: number): P => [v, sag(v, c.mix(e, f, t)), c.mix(e, f, t)]], [e, f, (v: number, t: number): P => [c.mix(a, b, t), sag(c.mix(a, b, t), v), v]]] as const) {
      const k = Math.round((to - from) / 0.62);
      for (let i = 1; i < k; i++) c.tube(m, [0, 0.25, 0.5, 0.75, 1].map((t) => line(c.mix(from, to, i / k), t)), 0.045, cord, { n: 4, caps: false });
    }
    c.tube(m, [[a, y + 0.02, e], [b, y + 0.02, e], [b, y + 0.02, f], [a, y + 0.02, f], [a, y + 0.02, e]], 0.11, { ...cord, tint: ROPE }, { n: 6, caps: false });
  }
  for (let i = 0; i < n; i++) {
    const e = ((i * 5) % 3) * 0.13,
      [a, b] = open === 'w' ? [x0 - e, x1] : [x0, x1 + e];
    const z = z0 + (i + 0.5) * d;
    for (const [f, t] of net && z > net[2] && z < net[3] ? [[a, net[0] + 0.04], [net[1] - 0.04, b]] : [[a, b]]) m.box((f + t) / 2, y - 0.14, z, t - f, 0.14, d - 0.05, { ...pale, tint: c.shade(pale.tint!, 0.84 + ((i * 7) % 5) * 0.035), solid: false }, 'b');
  }
  // Two or three pegs carry it, with a knee under each.
  const p = Math.max(2, Math.round((z1 - z0) / 4));
  for (let i = 0; i < p; i++) {
    const z = c.mix(z0 + 0.9, z1 - 0.9, i / (p - 1)),
      wall = open === 'w' ? x1 : x0,
      reach = out - wall;
    c.beam(m, [wall, y - 0.82, z], [out + s * 0.5, y - 0.74, z], 0.6, 0.62, { ...peg, cell: 4 });
    c.beam(m, [wall, y - 0.9 - Math.abs(reach) * 0.62, z], [wall + reach * 0.72, y - 0.95, z], 0.44, 0.5, { ...peg, tint: 0x5c484a, cell: 4 });
  }
}

/** A round pen of rope about the way down, as high as four of us, so that nothing rolls in; two bitts to go up between, and a ring over it. */
function pen(m: Mason, r: ShapeKit) {
  const d = r.doors['th-11'].at,
    h = 5.2,
    out = 3.2,
    t = 0.9,
    w = 3.6,
    boards: Coat = { ...timber, tint: 0xa77d62, foot: 0.22, glow: 0.15 };
  onWall(r, m, 's', () => {
    const x = -d[0],
      // Leave the outer part of the wall to the rope, including at the corners.
      lining = t - 0.3;
    // Inside the pen, two remnants between the rope and the door jambs.
    // The narrow boards they are wound on leave the old kick faces 3.6 apart.
    for (const s of [-1, 1]) {
      const inside = w / 2, thick = 0.36;
      m.box(x + s * (inside + (lining + thick) / 2), 0, out / 2, lining - thick, h, out, boards, 'bn');
      m.box(x + s * (inside + thick / 2), 0, out - 0.12, thick, h, 0.24, boards, 'bs');
      bolt(m, x + s * (inside + thick / 2), 0, s < 0 ? h : h - 0.32, out - 0.6, s < 0 ? 0xbc503a : 0xa34132, -s, thick / 0.9);
    }
    m.box(x, 0, out + lining / 2, w + 2 * lining, h, lining, boards, 'b');
    for (const y of [0, h - 0.26]) m.box(x, y, out - 0.045, w, 0.26, 0.12, { ...boards, solid: false, tint: 0x705046 }, 's');
    // Seven turns show through the lining, wet below, sunlit at the lip.
    // Only their inner half is visible. Keep the timber clear of the kicks.
    for (let i = 0; i < 7; i++) {
      const y = (i + 0.5) * h / 7, tint = blend(0x477478, 0xeac492, i / 6);
      for (let j = 0; j < 4; j++) {
        const p = (s: number, t: number): P => [x + s * 1.81, y + 0.349 * Math.sin(t * Math.PI / 4) + s * 0.047, out - 0.035 - 0.13 * Math.cos(t * Math.PI / 4)];
        m.quad(p(1, j - 2), p(-1, j - 2), p(-1, j - 1), p(1, j - 1), { tex: 'twist', tint: c.shade(tint, [0.53, 0.82, 1, 0.92][j]), glow: 0.18 + i * 0.045, solid: false, cell: 99 },
          [[0, j / 4], [3, j / 4], [3, (j + 1) / 4], [0, (j + 1) / 4]]);
      }
    }
    for (const s of [-1, 1]) {
      const X = x + s * 1.49;
      m.box(X, 0, out - 0.21, 0.24, h, 0.22, { ...boards, solid: false }, 'tbs');
      for (let j = 0; j < 4; j++)
        c.tube(m, [[X, j + 0.42, out - 0.25], [X - s * 0.08, j + 0.61, out - 0.39], [X + s * 0.48, j + 0.87, out - 0.59]], 0.063, { tex: 'twist', tint: 0xe8c598, solid: false, glow: 0.32, cell: 99 }, { n: 4, caps: false });
    }
    const N = 7;
    for (let i = 0; i < N; i++) {
      const y = ((i + 0.5) * h) / N,
        q = (h / N) * 0.6,
        // Carry the bend outside the boards, clear of the cloth inside.
        W = w / 2 + t - 0.03;
      const line = c.spline([[x - W, y, 0.1], [x - W, y, out * 0.6], [x - W + 0.24, y + 0.03, out + t - 0.31], [x - W + 1.3, y, out + t - 0.05], [x + W - 1.3, y, out + t - 0.05], [x + W - 0.24, y - 0.03, out + t - 0.31], [x + W, y, out * 0.6], [x + W, y, 0.1]], 12);
      c.tube(m, line, q, { tex: 'twist', tint: c.shade(ROPE, 0.9 + ((i * 5) % 4) * 0.05), solid: false, cell: 99, glow: 0.08 }, { n: 6, caps: false });
      // The turns stand out from the boards behind them, and one is stopped by the turns.
      if (!i)
        for (let k = 1; k < line.length; k++) {
          const [a, b] = [line[k - 1], line[k]];
          m.at((a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2, Math.atan2(a[2] - b[2], b[0] - a[0]), () => m.clip(0, 0, 0, Math.hypot(b[0] - a[0], b[2] - a[2]) + 0.06, h, q * 1.8, 'cloth'));
        }
    }
    for (const s of [-1, 1]) {
      const X = x + s * 2.1,
        z = out + t + 1.4;
      m.clip(X, 0, z, 1, h + 0.7, 2, 'wood');
      m.box(X, 0, z, 0.98, h + 0.2, 1.98, { ...timber, tint: 0x8c6c60, solid: false, foot: 0.3 }, 'b');
      m.box(X, h + 0.2, z, 1.24, 0.5, 2.24, { ...timber, tint: 0xa8846c, solid: false });
      for (const y of [1.1, 3.6]) m.box(X, y, z, 1.08, 0.34, 2.08, { tex: 'iron', tint: 0x6c6468, solid: false, cell: 4 }, 'tb');
      laced(m, x + s * 1.58, 0.4, z, h, { yaw: (-s * Math.PI) / 2 });
    }
  });
  r.mark('ring', d[0], 7.4, d[2] - 4.2);
  // What comes up out of it is the light of the deep.
  m.lamp(d[0], 1.6, d[2] - 2.2, 0x58e0c4, 9, 3);
  r.halo(d[0], 3.4, d[2] - 2, 0x58e0c4, 6, 0.4, 0.2);
}

/** The bed's quilt, out on a line to air: from far off it is the only sign that anybody sleeps here. Squares of whatever there was, all of it washed pale. */
function quilt(m: Mason, a: P, b: P) {
  const sag = (t: number): P => [c.mix(a[0], b[0], t), c.mix(a[1], b[1], t) - 0.3 * 4 * t * (1 - t), c.mix(a[2], b[2], t)],
    rows = 5,
    cols = 6,
    tints = [0xf4e6c8, 0x8fa8b8, 0xe0b8a4, 0xd8c078, 0xa8b89c, 0xf0d8b8, 0xb89cae],
    // Over the line, down the front and a little way down behind; it stirs in folds, not in a plane.
    spot = (i: number, j: number, s: number): P => {
      const [x, y, z] = sag(0.12 + (0.74 * i) / cols);
      return [x, y + 0.03 - j * 0.46, z - s * (0.05 + (j ? 0.07 + 0.07 * Math.sin(i * 2.1 + j * 0.4) : 0))];
    };
  c.tube(m, Array.from({ length: 9 }, (_, i) => sag(i / 8)), 0.045, { tex: 'twist', tint: c.shade(ROPE, 1.1), solid: false, cell: 99 }, { n: 4, caps: false });
  for (const s of [1, -1])
    for (let j = 0; j < (s > 0 ? rows : 2); j++)
      for (let i = 0; i < cols; i++) m.quad(spot(i, j + 1, s), spot(i + 1, j + 1, s), spot(i + 1, j, s), spot(i, j, s), { tex: 'roving', tint: tints[(i * 3 + j * 5 + (s > 0 ? 0 : 2)) % 7], glow: 0.24, solid: false, cell: 99, double: true });
}

/** Each road out of here has some of the place it goes to about its mouth, and that place's own light. */
function mouths(m: Mason, r: ShapeKit) {
  const D = (id: string) => r.doors[id].at,
    lamp = (id: string, dx: number, dz: number, color: number, power = 2.2) => {
      const d = D(id);
      k.light(m, r, d[0] + dx, d[1], d[2] + dz, { kind: 'post', color, power, reach: 13 });
      r.halo(d[0] - Math.sign(d[0]) * 0.8, d[1] + 1.6, d[2], color, 6, 0.36, 0.2);
    },
    wood = (tint: number, foot = 0.3) => (x: number): Coat => ({ ...timber, solid: false, tint: c.shade(tint, 0.9 + (((Math.round(x * 3) % 4) + 4) % 4) * 0.05), foot }),
    dim: Coat = { ...timber, tint: 0x6a5450, cell: 3 };
  // The bucket: a frame of oak, and that is all.
  let_in(m, GAPS.hatch, dim, dim);
  panel(m, r, 'e', -5, 4, 0, 4.4, wood(0xa8846c));
  lamp('th-hatch', -1.8, 2.4, 0xffc070, 2.4);
  // The Weights: clay by the string, and cold light.
  let_in(m, GAPS.weights, dim, dim);
  panel(m, r, 'w', -10, -2, 0, 4.6, () => ({ tex: 'iron', tint: 0xa8b4bc, solid: false, cell: 3 }));
  const w = D('th-8');
  lamp('th-8', 1.8, -2.5, 0xcfe2ee);
  for (const s of [-1, 1]) k.weights(m, [w[0] + 2.4, 9.6, w[2] + s * 2.2], [w[0] + (s > 0 ? 4 : 2), 9.6, w[2] + s * 5.6], 6.4, { each: 1, size: 1.3 });
  // The Stair: its paper, its skirting, its red.
  const g = GAPS.north;
  let_in(m, g, { ...dim, tint: 0xb09488 }, { ...dim, tint: 0x7c645c });
  panel(m, r, 'n', -23.4, -3, 0, 6.1, () => ({ tex: 'paper', tint: 0xf0dcc4, solid: false, cell: 2, foot: 0.2 }), { w: 4 });
  panel(m, r, 'w', 9, 23.4, 0, 6.1, () => ({ tex: 'paper', tint: 0xdcc4b0, solid: false, cell: 2, foot: 0.2 }), { w: 4 });
  onWall(r, m, 'n', () => {
    for (const [a, b] of [[-23.4, -17.2], [-14.2, -3]]) m.box((a + b) / 2, 0, 0.12, b - a, 0.8, 0.2, { ...timber, tint: 0xf4e4cc, solid: false }, 'bn');
  });
  k.light(m, r, -12.4, 0, -21.8, { kind: 'post', power: 2.6, reach: 13 });
  // And one over the hatch itself, so that it is what one sees of that wall from the bucket, right across the room.
  const h16 = D('th-16');
  k.light(m, r, h16[0], 6.1, h16[2] + 1.3, { kind: 'hang', drop: 1.1, size: 1.3, power: 4.4, reach: 11 });
  r.halo(h16[0], 2.6, h16[2] + 1, 0xffc478, 8, 0.5, 0.1);
  // The bed's corner, and the way down.
  let_in(m, GAPS.south, dim, dim);
  panel(m, r, 's', -23.4, 4, 0, 8.4, wood(0xd0a488));
  panel(m, r, 'e', 8, 23.4, 0, 8.4, wood(0xc09478));
  // A corner post and the two wall plates holding up the bed's ceiling.
  m.box(23.18, 0, 23.18, 0.42, 7.86, 0.42, dim, 'bt');
  for (const a of [GAPS.south.a, GAPS.south.b]) {
    const [x, , z] = at(a, 0, edge(a));
    for (const [y, h, w] of [[0, 0.44, 0.18], [7.84, 0.34, 0.38]])
      c.beam(m, [Math.min(x, 23.4 - w * 0.6), y + h / 2, Math.min(z, 23.4 - w * 0.6)], [23.4 - w * 0.6, y + h / 2, 23.4 - w * 0.6], w, h, { ...dim, solid: false }, 'ns');
  }
  k.light(m, r, 19.4, 0, 19.8, { kind: 'post', power: 3.4, reach: 17 });
  // One over the bed as well, on a line from the boards: somebody reads here.
  k.light(m, r, 17.2, 8.2, 16.8, { kind: 'hang', drop: 3.6, size: 1.5, power: 5, reach: 16 });
  r.halo(17.2, 4.6, 16.8, 0xffc478, 7, 0.4, 0.1);
  quilt(m, [10.7, 5.7, 18.3], [14, 5.15, 17.6]);
  c.clutter(m, 19.6, 0, 14.6, 2.2, ['reel', 'basket'], { tint: 0xc09a78, n: 4 });
  // The Warrens: holes, picked felt, and lamps for people who come up to one's knee.
  let_in(m, GAPS.warrens, { ...dim, tint: 0xa08058 }, { ...dim, tint: 0x8a6c50 });
  const n = D('th-6');
  panel(m, r, 'e', -23.4, -12, 21.4, 29.8, () => ({ tex: 'thrum', tint: 0xe8cc90, solid: false, cell: 3, foot: 0.25 }), { w: 4 });
  panel(m, r, 'n', 11, 23.4, 21.4, 29.8, () => ({ tex: 'thrum', tint: 0xd8b880, solid: false, cell: 3, foot: 0.25 }), { w: 4 });
  for (const [dz, y, s] of [[-2.8, 0, 1.7], [3, 0, 2], [4.6, 2.3, 1.4], [-2.6, 2.6, 1.3], [0.6, 3.9, 1.5], [2.9, 4.8, 1.1], [-1.6, 5.4, 1]] as const) k.burrow(m, n[0] - 0.7, n[1] + y, n[2] + dz, s, { yaw: -Math.PI / 2, tint: 0xf0d49c });
  k.heap(m, n[0] - 2.6, n[1], n[2] - 2.6, 4, 2.6, 0.9, { tint: 0xe8c890, tufts: 0 });
  for (const [dx, dz, h] of [[-2.4, 1.9, 1], [-4.6, 2.2, 0.8], [-6.8, 2.3, 0.9]] as const) k.light(m, r, n[0] + dx, n[1], n[2] + dz, { kind: 'post', h, size: 0.6, color: 0xffa94e, power: 1.6, reach: 7 });
  r.halo(n[0] - 1, n[1] + 1.6, n[2], 0xffc070, 8, 0.4, 0.1);
  // Mothwood, a long way off yet: slate rag, and a light that is not anybody's stove.
  let_in(m, GAPS.fray, { ...dim, tint: 0x4c5064 }, { ...dim, tint: 0x4c5064 });
  panel(m, r, 'w', -3, 9, 33.4, 39.6, () => ({ ...timber, solid: false, tint: 0x7c7c90 }));
  lamp('th-9', 2.6, -2.4, 0x9fb6ff);
  for (const [dz, wide, long, tint] of [[-4.2, 1.5, 7.4, 0x6c7498], [-2.9, 1.3, 4.6, 0x8890b4], [2.7, 1.2, 5.2, 0x7c84a8], [3.9, 1.6, 8.6, 0x646c90]] as const) {
    const [x, , z] = D('th-9'),
      row = (t: number): [P, P] => [[x + 1.7 + Math.sin(t * 5 + dz) * 0.22, 39.4 - t * long, z + dz - (wide / 2) * (1 - t * 0.3)], [x + 1.7 + Math.sin(t * 5 + dz + 0.7) * 0.22, 39.4 - t * long - (t === 1 ? 0.7 : 0), z + dz + (wide / 2) * (1 - t * 0.2)]];
    for (let i = 0; i < 4; i++) m.quad(row((i + 1) / 4)[1], row((i + 1) / 4)[0], row(i / 4)[0], row(i / 4)[1], { tex: 'roving', tint: c.shade(tint, i % 2 ? 1 : 0.92), glow: 0.2, solid: false, cell: 99, double: true });
  }
  // Two sorts of yarn hung to dry from the crossbar above each shipping bay.
  // Another of the same green hangs over the foot of the road.
  const skeins = (x: number, y: number, z: number, end: number, wool: boolean) => {
    const step = Math.sign(x);
    for (const q of [z - 1.58, z + 1.58]) {
      const wall = step * Math.sqrt((WALL + 0.1) ** 2 - q * q);
      m.bar([wall, y, q], [x, y, q], 0.13, peg, 6);
      m.bar([wall, y + 1.4, q], [x + step * 0.6, y, q], 0.075, peg, 6);
    }
    m.bar([x, y, z - 1.75], [x, y, z + 1.75], 0.13, peg, 7);
    for (let i = -2; i <= 2; i++) {
      const dz = z + i * 0.57, bottom = end + Math.abs(i + 0.3) * 0.32 + (i % 2) * 0.18;
      const p = (a: number, h: number, u = 0): P => [x + a, h, dz + u];
      const tint = wool ? [0xfff2ce, 0xf4d8b6, 0xfffcf1] : [0x4ab69c, 0x72f2c0, 0x197f7d];
      c.tube(m, [p(-0.26, y - 0.33), p(-0.19, y + 0.16), p(0.18, y + 0.16), p(0.25, y - 0.3),
        p(0.28, bottom + 0.45, i * 0.1), p(0, bottom, i * 0.11), p(-0.26, bottom + 0.45, i * 0.1), p(-0.26, y - 0.33)],
        0.24, { tex: 'roving', tint: tint[(i + 3) % 3], glow: wool ? 0.74 : 0.66, solid: false, cell: 2 }, { n: 6, caps: false });
    }
  };
  skeins(-14.6, 5.6, 10.9, 2.6, false);
  skeins(-18.7, 39, -7.8, 35.55, false);
  skeins(18.9, 46.8, 6.8, 43.88, true);
  // The Drifts: white, and it has been blowing in.
  let_in(m, GAPS.fringe, { ...dim, tint: 0xd8c8bc }, { ...dim, tint: 0xc0b0a4 });
  const f = D('th-7');
  panel(m, r, 'e', -2, 9.4, 41.4, 47.2, () => ({ ...timber, solid: false, tint: 0xf4e8dc }));
  lamp('th-7', -2.2, 2.4, 0xfff4e4, 2.6);
  k.heap(m, f[0] - 1.8, f[1], f[2] - 2.8, 3, 2.4, 1.1, { tint: 0xfff6f0, tufts: 0 });
  k.heap(m, f[0] - 4.4, f[1], f[2] - 4.8, 3.6, 2.6, 0.8, { tint: 0xfff6f0, tufts: 0 });
  // The Creel, two storeys up, and brass.
  let_in(m, GAPS.gallery, { ...dim, tint: 0x8c4c44 }, { ...dim, tint: 0x8c4c44 });
  panel(m, r, 'e', -14.4, -3.4, 73.4, 79, () => ({ ...timber, solid: false, tint: 0xd8a878 }));
  lamp('th-10', -3.4, 1.7, 0xffcf5a, 2.6);
}

/**
 * Cloth as a mill sends it out: wound on a board, tied round with tape, and stood on end in a shoe. Pulled in where the tapes are, slack between them; the last turn
 * hangs open down one side, and at the foot the turns have slipped past each other. x along the wall, `deep` out from it; as wide as a wall that one kicks off from.
 */
function bolt(m: Mason, x: number, y0: number, y1: number, deep: number, tint: number, side: number, scale = 1) {
  const c0 = c.chance(m, x, y0, deep, 9),
    out = (w: number, z: number, y: number): P[] => [[-w, 0], [-w, z], [-w * 0.82, z + 0.2], [-w * 0.4, z + 0.33], [w * 0.4, z + 0.33], [w * 0.82, z + 0.2], [w, z], [w, 0]].map(([a, b]) => [x + a * scale, y, b]),
    wrap = (y: number, h: number, w0: number, z0: number, w1: number, z1: number, coat: Coat) => {
      const [a, b] = [out(w0, z0, y), out(w1, z1, y + h)];
      for (let i = 1; i < a.length; i++) m.quad(a[i - 1], a[i], b[i], b[i - 1], { ...coat, tint: c.shade(coat.tint ?? 0xffffff, [0, 0.98, 1.02, 1.07, 1.1, 1.05, 0.99, 0.95][i]) });
    },
    cloth = (k0: number): Coat => ({ tex: 'roving', tint: c.shade(tint, k0), solid: false, cell: 2.5, glow: 0.05 }),
    tape: Coat = { tex: 'roving', tint: 0xc4a88c, solid: false, cell: 1.2 };
  m.clip(x, y0, deep / 2 + 0.1, 0.9 * scale, y1 - y0, deep + 0.2, 'cloth');
  // The board, its shoe, and three turns that have slipped.
  m.box(x, y0, deep / 2, 0.26 * scale, y1 - y0 + (side < 0 && scale === 1 ? 0.3 : 0.045), deep - 0.5, { ...timber, solid: false, tint: 0xb08a68 });
  m.box(x, y0, deep / 2 + 0.1, 1.04 * scale, 0.26, deep + 0.5, { ...timber, solid: false, tint: 0x6e5248 }, 'b');
  for (const [i, w] of [0.24, 0.33, 0.4].entries()) wrap(y0 + 0.26 + i * 0.13, 0.5, w, deep - 0.45 + i * 0.16, w, deep - 0.45 + i * 0.16, cloth(0.5 + i * 0.1));
  // Looking down on the cut end, the layers wind tighter towards the board.
  let rim = out(0.4, deep - 0.08, y1);
  for (const [w, shade] of [[0.35, 1.25], [0.31, 0.72], [0.22, 1.1], [0.18, 0.66], [0.12, 1.05]]) {
    const inner = out(w, deep - 0.48 + w, y1);
    for (let i = 1; i < rim.length; i++) m.quad(rim[i - 1], rim[i], inner[i], inner[i - 1], cloth(shade));
    rim = inner;
  }
  for (let i = 0; i < 3; i++) m.quad(rim[i], rim[i + 1], rim[6 - i], rim[7 - i], cloth(0.8));
  const ties = [y0 + 0.66];
  if (scale < 1) ties.push(y0 + (side > 0 ? 1.48 : 2.04), y1 - 1.05);
  while (y1 - ties.at(-1)! > 6.4) ties.push(ties.at(-1)! + 3.6 + c0() * 1.9);
  ties.push(y1);
  for (let i = 1; i < ties.length; i++) {
    const [a, b] = [ties[i - 1], ties[i]],
      k0 = 0.8 + 0.22 * ((a - y0) / (y1 - y0)),
      n = 4,
      fat = (t: number) => 0.4 + 0.05 * Math.sin(Math.PI * t) ** 0.5,
      z = (t: number) => deep - 0.08 + 0.1 * Math.sin(Math.PI * t) ** 0.5;
    for (let j = 0; j < n; j++) wrap(a + ((b - a) * j) / n, (b - a) / n, fat(j / n), z(j / n), fat((j + 1) / n), z((j + 1) / n), cloth(k0 * (j === 0 || j === n - 1 ? 0.93 : 1)));
    if (i < ties.length - 1) {
      const width = scale < 1 ? 0.465 : 0.435;
      wrap(b - 0.17, 0.34, width, deep - 0.03, width, deep - 0.03, tape);
      // In the pen the nose is against the boards, so the ends are tied inside.
      const tail = (u: number, y: number, v: number): P => scale < 1 ? [x + side * (0.19 + v), y, deep * 0.74 + u] : [x + u, y, deep + 0.36 + v];
      c.tube(m, [tail(-0.05, b, 0), tail(0.12, b - 0.3, 0.05), tail(0.07 + c0() * 0.1, b - 0.75 - c0() * 0.4, 0)], 0.045, c.deco(tape), { n: 4 });
    }
    // The short remnants are bound tight against the pen.
    if (scale < 1) continue;
    // The end of the last turn: an edge from tape to tape, a hand's breadth further out where it is slack.
    const e = (t: number): P => [x + side * (fat(t) + 0.02 + 0.1 * Math.sin(Math.PI * t)), a + (b - a) * t, deep * 0.62];
    for (let j = 0; j < n; j++) {
      const [p, q] = [j / n, (j + 1) / n],
        ring: [P, P, P, P] = [e(p), [x + side * 0.4, a + (b - a) * p, deep * 0.62 - 0.7], [x + side * 0.4, a + (b - a) * q, deep * 0.62 - 0.7], e(q)];
      if (side < 0) ring.reverse();
      m.quad(...ring, { ...cloth(k0 * 1.12), tex: 'roving', double: true });
    }
  }
}

/** The red cloth: it hangs from the top door to the last bend of the road. */
function red(m: Mason, r: ShapeKit) {
  onWall(r, m, 'e', () => {
    // Two whole bolts of it, stood on end against the wall when there was still somebody to order it, and never cut.
    for (const [s, y1] of [[-1, 74], [1, 76.6]]) bolt(m, -1.4 + s * 1.95, 42, y1, 3, RED, -s);
    // The last plank reaches the short bolt. Its bearers land on the last
    // peg of the Gallery deck and tuck under the plank, clear of the jump.
    const end = r.doors['th-10'].at[2] + 3,
      width = -3.8 - end;
    for (const z of [1.1, 2.9]) {
      m.box(end + (width - 0.9) / 2, 73.24, z, width + 0.9, 0.26, 0.24, { ...timber, solid: false }, 't');
      m.box(end + width / 2, 73.5, z, width, 0.36, 0.24, { ...timber, solid: false }, 'bt');
    }
    m.box(end + width / 2, 73.86, 1.98, width, 0.14, 2.88, { ...pale, tint: 0xd2a878 });
    // The top breadth hangs from the rail in shallow folds.
    m.box(-1.4, 74, 0.53, 6.4, 2.9, 0.86, { ...timber, tint: 0x926a50, solid: false }, 'btn');
    const dye: Coat = { tex: 'roving', tint: c.shade(RED, 0.8), solid: false, cell: 4, glow: 0.23 };
    for (let i = 0; i < 10; i++) {
      const fold = (j: number, y: number): P => [-3 + j * 0.32, y, 1.13 + 0.09 * Math.sin(j * 2.2)];
      m.quad(fold(i, 74), fold(i + 1, 74), fold(i + 1, 76.9), fold(i, 76.9), dye);
    }
    // One last loose turn, draped over the near shoulder of the tall bolt.
    // The pale selvedge falls just short of its highest tape.
    const flap = (u: number, t: number): P => {
      const bow = Math.sin(Math.PI * t);
      return [0.23 + 0.54 * u - t * 0.17 - bow * 0.09, 76.6 - t * (1.68 - u * 0.65), 3.04 + 0.15 * Math.sin(Math.PI * u) + 0.39 * t + 0.17 * bow];
    };
    for (let i = 0; i < 6; i++) {
      const u = i / 6, v = (i + 1) / 6;
      for (const [a, b] of [[0, 0.4], [0.4, 0.84], [0.84, 0.9], [0.9, 1]])
        m.quad(flap(u, b), flap(v, b), flap(v, a), flap(u, a), { ...dye, double: true, tint: a === 0.84 ? 0xe9bd8c : c.shade(RED, 1.24 - i * 0.05) });
    }
    // Between the two it hangs from a sleeper as high as the top landing. After `#caught` a stitch has run in it, from the drift at its foot to there.
    m.box(-1.4, 73.6, 0.7, 3.1, 0.4, 1.4, { ...timber, tint: 0x7a5a50 });
    runCloth(m, r, -1.4, 42.02, 1.36, { x0: -2.95, x1: 0.15, top: 74, w: 1.5, ran: r.flag('#caught'), tint: (y) => c.shade(RED, 0.72 + ((y - 42) / 32) * 0.2), glow: 0.32, deep: 0.66, out: (x) => 0.05 * Math.sin(x * 5) });
    // What it is nailed to.
    m.box(-1.4, 76.9, 0.9, 6.4, 0.6, 1.8, { ...timber, solid: false, tint: 0x7a5a50 });
  });
  // Over the edge of the road down there it goes on, a tongue of it as long as a house.
  const tongue: P[] = [[22.16, 42.05, -1.4], [19.8, 42.05, -1.4], [17.4, 42.06, -1.4], [16.3, 42.03, -1.4], [16.05, 41.4, -1.4], ...Array.from({ length: 7 }, (_, i): P => [16 + Math.sin(i) * 0.12, 39.6 - i * 1.6, -1.4 + Math.sin(i * 0.6) * 0.12])];
  for (let i = 1; i < tongue.length; i++) {
    const [a, b] = [tongue[i - 1], tongue[i]],
      w = i <= 2 ? 1.42 : 1.7,
      v = i === 1 ? 1.42 : 1.7;
    m.quad([a[0], a[1], a[2] - w], [b[0], b[1], b[2] - v], [b[0], b[1], b[2] + v], [a[0], a[1], a[2] + w], { tex: 'roving', tint: c.shade(RED, i % 2 ? 1 : 0.95), glow: 0.16, double: true, solid: false, cell: 99 });
  }
}

/** What there is to see where the sun comes in, and the roof with what everything hangs from. */
function day(m: Mason, r: ShapeKit) {
  const hidden: Coat = { ...flat(0x4a3c3c, 0.5), solid: 'wood' },
    reveal: Coat = { ...timber, tint: 0x9a7a66 };
  for (const s of ['n', 'e'] as const) r.wall(s, hidden, { reveal });
  // West and south have a hole in them each, as wide as the hemp is drawn aside.
  const holes = { w: [-10, 6, 18, 32], s: [1, 19, 46.8, 71.2] } as const;
  for (const side of ['w', 's'] as const) {
    const [x0, x1, y0, y1] = holes[side];
    r.wall(side, hidden, { to: y0, reveal });
    r.wall(side, hidden, { from: y1, reveal });
    onWall(r, m, side, () => {
      m.quad([-24, y0, 0], [x0, y0, 0], [x0, y1, 0], [-24, y1, 0], hidden);
      m.quad([x1, y0, 0], [24, y0, 0], [24, y1, 0], [x1, y1, 0], hidden);
      const n = 12;
      for (let i = 0; i < n; i++) {
        const [p, q] = [c.mix(y0, y1, i / n), c.mix(y0, y1, (i + 1) / n)],
          t = (i + 0.5) / n;
        m.quad([x0 - 1, p, -0.3], [x1 + 1, p, -0.3], [x1 + 1, q, -0.3], [x0 - 1, q, -0.3], flat(side === 'w' ? blend(0xf0a868, 0xffe4ac, Math.sin(Math.min(1, t * 1.25) * Math.PI) ** 0.8) : blend(0xf4c48c, 0xffecc4, t)));
      }
    });
  }
  let_in(m, GAPS.west, { ...timber, cell: 3 }, { ...timber, cell: 3 }, { ...timber, tint: 0xd8ac84, cell: 3 });
  let_in(m, GAPS.high, { ...timber, cell: 3 }, { ...timber, cell: 3 }, { ...timber, tint: 0xd8ac84, cell: 3 });
  const far = silhouettes(m, r, 1, -0.24);
  // West: the sun on the edge of the cloth, and the wood its rags hang down to.
  far.round('w', -3.4, 25.4, 2.5, 2.5, 0xfff4cc, 22);
  far.band('w', [[-10, 18, 21.4], [-7, 18, 22.6], [-4, 18, 21.6], [-1, 18, 22.4], [2, 18, 23.6], [6, 18, 22.8]], 0xe0a074);
  for (const [x, w, y] of [[-8.6, 1.5, 24], [-5.7, 0.9, 27], [1.4, 1.4, 23.6], [4.2, 1.7, 25.6]]) far.band('w', [[x - w, y + 1, 32], [x - w * 0.4, y - 0.6, 32], [x + w * 0.3, y + 0.5, 32], [x + w, y - 0.2, 32]], 0xd09470);
  far.band('w', [[-10, 18, 19.8], [-6, 18, 20.6], [-2, 18, 19.6], [3, 18, 20.8], [6, 18, 20]], 0xc08468);
  // South: the great beams far off, one over another.
  far.band('s', [[1, 47, 53], [6, 47, 54.6], [12, 47, 53.4], [19, 47, 55.4]], 0xe8b480);
  far.line('s', [[1, 63.4], [19, 65]], 1.6, 0xe4b484);
  far.line('s', [[13.4, 47], [13.4, 71]], 1.9, 0xdca87c);
  for (const x of [3, 5.4, 8.2, 10.4, 16.2]) far.line('s', [[x, 64], [x + 0.2, 57 + ((x * 7) % 5)]], 0.16, 0xd8a47c);
  // A few warps are left standing in each.
  for (const [g, list] of [[GAPS.west, [172, 178.5, 190, 197]], [GAPS.high, [234, 241, 247.5, 255, 261]]] as const) for (const a of list) m.bar(at(a, g.lo, WALL - 0.2), at(a + 0.6, g.hi, WALL - 0.2), 0.07, { ...peg, tint: 0x9c7864 }, 4);
  for (const g of [GAPS.west, GAPS.high]) for (const y of [g.lo - 0.1, g.hi]) c.tube(m, Array.from({ length: 9 }, (_, i) => at(c.mix(g.a, g.b, i / 8), y, WALL - 0.25)), 0.28, { ...peg, tint: 0x8a6a60 }, { n: 6 });

  // The roof is light, and in it is what the bob hangs from: a wheel, on two beams.
  r.ceiling({ ...flat(0xf0cf98, 0.86), solid: 'wood' }, { y: 79 });
  const beam: Coat = { ...peg, tint: 0x8c6e64, glow: 0.2, cell: 8 };
  for (const x of [-1.5, 1.5]) c.beam(m, [x, 77.6, 23.2], [x, 77.6, -23.2], 0.9, 1.5, beam);
  for (const z of [-15, 15]) c.beam(m, [-23.2, 78.5, z], [23.2, 78.5, z], 0.8, 0.9, { ...beam, tint: 0xa08070 });
  for (const s of [-1, 1]) m.at(s * 0.5, 76.2, 0, Math.PI / 2, () => c.tube(m, c.ring(0, 0, 0, 1.75, { up: true, n: 16 }), 0.24, { ...beam, tint: 0x7a5e58 }, { n: 5, caps: false }));
  m.bar([-1.9, 76.2, 0], [1.9, 76.2, 0], 0.3, { ...beam, tint: 0x5c484a }, 8);
}

/** What the place is called after: four strands stretched along the floor, and the sledge that was to have come towards you as they wound up. */
function making(m: Mason) {
  const yarn: Coat = { tex: 'twist', tint: 0xffe4b4, solid: false, cell: 99, glow: 0.1 },
    wood: Coat = { ...timber, tint: 0xa88470, solid: false, cell: 3 };
  for (let i = 0; i < 4; i++) c.tube(m, [-9, -4, 1, 6, 11, 16].map((x, j): P => [x, 1.22 - (j % 5 ? 0.05 + ((i * 3 + j) % 3) * 0.03 : 0), c.mix(-13.6 + i * 0.8, -12.4, j === 5 ? 0.75 : 0)]), 0.13, yarn, { n: 5 });
  m.clip(1, -0.8, -12.4, 20, 2.08, 2.7, 'cloth');
  // Out at the end the four of them are drawn together.
  m.clip(12.25, -0.8, -12.4, 2.5, 2.08, 2.1, 'cloth');
  m.clip(14.75, -0.8, -12.4, 2.5, 2.08, 1.2, 'cloth');
  for (const x of [-9.4, -0.6, 8]) {
    m.box(x, 0.98, -12.4, 0.34, 0.2, 3.6, wood);
    for (const s of [-1, 1]) for (const q of [-0.5, 0.5]) c.beam(m, [x + q, dish(x + q, -12.4 + s * 1.5), -12.4 + s * 1.5], [x, 1.1, -12.4 + s * 1.3], 0.16, 0.2, wood);
  }
  m.box(17.6, 0.34, -12.4, 3.2, 0.24, 2.4, { ...timber, tint: 0xc89c78 });
  for (const s of [-1, 1]) c.beam(m, [15.6, 0.2, -12.4 + s], [19.4, 0.2, -12.4 + s], 0.2, 0.36, wood);
  c.beam(m, [16.6, 0.5, -12.4], [16.6, 1.7, -12.4], 0.5, 0.5, wood);
  k.coil(m, 18.4, 0.58, -12.4, 1.5, { tint: ROPE });
  for (const [x, z, s] of [[-19.4, -9.4, 2], [20.4, -8, 1.9], [-19.6, 12.2, 1.7]]) k.coil(m, x, 0, z, s, { tint: HEMP, high: 2 });
}

/** The room itself. 48 x 80 x 48. Doors at 0, 22, 34, 42 and 74. */
export function ropewalk(m: Mason, r: ShapeKit) {
  r.daylight();
  day(m, r);
  ground(m);
  round(m);
  hanks(m);
  road(m, r);
  bob(m);
  making(m);
  const D = (id: string) => r.doors[id].at;
  deck(m, 14, 23.4, -23.3, -14.5, D('th-6')[1], 'w');
  deck(m, -23.4, -16.4, D('th-9')[2] - 3, D('th-9')[2] + 3, D('th-9')[1], 'e');
  deck(m, 16.4, 23.4, D('th-7')[2] - 7, D('th-7')[2] + 3, D('th-7')[1], 'w');
  deck(m, 18.4, 23.4, D('th-10')[2] - 5, D('th-10')[2] + 3, D('th-10')[1], 'w', [19.2, 22.9, D('th-10')[2] - 2, D('th-10')[2] + 1]);
  red(m, r);
  pen(m, r);
  mouths(m, r);
  cradle(m, r);
  pull(m, r, false);

  /* Light: what comes up out of the hole, on the point of the bob and the underside of everything; the evening; a little from the roof. */
  m.lamp(0, -3, 0, 0x4fe0c8, 21, 4.6);
  m.lamp(0, 2.6, 0, 0x48dcc0, 17, 5);
  r.halo(0, 0.6, 0, 0x3fe0c4, 22, 0.75, 0.1);
  // Its own lamps, upside down in black water.
  for (let i = 0; i < 9; i++) r.halo(...at(i * 40 + 13, -24.5, 5.4 + ((i * 5) % 3) * 1.5), 0xffd08c, 1.5 - (i % 3) * 0.3, 0.8, 0.12);
  m.lamp(-14, 27, 4, 0xffc27c, 34, 2.6);
  m.lamp(10, 34, -6, 0xffc890, 40, 1.9);
  m.lamp(-6, 62, 8, 0xffe0a8, 46, 2.4);
  m.lamp(-8, 9, -14, 0xd0a890, 26, 1.3);

  marks(r, 'ring', [[14.6, 50.4, 4], [13.4, 58.8, -4], [14.6, 67, 3], [15.4, 76.8, -7], [-4.2, 31, 4.4]]);
  r.mark('patch', 0, 25.8, 6.4);
  r.mark('shaft', -8, 78.6, 8);
  r.mark('bed', 14, 0, 17.6, Math.PI);
  r.mark('net', PATCH, dish(PATCH, 0), 0);
  r.mark('stall', -8, 0, -21.6, 0);
  r.mark('farthing', 20, 0, -1);
  r.mark('farthing', 10, dish(10, 8), 8);
  for (const a of [214, 255, 271, 318, 329, 337, 348, 396]) r.mark('farthing', ...at(a, a === 329 ? 14.2 : a === 337 ? 15.3 : undefined));
  r.mark('farthing', 20.4, 22, -19);
  r.mark('floor22', 14.4, 22, -20);
  for (const a of [430, 585]) r.mark('perch', ...at(a, turnY(a) - 1.9));
  marks(r, 'nib', [[-14, 0, -8], [-6, 0, 14], [14, dish(14, -8), -8], [6, 0, -16]]);
}
