/** The back stairs home, up the inside of a chimney of cloth, on its wrong side: knots, loose ends, and further up the smell of soup. */
import type { Shape } from '../../types';
import { c, chance, deco, facing, flight, k, mix, oak, slab, tau, tube, type Coat, type P } from './wound';

const PI = Math.PI,
  /** From the foot of it to the top: brick, then apricot, then cream. */
  warm: [r: number, g: number, b: number][] = [[0xb0, 0x5c, 0x40], [0xe8, 0x90, 0x58], [0xff, 0xbc, 0x80], [0xff, 0xe0, 0xb0]],
  hue = (t: number, s = 1) => {
    const f = Math.max(0, Math.min(2.999, t * 3)),
      [a, b] = [warm[Math.floor(f)], warm[Math.floor(f) + 1]];
    return a.reduce((n, v, i) => n * 256 + Math.min(255, Math.round(mix(v, b[i], f % 1) * s)), 0);
  };
/** Where the soup is. */
export const SOUP: P = [3.9, 79.75, 8.1];
/** Where somebody woven goes up and down, on the long walls: which of them, and how high. Each has a seam to walk on. */
export const TRACKS: [side: number, y: number][] = Array.from({ length: 18 }, (_, i) => [i % 2 ? 1 : -1, 9 + Math.floor(i / 2) * 7.5 + (i % 2) * 3.4]);

