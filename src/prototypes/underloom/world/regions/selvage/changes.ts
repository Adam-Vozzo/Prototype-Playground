/**
 * What the town shows for what you have done elsewhere: eight changes, one to a flag, in any order (docs/underloom/world.md §6), and the few
 * things that stand about for the first evening. Only what stands still. What moves is in changes.live.ts.
 */
import { Matrix4 } from 'three';
import { bridgeY, SUMMIT } from '../../../areas/selvage/heights';
import { half } from '../../../areas/selvage/hull';
import { HAND, oak, tint, trim, type Kit } from '../../../areas/selvage/kit';
import { cell, cut } from '../../../areas/selvage/paint';
import type { Coat, P } from '../../../areas/mason';
import type { ShapeKit } from '../../types';

/** How high the wash stands in the town, and where it goes out by. */
export const FLOOD = 0.5;
export const DRAIN: P = [4.6, 0.05, 8.3];
/** Where the crack in the square is, from west to east. */
export const CRACK: [number, number][] = [[-4.1, 5.6], [-3.2, 6.5], [-2.7, 6.3], [-1.6, 7.6], [-0.7, 7.3], [0.2, 8.6], [1.3, 8.4]];
/** Where the boats came to rest: x, z and which way they point. */
export const boats: [number, number, number][] = [[-7.6, 7.4, 0.5], [7.3, -3.2, 2.2], [2.6, 19.6, 1.3], [-13.6, 13.6, -0.3]];

/** Where the street comes in from the oven and the station: what each of the four has given back stands here (homecoming.live.ts). */
export const WOODPILE: P = [-1.4, 1.66, 25.6];
export const EASEL: P = [9.3, 28.6, -0.95];
export const TUB: [number, number] = [6.1, 28.6];
export const SEESAW: [number, number] = [-0.2, 29.6];

const plain: Coat = { ...trim, cell: 9 },
  iron: Coat = { tex: 'iron', tint: tint.iron, solid: false, cell: 9 },
  wool: Coat = { tex: 'cloth', double: true, tint: 0xf0e8d6, solid: false, cell: 9 };

/** Asked before anything is built, because they change how the rest is built. */
export function mood(k: Kit, r: ShapeKit) {
  const wet = r.flag('#treadler') && !r.flag('#drained');
  if (wet) k.drowned = r.plan.at![1] + 3.4;
  if (r.flag('#dyer')) k.dyes = [0xc8452e, 0xe0a52c, 0x2f8f83, 0x7a4f9a, 0x3c6fb0, 0xd87a94, 0x8fae3c];
  return wet;
}

export function changes(k: Kit, r: ShapeKit, wet: boolean) {
  const { m } = k;
  fingerpost(k);
  woolStove(k, r.flag('#carder') && !wet);
  if (!wet) fourCups(k, r.flag('#farthing'));
  telescope(k);
  m.lathe(DRAIN[0], DRAIN[1], DRAIN[2], [[0, 0.62], [0.03, 0.6], [0.03, 0.46]], 9, { ...iron, solid: 'metal' }, false);
  for (let i = -2; i < 3; i++) m.box(DRAIN[0] + i * 0.18, DRAIN[1], DRAIN[2], 0.06, 0.024, 0.9, { ...iron, tint: 0x2a2622 }, 'b');
  green(k, r.flag('#carder') && !wet);
  crack(k, r.flag('#caught'));
  if (r.flag('#caught')) bunting(k);
  if (r.flag('#dyer')) sails(k);
  if (r.flag('#provost')) nest(k);
  if (r.flag('#treadler') && !wet) for (const [x, z, yaw] of boats) m.at(x, 0.3, z, yaw, () => m.with(tip(0.3), () => boat(k)));
  if (!wet) homecoming(k, r);
  if (r.flag('#row')) packed(k);
  bend(k, r.flag('#carder') && !wet, r.flag('#dyer'), r.flag('#row'));
}

