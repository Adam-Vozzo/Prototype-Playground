/**
 * Knot Hall: the inside of a coil of rope as it was laid down on a deck. One hawser as thick as a cart, to and fro on itself six times round
 * the hall, and what is left of it goes up over a beam, across overhead and out through the wall. It is open towards the doors, where the
 * ship begins: a bulkhead, a round-headed port, and the day coming through that on to the ring. Over it all a dark sail. One loud thing: the
 * pennant hung out at the door above, and the two cords of the same stuff that lead there.
 */
import { Vector3 } from 'three';
import { flat, silhouettes, type Side } from './air';
import { blend } from './dress';
import { rim } from '../../hollow';
import { socket } from '../../kits/joinery';
import { towed } from './well';
import { c, k, onWall, shelf, type Coat, type Mason, type P, type ShapeKit } from './bits';

const TAU = Math.PI * 2;
/** What the pennant is dyed with, and what the Snarl was keeping back. */
export const SIGNAL = 0x27ae9f;
const CREAM = 0xf6e6c4,
  HEMP = 0xf8c488,
  /** Laid up round the walls it stands in its own shade: it is what the ring is seen against. */
  LAID = 0x284a68,
  timber: Coat = { tex: 'plank', tint: 0x8c6864, solid: 'wood', cell: 2, glow: 0.1 },
  gloom: Coat = { ...timber, tint: 0x5a4450 };

/** Thickness of a course, half of it; where the middle of the rope runs, and how round its corners are. */
const R = 0.8,
  LINE = 20.55,
  TURN = 9;
/** Its two ends, along the south wall and along the west, and where the last course leaves the others. */
const SOUTH = -1.8,
  WEST = 9.2,
  LEAVE = 2;

/** Three strands, laid up right-handed: the grooves between them are what says rope. `keep` leaves out what nobody sees. */
export function hawser(m: Mason, pts: P[], r: number, tint: number, o: { lay?: number; turn?: number; keep?: (out: Vector3, i: number) => boolean; glow?: number; groove?: number; own?: (i: number) => number } = {}) {
  const V = pts.map((p) => new Vector3(...p)),
    s = new Vector3(),
    d = new Vector3(),
    lay = o.lay ?? r * 7;
  let long = 0;
  const rows = V.map((p, i) => {
    if (i) long += p.distanceTo(V[i - 1]);
    d.subVectors(V[i + 1] ?? p, V[i - 1] ?? p).normalize();
    if (!i) {
      s.set(0, 1, 0).cross(d);
      if (s.lengthSq() < 0.02) s.set(1, 0, 0);
    }
    s.addScaledVector(d, -s.dot(d)).normalize();
    const t = d.clone().cross(s);
    return {
      long,
      at: Array.from({ length: 13 }, (_, j) => {
        const a = (o.turn ?? 0) + (long / lay) * TAU + (Math.floor(j / 4) * TAU) / 3 + [0, 0.42, 1.05, 1.68][j % 4],
          q = r * [0.72, 0.94, 1, 0.94][j % 4];
        return p.clone().addScaledVector(s, Math.cos(a) * q).addScaledVector(t, Math.sin(a) * q);
      }),
    };
  });
  const coat: Coat = { tex: 'roving', tint, solid: false, cell: 99, glow: o.glow },
    deep = { ...coat, tint: c.shade(tint, o.groove ?? 0.84) },
    out = new Vector3(),
    // `own`: how much, from 0 to 1, its light is its own at that point and not the room's. For where it passes from one room into another.
    lit = (i: number, shadeOf: number) => {
      if (!o.own) return;
      const [a, b] = [i - 1, i].map((n) => o.own!(n)),
        [ga, gb] = [a, b].map((k) => c.mix(o.glow ?? 0, 0.8, k)),
        [ta, tb] = [a, b].map((k) => c.shade(shadeOf, 1 - 0.2 * k));
      return { glow: [ga, ga, gb, gb], tint: [ta, ta, tb, tb] };
    };
  for (let i = 1; i < rows.length; i++)
    for (let j = 0; j < 12; j++) {
      const [a, b] = [rows[i - 1], rows[i]];
      out.copy(a.at[j]).add(a.at[j + 1]).add(b.at[j]).add(b.at[j + 1]).multiplyScalar(0.25).sub(V[i - 1].clone().add(V[i]).multiplyScalar(0.5)).normalize();
      if (o.keep && !o.keep(out, i)) continue;
      const u = (j % 4) / 4,
        w = u + 0.25,
        [v0, v1] = [a.long / 3, b.long / 3];
      m.quad(a.at[j].toArray(), a.at[j + 1].toArray(), b.at[j + 1].toArray(), b.at[j].toArray(), j % 4 ? coat : deep, [[u, v0], [w, v0], [w, v1], [u, v1]], lit(i, (j % 4 ? coat : deep).tint!));
    }
}
/**
 * The same as one sees it from a step away: each strand is round, its light turns with it, and it goes dark down in the groove. `fine(i)`: into how
 * many pieces the stretch before the i-th point goes. `keep` as above.
 */
