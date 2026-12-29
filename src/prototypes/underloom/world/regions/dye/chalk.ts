/**
 * The Kermes Wall: a cliff of chalk with a roof over it. It goes up from the floor to the rafters in beds, each a little out over the last; and out of
 * its cracks come beads, crimson at the foot and pink where the day gets at them. Where they sit something sticks out that one can stand on, so that
 * whoever goes after the red gets to the top, and whoever goes on after it, past the bridge, gets to more than that.
 *
 * 32 x 44 x 28, the cliff all along the east. In at the floor and at 24, both in the west.
 */
import { bag } from '../../kits/red';
import { Triangle, Vector3 } from 'three';
import type { Shape } from '../../types';
import { beam, boards, c, chance, d, deco, eye, flight, mix, portal, shelf, steamMain, tap, type Coat, type Mason, type P } from './cellar';
import { lumps, smooth } from './skin';
import { blend, shapes, steam, type Tone } from './steam';
import { soak } from './dress';
import { arches } from './top';
import { kermesWork } from './work';

/** What sticks out: x and z of its middle, how high, how wide out of the wall and along it. */
export const LEDGES: [x: number, y: number, z: number, w: number, e: number][] = [
  [11.4, 1.7, 9.8, 5, 4], [12.4, 3.5, 5, 4, 3.6], [12.8, 5.3, 0.4, 4, 3.6], [12.4, 7.1, -4.4, 4.4, 4], [11.2, 8.9, -10.4, 7, 4.6],
  [12.8, 10.7, -5, 3.6, 3.6], [12.6, 12.5, 0, 4, 3.4], [12.8, 14.3, 5, 3.6, 3.6], [10.8, 16.1, 10.6, 8, 4.6],
  [12.6, 17.9, 5.2, 3.8, 3.4], [12.8, 19.7, 0.4, 3.8, 3.4], [12, 21.5, -4, 5, 5.2],
];
/** The rest of it, past the bridge. */
const MORE: typeof LEDGES = [[12.6, 25.2, -2.2, 4, 3.4], [12, 27, -6.4, 5, 3.8], [12, 28.8, -11, 5, 4], [11.8, 30.6, -6, 5.4, 4.4]];
const ALL = [...LEDGES, ...MORE],
  BACK = 15.3;
/** How far the bare rock stands out of the hill: ribs and gullies, a foot, and a brow. */
const rock = (y: number, z: number) =>
  0.75 + 0.62 * Math.sin(z * 0.62 + 0.8 * Math.sin(y * 0.11 + 1)) + 0.3 * lumps(y * 0.6, 3, z * 1.4, 7) + 0.9 * smooth(3, 0, y) + 2.6 * smooth(30, 43, y) - 0.5 * smooth(-10.5, -13.4, z) - 0.5 * smooth(11.5, 13.4, z);
const out = (y: number, z: number) => {
  let k = Math.max(0.1, rock(y, z));
  for (const [x, top, mid, w, e] of ALL) {
    const under = top - y;
    if (under < -0.001 || under > 2.7) continue;
    const far = BACK - (x - w / 2) + 0.18 * Math.sin(z * 2.3 + top),
      side = smooth(e / 2 + 0.95, e / 2 + 0.05, Math.abs(z - mid)),
      hang = top < 3 ? 1 - under * 0.06 : under < 0.5 ? 1 - under * 0.12 : 0.94 * (1 - smooth(0.5, 2.7, under));
    k = Math.max(k, mix(k, far, side * hang));
  }
  return k;
};
const DEEP = 0x84061c,
  ROSE = 0xe0486c;
const red = (y: number) => blend(DEEP, ROSE, smooth(3, 27, y));
/** Day comes in at the big window opposite and lies on the upper half. */
const day = (y: number, z: number) => Math.exp(-(((y - 29) / 11) ** 2) - ((z + 4) / 9) ** 2);

