/**
 * The Core: inside the first turn of all, over the beam. The very beginning of the cloth has come loose from it and lies all the way down round the room, narrower and
 * narrower, until it is a thread; one walks down on it. What it was begun with hangs at the end.
 */
import * as T from 'three';
import type { Shape } from '../../types';
import { axis, c, chance, deco, facing, iron, k, mix, oak, put, shade, spline, tau, tube, type Coat, type P } from './wound';

/** Over the first cloth there is a way out for its thread, and at that hour the light comes straight down it. Where it is, it is seen from his door, past the side of the cloth. */
export const HOLE = { x: 8.6, z: -9.6, R: 1.7 };
const PI = Math.PI,
  /** How high the first turns lie there, folded, one on the other. */
  HEAP = 2.28,
  /** The loose end, from the door down to the first cloth, and how wide it still is. */
  way: [P, number][] = [
    // From his door it bears away to the right, and past its left side one looks down on what it was begun with. Whoever only walks straight on is led round by its hems.
    [[-15.5, 16, 3.1], 4], [[-12.5, 15.8, 3.7], 3.9], [[-9.3, 15.2, 5.2], 3.8], [[-5.4, 14.2, 7.8], 3.8], [[0, 12.6, 10.2], 3.8], [[5.6, 10.8, 10.4], 3.7], [[9.4, 9.2, 7.2], 3.4], [[8.8, 7.7, 2.4], 3.1], [[4.4, 6.2, -1], 2.9], [[-1.4, 4.4, -1.8], 2.7],
    [[-7, 2.5, -2.4], 2.4], [[-10.6, 1, -5.4], 2], [[-9.4, 0.1, -9.8], 1.6], [[-4, 0.05, -10.8], 1.2], [[1, 0.05, -10.2], 0.8], [[HOLE.x - 4.6, 0.05, HOLE.z], 0.5], [[HOLE.x - 4, 0.44, HOLE.z], 0.46], [[HOLE.x - 1.8, HEAP + 0.05, HOLE.z], 0.34], [[HOLE.x - 1.2, HEAP + 0.04, HOLE.z], 0.24], [[HOLE.x - 0.3, HEAP + 0.03, HOLE.z + 0.1], 0.1],
  ];