function strands(m: Mason, pts: P[], r: number, tint: number, o: { lay?: number; glow?: number; keep(out: Vector3, i: number): boolean; fine(i: number): number }) {
  const V = pts.map((p) => new Vector3(...p)),
    lay = o.lay ?? r * 7,
    // How far from the middle of the rope the middle of a strand lies, and how thick it is; and where along its round the points are.
    [MID, FAT] = [0.34, 0.66],
    meet = MID / 2 + Math.sqrt(FAT * FAT - MID * MID * 0.75),
    edge = Math.atan2(meet * Math.sin(Math.PI / 3), meet / 2 - MID),
    AT = [-1, -0.72, -0.36, 0, 0.36, 0.72, 1].map((q) => q * edge),
    path: { p: Vector3; i: number }[] = [];
  V.forEach((p, i) => {
    const n = i ? o.fine(i) : 1,
      [a, b, e] = [V[i - 2] ?? V[Math.max(0, i - 1)], V[Math.max(0, i - 1)], V[i + 1] ?? p];
    for (let k = 1; k <= n; k++) {
      // Through its points in a curve.
      const t = k / n,
        q = new Vector3();
      for (const x of ['x', 'y', 'z'] as const) q[x] = 0.5 * (2 * b[x] + (p[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * p[x] - e[x]) * t * t + (3 * b[x] - a[x] - 3 * p[x] + e[x]) * t * t * t);
      path.push({ p: q, i });
    }
  });
  const s = new Vector3(),
    d = new Vector3();
  let long = 0;
  const rows = path.map(({ p }, i) => {
      if (i) long += p.distanceTo(path[i - 1].p);
      d.subVectors(path[Math.min(path.length - 1, i + 1)].p, path[Math.max(0, i - 1)].p).normalize();
      if (!i) s.set(0, 1, 0).cross(d);
      s.addScaledVector(d, -s.dot(d)).normalize();
      const t = d.clone().cross(s),
        on = (a: number, q: number) => new Vector3().addScaledVector(s, Math.cos(a) * q).addScaledVector(t, Math.sin(a) * q);
      return {
        long,
        at: Array.from({ length: 21 }, (_, j) => {
          const a = (long / lay) * TAU + (Math.floor(j / 7) * TAU) / 3;
          return on(a, MID * r).addScaledVector(on(a + AT[j % 7], FAT * r), 1).add(p);
        }),
        across: Array.from({ length: 21 }, (_, j) => on((long / lay) * TAU + (Math.floor(j / 7) * TAU) / 3 + AT[j % 7] + Math.PI / 2, 1)),
      };
    }),
    nor = (i: number, j: number): P => new Vector3().subVectors(rows[Math.min(rows.length - 1, i + 1)].at[j], rows[Math.max(0, i - 1)].at[j]).cross(rows[i].across[j]).negate().normalize().toArray() as P,
    coat: Coat = { tex: 'roving', tint, solid: false, cell: 99, glow: o.glow },
    // The ports wash the middle turns pale. Keep a dark foot under
    // them and the uppermost course in the shade of the sail.
    shades = [0.5, 0.8, 0.98, 1.06, 0.98, 0.8, 0.5],
    lit = rows.map(({ at }) => at.map(({ y }, j) => {
      const sun = Math.max(0, Math.min(1, (y - 0.28) / 1.6, (9.6 - y) / 3.4));
      return c.shade(blend(tint, 0xb9ddcc, sun), shades[j % 7]);
    })),
    out = new Vector3();
  for (let i = 1; i < rows.length; i++) {
    const [a, b] = [rows[i - 1], rows[i]];
    for (let j = 0; j < 20; j++) {
      const e = j + 1,
        [u, w] = [j % 7, (j % 7) + 1];
      if (w === 7) continue;
      out.copy(a.at[j]).add(a.at[e]).add(b.at[j]).add(b.at[e]).multiplyScalar(0.25).sub(path[i - 1].p).addScaledVector(d.subVectors(path[i].p, path[i - 1].p), -0.5).normalize();
      if (!o.keep(out, path[i].i)) continue;
      const [v0, v1] = [a.long / 3, b.long / 3];
      m.quad(a.at[j].toArray(), a.at[e].toArray(), b.at[e].toArray(), b.at[j].toArray(), coat, [[u / 6, v0], [w / 6, v0], [w / 6, v1], [u / 6, v1]], { nor: [nor(i - 1, j), nor(i - 1, e), nor(i, e), nor(i, j)], tint: [lit[i - 1][j], lit[i - 1][e], lit[i][e], lit[i][j]] });
    }
  }
}
/** Where a hawser has been cut: three strands, each with the yarns going round in it, and a cord round the end so that it stays one. */
function cut(m: Mason, at: P, back: P, r: number, tint: number) {
  const n = new Vector3(at[0] - back[0], at[1] - back[1], at[2] - back[2]).normalize(),
    u = new Vector3(0, 1, 0).cross(n).normalize(),
    v = n.clone().cross(u),
    p = (q: number, a: number, off: number, cx = 0, cy = 0): P => new Vector3(...at).addScaledVector(u, cx + Math.cos(a) * q).addScaledVector(v, cy + Math.sin(a) * q).addScaledVector(n, off).toArray() as P;
  m.poly(Array.from({ length: 14 }, (_, i) => p(r * 0.97, (i / 14) * TAU, 0.02)), { tex: 'roving', tint: c.shade(tint, 0.62), solid: false, cell: 99 });
  for (let s = 0; s < 3; s++) {
    const a = (s / 3) * TAU + 0.5,
      [x, y] = [Math.cos(a) * r * 0.49, Math.sin(a) * r * 0.49];
    for (const [q, off, t] of [[0.44, 0.06, 1.25], [0.33, 0.08, 0.95], [0.22, 0.1, 1.3], [0.1, 0.12, 0.9]] as const) m.poly(Array.from({ length: 11 }, (_, i) => p(r * q, (i / 11) * TAU, off, x, y)), { tex: 'plain', tint: c.shade(tint, t), solid: false, cell: 99 });
  }
  const mid: P = [at[0] - n.x * 0.42, at[1] - n.y * 0.42, at[2] - n.z * 0.42];
  c.tube(m, [c.mixP(mid, at, -0.6), mid, c.mixP(mid, at, 0.6)], r * 1.05, { tex: 'twist', uv: 0.6, tint: CREAM, solid: false, cell: 99 }, { n: 14 });
}

interface Step {
  x: number;
  z: number;
  /** Into the ring. */
  nx: number;
  nz: number;
}
/** The way every course lies, from its south end round by east and north to its west end. */
function lain(each: number): Step[] {
  const q = LINE - TURN,
    out: Step[] = [],
    run = (a: [number, number], b: [number, number], nx: number, nz: number) => {
      const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / each));
      for (let i = 0; i < n; i++) out.push({ x: c.mix(a[0], b[0], i / n), z: c.mix(a[1], b[1], i / n), nx, nz });
    },
    round = (cx: number, cz: number, from: number) => {
      const n = Math.round((TURN * Math.PI) / 2 / each);
      for (let i = 0; i < n; i++) {
        const a = from + (i / n) * (Math.PI / 2);
        out.push({ x: cx + Math.sin(a) * TURN, z: cz + Math.cos(a) * TURN, nx: -Math.sin(a), nz: -Math.cos(a) });
      }
    };
  run([SOUTH, LINE], [q, LINE], 0, -1);
  round(q, q, 0);
  run([LINE, q], [LINE, -q], -1, 0);
  round(q, -q, Math.PI / 2);
  run([q, -LINE], [-q, -LINE], 0, 1);
  round(-q, -q, Math.PI);
  run([-LINE, -q], [-LINE, WEST], 1, 0);
  out.push({ x: -LINE, z: WEST, nx: 1, nz: 0 });
  return out;
}