/** What stands still of it: an easel with a card, a tub, and the log under a plank. */
function homecoming(k: Kit, r: ShapeKit) {
  const { m } = k,
    wood: Coat = { ...plain, tint: 0xa98058 };
  if (r.flag('#reader'))
    m.at(EASEL[0], 0, EASEL[1], EASEL[2], () => {
      for (const s of [-1, 1]) k.beam([s * 0.62, 0, 0.1], [s * 0.5, 1.5, -0.24], 0.07, 0.07, wood, 'b');
      k.beam([0, 0, -0.75], [0, 1.36, -0.24], 0.07, 0.07, wood, 'b');
      k.beam([-0.74, 0.46, 0.05], [0.74, 0.46, 0.05], 0.08, 0.06, wood);
      const up = (x: number, y: number, out = 0): P => [x, 0.5 + y, 0.05 - y * 0.2 + out];
      m.quad(up(-0.78, 0), up(0.78, 0), up(0.78, 0.84), up(-0.78, 0.84), { tex: 'cloth', double: true, tint: 0xf6e8c6, solid: 'cloth', glow: 0.25, cell: 9 });
      for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) if ((i * 5 + j * 3) % 4) {
        const [x, y] = [-0.62 + i * 0.235, 0.14 + j * 0.24];
        m.quad(up(x, y, 0.02), up(x + 0.1, y, 0.02), up(x + 0.1, y + 0.15, 0.02), up(x, y + 0.15, 0.02), { ...iron, tint: 0x3a2c26 });
      }
    });
  if (r.flag('#dyer')) {
    const [x, z] = TUB,
      dye = 0xf08a34;
    m.lathe(x, 0, z, [[0, 0.6], [0.52, 0.72], [0.54, 0.64], [0.42, 0.62]], 9, { ...wood, solid: 'wood', tint: 0x8a6a50 }, false);
    m.poly(Array.from({ length: 9 }, (_, i): P => [x + Math.sin((i / 9) * 2 * Math.PI) * 0.63, 0.43, z + Math.cos((i / 9) * 2 * Math.PI) * 0.63]), { ...wool, tint: dye, glow: 0.5 });
    // What has been in it already, over the side to drip.
    m.quad([x - 0.7, 0.12, z + 0.3], [x - 0.7, 0.1, z - 0.28], [x - 0.6, 0.56, z - 0.26], [x - 0.6, 0.56, z + 0.28], { ...wool, tint: dye });
  }
  if (r.flag('#treadler')) m.bar([SEESAW[0] - 0.26, 0.14, SEESAW[1]], [SEESAW[0] + 0.26, 0.14, SEESAW[1]], 0.14, { ...wood, solid: 'wood' }, 6);
}

/** Lean over sideways by this much. */
function tip(a: number) {
  return new Matrix4().makeRotationZ(a);
}

/** Five arms on the lamp post in the middle, each pointing at what it says; the lowest and bluest at the trapdoor. No distances: somebody used to keep them up to date, and stopped. */
function fingerpost(k: Kit) {
  const { m } = k;
  for (const [i, [name, yaw]] of ([['toCreel', Math.PI / 2], ['toWorks', 0.12], ['toMoth', Math.PI + 0.1], ['toDowns', -Math.PI / 2 + 0.08], ['toBelow', 0.87]] as const).entries())
    m.at(-0.9, i < 4 ? 2.35 + i * 0.33 : 2.02, 11.6, yaw, () => {
      const c: Coat = { tex: 'sv-town', solid: false, double: true, cell: 9 },
        [w, h, d] = [1.45, 0.3, 0.03],
        uv = cell(name);
      m.quad([0.1, 0, d], [w, 0, d], [w, h, d], [0.1, h, d], c, uv);
      // The same picture from behind, still pointing the right way.
      m.quad([w, 0, -d], [0.1, 0, -d], [0.1, h, -d], [w, h, -d], c, [uv[1], uv[0], uv[3], uv[2]]);
      m.box((w + 0.1) / 2, -0.03, 0, w - 0.1, 0.03, d * 2, plain, '');
      m.box((w + 0.1) / 2, h, 0, w - 0.1, 0.03, d * 2, plain, '');
    });
}

