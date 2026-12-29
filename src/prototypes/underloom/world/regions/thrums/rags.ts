/**
 * West Fray: the cloth ends in rags. They hang from four cables like washing nobody came back for, rose where one comes in and then plum and then a blue one can hardly see; the way goes
 * out between them from lamp to lamp, and after the third there isn't another. Past that there are lights all the same, and they are walking about.
 */
import { fray } from './edging';
import { frame } from '../../frame';
import { flat } from './air';
import { hung as drape, ramp, skin, steps } from './cloth';
import { blend } from './dress';
import { c, k, onWall, road, type Coat, type Mason, type P, type ShapeKit } from './bits';

/** From the lit side to the dark one, by x. */
const dusk = ramp([[-24, 0x20284c], [-17, 0x343c78], [-6, 0x5c4c94], [5, 0xa45c90], [14, 0xe08478], [22, 0xffb088]], blend),
  shine = (x: number) => 0.2 + 0.3 * Math.min(1, Math.max(0, (x + 20) / 40)),
  LAMP = 0xffb45c;
/** Cables from the toll beam (north, y 38) away to the south girt; everything here hangs from them. */
const cable = (_x: number, z: number) => 37.4 - ((z + 17) / 37) * 6 - Math.sin(((z + 17) / 37) * Math.PI) * 1.6;

