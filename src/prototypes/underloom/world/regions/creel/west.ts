import { blueWarp } from './broadcloth';
/** Scenery of the western Creel: the Thread Bridge, the Dowager's Perch, the Run and the Hoist Head. */
import type { Coat, Mason, P } from '../../../areas/mason';
import type { Shapes } from '../../types';
import { ring, tau } from '../../kits/line';
import { beam, chance, clutter, deco, drape, railing, sag, shade, sign, stair, tube, turned } from '../../kits/common';
import { bobbin, hue, nook, pulley, RED, shelf, threads, turnedWood, wood } from '../../kits/creel';
import { bleached, cracks, curvedRunner, day, doorways, drift, DYES, ground, racked, panels, gapped, boards, brace, darker, deck, iron, lampHung, lampOn, post, ringArm, runner, shoe, stack, strap, tie, uprights, walling, warp } from './scaffold';
import { awning, ends, form, lit, litter, scissors, skeins, slung, streamer, stub, trolley, worn } from './dress';
import { CAGE, LANDINGS, REELS, THREADS } from './sites';
import { hem } from './hem';
import { quay, cutEdge } from './landings';
import { checking, gallery, laps, shaft } from './run';
import { bays } from './bays';
import { shaded, tier, train, trodden } from './perch';
import { lash } from './windward';

const W = Math.PI / 2,
  rail = { style: 'wood', tint: 0x9a7e58 } as const;

/** What the hoist is for, painted by somebody who missed it: the town at night, seen from here, with a rope going down to it. Ten metres by six, bottom middle at (x,y,z). */
function town(m: Mason, x: number, y: number, z: number, yaw: number) {
  const c = chance(m, x, y, z, 29),
    [w, h] = [5, 6.2],
    ink = (tint: number, glow = 0.3): Coat => deco({ tex: 'plain', tint, glow }),
    flat = (x0: number, y0: number, x1: number, y1: number, up: number, tint: number, glow?: number) => m.quad([x0, y0, up], [x1, y0, up], [x1, y1, up], [x0, y1, up], ink(tint, glow));
  m.at(x, y, z, yaw, () => {
    m.box(0, -0.16, 0.03, w * 2 + 0.5, h + 0.34, 0.06, deco({ ...wood, foot: 0, tint: 0x5a4238 }), 'n');
    // The sky gets lighter towards the roofs, a brush at a time.
    [0xc8805c, 0x9c6474, 0x6a5684, 0x47508a, 0x334478, 0x283862].forEach((tint, i) => flat(-w, i ? 1.3 + i * 0.82 : 0, w, i === 5 ? h : 2.12 + i * 0.82, 0.08, tint));
    // A thimble, for a moon.
    for (const [x0, x1, y0, y1, tint] of [[2.0, 3.5, 4.1, 4.3, 0xfff0c8], [2.12, 3.38, 4.3, 4.9, 0xfbe2a4], [2.26, 3.24, 4.9, 5.4, 0xfff0c8], [2.5, 3, 5.4, 5.56, 0xfbe2a4]]) flat(x0, y0, x1, y1, 0.1, tint, 0.75);
    for (let i = 0; i < 16; i++) {
      const [u, v] = [(c() * 2 - 1) * (w - 0.3), 3.9 + c() * 2.1],
        s = 0.03 + c() * 0.04;
      if (u < 1.8 || u > 3.7) flat(u - s, v - s, u + s, v + s, 0.1, 0xffe8b8, 0.9);
    }
    // Three streets of it, the nearest the darkest.
    [[0x8a5a74, 1.7, 1.2], [0x5e4468, 0.9, 1.35], [0x33304e, 0, 1.5]].forEach(([tint, low, wide], row) => {
      for (let u = -w; u < w - 0.4; ) {
        const long = Math.min(w - u, wide * (0.7 + c() * 0.6)),
          top = low + 0.9 + c() * 0.9,
          up = 0.12 + row * 0.02,
          mid = u + long * (0.35 + c() * 0.3),
          roof = top + 0.45 + c() * 0.6;
        flat(u, 0, u + long, top, up, tint);
        m.tri([u - 0.02, top, up], [u + long + 0.02, top, up], [mid, roof, up], ink([0xc4684c, 0x8c4a58, 0x4c4468][row]));
        if (row && c() < 0.6) flat(mid + 0.1, top, mid + 0.26, roof + 0.3, up - 0.005, tint);
        for (let k = 0; k < 1 + row; k++) {
          const wx = u + 0.16 + c() * Math.max(0.01, long - 0.5),
            // Behind another street one sees only the top ones.
            wy = row < 2 ? top - 0.36 - c() * 0.15 : low + 0.3 + c() * 0.7;
          if (c() < 0.75) flat(wx, wy, wx + 0.17, wy + 0.24, up + 0.008, [0xffc060, 0xffd890, 0xff9c50][k], 1);
        }
        u += long;
      }
    });
    // The rope, the cage on it, and whoever is in it.
    flat(-2.42, 2.9, -2.38, h, 0.19, 0xf0dcb0, 0.6);
    flat(-2.72, 2.2, -2.08, 2.9, 0.19, 0x2a2438);
    flat(-2.64, 2.28, -2.16, 2.8, 0.2, 0xffc060, 1);
    flat(-2.46, 2.28, -2.34, 2.62, 0.21, 0x2a2438);
    // The frame.
    const bar = deco({ ...wood, foot: 0, tint: 0xe8bc80 });
    for (const s of [-1, 1]) m.box(s * (w + 0.1), -0.2, 0.14, 0.26, h + 0.4, 0.22, bar, 'n');
    for (const v of [-0.22, h]) m.box(0, v, 0.15, w * 2 + 0.6, 0.24, 0.25, bar, 'n');
  });
}

/** The brake at the foot of the long crossing. Its axle sits in the crosshead between
 * the two uprights that take the doorstep. The belt goes back under the last roller. */
function brake(m: Mason) {
  const oak = deco(post), brass = deco({ tex: 'iron', tint: 0xe2ad60, glow: 0.26 }),
    rim = deco({ ...turnedWood, tint: 0xb77b47 }), belt = deco({ tex: 'wound', tint: 0x388887, glow: 0.32 }),
    centre = 15.6, radius = 6.7;
  for (const s of [-1, 1]) {
    const z = s * 7.8;
    m.box(35.02, 0, z, 0.86, 35.9, 1, oak, 'eb');
    for (const h of [4, centre, 29]) m.box(34.94, h - 0.48, z, 1.1, 0.94, 1.17, strap, 'e');
    beam(m, [35, 8, z], [35, centre, 0], 0.72, 0.7, oak);
    beam(m, [35, 29, z], [35, centre, 0], 0.72, 0.7, oak);
    beam(m, [35.3, 4, s * 6.4], [34.9, 4, z], 0.6, 0.5, oak);
  }
  for (const h of [8, centre, 29, 35.5]) m.box(35.04, h - 0.36, 0, 0.75, 0.72, 22.8, oak, 'e');
  const at = (angle: number, r: number, x = 33.72): P => [x, centre + r * Math.cos(angle), r * Math.sin(angle)];
  for (let i = 0; i < 10; i++) beam(m, at(i * tau / 10, 1), at(i * tau / 10, radius), 0.45, 0.55, rim);
  for (const [x, r, size, paint] of [[33.72, radius, 0.66, rim], [33.13, radius, 0.13, brass], [33.72, radius + 0.61, 0.17, belt]] as const)
    tube(m, Array.from({ length: 33 }, (_, i) => at(i * tau / 32, r, x)), size, paint, { n: 7, caps: false });
  for (const [x, r, coat] of [[33.05, 1.55, rim], [32.78, 1.1, brass], [32.45, 0.56, strap]] as const)
    tube(m, [[x, centre, 0], [x + 2, centre, 0]], r, coat, { n: 14 });
  for (const s of [-1, 1]) {
    const z = s * (radius + 0.61);
    tube(m, [[33.72, centre, z], [33.72, 3.1, z], [33.3, 2.6, z], [30.1, 2.6, s * 6.85], [29.2, 3, s * 6.85], [29.2, 3.94, s * 6.85]], 0.17, belt, { n: 6 });
  }
}