/** Where wool off the Drifts is dried, on the outside of Oakum's back wall: a stove, and five pegs with four things on. */
function woolStove(k: Kit, lit: boolean) {
  const { m } = k;
  m.at(16.4, 0, 0.6, Math.PI / 2, () => {
    m.box(0.1, 0, 0.85, 1.3, 0.12, 1.1, { tex: 'slab', tint: tint.pale, cell: 9 }, 'b');
    m.lathe(0.1, 0.12, 0.85, [[0, 0.4], [0.1, 0.46], [0.8, 0.42], [0.92, 0.28], [0.94, 0.1]], 9, { ...iron, tint: 0x3c3834, solid: 'metal' });
    m.box(0.1, 0.34, 1.27, 0.42, 0.36, 0.05, { ...iron, tint: lit ? 0xffa04a : 0x14110e, glow: lit ? 0.9 : 0 }, 'n');
    m.bar([0.1, 1.04, 0.85], [0.1, 2.9, 0.85], 0.1, { ...iron, tint: 0x3c3834 }, 6);
    m.bar([0.1, 2.85, 0.85], [0.1, 3.1, 1.75], 0.1, { ...iron, tint: 0x3c3834 }, 6);
    if (lit) {
      m.lamp(0.1, 0.7, 1.7, 0xff8a3c, 6, 1.3);
      k.halo(0.1, 0.55, 1.32, 0xff9a4a, 1.6, 0.5);
    }
    k.beam([-4.3, 1.86, 0.06], [-2.35, 1.86, 0.06], 0.16, 0.06, { ...oak, solid: false });
    for (let i = 0; i < 5; i++) {
      const x = -4.1 + i * 0.39;
      m.bar([x, 1.84, 0.08], [x, 1.9, 0.24], 0.022, plain, 4);
      // The middle one is Wray's, and it's empty.
      if (i !== 2 || lit) m.quad([x - 0.15, 1.1 + (i % 2) * 0.16, 0.16], [x + 0.15, 1.08 + (i % 2) * 0.16, 0.18], [x + 0.08, 1.88, 0.2], [x - 0.08, 1.88, 0.2], { ...wool, tint: lit ? 0xf0e8d6 : [0x8a5a44, 0x6f8a7a, 0, 0xb0905a, 0x5f6a84][i] });
      else m.box(x, 2.0, 0.07, 0.3, 0.13, 0.03, { ...plain, tint: 0xd2c09c }, 'n');
    }
  });
}

/** The Three have not lost anybody. They have laid four cups. */
function fourCups(k: Kit, home: boolean) {
  const { m } = k,
    [x, z] = [5.5, 14.7];
  k.table(x, 0, z, 1.1, 0.9, 0.12, 0.62);
  for (let i = 0; i < 4; i++) {
    const at: P = [x - 0.34 + i * 0.22, 0.645, z + (i % 2 ? 0.16 : -0.14)];
    // The fourth is a thimble, and faces the wood. Since it was wanted it has been drunk out of, and knocked over, and nobody minds.
    if (i === 3 && home) m.at(...at, 0.4, () => m.bar([0, 0.06, 0], [0.16, 0.06, 0], 0.06, { tex: 'iron', tint: tint.brass, solid: false, cell: 9 }, 7));
    else m.lathe(...at, [[0, 0.04], [0.11, 0.065]], 7, { tex: i === 3 ? 'iron' : 'sv-wash', tint: i === 3 ? tint.brass : 0xb07a58, solid: false, cell: 9 }, false);
  }
}