/** The same dyed canvas as the pennant, drawn over all the turns of
 * the hawser. The eyes of the two splices pass through each other. */
function whipping(m: Mason, courses: number) {
  const h = courses * 2 * R,
    cloth = c.deco({ tex: 'rag', uv: 1.7, double: true, glow: 0.24 }),
    at = (u: number, y: number, lift = 0): P => [
      u * (0.97 + 0.12 * Math.cos(y * TAU / h)) + 0.1 * Math.sin(y),
      y, 1 - 0.065 * Math.cos(y * TAU / (2 * R)) + lift,
    ],
    line = [-1, -0.9, -0.81, 0.81, 0.9, 1],
    levels = [0.03, ...Array.from({ length: courses * 2 }, (_, i) => R * (i + 1)), h + 0.12];
  for (let j = 1; j < line.length; j++) {
    const u = line[j - 1], v = line[j],
      tint = [0x0c4050, 0xb7d9bc, SIGNAL, 0xb7d9bc, 0x0c4050][j - 1];
    for (let i = 1; i < levels.length; i++) {
      const a = levels[i - 1], b = levels[i];
      m.quad(at(u, a), at(v, a), at(v, b), at(u, b), { ...cloth, tint });
    }
    m.quad(at(u, h + 0.12), at(v, h + 0.12), [v, h - 0.14, -0.3], [u, h - 0.14, -0.3], { ...cloth, tint });
    m.quad(at(v, 0.03), at(u, 0.03), [u, 0.06, 0], [v, 0.06, 0], { ...cloth, tint });
  }
  for (const s of [-1, 1]) {
    const loop = Array.from({ length: 17 }, (_, i) => {
      const a = TAU * i / 16;
      return at(0.61 * Math.sin(a), h - 2.72 + s * (0.78 - 0.93 * Math.cos(a)), 0.14 + s * 0.08 * Math.sin(2 * a));
    });
    c.tube(m, loop, 0.083, c.deco({ tex: 'twist', tint: s > 0 ? 0xbde2cc : 0x70b7ad, glow: 0.36 }), { n: 5, caps: false });
  }
}

