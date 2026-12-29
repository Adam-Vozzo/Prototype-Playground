/** The heart of the town: the dry fountain, Oakum's stove-house, the stall, the promenade with its bells. */
import * as T from 'three';
import type { Coat, P } from '../mason';
import { half } from './hull';
import { cell, cut } from './paint';
import { oak, tint, trim, type Kit } from './kit';

export function square(k: Kit) {
  fountain(k);
  stoveHouse(k);
  stall(k);
  promenade(k);
  bellPull(k);
  k.lampPost(-4.9, 0.05, 6.4, 2.4, { power: 1.3 });
  k.lampPost(6.3, 0.05, -6.9, -0.7, { power: 1.25 });
  k.lampPost(-1.2, 0.05, -10, 0.9, { power: 1.45 });
  k.lampPost(10.2, 0.05, -21.8, -1.3, { power: 1.2 });
  // Hob's own, cut down to where he likes to read.
  k.lampPost(9.1, 0.05, -26, -Math.PI / 2 - 0.2, { h: 2.1, radius: 7, power: 1.7 });
  // Off the walking line, and taller for it, so that it still frames the square from the street.
  k.lampPost(-0.9, 0.05, 11.6, 1.2, { h: 4.2, radius: 9, power: 1.2 });
}

/** The bobbin the shuttle was carrying when it stopped, stood on end in a basin. It used to run with water. */
export const BOBBIN = 5.5;
function fountain(k: Kit) {
  const { m } = k,
    stone: Coat = { tex: 'stone', tint: 0xa8977a, foot: 0.4, cell: 1.4 },
    n = 8,
    p = (r: number, i: number): [number, number] => [Math.sin(((i + 0.5) / n) * 2 * Math.PI) * r, Math.cos(((i + 0.5) / n) * 2 * Math.PI) * r];
  // Basin wall, coping and the dry floor.
  for (let i = 0; i < n; i++) {
    const [ax, az] = p(3.3, i),
      [bx, bz] = p(3.3, i + 1),
      [cx, cz] = p(2.85, i),
      [dx, dz] = p(2.85, i + 1);
    // The step it stands on, as far in as one sees of it.
    const [qx, qz] = p(4.1, i),
      [rx, rz] = p(4.1, i + 1),
      step: Coat = { ...stone, tex: 'slab', tint: tint.pale };
    m.quad([qx, 0, qz], [rx, 0, rz], [rx, 0.2, rz], [qx, 0.2, qz], step);
    m.quad([qx, 0.2, qz], [rx, 0.2, rz], [bx, 0.2, bz], [ax, 0.2, az], step);
    m.quad([ax, 0.2, az], [bx, 0.2, bz], [bx, 0.78, bz], [ax, 0.78, az], stone);
    m.quad([dx, 0.24, dz], [cx, 0.24, cz], [cx, 0.78, cz], [dx, 0.78, dz], { ...stone, foot: 0.7 });
    const [ex, ez] = p(3.42, i),
      [fx, fz] = p(3.42, i + 1),
      [gx, gz] = p(2.76, i),
      [hx, hz] = p(2.76, i + 1),
      cope: Coat = { tex: 'slab', tint: 0xd8c4a4, solid: 'stone', cell: 2 };
    m.quad([ex, 0.92, ez], [fx, 0.92, fz], [hx, 0.92, hz], [gx, 0.92, gz], cope);
    m.quad([ex, 0.78, ez], [fx, 0.78, fz], [fx, 0.92, fz], [ex, 0.92, ez], cope);
    m.quad([hx, 0.78, hz], [gx, 0.78, gz], [gx, 0.92, gz], [hx, 0.92, hz], cope);
  }
  m.poly(Array.from({ length: n }, (_, i): P => [
    p(2.86, i)[0], 0.24, p(2.86, i)[1]
  ]), { tex: 'sv-wash', tint: 0x7a6c54, cell: 1.4 });
  for (let i = 0; i < 9; i++) {
    const a = k.r() * 6.3,
      r = k.pick(1.9, 2.6);
    k.m.card(
      Math.sin(a) * r, 0.22, Math.cos(a) * r, k.pick(0.5, 0.9), k.pick(0.25, 0.6), a,
      { tex: 'grass', tint: 0x7f8058, sway: true }
    );
  }
  // Coins of the country: buttons, thrown in for luck.
  for (let i = 0; i < 14; i++) {
    const a = k.r() * 6.3,
      r = k.pick(1.85, 2.7);
    m.at(Math.sin(a) * r, 0.262, Math.cos(a) * r, 0, () => m.poly(
      Array.from({ length: 6 }, (_, j): P => [Math.sin(j * 1.047) * 0.075, 0, Math.cos(j * 1.047) * 0.075]),
      { tex: 'iron', tint: [0xc9b387, 0x9a5a44, 0x7f8f82][i % 3], solid: false, cell: 9 }
    ));
  }
  const wood: Coat = { tex: 'plank', tint: 0x9a7a58, solid: 'wood', uv: 2, cell: 1.4 },
    seg = 12;
  m.with(new T.Matrix4().makeRotationFromEuler(new T.Euler(0.03, 0.3, -0.045)), () => {
    m.lathe(0, 0.2, 0, [[0, 1.75], [0.3, 1.82], [0.42, 1.7], [0.7, 1.05]], seg, wood, false);
    m.lathe(
      0, 0.9, 0, [[0, 1.02], [0.25, 1.3], [1.9, 1.42], [3.2, 1.24], [3.9, 1.0]], seg,
      { tex: 'sv-wound', tint: 0x6cc0c4, solid: 'cloth', uv: 1.4, cell: 1.3 }, false
    );
    k.stood(0, 4.75, 0, [[0, 1], [0.24, 1.6], [0.4, 1.78], [0.64, 1.78], [0.75, 1.62]], seg, { ...wood, tint: 0xa88762 });
    m.lathe(
      0, BOBBIN, 0,
      [[0, 0.42], [0.2, 0.5], [0.34, 0.3], [0.9, 0.22], [1.0, 0.36], [1.24, 0.36], [1.36, 0.12], [2.1, 0.05]], 8,
      { tex: 'iron', tint: tint.brass, solid: 'metal', cell: 9 }
    );
    // Spouts, dry. One still drips on certain mornings, according to people who get up.
    for (let i = 0; i < 4; i++) m.at(0, 0, 0, (i * Math.PI) / 2 + 0.4, () => {
      m.bar([0, 1.05, 1.2], [0, 1.12, 1.95], 0.12, { tex: 'verdigris', tint: tint.copper, solid: 'metal', cell: 9 }, 6, 0.17);
      m.quad(
        [-0.07, 0.3, 1.9], [0.07, 0.3, 1.9], [0.05, 1.05, 1.97], [-0.05, 1.05, 1.97],
        { tex: 'verdigris', tint: 0x4f6a5c, solid: false, cell: 9 }
      );
    });
  });
  // Steps up it, pegged in round the west side, with a rope for people who look down. From the top one sees over everybody's roof, all the way round.
  const N = 14,
    tread = (i: number): [number, number] => [((222 + i * 11.6) * Math.PI) / 180, 1.22 + (i * 4.24) / (N - 1)],
    on = (i: number, r: number, up = 0): P => {
      const [a, y] = tread(i);
      return [Math.sin(a) * r, y + up, -Math.cos(a) * r];
    };
  for (let i = 0; i < N; i++) {
    const [x, y, z] = on(i, 1.98);
    m.at(x, y - 0.1, z, Math.PI - tread(i)[0], () => m.box(0, 0, 0, 0.52, 0.1, 1.36, { ...oak, tint: i % 3 ? 0xa08058 : 0x8a6c4a, cell: 9 }));
  }
  k.rail([on(1, 2.58), on(5, 2.58), on(9, 2.58), on(13, 2.58)], 0.9, 'rope');
  for (const [r, h] of [[3.92, 0.3], [3.5, 0.62]]) m.box(Math.sin(3.8) * r, 0, -Math.cos(3.8) * r, 0.9, h, 0.9, { tex: 'slab', tint: tint.pale, foot: 0.3, cell: 9 }, 'b');
  // The loose end of the thread, still going up to wherever it came from.
  k.cord([1.0, 4.1, 0.9], [7.4, 8.6, -12.6], 0.6, 0.045, { tex: 'sv-wound', tint: 0x7fc0ac, uv: 0.6, cell: 9 }, true);
  k.festoon([0.3, 7.2, 0.2], [7.2, 3.5, 3.9], 0.6, 7, 0);
  k.festoon([-0.3, 7.2, 0.2], [-8.55, 5.4, 7.2], 0.7, 7, 0);
  k.festoon([-0.2, 7.2, -0.3], [-9.05, 5.95, -2.4], 0.7, 7, 0);
}