/** Quillon's, tied to the rail where the bridge stops, and pointed up the cloth past the Creel. */
function telescope(k: Kit) {
  const { m } = k,
    x = -0.3,
    y = bridgeY(x);
  k.beam([x, y, -15.86], [x, y + 1.2, -15.86], 0.09, 0.09, plain, 'b');
  const brass: Coat = { tex: 'iron', tint: tint.brass, solid: false, cell: 9 };
  m.bar([x, y + 1.16, -15.5], [x, y + 1.5, -16.2], 0.065, brass, 7);
  m.bar([x, y + 1.5, -16.2], [x, y + 1.74, -16.7], 0.09, { ...brass, tint: 0x8a6a40 }, 7);
}

/** The town green: a piece of felt with a rope round it. In spring there was a committee. */
function green(k: Kit, wooled: boolean) {
  const { m } = k,
    [x0, x1, z0, z1] = [-8.7, -1.2, 27.2, 36.4],
    felt: Coat = { tex: 'cloth', double: true, tint: 0x7f9a5c, solid: 'cloth', uv: 3, cell: 2.2 };
  m.quad([x0, 0.035, z1], [x1, 0.035, z1], [x1, 0.035, z0], [x0, 0.035, z0], felt);
  k.tufts([x0 + 0.4, 0.03, z0 + 0.6], [x1 - 2, 0.03, z0 + 0.6], 7, 0.35, 0x86a05e);
  k.tufts([x0 + 0.4, 0.03, z1 - 0.7], [x1 - 0.6, 0.03, z1 - 0.7], 8, 0.35, 0x86a05e);
  const posts: P[] = [[x1, 0, z0 + 3.4], [x1, 0, z1], [x0, 0, z1], [x0, 0, z0], [x1 - 3, 0, z0]];
  posts.forEach((p) => k.beam(p, [p[0], 0.85, p[2]], 0.11, 0.11, plain, 'b'));
  for (let i = 1; i < posts.length; i++) {
    const [a, b] = [posts[i - 1], posts[i]].map(([x, , z]): P => [x, 0.76, z]);
    k.cord(a, b, 0.14, 0.02, { tex: 'rope', tint: tint.rope, cell: 9 });
    // Five Fleeces have been along it.
    if (wooled) k.drip([a[0], 0.72, a[2]], [b[0], 0.72, b[2]], 0.42, 'strands', 0xfff6e2);
  }
  if (!wooled) return;
  for (const [x, z] of [[-9.6, 28.4], [-9.5, 36.6], [-0.4, 35]]) k.sack(x, 0, z, 0.7);
  // And wool on the ship's rail, all down the west side.
  for (const [a, b] of [[28, 24.6], [24, 20.4]]) k.drip([-half(a) + 0.1, 0.98, a], [-half(b) + 0.1, 0.98, b], 0.45, 'strands', 0xfff6e2);
}