/** The room itself. 44 x 24 x 44. */
export function coiled(m: Mason, r: ShapeKit) {
  const out = r.doors['th-4'].at,
    rnd = c.chance(m, 4, 3, 2, 1);
  r.outlook();
  r.daylight();
  // Boards, scrubbed by somebody and then danced on.
  r.floor({ tex: 'plank', tint: 0xe8c4ac, solid: 'wood', uv: 3.8, cell: 1.2 });

  /* The day out there: a dusk with dust in it, gold where the port throws the sun, and dark long before the roof. */
  const haze = (x: number, y: number, z: number): number => {
    const up = Math.min(1, Math.max(0, (y - 7) / 14)),
      sun = Math.exp(-((Math.hypot((x - 11) * 0.7, (y - 9) * 1.25, (z + 19) * 0.55) / 9.5) ** 2));
    return blend(up < 0.5 ? blend(0x5d687e, 0x48536c, up * 2) : blend(0x48536c, 0x26213e, up * 2 - 1), 0xffc474, sun * 0.85);
  };
  const port = { x0: 3.6, x1: 13, y0: 11.8, y1: 20.6 },
    hidden: Coat = { ...flat(0x33262f, 0.6), solid: 'cloth' },
    reveal: Coat = { ...timber, cell: 1.5 };
  for (const side of ['n', 'e', 'w'] as const) r.wall(side, hidden, { reveal });
  r.wall('s', hidden, { to: port.y0, reveal });
  r.wall('s', hidden, { from: port.y1 });
  // The sun stands behind this one, and the floor ends in the very plane of the wall: without a second skin behind it the day comes in along its foot.
  onWall(r, m, 's', (long, doors) => {
    let a = -long;
    for (const q of [...[...doors].sort((p, e) => p.x - e.x), { x: long + 0.5, w: 1 }]) {
      m.quad([a, -0.1, -0.05], [q.x - q.w / 2, -0.1, -0.05], [q.x - q.w / 2, port.y0, -0.05], [a, port.y0, -0.05], hidden);
      a = q.x + q.w / 2;
    }
  });
  r.ceiling({ ...flat(0x2c2132, 0.8), solid: 'wood' });
  /** Where the bulkhead stops and the haze begins, along each wall. */
  const airy = { n: [-21.4, 21.4], e: [-21.4, 21.4], w: [-10.6, 21.4], s: [-21.4, 1.4] } as const;
  for (const side of ['n', 'e', 'w', 's'] as const)
    onWall(r, m, side, () => {
      const [lo, hi] = airy[side],
        n = Math.round((hi - lo) / 2.4),
        w = (hi - lo) / n;
      for (let i = 0; i < n; i++)
        for (let y = 7; y < 23.4; y += 0.6) {
          const u = lo + (i + 0.5) * w,
            t = Math.min(23.4, y + 0.6),
            [x, z] = side === 'n' ? [u, -21.4] : side === 's' ? [-u, 21.4] : side === 'e' ? [21.4, u] : [-21.4, -u];
          m.quad([u - w / 2, y, 0.02], [u + w / 2, y, 0.02], [u + w / 2, t, 0.02], [u - w / 2, t, 0.02], flat(haze(x, y + 0.3, z)));
        }
    });

  /* What else is kept in here, too deep in it to be more than a shape. */
  const { line, band, round: disc } = silhouettes(m, r),
    /** Another coil, or a pile of them: courses with round ends. */
    pile = (side: Side, x: number, top: number, w: number, tint: number, course = 1.7) => {
      for (let y = top; y > 7; y -= course) {
        const h = course / 2,
          end = (s: number) => Array.from({ length: 5 }, (_, i): [number, number, number] => {
            const a = ((s < 0 ? i : 4 - i) / 4) * (Math.PI / 2);
            return [x + s * (w / 2 - h + Math.cos(a) * h), y - h - Math.sin(a) * h, y - h + Math.sin(a) * h];
          });
        band(side, [...end(-1), ...end(1)], tint);
        line(side, [[x - w / 2 + h, y - course], [x + w / 2 - h, y - course]], 0.16, blend(tint, 0x2c2132, 0.3));
      }
    };
  // North: a mast going up out of sight, with its shrouds.
  pile('n', 14, 14.6, 11, 0xc98c66);
  pile('n', 4.6, 11.8, 9, 0xa8766a);
  line('n', [[-8.6, 7], [-8.6, 23.4]], 2, 0x5c4454);
  line('n', [[-12.4, 17.9], [-4.8, 17.9]], 0.9, 0x523c4e);
  for (const s of [-1, 1]) {
    for (let i = 1; i < 6; i++) line('n', [[-8.6 + s * (0.8 + i * 0.36), 23], [-8.6 + s * (1.6 + i * 1.75), 7]], 0.17, 0x604858);
    for (let y = 9; y < 22; y += 1.5) {
      const t = (23 - y) / 16;
      line('n', [[-8.6 + s * c.mix(1.16, 3.35, t), y], [-8.6 + s * c.mix(2.6, 10.35, t), y]], 0.12, 0x604858);
    }
  }
  pile('n', -17.4, 12.4, 9, 0x94696a);
  // East: a block and its tackle, with a load on.
  pile('e', -13, 12.8, 10, 0xb67c66);
  pile('e', 12.6, 15.8, 12, 0x86606a);
  for (const x of [-2.2, -1, 0.2, 1.4]) line('e', [[x, 23.4], [x * 0.7, 13.4]], 0.2, 0x5e4656);
  disc('e', -0.3, 13, 1.9, 2.5, 0x664a56);
  disc('e', -0.3, 13, 0.62, 0.62, 0x9a7068);
  line('e', [[-0.3, 10.6], [-0.3, 9.6], [0.5, 8.9], [0.4, 8], [-0.4, 7.7]], 0.42, 0x664a56);
  // West: hanks on pegs, as long as houses.
  pile('w', 16.4, 11.8, 10, 0x7c5a66);
  for (const [x, w, y, tint] of [[-5.4, 2.4, 9.6, 0x6a4e5e], [2.4, 2, 11.4, 0x745464], [8.8, 2.3, 10.2, 0x664a5a]] as const) {
    // Down one side, round and up the other, over a peg.
    for (const q of [1, 0.62, 0.26]) line('w', [[x - 0.32, 20.1], [x - w * q * 0.6, 19.2], [x - w * q * 0.92, 17.6], ...Array.from({ length: 19 }, (_, i): [number, number] => [x - Math.cos((i / 18) * Math.PI) * w * q, y + (1 - q) * 2 + (1 - Math.sin((i / 18) * Math.PI)) * w * q]), [x + w * q * 0.92, 17.6], [x + w * q * 0.6, 19.2], [x + 0.32, 20.1]], 0.55, tint);
    line('w', [[x, 19.4], [x, 20.6]], 0.8, 0x4a3646);
  }
  // South, past the port.
  pile('s', -13.4, 14.2, 13, 0x7a5866);

  /* The rope. */
  const steps = lain(0.74),
    leave = steps.findIndex((s) => s.nz === 1 && s.x < LEAVE),
    course = (j: number, i: number): P => {
      const s = steps[i],
        a = Math.sin(i * 0.14 + j * 2.1) * 0.07 + Math.sin(i * 0.056 + j * 1.3) * 0.08;
      return [s.x + s.nx * a, R + j * R * 2 + Math.sin(i * 0.09 + j) * 0.03, s.z + s.nz * a];
    },
    way: P[] = [],
    side: Step[] = [],
    level: number[] = [],
    last = steps.length - 1,
    put = (p: P, s: Step, j: number) => (way.push(p), side.push(s), level.push(j)),
    // Its end was cut, and lies where one comes in.
    lead = c.spline([[-6.4, R, 17.5], [-4.7, R, 18.1], [-3, R, 19.6], [-1.8, R, 20.4]], 7);
  for (const p of lead.slice(0, -1)) put(p, { x: 0, z: 0, nx: 0, nz: 0 }, 0);
  for (let j = 0; j < 6; j++) {
    for (let q = 0; q <= last; q++) {
      const i = j % 2 ? last - q : q;
      if (j === 5 && i < leave) break;
      put(course(j, i), steps[i], j);
    }
    if (j === 5) break;
    // And back on itself.
    const s = steps[j % 2 ? 0 : last],
      [tx, tz] = j % 2 ? [-1, 0] : [0, 1],
      p = course(j, j % 2 ? 0 : last);
    for (let b = 1; b < 5; b++) put([p[0] + tx * Math.sin((b / 5) * Math.PI) * R, p[1] + R * (1 - Math.cos((b / 5) * Math.PI)), p[2] + tz * Math.sin((b / 5) * Math.PI) * R], s, -1);
  }
  strands(m, way, R, LAID, {
    glow: 0.36,
    // The three lowest are what one stands with one's back to.
    fine: (i) => (level[i] < 0 || level[i - 1] < 0 ? 3 : level[i] <= 2 ? 2 : 1),
    keep: (o, i) => {
      const s = side[i],
        j = level[i],
        inward = o.x * s.nx + o.z * s.nz;
      if (!s.nx && !s.nz) return true;
      if (j < 0 || level[i - 1] < 0) return true;
      return inward > (j < 4 ? -0.22 : -0.05) || (o.y > 0.1 && (j === 5 || (j === 4 && (s.x > LEAVE - 3 || s.z > 0))));
    },
  });
  cut(m, way[0], way[1], R, c.shade(LAID, 1.2));
  // Bind the straight runs, clear of the corners and both loose ends.
  for (const [x, z, yaw, courses] of [[-LINE, 4, TAU / 4, 6], [-LINE, -9, TAU / 4, 6],
    [-9, -LINE, 0, 6], [8, -LINE, 0, 5], [LINE, -8, -TAU / 4, 5],
    [LINE, 8, -TAU / 4, 5], [6, LINE, TAU / 2, 5]]) {
    m.at(x, 0, z, yaw, () => whipping(m, courses));
  }
  // Up from the last course, over the beam, through the hall and out.
  const top = way[way.length - 1],
    BEAM: P = [8.8, 19.6, -17.4],
    off = c.spline([top, [top[0] + 2.6, top[1] + 0.5, -20.45], [7.4, 12, -20.35], [8.9, 16, -20], [9.2, 18.7, -19], BEAM], 16);
  hawser(m, [...off, ...c.sag(BEAM, [-22, 19.2, 3.6], 2.5, 30).slice(1)], R, HEMP, { turn: 1, glow: 0.1 });
  onWall(r, m, 'w', () => c.tube(m, Array.from({ length: 19 }, (_, i): P => [-3.6 + Math.cos((i / 18) * TAU) * 1.22, 19.1 + Math.sin((i / 18) * TAU) * 1.22, 0.12]), 0.3, c.deco({ tex: 'iron', tint: 0x8c7470 }), { n: 6, caps: false }));
  // Behind it, well up between the turns, something smooth and dark, so that there is no hole anywhere; and to touch it is smooth too, or every
  // turn would be a step.
  for (let i = 1; i < steps.length; i++) {
    const [a, b] = [steps[i], steps[i - 1]],
      h = a.x > LEAVE || a.z > 12 ? 7.2 : 8.8;
    const [p, q] = [a, b].map((s) => [s.x + s.nx * 0.18, s.z + s.nz * 0.18]);
    m.quad([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], h, q[1]], [p[0], h, p[1]], { ...flat(0x5a3830, 0.46), double: true });
  }
  // What one stands on up there is just under the top of the rope and just over the dark behind it, never in the air above either.
  const under = 0.18,
    inner = 0.55,
    long = LINE - TURN,
    thick = 21.4 - LINE + inner,
    mid = LINE - inner + thick / 2,
    corner = (cx: number, cz: number, from: number, h: number) => {
      for (let i = 0; i < 6; i++) {
        const [p, q] = [from + (i / 6) * (Math.PI / 2), from + ((i + 1) / 6) * (Math.PI / 2)],
          on = (t: number): P => [cx + Math.sin(t) * (TURN + 0.2), h - 0.3, cz + Math.cos(t) * (TURN + 0.2)],
          far: P = [Math.sign(cx) * 21.4, h - 0.3, Math.sign(cz) * 21.4];
        m.at(cx, 0, cz, (p + q) / 2, () => m.clip(0, 0, TURN - inner + 0.9, 3, h - under, 1.8, 'cloth'));
        // Nobody falls down behind it.
        m.quad(far, on(p), on(q), on(q), { ...gloom, cell: 4, double: true });
      }
    };
  m.clip((SOUTH - 0.7 + long) / 2, 0, mid, long - SOUTH + 0.7, 8 - under, thick, 'cloth');
  m.clip(mid, 0, 0, thick, 8 - under, long * 2, 'cloth');
  m.clip((LEAVE + long) / 2, 0, -mid, long - LEAVE, 8 - under, thick, 'cloth');
  m.clip((LEAVE - long) / 2, 0, -mid, long + LEAVE, 9.6 - under, thick, 'cloth');
  m.clip(-mid, 0, (WEST + 0.6 - long) / 2, thick, 9.6 - under, long + WEST + 0.6, 'cloth');
  corner(long, long, 0, 8);
  corner(long, -long, Math.PI / 2, 8);
  corner(-long, -long, Math.PI, 9.6);
  // The end that lies on the floor, piece by piece, round its own bend.
  for (let i = 1; i < lead.length; i++) {
    const [a, b] = [lead[i - 1], lead[i]],
      [dx, dz] = [b[0] - a[0], b[2] - a[2]];
    m.at((a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2, Math.atan2(-dz, dx), () => m.clip(0, 0, 0, Math.hypot(dx, dz) + 0.08, 2 * R - 0.15, 1.15, 'cloth'));
  }

  /* The end the ship begins at: boards from the floor to the roof, both doors in them, and the port. */
  const board = (side: Side, lo: number, hi: number, holes: [number, number, number, number][]) =>
    onWall(r, m, side, (_, doors) => {
      const n = Math.round((hi - lo) / 1.3),
        w = (hi - lo) / n,
        gaps = [...holes, ...doors.map((d): [number, number, number, number] => [d.x - d.w / 2, d.x + d.w / 2, d.y, d.y + d.h])];
      for (let i = 0; i < n; i++) {
        const [a, b] = [lo + i * w, lo + (i + 1) * w],
          coat: Coat = { ...timber, solid: false, tint: c.shade(0xa87c70, 0.9 + rnd() * 0.16), foot: 0.3, uv: 4 },
          cuts = [a, b, ...gaps.flatMap((g) => [g[0], g[1]]).filter((v) => v > a + 0.02 && v < b - 0.02)].sort((p, q) => p - q);
        for (let q = 1; q < cuts.length; q++) {
          const [x0, x1] = [cuts[q - 1], cuts[q]],
            on = gaps.filter((g) => g[0] < (x0 + x1) / 2 && g[1] > (x0 + x1) / 2).sort((p, e) => p[2] - e[2]);
          let y = 0;
          for (const g of [...on, [0, 0, 23.4, 24]]) {
            if (g[2] > y + 0.02) m.quad([x0, y, 0.05], [x1, y, 0.05], [x1, g[2], 0.05], [x0, g[2], 0.05], coat);
            y = g[3];
          }
        }
      }
    });
  board('s', 1.4, 21.4, [[port.x0, port.x1, port.y0, port.y1]]);
  board('w', -21.4, -10.6, []);
  onWall(r, m, 's', () => {
    const { x0, x1, y0, y1 } = port,
      X = (x0 + x1) / 2,
      half = (x1 - x0) / 2,
      spring = y1 - half;
    m.quad([-22, y0, 0], [x0, y0, 0], [x0, y1, 0], [-22, y1, 0], hidden);
    m.quad([x1, y0, 0], [22, y0, 0], [22, y1, 0], [x1, y1, 0], hidden);
    // Round above, and cased as deep as the ship is thick.
    const rim: [number, number][] = [[-half, y0], [-half, spring], ...Array.from({ length: 13 }, (_, i): [number, number] => [-Math.cos(((i + 1) / 14) * Math.PI) * half, spring + Math.sin(((i + 1) / 14) * Math.PI) * half]), [half, spring], [half, y0]],
      casing: Coat = { ...timber, tint: 0xb48a74, solid: false },
      wide = ([x, y]: [number, number]): [number, number] => (y <= spring ? [x + Math.sign(x) * 0.6, y] : [x * (1 + 0.6 / half), spring + (y - spring) * (1 + 0.6 / half)]);
    for (let i = 1; i < rim.length; i++) {
      const [[a, p], [b, q]] = [rim[i - 1], rim[i]],
        [[e, f], [g, h]] = [wide(rim[i - 1]), wide(rim[i])];
      if (p >= spring && q >= spring) {
        m.quad([X + a, p, 0.05], [X + b, q, 0.05], [X + b, y1, 0.05], [X + a, y1, 0.05], { ...timber, tint: 0x8e6a62, solid: false });
        m.quad([X + b, q, -0.55], [X + a, p, -0.55], [X + a, y1, -0.55], [X + b, y1, -0.55], { ...timber, cell: 99 });
      }
      m.quad([X + a, p, 0.34], [X + b, q, 0.34], [X + g, h, 0.34], [X + e, f, 0.34], casing);
      m.quad([X + e, f, 0.34], [X + g, h, 0.34], [X + g, h, 0], [X + e, f, 0], casing);
      m.quad([X + a, p, -0.58], [X + b, q, -0.58], [X + b, q, 0.34], [X + a, p, 0.34], casing);
    }
    m.box(X, y0 - 0.42, 0.1, half * 2 + 1.8, 0.42, 1.36, { ...timber, tint: 0xb48a74 });
    // One bar up and one across.
    m.box(X, y0, -0.3, 0.34, y1 - y0, 0.3, { ...casing, tint: 0x8a6860 }, 'tb');
    m.box(X, spring - 0.15, -0.3, half * 2, 0.3, 0.28, { ...casing, tint: 0x8a6860 }, 'ew');
    // Ribs, and the knees that carry the deck over it.
    for (const x of [1.7, 15.2, 21]) {
      m.box(x, 0, 0.24, 0.8, 23.4, 0.48, { ...gloom, foot: 0.3 }, 'btn');
      m.box(x, 22.6, 4.7, 0.7, 0.8, 9.2, { ...gloom, solid: false }, 'nst');
      c.beam(m, [x, 19.8, 0.3], [x, 22.7, 2.6], 0.6, 0.7, { ...gloom, solid: false });
    }
  });
  onWall(r, m, 'w', () => {
    for (const x of [-21, -10.9]) m.box(x, 0, 0.24, 0.7, 23.4, 0.48, { ...gloom, foot: 0.3 }, 'btn');
  });

  /* Four posts, what lies across them, and the sail that is tied to them. */
  const ties: P[] = [[-19.6, 12, -19.6], [19.6, 12, -19.6], [19.6, 12, 12], [-19.6, 12, 12]];
  for (const [x, y, z] of ties) {
    m.box(x, 0, z, 1.8, 23.4, 1.8, { ...gloom, tint: 0x6c5054, foot: 0.3, cell: 2 }, 'bt');
    c.tube(m, c.ring(x, y, z, 1.35, { turns: 3, rise: 1, n: 30 }), 0.2, c.deco({ tex: 'twist', tint: k.hue.rust }), { n: 5 });
    socket(m, x, 0, z, 1.8, { ...timber, tint: 0x6a5058 }, { h: 0.5, out: 0.3 });
    // And what it stands in is stood on: two low steps.
    m.clip(x, 0, z, 2.4, 0.31, 2.4, 'wood');
    m.clip(x, 0, z, 2.1, 0.5, 2.1, 'wood');
    r.mark('snarl-tie', x + (x > 0 ? -1 : 1), y + 0.5, z + (z > 0 ? -1 : 1));
  }
  // The hand rope goes round the back of the one by the way up, and has been lashed to it there, higher than one looks from: beside the door it would be all one sees.
  if (!r.flag('#snarl')) {
    k.knot(m, -18.56, 3.52, 12.42, 0.24, 0xb08458);
    c.tube(m, [[-18.56, 3.45, 12.42], [-18.46, 3.1, 12.5], [-18.52, 2.84, 12.44]], 0.1, c.deco({ tex: 'twist', tint: 0xb08458 }), { n: 6 });
    for (let i = 0; i < 3; i++)
      c.tube(m, ([[-21.02, 11.2], [-20.72, 11.02], [-18.8, 11.02], [-18.62, 11.2], [-18.62, 12.8], [-18.8, 12.98], [-20.72, 12.98], [-21.02, 12.8], [-21.02, 11.2]] as const).map(([x, z], j): P => [x, 3.24 + i * 0.26 + j * 0.032 + Math.sin(j * 2.3 + i) * 0.02, z]), 0.135, c.deco({ tex: 'twist', uv: 0.7, tint: c.shade(0xb08458, 0.9 + (i % 2) * 0.12) }), { n: 7 });
  }
  m.box(0, 17.75, -17.4, 42.8, 1.05, 1, gloom, 'ew');
  for (const x of [-20.6, 20.6]) c.beam(m, [x, 15.4, -21.2], [x, 17.9, -17.5], 0.6, 0.6, { ...gloom, solid: false });
  for (const z of [-19.6, 12]) m.box(0, 22.4, z, 42.8, 1, 1.1, { ...gloom, solid: false }, 'ewt');
  for (const x of [-19.6, 19.6]) m.box(x, 22.5, -3.8, 1, 0.9, 29.6, { ...gloom, solid: false }, 'nst');
  const N = 15,
    sail = (u: number, v: number): P => [u * 18.4, 21.9 - 0.9 * (1 - u * u) - 0.9 * (1 - v * v) - 1.1 * (1 - u * u) * (1 - v * v) + Math.sin(u * 9 + v * 3) * 0.12 * (1 - v * v), -3.8 + v * 14.8 - (v > 0 ? 1.6 * v * (1 - u * u) : 0)];
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const [u0, u1, v0, v1] = [(i / N) * 2 - 1, ((i + 1) / N) * 2 - 1, (j / N) * 2 - 1, ((j + 1) / N) * 2 - 1],
        // What the port throws up into it.
        near = Math.exp(-((Math.hypot(u0 + 0.35, (v0 - 0.95) * 0.9) / 0.75) ** 2)),
        tint = blend(blend(0x293045, 0x363f56, (i % 3) / 2), 0x946668, near * 0.74);
      m.quad(sail(u0, v1), sail(u1, v1), sail(u1, v0), sail(u0, v0), { tex: 'rag', tint, glow: 0.45, double: true, solid: false, cell: 99 });
    }
  for (const [u, v, x, z] of [[-1, -1, -19.6, -19.6], [1, -1, 19.6, -19.6], [1, 1, 19.6, 12], [-1, 1, -19.6, 12]]) {
    k.cord(m, sail(u, v), [x - Math.sign(x) * 0.7, 22.3, z - Math.sign(z) * 0.7], { r: 0.12, tint: HEMP });
    k.knot(m, ...sail(u, v), 0.28, HEMP);
  }
  // Its edges are roped.
  for (const f of [(t: number) => sail(t, 1), (t: number) => sail(1, t), (t: number) => sail(t, -1), (t: number) => sail(-1, t)]) c.tube(m, Array.from({ length: 16 }, (_, i) => f((i / 15) * 2 - 1)), 0.1, c.deco({ tex: 'twist', tint: 0xa88474 }), { n: 5 });

  /* The ring, where the Snarl is. Outside of 14 m round (4, -4): what to jump from, and to get behind. */
  c.tube(m, c.ring(4, 0.02, -4, 14.6, { n: 72 }), 0.18, c.deco({ tex: 'roving', tint: 0xf4d8b0, glow: 0.12 }), { n: 6, caps: false });
  for (const [i, [x, z]] of ([[18.8, -13], [-9.8, -13.4], [2.4, 12.2]] as const).entries()) {
    // A length of the hawser, sawn off and stood on end.
    c.turned(m, x, 0, z, [[0, 1.72], [0.2, 1.52], [1.62, 1.42], [1.8, 1.34]], 15, { tex: 'roving', tint: c.shade(HEMP, 0.94), solid: 'cloth', cell: 1.4 }, { cap: { tex: 'roving', tint: c.shade(HEMP, 0.7), solid: 'cloth', cell: 1 }, caps: 'top' });
    for (const y of [0.34, 1.3]) c.turned(m, x, y, z, [[0, 1.5], [0.05, 1.6], [0.2, 1.6], [0.26, 1.46]], 15, c.deco({ tex: 'twist', uv: 0.6, tint: CREAM }), { caps: false });
    for (let s = 0; s < 3; s++) {
      const a = (s / 3) * TAU + i;
      for (const [q, h, t] of [[0.6, 0.03, 1.15], [0.45, 0.045, 0.92], [0.3, 0.06, 1.2], [0.14, 0.075, 0.9]]) m.poly(Array.from({ length: 12 }, (_, j): P => [x + Math.cos(a) * 0.68 + Math.cos((j / 12) * -TAU) * q, 1.8 + h, z + Math.sin(a) * 0.68 + Math.sin((j / 12) * -TAU) * q]), { tex: 'plain', tint: c.shade(HEMP, t), solid: false, cell: 99 });
    }
  }
  for (const [x, z, yaw] of [[17.6, 6, 0.6], [-11.6, 2, 1.4], [11, 12.4, 0.2], [-4, -18.4, 0.1]]) {
    const at = (t: number): P => [x + Math.cos(yaw) * t, 0.4 - Math.abs(t) * 0.02, z - Math.sin(yaw) * t];
    hawser(m, [-2, -1.3, -0.65, 0, 0.65, 1.3, 2].map(at), 0.52, c.shade(HEMP, 0.9), { lay: 3.4 });
    for (const s of [-1, 1]) cut(m, at(s * 2), at(s * 1.5), 0.52, HEMP);
    m.at(x, 0, z, yaw, () => m.clip(0, 0, 0, 4, 0.85, 0.8, 'cloth'));
  }

  /* The way out, up in the boards, and one shelf on the way to it that nobody can reach yet. */
  const wood: Coat = { ...timber, tint: 0xb08672, cell: 1.6 };
  shelf(m, r, 'w', -out[2] + 0.6, out[1], 6.6, 3.8, { coat: wood, felt: false });
  shelf(m, r, 's', 9.4, 6.4, 6, 3.2, { coat: wood, felt: false });
  onWall(r, m, 'w', () => {
    const [x, y] = [-out[2], out[1]];
    for (const s of [-1, 1]) m.box(x + s * 1.62, y, 0.2, 0.62, 3.2, 0.5, { ...wood, solid: false }, 'nb');
    m.box(x, y + 3.1, 0.24, 4.4, 0.62, 0.62, { ...wood, solid: false }, 'n');
  });
  // The way in is a hole, and what tore it is still in it.
  rim(m, r, 'th-3', { ...gloom, cell: 1.4 });
  towed(m, r);
  // The pennant: out of the door above, over the edge of the shelf and down, in a breath of air.
  const flag: P[] = [[-20.9, 18.06, 18.1], [-18.6, 18.06, 18.2], [-17.45, 18.05, 18.3], [-17.36, 17.7, 18.3], ...Array.from({ length: 11 }, (_, i): P => [-17.34 + Math.sin(i * 0.75) * 0.16 + i * 0.02, 16.9 - i * 0.82, 18.3 + Math.sin(i * 0.5) * 0.1])],
    W = 1.7,
    on = (p: P, s: number, level = false): P => [p[0] + (level ? 0 : Math.sin(s * 5 + p[1]) * 0.07), p[1], p[2] - s * W],
    dyed = (tint: number): Coat => ({ tex: 'rag', tint, glow: 0.4, double: true, solid: false, cell: 99 });
  for (let i = 1; i < flag.length; i++) {
    const [a, b] = [flag[i - 1], flag[i]],
      f = i < 4,
      cream = i === 6 || i === 7 || i === 11;
    for (const [s0, s1, t] of [[-0.5, -0.38, CREAM], [-0.38, 0, SIGNAL], [0, 0.38, SIGNAL], [0.38, 0.5, CREAM]] as const) m.quad(on(a, s0, f), on(b, s0, f), on(b, s1, f), on(a, s1, f), dyed(cream ? CREAM : t));
  }
  // Two tails.
  const e = flag[flag.length - 1];
  for (const s of [-1, 1]) m.quad(on(e, 0), on(e, s * 0.5), [e[0] + 0.1, e[1] - 2, e[2] - s * W * 0.5], [e[0] + 0.05, e[1] - 0.1, e[2]], dyed(SIGNAL));
  // What the cords hang from: one out of the wall over the shelf, one over the door.
  c.beam(m, [-8.6, 10.82, 21.4], [-8.6, 10.82, 16.4], 0.42, 0.44, { ...wood, solid: false });
  c.beam(m, [-8.6, 7.9, 21.3], [-8.6, 10.7, 18.2], 0.34, 0.36, { ...gloom, solid: false });
  c.beam(m, [-21.4, 21.85, 17.2], [-14.9, 21.85, 17.2], 0.42, 0.5, { ...wood, solid: false });
  c.tube(m, [[-15.5, 22, 17.2], [-18.4, 22.65, 17.2], [-21.35, 23.3, 17.2]], 0.07, c.deco({ tex: 'iron', tint: 0x6a5458 }), { n: 5 });
  for (const p of [[-8.6, 10.6, 16.8], [-15.3, 21.6, 17.2]] as P[]) {
    k.knot(m, p[0], p[1] + 0.22, p[2], 0.5, SIGNAL);
    r.mark('loose', ...p);
  }
  k.coil(m, -9.24, 0, 16.8, 1.6, { high: 2, tint: HEMP });
  k.light(m, r, -6.8, 0, 17.9, { kind: 'post', yaw: -1.7, size: 1.3, reach: 10, power: 4 });

  /* Lamps, which somebody brings when there is something to see, and what they sit on. */
  k.light(m, r, -15.6, 0, 20, { kind: 'post', power: 3, reach: 12 });
  k.light(m, r, -20.8, out[1] + 2.6, out[2] + 2.5, { kind: 'wall', yaw: Math.PI / 2, power: 3, reach: 12, size: 1.2 });
  k.light(m, r, -18.6, 4.4, 12, { kind: 'wall', yaw: Math.PI / 2, power: 3, reach: 13, size: 1.2 });
  k.light(m, r, 18.6, 4.4, 12, { kind: 'wall', yaw: -Math.PI / 2, power: 3, reach: 13, size: 1.2 });
  m.box(-12.2, 0.55, 20.4, 3.4, 0.14, 0.8, { ...wood, cell: 1 });
  for (const x of [-13.6, -10.8]) m.box(x, 0, 20.4, 0.14, 0.55, 0.7, { ...wood, solid: false }, 'b');
  c.clutter(m, -7.4, 0, 21.2, 0.1, ['basket', 'sack'], { tint: 0xb39480, n: 3, wide: 1.6 });

  /* The day, through the port and down on to the ring; what comes back up from there; and a little from nowhere, so that no corner is a hole. */
  for (const [x, y, z] of [[-34, 48, 72], [-32, 50, 74]]) m.lamp(x, y, z, 0xffd497, 190, 20);
  m.lamp(5, 4.8, -5, 0xffb873, 23, 4.4);
  m.lamp(-6, 13, 8, 0x99bfe2, 28, 2.2);
  m.lamp(-13, 9, 13, 0xe09c84, 18, 1.6);

  r.mark('snarl', 4, 0, -4, Math.atan2(-22.7, 26));
  r.mark('stitch', 4, 0, -4);
  r.mark('snarl-door', out[0] + 1, out[1], out[2], Math.PI / 2);
  // To the ring, and no further while somebody is busy in it; then to the foot of the first cord, up it and over to the second, as one goes.
  for (const p of [[-18.7, 0, 19], [-9, 0, 15], [-4, 0, 8], [-10, 0, 16], [-8.9, 8.8, 16.9], [-9.8, 6.4, 19.4], [-15, 8, 17.4], [-15.1, 19.4, 17.3], [-18.6, 18, 17.4]] as P[]) r.mark('farthing', ...p);
}