function cliff(m: Mason) {
  const zs = Array.from({ length: 43 }, (_, i) => -13.4 + (i * 26.8) / 42),
    tops = ALL.map((q) => q[1]),
    ys = [...new Set([0, 0.8, 23.4, 33, 34.8, 36.6, 38.6, 40.8, 43.4, ...tops.flatMap((y) => [y - 1.15, y - 0.42, y, y + 0.012])])].filter((y) => y >= 0).sort((a, b) => a - b),
    chalk: Coat = { tex: 'plaster', solid: 'stone', cell: 99, foot: 0 };
  const p = (j: number, i: number): P => {
    const y = ys[j],
      z = zs[i],
      // Between two ledges the beds are not ruled lines.
      free = tops.some((t) => Math.abs(t - y) < 0.02) ? 0 : 1;
    return [BACK - out(y, z), y + (j && j < ys.length - 1 ? free * 0.13 * Math.sin(z * 1.9 + j * 2.1) : 0), z];
  };
  for (let j = 0; j < ys.length - 1; j++)
    for (let i = 0; i < zs.length - 1; i++) {
      const f: P[] = [p(j, i), p(j, i + 1), p(j + 1, i + 1), p(j + 1, i)],
        // On the ends of the ledges a narrow triangle can fold almost
        // back against its neighbour. Give each side of the fold equal say.
        [a, b, c, d] = f.map((q) => new Vector3(...q)),
        first = Triangle.getNormal(a, b, c, new Vector3()),
        last = Triangle.getNormal(a, c, d, new Vector3()),
        n = first.add(last).normalize().toArray() as P;
      const tint = f.map(([x, h, w]) => {
        const deep = smooth(0.2, 2.4, BACK - x),
          // Under each lip it has run, for as long as there has been a cliff.
          run = ALL.reduce((k, [, top, mid, , e]) => {
            const u = top - h;
            return u < -0.3 || u > 6 || Math.abs(w - mid) > e / 2 + 0.6 ? k : Math.max(k, (u < 0.45 ? 0.62 : 0.5 * Math.max(0, Math.sin(w * 5.1 + top) * 0.7 + 0.5)) * (1 - smooth(1, 2.4 + 2.4 * (0.5 + 0.5 * Math.sin(w * 3.7 + top * 2)), u)));
          }, 0),
          bed = ((j * 7) % 5) * 0.05 + ((i * 5 + j * 3) % 4) * 0.018 + (tops.some((v) => Math.abs(v - ys[j + 1]) < 0.02) && (i * 3 + j) % 7 ? 0.14 : 0);
        let t = blend(0x946a5c, 0xffe9c6, 0.24 + 0.5 * deep + 0.34 * n[1] + 0.2 * smooth(0, 26, h) - bed - 0.18 * n[2]);
        t = blend(t, 0xfff6dc, day(h, w) * (0.2 + 0.4 * deep) * (1 - bed * 2));
        const gold = smooth(0, 0.9, h - 29) * smooth(35, 31, h) * smooth(3.3, 1.1, Math.abs(w + 6 + 0.45 * Math.sin(h * 2))) * smooth(8, 11, x);
        if (gold) t = blend(t, 0xffaf17, gold);
        return n[1] > 0.8 ? blend(blend(blend(0xf4e2c8, 0xfffaea, day(h, w) * 0.5), 0xa88a78, ((i * 5 + j * 3) % 4) * 0.09 + 0.22 * smooth(11.4, 9.6, x)), gold ? 0xffb521 : red(h), Math.max(gold * 0.9, 0.7 * smooth(12.6, 14, x))) : blend(t, red(h), (1 - gold) * Math.min(1, run * 1.5) * (n[1] < -0.5 ? 0.6 : 1));
      }) as [number, number, number, number];
      m.quad(f[0], f[1], f[2], f[3], chalk, undefined, { nor: [n, n, n, n], tint, glow: [0.72, 0.72, 0.72, 0.72] });
    }
}
/** One of them: round, shiny, and sat in a crack. Six triangles. */
function bead(m: Mason, x: number, y: number, z: number, r: number) {
  const t = red(y),
    coat: Coat = { tex: 'plain', solid: false, cell: 99, foot: 0 },
    uv = [[0, 0], [0, 0], [0, 0], [0, 0]] as [number, number][],
    // Round it as one looks at it, from the top by the right.
    rim = Array.from({ length: 6 }, (_, k): [P, P, number] => {
      const [s, h] = [Math.sin((k / 6) * 6.283 + 0.5), Math.cos((k / 6) * 6.283 + 0.5)];
      return [[x, y + h * r, z + s * r], [-0.25, h, s], h > 0.3 ? t : blend(t, 0x24030c, 0.35 - 0.35 * h)];
    }),
    nose: [P, P, number] = [[x - r * 0.9, y + r * 0.28, z], [-1, 0.3, 0], blend(t, 0xff6a78, 0.55)];
  for (const k of [0, 2, 4]) {
    const q = [nose, rim[(k + 2) % 6], rim[k + 1], rim[k]];
    m.quad(q[0][0], q[1][0], q[2][0], q[3][0], coat, uv, { nor: q.map((v) => v[1]) as [P, P, P, P], tint: q.map((v) => v[2]) as [number, number, number, number], glow: [0.95, 0.95, 0.95, 0.95] });
  }
}
function beads(m: Mason) {
  const q = chance(m, 4, 0, 4, 7),
    put = (y: number, z: number, r: number) => bead(m, BACK - out(y, z) + r * 0.25, y, z, r);
  ALL.forEach(([, top, mid, , e], i) => {
    // A nest of them at the back of every ledge, big in the middle.
    for (let k = 0; k < 9; k++) {
      const [u, v] = [(q() - 0.5) * 2, q()];
      put(top + 0.2 + v * v * 1.5, mid + u * (e / 2 - 0.2), 0.14 + 0.36 * q() * (1 - Math.abs(u) * 0.6));
    }
    const next = ALL[i + 1];
    if (!next) return;
    // And in single file along the crack to the next.
    for (let k = 1; k < 6; k++) {
      const t = k / 6;
      put(mix(top + 0.9, next[1] - 0.5, t) + 0.7 * Math.sin(t * 9 + i) * 0.5 + 0.5 * Math.sin(t * 3.14), mix(mid, next[2], t) + (q() - 0.5) * 0.5, 0.12 + 0.16 * q());
    }
  });
}
/** The three walls that somebody built: dusk by the foot of the cliff, and white where the window is. */
const air: Tone = (x, y, z) => blend(blend(0x381e2a, 0x735451, smooth(0, 17, y)), 0xdcbcac, smooth(12, 44, y) * (0.5 + 0.5 * smooth(12, -8, x)) + 0.1 * Math.sin(z * 0.4 + x * 0.3));