export const heart: Record<string, Shape> = {
  /**
   * 20 x 88 x 28. A hundred and four steps for somebody with much longer legs, and a carpet over them. In from the lists at the west, y 8, and from the Core
   * at the east, y 6; twice round the well, over the girt, and out into Oakum's cellar, y 82.
   */
  stairs(m, r) {
    const back = (y: number, s = 1): Coat => ({ tex: 'clothback', tint: hue(y / 84, s), glow: 0.16, solid: 'cloth', foot: 0, cell: 5 }),
      bare = (y: number): Coat => ({ tex: 'plain', tint: hue(y / 84), glow: 0.1, solid: 'cloth', foot: 0, cell: 5 }),
      gold = deco({ ...k.gilt, uv: 0.4 }),
      copper: Coat = { tex: 'plain', tint: 0xe08850, solid: 'metal', foot: 0, cell: 3 },
      wood: Coat = { ...oak, tint: 0xf0bc88, cell: 3 },
      thread = (tint: number, glow = 0.05) => deco({ tex: 'plain', tint, glow });
    // Cut from one length, course by course, and the corners are round, as they are in a chimney.
    const COURSE = 8.8,
      R = 1.6;
    for (let i = 0; i < 10; i++) {
      const [y0, y1] = [i * COURSE, Math.min(88, (i + 1) * COURSE)],
        coat = i % 2 ? bare(y0 + 4) : back(y0 + 4);
      r.walls(coat, { from: y0, to: y1, reveal: { ...k.edge, tint: hue(y0 / 84) } });
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          for (let e = 0; e < 3; e++) {
            const p = (q: number, y: number): P => [sx * (9.42 - R + Math.sin((q / 6) * PI) * R), y, sz * (13.42 - R + Math.cos((q / 6) * PI) * R)];
            facing(m, [p(e, y0), p(e + 1, y0), p(e + 1, y1), p(e, y1)], [0, (y0 + y1) / 2, 0], coat);
          }
    }
    r.floor({ ...k.floor, tint: 0xc87c54, cell: 4 });
    r.ceiling({ ...oak, tint: 0xf0bc88 });
    // The wrong side of a picture: where a colour stops here and goes on over there, its threads simply went across; and not everybody cuts the ends off.
    const q = chance(m, 5, 5, 5, 104),
      dyes = [0xe85c48, 0x6c98d0, 0x98b860, 0xfff0c8, 0xc070a0, 0xffc04c];
    for (let i = 0; i < 56; i++) {
      const side = i % 4,
        y = 3 + (i / 56) * 78 + q() * 3,
        long = 2 + q() * 3.6,
        u = (q() - 0.5) * (side < 2 ? 15 : 7) - long / 2,
        fall = (q() - 0.5) * 2.6,
        on = (a: number, b: number, o: number): P => (side < 2 ? [(side ? 1 : -1) * (9.38 - o), b, a] : [a, b, (side === 2 ? 1 : -1) * (13.38 - o)]);
      if (Object.values(r.doors).some((d) => Math.abs(d.at[1] + 1.5 - y) < 4.6)) continue;
      const yarn = { ...thread(dyes[i % 6], 0.12), double: true },
        band = (p: [number, number, number][], w: number) => {
          for (let j = 1; j < p.length; j++) m.quad(on(p[j - 1][0], p[j - 1][1] - w, p[j - 1][2]), on(p[j][0], p[j][1] - w, p[j][2]), on(p[j][0], p[j][1] + w, p[j][2]), on(p[j - 1][0], p[j - 1][1] + w, p[j - 1][2]), yarn);
        };
      for (let n = 0; n < 4; n++) {
        const [d, sag] = [n * 0.17, 0.12 + q() * 0.3];
        band([[u + q() * 0.3, y - d, 0.03 + n * 0.03], [u + long * 0.33, y + fall * 0.33 - d - sag, 0.1 + n * 0.03], [u + long * 0.67, y + fall * 0.67 - d - sag, 0.1 + n * 0.03], [u + long - q() * 0.3, y + fall - d, 0.03 + n * 0.03]], 0.045);
      }
      if (i % 3) continue;
      const [e, h, w] = [u + long, y + fall - 0.5, 0.9 + q() * 1.7];
      m.quad(on(e - 0.02, h - w, 0.19), on(e + 0.06, h - w, 0.19), on(e + 0.05, h, 0.04), on(e - 0.03, h, 0.04), yarn);
    }

    // What the people in the wall walk on: a hem, stitched down.
    for (const [s, y] of TRACKS) {
      const on = (z: number, h: number, o = 0.018): P => [s * (9.4 - o), y + h, s * z],
        run = (z0: number, z1: number, h0: number, h1: number, o: number, coat: Coat) => m.quad(on(z0, h0, o), on(z1, h0, o), on(z1, h1, o), on(z0, h1, o), { ...coat, double: true });
      // As far as a door, and on from the other side of it.
      const door = Object.values(r.doors).find((d) => d.face === (s < 0 ? 'w' : 'e') && y > d.at[1] - 0.2 && y < d.at[1] + d.high + 0.7),
        gap = door ? [s * door.at[2] - door.wide / 2 - 0.3, s * door.at[2] + door.wide / 2 + 0.3] : [11.7, 11.7];
      for (const [a, b] of [[-11.7, gap[0]], [gap[1], 11.7]]) {
        if (b - a < 0.5) continue;
        run(a, b, -0.5, -0.02, 0.016, deco({ tex: 'felt', tint: hue(y / 84, 0.5), glow: 0.04, cell: 4 }));
        run(a, b, -0.06, 0.02, 0.022, deco({ tex: 'plain', tint: 0xffe0a0, glow: 0.24 }));
      }
      for (let z = -11.3; z < 11; z += 2.8) if (z + 1.5 < gap[0] || z > gap[1]) run(z, z + 1.5, -0.32, -0.23, 0.022, deco({ tex: 'plain', tint: 0xffe0a0, glow: 0.12 }));
    }

    const W = 4,
      X = 7.4,
      Z = 11.4,
      [ix, iz] = [9.4 - W, 13.4 - W],
      step: { coat: Coat } = { coat: { tint: 0xffd0a0, glow: 0.06 } },
      lay = (tint: number): Coat => ({ ...k.floor, tint, glow: 0.12, solid: 'cloth', foot: 0, cell: 4 }),
      rail = { style: 'wood' as const, tint: 0xc08458, gap: 3 },
      corner = (x: number, z: number, y: number) => slab(m, x < 0 ? -9.4 : ix, z < 0 ? -13.4 : iz, x < 0 ? -ix : 9.4, z < 0 ? -iz : 13.4, y, 0.8, { open: (x < 0 ? 'w' : 'e') + (z < 0 ? 'n' : 's'), top: lay(hue(y / 84 + 0.12)), side: { tint: hue(y / 84) } });
    // At the bottom: both ways in, and up to them from the floor of the well.
    slab(m, -9.4, 5.4, -ix, 13.4, 8, 8, { open: 'ws', top: lay(0xf0a070) });
    slab(m, ix, 7, 9.4, 13.4, 6, 6, { open: 'es', top: lay(0xf0a070) });
    flight(m, [ix, 6, Z], [-ix, 8, Z], W, step);
    flight(m, [X, 0, -4], [X, 6, 7], W, step);
    // Round and round: north by the west side, back by the east. It must be under the girt before that crosses, so it stops short and turns back over it.
    let y = 8,
      at: [number, number] = [-X, 5.4];
    const up = 60.4 / 103.6,
      landings: [x: number, z: number, y: number][] = [];
    for (const [x, z] of [[-X, -Z], [X, -Z], [X, Z], [-X, Z], [-X, -Z], [X, -Z], [X, Z], [-X, Z]]) {
      const to: [number, number] = x === Math.sign(at[0]) * X && Math.abs(at[0]) > 6 ? [x, Math.sign(z) * iz] : [Math.sign(x) * ix, z],
        from: P = [at[0], y, at[1]];
      y += y > 68 ? 75 - y : up * (Math.abs(to[0] - at[0]) + Math.abs(to[1] - at[1]));
      flight(m, from, [to[0], y, to[1]], W, step);
      // A banister on the side of the well.
      const along = to[0] === from[0],
        s = along ? [-Math.sign(x) * 1.86, 0] : [0, -Math.sign(z) * 1.86];
      c.railing(m, [[from[0] + s[0], from[1] + 0.2, from[2] + s[1]], [to[0] + s[0], y + 0.1, to[1] + s[1]]], rail);
      // And beside the long ones, who was here before: they go up with you.
      if (along && y > 20 && y < 70) for (const t of [0.34, 0.66]) k.portrait(m, Math.sign(x) * 9.36, mix(from[1], y, t) + 1.7 + t * 0.5, mix(from[2], to[1], t), 1.1 + t * 0.4, (landings.length * 5 + Math.round(t * 9)) % 12, { yaw: (-Math.sign(x) * PI) / 2 });
      corner(x, z, y);
      landings.push([x, z, y]);
      // From this corner on along the next side.
      at = along ? [-Math.sign(x) * -ix, z] : [x, Math.sign(z) * iz];
    }
    const top = lay(0xffe0b8);
    flight(m, [-ix, 75, 7.8], [0, 78, 7.8], 3, { carpet: 1.8, ...step });
    slab(m, 0, 6, 9.4, 9.3, 78, 0.8, { open: 'en', top });
    // Out of the cellar one is between two rails, and they go down with one, towards the pot. The girt beside that is not a way.
    flight(m, [3.3, 78, -1.6], [3.3, 82, -8.4], 3.6, step);
    slab(m, -0.7, -13.4, 4.8, -8.4, 82, 0.8, { open: 'en', top });
    slab(m, 4.8, -13.4, 7.2, -8.6, 82.03, 0.03, { open: 'ewn', hem: false, top });
    c.railing(m, [[6.95, 82, -13], [5.25, 82, -8.7], [5.25, 78.1, -1.9]], { ...rail, gap: 3.4 });
    c.railing(m, [[-0.55, 82, -13.1], [-0.55, 82, -8.6], [1.4, 82, -8.6]], { ...rail, gap: 3.4 });
    c.railing(m, [[1.4, 82, -8.6], [1.4, 78.1, -1.9]], { ...rail, gap: 3.4, solid: false });
    slab(m, 7.2, -13.4, 9.4, -8.4, 82, 0.8, { open: 'wen', top });

    // A landing for each sort of quiet. `side`: against the long wall there; `end`: against the short one. In both x is along it, and z is into the room.
    const side = (i: number, z: number, fn: () => void) => m.at(Math.sign(landings[i][0]) * 9.36, landings[i][2], landings[i][1] + z, (-Math.sign(landings[i][0]) * PI) / 2, fn),
      end = (i: number, x: number, fn: () => void) => m.at(landings[i][0] + x, landings[i][2], Math.sign(landings[i][1]) * 13.36, landings[i][1] > 0 ? PI : 0, fn),
      board = (w: number, h: number, d = 0.14) => m.box(0, h, d / 2, w, 0.16, d, wood);
    // Everybody who ever went up them.
    side(0, 0.2, () => ([[-0.9, 1.4, 1.1, 0], [0.72, 1.9, 1.5, 3], [-0.8, 3.1, 0.9, 7], [0.6, 4.2, 1, 5]] as const).forEach(([x, h, w, who]) => k.portrait(m, x, h, 0.06, w, who)));
    end(0, -0.4, () => ([[-0.5, 1.5, 1.3, 9], [0.9, 1.7, 1, 2], [0.1, 3.4, 1.2, 11]] as const).forEach(([x, h, w, who]) => k.portrait(m, x, h, 0.06, w, who)));
    // The pots: scoured, and hung up by size.
    end(1, 0.1, () => {
      board(3.2, 3.1);
      for (const [x, s] of [[-1.25, 0.32], [-0.5, 0.42], [0.45, 0.54]] as const) {
        tube(m, [[x, 2.9 - s * 2.4, 0.08], [x, 2.9 - s * 2.4, 0.34]], s, copper, { n: 12 });
        m.bar([x, 2.9 - s * 1.4, 0.16], [x, 3.12, 0.16], 0.05, deco(copper), 5);
      }
      m.lathe(-0.9, 0, 0.9, [[0, 0.5], [0.1, 0.62], [0.85, 0.62], [0.9, 0.68], [0.96, 0.6], [1.12, 0.12], [1.26, 0.12], [1.28, 0]], 12, copper);
      m.lathe(0.35, 0, 0.7, [[0, 0.32], [0.5, 0.4], [0.54, 0.44], [0.56, 0]], 10, { ...copper, tint: 0xb8c0c4 });
    });
    // The wellingtons: they stand in pairs, on paper, and one pair is not very big.
    const boot = (x: number, z: number, s: number, yaw: number, tint: number) =>
      m.at(x, 0, z, yaw, () => {
        const rubber: Coat = { tex: 'plain', tint, solid: 'cloth', foot: 0, cell: 3 };
        m.lathe(0, 0, 0, [[0, 0.2 * s], [0.16 * s, 0.22 * s], [0.5 * s, 0.18 * s], [1.15 * s, 0.25 * s], [1.2 * s, 0.27 * s], [1.21 * s, 0.2 * s], [1 * s, 0]], 8, rubber);
        tube(m, [[0, 0.17 * s, 0], [0, 0.17 * s, 0.3 * s], [0, 0.13 * s, 0.52 * s]], 0.17 * s, rubber, { n: 7 });
        m.box(0, 0.004, 0.16 * s, 0.42 * s, 0.06 * s, 0.86 * s, thread(0x3c2c28, 0));
      });
    side(2, 0, () => {
      m.box(0, 0, 0.8, 3.4, 0.02, 1.4, deco({ tex: 'plain', tint: 0xfff0d8 }), 'b');
      ([[-1.3, 1, 0x4c7848], [-0.35, 1.1, 0x34506c], [0.6, 0.9, 0x4c7848], [1.35, 0.5, 0xd84830]] as const).forEach(([x, s, tint], i) => (boot(x - 0.24 * s, 0.6, s, 0.1, tint), boot(x + 0.24 * s, 0.64 + (i % 2) * 0.1, s, -0.12, tint)));
    });
    end(2, 0.5, () => {
      m.lathe(0, 0, 0.7, [[0, 0.3], [1, 0.36], [1.04, 0.4], [1.06, 0.3], [0.9, 0]], 9, copper);
      for (const [x, tint] of [[-0.1, 0x34506c], [0.14, 0xa83c34]] as const) (m.bar([x, 0.5, 0.7], [x * 2.6, 1.7, 0.6], 0.09, thread(tint, 0), 6, 0.05), m.bar([x * 2.6, 1.7, 0.6], [x * 3, 2, 0.58], 0.03, deco(wood), 5));
    });
    // The coats, with their backs to one.
    end(3, -0.1, () => {
      board(3.4, 3.2);
      ([[-1.2, 2.2, 0x5c6c4c], [-0.2, 2.5, 0xa85c3c], [0.7, 1.9, 0x3c5070], [1.35, 1.2, 0xe0b04c]] as const).forEach(([x, h, tint]) => {
        const at2 = (u: number, v: number): P => [x + u * mix(0.24, 0.52, v), 3.16 - v * h, 0.12 + (Math.abs(u) < 0.9 ? 0.34 : 0) * (0.5 + v / 2)],
          us = [-1, -0.45, 0, 0.45, 1];
        for (let i = 1; i < 5; i++) for (const [a, b] of [[0, 0.12], [0.12, 1]]) facing(m, [at2(us[i - 1], a), at2(us[i], a), at2(us[i], b), at2(us[i - 1], b)], [x, 2, 9], deco({ tex: 'felt', tint: i % 2 ? tint : hueOf(tint, 0.8), double: true, cell: 2 }));
      });
      for (const x of [-1.2, 0.7]) m.lathe(x, 3.36, 0.24, [[0, 0.36], [0.05, 0.36], [0.06, 0.22], [0.3, 0.2], [0.34, 0]], 9, deco({ tex: 'felt', tint: x < 0 ? 0x4c3c34 : 0x8c4c38 }));
    });
    // What was put up last summer, and the one before. The light comes through it.
    side(4, 0.1, () => {
      for (const h of [1.1, 2.2, 3.3]) board(3.2, h, 0.6);
      for (const h of [1.1, 2.2, 3.3]) for (const s of [-1, 1]) m.bar([s * 1.4, h - 0.5, 0.04], [s * 1.4, h, 0.5], 0.05, wood, 4);
      for (let i = 0; i < 12; i++) {
        const [h, x] = [1.26 + (i % 3) * 1.1, -1.3 + Math.floor(i / 3) * 0.62 + q() * 0.12];
        m.lathe(x, h, 0.34, [[0, 0.2], [0.42, 0.22], [0.5, 0.15]], 7, deco({ tex: 'plain', tint: [0xff9c3c, 0xb03058, 0xffc850, 0x90a83c, 0xe85c34][i % 5], glow: 0.42 }), false);
        m.lathe(x, h + 0.5, 0.34, [[0, 0.19], [0.1, 0.19], [0.11, 0]], 7, deco({ tex: 'plain', tint: i % 2 ? 0xfff0dc : 0xd86048 }));
      }
    });
    // Bells, one for each room upstairs, and every tongue tied up in wool.
    end(5, 0.1, () => {
      board(3.4, 3.7);
      for (let i = 0; i < 6; i++) {
        const [x, s] = [-1.35 + i * 0.54, 0.2 + (i % 3) * 0.035];
        tube(m, [[x, 3.7, 0.1], [x, 3.62, 0.34], [x, 3.4, 0.36]], 0.03, gold, { n: 4 });
        m.lathe(x, 3.4 - s * 2, 0.36, [[0, s], [s * 0.4, s * 0.8], [s * 1.5, s * 0.5], [s * 2, 0.02]], 8, deco({ tex: 'plain', tint: 0xf0b850, glow: 0.08 }), false);
        m.lathe(x, 3.4 - s * 2.9, 0.36, [[0, 0.03], [s * 0.5, s * 0.6], [s * 1.1, s * 0.2]], 6, thread(0xfff0dc, 0.1), false);
      }
    });
    // Somebody's chair, somebody's page.
    side(6, 0.2, () => {
      const plush: Coat = { tex: 'velvet', tint: 0xf0785c, solid: 'cloth', foot: 0, cell: 3 };
      m.box(0, 0.24, 1, 1.5, 0.5, 1.3, plush, 'b');
      m.box(0, 0.74, 0.42, 1.5, 1.3, 0.32, plush, 'b');
      tube(m, [[-0.71, 2.02, 0.42], [0.71, 2.02, 0.42]], 0.2, plush, { n: 8 });
      for (const s of [-1, 1]) (m.box(s * 0.78, 0.22, 1, 0.24, 0.86, 1.34, plush, 'b'), tube(m, [[s * 0.76, 1.1, 0.34], [s * 0.76, 1.1, 1.68]], 0.17, plush, { n: 7 }));
      for (const [x, z] of [[-0.7, 0.45], [0.7, 0.45], [-0.7, 1.55], [0.7, 1.55]]) m.bar([x, 0, z], [x, 0.26, z], 0.07, wood, 5);
      m.quad([-0.3, 0.78, 1.3], [0, 0.76, 1.3], [0, 0.76, 0.9], [-0.3, 0.78, 0.9], thread(0xfff4e0, 0.2));
      m.quad([0, 0.76, 1.3], [0.3, 0.8, 1.3], [0.3, 0.8, 0.9], [0, 0.76, 0.9], thread(0xfff4e0, 0.2));
    });
    c.lamp(m, r, landings[6][0] - 0.6, landings[6][2], 12.8, { kind: 'post', h: 3, yaw: PI - 0.6, color: 0xffd090, reach: 9, power: 1.8, size: 1.3, tint: 0xa06c48 });
    // A clock that was asked to stop.
    side(7, 0.4, () => {
      m.box(0, 0, 0.4, 1.3, 0.5, 0.8, wood, 'b');
      m.box(0, 0.5, 0.38, 0.9, 2, 0.6, { ...wood, tint: 0xd89c6c }, 'b');
      m.box(0, 2.5, 0.4, 1.3, 1.3, 0.8, wood, 'b');
      facing(m, [[-0.75, 3.8, 0.4], [0.75, 3.8, 0.4], [0, 4.3, 0.4], [0, 4.3, 0.4]], [0, 4, 9], { ...wood, double: true });
      m.poly(Array.from({ length: 14 }, (_, e): P => [Math.sin(-(e / 14) * tau) * 0.5, 3.15 + Math.cos((e / 14) * tau) * 0.5, 0.82]), thread(0xfff0d8, 0.25));
      for (const [a, l] of [[0.2, 0.3], [-0.9, 0.4]]) m.bar([0, 3.15, 0.85], [Math.sin(a) * l, 3.15 + Math.cos(a) * l, 0.85], 0.025, thread(0x3c2c28, 0), 4);
      m.box(0, 0.8, 0.69, 0.5, 1.3, 0.02, thread(0x5c3424, 0));
      m.lathe(0, 0.95, 0.72, [[0, 0], [0.18, 0.18], [0.36, 0]], 8, gold, false);
    });
    // And at the top of all of it, soup. The lid is a little to one side.
    const [sx, sy, sz] = SOUP;
    m.lathe(sx, 78, sz, [[0, 0.5], [0.1, 0.46], [0.16, 0.14], [0.8, 0.12], [0.86, 0.5]], 9, wood, false);
    m.lathe(sx, 78.86, sz, [[-0.34, 1.16], [0, 1.02], [0.05, 1], [0.06, 0]], 14, { tex: 'plain', tint: 0xf0d4ac, solid: 'cloth', foot: 0, cell: 3 }, false);
    m.lathe(sx, 78.92, sz, [[0, 0.26], [0.08, 0.2], [0.18, 0.42], [0.42, 0.52], [0.6, 0.46], [0.64, 0.5]], 12, deco({ tex: 'plain', tint: 0x9cc0c0, glow: 0.06 }), false);
    m.poly(Array.from({ length: 12 }, (_, e): P => [sx + Math.cos((e / 12) * tau) * 0.46, 79.5, sz - Math.sin((e / 12) * tau) * 0.46]), thread(0xff9c40, 0.5));
    m.bar([sx + 0.1, 79.4, sz], [sx + 0.6, sy + 0.2, sz - 0.3], 0.035, deco({ ...k.gilt, uv: 0.4 }), 5);
    m.at(sx - 0.7, 78.94, sz + 0.5, 0.4, () => (m.lathe(0, 0, 0, [[0, 0.1], [0.04, 0.12], [0.16, 0.26]], 9, thread(0xfff0dc, 0.1), false), m.poly(Array.from({ length: 9 }, (_, e): P => [Math.cos((e / 9) * tau) * 0.22, 0.12, -Math.sin((e / 9) * tau) * 0.22]), thread(0xff9c40, 0.4))));
    m.lamp(sx, 80.6, sz - 0.4, 0xffc070, 12, 1.9);
    r.halo(sx, 79.7, sz, 0xffb868, 2.6, 0.5, 0.08);

    // Down the middle, on one cord from a joist, a paper lantern to every landing.
    const [lx, lz] = [-1.6, 1.6];
    m.box(0, 71, lz, 18.8, 0.5, 0.5, wood, 'ew');
    m.bar([lx, 71.1, lz], [lx, 9.6, lz], 0.05, gold, 5);
    for (let i = 0; i < 7; i++) {
      const ly = 9 + i * 9.4,
        big = 1.25 - i * 0.05,
        rows: [number, number][] = [[-0.95, 0.2], [-0.72, 0.62], [-0.3, 0.96], [0, 1.04], [0.3, 0.96], [0.72, 0.62], [0.95, 0.2]].map(([h, w]) => [h * big, w * big]);
      m.lathe(lx, ly, lz, rows, 10, { tex: 'plain', tint: i % 2 ? 0xffc078 : 0xffa060, glow: 0.66, solid: 'cloth', foot: 0, cell: 99 }, false);
      for (const [h, w] of [rows[1], rows[3], rows[5]]) m.lathe(lx, ly + h - 0.03, lz, [[0, w], [0.03, w + 0.035], [0.06, w]], 10, thread(0xb85c34), false);
      for (const [h, w] of [rows[0], rows[6]]) m.lathe(lx, ly + h - 0.06, lz, [[0, w], [0.01, w + 0.06], [0.12, w + 0.06], [0.13, 0]], 8, deco(wood));
      k.tassel(m, lx, ly - 0.95 * big, lz, 0.9);
      m.lamp(lx, ly, lz, 0xffb878, 20, 4.2);
      r.halo(lx, ly, lz, 0xffb068, 5, 0.42, 0.05);
    }
    m.lamp(2, 85, -9, 0xffd8a8, 13, 2.2);
    m.lamp(-3, 79, 3, 0xffc890, 15, 1.6);

    // At the very bottom, what has been dropped and wasn't worth going back down for.
    for (const [x, z, s, yaw, tint] of [[-2.6, -5.4, 1.1, 0.6, 0x4c7848], [3, -8.2, 0.9, 2.2, 0xa83c34]] as const) boot(x, z, s, yaw, tint);
    for (const [x, z, s, tint] of [[-4.6, 1.4, 0.7, 0xffc04c], [-3.4, 2.6, 0.45, 0x6c98d0]]) m.lathe(x, 0, z, [[0, s * 0.3], [s * 0.3, s * 0.86], [s, s], [s * 1.7, s * 0.86], [s * 2, 0]], 9, { tex: 'felt', tint, solid: 'cloth', foot: 0, cell: 3 });
    m.lathe(1.2, 0, -3.4, [[0, 0.5], [0.1, 0.62], [0.6, 0.62], [0.66, 0.68], [0.68, 0.56], [0.1, 0]], 12, copper);
    m.lamp(0, 3, -4, 0xff9c60, 14, 1.6);
    r.mark('spawn.ro-cellar', 4.9, 82.05, -11.4, -0.28);
    r.mark('spawn.ro-9', -8, 8.02, 8.3, PI / 2 + 0.24);
    r.mark('spawn.ro-10', 7.3, 6.02, 10.2, -PI / 2 - 0.62);
  },
};
/** The same dye, further in. */
const hueOf = (tint: number, s: number) => (Math.round(((tint >> 16) & 255) * s) << 16) | (Math.round(((tint >> 8) & 255) * s) << 8) | Math.round((tint & 255) * s);