/** Mother Oakum's. The door has been open since before the hinges. */
function stoveHouse(k: Kit) {
  const { m } = k,
    x = 12.2,
    z = 0.6,
    w = 11.2,
    d = 8.4,
    h = 3.9,
    t = 0.35;
  const out: Coat = { tex: 'sv-wash', tint: 0xe2a07c, foot: 0.5, cell: 2.2 },
    inn: Coat = { tex: 'sv-wash', tint: 0xcf9a78, foot: 0.4, cell: 1.8 };
  m.at(x, 0, z, -Math.PI / 2, () => {
    m.at(0, 0, d / 2, 0, () => {
      k.wall(
        w, h, t,
        [{ x: 0, w: 3.5, y: 0, h: 3 }, { x: -3.9, w: 1.6, y: 1.05, h: 1.35 }, { x: 3.9, w: 1.6, y: 1.05, h: 1.35 }],
        out, inn, true
      );
      // Doorway in heavy timber, with a lintel you could cross a river on.
      for (const s of [-1, 1]) {
        k.beam([s * 1.86, 0, 0.06], [s * 1.8, 3, 0.06], 0.34, 0.34, oak);
        k.beam([s * 1.75, 2.1, 0.1], [s * 0.9, 2.95, 0.1], 0.2, 0.2, trim);
      }
      k.beam([-2.4, 3.14, 0.08], [2.4, 3.2, 0.08], 0.36, 0.4, trim);
      m.box(0, 0, 0.45, 3.9, 0.13, 0.9, { tex: 'slab', tint: tint.pale, cell: 2 }, 'b');
      for (const q of [-3.9, 3.9]) {
        m.quad(
          [q - 0.8, 1.05, -0.1], [q + 0.8, 1.05, -0.1], [q + 0.8, 2.4, -0.1], [q - 0.8, 2.4, -0.1],
          { tex: 'sv-town', solid: 'glass', double: true, glow: k.out(q, 1, 0) ? 0.05 : 0.85, cell: 9 }, cell(k.out(q, 1, 0) ? 'dark' : q < 0 ? 'home' : 'shop')
        );
        k.beam([q - 1, 2.48, 0.05], [q + 1, 2.48, 0.05], 0.16, 0.16, trim);
        m.box(q, 0.93, 0.12, 2, 0.12, 0.26, trim, 'nb');
        k.halo(q, 1.7, -0.06, 0xffa24e, 3, 0.35);
        m.box(q, 0.66, 0.3, 1.5, 0.24, 0.3, { ...trim, tint: tint.rust }, 'nb', { tex: 'cloth', double: true, tint: 0x6d6a4a, solid: false });
        m.card(q, 0.88, 0.3, 1.45, 0.45, 0, { tex: 'grass', tint: 0x7d8258, sway: true });
      }
      k.sign(-2.35, 2.95, 'stove', 1.9);
      redSail(k, h);
      k.wallLamp(2.35, 2.75, { radius: 9, power: 1.45 });
      k.tufts([-5.5, 0, 0.12], [-4.9, 0, 0.12], 2, 0.5);
      m.box(4.2, 0, 0.55, 1.5, 0.42, 0.5, { ...oak, tint: tint.board, cell: 9 }, 'b');
      k.boots(3.9, 0.42, 0.55, 0.3);
      k.pot(5, 0, 0.6, 0.5, 0.24);
    });
    m.at(0, 0, -d / 2, Math.PI, () => {
      k.wall(w, h, t, [{ x: 3.4, w: 1.2, y: 1.3, h: 1.2 }, { x: -1.4, w: 1.1, y: 1.15, h: 1.5 }], out, inn, true);
      // The window she looks out of when she looks at the works. It has no glass in it: she likes to hear.
      m.box(-1.4, 1.06, -0.12, 1.4, 0.12, 0.62, trim, 'b');
      k.beam([-2.1, 2.73, 0.05], [-0.7, 2.73, 0.05], 0.16, 0.16, trim);
      k.panel(3.4, 1.3, 1.2, 1.2, 'dark', -0.1, { double: true, glow: 0.3, solid: 'glass' });
      k.pipe(-4.8, 3.7);
      k.tufts([-5.4, 0, 0.1], [5.4, 0, 0.1], 7, 0.45);
      for (let i = 0; i < 3; i++) k.m.lathe(
        1.2 + i * 0.62, 0, 0.4, [[0, 0.24], [0.9, 0.28], [0.95, 0.2]], 7,
        { tex: 'iron', tint: 0xa8623e, solid: 'metal', cell: 9 }
      );
    });
    for (const s of [-1, 1]) m.at((s * w) / 2, 0, 0, (s * Math.PI) / 2, () => {
      k.wall(d, h, t, s > 0 ? [{ x: 0.6, w: 1.1, y: 1.1, h: 1.3 }] : [], out, inn, true);
      if (s > 0) {
        k.panel(0.6, 1.1, 1.1, 1.3, 'reader', -0.1, { double: true, glow: 0.85, solid: 'glass' });
        k.halo(0.6, 1.7, -0.06, 0xffa24e, 2.6, 0.3);
      } else k.wallLamp(-1.5, 2.7, { radius: 7, power: 0.9 });
      k.drip([-3.6, 3.86, 0.05], [2, 3.86, 0.05], 0.8);
      k.m.box(-2.4, 0, 0.4, 1.7, 1, 0.6, { tex: 'plank', tint: 0x6e5a44, solid: 'wood', uv: 1.2, cell: 9 }, 'b');
    });
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.beam(
      [(a * w) / 2, 0, (b * d) / 2], [(a * w) / 2, h - 0.04, (b * d) / 2], 0.34, 0.34, oak
    );
    m.at(
      0, h, 0, 0,
      () => k.roof(
        w, d, { kind: 'hip', rise: 3.3, eave: 0.85, coat: { tex: 'shingle', tint: 0x7a5a48, uv: 3, solid: 'wood' } },
        out
      )
    );
    // Inside of the roof: boards and rafters, so the room goes all the way up.
    const under: Coat = { tex: 'plank', tint: 0x5e4736, solid: false, cell: 2.4 },
      rx = w / 2 - 3.36,
      rz = 0.84,
      W = w / 2 - 0.1,
      D = d / 2 - 0.1,
      top = h + 3.16;
    m.quad([W, h, D], [-W, h, D], [-rx, top, rz], [rx, top, rz], under);
    m.quad([-W, h, -D], [W, h, -D], [rx, top, -rz], [-rx, top, -rz], under);
    m.quad([W, h, -D], [W, h, D], [rx, top, rz], [rx, top, -rz], under);
    m.quad([-W, h, D], [-W, h, -D], [-rx, top, -rz], [-rx, top, rz], under);
    m.quad([-rx, top, -rz], [rx, top, -rz], [rx, top, rz], [-rx, top, rz], under);
    for (const q of [-3.7, 0, 3.7]) {
      k.beam([q, h - 0.1, -D], [q, h - 0.1, D], 0.24, 0.3, oak);
      k.beam([q, h, 0], [q, h + (Math.abs(q) > 1 ? 2 : 3), 0], 0.16, 0.16, trim);
    }
    // Floor: flags with rugs over the cold ones.
    m.quad(
      [-w / 2 + 0.3, 0.05, d / 2 - 0.3], [w / 2 - 0.3, 0.05, d / 2 - 0.3], [w / 2 - 0.3, 0.05, -d / 2 + 0.3],
      [-w / 2 + 0.3, 0.05, -d / 2 + 0.3], { tex: 'slab', tint: 0x9a8468, cell: 1.3 }
    );
    const rug = (name: string, a: number, b: number, l: number, q: number, yaw: number) =>
      m.at(
        a, 0.07, b, yaw,
        () => m.quad(
          [-l / 2, 0, q / 2], [l / 2, 0, q / 2], [l / 2, 0, -q / 2], [-l / 2, 0, -q / 2],
          { tex: 'sv-town', solid: 'cloth', double: true, cell: 1.4 }, cell(name)
        )
      );
    rug('rugred', 0.2, 1.9, 2.5, 3.2, Math.PI / 2 + 0.08);
    rug('ruggreen', 3.4, 0.9, 2.2, 2.8, 0.12);
    rug('rugred', -3.5, 1.4, 2, 2.5, -0.2);
    kitchen(k, w, d, h);
  });
  // The kettle on the roof. Its spout points at whoever is late.
  m.at(x + 0.6, 7.1, z + 0.4, 2.75, () => {
    const c: Coat = { tex: 'verdigris', tint: 0xe8905c, solid: 'metal', cell: 1.6 };
    m.lathe(0, 0, 0, [[0, 1.15], [0.2, 1.4], [1.1, 1.62], [1.8, 1.35], [2.15, 0.8], [2.2, 0.62]], 11, c);
    m.lathe(
      0, 2.2, 0, [[0, 0.7], [0.1, 0.72], [0.35, 0.4], [0.42, 0.12], [0.62, 0.16], [0.74, 0.04]], 9,
      { ...c, tint: 0xc87850 }
    );
    m.bar([0, 0.8, 1.3], [0, 1.5, 2.2], 0.3, c, 6, 0.2);
    m.bar([0, 1.5, 2.2], [0, 2.15, 2.5], 0.2, c, 6, 0.24);
    const arc: P[] = [[0, 1.7, 1.1], [0, 2.9, 0.95], [0, 3.35, 0], [0, 2.9, -0.95], [0, 1.7, -1.1]];
    for (let i = 1; i < arc.length; i++) m.bar(arc[i - 1], arc[i], 0.09, { ...c, tint: 0x55776a, solid: false, cell: 9 }, 5);
    m.hold([0, 3.3, -0.4], [0, 3.3, 0.4], 'rail');
    m.box(0, -0.6, 0, 2, 0.74, 2, { tex: 'stone', tint: 0x9a7058, uv: 1.3, foot: 0.4 }, 'b');
  });
}
/** The end of the red line: a sail over the door, laid down the roof and out to two poles. It is the one thing in the square that shouts. */
function redSail(k: Kit, h: number) {
  const { m } = k,
    red: Coat = { tex: 'cloth', double: true, tint: tint.red, solid: 'cloth', glow: 0.4, uv: 2, cell: 1.6 },
    // Down the roof, over the eave, and out: [out, up, half its width]. All of it more than 3.2 m up, or it looks like a step from below.
    run: [number, number, number][] = [[-2.5, h + 2.06, 1.7], [-0.1, h + 0.16, 2.05], [1, h - 0.06, 2.25], [2.6, h - 0.34, 2.55]],
    n = 4,
    p = (j: number, i: number): P => {
      const [z, y, w] = run[j],
        u = (i / n) * 2 - 1;
      return [u * w, y - (1 - u * u) * [0, 0, 0.08, 0.2][j], z + (j === 3 ? -0.22 * (1 - u * u) : 0)];
    };
  for (let j = 1; j < run.length; j++) for (let i = 0; i < n; i++) m.quad(p(j, i), p(j, i + 1), p(j - 1, i + 1), p(j - 1, i), red);
  for (let i = 0; i < n * 2; i++) {
    const at = (t: number): P => {
        const q = Math.min(n - 1, Math.floor(t)),
          [a, b] = [p(3, q), p(3, q + 1)];
        return [a[0] + (b[0] - a[0]) * (t - q), a[1] + (b[1] - a[1]) * (t - q), a[2] + (b[2] - a[2]) * (t - q)];
      },
      [a, b] = [at(i / 2), at((i + 1) / 2)],
      c: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.46, (a[2] + b[2]) / 2 + 0.03];
    m.quad(c, c, b, a, { ...red, solid: false, cell: 9 }, [[0.5, 0], [0.5, 0], [1, 1], [0, 1]]);
  }
  for (const s of [-1, 1]) {
    const [x, y, z] = [s * 2.55, h - 0.34, 2.6];
    m.bar([x - s * 0.12, 0, z - 0.2], [x + s * 0.02, y + 0.35, z + 0.03], 0.085, { ...oak, tint: 0x8a6c50, cell: 9 }, 6, 0.06);
    m.lathe(x - s * 0.12, 0, z - 0.2, [[0, 0.24], [0.16, 0.2], [0.18, 0.1]], 7, { tex: 'slab', tint: tint.pale, solid: 'stone', cell: 9 });
    m.lathe(x + s * 0.02, y + 0.33, z + 0.03, [[0, 0.07], [0.07, 0.12], [0.16, 0.1], [0.22, 0.02]], 6, { tex: 'iron', tint: tint.brass, solid: false, cell: 9 }, false);
  }
}
/** Frame: the stove-house's own, front at +z. Oakum sits at the back, middle. */
function kitchen(k: Kit, w: number, d: number, h: number) {
  const { m } = k,
    back = -d / 2 + 0.35;
  // On the walls it is a stove. Whoever stands before it to talk to her would be a white patch in all of that.
  m.lamp(0.1, 1.0, 0.2, 0xff8a3c, 8, 2.4).on = 0.25;
  // Three small lamps under the ceiling, and one light between them.
  k.light(-0.4, h - 1, 0.9, tint.lamp, 9, 1.05);
  // Where she stands. Not while the water is in: then she is up on the shelf.
  if (!k.out(0, 1, 0)) m.clip(0, 0, -1.2, 1.7, 2, 1.7, 'stone');
  k.lantern(-1.9, h - 0.2, 2.1, { drop: 0.55, power: 0.4, lone: false });
  k.lantern(3.7, h - 0.25, 0.9, { drop: 0.75, power: 0.45, lone: false });
  k.lantern(-3.7, h - 0.25, -0.4, { drop: 0.6, power: 0.4, lone: false });
  // Shelves to the ceiling behind her, and one that holds only bowls.
  for (const [x, y, a, b] of [
    [-3.7, 0, 2.6, 2.9],
    [3, 0, 1.9, 2.1],
  ])
    m.at(x, y, back, 0, () => {
      m.box(0, 0, 0.22, a + 0.16, b + 0.08, 0.44, trim, 'nb');
      k.panel(0, 0.05, a, b, 'shelf', 0.45);
    });
  m.box(0, 3.05, back + 0.22, 3.6, 0.08, 0.44, { ...oak, tint: tint.board });
  for (let i = 0; i < 7; i++) m.lathe(
    -1.5 + i * 0.5, 3.13, back + 0.22, [[0, 0.07], [0.12, 0.17]], 6,
    { tex: 'sv-wash', tint: i === 4 ? 0x7f8f82 : 0xa2694c, solid: false, cell: 9 }, false
  );
  // Bowls that are waiting for somebody.
  k.table(3.6, 0.05, 1, 1.9, 1.1, 0.1);
  k.bench(3.55, 0.05, 1.95, 1.8, Math.PI + 0.1, false);
  k.stool(2.35, 0.05, 0.9);
  k.stool(4.9, 0.05, 0.75);
  for (const [x, z] of [
    [3.1, 1.2],
    [3.7, 0.8],
    [4.2, 1.25],
  ])
    m.lathe(x, 0.85, z, [[0, 0.08], [0.11, 0.17]], 7, { tex: 'sv-wash', tint: 0xb07a58, solid: false, cell: 9 }, false);
  // Kettles on a rail, smallest first, with one missing.
  k.beam([-w / 2 + 0.5, h - 0.75, 2.9], [w / 2 - 0.5, h - 0.75, 2.9], 0.06, 0.06, { tex: 'iron', tint: tint.iron, solid: false });
  for (let i = 0; i < 7; i++) {
    if (i === 4) continue;
    const s = 0.1 + i * 0.02;
    m.at(-4.4 + i * 0.52, h - 0.8 - s * 3.2, 2.9, i, () => {
      m.lathe(
        0, 0, 0, [[0, s * 0.9], [s * 0.8, s * 1.2], [s * 1.6, s * 0.7], [s * 1.8, 0.01]], 7,
        { tex: 'verdigris', tint: i % 2 ? 0xa8785a : 0x6f8a7a, solid: false, cell: 9 }
      );
      m.bar([0, s * 1.6, 0], [0, s * 3.2, 0], 0.012, { tex: 'iron', tint: 0x2a241e, solid: false }, 3);
    });
  }
  // A shelf to sleep on, under the south eave, and its ladder.
  const side = w / 2 - 0.35;
  k.deck(side - 0.75, 2.35, -1.6, 1.5, 4.2);
  k.beam([side - 1.4, 0, 0.4], [side - 1.4, 2.2, 0.4], 0.16, 0.16, oak);
  m.at(
    side - 1.52, 0, -0.4, -Math.PI / 2,
    () => {
      m.quad(
        [-0.35, 0, 0.12], [0.35, 0, 0.12], [0.35, 2.5, 0], [-0.35, 2.5, 0],
        { tex: 'sv-cut', solid: false, double: true, sway: true, cell: 9 }, cut('ladder')
      );
      // Where the rungs are in the picture of it.
      m.hold([0, 0.02, 0.14], [0, 2.5, 0.02], 'pole', { face: [0, 0, 1], first: 0.06, every: 0.254, wide: 0.7 });
    }
  );
  // While the water is in she is up there with the soup, and it is no place for whoever can't find a ladder in the dark: a crate to jump from, beside it.
  if (k.out(0, 1, 0)) k.crate(side - 2.15, 0, -1.65, 1.15);
  m.box(side - 0.72, 2.35, -2.4, 1.2, 0.22, 2, { tex: 'cloth', double: true, tint: 0x5f9c84, solid: 'cloth', uv: 1.4 }, 'b');
  m.box(side - 0.72, 2.57, -3.2, 0.9, 0.15, 0.4, { tex: 'cloth', double: true, tint: 0xd8caa8, solid: false }, 'b');
  // Wood, coal, onions.
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) m.bar(
    [-1.75 - j * 0.3 - i * 0.15, 0.2 + i * 0.26, back + 0.1], [-1.75 - j * 0.3 - i * 0.15, 0.2 + i * 0.26, back + 1],
    0.14, { ...trim, tint: 0x7a5c42, solid: 'wood' }, 6
  );
  k.sack(1.9, 0.05, back + 0.5, 0.6);
  k.barrel(-4.8, 0.05, 3.2, 0.9, 0.34);
  k.washing([-w / 2 + 0.4, h - 0.5, -2], [-1.9, h - 0.4, -3.4], 0.15, ['socks', 'towel', '', 'apron'], false);
  // Quilts hung over the cold wall, one for each winter she has kept.
  m.at(-side - 0.02, 0, 0.6, Math.PI / 2, () => {
    k.beam([-2.6, 3.2, 0.08], [2.4, 3.24, 0.08], 0.07, 0.07);
    for (const [x, l, c] of [
      [-1.75, 2.2, 0xc4553f],
      [0, 1.9, 0x5a9c86],
      [1.55, 2.35, 0xcfa04a],
    ])
      m.quad(
        [x - 0.72, 3.2 - l, 0.1], [x + 0.72, 3.22 - l, 0.1], [x + 0.75, 3.2, 0.12], [x - 0.75, 3.2, 0.12],
        { tex: 'sv-town', tint: c, solid: false, double: true, cell: 1.2 }, cell('ruggreen')
      );
  });
}