const shapes: Shapes = {
  threadbridge(m, r) {
    bleached(m, 0.4);
    doorways(m, r, { skip: ['cr-9'] });
    // The west face of the scaffold, seen from outside for once. Only its north wall and the Perch's are ours; the rest is the hall.
    r.wall('n', { ...walling, cell: 5 }, { reveal: boards });
    r.wall('e', { ...walling, cell: 5 }, { to: 36, reveal: boards });
    for (const x of [-28, -16, -4, 8, 20, 32]) m.box(x, 0, -11.1, 0.8, x === 8 || x === 20 ? 41.7 : 48, 0.7, post, 'ntb');
    for (const y of [4, 16, 28, 40]) m.box(0, y - 0.56, -11.1, 71, 0.5, 0.5, { ...post, cell: 8 }, 'n');
    // Where one comes out: a balcony on two long struts.
    trodden(m, 9, -11.4, 21.8, 7.4, 42, 'n', [[14.4, -11.4], [13.5, -8], [11.4, -2.7], [10, 0], [9, 0]]);
    trodden(m, 6.8, -11.4, 9, -7.35, 42, 'ne', [[14.4, -11.4], [13.5, -8]]);
    beam(m, [7.25, 41.4, -7.6], [8, 38.6, -11.1], 0.28, 0.38, post);
    // Enclose the exposed journal in oak. The end of the roller turns inside the brass collar.
    m.box(7.9, 41.22, -7.2, 2.2, 0.77, 0.34, { ...wood, tint: 0x805444 });
    tube(m, [[8.1, 41.7, -7.12], [8.1, 41.7, -6.88]], 0.245, deco({ tex: 'iron', tint: hue.brass }), { n: 12 });
    for (const x of [7.02, 8.79]) {
      m.box(x, 41.23, -7, 0.17, 0.79, 0.08, deco(strap));
      for (const y of [41.39, 41.86]) tube(m, [[x, y, -6.99], [x, y, -6.92]], 0.052, deco({ tex: 'iron', tint: hue.brass }), { n: 6 });
    }
    for (const x of [10.2, 19.2]) {
      beam(m, [x, 41.6, 6.4], [x, 26, -11], 0.5, 0.6, { ...post, cell: 6 });
      beam(m, [x, 41.6, -2], [x, 33.4, -11], 0.4, 0.5, { ...post, cell: 6 });
    }
    r.mark('spawn.cr-9', 14.3, 42.03, -9.45, -0.66);
    // The tower on the loom's own rail, and the two floors the threads go round.
    for (const [x, h] of [[-27.4, 26.7], [-21.2, 26.7], [-33, 21.4]] as const)
      for (const z of [-9, 7]) {
        const foot = x < -28 ? 12 : 4;
        m.box(x, foot, z, 0.7, h - foot, 0.7, post, 'tb');
        if (x < -28) beam(m, [x, foot + 0.3, z], [-27.4, 4.4, z], 0.5, 0.5, post);
      }
    for (const z of [-9, 7]) (beam(m, [-27.4, 5, z], [-21.2, 20.6, z], 0.3, 0.36, deco(post)), beam(m, [-21.2, 5, z + 0.12], [-27.4, 20.6, z + 0.12], 0.3, 0.36, deco(post)));
    trodden(m, -28, -11.4, -20.6, 8, 27, 'n', [[-20.6, 0], [-25.3, 0], [-26.2, -2.2], [-26.1, -6.8], [-28, -9.4]]);
    trodden(m, -34, -11.4, -20.6, 8, 22, 'n', [[-20.6, 0], [-27, 0.24], [-32.4, 0.7], [-32.6, -4.6], [-31.7, -8]]);
    shelf(m, -30.6, 24.6, -9.4, 3.4, 3, { brackets: 2 });
    bobbin(m, -30.6, 22, -6.4, 1.3, { tint: RED, wide: 0.6 });
    // The rollers they go round stand out from the floors on arms, so that whoever comes up a thread has room to get off it.
    for (const [x, y, s] of [[8.1, 41.9, 1], [-19.8, 27.1, -1], [-19.8, 21.9, -1], [29.2, 4.1, 1]]) {
      tube(m, [[x, y - 0.2, -7], [x, y - 0.2, 7]], 0.16, { ...turnedWood, solid: 'wood' }, { n: 8 });
      for (const z of [-6.7, 6.7]) m.box(x + s * 0.55, y - 0.47, z, 1.3, 0.27, 0.2, post);
      // Each thread is made fast here: four turns round the wood, tucked under themselves, and what was left over hangs down between the wood and the floor.
      REELS.forEach((tint, i) => {
        const z = (i - 4) * THREADS.apart,
          dye = deco({ tex: 'wound', uv: 0.5, tint, glow: 0.3 });
        tube(m, [[x, y - 0.2, z - 0.17], [x, y - 0.2, z + 0.17]], 0.215, dye, { n: 9 });
        const end = 0.55 + ((i * 0.618) % 1) * 0.5;
        tube(m, [[x + s * 0.2, y - 0.2, z + 0.12], [x + s * 0.25, y - 0.2 - end * 0.5, z + 0.15], [x + s * 0.22, y - 0.2 - end, z + 0.11]], 0.045, deco({ tex: 'twist', uv: 0.5, tint, glow: 0.2 }), { n: 5 });
      });
    }
    // The Perch's doorstep.
    brake(m);
    m.lamp(31.6, 13, 0, 0xffc578, 16, 2.6);
    trodden(m, 30, -7, 35.4, 8, 4, 'e', [[30, 0], [32, 0.35], [33.6, 2], [35.4, 2.3]]);
    for (const z of [-6, 7]) brace(m, [30.6, 3.6, z], [35.2, 0.2, z]);
    // A net somebody slung under the lot, tied to the wall and to the rail. From it a rope goes back up to the tower.
    m.quad([-20, 7, 9], [15, 5.6, 9], [15, 6.6, -10.8], [-20, 8, -10.8], { tex: 'net', tint: 0xd8c29c, solid: 'cloth', cell: 6, double: true });
    for (const z of [-10.8, 9]) tube(m, [[-20.4, z < 0 ? 8 : 7, z], [15.4, z < 0 ? 6.6 : 5.6, z]], 0.09, deco({ tex: 'twist', uv: 0.5, tint: threads[2] }), { n: 5 });
    for (const x of [-20, -8, 4, 15]) beam(m, [x, 7 - (x + 20) * 0.04, 9], [x, 0.6, -11], 0.3, 0.4, { ...post, cell: 6 });
    tube(m, [[-19.8, 26, -9.6], [-19.8, 8, -9.6]], 0.07, deco({ tex: 'twist', uv: 0.5, tint: hue.dust }), { n: 5, hold: 'pole' });
    m.box(-20.3, 25.7, -9.6, 1.2, 0.3, 0.4, post);
    lampOn(m, r, 6.6, 45.4, -11.3, 0, { reach: 14, power: 1.2 });
    lampOn(m, r, 35.3, 7.6, -1.4, -W, { reach: 13, power: 1.3 });
    lampOn(m, r, -24, 25, -10.7, 0, { reach: 13, power: 1.2 });
    r.mark('flypath', -30, 33, 0);
    r.mark('flypath', 26, 14, 0);
    r.mark('perch', 20, 44, 0);
    bays(m, r, 'n', -35, 35, 40);
    beam(m, [31, 45, -11.4], [31, 45, 6.1], 0.42, 0.44, post);
    beam(m, [31, 39, -11.4], [31, 45, -5.8], 0.33, 0.34, post);
    skeins(m, [31, 45, -9.4], [31, 45, -3], 4, { long: 2.6, rod: false });
    // The way goes over the edge, and so does the cloth: it was one length, and nobody wanted to be the one to cut it.
    hem(m, r.doors['cr-9']);
    streamer(m, [[9, 42.06, 0], [8.7, 41, 0], [8.5, 39.4, 0.1], [8.3, 37.8, -0.1], [8.4, 36, 0.1]], 1.3, 0x4a3c74, [0, 0, 1], 2, 0.2);
    day(m, r, 16.2, 42, 2.2, 5, { seen: false });
    trolley(m, 18.4, 42, -7.4, 0.5, { load: [DYES[1], DYES[4], DYES[3]] });
    drift(m, [19.9, -10.8], [19.9, 1], 0.4, 42);
    slung(m, 31, 45, 5.6, 37, DYES[3], 'basket');
    // The gate of the bridge: a reel to each thread, over the place where it starts, and the red one over the one that holds.
    const dark: Coat = { ...post, foot: 0 },
      cord = deco({ tex: 'twist', uv: 0.5, tint: hue.dust });
    for (const z of [-7.9, 6.9]) {
      m.box(9.5, 42, z, 0.44, 5.9, 0.44, post, 'b');
      beam(m, [9.5, 45.9, z], [9.5, 47.2, z + (z < 0 ? 1.5 : -1.5)], 0.22, 0.24, deco(dark));
    }
    m.box(9.5, 47.2, -0.5, 0.4, 0.42, 16.2, dark);
    for (let i = 0; i < REELS.length; i++) {
      const z = (i - 4) * 1.5,
        y = 46.1 - Math.abs(i - 4) * 0.1,
        rim = deco({ ...wood, foot: 0, tint: 0xb08860 });
      tube(m, [[9.5, 47.3, z], [9.5, y + 0.36, z]], 0.035, cord, { n: 4, caps: false });
      for (const base of [y - 0.46, y + 0.38]) turned(m, 9.5, base, z, [[0, 0.32], [0.08, 0.32]], 9, rim);
      turned(m, 9.5, y - 0.38, z, [[0, 0.25], [0.76, 0.25]], 9, deco({ tex: 'wound', uv: 0.7, tint: REELS[i], glow: 0.84 }), { caps: false });
    }
    // Across the gap two masts with what the dyers had left over, one on each side of the way she flies, and rags on two lines all the way over: so far it is.
    for (const z of [-9, 7]) {
      m.box(-27.4, 26.9, z, 0.5, 15.4, 0.5, dark, 'b');
      turned(m, -27.4, 42.3, z, [[0, 0.2], [0.2, 0.42], [0.5, 0.42], [0.8, 0.1]], 8, deco({ tint: hue.brass }));
      m.box(-27.4, 40.9, z + (z < 0 ? 2.9 : -2.9), 0.26, 0.26, 6.2, deco(dark));
      const from: P = [9.5, 47.4, z < 0 ? -7.9 : 6.9],
        line = sag(from, [-27.4, 41.6, z], 3.4, 14);
      tube(m, line, 0.05, cord, { n: 3, caps: false });
      for (let i = 1; i < 13; i++) {
        const [x, y, q] = line[i],
          long = 0.9 + ((i * 0.618) % 1) * 1.1,
          slope = (line[i + 1][1] - line[i - 1][1]) / (line[i + 1][0] - line[i - 1][0]);
        // The wind catches both lines and carries the eye west over the edge.
        streamer(m, [[x, y, q], [x - 0.35, y - long * 0.42, q + 0.13], [x - 0.94, y - long * 0.76, q - 0.06], [x - 1.48, y - long, q + 0.2]], 0.88, [0x138d9d, 0xffb02a, 0x24b8b2, 0x8157da][i % 4], [1, slope, 0], 2.2, 0.86);
      }
    }
    for (const [z0, z1, long, tint] of [[-8.5, -6.4, 6.6, 0xe07a34], [-6.2, -4.4, 4.8, 0x6a4cc0], [2.6, 4.4, 5.4, 0x0f9c90], [4.6, 6.5, 7.2, 0xf0b030]] as const)
      drape(m, 3, 5, (u, v) => [-27.2 + Math.sin(u * 5 + v * 4) * 0.2 * (1 - v * 0.8), 40.9 - long * (1 - v), z0 + (z1 - z0) * u], { tex: 'cloth', tint, solid: 'cloth', foot: 0, double: true, cell: 5, glow: 0.5 }, { wide: z1 - z0, high: long });
    // The balcony: who came out here waited, and had something to sit on and a thing or two to put out to dry.
    // What the nine come off: the reel the whole balcony was built to carry. It is nearly down to the wood, all but the red. It stands back in the corner, for
    // what one comes out here to is the valley.
    // Set the trestles across the corner so that the last red winding shows from the wash-house.
    const yaw = 1.02, hx = 18.1, hy = 44.05, hz = 4;
    m.at(hx, hy, hz, yaw, () => {
      const along = (a: number, b: number, radius: number, coat: Coat, caps = false) =>
        tube(m, [[0, 0, a], [0, 0, b]], radius, coat, { n: 20, caps });
      for (const s of [-1, 1]) {
        const z = 1.85 * s;
        along(z - 0.15, z + 0.15, 1.75, { ...wood, foot: 0, tint: 0xa87652, solid: 'wood', cell: 3 }, true);
        along(z - 0.17, z + 0.17, 1.77, deco({ tex: 'beech', tint: 0xf2c282 }));
        for (let i = 0; i < 3; i++) {
          const a = i * Math.PI / 3, x = Math.cos(a) * 1.66, y = Math.sin(a) * 1.66;
          beam(m, [x, y, s * 2.04], [-x, -y, s * 2.04], 0.12, 0.21, deco(wood));
        }
        along(s * 2, s * 2.19, 0.44, deco({ tex: 'iron', tint: hue.brass }), true);
        // One sleeper under both legs of each trestle. The iron dogs on the outside take the thrust.
        const foot = s * 2.38, oak = { ...wood, tint: 0xa87652, solid: false as const };
        m.box(0, -2.05, foot, 3.68, 0.24, 0.58, { ...oak, solid: 'wood', foot: 0 }, 'b');
        m.box(0, -1.81, foot, 3.18, 0.045, 0.38, strap, 'b');
        for (const side of [-1, 1]) {
          beam(m, [side * 1.5, -2.05, foot], [0, 0.2, foot], 0.26, 0.32, dark);
          m.box(side * 1.64, -2.05, foot, 0.22, 0.39, 0.61, strap, 'b');
          tube(m, [[side * 1.64, -1.86, s * 2.67], [side * 1.64, -1.86, s * 2.73]], 0.07, deco({ tex: 'iron', tint: hue.brass }), { n: 6 });
        }
        beam(m, [0, 0, s * 2.38], [-2.1, 1.27, s * 2.38], 0.16, 0.2, deco(dark));
      }
      tube(m, [[-2.1, 1.27, -2.5], [-2.1, 1.27, 2.5]], 0.09, deco({ tex: 'iron', tint: hue.brass }), { n: 8 });
      along(-2.64, 2.64, 0.17, deco({ tex: 'iron', tint: 0x786250 }), true);
      for (const [a, b, radius, tint] of [[-1.7, -0.6, 1.3, RED], [-0.6, 0.7, 1.16, REELS[5]], [0.7, 1.7, 0.98, REELS[6]]])
        along(a, b, radius, { tex: 'wound', uv: 0.6, tint, solid: 'cloth', glow: 0.28 }, true);
    });
    // Three of the nine are still being paid out: off the big reel, over its rail, up through an eye on the beam of the gate, and down on to the small reel of
    // the same colour. All of it goes over people's heads.
    for (const [u, h, i] of [[-1.15, 1.28, 4], [0, 1.14, 5], [1.18, 0.96, 6]]) {
      const x = hx + Math.sin(yaw) * u,
        v = hz + Math.cos(yaw) * u,
        z = (i - 4) * THREADS.apart,
        lead = deco({ tex: 'twist', uv: 0.5, tint: REELS[i], glow: 0.2 }),
        rail: P = [x - 2.1 * Math.cos(yaw), hy + 1.36, v + 2.1 * Math.sin(yaw)],
        eye: P = [9.92, 47.18, z];
      tube(m, [[x, hy + h, v], rail], 0.035, lead, { n: 5, caps: false });
      tube(m, [...sag(rail, eye, 0.35, 6), [9.8, 46.9, z], [9.68, 46.42 - Math.abs(i - 4) * 0.1, z]], 0.035, lead, { n: 5, caps: false });
      m.box(9.79, 47.12, z, 0.22, 0.12, 0.1, strap);
      tube(m, ring(...eye, 0.11, { n: 8 }), 0.032, deco({ tex: 'iron', tint: hue.brass }), { n: 4, caps: false });
    }
    // The tower's west end is somebody's evening: a sheet against the sun, a rail to lean on, a lamp, and the whole valley to look at.
    for (const z of [-7.6, 6.6]) {
      m.box(-33.4, 22, z, 0.26, 4.5, 0.26, dark, 'b');
      beam(m, [-33.4, 26.4, z], [-28, 26.7, z], 0.2, 0.22, deco(dark));
    }
    m.box(-33.42, 26.33, -0.5, 0.16, 0.24, 14.1, deco(dark));
    // It bears, and ends short of the bobbin and the shelf: down by those, and up.
    m.at(-30.7, 26.3, 0.95, W, () => awning(m, -5.55, -2.6, 5.55, 2.6, 0, 0.8, [0xe8d0a0, 0xd8894c, 0xe8d0a0, 0x9a78b8]));
    lash(m);
    for (const y of [22, 27]) runner(m, [[-27.7, 0], [-20.61, 0]], 1.28, 0x367373, y);
    // Its edge hangs down in tongues, no two of one cloth: what one looks out under.
    for (let i = 0; i < 12; i++) {
      const [z, long] = [-6.9 + i * 1.16, 0.9 + ((i * 0.618) % 1) * 0.7];
      m.quad([-33.3, 26.4 - long, z + 0.2], [-33.3, 26.4 - long, z + 0.86], [-33.3, 26.4, z + 1.12], [-33.3, 26.4, z], { tex: 'cloth', tint: [0xd8894c, 0x2f9c90, 0xe8c070, 0x7e66b4][(i * 3) % 4], solid: false, double: true, sway: true, cell: 9, glow: 0.4 }, [[0, 1], [0.3, 1], [0.3, 0], [0, 0]]);
    }
    railing(m, [[-33.7, 22, -4.6], [-33.7, 22, 7.7], [-28.2, 22, 7.7]], rail);
    runner(m, [[-29.6, 1], [-32.8, 0.4]], 1.3, 0x2f7c84, 22);
    stub(m, -33.2, 22, 4.9, 7);
    trolley(m, -30, 22, 6, 1.9, { load: [DYES[5]] });
    lampHung(m, r, -33.2, 26.3, -4.8, 1.2, { reach: 10, power: 1.1 });
    litter(m, -27, 22.02, 5, 1.8, 5);
  },

  dowager(m, r) {
    doorways(m, r, { long: { 'cr-10': 0 } });
    r.floor({ ...boards, tint: 0x796986 });
    for (const s of ['n', 'e', 'w'] as const) r.wall(s, { ...walling, tint: 0x655c7e, cell: 4 }, { reveal: boards });
    // She has the whole of the south to look at, and the sun to see loose ends by.
    gapped(m, r, 's', { ...walling, tint: 0x655c7e, cell: 4 }, -22, 22, 7.6, 28, { planks: 5 });
    r.outlook();
    r.daylight();
    r.ceiling({ ...darker(walling), cell: 6 });
    uprights(m, r, { skip: (x, z) => Math.hypot(x, z) < 15 });
    // The round: the top of the highest rack, boarded over. An octagon, with a gallery all the way about it one jump down.
    const R = 15,
      q = 6.2,
      H = 2.4;
    m.quad([-R, H, q], [R, H, q], [R, H, -q], [-R, H, -q], boards);
    m.quad([-q, H, R], [q, H, R], [R, H, q], [-R, H, q], boards);
    m.quad([-R, H, -q], [R, H, -q], [q, H, -R], [-q, H, -R], boards);
    const rim: [number, number][] = [[-q, R], [q, R], [R, q], [R, -q], [q, -R], [-q, -R], [-R, -q], [-R, q]];
    rim.forEach(([x0, z0], i) => {
      const [x1, z1] = rim[(i + 1) % 8];
      panels(m, 4, () => m.quad([x0, 0, z0], [x1, 0, z1], [x1, H, z1], [x0, H, z0], { tex: 'spools', solid: 'wood', cell: 4 }));
      beam(m, [x0, H - 0.02, z0], [x1, H - 0.02, z1], 0.3, 0.28, { ...wood, tint: 0xe0c698 });
    });
    // One stair up to it from either side; the eastern one between the feet of her rail.
    const steps = 8, rise = H / steps, run = 3.4 / steps;
    for (const [s, z, wide] of [[-1, 0, 5], [1, 4.2, 3.8]]) m.at(s * 18.4, 0, z, s * W, () => stair(m, 0, 0, 0, wide, H, 3.4, { ...wood, cell: 3 }, { step: rise }));
    // Her rail, and what holds the threads up at either end.
    for (const z of [-9, 0, 9]) m.box(16.6, 0, z, 0.6, 12, 0.6, post, 'b');
    tube(m, [[16.6, 12.2, -10.4], [16.6, 12.2, 10.4]], 0.3, { ...turnedWood, solid: 'wood', tint: 0x6e4a34 }, { n: 9 });
    r.mark('dowager.perch', 16.6, 12.5, 0, -W);
    for (let i = 0; i < 8; i++) r.mark('dowager.fly', Math.sin((i * W) / 2) * 11, 11, Math.cos((i * W) / 2) * 11);
    for (const s of [-1, 1]) {
      for (const [y, x0, x1] of [[5.4, -17, 17], [7.4, -17, 17], [9.4, -17, 17]] as const) tube(m, [[x0, y - 0.3, s * 19.4], [x1, y - 0.3, s * 19.4]], 0.22, { ...post, cell: 6 }, { n: 7 });
      for (const x of [-16.6, 16.6]) m.box(x, 0, s * 19.4, 0.6, 10, 0.6, post, 'b');
    }
    for (const [x, y] of [[-13, 5.4], [-11.2, 7.4], [-9.4, 9.4], [-14.6, 9.4], [9.4, 9.4], [11.2, 7.4], [13, 5.4], [8, 7.4], [-8, 7.4]]) {
      r.mark('dowager.thread', x, y, -19.2);
      r.mark('dowager.thread', x, y, 19.2);
    }
    for (const [x, z] of [[0, -11], [9.4, 8], [-9.4, 8]]) {
      r.mark('dowager.shelf', x, 4.4, z);
      r.mark('dowager.cord', x, 26.8, z);
    }
    for (const z of [-11, 8]) tie(m, [-21.4, 27.6, z], [21.4, 27.6, z], 0.7);
    // The red thread: up from the chandelier, over a wheel, down to a cleat where she can reach it.
    for (const x of [-1.6, 1.6]) tie(m, [x, 28.4, -11], [x, 28.4, 8], 0.6);
    pulley(m, 0, 28, 0, 3, { yaw: 0 });
    r.mark('dowager.chandelier', 0, 14, 0);
    r.mark('dowager.chandelier.floor', 0, H, 0);
    r.mark('dowager.red', -1.4, 28, 0);
    r.mark('dowager.red', -16.6, 5, -3.4);
    m.box(-16.6, 0, -3.4, 0.5, 5.6, 0.5, post, 'b');
    m.box(-16.4, 4.7, -3.4, 0.3, 0.2, 1.2, strap);
    // The last lengths of her good cloth. One turns underfoot to the steps, the
    // other is caught up on brass studs along the lip of the round.
    const velvet = 0x089b9a, stripes = [-1, -0.86, -0.75, 0.75, 0.86, 1];
    curvedRunner(m, [[-22, -11.7], [-19.8, -11.7], [-17.1, -10], [-17.5, -7.6], [-19.5, -4], [-20, -1.9], [-19.6, -0.4], [-18.43, 0]], 0, velvet, 1.8, 2.5);
    for (let i = 0; i < steps; i++) {
      const x = -18.43 + run * i, y = (i + 1) * rise + 0.03;
      for (let j = 0; j < 5; j++) {
        const a = stripes[j] * 1.25, b = stripes[j + 1] * 1.25, foot = i ? y - rise : 0.06,
          cloth = deco({ tex: 'cloth', tint: j % 2 ? 0xe8cfa4 : velvet });
        m.quad([x, foot, a], [x, foot, b], [x, y, b], [x, y, a], cloth);
        m.quad([x, y, a], [x, y, b], [x + run, y, b], [x + run, y, a], cloth);
      }
    }
    for (const [x0, z0, x1, z1] of [[-15, -6.2, -6.2, -15], [-6.2, -15, 6.2, -15], [-6.2, 15, -15, 6.2]]) {
      const dx = (x1 - x0) / 12.44, dz = (z1 - z0) / 12.44,
        swag = (u: number, v: number): P => {
          const arc = Math.sin(u * Math.PI) ** 0.7, out = 0.19 + arc * (0.16 + 0.09 * Math.sin(v * 17 + u * 8));
          return [x0 + u * (x1 - x0) + dz * out, H - 0.04 - (0.42 + v) * arc - v * 0.21, z0 + u * (z1 - z0) - dx * out];
        };
      drape(m, 16, 6, swag, { tex: 'cloth', tint: velvet, glow: 0.36, double: true, solid: false, cell: 99 }, { wide: 12, high: 1.6 });
      tube(m, Array.from({ length: 17 }, (_, i) => swag(i / 16, 1)), 0.065, deco({ tex: 'twist', tint: 0xf7c679, glow: 0.54 }), { n: 5 });
      for (const u of [0, 1]) tube(m, [[u ? x1 : x0, H - 0.1, u ? z1 : z0], swag(u, 0.5)], 0.21, deco({ tex: 'brass', tint: hue.brass }), { n: 8 });
    }
    lampOn(m, r, -16.82, 3.9, -3.4, -W, { reach: 13, power: 2.4 });
    m.lamp(-11.6, 3.4, -12.9, 0xffcf86, 11, 2.3);
    r.mark('dowager.floor', 0, H, 0);
    r.mark('dowager.leave', 13, 26, -13);
    r.mark('bed', -19.4, 0, -17.6, W);
    shaded(m, () => {
      stack(m, 0, 0, -20, 40, 7, { deep: 1.2, shelf: 3.2 });
      stack(m, 0, 0, 20, 40, 2, { deep: 1.2, shelf: 3.2, yaw: Math.PI });
      racked(m, r, 'w', -21, 21, 8, 28);
    });
    lampOn(m, r, -21.3, 4.4, -15, W, { reach: 11, power: 1.3 });
    lampOn(m, r, -21.3, 4.4, 13, W, { reach: 11, power: 1.2 });
    lampHung(m, r, -10, 31.4, -8, 6, { reach: 24, power: 1.1, size: 1.4 });
    lampHung(m, r, 11, 31.4, 7, 6, { reach: 24, power: 1.1, size: 1.4 });
    lampOn(m, r, 21.3, 5, 0, -W, { reach: 13, power: 1.1 });
    warp(m, r, -18, 18, 30.6, 30.6, { n: 24 });
    // What says whose it is: her calendar, her blunt ones, somebody to try the cloak on, and the ring she has walked in the boards.
    tier(m, -20, 7);
    tier(m, 20, 2);
    train(m);
    // Under the chandelier the circle of boards gets the footlights from all four sides.
    m.lamp(0, 8.5, 0, 0xffcb87, 17, 3.3);
    for (const x of [-7.2, 7.2]) for (const z of [-7.2, 7.2]) m.lamp(x, 6.4, z, 0xffba7a, 10.6, 2.1);
    ends(m, 21.36, 1.6, 0, -W, 30, 10);
    for (const [z, s, g] of [[-6, 2.6, 0.1], [-1.4, 3.6, 0.22], [3.6, 2, 0.34]]) scissors(m, -21.4, 4.8, z, W, s, g);
    form(m, -18.4, 0, 16.4, 2.4, 0x9a3c38);
    form(m, -15.6, 0, 18, 1.9, 0xb8a27c);
    worn(m, Array.from({ length: 13 }, (_, i): [number, number] => [Math.sin((i / 12) * tau) * 9.6, Math.cos((i / 12) * tau) * 9.6]), H, 1.7);
    litter(m, 13, H, 0, 3.6, 16);
    litter(m, 18.8, 0, 2, 2.4, 14);
  },

  run(m, r) {
    doorways(m, r, { long: { 'cr-12': 0, 'cr-11': 0 } });
    r.floor(ground);
    r.walls({ ...walling, cell: 5 }, { reveal: boards });
    r.ceiling({ ...darker(walling), cell: 6 });
    cracks(m, r, 'n', -9, 13, 19, 56, 8, { power: 0.8 });
    uprights(m, r, { skip: (x) => x < -9 || x > 6 });
    // The floor one comes in on. South of it is the loom's own cross beam; in the corner, a goods shaft of sheet iron.
    const y = 16;
    deck(m, -13.4, -13.4, 6, 10, y, { open: 'nws' });
    deck(m, 6, -13.4, 13.4, 5.4, y, { open: 'ne' });
    for (const x of [-10, -2]) tie(m, [x, y - 0.4, -13.4], [x, y - 0.4, 10]);
    const top = 22;
    m.box(6, 0, 7.7, 0.2, top, 4.6, { ...iron, cell: 4 }, 'b');
    // The boards across the cage are the barrier. Between them one can see right down the guides.
    for (const [x, w] of [[6.8, 1.6], [12.4, 2]]) m.box(x, y, 5.4, w, top - y, 0.2, iron, 'b');
    m.box(9.5, y + 3.5, 5.4, 3.8, 2.5, 0.2, iron, 'we');
    for (const x of [7.62, 11.38]) m.box(x, y, 5.7, 0.24, 3.54, 0.7, strap, 'b');
    for (const x of [7.4, 11.6]) m.box(x, 0, 5.94, 0.12, y + 3.5, 0.14, strap, 'b');
    m.box(9.7, 20, 10, 7.4, top - 20, 0.2, { ...iron, cell: 4 }, 'b');
    for (const h of [18.6, top - 0.24]) {
      m.box(6, h, 7.7, 0.34, 0.3, 4.94, strap);
      m.box(9.7, h + 0.02, 5.4, 7.5, 0.3, 0.36, strap);
    }
    ringArm(m, r, [13.3, 27.6, 7.7], [9, 26.5, 7.4]);
    tube(m, [[12.9, 25.6, 7.4], [12.9, 0.3, 7.4]], 0.07, deco({ tex: 'twist', uv: 0.5, tint: hue.dust }), { n: 5, hold: 'pole' });
    blueWarp(m);
    checking(m);
    cutEdge(m);
    r.mark('run', -11, 15.6, -2);
    r.mark('run', -11, 57, -2);
    // A low eye at the foot of the break. A high pedestal drives the returning camera sideways into the wall.
    r.mark('item:catch', -5.6, y + 0.16, -2, W);
    turned(m, -5.6, y, -2, [[0, 0.76], [0.12, 0.7], [0.16, 0.5]], 12, { tex: 'brass', tint: hue.brass, solid: 'metal' });
    gallery(m, r);
    shaft(m, r);
    lampOn(m, r, 13.3, y + 3.8, -5, -W, { reach: 13, power: 1.3 });
    lampOn(m, r, 3, 4, 13.3, Math.PI, { reach: 13, power: 1.2 });
    lampOn(m, r, 13.3, 4, 4, -W, { reach: 12, power: 1.1 });
    stack(m, -4, 0, -11.6, 16, 4, { deep: 1.6 });
    stack(m, 11.6, y, -9.6, 7, 4, { deep: 1.6, yaw: -W, shelf: 3 });
    nook(m, r, -8, 0, 4, 'bobbins', { s: 5 });
    // The top of the sill runs on into the wall; so do the boards over it.
    m.box(0, 20, 13.72, 26.8, 39.3, 0.6, { ...walling, cell: 6 }, 'b');
    warp(m, r, -6, 1, 58.6, 58.6, { n: 10 });
    racked(m, r, 'e', -13, 13, 38, 58);
    racked(m, r, 'n', -9, 13, 0.1, 12);
    worn(m, [[12.7, -1.7], [3, -2], [-5, -2]], y);
    trolley(m, 2.6, y, -10.4, 1.2, { load: [DYES[2], DYES[0]] });
    // Under that floor the finished lengths hang, dyed, to be fetched: the hall below is walked through between them.
    const lengths: [number, number, number, number, number][] = [[-9.4, -5.6, 7.4, 4, 0x2f8c88], [-3.6, -2.2, 6.2, 5.6, 0xd89a48], [1.6, -7.4, 5.4, 6.4, 0x8a5a94], [-7.6, 5.6, 5.8, 5.2, 0xc06a58], [0.2, 4.4, 5, 7.4, 0x4a78a4]];
    for (const [x, z, wide, foot, tint] of lengths) {
      // A drying roller slung under the joists. Pin the last row of cloth
      // to its centre line and let the folds open out below.
      const end = wide / 2 + 0.26;
      tube(m, [[x, y - 1.36, z - end], [x, y - 1.36, z + end]], 0.16, { ...wood, tint: 0xd49961, solid: false }, { n: 8 });
      for (const s of [-1, 1]) m.box(x, y - 1.56, z + s * (end - 0.12), 0.39, 1.32, 0.17, strap, 't');
      drape(m, 14, 9, (u, v) => [x + Math.sin(u * 15 + z + v) * 0.52 * (1 - v), foot + v * (y - 1.36 - foot) + (1 - v) * (0.58 * Math.cos(u * 7) + 1.46 * u), z + (u - 0.5) * wide * (0.75 + 0.25 * v)], { tex: 'cloth', tint, solid: false, double: true, cell: 6, glow: 0.12 }, { wide, high: y - foot });
    }
    lampHung(m, r, 3.4, y - 0.7, 0.4, 7.2, { reach: 15, power: 1.7, size: 1.3 });
    lampHung(m, r, -6.4, y - 0.7, 1.2, 8.4, { reach: 14, power: 1.5, size: 1.3 });
    worn(m, [[10.3, 12], [10, 4], [4, -1], [-6, 0]]);
    drift(m, [-9, -11.5], [4, -11.5], 0.4);
    racked(m, r, 'w', -13, 13, 0.1, 12, 3);
    racked(m, r, 'e', -13, 5, 0.1, 12, 3);
    // The goods shaft has a front: a painted frame, a dial that said where the cage was, and no cage. It went down without anybody and has been boarded up since.
    const brass = deco({ tex: 'brass', tint: hue.brass }),
      paint = (tint: number, glow = 0.12): Coat => deco({ tex: 'beech', tint, foot: 0, cell: 4, glow }),
      flat = (x0: number, y0: number, x1: number, y1: number, z: number, c: Coat) => m.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c);
    m.at(9.5, y, 5.29, Math.PI, () => {
      // The snapped hauling rope still hangs from the lintel.
      for (const s of [-1, 1]) {
        m.box(s * 2.02, 0, 0.09, 0.26, 3.74, 0.18, paint(0x2f8c88), 'n');
      }
      tube(m, [[0.3, 3.5, 0.06], [0.34, 2.4, 0.06], [0.24, 1.75, 0.06]], 0.045, deco({ tex: 'twist', uv: 0.5, tint: 0xc8a878 }), { n: 5 });
      m.box(0, 3.5, 0.1, 4.44, 0.27, 0.24, paint(0x2f8c88), 'n');
      // Boards nailed over it, any that were to hand, a chain, and a notice for those who can't take a hint.
      for (const [y0, y1, w, tint] of [[0.5, 0.36, 0.34, 0xe0b880], [1.16, 1.42, 0.3, 0xb89068], [2.36, 2.2, 0.36, 0xd8a870], [3.02, 3.14, 0.28, 0xc09468]] as const) {
        beam(m, [-2.3, y0, 0.24], [2.3, y1, 0.24], 0.1, w, { ...boards, foot: 0, tint });
        for (const s of [-1, 1]) for (const q of [-0.07, 0.07]) m.box(s * 2.06, (s < 0 ? y0 : y1) + q - 0.03, 0.29, 0.06, 0.06, 0.04, strap, 'n');
      }
      beam(m, [-2.2, 0.2, 0.31], [2.2, 3.3, 0.31], 0.1, 0.32, { ...boards, foot: 0, tint: 0xf0c890 });
      tube(m, sag([-2.02, 2.7, 0.38], [2.02, 2.5, 0.38], 0.9, 8), 0.055, deco({ tex: 'iron', tint: 0xa89890 }), { n: 4 });
      m.box(0.02, 1.42, 0.42, 0.3, 0.32, 0.14, brass, 'n');
      sign(m, -1.05, 1.62, 0.33, 0.9, 0.62, 0, { tex: 'label', tint: 0xf0dcb0 });
      // The dial over it: its hand has let go.
      const n = 14,
        ring = (i: number, q: number): P => [Math.cos((i / n) * Math.PI) * q, 3.86 + Math.sin((i / n) * Math.PI) * q, 0.05];
      for (let i = 0; i < n; i++) {
        m.tri([0, 3.86, 0.05], ring(i, 0.92), ring(i + 1, 0.92), { tint: 0xc8b490, glow: 0.1, solid: false, cell: 99 });
        m.quad(ring(i, 0.92), ring(i, 1.1), ring(i + 1, 1.1), ring(i + 1, 0.92), brass);
        if (i % 2) beam(m, [ring(i, 0.68)[0], ring(i, 0.68)[1], 0.07], [ring(i, 0.86)[0], ring(i, 0.86)[1], 0.07], 0.05, 0.03, deco({ tint: 0x4a3028 }));
      }
      beam(m, [0, 3.88, 0.24], [0.08, 3.3, 0.24], 0.07, 0.04, deco({ tint: 0x8c2f2a }));
    });
    lampOn(m, r, 6.7, y + 4.2, 5.26, Math.PI, { reach: 11, power: 1.4 });
    // Its side: a hatch somebody tends it through, with the lamp on, what went up in chalk, and three notices about not leaning on it.
    lit(m, 5.88, y + 1.1, 6.7, -W, 0xc06a58, { w: 1.5, h: 1.7, reach: 9 });
    m.at(5.88, y, 8.7, -W, () => {
      flat(-0.85, 0.9, 0.85, 3, 0.03, deco({ tex: 'plain', tint: 0x33393c }));
      for (const [x, v, w, h] of [[-0.92, 0.84, 0.1, 2.24], [0.82, 0.84, 0.1, 2.24]]) m.box(x + 0.05, v, 0.05, w, h, 0.08, paint(0xe0c08a), 'n');
      for (const v of [0.82, 2.98]) m.box(0, v, 0.05, 1.9, 0.1, 0.1, paint(0xe0c08a), 'n');
      // Tallies in fives.
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < 3 - (j === 3 ? 1 : 0); k++) {
          const [u, v] = [-0.68 + k * 0.5, 2.5 - j * 0.46],
            chalk = deco({ tint: 0xe8e0cc, glow: 0.3 });
          for (let i = 0; i < 4; i++) flat(u + i * 0.09, v, u + i * 0.09 + 0.025, v + 0.3, 0.045, chalk);
          m.quad([u - 0.04, v + 0.05, 0.05], [u - 0.02, v + 0.02, 0.05], [u + 0.36, v + 0.25, 0.05], [u + 0.34, v + 0.28, 0.05], chalk);
        }
    });
    for (const [z, v, tint] of [[7.72, 1.9, 0xf0dcb0], [7.68, 1.15, 0xe0b8a0], [5.72, 3.2, 0xf0dcb0]] as const) sign(m, 5.86, y + v, z, 0.5, 0.62, -W, { tex: 'label', tint });
    // A stripe round the iron at the height of a cart, so that nobody drives into it.
    for (let i = 0; i < 7; i++) m.at(5.88, y, 5.72 + i * 0.66, -W, () => flat(-0.32, 0.12, 0.32, 0.62, 0.03, deco({ tint: i % 2 ? 0x3c2c30 : 0xd8a03c, glow: 0.1 })));
    // The loom's beam is what everything waiting for the hoist gets thrown over.
    for (const [x, wide, drop, tint, bar] of [[4.1, 2.3, 3.1, 0xc06a58, 0xf0d8a0], [1.3, 1.9, 2.3, 0xe8d0a0, 0x4a78a4], [-1.4, 2.4, 3.3, 0x2f8c88, 0xe8c070], [-5.6, 2.1, 2.7, 0xd89a48, 0x8a4a5c], [-8.4, 2.2, 3.2, 0x7e66b4, 0xe8d0a0]] as const) {
      const hung = (v0: number, v1: number, off: number, c: number) => drape(m, 4, 3, (u, v) => [x + (u - 0.5) * wide * (0.94 + 0.06 * v), 20.06 - drop * (1 - (v0 + (v1 - v0) * v)), 9.82 - off - 0.07 * (1 + Math.sin(u * 9 + x))], { tex: 'cloth', tint: c, solid: false, double: true, cell: 4, glow: 0.4 }, { wide, high: drop * (v1 - v0) });
      if (x === 4.1) laps(m);
      else {
        hung(0, 1, 0, tint);
        for (const v of [0.06, 0.16]) hung(v, v + 0.05, 0.03, bar);
      }
      m.quad([x - wide / 2, 20.04, 9.8], [x + wide / 2, 20.04, 9.8], [x + wide / 2, 20.04, 11], [x - wide / 2, 20.04, 11], deco({ tex: 'cloth', tint, cell: 4 }));
    }
    for (const x of [-3.4, 2.7]) m.box(x, y, 9.94, 0.5, 4.1, 0.16, strap, 's');
    lampOn(m, r, -3.4, y + 2.5, 9.8, Math.PI, { reach: 11, power: 1.3 });
    // And behind it two of the long ones, let down from the top to be looked over.
    for (const [x, wide, from, to, tint] of [[1.8, 3.4, 21.6, 37, 0x4a78a4], [-4.6, 3, 24, 37, 0xd89a48], [9.6, 3.2, 23.4, 37, 0xa85a68]] as const) {
      drape(m, 5, 6, (u, v) => [x + (u - 0.5) * wide, from + (to - from) * v, 13.2 - Math.sin(u * 8 + v * 3) * 0.12], { tex: 'cloth', tint, solid: false, double: true, cell: 6, glow: 0.34 }, { wide, high: to - from });
      m.box(x, 37, 13.3, wide + 0.5, 0.2, 0.24, deco({ ...post, foot: 0 }));
    }
    // What is next in the queue: bolts of cloth on a cart, and the marks of all the other carts.
    worn(m, [[12.4, -2.4], [9.8, 1.6], [9.4, 4.8]], y + 0.012, 2.2);
    worn(m, [[7.4, 4.2], [3.4, 5.6], [-3, 5.4]], y + 0.006, 1.8);
    trolley(m, 0.8, y, 8, 0.2, { load: [DYES[1], DYES[3], DYES[4]] });
    m.hand(-4, y, 8.2, 0, () => {
      for (const [x, v, z, tint] of [[0, 0.2, 0, 0x2f8c88], [0, 0.2, 0.44, 0xc06a58], [0, 0.56, 0.2, 0xe0b04c]] as const) {
        tube(m, [[x - 0.8, v, z], [x + 0.8, v, z]], 0.2, { tex: 'cloth', tint, solid: 'cloth', cell: 3, glow: 0.12 }, { n: 9 });
        for (const s of [-0.84, 0.84]) tube(m, [[x + s - 0.06, v, z], [x + s + 0.06, v, z]], 0.07, deco({ ...wood, foot: 0, tint: 0xe8d0a0 }), { n: 6 });
      }
    });
    litter(m, 7, y + 0.02, 2.6, 2, 5);
    // The long tie of the west racks goes through over everybody's head.
    skeins(m, [9, 57, -11], [9, 57, -2], 5, { long: 3.4, rod: false });
    slung(m, 9, 57, 3.4, 43, DYES[1]);
  },

  hoist(m, r) {
    // The town's side is no door: the whole face is open from its boards up, and the cage comes down through them.
    doorways(m, r, { skip: ['cr-hoist'], long: { 'cr-12': 0 } });
    const { x: cx, z: cz, size, stops } = CAGE,
      lo = stops[0],
      hole = size / 2 + 0.08,
      e_ = 7.38,
      face = { ...walling, cell: 5 };
    // The shaft goes on down to the Thrums, but not for us: boards under the bottom stop.
    for (const s of ['n', 's', 'w'] as const) r.wall(s, face, { from: lo - 1.4, reveal: boards });
    r.ceiling(darker(walling));
    m.box(0, lo - 1.7, 0, 14.8, 0.3, 14.8, { ...boards, cell: 5 }, 'b');
    deck(m, -7.4, -7.4, cx - hole, 7.4, lo, { open: 'nws', joist: false });
    deck(m, cx - hole, -7.4, 7.4, cz - hole, lo, { open: 'nw', joist: false });
    deck(m, cx - hole, cz + hole, 7.4, 7.4, lo, { open: 'sw', joist: false });
    // Carry the upper guide over the entry on a knee, clear of the first arm.
    m.box(-4, lo + 6.4, -4, 0.8, r.h - lo - 6.4, 0.8, post, 'tb');
    m.box(-6.69, lo, -4, 0.8, 6.4, 0.8, post, 'tb');
    shoe(m, -6.69, lo, -4, 0.8);
    beam(m, [-7.3, lo + 6, -4], [-3.43, lo + 6, -4], 0.93, 0.83, post);
    beam(m, [-6.69, lo + 3.2, -4], [-4.22, lo + 5.76, -4], 0.42, 0.52, deco(post));
    quay(m);
    r.outlook();
    // East: boards up to the town's roofs, then bands of nothing with bands of boards between. That side is what one rides down for.
    const e = 7.4;
    r.wall('e', face, { from: lo - 1.4, to: 71, reveal: post });
    // The last light reaches over the cage roof so that from the last
    // ring one can already see out through its open side.
    const head = stops[2] + 4.4;
    const bands: [number, number][] = [[79, 81], [89, 91], [head, r.h - 0.6]];
    for (const [y0, y1] of bands) m.quad([e, y0, 7.4], [e, y0, -7.4], [e, y1, -7.4], [e, y1, 7.4], { ...face, double: true });
    for (const z of [-7.2, -2.6, 3.2, 7.2]) m.box(e, 71, z, 0.36, head - 71, 0.36, post, 'tb');
    // A cargo net in every opening, made fast to the posts: there are roofs under it, and goods fall. A mesh as wide as one is long, so that the town is all there to be seen, and that one stays in is too.
    for (const [y0, y1] of [[71, 79], [81, 89], [91, head]]) for (const [z0, z1] of [[-7.2, -2.6], [-2.6, 3.2], [3.2, 7.2]]) {
      const cord = deco({ tex: 'twist', tint: 0xc8a878, uv: 0.5 }),
        [w, h] = [z1 - z0, y1 - y0],
        mesh = 1.9,
        at = (z: number, y: number): P => [e + 0.1 + 0.4 * Math.sin((z / w) * Math.PI) * Math.sin((y / h) * Math.PI), y0 + y, z0 + z];
      for (const s of [-1, 1]) for (let c = mesh / 2; c < w + h; c += mesh) {
        // z + y = c, or its mirror picture; from edge to edge of the opening.
        const [a, b] = [Math.max(0, c - h), Math.min(w, c)];
        if (b - a > 0.3) tube(m, [0, 0.33, 0.67, 1].map((t) => { const z = a + (b - a) * t; return at(s > 0 ? z : w - z, c - z); }), 0.032, cord, { n: 3, caps: false });
      }
      for (const y of [0.05, h - 0.05]) tube(m, [at(0, y), at(w, y)], 0.055, cord, { n: 4, caps: false });
      m.clip(e, y0, (z0 + z1) / 2, 0.12, h, w, 'cloth');
    }
    // Landings, to and fro, each with an eye over its lip.
    for (const [y, side] of LANDINGS) {
      const wide = stops.includes(y),
        x1 = wide ? 7.4 : 2.6,
        [z0, z1] = side > 0 ? [2.6, 7.4] : [-7.4, -2.6];
      deck(m, -7.4, z0, x1, z1, y, { open: side > 0 ? 'ws' : 'wn' });
      for (const x of [-6.6, x1 - 0.8]) brace(m, [x, y - 0.4, side * 2.9], [x, y - 3.8, side * 7.2]);
      const rx = side > 0 ? -4.6 : -0.6;
      // The long arms come down from high up the wall, so as not to be in the way of a line to the next one.
      ringArm(m, r, [-7.2, y + (side > 0 ? 4.8 : 8), side * 3], [rx, y + 3.8, side * 1.9]);
      lampOn(m, r, -7.3, y + 3, side * 5.4, W, { reach: 11, power: 1.2 });
      if (wide) railing(m, [[-7, y, 2.8], [3.2, y, 2.8]], rail);
    }
    // One comes in from the town at a run, and the cage has no far side. So at that floor there is a rail round it, on a joist from wall to wall.
    const [gx, gz] = [cx - hole - 0.2, cz + hole + 0.14];
    beam(m, [gx, 57.6, -7.4], [gx, 57.6, 7.4], 0.22, 0.3, { ...post, foot: 0 });
    // The quay's own boards, on both sides of the cage.
    deck(m, gx, -4.4, 7.42, cz - hole, stops[1], { open: 'e', joist: false });
    deck(m, gx, gz, 7.42, 5.3, stops[1], { open: 'e', joist: false });
    railing(m, [[7.3, 58, -4.3], [gx, 58, -4.3], [gx, 58, cz - hole]], { ...rail, h: 1.35 });
    railing(m, [[gx, 58, gz], [gx, 58, 5.2], [7.3, 58, 5.2]], { ...rail, h: 1.35 });
    // Behind the cage only a rope, or one would see the town for the first time over a fence.
    tube(m, [[gx, 59.1, cz - hole], [gx, 58.86, cz], [gx, 59.1, gz]], 0.03, deco({ tex: 'twist', uv: 0.5, tint: hue.dust }), { n: 4 });
    m.clip(gx, 58, cz, 0.1, 1.35, hole * 2, 'wood');
    bobbin(m, 5.2, 58, -3.1, 1.5, { tint: threads[0] });
    clutter(m, 5.6, 58, 4.3, 0.2, ['crate', 'jar'], { tint: 0xb8905c, wide: 1.6, n: 3 });
    // A red thread that somebody has let run: up the shaft, over the edge, and away across the quay.
    tube(m, [[gx + 0.3, 40, 2.9], [gx + 0.36, 57.4, 2.9], [gx + 0.4, 58.14, 2.98], [gx + 0.9, 58.06, 3.2], [5.6, 58.05, 2.7], [6.6, 58.05, 3], [8.1, 58.07, 3.3]], 0.05, deco({ tex: 'twist', tint: RED, uv: 0.5 }), { n: 4 });
    // The bell pull. A sheave by each stopping place, clear of the cage.
    const pull = deco({ tex: 'twist', tint: 0xf8cb78, glow: 0.24, uv: 0.5 });
    for (const z of [-2.26, -1.8]) m.bar([cx + 1.42, lo + 0.64, z], [cx + 1.42, 101.7, z], 0.055, pull, 6);
    // No wall at the quay. Put the bearing on a little standard, and
    // the one above it on the jamb of the high light.
    m.box(e - 0.2, 58, -2.03, 0.19, 1.7, 0.25, deco(post), 'b');
    m.box(e - 0.2, 58, -2.03, 0.34, 0.17, 0.51, strap, 'b');
    beam(m, [e, 101.7, -2.6], [e, 101.7, -2.02], 0.22, 0.29, deco(post));
    for (const y of [lo + 0.64, 59.6, 101.7]) {
      const x = cx + 1.42;
      beam(m, [e, y, -2.03], [x - 0.22, y, -2.03], 0.16, 0.16, strap);
      m.bar([x - 0.12, y, -2.03], [x + 0.12, y, -2.03], 0.23, pull, 14);
      for (const s of [-1, 1]) m.bar([x + s * 0.11, y, -2.03], [x + s * 0.16, y, -2.03], 0.31, deco(turnedWood), 14);
      m.bar([x - 0.2, y, -2.03], [x - 0.16, y, -2.03], 0.09, strap, 8);
    }
    // What the cage runs on, and what lets it down.
    for (const x of [cx - 1.1, cx + 1.1]) m.box(x, lo - 1.4, cz - hole - 0.12, 0.16, 104 - lo + 1.4, 0.16, { tex: 'iron', tint: 0x9a8468, solid: 'metal', cell: 8 }, 'tb');
    for (const z of [cz - 1.2, cz + 1.2]) tie(m, [-7.4, 105.4, z], [7.32, 105.4, z], 0.7);
    tube(m, [[cx - 1.3, 106.6, cz], [cx + 1.3, 106.6, cz]], 1.1, { tex: 'wound', tint: threads[2], solid: 'cloth' }, { n: 14 });
    for (const x of [cx - 1.5, cx + 1.5]) {
      tube(m, [[x - 0.1, 106.6, cz], [x + 0.1, 106.6, cz]], 1.6, { ...turnedWood, solid: 'wood' }, { n: 14 });
      m.box(x + (x < cx ? -0.3 : 0.3), 105.3, cz, 0.3, 1.6, 0.6, post);
    }
    pulley(m, -5.6, 106.4, cz, 2.2, { yaw: 0 });
    tube(m, [[cx - 1.4, 107.6, cz], [-5.6, 107.4, cz]], 0.06, deco({ tex: 'twist', tint: hue.dust }), { n: 4 });
    lampHung(m, r, 0, 111.4, 5, 7, { reach: 15, power: 1.4 });
    lampOn(m, r, -3.7, lo + 4.4, -7.3, 0, { reach: 12, power: 1.3 });
    // Where one waits for it: by its gate, under a lamp, with everything else that is going down.
    lampHung(m, r, cx - 3, lo + 8.4, cz, 4.6, { reach: 13, power: 2, size: 1.4 });
    // It hangs from an arm out of the first landing.
    beam(m, [cx - 3, lo + 8.5, 4.6], [cx - 3, lo + 8.5, cz - 0.25], 0.2, 0.22, deco(post));
    beam(m, [cx - 3, lo + 6.9, 2.75], [cx - 3, lo + 8.36, cz + 0.8], 0.14, 0.16, deco(post));
    m.box(cx - 3, lo + 6.6, 2.72, 0.3, 2.06, 0.26, deco(post));
    // One blue length, around the east side of the bearer and across to the cage.
    curvedRunner(m, [[-3.7, -7.97], [-3.7, -7.18], [-2.46, -5.6], [-2.14, -3.8], [-1.58, -1.6], [0.4, 0], [2.18, cz], [cx - hole - 0.16, cz]], lo, 0x344c80, 1.3, 1.6, 'first');
    trolley(m, -0.6, lo, 5, 1.3, { load: [DYES[0], DYES[3], DYES[1]] });
    clutter(m, 3.2, lo, 6, 0.3, ['crate', 'crate', 'basket', 'jar'], { tint: 0xb8905c, wide: 3, n: 6 });
    racked(m, r, 's', -7, -1.8, lo, 38, 2.6);
    racked(m, r, 's', 2.5, 7, lo, 38, 3.6);
    // On the boards it runs past somebody has painted every metre, and a longer line at every fifth, so that one can see how fast it is going.
    for (let y = lo + 1; y < 58; y++) {
      const five = (y - lo) % 5 === 0;
      m.quad([e_, y, five ? -2.6 : 1.4], [e_, y, five ? 3.6 : 2.6], [e_, y + (five ? 0.3 : 0.14), five ? 3.6 : 2.6], [e_, y + (five ? 0.3 : 0.14), five ? -2.6 : 1.4], { tex: 'plain', tint: 0xf0d8a8, solid: false, cell: 9, glow: 0.18 });
    }
    // Whoever looks up sees undersides all the way: old sheets tied up under each, one colour a storey, with the day coming through them.
    LANDINGS.forEach(([y, side], i) => {
      const x1 = stops.includes(y) ? 6.6 : 1.7,
        tint = [0xe0a044, 0xc8604c, 0x8a5a94, 0x4a78a4, 0x2f8c88, 0x7ca464, 0xe0a044][i];
      awning(m, -6.4, side > 0 ? 3 : -7.1, x1, side > 0 ? 7.1 : -3, y - 0.86, 1, [tint, shade(tint, 0.78), 0xf6e2ba]);
    });
    bobbin(m, -5.6, 98, 5.6, 2.2, { tint: threads[0] });
    // The head of it. One waits here longest, so there is something to look at, and a bench to look at it from.
    town(m, 1.2, 98.9, 7.36, Math.PI);
    lampOn(m, r, 1.2, 106.4, 7.2, Math.PI, { reach: 11, power: 1.7 });
    curvedRunner(m, [[5.2, 2.65], [5.2, 3.32], [4.66, 4.55], [2.6, 5.2], [0.2, 5.2], [-4, 5.2]], 98, 0x2f7c78, 1.5);
    m.box(0.2, 98.42, 3.5, 2.8, 0.12, 0.7, { ...wood, tint: 0xe0b888, cell: 9 }, '', boards);
    for (const s of [-1, 1]) m.box(0.2 + s * 1.1, 98, 3.5, 0.16, 0.42, 0.56, post, 'tb');
    bobbin(m, -5.6, lo, 5.4, 2.8, { tint: threads[0], loose: true });
    stack(m, -5.6, 56, 6, 2.4, 3, { yaw: Math.PI, deep: 1.2, shelf: 2.6 });
    racked(m, r, 'w', -7, 7, 30, 110);
    racked(m, r, 'n', -6.86, 6.86, 38, 110);
    // What goes by while one rides: other people's evenings, one every few seconds, and none of them looking.
    for (const [x, y, k] of [[4.4, 36.6, 0], [5.4, 45, 2], [4.2, 53.4, 4], [5.6, 73, 1], [4.4, 84.4, 3], [5.4, 94, 5]]) lit(m, x, y, -7.12, 0, DYES[k]);
    // The long iron comes in under the top landing on that side. Whoever left the basket on it meant to come back.
    slung(m, -5, 87.2, -6.3, 81.5, DYES[2], 'basket');
  },
};
export default shapes;