/** It runs from the fountain nearly to the stall. Once the stitch is caught, it's shut, with yours in it, and a chair stood on it to be sure. */
function crack(k: Kit, shut: boolean) {
  const { m } = k,
    y = 0.064;
  // Stone doesn't break in straight lines of one width: three breaks to a stretch, the two sides each in their own way, worn brown along the lip
  // and dark only where it is deep, and finer than a hair at both ends.
  const line = CRACK.slice(1).flatMap(([bx, bz], i) => [0, 1, 2].map((j): P => [CRACK[i][0] + ((bx - CRACK[i][0]) * j) / 3, i * 3 + j, CRACK[i][1] + ((bz - CRACK[i][1]) * j) / 3]));
  line.push([CRACK[CRACK.length - 1][0], line.length, CRACK[CRACK.length - 1][1]]);
  const last = line.length - 1,
    rough = (n: number) => ((Math.sin(n * 127.1) * 43758.5) % 1) * 0.5,
    lip = (i: number, s: number, out: number): P => {
      const deep = Math.sin((i / last) * Math.PI),
        wide = shut ? 0.018 * deep : (0.1 + 0.05 * rough(i * 2 + s)) * deep;
      return [line[i][0] + (i % 3 ? 0.09 * rough(i) : 0), y + (out ? 0 : 0.004), line[i][2] + (i % 3 ? 0.12 * rough(i + 40) : 0) + s * (wide + out * deep * (0.05 + 0.05 * rough(i * 3 + s)))];
    },
    band = (a: number, b: number, out: number, coat: Coat) => m.quad(lip(a, 1, out), lip(b, 1, out), lip(b, -1, out), lip(a, -1, out), coat);
  for (let i = 1; i <= last; i++) {
    if (!shut) band(i - 1, i, 1, { ...plain, tint: 0x5c463a, solid: false });
    band(i - 1, i, 0, { ...iron, tint: shut ? 0x4a3c30 : 0x1c1410 });
  }
  // Two of its fingers, and what has come off it.
  if (!shut)
    for (const [i, x, z] of [[4, -0.3, 0.75], [8, 0.55, -0.7], [13, -0.2, 0.6]]) {
      const [a, b] = [lip(i, Math.sign(z), 0), lip(i + 1, Math.sign(z), 0)],
        [c, e]: P[] = [[a[0] + x, y, a[2] + z], [a[0] + (b[0] - a[0]) * 0.35, y, a[2] + (b[2] - a[2]) * 0.35]];
      m.tri(a, ...((z > 0 ? [c, e] : [e, c]) as [P, P]), { ...iron, tint: 0x2a1f18 });
      m.box(a[0] + x * 0.5 + 0.16, 0.05, a[2] + z * 0.4, 0.11, 0.06, 0.08, { ...plain, tint: 0xb09a88, solid: false }, 'b');
    }
  for (let i = 1; i < CRACK.length; i++) {
    const [ax, az] = CRACK[i - 1],
      [bx, bz] = CRACK[i];
    if (!shut) continue;
    const n = 3;
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n,
        [x, z] = [ax + (bx - ax) * t, az + (bz - az) * t],
        s = (i * n + j) % 2 ? 1 : -1;
      m.bar([x - 0.13, y + 0.012, z - 0.17 * s], [x + 0.13, y + 0.012, z + 0.17 * s], 0.026, { tex: 'rope', tint: 0xf0b440, glow: 0.35, solid: false, cell: 9 }, 3);
    }
  }
  if (!shut) return;
  const [x, z] = CRACK[3];
  m.at(x, y, z, 2.4, () => chair(k));
}
function chair(k: Kit) {
  k.m.with(new Matrix4().makeScale(HAND, HAND, HAND), () => seat(k));
}
function seat(k: Kit) {
  const { m } = k;
  m.box(0, 0.42, 0, 0.46, 0.05, 0.46, { ...plain, tint: tint.board, solid: 'wood' }, '');
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.beam([a * 0.19, 0, b * 0.19], [a * 0.19, b < 0 ? 1 : 0.42, b * 0.19], 0.05, 0.05, plain, b < 0 ? 'b' : 'tb');
  m.box(0, 0.78, -0.19, 0.36, 0.16, 0.035, { ...plain, tint: tint.board }, '');
}

/** Down the street and round the square, because something was mended that nobody had thought to mention was broken. */
function bunting(k: Kit) {
  // Every end is on something that stands there: a wall, a gutter, the fountain's lid.
  for (const [a, b] of [
    [[-0.1, 5.2, 15.7], [7.35, 4.35, 14.57]], [[0.8, 5.9, 18.4], [7, 5.5, 19.16]], [[0.94, 5.6, 22.6], [6.95, 5.3, 23.4]], [[0.6, 6, 25.3], [7.2, 5.4, 26]],
  ] as [P, P][]) k.strip(a, b, 0.5, 'bunting', 0.5, 5);
  for (const [a, b] of [
    [[0.26, 7.1, 0.2], [12.3, 3.8, 6.6]], [[-0.4, 7.1, 0.2], [-9.05, 6, -7.6]], [[0, 7.1, -0.4], [5.95, 5.2, -12.6]], [[-0.2, 7.1, 0.4], [-8.96, 5.4, 10.6]],
  ] as [P, P][]) k.strip(a, b, 1.1, 'bunting', 0.55, 8);
}