/** One of them, from the cable down: full of wind, and its foot has been out in it for years. */
function rag(m: Mason, x: number, z: number, w: number, h: number, yaw: number, n: number) {
  const y1 = cable(x, z),
    foot = (u: number) => Math.abs(Math.sin(u * 7.3 + n * 1.7)) * 2.4 + Math.sin(u * 17 + n) * 0.5,
    long = (u: number) => h - foot(u) * 0.9,
    f = (u: number, v: number): P => [(u - 0.5) * w * (0.8 + 0.2 * v), -long(u) * (1 - v), 1.5 * Math.sin(v * Math.PI) * Math.sin(u * Math.PI) + 0.5 * Math.sin(u * w * 0.8 + n) * (1 - v * 0.7)],
    tint = dusk(x);
  m.at(x, y1, z, yaw, () => {
    skin(m, 9, 6, f, (u, v) => [blend(c.shade(tint, 0.8 + 0.16 * Math.sin(u * w * 1.1 + n)), dusk(x + 9), v * 0.35), shine(x) + v * 0.12], { solid: 'cloth', double: true });
    // What it was woven of, coming out at the bottom.
    for (let i = 0; i < 8; i++) {
      const [a, b] = [f(i / 8, 0), f((i + 1) / 8, 0)],
        l = 2 + ((i * 5 + n) % 4) * 0.7;
      m.quad([a[0], a[1] - l, a[2] + 0.3], [b[0], b[1] - l, b[2] + 0.3], b, a, { tex: 'threads', tint: c.shade(tint, 1.1), solid: false, double: true, cell: 99, glow: shine(x) }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
    // A patch somebody thought was worth the thread.
    const [u, v] = [0.3 + (n % 3) * 0.16, 0.34 + (n % 2) * 0.2],
      s = 0.11;
    for (const d of [-0.07, 0.07]) {
      const p = (a: number, b: number): P => {
        const q = f(u + a, v + b);
        return [q[0], q[1], q[2] + d];
      };
      m.quad(p(-s, -s * 0.8), p(s, -s * 0.6), p(s, s), p(-s, s * 0.8), { ...flat(c.shade(dusk(x + 11), 0.95), shine(x) + 0.1), double: true });
    }
  });
}

/** What the neighbours show of themselves out here. The Bell Pull is a tub, staves and hoops; Mothwood hangs in folds like a pair of wings shut over the door, and it has eyes on them. */
function neighbours(m: Mason, r: ShapeKit) {
  const stave = (i: number) => c.shade([0xf07c94, 0xd8688c, 0xff94a0, 0xc05c88][((i % 4) + 4) % 4], 1),
    rim = ramp([[-2.2, 0.55], [3, 1], [9, 0.9], [14.4, 0.7]].map(([y, v]) => [y, Math.round(v * 100)] as [number, number]), (a, b, t) => a + (b - a) * t);
  // One quad a stave, each a shade of its own, and the round of it in how they darken to both sides.
  onWall(r, m, 's', (_, doors) => {
    const d = doors[0],
      out = (x: number) => 0.06 + 0.5 * (1 - ((x - 2) / 10.5) ** 2) * Math.min(1, Math.max(0, (Math.abs(x - d.x) - d.w / 2 - 0.2) / 2)),
      xs = [...steps(-8.5, d.x - d.w / 2, 7), ...steps(d.x - d.w / 2, d.x + d.w / 2, 2).slice(1), ...steps(d.x + d.w / 2, 12.5, 7).slice(1)],
      ys = [-2.3, 0, d.y + d.h, 9, 14.6];
    for (let i = 1; i < xs.length; i++)
      for (let j = 1; j < ys.length; j++) {
        const [a, b, p, q] = [xs[i - 1], xs[i], ys[j - 1], ys[j]],
          mid = (a + b) / 2;
        if (Math.abs(mid - d.x) < d.w / 2 && q <= d.y + d.h && p >= d.y) continue;
        const turn = 1 - 0.45 * ((mid - 2) / 10.5) ** 2,
          four: [number, number][] = [[a, p], [b, p], [b, q], [a, q]];
        m.quad(...(four.map(([x, y]): P => [x, y, out(x)]) as [P, P, P, P]), { tex: 'plank', solid: false, cell: 99 }, [[0, p / 4], [1, p / 4], [1, q / 4], [0, q / 4]], {
          tint: four.map(([, y]) => c.shade(stave(i), (rim(y) / 100) * turn)),
          glow: four.map(([x, y]) => 0.3 + 0.36 * Math.max(0, 1 - Math.hypot(x - d.x, y - 3) / 8)),
        });
      }
    const hoop: Coat = { tex: 'plain', tint: 0xe09868, solid: false, cell: 99, glow: 0.22 };
    for (const y of [-1.2, 6.9, 13]) c.tube(m, steps(-8.5, 12.5, 14).map((x): P => [x, y, 0.2 + 0.5 * (1 - ((x - 2) / 10.5) ** 2)]), 0.2, hoop, { n: 6 });
    // The ends of the selvedge turn up under the little sounding hood.
    // Its sides hang clear of the walk, as far down as the bottom hoop.
    for (const s of [-1, 1]) {
      const u = d.x + s * (d.w / 2 + 0.54);
      c.beam(m, [u, d.y + d.h + 0.34, 0.3], [u, d.y + d.h + 0.34, 2.45], 0.26, 0.22, hoop);
      c.beam(m, [u, d.y + d.h - 0.76, 0.32], [u, d.y + d.h + 0.28, 1.98], 0.16, 0.18, hoop);
      for (let i = 0; i < 8; i++) {
        const z = 0.32 + i * 0.27, a = d.y + d.h + 0.43;
        c.tube(m, [[u, -1.2, z], [u + s * 0.35, 0, z], [u + s * 0.29, a - 1.4, z], [u, a, z], [d.x, a + 0.72, z]], 0.175,
          { tex: 'roving', tint: i % 2 ? 0xc76f77 : 0xf2a99b, solid: false, glow: 0.24, cell: 99 }, { n: 7, caps: false });
      }
      c.tube(m, [[u, -1.2, 2.38], [u + s * 0.35, 0, 2.38], [u + s * 0.29, d.h - 0.97, 2.38], [u, d.h + 0.43, 2.38], [d.x, d.h + 1.15, 2.38]], 0.19, hoop, { n: 7, caps: false });
    }
    // The bell has a string on it, and the string has been painted red so that it's seen.
    c.tube(m, [[d.x - d.w / 2 - 0.3, d.y - 0.1, 0.34], [d.x - d.w / 2 - 0.3, d.y + d.h + 0.3, 0.3], [d.x, d.y + d.h + 0.75, 0.3], [d.x + d.w / 2 + 0.3, d.y + d.h + 0.3, 0.3], [d.x + d.w / 2 + 0.3, d.y - 0.1, 0.34]], 0.2, hoop, { n: 6 });
  });
  const blue = ramp([[-14, 0x202c74], [-3, 0x3850b8], [4, 0x5c74e0], [15, 0x3c48a8]], blend);
  drape(m, r, 'w', steps(-8.4, 20.4, 34), [-14.4, -6, -1, 2, 5, 9, 14.6], (x, y) => {
    const near = Math.max(0, 1 - Math.hypot(x - 5.7, (y - 2) * 0.8) / 7);
    return [blend(c.shade(blue(y), 0.72 + 0.34 * Math.sin(x * 1.9)), 0x98d0ff, near * 0.55), 0.42 + near * 0.3];
  }, { out: (x) => 0.34 + 0.34 * Math.sin(x * 1.9) });
  onWall(r, m, 'w', () => {
    const disc = (x: number, y: number, w: number, h: number, z: number, tint: number, glow: number) => {
      for (let i = 0; i < 10; i++) {
        const [a, b] = [(i / 10) * Math.PI, ((i + 1) / 10) * Math.PI];
        m.quad([x - Math.cos(a) * w, y - Math.sin(a) * h, z], [x - Math.cos(b) * w, y - Math.sin(b) * h, z], [x - Math.cos(b) * w, y + Math.sin(b) * h, z], [x - Math.cos(a) * w, y + Math.sin(a) * h, z], flat(tint, glow));
      }
    };
    // Nothing on this side of the door is this size and looks at one.
    for (const x of [-0.6, 12]) for (const [w, tint, glow, z] of [[2.7, 0x232c68, 0.4, 0.72], [2.2, 0x88a8e0, 0.5, 0.76], [1.75, 0x4c4490, 0.5, 0.8], [1, 0x141838, 0.4, 0.84]]) disc(x, 8.2, w, w * 0.92, z, tint, glow);
    for (const x of [-0.6, 12]) disc(x + 0.5, 8.9, 0.3, 0.3, 0.88, 0xd8f8ff, 0.9);
  });
}

/** 44 x 40 x 40, open. In at the east; the Bell Pull at the south; Mothwood at the west. */
export function westfray(m: Mason, r: ShapeKit) {
  frame(m, r);
  const e = r.doors['th-9'].at,
    s = r.doors['th-19'].at,
    w = r.doors['mo-road'].at,
    rope: Coat = { tex: 'twist', tint: 0xb488a0, solid: false, cell: 99, glow: 0.16 };
  // Made fast round the toll beam at one end; at the other they go on over the Bell Pull to the girt.
  for (const x of [-17, -6, 5, 16]) {
    k.cord(m, [x, cable(x, -17), -17], [x, cable(x, 20), 19.9], { r: 0.3, sag: 1.6, tint: c.shade(dusk(x), 1.1) });
    c.tube(m, [[x, 37.35, -16.6], [x, 37.9, -17.4], [x, 38.1, -18.4]], 0.3, rope, { n: 7 });
    for (const o of [-0.5, 0, 0.5]) c.tube(m, [[x + o, 39.95, -14.86], [x + o, 38.8, -14.86], [x + o, 37.95, -15.8], [x + o, 37.85, -19.9]], 0.2, rope, { n: 6 });
    k.cord(m, [x, cable(x, 20), 19.8], [x, 38, 60], { r: 0.26, tint: c.shade(dusk(x), 1.1) });
  }
  // Where a road's cords go up between two cables, a spar lies across them.
  const tops: [number, number][] = [],
    spars: [bay: number, z: number][] = [],
    hung = (x: number, z: number) => (tops.push([x, z]), cable(x, z)),
    /** What the way is made of: it was a selvedge once, and it takes its colour from where it is. */
    way = (pts: P[], wide: number, tint: number, o: Parameters<typeof road>[3]) => {
      road(m, pts, wide, { tint: c.shade(tint, 0.8), top: { tex: 'roving', tint, glow: 0.34, solid: 'cloth' }, ...o });
      // Its ends, down both sides.
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i - 1], pts[i]],
          l = Math.hypot(b[0] - a[0], b[2] - a[2]),
          [nx, nz] = [-(b[2] - a[2]) / l, (b[0] - a[0]) / l],
          n = Math.max(1, Math.round(l / 1.5));
        for (const side of [-1, 1])
          for (let j = 0; j < n; j++) {
            const [p, q] = [c.mixP(a, b, j / n), c.mixP(a, b, (j + 1) / n)],
              on = (v: P, d: number): P => [v[0] + nx * side * (wide / 2 + 0.12), v[1] - 0.3 - d, v[2] + nz * side * (wide / 2 + 0.12)],
              d = 1.1 + ((i * 7 + j * 3) % 5) * 0.3;
            m.quad(on(p, d), on(q, d), on(q, 0), on(p, 0), { tex: 'threads', tint: c.shade(tint, 1.05), solid: false, double: true, sway: true, cell: 99, glow: 0.3 }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
          }
      }
    };
  fray(m, r);
  // In from the shaft, on to the Bell Pull, and off towards the lights, as far as it goes.
  way([[e[0] - 0.1, 0, e[2]], [16, 0, 0.4], [10, 0, 0.8]], 5, 0xd87c64, { h: 0.5, hung, every: 2, bands: 4 });
  way([[10, 0, 0.8], [4, 0, 1.6], [-2, 0, 2]], 5, 0xca7888, { h: 0.5, hung, every: 2, bands: 4 });
  way([[s[0], -0.02, s[2] - 0.1], [s[0], -0.02, 14], [s[0] - 0.2, -0.02, 8], [-2, -0.02, 3.6]], 4.4, 0xe8c0c8, { h: 0.45, hung, every: 2, bands: 4 });
  way([[-4, -0.04, 2], [-7.2, -0.04, 0], [-8.6, -0.04, -1.2]], 4, 0xb48cbc, { h: 0.5, bands: 3 });
  way([[w[0] + 0.1, 0, w[2]], [-18.4, 0, w[2]]], 4.4, 0xb4c8ff, { h: 0.45, bands: 3, top: { tex: 'roving', tint: 0xb4d0ff, glow: 0.56, solid: 'cloth' } });
  // Its near edge is the palest thing out there: that is what one jumps for. What light there is comes off the lights beyond.
  c.tube(m, [[-18.42, 0.02, w[2] - 2.3], [-18.36, 0.06, w[2]], [-18.42, 0.02, w[2] + 2.3]], 0.17, { tex: 'twist', tint: 0xe4f8ff, solid: false, cell: 99, glow: 0.95 }, { n: 6 });
  for (let i = 0; i < 9; i++) {
    const z = w[2] - 2.2 + i * 0.49;
    m.quad([-18.22, -1.5 - (i % 3) * 0.3, z], [-18.22, -1.5 - (i % 3) * 0.3, z + 0.49], [-18.22, 0, z + 0.49], [-18.22, 0, z], { tex: 'threads', tint: 0xd0ecff, solid: false, double: true, sway: true, cell: 99, glow: 0.8 }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
  m.lamp(-19.6, 2.4, w[2], 0xa8dcff, 9, 2.6);
  // Rag by rag towards the lights, each darker than the last. From one cord of the last one comes down on the hammock.
  way([[-10.7, 0.12, -1.6], [-13, 0.05, -2.6]], 3.4, 0xac90d8, { h: 0.4, hung, every: 1, bands: 2, cords: 1 });
  way([[-15, 0.16, -4], [-16.6, 0.1, -4.8]], 3, 0x9c98e4, { h: 0.4, hung, climb: (x, z) => Math.hypot(x + 17.3, z + 3.4) < 0.5, every: 1, bands: 2, cords: 1 });
  for (let i = 0; i < tops.length; i += 2) {
    const [[lx, lz], [rx, rz]] = [tops[i], tops[i + 1]],
      q = 0.5 / Math.hypot(rx - lx, rz - lz);
    for (const [x, z] of [[lx - (rx - lx) * q, lz - (rz - lz) * q], [rx + (rx - lx) * q, rz + (rz - lz) * q]]) {
      const bay = [-17, -6, 5, 16],
        over = bay.findIndex((v) => v > x),
        j = Math.max(0, Math.min(2, over < 0 ? 2 : over - 1)),
        y = cable(x, z);
      if (spars.some(([i, at]) => i === j && Math.abs(at - z) < 0.3)) continue;
      spars.push([j, z]);
      c.tube(m, [[Math.min(bay[j], x) - 0.6, y, z], [Math.max(bay[j + 1], x) + 0.6, y, z]], 0.13, { tex: 'plank', tint: 0xa87c84, solid: false, cell: 6 }, { n: 5 });
    }
  }
  for (const z of [w[2] - 2.4, w[2] + 2.4]) k.cord(m, [-19, 0, z], [-17, cable(-17, z), z], { r: 0.12, tint: 0x6c70a8 });
  // The rags. Some you can climb by their hems.
  for (const [i, [x, z, ww, h, yaw]] of ([[-17, -10, 12, 22, 1.4], [-6, -13, 14, 28, 1.5], [5, -12, 13, 24, 1.65], [16, -10, 12, 27, 1.55], [16, 11, 13, 20, 1.5], [5, 13, 10, 17, 1.62], [-17, 10, 12, 24, 1.5]] as const).entries()) rag(m, x, z, ww, h, yaw, i);
  // One is a roof to stand under: it hangs by its corners and holds a little of the light.
  m.clip(6, 4.4, 0.6, 6.4, 0.2, 7.6, 'cloth');
  const sag = (u: number, v: number) => 4.62 - 0.1 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI),
    [ax, az] = [(u: number) => 2.7 + u * 6.6, (v: number) => 4.5 - v * 7.8];
  skin(m, 5, 5, (u, v) => [ax(u), sag(u, v), az(v)], (u) => [blend(0xd87888, 0xffa880, u), 0.4], { double: true });
  for (let i = 0; i < 5; i++) for (const v of [0, 1]) m.quad([ax(i / 5), 3.5, az(v)], [ax((i + 1) / 5), 3.7, az(v)], [ax((i + 1) / 5), 4.62, az(v)], [ax(i / 5), 4.62, az(v)], { tex: 'threads', tint: 0xffb898, solid: false, double: true, sway: true, cell: 99, glow: 0.4 }, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  for (const [x, z] of [[2.8, -3.2], [9.2, -3.2], [2.8, 4.4], [9.2, 4.4]]) k.cord(m, [x, 4.6, z], [x + (x < 6 ? -1 : 1), cable(x, z) - 0.2, z], { r: 0.06, tint: 0xe0a8a0 });
  // And one is a hammock, a long way out, with somebody's patch in it.
  m.clip(-17, 13.1, 12, 3.4, 0.7, 3.2, 'cloth');
  c.tube(m, [[-17, 13.3, 9.8], [-17, 13.34, 10.6], [-17, 13.36, 12], [-17, 13.34, 13.4], [-17, 13.3, 14.2]], (t) => 0.25 + 1.5 * Math.sin(t * Math.PI) ** 0.6 * 0.42, { tex: 'roving', tint: 0x9c84c8, solid: false, cell: 99, glow: 0.34 }, { n: 8 });
  m.quad([-18.6, 13.83, 13.6], [-15.4, 13.83, 13.6], [-15.4, 13.83, 10.4], [-18.6, 13.83, 10.4], { tex: 'roving', tint: 0xb498d4, solid: false, double: true, cell: 99, glow: 0.4 });
  for (const z of [10.2, 13.8]) for (const x of [-1, 1]) k.cord(m, [-17 + x * 1.5, 13.8, z], [-17, cable(-17, z), z], { r: 0.07, tint: 0x8c84c0 });
  r.mark('patch', -17, 14, 12);
  // Its near end is let down to the way, on the side the wind comes from. After `#caught` a stitch has run in that.
  {
    const [X, Z, w, h] = [9.42, -0.78, 1.36, 4.62],
      tint = (y: number) => blend(0xc86478, 0xffa880, Math.min(1, 0.35 + y * 0.14)),
      /** From `a` to `b` along z. Past the edge of the way it goes on down. */
      flap = (a: number, b: number, edge: (y: number) => [number, number]) => {
        const nu = Math.max(2, Math.round((b - a) * 1.6));
        skin(m, nu, 5, (u, v) => {
          const z0 = c.mix(a, b, u),
            foot = z0 < -1.7 ? -1.1 - 0.5 * Math.sin(z0 * 5) : 0.04,
            y = c.mix(foot, h, v),
            [p, q] = edge(Math.max(0, y));
          return [X + 0.07 * Math.sin(z0 * 4.4) * (1 - v * 0.7), y, c.mix(q, p, 1 - u)];
        }, (_, v) => [tint(v * h), 0.36], { double: true });
      };
    if (r.flag('#caught')) {
      flap(-3.3, Z - w / 2, (y) => [-3.3, Z - k.runEdge(w, h, y, 1) - 0.12]);
      flap(Z + w / 2, 0.72, (y) => [Z + k.runEdge(w, h, y, -1) + 0.12, 0.72]);
      k.run(m, r, X, 0, Z, w, h, { yaw: Math.PI / 2, tint, deep: 0.9 });
    } else flap(-3.3, 0.72, () => [-3.3, 0.72]);
    m.clip(X - 0.12, 0, (0.72 - 3.3) / 2, 0.12, h - 0.1, 4.02, 'cloth');
    c.tube(m, [[X - 0.04, h, -3.36], [X - 0.04, h, 4.5]], 0.09, { ...rope, tint: 0xffb898 }, { n: 5 });
    c.tube(m, steps(0.03, h, 5).map((y): P => [X, y, 0.74 + 0.03 * Math.sin(y * 3)]), 0.07, { ...rope, tint: 0xf09c88 }, { n: 5 });
  }
  r.mark('lint', -8, 0.1, -1);
  for (const p of [[16, 14, -4], [5, 12, -6]] as P[]) r.mark('perch', ...p);
  neighbours(m, r);
  m.lamp(s[0], s[1] + 2.8, s[2] - 2.3, 0xffbf78, 7, 3.6);
  // Three lamps, each less than the one before.
  for (const [x, z, size, power] of [[19, 3.4, 1.4, 3], [0.6, -0.2, 1.1, 2.4], [-8.4, 0.9, 0.8, 1.6]]) k.light(m, r, x, 0, z, { kind: 'post', size, color: LAMP, power, reach: 13, tint: 0x4c4058 });
  r.halo(19, 2.4, 3.4, LAMP, 6, 0.5, 0.06);
  m.lamp(14, 12, 2, 0xffb168, 24, 1.39);
  m.lamp(-12, 9, -4, 0x6c74d0, 26, 1.6);
  // And after them, those that belong to nobody on this side: they walk about (index.ts).
}
