/** The Long Dance: a tent put up inside the cloth for one evening, all of it drawn up to one great light, and under that two lines with a place free. */
import type { Shape } from '../../types';
import { beam, chance, deco, facing, flight, k, mix, oak, put, slab, spline, tau, tube, type Coat, type P } from './wound';

const PI = Math.PI,
  /** Where the tent stands on the floor, from the steps round by the west; the last side, between the curtains, is open. */
  FOOT: [x: number, z: number][] = [[-6.6, 15.1], [-14.5, 15.1], [-19, 10.6], [-19, -15], [-14.6, -20.7], [14.6, -20.7], [19, -15], [19, 10.6], [14.5, 15.1], [6.6, 15.1]],
  EAVE = 8.6,
  TOP = 16.4,
  /** Under the light. */
  MID = { x: 0, z: -1 },
  WINE = 0xa8304c,
  ROSE = 0xf4b0ac;

/** 40 x 20 x 44. In at the west, y 0, on to the floor. The beam goes by over the way out, south, at the top of six steps. */
export const rubbings: Shape = (m, r) => {
  const cloth: Coat = { tex: 'velvet', solid: 'cloth', foot: 0, cell: 4 },
    gold = deco({ ...k.gilt, uv: 0.4 }),
    felt = (tint: number, glow = 0): Coat => deco({ tex: 'felt', tint, glow, cell: 4 }),
    eye: P = [MID.x, 4, MID.z],
    door = Object.values(r.doors).find((d) => d.face === 'w')!.at[2];
  r.walls({ ...cloth, tint: 0x4c1c2c }, { reveal: { ...k.edge, tint: 0xd89098 } });
  r.floor({ ...cloth, tint: 0xc08c98 });
  r.ceiling({ tex: 'plain', tint: 0x14080c, solid: 'cloth', foot: 0, cell: 8 });
  beam(m, r);

  // Its sides: curtains, in deep folds. What stops one stands just in front of them.
  const inward = (a: [number, number], b: [number, number]) => ((l) => [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] as const)(Math.hypot(b[0] - a[0], b[1] - a[1])),
    folds = (a: [number, number], b: [number, number], y0: number, y1: number, o: { gap?: number; glow?: number } = {}) => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        [nx, nz] = inward(a, b),
        n = Math.max(2, Math.round(l / 0.8)),
        at = (i: number, y: number): P => ((q) => [mix(a[0], b[0], i / n) + nx * q, y, mix(a[1], b[1], i / n) + nz * q])(i % 2 ? 0.36 : 0.02 + 0.06 * Math.sin(i * 2.3)),
        ys = [y0, 0.5 + y0, 3.2, y1];
      for (let i = 0; i < n; i++)
        for (let j = 1; j < 4; j++) {
          const z = mix(a[1], b[1], (i + 0.5) / n);
          if (o.gap !== undefined && j < 3 && Math.abs(z - o.gap) < 1.75) continue;
          facing(m, [at(i, ys[j - 1]), at(i + 1, ys[j - 1]), at(i + 1, ys[j]), at(i, ys[j])], eye, { ...cloth, solid: false, ...(o.glow ? { tex: 'plain', tint: j === 1 ? 0x541e38 : i % 2 ? 0x843854 : 0x401a36 } : { tex: 'rollDamask', tint: j === 1 ? 0x502240 : i % 2 ? 0x823058 : 0x542442 }), glow: o.glow ?? 0.07 });
        }
      // Bound in gold a foot over the floor and where the tent sits on it.
      tube(m, Array.from({ length: n + 1 }, (_, i): P => ((p) => [p[0] + nx * 0.07, p[1], p[2] + nz * 0.07])(at(i, y1 - 0.02))), 0.1, gold, { n: 5, caps: false });
      const wall = (t0: number, t1: number, lo: number, hi: number) => {
        const t = (t0 + t1) / 2;
        m.at(mix(a[0], b[0], t) + nx * 0.32, 0, mix(a[1], b[1], t) + nz * 0.32, Math.atan2(nx, nz), () => m.clip(0, lo, 0, l * (t1 - t0), hi - lo, 0.2, 'cloth'));
      };
      if (o.gap === undefined) wall(0, 1, y0, y1);
      else {
        const t = (z: number) => (z - a[1]) / (b[1] - a[1]);
        (wall(0, t(o.gap + 1.5), y0, y1), wall(t(o.gap - 1.5), 1, y0, y1), wall(t(o.gap + 1.5), t(o.gap - 1.5), 3.2, y1));
      }
    };
  for (let i = 1; i < FOOT.length; i++) folds(FOOT[i - 1], FOOT[i], 0, EAVE + 0.1, i === 3 ? { gap: door } : Math.max(FOOT[i - 1][1], FOOT[i][1]) < -8 ? { glow: 0.17 } : {});
  // The way in, a frame let into them.
  for (const s of [-1, 1]) m.box(-19, 0, door + s * 1.62, 1, 3.4, 0.5, { ...oak, tint: 0xd89c84 }, 'b');
  m.box(-19, 3.1, door, 1.06, 0.45, 3.8, { ...oak, tint: 0xd89c84 });
  // At the far end they are drawn back, up the steps, and there is the beam, and a street with its lamps lit.
  slab(m, -8, 15.4, 8, 21.4, 2, 2, { open: 'ews', top: { ...cloth, tint: 0xc4707c } });
  flight(m, [0.3, 0, 13.2], [0.3, 2, 15.4], 9, { carpet: 5, deep: 0.1 });
  (folds([-7.5, 21.35], [-6.6, 15.1], 2, EAVE + 0.1), folds([6.6, 15.1], [7.5, 21.35], 2, EAVE + 0.1));
  for (const s of [-1, 1]) {
    const p = (i: number, j: number): P => {
      const v = j / 6,
        w = v < 0.36 ? 0.7 + (0.36 - v) * 1.6 : 0.7 + ((v - 0.36) / 0.64) ** 1.7 * 5;
      return [s * (6.7 - (w * i) / 7), 0.05 + v * EAVE, 15 + (i % 2 ? -0.28 : 0.02)];
    };
    for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) facing(m, [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], eye, { ...cloth, solid: false, double: true, tint: i % 2 ? 0xe8788c : 0xac4460 });
    tube(m, [[s * 6.8, 3.4, 14.8], [s * 6.3, 3.2, 14.55], [s * 5.8, 3.4, 14.8]], 0.12, gold, { n: 6 });
    k.tassel(m, s * 6.25, 3.2, 14.5, 1.1);
  }

  // The tent. It hangs in long hollows from the light to the eaves, wine and rose by turns.
  const G = 24,
    ray = (a: number): [number, number] => {
      const [dx, dz] = [Math.sin(a), Math.cos(a)];
      let best = 99;
      FOOT.forEach((p, i) => {
        const q = FOOT[(i + 1) % FOOT.length],
          [ex, ez] = [q[0] - p[0], q[1] - p[1]],
          det = dx * ez - dz * ex;
        if (Math.abs(det) < 1e-6) return;
        const [wx, wz] = [p[0] - MID.x, p[1] - MID.z],
          t = (wx * ez - wz * ex) / det,
          s = (wx * dz - wz * dx) / det;
        if (t > 0 && s > -0.001 && s < 1.001) best = Math.min(best, t);
      });
      return [MID.x + dx * best, MID.z + dz * best];
    },
    SUB = 3,
    V = [0, 0.14, 0.3, 0.48, 0.68, 0.86, 1],
    rim = Array.from({ length: G * SUB + 1 }, (_, i) => ray((i / (G * SUB)) * tau)),
    at = (i: number, t: number, off = 0): P => {
      const a = (i / (G * SUB)) * tau,
        [ex, ez] = rim[i],
        belly = 0.75 * Math.sin(((i % SUB) / SUB) * PI) * Math.sin(PI * t) ** 0.8;
      return [mix(ex, MID.x + Math.sin(a) * 1.3, t), EAVE + (TOP - EAVE) * t ** 1.9 - belly - off, mix(ez, MID.z + Math.cos(a) * 1.3, t)];
    };
  for (let i = 0; i < G * SUB; i++)
    for (let j = 1; j < V.length; j++)
      facing(m, [at(i, V[j - 1]), at(i + 1, V[j - 1]), at(i + 1, V[j]), at(i, V[j])], eye, { tex: 'plain', solid: 'cloth', foot: 0, cell: 5, tint: Math.floor(i / SUB) % 2 ? ROSE : WINE, glow: 0.03 + V[j] * 0.12 });
  for (let g = 0; g < G; g++) {
    tube(m, V.map((t) => at(g * SUB, t, 0.05)), 0.045, gold, { n: 4, caps: false });
    // Between one rib and the next a cord, and at every other a tassel.
    const [a, b] = [rim[g * SUB], rim[(g + 1) * SUB]],
      into = (q: [number, number]): [number, number] => [mix(q[0], MID.x, 0.035), mix(q[1], MID.z, 0.035)],
      [p, q] = [into(a), into(b)];
    if (Math.abs((p[0] + q[0]) / 2) < 6 && p[1] > 13) continue;
    tube(m, Array.from({ length: 7 }, (_, i): P => [mix(p[0], q[0], i / 6), EAVE - 0.05 - 0.75 * Math.sin((i / 6) * PI), mix(p[1], q[1], i / 6)]), 0.055, gold, { n: 4, caps: false });
    if (g % 2) k.tassel(m, p[0], EAVE, p[1], 1);
  }

  // The light. There is only the one.
  const flame = (x: number, y: number, z: number, s: number) => {
      m.lathe(x, y, z, [[0, 0.05 * s], [0.05 * s, 0.12 * s], [0.08 * s, 0.055 * s], [0.42 * s, 0.05 * s]], 5, deco({ tex: 'plain', tint: 0xfff0d8, glow: 0.35 }), false);
      m.lathe(x, y + 0.42 * s, z, [[0, 0.02], [0.1 * s, 0.06 * s], [0.3 * s, 0]], 5, deco({ tex: 'plain', tint: 0xffd890, glow: 1 }), false);
    },
    crown = (y: number, R: number, n: number, s: number) => {
      const on = (e: number, q = R, dy = 0): P => [MID.x + Math.sin((e / n) * tau) * q, y + dy, MID.z + Math.cos((e / n) * tau) * q];
      tube(m, Array.from({ length: n + 1 }, (_, e) => on(e)), 0.09, gold, { n: 5, caps: false });
      for (let e = 0; e < n; e++) {
        flame(...on(e, R, 0.08), s);
        // Drops, on threads.
        if (e % 2) {
          m.bar(on(e), on(e, R, -0.26), 0.018, gold, 4);
          m.lathe(...on(e, R, -0.55), [[0, 0], [0.12, 0.08], [0.34, 0]], 5, deco({ tex: 'plain', tint: 0xffe8cc, glow: 0.4 }), false);
        } else tube(m, spline([on(e, R, 0), on(e, R * 0.6, -0.5), on(e, 0.1, -0.2)], 5), 0.045, gold, { n: 4, caps: false });
      }
    };
  tube(m, [[MID.x, TOP + 0.2, MID.z], [MID.x, 5.2, MID.z]], 0.07, gold, { n: 6 });
  m.lathe(MID.x, 4.9, MID.z, [[-0.7, 0], [-0.4, 0.22], [0, 0.42], [0.3, 0.2], [0.8, 0.28], [1.2, 0.1], [2.9, 0.12], [3.1, 0]], 9, gold, false);
  (crown(5.2, 3, 18, 1.5), crown(7.2, 1.7, 12, 1.2));
  for (let e = 0; e < 6; e++) m.bar([MID.x + Math.sin((e / 6) * tau) * 3, 5.2, MID.z + Math.cos((e / 6) * tau) * 3], [MID.x + Math.sin((e / 6) * tau) * 0.1, 8.5, MID.z + Math.cos((e / 6) * tau) * 0.1], 0.03, gold, 4);
  m.lathe(MID.x, TOP - 0.5, MID.z, [[0, 1.75], [0.5, 1.5], [0.9, 0.6], [1, 0]], 14, { ...cloth, solid: false, tint: 0xa43c58 }, false);
  m.lathe(MID.x, TOP - 0.62, MID.z, [[0, 1.72], [0.16, 1.8], [0.3, 1.7]], 14, gold, false);
  m.lamp(MID.x, 5.8, MID.z, 0xffd698, 23, 4.3);
  m.lamp(MID.x, 13, MID.z, 0xffb890, 15, 2);
  // It reaches the curtains on every side.
  for (const [x, z] of [[-14, -11], [14, -11], [-14, 7], [14, 7], [0, -17]]) m.lamp(x, 5.6, z, 0xffc898, 11, 1.25);
  // Footlights, for those who play.
  for (const x of [-9, 9]) m.lamp(x, 2.4, -17, 0xffb898, 12, 3);
  r.halo(MID.x, 5.8, MID.z, 0xffcc88, 8, 0.68, 0.06);

  // On the floor a rose, as wide as the dance: ring in ring of petals, the innermost the darkest.
  const petal = (a: number, w: number, r0: number, r1: number, y: number, tint: number) => {
    const p = (da: number, q: number): P => [MID.x + Math.sin(a + da) * q, y, MID.z + Math.cos(a + da) * q],
      line = [p(0, r0), p(-w * 0.8, mix(r0, r1, 0.4)), p(-w, mix(r0, r1, 0.72)), p(-w * 0.45, mix(r0, r1, 0.96)), p(0, r1 * 0.965), p(w * 0.45, mix(r0, r1, 0.96)), p(w, mix(r0, r1, 0.72)), p(w * 0.8, mix(r0, r1, 0.4))];
    for (let i = 1; i < 7; i++) m.tri(line[0], line[i], line[i + 1], felt(tint));
  };
  const leaves = [[9.8, 5.4, 12, 0x683040], [8.4, 3.8, 12, 0x8c4858], [6.2, 2.4, 10, 0x5c2438], [4.4, 1.2, 8, 0xa87478], [2.6, 0, 6, 0x702c40]] as const;
  leaves.forEach(([r1, r0, n, tint], j) => {
    for (let i = 0; i < n; i++) petal(((i + (j % 2) / 2) / n) * tau, (PI / n) * 0.96, r0, r1, 0.014 + j * 0.008, tint);
  });
  const hoop = (q0: number, q1: number, y: number, coat: Coat) => {
    const n = 40,
      p = (e: number, q: number): P => [MID.x + Math.cos((e / n) * tau) * q, y, MID.z - Math.sin((e / n) * tau) * q];
    for (let e = 0; e < n; e++) m.quad(p(e, q0), p(e, q1), p(e + 1, q1), p(e + 1, q0), coat);
  };
  (hoop(10.3, 10.55, 0.014, deco({ tex: 'plain', tint: 0xf0c070, glow: 0.2 })), hoop(13, 13.9, 0.014, felt(0x6c3040)), hoop(14.15, 14.3, 0.014, deco({ tex: 'plain', tint: 0xf0c070, glow: 0.16 })));

  // The band's end: a step up, their stands, a drum.
  slab(m, -6, -20.6, 6, -16.8, 0.8, 0.8, { open: 'n', top: { ...cloth, tint: 0xc4707c } });
  slab(m, -2.6, -16.8, 2.6, -15.9, 0.4, 0.4, { open: 'n', top: { ...cloth, tint: 0xc4707c } });
  for (const [x, yaw] of [[-2.2, 0.2], [0.2, 0], [2.4, -0.25]] as const)
    m.at(x, 0.8, -17.6, yaw, () => {
      m.bar([0, 0, 0], [0, 1.1, 0], 0.03, gold, 5);
      for (const s of [-1, 1]) m.bar([0, 0.2, 0], [s * 0.3, 0, 0.16], 0.025, gold, 4);
      m.quad([0.42, 1, -0.02], [-0.42, 1, -0.02], [-0.42, 1.5, 0.2], [0.42, 1.5, 0.2], deco({ tex: 'plain', tint: 0xfff0d4, glow: 0.25, double: true }));
    });
  m.lathe(-4.5, 0.8, -18.4, [[0, 0.2], [0.14, 0.42], [0.5, 0.72], [0.86, 0.78], [0.9, 0]], 14, { ...cloth, tint: 0xe89858, solid: 'wood', cell: 99 });
  tube(m, Array.from({ length: 15 }, (_, e): P => [-4.5 + Math.sin((e / 14) * tau) * 0.8, 1.68, -18.4 + Math.cos((e / 14) * tau) * 0.8]), 0.05, gold, { n: 4, caps: false });

  // Chairs would be too much to ask: cushions, along the sides, for whoever is sitting this one out.
  const c = chance(m, 1, 2, 3, 8);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.cushion(m, s * (16.6 + c() * 0.6), 0, [-10.5, -6.6, 3.4, 7.6][i], 1.1 + c() * 0.5, { yaw: c() * 3, tint: [0xf8d8b8, 0xe09090, 0xb04c64][i % 3] });
  for (const [x, z] of [[-15.6, -16], [15.6, -16], [-15.8, 11.6], [15.8, 11.6]] as const) k.candelabra(m, r, x, 0, z, 2.4, { reach: 9, power: 1.1 });
  // Light from the street, on the top step.
  m.lamp(0.3, 5, 19, 0xffc070, 9, 1.8);

  r.mark('spawn.ro-2', -16.4, 0.02, -1.7, PI / 2);
  r.mark('spawn.ro-3', 0.3, 2.02, 17.2, PI);
  // The set: two lines of six, facing. From the band's end it comes down the room and bends round to whoever stands in the door from the station: one looks up between them, and the place
  // that is free is the nearest of all. In the order they go round in: up the one line, and down the other.
  const mid = spline([[0.6, 0, -12.2], [0.2, 0, -6.6], [-2, 0, -2.6], [-6, 0, -1.7], [-10.4, 0, -1.7]], 60),
    place = (i: number, s: number) => {
      const j = i * 12,
        [a, b] = [mid[Math.max(0, j - 1)], mid[Math.min(60, j + 1)]],
        l = Math.hypot(b[0] - a[0], b[2] - a[2]),
        [dx, dz] = [(b[0] - a[0]) / l, (b[2] - a[2]) / l];
      r.mark('place', mid[j][0] + dz * 2.9 * s, 0, mid[j][2] - dx * 2.9 * s, Math.atan2(dx, dz) - s * 0.85);
    };
  for (let i = 5; i >= 0; i--) place(i, 1);
  for (let i = 0; i < 6; i++) place(i, -1);
  r.mark('band', 0, 0.8, -17, 0);
  put(r, 'ro-notion-partner', 0, 0.2, -14.4);
  for (const [x, z] of [[-14, -8], [14, -8], [-14, 6], [14, 6], [-10, 0], [10, 0]]) r.mark('rubbing', x, 0, z);
};