/** Madder was asked for awnings. There was cloth left over. Each corner is [the cloth's, what it is tied to]. */
function sails(k: Kit) {
  const { m } = k,
    line: Coat = { tex: 'rope', tint: tint.rope, solid: false, cell: 9 },
    sail = (color: number, ...ends: [P, P][]) => {
      const c = ends.map((e) => e[0]),
        mid = [0, 1, 2].map((i) => (c[0][i] + c[1][i] + c[2][i] + c[3][i]) / 4 - (i === 1 ? 0.55 : 0)) as P,
        dye: Coat = { tex: 'cloth', double: true, tint: color, solid: 'drum', uv: 2, cell: 3 };
      ends.forEach(([p, to], i) => {
        m.tri(p, c[(i + 1) % 4], mid, dye);
        m.bar(p, to, 0.03, line, 4);
      });
    };
  sail(0xc8452e, [[0.6, 7.4, 21.6], [-0.09, 6.5, 21.6]], [[7, 6.7, 20.9], [7.05, 6.86, 20.7]], [[7, 7.5, 16.6], [8.7, 5.1, 16.9]], [[0.6, 6.8, 17.2], [0.2, 6.3, 17.2]]);
  // The second hangs on the one side only. Down the other come those who jump off the Crown (kr-fall, at x 2.3, z 24), and there they would be thrown and thrown.
  sail(0x2f8f83, [[4.1, 6.7, 26.8], [0.15, 6.4, 25.55]], [[7, 7.6, 26.2], [6.3, 6.85, 25.2]], [[7, 6.8, 22.6], [7.4, 6.8, 22.6]], [[4.1, 7.2, 22.9], [-0.1, 6.4, 22.9]]);
  sail(0xe0a52c, [[-16.4, 6.9, 14.6], [-17.95, 6.7, 15.33]], [[-11.2, 6.2, 14.9], [-11, 4.2, 12]], [[-11.2, 7, 10.4], [-11.27, 6, 9.6]], [[-16.4, 6.4, 10.2], [-16.45, 5.95, 9.85]]);
  sail(0x7a4f9a, [[-3.4, 6.2, -18.2], [-3.47, 6.2, -18.85]], [[-3.2, 7, -23.2], [-3.4, 7, -23.2]], [[-7.8, 6.3, -23.4], [-7.8, 6.3, -22.9]], [[-7.9, 7.1, -18.4], [-7.9, 7.1, -18.6]]);
}

/**
 * The first bend, seen from under the arch: where every coming home begins, so each time there is one large thing there that wasn't there before.
 * Wool off the Drifts in bales; Madder's cloth, hung out over the street to dry; and in the end somebody's whole house on a cart. (The wash needs nothing.)
 */