/** The Ha'penny Three's stall: goods in front, awning that throws you, somewhere to stand on a box. */
function stall(k: Kit) {
  const { m } = k;
  m.at(10.7, 0, 11.65, -Math.PI / 2, () => {
    const c: Coat = { tex: 'plank', tint: 0x9a7a5c, solid: 'wood', foot: 0.5, cell: 2 };
    m.box(0, 0, 0, 3.6, 3.15, 4.5, c, 'tb');
    m.at(0, 3.15, 0, 0, () => k.roof(3.5, 4.4, { kind: 'flat', rise: 0 }, c));
    m.at(0, 0, 2.25, 0, () => {
      k.panel(0, 0.1, 2.9, 2.35, 'shelf', 0.05, { glow: 0.12 });
      for (const s of [-1, 1]) k.beam([s * 1.55, 0, 0.1], [s * 1.55, 2.6, 0.1], 0.18, 0.18, trim);
      k.awning(0, 3.05, 4, 2.7, 0.75, 0x7f9f94);
      // What its stays stand on: a rail across both posts, longer than the shop is wide.
      k.beam([-2.14, 1.22, 0.1], [2.14, 1.22, 0.1], 0.16, 0.2, trim);
      k.fascia(0, 3.35, 'three', 2.6);
      // Counter with a front of quilt squares; three round holes at three heights to look out of.
      m.box(
        0, 0, 1.5, 2.9, 0.9, 0.7, { tex: 'plank', tint: 0xa88a6c, solid: 'wood', cell: 9, foot: 0.4 }, 'b',
        { ...oak, tint: tint.board }
      );
      m.box(0, 0.05, 0.62, 1.5, 0.35, 0.9, { ...oak, tint: tint.board, cell: 9 }, 'b');
      for (const s of [-1.3, 1.3]) k.beam([s, 0.9, 1.75], [s, 2.35, 1.75], 0.09, 0.09, trim);
      k.strip([-1.3, 2.25, 1.75], [1.3, 2.25, 1.75], 0.12, 'bunting', 0.4, 2);
      for (let i = 0; i < 9; i++) {
        const x = -1.25 + i * 0.31;
        if (i === 4 || i === 5) continue;
        if (i % 3 === 0) m.lathe(
          x, 0.9, 1.5, [[0, 0.08], [0.02, 0.08], [0.03, 0.04], [0.14, 0.05], [0.16, 0.08], [0.18, 0.08]], 6,
          { tex: 'sv-wound', tint: [0x9a5a44, 0x6f8a7a, 0xbda27a][(i / 3) | 0], solid: false, uv: 0.4, cell: 9 }
        );
        else if (i % 3 === 1) k.pot(x, 0.9, 1.5, 0.22, 0.09, i > 4 ? 0x7f8f82 : tint.rust, false);
        else m.lathe(
          x, 0.9, 1.5, [[0, 0.1], [0.05, 0.11], [0.2, 0.05], [0.23, 0.01]], 7,
          { tex: 'verdigris', tint: tint.copper, solid: false, cell: 9 }
        );
      }
      k.lantern(-0.9, 2.55, 1.2, { drop: 0.1, radius: 7, power: 1.75, size: 0.85 });
      k.lantern(1.2, 2.5, 1.3, { drop: 0.15, power: 0.8, lone: false, size: 0.7 });
      k.crate(2.05, 0, 1.4, 0.85);
      k.sack(2.1, 0.68, 1.4, 0.4);
      k.barrel(-2.15, 0, 1.55, 1, 0.38);
      k.crate(-2.2, 0, 0.7, 0.62);
    });
    // The back of it, on the lane to the kitchen. What they sell comes in at the window, and what it comes in is still here.
    m.at(0, 0, -2.25, Math.PI, () => {
      k.window(-0.55, 1.2, 0.95, 1.05, 'lit', { shutters: true, hood: true });
      for (const x of [-1.72, 0.6, 1.72]) k.beam([x, 0, 0.03], [x, 3.1, 0.03], 0.16, 0.1, trim);
      k.beam([-1.72, 2.75, 0.03], [1.72, 2.75, 0.03], 0.14, 0.09, trim);
      k.panel(0.98, 1.25, 0.5, 0.66, 'paper', 0.03);
      k.panel(1.38, 1.62, 0.5, 0.66, 'paper', 0.035);
      k.crate(1.2, 0, 0.5, 0.86, 0.12);
      k.crate(0.4, 0, 0.42, 0.62, -0.2);
      k.sack(-1.25, 0, 0.42, 0.55);
    });
    m.at(-1.8, 0, 0, -Math.PI / 2, () => k.quilt(0.3, 2.6, 1.7, 1.7, 0xa9b8c8));
    k.crate(-0.9, 3.4, -1.2, 0.9);
    // Empties, stacked against next door. It is the easy way onto their roof.
    k.crate(1.5, 3.4, 0.6, 1.3, 0.1);
    k.crate(1.35, 3.4, -0.6, 0.7);
  });
}