export const kermeswall: Shape = (m, r) => {
  r.daylight();
  r.outlook();
  const wall: Coat = { tex: 'plaster', tint: 0xb8a8a4, solid: 'stone', cell: 14, foot: 0, glow: 0.3 },
    T = 43.4,
    wood: Coat = { ...d.bears.wood, tint: 0x86685e, cell: 4, glow: 0.12 };
  const slabs: Coat = { tex: 'slab', tint: 0xcabcb0, solid: 'stone', cell: 2.5, foot: 0, glow: 0.12 };
  r.floor(slabs);
  for (const s of ['n', 's', 'e'] as const) r.wall(s, wall);
  arches(m, r, 'w', 28.4, 29.4, 44, [{ at: 7.4, w: 9, h: 11.6 }], wall);
  r.ceiling({ ...boards, tint: 0xc8b8ac, glow: 0.4, cell: 12 }, { y: T });
  for (const s of ['n', 's', 'w'] as const) {
    steam(m, r, s, air, { y0: 0.02, y1: s === 'w' ? 28.4 : T, w: 2.6, h: 2, smooth: true, glow: 0.49, on: deco({ tex: 'plaster', cell: 99 }) });
    // What it is propped up with on the far side: the same as here.
    shapes(m, r, s, 0.85).band(s === 'w' ? [[-13, 14, 16], [13, 26, 28]] : [[-15, s === 'n' ? 5 : 26, s === 'n' ? 7.4 : 28.4], [15, s === 'n' ? 26 : 5, s === 'n' ? 28.4 : 7.4]], (_x, y) => blend(air(0, y, 0), 0x6a5660, 0.3), 3);
  }
  cliff(m);
  beads(m);
  for (const z of [-12, -4, 4, 12]) beam(m, [-15.4, T - 0.6, z], [14, T - 0.6, z], 0.7, 1.3, { ...wood, tint: 0x9c8880 }, 'ns');

  // Wedges and knees under the lifting beams. The long ropes disappear
  // into the pulleys rather than ending in the bright part of the shaft.
  const oak = { ...wood, tint: 0x705453 }, cord = deco({ tex: 'twist', tint: 0xba9068 });
  for (const z of [-13, 13]) for (const x of [-13, -5, 3.3]) {
    const post = { ...oak, tint: z > 0 ? 0x745448 : 0x805645 };
    m.box(x, 0, z, 0.58, 42.9, 0.55, post, 'tb');
    for (const h of [8, 19, 31, 41]) {
      beam(m, [x, h - 3.8, z], [x + 3.4, h, z], 0.39, 0.46, oak);
      m.box(x + 4, h - 0.18, z, 7.96, 0.4, 0.54, oak);
    }
  }
  for (const [x, z, y] of [[-3.7, -4, 16.7], [3.3, -4, 6.3], [4.8, 12, 29.8]]) {
    const rope = (a: P, b: P) => m.bar(a, b, 0.045, cord, 6);
    m.bar([x, 42.4, z - 0.32], [x, 42.4, z + 0.32], 0.58, oak, 14);
    rope([x, 42.4, z], [x, y + 2.13, z]);
    for (const i of [-1, 1]) rope([x, y + 2.2, z], [x + i * 0.84, y + 0.86, z]);
    c.turned(m, x, y, z, [[0, 0.52], [0.14, 0.63], [0.83, 0.87], [0.95, 0.86]], 16, { ...oak, tex: 'twist', tint: 0xa87956 },
      { cap: { ...oak, tint: 0x961c34 }, caps: true });
    for (const h of [0.12, 0.8]) c.turned(m, x, y + h, z, [[0, 0.66 + h * 0.3], [0.1, 0.67 + h * 0.3]], 16, cord, { caps: false });
    for (let j = 0; j < 8; j++) {
      const a = j * 2.4, rad = Math.sqrt(j) * 0.21;
      c.turned(m, x + Math.sin(a) * rad, y + 0.9 + j * 0.009, z + Math.cos(a) * rad, [[0, 0.21], [0.18, 0.2], [0.28, 0.09]], 8, deco({ tint: j % 3 ? 0xca1739 : 0x8c0c26, glow: 0.65 }), { caps: 'top' });
    }
  }
  m.lamp(10.5, 32.2, -6, 0xffcc59, 7.6, 3.1);
  for (const [x, y, z] of LEDGES) m.lamp(x - 0.35, y + 0.55, z, 0xff3752, 4.8, 1.6);

  /* What holds the hill back: two trees, leant on it by somebody who had two trees. */
  for (const [z, x0, y1] of [[-12.7, -7, 27], [12.75, -3, 24]] as const) {
    beam(m, [x0, 0.32, z], [13.4, y1, z], 0.9, 0.9, wood);
    m.box(x0 - 0.3, 0, z, 2.2, 0.7, 1.2, wood, 'b');
    for (const t of [0.34, 0.62]) beam(m, [mix(x0, 13.4, t), mix(0, y1, t), z], [14.2, mix(0, y1, t) + (t < 0.5 ? 2.5 : 1), z], 0.4, 0.4, deco(wood));
  }

  // Over to the loft's back door, on a truss the whole width of the well.
  const over = { coat: { ...boards, tint: 0x7e6355, glow: 0.26 }, top: { ...boards, tint: 0xe4ccb0, glow: 0.3 }, thick: 0.4 };
  shelf(m, [12.4, 23.4, 0], [12.4, 23.4, 9], 4, over);
  flight(m, [10.4, 23.4, 7.3], [9.2, 24, 7.3], 3, over);
  shelf(m, [9.2, 24, 7.3], [-6.2, 24, 7.3], 3, { ...over, rail: 'lr' });
  // The rail gave out there one morning, and they put the sweepings under it and called it a stair.
  shelf(m, [-6.2, 24, 7.3], [-15.4, 24, 7.3], 3, { ...over, rail: 'l' });
  c.turned(m, -8.7, 0, 4.2, [[0, 2.8], [0.5, 2.5], [1.1, 1.6], [1.4, 0.3]], 12, { tex: 'lint', tint: 0xeed4d0, solid: 'cloth', cell: 2, glow: 0.3 });
  // Card waste dragged down the side of the heap. The red hangs on to the outer curls.
  for (const [x, y, z, s, tint] of [
    [-9.1, 0.78, 4.63, 1.38, 0xe3bfb7], [-7.69, 0.53, 4.8, 1.25, 0xefdbca], [-8.55, 1.01, 3.8, 1.04, 0xffe9dd],
    [-10.13, 0.28, 5.37, 1.03, 0xc98d90], [-9.3, 0.05, 6.01, 1.28, 0xf6caba], [-8.09, 0, 6.33, 0.85, 0xe49194],
    [-7.19, 0, 6.24, 0.63, 0xf7dad6], [-6.44, 0, 5.68, 0.89, 0xffe3d8], [-10.51, 0, 6.4, 0.48, 0xe6cec4],
  ]) c.turned(m, x, y, z, [[0, s * 0.78], [0.23 * s, s], [0.53 * s, s * 0.78], [0.68 * s, s * 0.37], [0.71 * s, s * 0.08]], 7, deco({ tex: 'lint', tint, glow: 0.36 }), { caps: 'top' });
  for (const z of [6, 8.6]) {
    // A bow under it, the whole way over, and what it stands on at either end.
    const at = (t: number): P => [mix(-15.2, 13.4, t), 23.2 - 4.6 * (2 * t - 1) ** 2, z];
    for (let i = 0; i < 8; i++) {
      beam(m, at(i / 8), at((i + 1) / 8), 0.3, 0.42, deco(wood));
      if (i % 2) m.bar(at(i / 8), [at(i / 8)[0], 23.6, z], 0.07, deco(wood), 4);
    }
  }
  steamMain(m, r, { tex: 'roving', tint: 0xb8786a, glow: 0.35 }, 'round');
  portal(m, r, 'dy-7');
  portal(m, r, 'dy-8');
  tap(m, r, -15.3, 0, -8, Math.PI / 2);
  bag(m, r, 'patch', [12.03, 30.61, -5.68], -2.14, 1.94, 1.18, 0.98, 0xe7b942);
  r.mark('ring', 8, 30, -3);
  for (const [x, y, z] of LEDGES) r.mark('kermes', x, y, z);
  for (const [x, z] of [[-4, -8], [2, 8], [-9, -2]] as const) r.mark('den', x, 0, z);
  for (const [x, z] of [[4, -2], [-6, 6], [8, 9]] as const) r.mark('haunt', x, 0, z);
  // What has come off it lies at its foot, and what has run off it is on the floor from there to the door.
  for (const [x, z, k] of [[9.6, -7, 2.6], [10.4, 2.6, 2.2]] as const) c.rubble(m, x, 0, z, k, { tex: 'plain', tint: 0xe4d6ca, solid: 'stone', cell: 99, glow: 0.5 }, { n: 5, big: 1 });
  const q = chance(m, 7, 7, 1, 3);
  soak(m, slabs, Array.from({ length: 11 }, (_, i) => {
    const t = i / 11;
    return [mix(8.6, -11, t) + q() * 0.6, 9.8 + Math.sin(t * 7) * 0.9 + q() * 0.6, blend(0xd8243c, 0xe0607a, t), 1.05 - 0.62 * t + q() * 0.2] as const;
  }));
  eye(m, r, [-13.5, -5, -11.5, -0.5], { y: T, down: 40, n: 4 });
  m.lamp(4, 9, 6, 0xffe4d8, 22, 1.4);
  m.lamp(4, 20, -4, 0xffeee0, 24, 1.4);
  d.light(m, r, -10, 5.4, -6, { drop: 1.4, reach: 13 });
  kermesWork(m, r, slabs);
};
