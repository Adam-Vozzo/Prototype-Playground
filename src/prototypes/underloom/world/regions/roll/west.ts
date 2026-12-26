/** The west end of the Roll, where the last sheet comes in from the linen store: between its two layers, the galleries eaten in the lowest turns, the press. */
import type { Shape } from '../../types';
import { spline } from '../../kits/line';
import { beam, bite, c, chance, deco, drape, flight, iron, k, mix, oak, put, shade, slab, tau, tube, type Coat, type P } from './wound';
import { OUTER, outerCells, outerWall } from './sheet';

const PI = Math.PI;

export const west: Record<string, Shape> = {
  /**
   * 64 x 32 x 24, between the two layers of one sheet, which curls over one's head like a wave. In at the west, y 26, by a slit through the pile; down
   * to a platform at y 14 with the Post coming up through it. On the left is a woven station, on the right the back of the same station. Out at the
   * east end, where the two layers come together, to the ballroom; or down the well on the south side, y 0, to the galleries.
   */
  outer(m, r) {
    r.daylight();
    r.outlook();
    const { deck, pile, top } = OUTER,
      plain: Coat = { tex: 'velvet', solid: 'cloth', foot: 0, cell: 4 },
      night: Coat = { ...plain, tint: 0x8fa0c8 },
      dim: Coat = { ...plain, tex: 'clothback', tint: 0xa8a6b8 },
      stage: Coat = { ...k.cloth, tint: 0xb9b6c4, cell: 3 };
    r.floor({ ...k.cloth, tint: 0x9794ac, cell: 4 });
    r.wall('n', { ...plain, tint: 0x7c86a6 }, { to: 13 });
    r.wall('s', dim, { to: 13, reveal: k.edge });
    r.wall('e', { ...k.edge, foot: 0 }, { reveal: k.edge });
    r.wall('w', { ...k.edge, foot: 0 }, { reveal: k.edge });
    // The two layers, from the platform up. The one on the left breaks like a wave; between its crest and the other there is a yard of sky.
    for (const [side, coat] of [['n', night], ['s', dim]] as const) {
      const z = outerWall[side];
      for (const cell of outerCells(side)) m.quad(...(cell.map(([x, y]): P => [x, y, z(x, y)]) as [P, P, P, P]), coat);
      const hem = Array.from({ length: 20 }, (_, i): P => ((x) => [x, top, z(x, top)])(mix(pile, 31.2, i / 19)));
      tube(m, hem, 0.16, deco({ ...k.gilt, uv: 0.4 }), { n: 6, caps: false });
    }
    // Where the station's clock was. It is particular about clocks. One sees out by it, and doesn't get out.
    const { x: hx, y: hy, R: hr } = OUTER.hole;
    m.poly(Array.from({ length: 14 }, (_, i): P => [hx + Math.cos((i / 14) * tau) * hr * 1.5, hy + Math.sin((i / 14) * tau) * hr * 1.5, outerWall.n(hx, hy) - 0.9]), deco({ tex: 'plain', tint: 0xf2f6ff, glow: 1 }));
    m.clip(hx, hy - hr, outerWall.n(hx, hy) - 0.5, hr * 2, hr * 2, 0.2, 'glass');
    for (let i = 0, c = chance(m, hx, hy, 3, 5); i < 22; i++) {
      const a = (i / 22) * tau, on = (q: number, out: number): P => ((x, y) => [x, y, outerWall.n(x, y) + out])(hx + Math.sin(a) * hr * q, hy + Math.cos(a) * hr * q);
      m.bar(on(1.04, 0.03), on(0.72 + c() * 0.2, 0.16 + c() * 0.12), 0.026, deco({ tex: 'plain', tint: [0xf0dcb8, 0x9fb0cc, 0xd9a48c][i % 3], glow: 0.35 }), 4);
    }

    // The pile the sheet comes out of, fold upon fold, and the slit in it.
    const slit = { z: -7.65, w: 2.6, h: 4.3, y: 26, to: pile + 0.55 },
      bulk = chance(m, pile, 26, 0, 9);
    /** Round folds between z0 and z1, from y0 up, each `rise` high, no two as far out or of one colour. */
    const fold = (z0: number, z1: number, y0: number, n: number, rise = 2.6) => {
      const w = Math.max(1, Math.round((z1 - z0) / 3.4));
      for (let i = 0; i < n; i++) {
        const outs = Array.from({ length: w + 1 }, () => bulk() * 0.9 - 0.45),
          of = Math.floor(bulk() * 5),
          coat = of < 3 ? k.edge : k.cloth,
          tint = [0xffe4d0, 0xb4c0e4, 0xe0b8bc, 0xd8d4e4, 0xa8b4d4][of],
          thick = 0.75 + bulk() * 0.35;
        for (let j = 0; j < w; j++)
          for (let q = 0; q < 5; q++) {
            const at = (e: number, u: number): P => [pile - 0.75 + outs[e] + Math.sin(u * PI) ** 0.7 * thick, y0 + (i + 0.5 - 0.5 * Math.cos(u * PI)) * rise, mix(z0, z1, e / w)];
            m.quad(at(j + 1, q / 5), at(j, q / 5), at(j, (q + 1) / 5), at(j + 1, (q + 1) / 5), { ...coat, foot: 0, cell: 5, tint: shade(tint, [0.55, 0.85, 1, 1.12, 0.9][q]) });
          }
        const seam = Array.from({ length: w + 1 }, (_, e): P => [pile - 0.62 + outs[e], y0 + (i + 1) * rise, mix(z0, z1, e / w)]);
        if (i % 3 === 1) tube(m, seam, 0.1, deco({ ...k.gilt, uv: 0.4 }), { n: 5, caps: false });
      }
    };
    fold(slit.z + 2.35, 11.35, 0, 12);
    fold(-11.35, slit.z + 2.35, 0, 10);
    fold(-11.35, slit.z - 2.35, 26, 2);
    const row = [[-0.5, 0], [-0.57, 0.28], [-0.5, 0.62], [-0.26, 0.93], [0.04, 1], [0.3, 0.9], [0.47, 0.6], [0.53, 0.3], [0.5, 0]],
      ring = (t: number) => row.map(([u, v]): P => {
        const open = 1 + 0.45 * t * t + 0.1 * Math.sin(t * 9 + v * 4);
        return [mix(-31.35, slit.to, t), slit.y + v * slit.h * (1 + 0.12 * t * t + 0.05 * Math.sin(t * 7)), slit.z + u * slit.w * open];
      }),
      deepIn: Coat = { ...k.edge, tint: 0xc0a8b4, foot: 0, cell: 2 };
    for (let i = 0; i < 6; i++) {
      const [a, b] = [ring(i / 6), ring((i + 1) / 6)];
      for (let q = 0; q < 8; q++) m.quad(a[q], b[q], b[q + 1], a[q + 1], { ...deepIn, tint: shade(0xe8d0d4, 0.86 + 0.1 * ((q * 3 + i) % 4)) });
    }
    // Its lip, torn, and the red ends of the seam still in it.
    const lip = ring(1),
      frame: P[] = lip.map(([x, y, z], q) => [x - 0.4, q > 1 && q < 7 ? slit.y + 5.7 : y, q < 4 ? slit.z - 2.45 : q > 4 ? slit.z + 2.45 : z]);
    for (let q = 0; q < 8; q++) m.quad(lip[q], lip[q + 1], frame[q + 1], frame[q], { ...k.edge, foot: 0, cell: 2 });
    for (let i = 0, c = chance(m, 1, 2, 3, 41); i < 15; i++) {
      const u = (i + 0.5) / 15 * 8, q = Math.min(7, Math.floor(u)), t = u - q, a = lip[q].map((v, j) => mix(v, lip[q + 1][j], t)) as P;
      tube(m, [[a[0] - 0.05, a[1], a[2]], [a[0] + 0.24, a[1] - 0.12, a[2]], [a[0] + 0.34, a[1] - 0.4 - c() * 0.7, a[2] + 0.1 * (c() - 0.5)]], 0.035, deco({ tex: 'plain', tint: 0xb8372e, glow: 0.12 }), { n: 4 });
    }
    // One steps out on to the end of a fold, and there it goes down.
    slab(m, -31.4, -11.2, -21.5, -4.9, 26, 1.2, { open: 'nw', top: stage });
    r.mark('spawn.ro-moth', -22.6, 26.02, slit.z, PI / 2 + 0.06);
    r.mark('spawn.ro-1', 27.2, 0.02, 7.7, -PI / 2 + 0.04);
    r.mark('spawn.ro-2', 27, deck + 0.02, -1.4, Math.atan2(-9, -6.2));
    flight(m, [-3.5, deck, -7.7], [-21.5, 26, -7.7], 4.2, { carpet: 2.2 });
    for (const [x, y] of [[-22.1, 24.8], [-15.4, 21.1], [-9.2, 17]] as const) {
      for (const z of [-10.5, -4.9]) m.box(x, deck, z, 0.46, y - deck, 0.46, oak, 'tb');
      m.box(x, y - 0.5, -7.7, 0.5, 0.5, 6.1, oak);
    }

    // The platform.
    slab(m, pile, -11.4, 6, 3.6, deck, 1.3, { open: 'nwe', top: stage });
    slab(m, 6, -11.4, 31.4, 11.4, deck, 1.3, { open: 'nse', top: stage });
    slab(m, pile, 3.6, -20.6, 11.4, deck, 1.3, { open: 'nsw', top: stage });
    // It is cloth, and lies on pins as thick as masts; between them it sags.
    const pins = [-23, -14.6, -6.2, 2.2, 8.4, 23.6, 30.8];
    for (const x of pins.slice(0, -1)) {
      const well = x < 6;
      tube(m, [[x, deck - 1.75, -11.8], [x, deck - 1.75, well ? 3.9 : 11.8]], 0.42, { tex: 'reediron', tint: 0xe4e4ee, solid: 'metal', cell: 4 }, { n: 8 });
      if (well) m.lathe(x, deck - 2.5, 4.1, [[0, 0.3], [0.25, 0.65], [0.75, 0.8], [1.25, 0.65], [1.5, 0.3]], 10, { tint: 0xe8dccc, solid: 'glass', cell: 99 });
      if (well && x > -20) for (const z of [-5.2, 2.6]) m.box(x, 0, z, 0.62, deck - 2.1, 0.62, oak, 'tb');
    }
    for (let i = 1; i < pins.length; i++) {
      const [a, b] = [pins[i - 1], pins[i]], z1 = b < 7 ? 3.5 : 11.3;
      if (b > 9 && a < 23) continue;
      for (let q = 0; q < 6; q++) {
        const at = (t: number): [number, number] => [mix(a, b, t), deck - 1.42 - (b - a) * 0.2 * Math.sin(t * PI)], [x0, y0] = at(q / 6), [x1, y1] = at((q + 1) / 6);
        m.quad([x0, y0, -11.3], [x1, y1, -11.3], [x1, y1, z1], [x0, y0, z1], { ...dim, solid: false, cell: 4 });
      }
    }
    // The line one stands behind, all along it and to the way on; and the same downstairs.
    const lines: [number, P[]][] = [[deck, [[-3.3, 0, -7.4], [0.6, 0, -8.4], [4.6, 0, -9.3], [10, 0, -9.5], [18, 0, -9.3], [22.6, 0, -7.6], [26.4, 0, -2.6], [31.3, 0, 0.3]]], [0, [[4.2, 0, 7.6], [12, 0, 8.3], [19, 0, 8.1], [24.6, 0, 7.2], [27.6, 0, 8.6], [28.3, 0, 11.4]]]];
    for (const [level, walk] of lines.map(([y, l]) => [y, spline(l, y ? 34 : 24)] as const)) for (let i = 1; i < walk.length; i++) {
      const [p, q] = [walk[i - 1], walk[i]],
        side = (n: number, w: number): P => {
          const [a, b] = [walk[Math.max(0, n - 1)], walk[Math.min(walk.length - 1, n + 1)]], l = Math.hypot(b[0] - a[0], b[2] - a[2]), c = n === i ? q : p;
          return [c[0] - ((b[2] - a[2]) / l) * w, level + 0.016, c[2] + ((b[0] - a[0]) / l) * w];
        };
      if (i % 4 !== 3) m.quad(side(i - 1, 0.24), side(i, 0.24), side(i, -0.24), side(i - 1, -0.24), deco({ ...k.cloth, tint: 0xfff4e0, glow: 0.34, uv: 1.5, cell: 99 }));
    }
    // What the back of a picture is: ends, left long, and threads that took the short way from one thing to the next.
    for (let i = 0, c = chance(m, 4, 5, 6, 88); i < 44; i++) {
      const x = -21 + c() * 40, y = 15 + c() * 8.5, out = (q: number, w: number, o: number): P => [x + q, y + w, outerWall.s(x + q, Math.max(deck, y + w)) - o],
        yarn = deco({ tex: 'plain', tint: [0xe8d8b4, 0x7c98c8, 0xd8a08c, 0x4c5c84, 0xc4ccd8][i % 5] });
      if (i % 3) (m.bar(out(0, 0, 0.02), out(0.1, -0.25, 0.16), 0.03, yarn, 4), m.bar(out(0.1, -0.25, 0.16), out((c() - 0.5) * 0.5, -0.7 - c() * 0.6, 0.1), 0.026, yarn, 4));
      else m.bar(out(0, 0, 0.05), out(1.5 + c() * 2, (c() - 0.5) * 1.6, 0.05), 0.028, yarn, 4);
    }
    // Down the well.
    flight(m, [3.4, 0, 7.6], [-20.6, deck, 7.6], 4.6);
    c.railing(m, [[-20.5, deck, 3.5], [6, deck, 3.5], [6, deck, 11.2]], { style: 'cord', h: 1.1 });
    // The Post had to be got round, so the station has made something of it: where one asks. The blind is down and the light is on.
    m.at(9.96, deck, -3.9, -PI / 2, () => {
      const wood: Coat = { ...oak, tint: 0xe0b48c }, glass = deco({ tex: 'plain', tint: 0xffcf8a, glow: 0.95 });
      m.box(0, 0, 0.36, 3.3, 1.02, 0.72, wood, 'b');
      m.box(0, 1.02, 0.44, 3.6, 0.1, 1.02, { ...oak, tint: 0xffd8b0 });
      for (const x of [-1.55, 0, 1.55]) m.box(x, 1.12, 0.32, 0.2, 1.66, 0.64, wood, 'tb');
      m.box(0, 1.12, 0.12, 3, 1.66, 0.2, glass);
      for (const x of [-0.78, 0.78]) {
        m.box(x, 1.98, 0.3, 1.34, 0.8, 0.06, deco({ ...k.cloth, tint: x < 0 ? 0x5c7c6c : 0x6c8c7c, glow: 0.12, uv: 1 }));
        m.box(x, 1.92, 0.3, 1.38, 0.07, 0.1, deco({ ...k.gilt, uv: 0.4 }));
        m.bar([x, 1.92, 0.36], [x, 1.7, 0.36], 0.018, deco(k.gilt), 4);
        for (let i = -2; i <= 2; i++) m.bar([x + i * 0.24, 1.12, 0.46], [x + i * 0.24, 1.92, 0.46], 0.02, deco(k.gilt), 4);
      }
      m.box(0, 2.78, 0.44, 3.7, 0.16, 1, wood);
      m.quad([-1.95, 2.94, 0.98], [1.95, 2.94, 0.98], [1.7, 3.5, 0.03], [-1.7, 3.5, 0.03], { ...k.edge, tint: 0xd89890, foot: 0, cell: 2 });
      for (const q of [-1, 1]) m.tri([q * 1.95, 2.94, 0.98], [q * 1.7, 3.5, 0.03], [q * 1.95, 2.94, 0.03], { ...oak, double: true });
      // A bell to ring, and what the last one who did has left.
      m.lathe(0.9, 1.12, 0.78, [[0, 0.13], [0.03, 0.13], [0.09, 0.1], [0.13, 0.03], [0.17, 0.025], [0.18, 0]], 10, deco({ ...k.gilt, uv: 0.4 }));
      m.at(-0.8, 1.13, 0.74, 0.3, () => m.box(0, 0, 0, 0.3, 0.03, 0.16, deco({ tex: 'plain', tint: 0xffecc8 })));
    });
    m.lamp(8.3, deck + 2.1, -4, 0xffc880, 8, 1.6);
    c.lamp(m, r, 22.05, deck + 2.9, -2.6, { kind: 'wall', yaw: PI / 2, color: 0xffdca4, reach: 9, power: 1.8 });
    // And round at the back, what nobody has come back for.
    m.box(22.09, deck + 1.72, 0.6, 0.14, 0.2, 5, { ...oak, tint: 0xe0b48c });
    for (const [i, tint] of [0x9c4c44, 0x54648c, 0xc8a868, 0x6c8468, 0x7c5c78].entries()) {
      const z = -1.4 + i, drop = [0.9, 0.5, 1.1, 0.62, 0.86][i];
      m.bar([22.12, deck + 1.84, z], [22.34, deck + 1.92, z], 0.03, deco(iron), 5);
      if (i === 1 || i === 3) m.lathe(22.36, deck + 1.76, z, [[0, 0.3], [0.03, 0.31], [0.05, 0.17], [0.24, 0.15], [0.27, 0]], 12, deco({ ...k.cloth, tint, cell: 99 }));
      else m.lathe(22.3, deck + 1.86 - drop, z, [[0, 0.13], [drop * 0.5, 0.1], [drop, 0.03]], 7, deco({ ...k.cloth, tint, cell: 99 }));
    }
    // Lamps of a station, one after another, so that one can see how far it goes.
    for (const [x, z, yaw] of [[-13, 1.9, PI], [-1.4, 1.9, PI], [24.6, -8.6, 0.6], [27.4, 4, -1.9]] as const) c.lamp(m, r, x, deck, z, { kind: 'post', h: 3.6, yaw, color: 0xffdca4, reach: 13, power: 2, size: 1.3 });
    for (const [x, z, yaw] of [[-7.4, -3.4, 0.4], [6.4, 4.6, 2.4]] as const) c.lamp(m, r, x, 0, z, { kind: 'post', h: 3.6, yaw, color: 0xffdca4, reach: 14, power: 2.2, size: 1.3 });
    for (const [x, y, z, s] of [[25, 0, 9.4, 2]] as const) k.candelabra(m, r, x, y, z, s, { reach: 15, power: 2.2 });
    m.lamp(hx + 1, hy - 3, -3, 0xdce8ff, 16, 1.9);
    m.lamp(-24.5, 28.9, slit.z, 0xd8e0f4, 9, 2.2);
    m.lamp(-16, 20, 2, 0xc4d2ee, 15, 1.5);
    // What the day does on the boards, through that hole.
    m.poly(Array.from({ length: 18 }, (_, i): P => [OUTER.pool[0] + Math.cos(-(i / 18) * tau) * 3.1, deck + 0.013, OUTER.pool[1] + Math.sin(-(i / 18) * tau) * 2]), deco({ ...k.cloth, tint: 0xf4f6ff, glow: 0.5, cell: 99 }));
    // Of the clock it has left the hands.
    for (const [x, z, yaw, l] of [[4.2, -0.9, 0.5, 2.3], [6.6, 0.4, -0.7, 1.5]] as const)
      m.at(x, deck + 0.05, z, yaw, () => {
        m.box(0, 0, 0, 0.16, 0.07, l, { ...k.gilt, uv: 0.5 });
        m.poly([[-0.24, 0.1, l / 2 - 0.05], [0, 0.1, l / 2 + 0.6], [0.24, 0.1, l / 2 - 0.05]], deco({ ...k.gilt, uv: 0.5 }));
        m.lathe(0, 0, -l / 2, [[-0.02, 0.26], [0.14, 0.26]], 10, { ...k.gilt, uv: 0.5 });
      });
    // Somebody's door, high up in the other turn, with the light on. Nothing leads to it.
    const [dx, dy, dz] = [-12.5, 20.6, outerWall.s(-12.5, 20.6)];
    m.box(dx, dy - 0.3, dz - 0.75, 3.2, 0.3, 1.5, oak);
    for (const s of [-1, 1]) m.bar([dx + s * 1.2, dy - 0.3, dz - 1.2], [dx + s * 1.2, dy - 1.7, dz - 0.05], 0.09, deco(oak), 5);
    m.box(dx - 0.3, dy, dz - 0.05, 1.5, 2.5, 0.16, { ...oak, tint: 0xd8a878 }, 'b');
    m.box(dx - 0.3, dy + 1.4, dz - 0.14, 0.8, 0.7, 0.06, { tex: 'plain', tint: 0xffcf8a, glow: 1, solid: false });
    c.railing(m, [[dx - 1.6, dy, dz - 0.2], [dx - 1.6, dy, dz - 1.4], [dx + 1.6, dy, dz - 1.4], [dx + 1.6, dy, dz - 0.2]], { style: 'iron', h: 0.8 });
    c.lamp(m, r, dx + 1, dy + 2.3, dz - 0.05, { kind: 'wall', yaw: PI, color: 0xffc070, reach: 8, power: 1.8 });
    // What people take to a station, and what they sit on.
    const trunk = (x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, tint: number) =>
      m.at(x, y, z, yaw, () => {
        m.box(0, 0, 0, w, h, d, { ...k.floor, tint, cell: 99 }, 'b');
        for (const s of [-1, 1]) m.box(s * w * 0.3, -0.002, 0, 0.12, h + 0.02, d + 0.04, deco({ ...oak, tint: 0xd8b48c }), 'b');
        m.box(0, h * 0.62, 0, w + 0.03, 0.05, d + 0.03, deco({ ...k.gilt, uv: 0.4 }), 'b');
        m.box(0, h * 0.45, d / 2 + 0.03, 0.2, 0.2, 0.05, deco(k.bears.iron), 'b');
      });
    for (const [x, y, z, w, h, d, yaw, tint] of [
      [-17.6, deck, -0.9, 2.2, 1.1, 1.3, 0.14, 0x9db0d8], [-17.4, deck + 1.1, -0.9, 1.5, 0.7, 1, -0.2, 0xffd4c0], [-15.6, deck, -0.2, 1.1, 0.8, 0.8, 0.7, 0xb8c8a8],
      [8.4, deck, 8.9, 1.9, 1.3, 1.2, 1.5, 0xc4a8c4], [8.2, deck, 7.2, 1.2, 0.7, 0.9, 1.2, 0xffd4c0], [27.6, deck, -5.6, 1.5, 0.9, 1, -0.7, 0x9db0d8],
      [-5.7, deck, 1.6, 1.4, 0.9, 0.9, 0.3, 0xffd4c0], [-5.6, deck + 0.9, 1.6, 0.9, 0.45, 0.6, -0.1, 0xb8c8a8], [-1.6, deck, -9.6, 1.3, 0.8, 0.8, -0.2, 0x9db0d8], [8.7, deck, -0.7, 1.6, 1, 1, 1.4, 0xb8c8a8],
    ] as const) trunk(x, y, z, w, h, d, yaw, tint);
    for (const [x, z, yaw] of [[25.2, 6.9, PI + 0.42], [-8.4, 1.7, PI - 0.08]] as const)
      m.at(x, deck, z, yaw, () => {
        for (const s of [-1, 1]) (m.box(s * 1.5, 0, 0, 0.2, 0.74, 0.9, iron, 'b'), m.box(s * 1.5, 0.84, -0.42, 0.14, 0.9, 0.14, deco(iron), 'b'));
        m.box(0, 0.74, 0, 3.6, 0.1, 1, { ...oak, tint: 0xe0b890 });
        for (const y of [1.1, 1.45]) m.box(0, y, -0.44, 3.5, 0.24, 0.08, { ...oak, tint: 0xe0b890 });
      });
    // Down below is what was left behind by those whose train did come.
    for (const [x, y, z, w, h, d, yaw, tint] of [
      [-10.6, 0, -1.6, 3, 1.7, 1.8, 0.2, 0x9db0d8], [-10.9, 1.7, -1.5, 2.2, 1.1, 1.3, 0, 0xffd4c0], [-10.5, 2.8, -1.6, 1.3, 0.8, 0.9, 0.5, 0xb8c8a8], [-8, 0, -0.9, 1.7, 1.2, 1.3, -0.3, 0xc4a8c4], [-12.9, 0, -0.6, 1.4, 0.9, 1, 0.9, 0xffd4c0],
      [-1.2, 0, -7.6, 2.6, 1.4, 1.5, -0.15, 0xb8c8a8], [-1, 1.4, -7.7, 1.7, 1.2, 1.2, 0.15, 0x9db0d8], [1.2, 0, -7.2, 1.5, 1, 1.1, 0.4, 0xffd4c0],
      [5.2, 0, 2.7, 1.9, 1.3, 1.3, 1.4, 0xc4a8c4], [-19.6, 0, -6.4, 2.6, 1.6, 1.7, 0.7, 0xffd4c0], [-19.4, 1.6, -6.3, 1.6, 0.9, 1.1, 0.4, 0x9db0d8],
    ] as const) trunk(x, y, z, w, h, d, yaw, tint);
    r.mark('bench', 25.2, deck, 6.9);
    // Under it, along the back of the picture, the folds nobody has put away.
    k.layers(m, [24.6, 0, 10.55], [-23, 0, 10.55], 2, 0.6, 0.4, { loose: 0.5, top: { ...k.floor, tint: 0xa79aa8 } });

    // The crowd, on the platform of the picture. `row` is where they stand; `yaw` looks into the room.
    for (let i = 0; i < 9; i++) r.mark('crowd', -3 + i * 1.9 + (i % 3) * 0.5, deck, -11.1, 0);
    put(r, 'ro-page-outer', 5.4, deck, -0.6);
    for (const [x, y, z] of [[-14, deck, -2], [26, deck, 0], [4, 0, -4]]) r.mark('rubbing', x, y, z);
    m.zone('shelter', 0, 0, -4, 60, 11, 14);
  },

  /**
   * 60 x 28 x 28, the lowest turns, where the weight is. A shelf along the north side at y 16 and terraces down round the east end; a ledge to the press at
   * y 14 with nothing between. In from the lake at the south, y 0.
   */
  galleries(m, r) {
    r.walls({ ...k.edge, foot: 0.2 }, { reveal: k.edge });
    r.floor({ ...k.floor, cell: 4 });
    r.ceiling({ ...k.edge, foot: 0 });
    // The shelf, and what it lies on: turn on turn, as the banks of a river are.
    slab(m, -29.4, -13.4, 14, -10.2, 16, 16, { open: 'nwe' });
    slab(m, 14, -13.4, 29.4, -4, 16, 16, { open: 'ne' });
    // What is left of the layer that went across: a tongue, long enough to run along.
    slab(m, -29.4, -10.2, -22.6, -8.6, 16, 1.6, { open: 'nw' });
    // Down the east end and along the south, a turn at a time.
    let y = 16;
for (const [x0, z0, x1, z1, open] of [[19, -4, 29.4, 0, 'ne'], [19, 0, 29.4, 4, 'ne'], [19, 4, 29.4, 8, 'ne'], [19, 8, 29.4, 13.4, 'nes'], [15.5, 6.5, 19, 13.4, 'es'], [12, 6.5, 15.5, 13.4, 'es'], [8.5, 6.5, 12, 13.4, 'es'], [5, 6.5, 8.5, 13.4, 'es'], [1.5, 6.5, 5, 13.4, 'es']] as const) (y -= 1.6), slab(m, x0, z0, x1, z1, y, y, { open });
    // The way to the press: a ledge, on the far side of a bite.
    slab(m, -29.4, -3, -22.6, 13.4, 14, 14, { open: 'ws' });
    for (const [x, yy, z, s] of [[-20, 16, -12.4, 1.8], [2, 16, -12.4, 1.8], [22, 16, -8, 2.2], [-28.4, 14, 7, 2.2], [-8, 0, 11, 2.4], [4, 0, -8, 2.4], [-18, 0, -7, 2.4]] as const) k.candelabra(m, r, x, yy, z, s, { reach: 14, power: 2 });
    // Eaten: in at one turn, out at another. It is particular about where.
    const q = chance(m, 4, 4, 4, 19);
    for (let i = 0; i < 9; i++) bite(m, -27 + i * 5.4 + q() * 2, 17.6 + q() * 7, -13.34, 0, 0.5 + q() * 1.3);
    for (let i = 0; i < 9; i++) bite(m, -20 + i * 4.2 + q() * 2, 2 + q() * 11, -10.14, 0, 0.5 + q() * 1.5);
    for (let i = 0; i < 6; i++) bite(m, 29.34, 18 + q() * 6, -10 + i * 4 + q() * 2, -Math.PI / 2, 0.5 + q() * 1.2);
    for (let i = 0; i < 6; i++) bite(m, -8 + i * 4.4 + q() * 2, 7 + q() * 15, 13.34, Math.PI, 0.6 + q() * 1.4);
    for (let i = 0; i < 4; i++) bite(m, -22.54, 2.4 + q() * 9, 0 + i * 3.4, Math.PI / 2, 0.5 + q() * 1.1);
    for (const x of [-18, -7, 4]) drape(m, r, 'n', x, 25, 6, 6.6);
    k.nook(m, r, 24, 16, -11.4, 'frames', { yaw: -0.3, s: 1.6 });
    k.nook(m, r, -13, 0, 11, 'mender', { yaw: 2.8 });
    k.nook(m, r, -26, 14, 11, 'cushions');
    put(r, 'ro-lint-1', 27, 16, -12);
    for (const [x, yy, z] of [[4, 0, 2], [-12, 0, -6], [26, 16, -8], [8, 0, 9.6], [-6, 16, -11.8]]) r.mark('bristletail', x, yy, z);
  },

  /**
   * 28 x 24 x 48. The press: cloth goes up through it over rollers, forwards and back. In from the galleries at the north-east, y 0; out to the town at the
   * east, y 18. The south end stands open, for the steam, and there are the Downs.
   */
  presser(m, r) {
    r.daylight();
    r.outlook();
    const open = { x0: -9, x1: 9, y0: 1.2, y1: 20 };
    for (const s of ['n', 'e', 'w'] as const) r.wall(s, { ...k.edge, foot: 0.2 }, { reveal: k.edge, thick: 0.6 });
    r.floor({ ...k.floor, cell: 4 });
    r.ceiling({ ...k.edge, foot: 0 });
    // The open end: a sill to lean on, two iron cheeks.
    m.box(0, 0, 23.7, 18, open.y0, 0.5, { ...iron, cell: 4 });
    // It is for looking out of.
    m.clip(0, open.y0, 23.8, 18, open.y1 - open.y0, 0.2, 'glass');
    for (const s of [-1, 1]) m.box(s * 11.2, 0, 23.36, 4.4, 23.36, 1.2, { ...iron, cell: 4 });
    m.box(0, open.y1, 23.34, 18.1, 3.36, 1.1, { ...iron, cell: 4 });
    beam(m, r, { x0: 10, x1: 13.4 });
    // Three lengths of the cloth, tight between rollers, one over the other's end.
    const belt = (a: P, b: P) => {
      c.ramp(m, a, b, 6.4, 0.3, { ...k.cloth, cell: 3 });
      for (const [p, q] of [[a, 0.9], [b, 0.9]] as [P, number][]) tube(m, [[p[0] - 3.9, p[1] - 0.35 - q, p[2]], [p[0] + 3.9, p[1] - 0.35 - q, p[2]]], q, { ...iron, tint: 0xb8a898, cell: 4 }, { n: 14 });
    };
    belt([-7, 2.1, 17], [-7, 7.4, -15]);
    belt([1.4, 7.4, -15], [1.4, 13, 16]);
    belt([-7, 13, 16], [-7, 18, -2]);
    // On at the bottom, and from each length to the next.
    flight(m, [-7, 0, 22.4], [-7, 2.1, 18], 5, { deep: 0.4 });
    slab(m, -10.6, -20, 5, -15, 7.4, 0.7);
    slab(m, -10.6, 16, 5, 20.4, 13, 0.7);
    slab(m, -10.6, -7, 13.4, -2, 18, 0.7, { open: 'es' });
    slab(m, 7, -2, 13.4, 8, 18, 0.7, { open: 'en' });
    // The frame it all runs in.
    for (const x of [-11.6, 5.8]) {
      for (const z of [-17.4, 18]) m.box(x, 0, z, 1, 23.4, 1.6, { ...iron, cell: 4 });
      for (const yy of [6.3, 11.9, 16.9]) m.box(x, yy, 0.3, 0.6, 0.6, 34, { ...iron, cell: 4 });
    }
    for (const [x, yy, z, s] of [[11, 0, -15, 2.4], [-1.6, 7.4, -19, 2], [-2, 13, 19.4, 2], [11.6, 18, 6.8, 2], [10, 0, 12, 2.4]] as const) k.candelabra(m, r, x, yy, z, s, { reach: 14, power: 1.8 });
    for (const [z, y] of [[14, 12], [4, 12]] as const) drape(m, r, 'e', z, y, 7, 9);
    k.nook(m, r, 10.6, 0, 20, 'mender', { yaw: 3.6 });
    // Where what presses goes up and down: `yaw` along the cloth.
    r.mark('nip', -7, 4.9, 0.6, 0);
    r.mark('nip', 1.4, 10.3, 1.4, 0);
    r.mark('nip', -7, 15.6, 6.6, 0);
    r.mark('steam', 9, 0, 2);
    put(r, 'ro-patch-press', -1.6, 0.2, 2);
    for (const [x, yy, z] of [[8, 0, 16], [9, 0, -6]]) r.mark('bristletail', x, yy, z);
  },
};