export const core: Shape = (m, r) => {
  const [cy, cz] = axis(r),
    lim = 15.36,
    dark: Coat = { ...k.edge, foot: 0, tint: 0x5c4448, cell: 4 },
    turn = (i: number): Coat => ({ ...k.edge, foot: 0, cell: 4, tint: [0xa88078, 0x74586a, 0xc09880, 0x806070, 0x9c786c][i % 5] });
  r.floor({ ...oak, tint: 0xb89c88, cell: 4 });
  r.walls(dark, { reveal: k.edge });
  r.ceiling({ ...dark, cell: 8 });
  // The two ends of the drum. In the middle, about the same axis as the wheel, the end of what it is all wound on: oak, in rings, some years wider than others, with
  // cracks, and an iron tyre round it. Round that the cloth, turn on turn.
  const doors = Object.values(r.doors),
    TYRE = 19.4,
    years = [9.9, 10.7, 11.1, 12.3, 12.8, 13.3, 14.7, 15.1, 16.4, 17, 17.4, 18.7, TYRE],
    rings = [...years.slice(1).map((q, i) => ({ q0: years[i], q1: q, out: 0.3 + (i % 2) * 0.05, coat: { tex: 'plain', cell: 5, tint: i % 2 ? 0x8c6844 : 0x4c3428, glow: i % 2 ? 0.05 : 0.02 } as Coat, lit: 0 })), { q0: TYRE, q1: TYRE + 1.1, out: 0.62, coat: { tex: 'plain', tint: 0x6c645e, cell: 3, glow: 0.04 } as Coat, lit: 0xe0c49c }];
  for (let b = 0, q = TYRE + 1.1; q < 39.4; b++, q += 1.35) rings.push({ q0: q, q1: q + 1.35, out: b % 4 === 2 ? 0.34 : 0.04 + (b % 2) * 0.03, coat: turn(b), lit: b % 4 === 2 ? 0xb89878 : 0 });
  for (const side of [-1, 1]) {
    const x = (o: number) => side * (lim - o),
      way2 = (f: P[]) => (side < 0 ? [...f].reverse() : f) as [P, P, P, P],
      p = (a: number, q: number): [number, number] => [Math.max(0, Math.min(27.4, cy + Math.sin(a) * q)), Math.max(-lim + 0.03, Math.min(lim - 0.03, cz + Math.cos(a) * q))];
    for (const { q0, q1, out, coat, lit } of rings) {
      const n = Math.round(q1 * (q0 < TYRE + 0.1 ? 2.1 : 1.4));
      for (let i = 0; i < n; i++) {
        const [a0, a1] = [(i / n) * tau, ((i + 1) / n) * tau],
          f = [p(a0, q0), p(a1, q0), p(a1, q1), p(a0, q1)],
          [ly, hy, lz, hz] = [Math.min(...f.map((v) => v[0])), Math.max(...f.map((v) => v[0])), Math.min(...f.map((v) => v[1])), Math.max(...f.map((v) => v[1]))];
        // Not the ones that would only be squeezed into a corner.
        if (hy - ly < 0.05 || hz - lz < 0.05 || cy + Math.sin((a0 + a1) / 2) * q0 > 27.4 || cy + Math.sin((a0 + a1) / 2) * q1 < 0.1 || Math.abs(cz + Math.cos((a0 + a1) / 2) * (q0 < TYRE ? (q0 + q1) / 2 : q0)) > lim) continue;
        if (doors.some((d) => Math.sign(d.at[0]) === side && hz > d.at[2] - d.wide / 2 - 0.1 && lz < d.at[2] + d.wide / 2 + 0.1 && hy > d.at[1] - 0.1 && ly < d.at[1] + d.high + 0.1)) continue;
        facing(m, f.map(([y, z]): P => [x(out), y, z]) as [P, P, P, P], [0, 14, 0], { ...coat, solid: false });
        // The edge of one that stands out, from above; paler, as edges are that have been handled.
        if (lit && hy < 27) m.quad(...way2([[x(0), ...f[3]], [x(out), ...f[3]], [x(out), ...f[2]], [x(0), ...f[2]]]), { ...coat, solid: false, tint: lit });
        if (q0 !== TYRE || i % 4) continue;
        const [sy, sz] = [(ly + hy) / 2, (lz + hz) / 2];
        m.at(x(0.62), sy, sz, (-side * PI) / 2, () => m.poly(Array.from({ length: 7 }, (_, e): P => [Math.cos((e / 7) * tau) * 0.24, Math.sin((e / 7) * tau) * 0.24, 0.05]), deco({ tex: 'plain', tint: 0xf4dcb4, glow: 0.12 })));
      }
    }
    for (const [a, from, w] of [[1.2, 11, 0.2], [1.72, 12.4, 0.3], [2.1, 11, 0.16], [0.86, 13, 0.18]] as const) {
      const [tip, l, e] = [p(a, TYRE - 0.3), p(a + w / from, from), p(a - w / from, from)];
      if (tip[0] <= 0.2 || Math.abs(tip[1]) > lim - 0.1) continue;
      facing(m, [e, l, tip, tip].map(([y, z]): P => [x(0.37), y, z]) as [P, P, P, P], [0, 14, 0], deco({ tex: 'plain', tint: 0x20120e }));
    }
  }
  // The turn one is inside of: up the north side, over, and down the south.
  const R = 36,
    over = (z: number) => cy + Math.sqrt(R * R - (z - cz) ** 2),
    zs = [-lim, -13, HOLE.z - HOLE.R, HOLE.z + HOLE.R, -4.4, -0.8, 3, 6.6, 10, 13, lim];
  for (let j = 1; j < zs.length; j++)
    for (const [a, b, hole] of [[-lim, HOLE.x - HOLE.R, 0], [HOLE.x - HOLE.R, HOLE.x + HOLE.R, 1], [HOLE.x + HOLE.R, lim, 0]]) {
      if (hole && j === 3) continue;
      const [z0, z1] = [zs[j - 1], zs[j]];
      m.quad([a, over(z0), z0], [b, over(z0), z0], [b, over(z1), z1], [a, over(z1), z1], { ...turn(j), cell: 5 });
    }
  // Its sides in laps, each hem over the next, or they would be two long walls.
  for (const s of [-1, 1])
    for (const [i, [y0, y1]] of ([[0, 5.4], [5.4, 11.2], [11.2, 17.4], [17.4, 26]] as const).entries()) {
      if (s < 0 && i === 3) continue;
      const n = 8,
        p = (e: number, y: number, o: number): P => [-lim + (2 * lim * e) / n, y, s * (lim - o - 0.1 * Math.sin(e * 2.1 + i * 1.7) - 0.1)];
      for (let e = 0; e < n; e++) {
        const [a, b] = s < 0 ? [e, e + 1] : [e + 1, e];
        m.quad(p(a, y0, 0.55), p(b, y0, 0.55), p(b, y1, 0.05), p(a, y1, 0.05), turn(i + 1 + (e % 2)));
        // Under the hem of the one above.
        if (i) m.quad(p(b, y0, 0), p(a, y0, 0), p(a, y0 - 0.02, 0.55), p(b, y0 - 0.02, 0.55), { ...dark, solid: false, double: true });
      }
      if (i) tube(m, Array.from({ length: n + 1 }, (_, e) => p(e, y0 + 0.02, 0.58)), 0.07, deco({ ...k.gilt, uv: 0.4, tint: 0xb8a078 }), { n: 4, caps: false });
    }
  // The way out for the thread, and noon.
  const lid = 27.32,
    neck = over(HOLE.z) + 0.8;
  for (let i = 0; i < 12; i++) {
    const on = (e: number, y: number, q: number): P => [HOLE.x + Math.cos((e / 12) * tau) * q, y, HOLE.z + Math.sin((e / 12) * tau) * q],
      rim = (e: number): P => {
        const [u, v] = [Math.cos((e / 12) * tau), Math.sin((e / 12) * tau)],
          q = HOLE.R / Math.max(Math.abs(u), Math.abs(v));
        return [HOLE.x + u * q, over(HOLE.z + v * q), HOLE.z + v * q];
      };
    m.quad(rim(i), rim(i + 1), on(i + 1, neck, 1.25), on(i, neck, 1.25), { ...turn(2), tint: 0xb89c84, glow: 0.15, double: true });
    m.quad(on(i, neck, 1.25), on(i + 1, neck, 1.25), on(i + 1, lid, 1.1), on(i, lid, 1.1), { ...turn(2), tint: 0xe8d4b8, glow: 0.5, double: true });
  }
  m.poly(Array.from({ length: 12 }, (_, i): P => [HOLE.x + Math.cos((i / 12) * tau) * 1.2, lid - 0.02, HOLE.z + Math.sin((i / 12) * tau) * 1.2]), deco({ tex: 'plain', tint: 0xfff8e8, glow: 1 }));

  // The loose end.
  const N = 72,
    path = spline(way.map((q) => q[0]), N),
    wide = (p: P) => {
      let [best, w] = [1e9, 1];
      for (let j = 1; j < way.length; j++) {
        const [a, b] = [way[j - 1][0], way[j][0]],
          d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
          t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2))),
          l = Math.hypot(a[0] + d[0] * t - p[0], a[1] + d[1] * t - p[1], a[2] + d[2] * t - p[2]);
        if (l < best) [best, w] = [l, mix(way[j - 1][1], way[j][1], t)];
      }
      return w;
    },
    row = path.map((p, i) => {
      const [a, b] = [path[Math.max(0, i - 1)], path[Math.min(N, i + 1)]],
        l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
        [sx, sz] = [(b[2] - a[2]) / l, -(b[0] - a[0]) / l],
        w = wide(p) / 2,
        lift = p[1] > 0.4 && i < N * 0.75 ? 0.1 : 0;
      return (u: number, dy = 0): P => [p[0] + sx * w * u, Math.max(0.05, p[1] + dy + lift * Math.abs(u) ** 3), p[2] + sz * w * u];
    }),
    us = [-1, -0.8, 0.8, 1],
    /** From where on straight ahead from his door is back over the cloth. */
    round = path.findIndex(([x, , z]) => x > 6 && z < 4),
    /** How high the hem is rolled there: at the outside of each bend, so high that one has to mean it. */
    roll = (s: number, i: number) => {
      const [x, , z] = path[i],
        up = (v: number) => Math.max(0.02, Math.min(1, v));
      return i > N * 0.62 ? 0 : s > 0 ? up((x + 15.4) / 1.2) * up((round - i) / 3) : up((x - 0.5) / 2) * up((z + 7) / 2);
    };
  for (let i = 0; i < N; i++) {
    const [a, b] = [row[i], row[i + 1]],
      high = path[i][1] > 0.4 && i < N * 0.75,
      t = i / N,
      // Where it has not yet come right down, it is still thick enough to be stood on.
      linen: Coat = { ...k.cloth, tint: shade(0xf4e8d4, 0.93 + 0.14 * t), cell: 2, glow: 0.12 + t * 0.06, ...(high || path[i][1] > 0.12 ? {} : { solid: false }) };
    for (let q = 1; q < 4; q++) m.quad(a(us[q]), a(us[q - 1]), b(us[q - 1]), b(us[q]), q === 2 ? linen : { ...linen, tint: 0xdcac94 });
    for (const s of [-1, 1]) {
      const [h0, h1] = [roll(s, i), roll(s, i + 1)];
      if (h0 + h1 < 0.04 || (i && h0 + h1 < 0.1)) continue;
      // Rolled over inwards.
      const w = wide(path[i]) / 2,
        ring = (f: typeof a, h: number, e: number, far = 1): P => {
          const [o, c, q] = [f(s), f(s * (1 - (0.24 * h) / w)), (e / 7) * tau],
            out = Math.cos(q) * far;
          return [c[0] + (o[0] - c[0]) * out, o[1] + 0.24 * h * (1 + Math.sin(q) * far), c[2] + (o[2] - c[2]) * out];
        };
      for (let e = 0; e < 7; e++) facing(m, [ring(a, h0, e), ring(b, h1, e), ring(b, h1, e + 1), ring(a, h0, e + 1)], ring(h0 > h1 ? a : b, Math.max(h0, h1), e + 0.5, 9), { ...linen, solid: false, tint: i % 2 ? 0xf0dcc0 : 0xe4c8a8 });
      // What stops one is higher than it looks, all in one piece, and leans out: it has no top to be lifted on to. Beside the door it begins at once.
      if (h0 + h1 > 1 || (s > 0 && i < 2)) {
        const [p, q] = [a(s * (1 - 0.3 / w)), b(s * (1 - 0.3 / w))],
          on = new T.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]),
          out = new T.Vector3(a(s)[0] - p[0], 0, a(s)[2] - p[2]).normalize();
        m.with(new T.Matrix4().makeBasis(out.clone().multiplyScalar(0.02), out.clone().multiplyScalar(0.2).setY(0.85), on.multiplyScalar(1.02)).setPosition((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.05, (p[2] + q[2]) / 2), () => m.clip(0, 0, 0, 1, 1, 1, 'glass'));
      }
    }
    if (!high) continue;
    m.quad(a(-1, -0.22), a(1, -0.22), b(1, -0.22), b(-1, -0.22), { ...k.cloth, tint: 0x9c8484, cell: 3 });
    for (const s of [-1, 1]) m.quad(...((s > 0 ? [a(1, -0.22), a(1), b(1), b(1, -0.22)] : [a(-1), a(-1, -0.22), b(-1, -0.22), b(-1)]) as [P, P, P, P]), { ...k.edge, foot: 0, tint: 0xf0dcc8, cell: 3, double: true });
    // Low down it has its edges on the floor, or one would get under it and be stuck.
    if (path[i][1] < 1.9) for (const s of [-1, 1]) {
      const [p, q] = s > 0 ? [a, b] : [b, a],
        fall = (v: P): P => [v[0], 0, v[2]];
      m.quad(fall(p(s * 0.97)), fall(q(s * 0.97)), q(s * 0.97, -0.02), p(s * 0.97, -0.02), { ...k.cloth, tint: 0xc4a898, cell: 3 });
    }
    // And at the high end of that a flap across, drawn out over the boards in folds.
    if (path[i][1] < 1.9 && path[i - 1][1] >= 1.9)
      for (let j = 0; j < 8; j++) {
        const [u0, u1] = [-0.97 + j * 0.2425, -0.97 + (j + 1) * 0.2425],
          [p, q] = [row[i], row[i - 1]],
          foot = (u: number, n: number): P => ((v, w, out) => [mix(v[0], w[0], out), 0, mix(v[2], w[2], out)])(p(u), q(u), 0.25 + (n % 2) * 0.55);
        m.quad(foot(u1, j + 1), foot(u0, j), p(u0, -0.02), p(u1, -0.02), { ...k.cloth, tint: j % 2 ? 0xc4a898 : 0xa48c80, cell: 3, double: true });
      }
    // It still hangs by its own threads.
    if (i % 5 === 2 && i > 5)
      for (const s of [-1, 1]) {
        const p = row[i](s * 0.97, 0.04);
        m.bar(p, [p[0], over(p[2]) + 0.3, p[2]], 0.022, deco({ tex: 'plain', tint: 0xf0e0c4, glow: 0.18 }), 3);
      }
  }
  // The rest of it, a thread, to where it is held.
  tube(m, spline([way[way.length - 2][0], way[way.length - 1][0], [HOLE.x - 0.1, HEAP + 0.03, HOLE.z - 0.1], [HOLE.x - 0.25, HEAP + 0.5, HOLE.z - 0.02]], 9), 0.014, deco({ tex: 'plain', tint: 0xe8d4b4, glow: 0.12 }), { n: 4 });

  // The light on the floor there.
  m.poly(Array.from({ length: 18 }, (_, i): P => [HOLE.x + Math.cos((i / 18) * tau) * 5.4, 0.032, HOLE.z - Math.sin((i / 18) * tau) * 5.4]), deco({ ...oak, tint: 0xf4c89c, glow: 0.16, cell: 4 }));
  // What was woven first, folded and laid down: one goes up to it. Brown, or from his door one would see this and not the small white thing over it.
  for (let j = 0; j < 6; j++) {
    const n = 14,
      c = chance(m, j, 6, 1, 77),
      q = Array.from({ length: n }, () => (4 - j * 0.46) * (0.97 + c() * 0.06)),
      on = (e: number, y: number, more = 0): P => [HOLE.x + Math.cos(((e + j * 0.4) / n) * tau) * (q[e % n] + more), y, HOLE.z - Math.sin(((e + j * 0.4) / n) * tau) * (q[e % n] + more)],
      [y0, y1] = [(HEAP * j) / 6, (HEAP * (j + 1)) / 6];
    m.poly(Array.from({ length: n }, (_u, e) => on(e, y1)), { ...k.cloth, tint: j % 2 ? 0x74584a : 0x86685a, cell: 2 });
    for (let e = 0; e < n; e++) m.quad(on(e, y0), on(e + 1, y0), on(e + 1, y1), on(e, y1), { ...k.edge, foot: 0, tint: j % 2 ? 0x8c6c5c : 0x745448, cell: 2 });
  }
  // The end of the beam under one's feet: an iron hoop let into the boards.
  const hoop = (e: number, q: number): P => [Math.cos((e / 40) * tau) * q, 0.016, -2 - Math.sin((e / 40) * tau) * q];
  for (let i = 0; i < 40; i++) m.quad(hoop(i, 11.4), hoop(i, 12.1), hoop(i + 1, 12.1), hoop(i + 1, 11.4), deco({ ...iron, tint: 0xb4a494, uv: 2 }));
  // The wheel stands on the axis; only its upper part comes up through the floor.
  r.mark('wheel', 13.4, cy, cz);
  // Whoever began it sat here.
  k.nook(m, r, -11, 0, 4.6, 'mender', { yaw: 1.2 });
  const q = chance(m, 3, 3, 3, 3);
  for (let i = 0; i < 9; i++) {
    const [a, l] = [q() * tau, 1.6 + q()],
      on = (b: number, s: number, y: number): P => [-9 + Math.cos(b) * s, y, 6 + Math.sin(b) * s * 0.8];
    tube(m, spline([on(a, 1.2, 0.03), on(a, l, 0.04), on(a + 0.7, l * 1.3, 0.03)], 6), 0.03, deco({ tex: 'plain', tint: [0x9c4038, 0x3c4c66, 0x6c7446][i % 3] }), { n: 3, caps: false });
  }
  // On the cloth, and looking along it.
  r.mark('spawn.ro-8', -13.4, 15.95, 2.3, PI / 2);
  r.mark('spawn.ro-10', -12.2, 0.02, -10.6, 1.48);
  r.mark('core', HOLE.x - 0.3, HEAP + 1.2, HOLE.z);
  r.mark('loom', HOLE.x - 0.3, 27, HOLE.z);
  put(r, 'ro-page-core', HOLE.x - 3.4, 0, HOLE.z + 3.6);
  for (const [x, y, z, s] of [[-14, 0, -3.4, 2], [7.4, 0, 12.6, 2.2]] as const) k.candelabra(m, r, x, y, z, s, { reach: 13, power: 1.8 });
  c.lamp(m, r, -15.2, 19.6, 0.2, { kind: 'wall', yaw: PI / 2, color: 0xffc88c, reach: 12, power: 1.8, size: 1.4 });
  for (const [y, power, reach] of [[8.4, 1.7, 15], [12.4, 2.6, 21], [20, 2.4, 21]]) m.lamp(HOLE.x, y, HOLE.z, 0xfff0d4, reach, power);
  // On the wheel, and on the ends of the turns behind one.
  m.lamp(7.6, 13.4, 5, 0xffd8a8, 16, 2.8);
  for (const s of [-1, 1]) m.lamp(s * 11, 6.5, 3.4, 0xffcc98, 14, 2.2);
  m.lamp(9, 4, -8, 0xf0c8a8, 13, 1.2);
  m.lamp(-11, 8, -5, 0xf0c8a8, 14, 1.4);
};