function bend(k: Kit, wool: boolean, dyed: boolean, off: boolean) {
  const { m } = k,
    bale = (x: number, y: number, z: number, s: number, yaw: number) => m.at(x, y, z, yaw, () => {
      m.lathe(0, 0, 0, [[0, 0.62 * s], [0.12 * s, 0.74 * s], [0.62 * s, 0.76 * s], [0.86 * s, 0.6 * s], [0.92 * s, 0.05]], 8, { ...wool_, solid: 'cloth', cell: 1.2 }, false);
      for (const a of [0, Math.PI / 2]) m.at(0, 0, 0, a, () => {
        for (const q of [-1, 1]) m.bar([q * 0.76 * s, 0.1 * s, 0], [q * 0.62 * s, 0.88 * s, 0], 0.03, cord, 4);
        m.bar([-0.62 * s, 0.9 * s, 0], [0.62 * s, 0.9 * s, 0], 0.03, cord, 4);
      });
    }),
    wool_: Coat = { tex: 'cloth', double: true, tint: 0xf0e6d2, uv: 1.5 },
    cord: Coat = { tex: 'rope', tint: tint.rope, solid: false, cell: 9 };
  if (wool && !off) for (const [x, y, z, s, yaw] of [[-14.1, 0, 15.5, 1, 0.2], [-12.5, 0, 15.8, 0.95, 0.9], [-13.3, 0.88, 15.6, 0.9, 0.5]]) bale(x, y, z, s, yaw);
  if (dyed) {
    const a: P = [-10.4, 5.3, 11.7],
      b: P = [-7.9, 5.6, 16.9],
      n = 5,
      at = (t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 1.4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
    k.cord(a, b, 0.35, 0.03, cord, true);
    for (let i = 0; i < n; i++) {
      const [p, q] = [at((i + 0.12) / n), at((i + 0.92) / n)],
        long = [2.1, 2.5, 1.9, 2.4, 2][i],
        low = ([x, y, z]: P, out: number): P => [x + out, y - long, z];
      m.quad(low(p, 0.12), low(q, -0.1), q, p, { tex: 'sv-cut', double: true, sway: true, solid: false, glow: 0.2, tint: [0x2f8f83, 0xe08a3c, 0x7a4f9a, 0xd87a94, 0x8fae3c][i], cell: 9 }, cut('sheet'));
    }
  }
  if (off) m.at(-13, 0, 15.6, 1.2, () => cart(k, bale));
}
/** Two wheels, two shafts, and on it all there was: bedding, a wardrobe, a chair the wrong way up, and the lamp, lit, for it may be late. */
function cart(k: Kit, bale: (x: number, y: number, z: number, s: number, yaw: number) => void) {
  const { m } = k,
    board: Coat = { ...oak, tint: 0x9a7650, cell: 1.4 };
  m.box(0, 0.62, 0, 1.3, 0.12, 2.5, board);
  for (const s of [-1, 1]) {
    m.box(s * 0.65, 0.74, 0, 0.07, 0.3, 2.5, { ...board, tint: 0x7f94a0 });
    k.beam([s * 0.5, 0.62, 1.1], [s * 0.42, 0.12, 2.7], 0.09, 0.09, plain);
    m.at(s * 0.78, 0.55, -0.2, 0, () => m.with(new Matrix4().makeRotationZ(-s * Math.PI / 2), () => {
      k.stood(0, 0, 0, [[0, 0.55], [0.1, 0.55]], 11, { ...plain, tint: 0x6a4c38 });
      k.stood(0, 0.08, 0, [[0, 0.44], [0.03, 0.42]], 11, { ...plain, tint: 0xb08a5c });
      k.stood(0, 0.08, 0, [[0, 0.12], [0.1, 0.09]], 7, iron);
    }));
  }
  // The wardrobe stands foremost, over the wheels; behind it comes what is soft, highest last, and the good quilt over all that, where one can see it.
  m.box(0, 0.74, 0.62, 1.05, 1.5, 0.7, { ...oak, tint: 0xa88762, cell: 1 });
  k.beam([-0.6, 2.28, 0.62], [0.6, 2.28, 0.62], 0.82, 0.09, plain);
  const soft: Coat = { tex: 'cloth', double: true, solid: 'cloth', cell: 9 },
    quilt = [0x4f9c94, 0xe6b45c, 0xf0e2cc, 0xc9788a];
  for (const [i, t] of [0x9a5a44, 0xd8c49c, 0x6f8a7a].entries()) m.box(0, 0.74 + i * 0.3, -0.45, 1.24 - i * 0.05, 0.28, 1.36 - i * 0.08, { ...soft, tint: t });
  const fall: [number, number][] = [[0.24, 1.72], [-0.2, 1.8], [-0.62, 1.78], [-1.06, 1.68], [-1.24, 1.28], [-1.3, 0.86], [-1.34, 0.42]];
  for (let j = 0; j + 1 < fall.length; j++) for (let i = 0; i < 4; i++) {
    const [z0, y0] = fall[j],
      [z1, y1] = fall[j + 1],
      x = -0.68 + i * 0.34;
    m.quad([x + 0.34, y0, z0], [x, y0, z0], [x, y1, z1], [x + 0.34, y1, z1], { ...soft, double: true, tint: quilt[(i + j * 3) % 4] });
  }
  bale(0.1, 1.74, -0.35, 0.5, 0.4);
  m.at(-0.1, 3.3, 0.6, 0.5, () => m.with(new Matrix4().makeRotationX(Math.PI * 0.93), () => chair(k)));
  k.lantern(-0.56, 2.24, 0.2, { drop: 0.3, radius: 6, power: 0.9, size: 0.9 });
}

/** Eight round birds have moved in on the thimble. Straw, string, and a page of somebody's hymn book. */
export const NEST: P = [-12.6, 0, -18.4];
function nest(k: Kit) {
  const { m } = k;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * Math.PI,
      b = a + 0.7;
    m.bar([NEST[0] + Math.sin(a) * 0.95, SUMMIT + 0.06 + (i % 3) * 0.07, NEST[2] + Math.cos(a) * 0.95], [NEST[0] + Math.sin(b) * 0.98, SUMMIT + 0.1 + ((i + 1) % 3) * 0.07, NEST[2] + Math.cos(b) * 0.98], 0.075, { tex: 'rope', tint: i % 2 ? 0xc9ab6c : 0x9a7f50, solid: false, cell: 9 }, 4);
  }
}

