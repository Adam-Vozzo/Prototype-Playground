/** The west end of the Roll, where the last sheet comes in from the linen store, and one goes in between its two layers. */
import * as T from 'three';
import type { Shape } from '../../types';
import { spline } from '../../kits/line';
import { CHAMFER, POST, SOUTH, WEST } from '../../frame';
import { c, chance, deco, flight, iron, k, mix, oak, put, shade, slab, tau, tube, type Coat, type P } from './wound';
import { OUTER, courses, outerCells, outerWall } from './sheet';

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
      for (const cell of outerCells(side)) m.quad(...(cell.map(([x, y]): P => [x, y, z(x, y)]) as [P, P, P, P]), { ...coat, cell: 99 });
      // The pillars in the picture go on round the bend as raised cords, turning out of sight over the platform.
      for (const x of [-16.5, -8.5, 7, 14.7, 22.1]) {
        const line = (dx: number): P[] => courses.slice(2).map((y) => [x + dx, y - 0.12 * (y - 18) / (top - 18), z(x, y) + (side === 'n' ? 0.1 : -0.1)]);
        tube(m, line(0), 0.23, deco({ ...k.cloth, tint: 0x4e415a }), { n: 7 });
        for (const dx of [-0.18, 0.18]) tube(m, line(dx), 0.084, deco({ ...k.gilt, glow: 0.21, uv: 0.6 }), { n: 5 });
      }
      // The picture is only the last turn. At the cut above the stair you see
      // the ends of several older lengths following it up and round.
      for (const x of [-8.5, 7]) {
        const north = side === 'n', ledge = north ? 18 : 19.8, sign = north ? 1 : -1;
        for (const [i, tint] of [0xb9a48b, 0x657891, 0xe0b875, 0x384868, 0xbcc2b4].entries()) {
          const edge: P[] = [], width = 0.25 + 0.044 * Math.sin(i * 1.7);
          for (let j = 0; j <= 26; j++) {
            const a = j * PI / 52, y = ledge + (top - ledge) * Math.sin(a),
              rise = 0.62 + 0.38 * Math.min(1, (y - ledge) / 7), turn = 0.29 + (i + 0.6) * 0.39 * rise;
            edge.push([x + Math.sin(i * 2 + a * 4) * 0.05, y - Math.sin(a) * turn + i * 0.065, z(x, y) + sign * Math.cos(a) * turn]);
          }
          tube(m, edge, width, deco({ ...k.cloth, tint, glow: i === 2 ? 0.23 : 0.09, solid: false }), { n: 8 });
        }
      }
      const hem = Array.from({ length: 40 }, (_, i): P => ((x) => [x, top, z(x, top)])(mix(pile, 31.2, i / 39)));
      tube(m, hem, 0.16, deco({ ...k.gilt, uv: 0.4 }), { n: 6, caps: false });
    }
    // The last fold comes back over the pile. Two courses of stitches,
    // alternating high and low, admit slanting light but overlap from
    // directly below. Otherwise a raised hand gets through to the roof.
    const selvedge: Coat = { ...plain, tint: 0xa494b8, cell: 3 };
    m.box(-26.15, top - 0.53, 0, 10.6, 0.53, 22.76, selvedge);
    for (let i = 0; i <= 200; i++) {
      const x = mix(-20.98, 31.4, i / 200),
        y = top - (i % 2 ? 0.374 : 0.018),
        a: P = [x, y, outerWall.n(x, y) - 0.34],
        b: P = [x, y, outerWall.s(x, y) + 0.34];
      m.bar(a, b, 0.147, { ...selvedge, tex: 'twist', tint: i % 2 ? 0xb9acc8 : 0xffe0ae, glow: i % 2 ? 0.06 : 0.68, cell: 99 }, 8);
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
    r.mark('spawn.ro-moth', -21.95, 26.02, slit.z, PI / 2 + 0.14);
    r.mark('spawn.ro-1', 27.2, 0.02, 7.7, -PI / 2 + 0.04);
    r.mark('spawn.ro-2', 27, deck + 0.02, -1.4, -PI / 2 - 0.57);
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
      if (well) {
        // A lamp in the head of each pin. Seat it back in the beam, out of
        // the line of the jump. The glass is behind the lip of the socket.
        const y = deck - 1.75,
          socket = deco({ tex: 'reediron', tint: 0x82513b, glow: 0.18 }),
          gilt = deco({ ...k.gilt, solid: false, tint: 0xe7ad66, glow: 0.28 }),
          lens = deco({ tex: 'plain', tint: 0xffcc82, glow: 1.55 });
        for (const [a, b, radius, coat] of [
          [3.37, 3.82, 0.62, socket], [3.66, 3.78, 0.68, gilt], [3.81, 3.98, 0.53, socket],
          [3.95, 4.06, 0.48, gilt], [4.05, 4.17, 0.39, lens], [4.16, 4.22, 0.32, lens],
        ] as const) tube(m, [[x, y, a], [x, y, b]], radius, coat, { n: 12 });
        for (let i = 0; i < 6; i++) {
          const a = tau * i / 6, dx = 0.53 * Math.cos(a), dy = 0.53 * Math.sin(a);
          m.bar([x + dx, y + dy, 3.8], [x + dx, y + dy, 3.91], 0.055, gilt, 6);
        }
        m.lamp(x, y, 4.55, 0xffbf7f, 6.8, 2.1);
        r.halo(x, y, 4.24, 0xffad69, 1.3, 0.26, 0.04);
      }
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
      if (i % 4 !== 3) m.quad(side(i - 1, 0.3), side(i, 0.3), side(i, -0.3), side(i - 1, -0.3), deco({ ...k.cloth, tint: 0xfff8ec, glow: 0.85, uv: 1.5, cell: 99 }));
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
    // The Post goes on down through the platform. Ease the carpet up to a mitred oak curb, clamped under a fillet.
    // Work in room coordinates so the woven stripes in the turn are still in register with the platform.
    const [px, , pz] = r.plan.at!, half = POST / 2,
      trim: Coat = { ...oak, solid: false, tint: 0x87614c },
      tack: Coat = { ...k.gilt, solid: false, tint: 0xe6b974 },
      skirt = (out: number, y: number): P[] => {
        const d = half + out, a = d - CHAMFER - out * (2 - Math.SQRT2);
        return [[-a, d], [a, d], [d, a], [d, -a], [a, -d], [-a, -d], [-d, -a], [-d, a]]
          .map(([x, z]) => [WEST - px + x, deck + y, SOUTH - pz + z]);
      };
    const lap = (a: P[], b: P[], coat: Coat) => {
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8;
        m.quad(a[i], a[j], b[j], b[i], coat);
      }
    };
    lap(skirt(0.55, 0.006), skirt(0.25, 0.09), { ...stage, solid: false, tint: 0x9794a2 });
    lap(skirt(0.25, 0.09), skirt(0.2, 0.18), { ...k.edge, solid: false, tint: 0x745242 });
    lap(skirt(0.2, 0.18), skirt(0.2, 0.36), trim);
    lap(skirt(0.2, 0.36), skirt(0.16, 0.4), { ...trim, tint: 0xc89870 });
    lap(skirt(0.16, 0.4), skirt(0, 0.4), trim);
    const corners = skirt(0.22, 0.24);
    for (let i = 1; i < 8; i += 2) {
      const [a, b] = [corners[i], corners[(i + 1) % 8]];
      c.beam(m, a, b, 0.08, 0.19, { ...iron, solid: false });
      for (const t of [0.16, 0.84]) {
        const x = mix(a[0], b[0], t), z = mix(a[2], b[2], t);
        m.bar([x, a[1], z], [x + Math.sign(a[2] - b[2]) * 0.065, a[1], z + Math.sign(b[0] - a[0]) * 0.065], 0.045, tack, 6);
      }
    }
    // The Post had to be got round, so the station has made something of it: where one asks. The blind is down and the light is on.
    m.at(9.96, deck, -3.9, -PI / 2, () => {
      const wood: Coat = { ...oak, tint: 0xe0b48c }, glass = deco({ tex: 'plain', tint: 0xffdc9c, glow: 1 });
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
      // Its light on the boards.
      const pool = (i: number, q: number): P => [Math.cos((i / 18) * tau) * 3.1 * q, 0.032 + (1 - q) * 0.03, 2.8 - Math.sin((i / 18) * tau) * 2 * q];
      for (const [q, tint, glow] of [[1, 0xe0b078, 0.3], [0.72, 0xffd090, 0.5]] as const) m.poly(Array.from({ length: 18 }, (_, i) => pool(i, q)), deco({ ...k.cloth, tint, glow, cell: 99 }));
      // Its awning, out over whoever waits, lit from under, and along the edge a row of bulbs: from the stairs this is what there is to go to.
      const N = 11,
        W = 3.1,
        on = (i: number, t: number, drop = 0): P => [mix(-W, W, i / N) * (1 - 0.1 * (1 - t)), 4.7 - 1.15 * t - 0.12 * Math.sin(t * PI) - drop, 0.06 + 3 * t];
      for (let i = 0; i < N; i++) {
        const stripe: Coat = { tex: 'plain', tint: i % 2 ? 0xb8483c : 0xffe6bc, glow: i % 2 ? 0.2 : 0.42, solid: 'cloth', foot: 0, double: true, cell: 9 };
        for (const [a, b] of [[0, 0.5], [0.5, 1]]) m.quad(on(i, b), on(i + 1, b), on(i + 1, a), on(i, a), stripe);
        m.poly([on(i, 1), on(i, 1, 0.3), on(i + 0.5, 1, 0.46), on(i + 1, 1, 0.3), on(i + 1, 1)], deco(stripe));
        if (i % 2 === 0) m.lathe(...on(i + 0.5, 1, 0.76), [[0, 0], [0.12, 0.15], [0.26, 0.1], [0.32, 0]], 6, deco({ tex: 'plain', tint: 0xffecc0, glow: 1 }), false);
      }
      for (const s of [-1, 1]) (m.bar([s * 2.7, 2.7, 0.05], on(s < 0 ? 0.4 : N - 0.4, 0.94, 0.2), 0.05, deco(iron), 5), m.bar(on(s < 0 ? 0.4 : N - 0.4, 0, 0.2), on(s < 0 ? 0.4 : N - 0.4, 0.97, 0.2), 0.05, deco(iron), 5));
      // A bell to ring, and what the last one who did has left.
      m.lathe(0.9, 1.12, 0.78, [[0, 0.13], [0.03, 0.13], [0.09, 0.1], [0.13, 0.03], [0.17, 0.025], [0.18, 0]], 10, deco({ ...k.gilt, uv: 0.4 }));
      m.at(-0.8, 1.13, 0.74, 0.3, () => m.box(0, 0, 0, 0.3, 0.03, 0.16, deco({ tex: 'plain', tint: 0xffecc8 })));
    });
    m.lamp(7.6, deck + 1.5, -4, 0xffc070, 9, 4.2);
    r.halo(9.2, deck + 2, -3.9, 0xffc070, 8, 0.8, 0.03);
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
    // Not as far as the number on the Post, which would have all of it.
    m.lamp(hx, hy - 7, -3, 0xdce8ff, 8, 1.6);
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
    // On top of the awning, for whoever climbs up there to look: somebody has had the same thought, and waited. Their case, their hat on it, and their boots, side by side.
    m.at(9.96, deck, -3.9, -PI / 2, () =>
      m.with(new T.Matrix4().makeRotationX(0.43).setPosition(0.55, 4.3, 0.94), () => {
        trunk(0, -0.02, -0.16, 0.74, 0.34, 0.46, 0.12, 0xffd4c0);
        m.lathe(0.03, 0.33, -0.16, [[0, 0.3], [0.03, 0.31], [0.05, 0.17], [0.24, 0.15], [0.27, 0]], 12, deco({ ...k.cloth, tint: 0x54648c, cell: 99 }));
        for (const [x, yaw] of [[-0.13, -0.2], [0.13, 0.16]]) m.at(x, -0.02, 0.24, yaw, () => {
          const rubber: Coat = { tex: 'plain', tint: 0xd84830, solid: false, foot: 0 }, s = 0.42;
          m.lathe(0, 0, 0, [[0, 0.2 * s], [0.16 * s, 0.22 * s], [0.5 * s, 0.18 * s], [1.15 * s, 0.25 * s], [1.2 * s, 0.27 * s], [1.21 * s, 0.2 * s], [s, 0]], 8, rubber);
          tube(m, [[0, 0.17 * s, 0], [0, 0.17 * s, 0.3 * s], [0, 0.13 * s, 0.52 * s]], 0.17 * s, rubber, { n: 7 });
        });
      }));
    // As high as the back of one's knees.
    for (const [x, z, yaw] of [[25.3, 3.7, 0.1], [-8.4, 1.7, PI - 0.08]] as const)
      m.at(x, deck, z, yaw, () => {
        for (const s of [-1, 1]) (m.box(s * 1.05, 0, 0, 0.12, 0.31, 0.48, iron, 'b'), m.box(s * 1.05, 0.38, -0.23, 0.08, 0.52, 0.08, deco(iron), 'b'));
        m.box(0, 0.31, 0, 2.5, 0.07, 0.56, { ...oak, tint: 0xe0b890 });
        for (const y of [0.5, 0.72]) m.box(0, y, -0.16, 2.44, 0.14, 0.05, { ...oak, tint: 0xe0b890 });
      });
    // Down below is what was left behind by those whose train did come.
    for (const [x, y, z, w, h, d, yaw, tint] of [
      [-10.6, 0, -1.6, 3, 1.7, 1.8, 0.2, 0x9db0d8], [-10.9, 1.7, -1.5, 2.2, 1.1, 1.3, 0, 0xffd4c0], [-10.5, 2.8, -1.6, 1.3, 0.8, 0.9, 0.5, 0xb8c8a8], [-8, 0, -0.9, 1.7, 1.2, 1.3, -0.3, 0xc4a8c4], [-12.9, 0, -0.6, 1.4, 0.9, 1, 0.9, 0xffd4c0],
      [-1.2, 0, -7.6, 2.6, 1.4, 1.5, -0.15, 0xb8c8a8], [-1, 1.4, -7.7, 1.7, 1.2, 1.2, 0.15, 0x9db0d8], [1.2, 0, -7.2, 1.5, 1, 1.1, 0.4, 0xffd4c0],
      [5.2, 0, 2.7, 1.9, 1.3, 1.3, 1.4, 0xc4a8c4], [-19.6, 0, -6.4, 2.6, 1.6, 1.7, 0.7, 0xffd4c0], [-19.4, 1.6, -6.3, 1.6, 0.9, 1.1, 0.4, 0x9db0d8],
    ] as const) trunk(x, y, z, w, h, d, yaw, tint);
    r.mark('bench', 25.3, deck, 3.7);
    // Under it, along the back of the picture, the folds nobody has put away.
    k.layers(m, [24.6, 0, 10.55], [-23, 0, 10.55], 2, 0.6, 0.4, { loose: 0.5, top: { ...k.floor, tint: 0xa79aa8 } });

    // The crowd, on the platform of the picture. `row` is where they stand; `yaw` looks into the room.
    for (let i = 0; i < 9; i++) r.mark('crowd', -3 + i * 1.9 + (i % 3) * 0.5, deck, -11.1, 0);
    put(r, 'ro-lint-1', 5.4, deck, -0.6);
    for (const [x, y, z] of [[-14, deck, -2], [26, deck, 0], [4, 0, -4]]) r.mark('rubbing', x, y, z);
    m.zone('shelter', 0, 0, -4, 60, 11, 14);
  },
};