/** East rail: five bells that tell you which way the shuttle is pulling. */
export const bells: P[] = [
  [21.3, 1.25, 7.4],
  [21.4, 1.25, 3.6],
  [21.4, 1.25, -0.2],
  [21.4, 1.25, -4],
  [21.4, 1.25, -7.8],
];
function promenade(k: Kit) {
  const { m } = k,
    wood: Coat = { ...oak, tint: 0x7d6a50 };
  bells.forEach(([x, , z], i) => {
    m.box(x, 0, z, 1.2, 0.42, 1.2, { tex: 'slab', tint: tint.pale, foot: 0.3, cell: 9 }, 'b');
    for (const s of [-1, 1]) {
      k.beam([x, 0.3, z + s * 0.62], [x, 2.75, z + s * 0.5], 0.17, 0.17, wood, 'tb');
      k.beam([x + 0.7, 0, z + s * 0.62], [x, 1.7, z + s * 0.56], 0.1, 0.1, trim, 'tb');
    }
    k.beam([x, 2.72, z - 0.85], [x, 2.72, z + 0.85], 0.22, 0.24, wood);
    m.at(x, 0, z, -Math.PI / 2, () => k.panel(0, 0.09, 0.44, 0.3, 'n' + (i + 1), 0.62));
    // A cast saddle under the crosspiece. The empty fourth saddle is the only trace of that bell.
    m.box(x, 2.51, z, 0.29, 0.18, 0.34, { ...trim, solid: false });
  });
  // Number four went over the side in the spring. Its frame has been swept daily since.
  k.bench(19.8, 0, 5.5, 1.8, Math.PI / 2);
  k.bench(19.8, 0, -2.1, 1.8, Math.PI / 2);
  k.lampPost(16.4, 0, 18.3, -Math.PI / 2, { radius: 9, power: 1.4 });
  k.lampPost(16.2, 0, -7.6, 1.2, { radius: 9 });
  k.tufts([half(8) - 0.7, 0, 9], [half(-8) - 0.7, 0, -9], 9, 0.45);
}

/** The bell-pull: a post, a small bell, a rope with a tassel. It is for ringing. */
export const pull: P = [6.5, 0, 6.3];
function bellPull(k: Kit) {
  const { m } = k,
    [x, , z] = pull;
  m.lathe(x, 0, z, [[0, 0.5], [0.3, 0.44], [0.34, 0.3]], 8, { tex: 'slab', tint: tint.pale, cell: 9 });
  m.bar([x, 0.3, z], [x, 3.6, z], 0.13, { ...oak, tint: 0x7d6a50 }, 6, 0.1);
  k.beam([x + 0.2, 3.5, z], [x - 1.05, 3.7, z], 0.13, 0.15, oak);
  k.beam([x, 2.9, z], [x - 0.6, 3.56, z], 0.09, 0.09, trim);
  m.lathe(
    x - 0.9, 3.0, z, [[0, 0.34], [0.08, 0.27], [0.32, 0.2], [0.44, 0.08], [0.6, 0.05]], 8,
    { tex: 'verdigris', tint: tint.copper, solid: false, cell: 9 }, false
  );
  m.at(x, 0, z, -Math.PI / 2, () => k.panel(0, 1.35, 0.5, 0.66, 'paper', 0.14));
}