/** A rowing boat, keel at y 0, three metres long, pointing along z. */
export function boat(k: Kit) {
  const { m } = k,
    c: Coat = { tex: 'cloth', tint: 0x7f94a0, solid: 'wood', double: true, uv: 3, cell: 9 },
    ribs: [number, number, number][] = [[-1.65, 0.03, 0.62], [-0.9, 0.42, 0.5], [0.2, 0.56, 0.46], [1.35, 0.44, 0.5]],
    low = (i: number, s: number): P => [s * ribs[i][1] * 0.6, 0, ribs[i][0] * 0.92],
    top = (i: number, s: number): P => [s * ribs[i][1], ribs[i][2], ribs[i][0]];
  for (let i = 1; i < ribs.length; i++) {
    m.quad(low(i, -1), low(i, 1), low(i - 1, 1), low(i - 1, -1), { ...c, tint: 0x9a7a58 });
    for (const s of [-1, 1]) m.quad(low(i, s), low(i - 1, s), top(i - 1, s), top(i, s), c);
  }
  m.quad(low(3, -1), low(3, 1), top(3, 1), top(3, -1), c);
  for (const z of [-0.6, 0.7]) m.box(0, 0.32, z, 0.86, 0.05, 0.24, { ...plain, tint: 0xa88762 }, '');
  k.beam([0.2, 0.42, -1.1], [0.36, 0.46, 1.3], 0.05, 0.05, plain);
}

/** Everybody has packed. They get as far as the gate with a chair, and then they sit on it. */
function packed(k: Kit) {
  const { m } = k;
  for (const [x, z, yaw] of [[-16.4, 15.4, 2], [-17.8, 16.2, 2.6]]) m.at(x, 0, z, yaw, () => chair(k));
  for (const [x, z, s] of [[-18.3, 9.9, 0.9], [-18.4, 14.9, 1]]) k.crate(x, 0, z, s);
  k.sack(-15.4, 0, 16.3, 0.7);
  k.boots(-16.5, 0.38, 15.4, 2);
  // Rolled bedding, and a clock on top of it, going.
  m.bar([-16.4, 0.3, 17.2], [-14.6, 0.3, 17.6], 0.3, { tex: 'cloth', double: true, tint: 0x9a5a44, solid: 'cloth', cell: 9 }, 8);
  // Whatever could roll has gone down to the low side.
  for (const [x, z] of [[20.6, -6.6], [20.7, -5.6], [20.7, 2.2]]) k.barrel(x, 0, z, 0.9, 0.34);
}
