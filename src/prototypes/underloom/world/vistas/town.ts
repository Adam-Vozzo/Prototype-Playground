/** Selvage from outside: a town built up on a stopped shuttle. Hull, ribs and keel below, house fronts and lit windows above, a thimble on the highest roof. */
import type { Brush, Mat, P3 } from './brush';
import { edge, oak, strap } from './loom';
import { stand } from './stand';

/** Height of the deck, and half the shuttle's width along its length: a long boat, pointed at both ends. */
export const DECK = -14;
const MID = -4,
  HALF = 48;
/** The deck people walk on, z and half its width (areas/selvage/hull.ts `beam`): the planks go round just that, or it sticks out over them. */
const deck: [number, number][] = [[48.4, 1.6], [47.3, 4.2], [43, 7.6], [38, 12.4], [32, 17], [25, 20.4], [16, 22.6], [0, 23.2], [-16, 22.6], [-25, 20.4], [-32, 17], [-38, 12.4], [-43, 7.6], [-47.3, 2.6], [-52, 1.2]];
export function breadth(z: number) {
  const i = Math.min(deck.length - 1, Math.max(1, deck.findIndex((d) => z >= d[0]))),
    [[z0, w0], [z1, w1]] = [deck[i - 1], deck[i]];
  return 0.3 + w0 + Math.min(1, Math.max(0, (z - z0) / (z1 - z0))) * (w1 - w0);
}
const stations = [-52, -47.3, -43, -38, -32, -25, -20.5, -16, -8, 0, 8, 16, 20.5, 25, 32, 38, 43, 47.3, 48.4];
/** Half a rib: how far out, as a share of the breadth there, and how high. */
const section: [out: number, y: number][] = [[1, DECK + 1.4], [1, DECK - 0.6], [0.93, -16.4], [0.66, -18.7], [0.24, -19.8], [0.06, -20]];

const LIT = 0xffc67a,
  walls = [0xd9c49c, 0xcdb48c, 0xb9ab8c, 0xd8b890, 0xa9a68c, 0xc99f78, 0xe0d0ac],
  tiles = [0x9a6a52, 0x8a5f4c, 0x7c6a5c, 0xa0765a, 0x6f6e66];

export function* town(b: Brush, of: (id: string) => number): Generator<void> {
  b.reseed(41);
  b.room = of('selvage.town');
  yield* hull(b, of('selvage.town'));
  // The hull says of every piece of it whose it is. What comes next is all the town's own, and is put away when that is there itself.
  b.room = of('selvage.town');
  if (!stand['selvage.town']) yield* houses(b);
  wheel(b);
  b.room = of('thrums.tollroad');
  beacon(b);
  b.room = 0;
}

/** The great wheel at the bow as the other rooms see it, from the Dowager's gaps to the Wind Gap. In the town itself it is made of parts, and goes round (regions/selvage/quay.live.ts; the place and the measure are its `WHEEL`). */
function wheel(b: Brush) {
  const [x, y, z, R] = [-11.5, 1.4, -53.75, 17.4],
    n = 24,
    at = (a: number, q: number, d: number): P3 => [x + Math.sin(a) * q, y - Math.cos(a) * q, z + d],
    red: Mat = { tex: 'plank', tint: 0xb02c1c },
    dark: Mat = { tex: 'plank', tint: 0x4a1c18 },
    wood: Mat = { tex: 'plank', tint: 0x6a5044 };
  for (const [q, w, d0, d1] of [[R, 1.3, 0.75, 1.55], [R - 1.75, 1.05, -1.35, -0.8], [R * 0.5 + 0.55, 0.55, 0.85, 1.25]])
    for (let i = 0; i < n; i++) {
      const [a, c] = [(i / n) * 2 * Math.PI, ((i + 1) / n) * 2 * Math.PI];
      b.quad(at(a, q, d1), at(c, q, d1), at(c, q - w, d1), at(a, q - w, d1), red);
      b.quad(at(c, q, d0), at(a, q, d0), at(a, q - w, d0), at(c, q - w, d0), red);
      b.quad(at(a, q, d0), at(c, q, d0), at(c, q, d1), at(a, q, d1), red);
      b.quad(at(c, q - w, d0), at(a, q - w, d0), at(a, q - w, d1), at(c, q - w, d1), dark);
    }
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * 2 * Math.PI - 0.04,
      [p, q, r, s] = [at(a, R - 1.6, 0.75), at(a, R - 1.6, -0.8), at(a, R + 1, -0.8), at(a, R + 1, 0.75)];
    b.quad(p, q, r, s, wood);
    b.quad(s, r, q, p, wood);
  }
  for (let i = 0; i < 8; i++) b.beam(at(((i + 0.25) / 8) * 2 * Math.PI, 0.5, 1.05), at(((i + 0.25) / 8) * 2 * Math.PI, R - 0.7, 1.05), 0.62, 0.5, wood);
  b.beam([x, y, z - 1.8], [x, y, z + 1.8], 2.6, 2.6, wood);
  for (let i = 0; i < 4; i++) b.light(...at(1.02 + (i / 4) * 2 * Math.PI, R - 0.65, 2), 2.6, LIT, 0.7);
}

/**
 * The gable over the toll gate, glazed, with the lamp of the gate-room under it: the one roof of the town that nothing hangs over, and so the only one
 * that can be told from the Weathercock, three hundred metres up. From the road one is below it and sees the boards of its eaves.
 */
function beacon(b: Brush) {
  const z = 8.3,
    slope = [[0, 0.34], [2.6, -2.86], [5.55, -5.01]],
    glass: Mat = { tex: 'plain', tint: 0xffd48c, glow: 1 };
  for (const s of [-1, 1])
    for (let i = 1; i < slope.length; i++) {
      const [[a, ya], [c, yc]] = [slope[i - 1], slope[i]],
        l = Math.hypot(c - a, ya - yc),
        [ez, ey] = [(c - a) / l, (yc - ya) / l],
        p = (t: number, x: number): P3 => [x, ya + ey * t + ez * 0.24, z + s * (a + ez * t - ey * 0.24)];
      const q = [p(i > 1 ? 0.06 : 0.2, -28.4), p(l - 0.06, -28.4), p(l - 0.06, -24.05), p(i > 1 ? 0.06 : 0.2, -24.05)] as const;
      if (s > 0) b.quad(q[0], q[1], q[2], q[3], glass);
      else b.quad(q[3], q[2], q[1], q[0], glass);
    }
  b.light(-28.2, -3.4, z, 10, 0xffb45c, 0.8);
  for (const s of [-1, 1]) b.light(-28.4, -6.4, z + s * 5, 3, 0xffb45c, 0.8);
}

/** The town itself is made from its deck up. What is under the deck nobody else draws, so it stays when the town is there for real; but not under the Eye, which one looks down through. */
function* hull(b: Brush, town: number) {
  const below = (s: number, i: number, z0: number, z1: number) => (b.room = i < 2 || (s < 0 && i === 4 && z0 < 21.6 && z1 > 17.4) ? town : 0);
  const side: Mat = { tex: 'plank', tint: 0x86705a },
    low: Mat = { tex: 'plank', tint: 0x6d5a48, ao: 0.75 },
    at = (z: number, i: number, s: number): P3 => [s * section[i][0] * breadth(z), section[i][1], z];
  for (const s of [-1, 1])
    for (let j = 1; j < stations.length; j++) {
      const z0 = stations[j - 1],
        z1 = stations[j];
      for (let i = 1; i < section.length; i++) {
        below(s, i, z0, z1);
        const m = i < 3 ? side : low,
          l = i * 1.1,
          c = [at(z0, i, s), at(z1, i, s), at(z1, i - 1, s), at(z0, i - 1, s)],
          t = [[z0 / 3, l], [z1 / 3, l], [z1 / 3, l + 0.9], [z0 / 3, l + 0.9]] as [number, number][];
        if (s < 0) b.quad(c[0], c[1], c[2], c[3], m, t as never);
        else b.quad(c[1], c[0], c[3], c[2], m, [t[1], t[0], t[3], t[2]]);
      }
      // Two bands of iron along her side. The lower one closes the joint between the deck and what is under it.
      for (const [y, h] of [[DECK - 0.7, 0.7], [DECK + 1, 0.5]]) {
        b.room = y < DECK ? 0 : town;
        const a: P3 = [s * (breadth(z0) + 0.16), y, z0],
          d: P3 = [s * (breadth(z1) + 0.16), y, z1];
        if (s < 0) b.quad(a, d, [d[0], y + h, z1], [a[0], y + h, z0], strap);
        else b.quad(d, a, [a[0], y + h, z0], [d[0], y + h, z1], strap);
      }
    }
  yield;
  // She is built of strakes, each a hand over the one below it, and there are people in her: ports along her side, most of them lit.
  b.room = 0;
  for (const s of [-1, 1])
    for (let j = 1; j < stations.length; j++) {
      const [z0, z1] = [stations[j - 1], stations[j]];
      for (const [i, k0, k1] of [[2, 0, 0.36], [2, 0.36, 0.72], [2, 0.72, 1], [3, 0.1, 0.4], [3, 0.4, 0.7]]) {
        const p = (z: number, k: number, out: number): P3 => {
            const [a, c] = [at(z, i - 1, s), at(z, i, s)];
            return [a[0] + (c[0] - a[0]) * k + s * out, a[1] + (c[1] - a[1]) * k, z];
          },
          m: Mat = { ...side, tint: [0x9a8066, 0x86705a, 0x927860, 0x7a6550, 0x86705a][i * 2 - 4 + (k0 > 0.3 ? 1 : 0)] },
          q = [p(z0, k1, 0.24), p(z1, k1, 0.24), p(z1, k0, 0.03), p(z0, k0, 0.03)],
          e = [p(z0, k1, 0), p(z1, k1, 0), q[1], q[0]];
        const uv: [number, number][] = [[z0 / 3, 0], [z1 / 3, 0], [z1 / 3, 0.3], [z0 / 3, 0.3]];
        if (s < 0) (b.quad(q[0], q[1], q[2], q[3], m, uv as never), b.quad(e[0], e[1], e[2], e[3], low));
        else (b.quad(q[1], q[0], q[3], q[2], m, [uv[1], uv[0], uv[3], uv[2]] as never), b.quad(e[1], e[0], e[3], e[2], low));
      }
    }
  for (const s of [-1, 1])
    for (let z = -38; z < 44; z += 4.1) {
      const lit = b.rand() < 0.62,
        x = s * (breadth(z) * 0.965 + 0.3),
        yaw = s * (Math.PI / 2 + Math.atan2(breadth(z + 2) - breadth(z - 2), 4));
      b.pane(x, DECK - 1.75, z, yaw, 1, 1, { tex: 'window', tint: lit ? LIT : 0x4c4a44, glow: lit ? 0.95 : 0 }, undefined, 0.12);
      if (lit) b.light(x + s * 0.3, DECK - 1.2, z, 1.8, 0xffb060, 0.35);
    }
  yield;
  // Ribs outside the planks, every eight metres, and the keel between the two middle joists.
  for (let z = -48; z <= 42; z += 7.5)
    for (const s of [-1, 1])
      for (let i = 2; i < section.length - 1; i++) {
        below(s, i + 1, z - 0.5, z + 0.5);
        const p = at(z, i, s),
          q = at(z, i + 1, s);
        b.beam([p[0] + s * 0.12, p[1] - 0.12, z], [q[0], q[1] - 0.12, z], 1, 0.7, i % 2 ? oak : edge, false, [0, 0, 1]);
      }
  b.room = 0;
  b.box(-1.5, -22.4, -50, 1.5, -19.4, 42.5, oak, 'nsewb');
  b.box(-1.7, -22.7, -50.4, 1.7, -22.2, 43, strap);
  for (let z = -45; z < 42; z += 15) b.box(-1.7, -22.5, z, 1.7, -19.6, z + 1.2, strap, 'nsewb');
  yield;
  // Light comes down between her boards, where they have shrunk.
  for (let j = 1; j < stations.length - 1; j++)
    for (const s of [-1, 1])
      for (const i of [3, 4]) {
        if (b.rand() < 0.42) continue;
        below(s, i + 1, stations[j - 1], stations[j]);
        const z0 = stations[j - 1] + 1.2,
          z1 = stations[j] - 1.2,
          k0 = b.pick(0.1, 0.6),
          k1 = k0 + 0.012,
          p = (z: number, k: number): P3 => {
            const a = at(z, i, s),
              c = at(z, i + 1, s);
            return [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k - 0.05, z];
          },
          m: Mat = { tex: 'plain', tint: 0xffc070, glow: 1 };
        if (s < 0) b.quad(p(z0, k1), p(z1, k1), p(z1, k0), p(z0, k0), m);
        else b.quad(p(z1, k1), p(z0, k1), p(z0, k0), p(z1, k0), m);
      }
  b.room = town;
  // And lanterns held out from her west side, where the road comes from: from above they draw the town's edge.
  for (let z = -40; z < 36; z += 5.4) {
    if (z > 0 && z < 16) continue;
    const x = -breadth(z) - 1.3;
    b.beam([x + 1.4, DECK + 1.6, z], [x - 0.2, DECK + 2.3, z], 0.2, 0.2, oak);
    b.box(x - 0.4, DECK + 1, z - 0.4, x + 0.4, DECK + 2.1, z + 0.4, { tex: 'plain', tint: LIT, glow: 1 });
    b.light(x, DECK + 1.6, z, 3.2, 0xffb060, 0.6);
  }
  b.room = 0;
  // The first joist is what one sees her lie on from the Toll Road: straps where two trees were joined into it, trenails through them, and what the riggers have hung there out of the way.
  for (let z = 19; z < 84; z += 8.6) {
    b.box(-21.42, -20.1, z, -21.1, -15.9, z + 0.8, strap, 'wns');
    for (const y of [-19.2, -16.9]) b.box(-21.56, y, z + 0.24, -21.4, y + 0.3, z + 0.54, { ...strap, tint: 0xb0a48c }, 'wnst');
    if (z > 60) continue;
    const y = -17.2 - b.rand() * 0.3,
      w = b.pick(2.2, 3.4);
    b.rope([-21.45, y, z + 1.6], [-21.45, y, z + 1.6 + w], 0.07, { tex: 'twist', tint: 0xc0b090 }, 0.35);
    for (let i = 0; i < 4; i++) {
      const u = z + 1.9 + (w - 0.9) * (i / 3);
      b.pane(-21.5, y - 1.15 - b.rand() * 0.3, u, -Math.PI / 2, 0.62, 1, { tex: 'weave', tint: [0xe0d2b0, 0xa8483a, 0x5f86a0, 0xc9a04c, 0xe0d2b0][Math.floor(b.rand() * 5)], thin: 1, uv: 2 }, undefined, 0);
    }
  }
  // Lamps on short chains under the rim, one for each householder who has been asked to keep the bottom lit.
  for (let z = -40; z < 42; z += 10)
    for (const s of [-1, 1]) {
      const x = s * (breadth(z) * 0.95 + 0.6),
        y = -17.6 - b.rand() * 2;
      b.tube([x, -15, z], [x, y, z], 0.05, 0.05, 3, strap);
      b.box(x - 0.22, y - 0.55, z - 0.22, x + 0.22, y, z + 0.22, { tex: 'plain', tint: LIT, glow: 1 });
      b.light(x, y - 0.3, z, 2.6, 0xffb060, 0.55);
    }
  yield;
}

interface House {
  w: number;
  d: number;
  /** Top of the walls and of the roof, above its own foot. */
  h: number;
  rise: number;
  /** Ridge towards the street, so that its gable looks out. */
  gable: boolean;
  foot?: number;
}
/** One house. Its front faces out from (x, z) along yaw. */
function house(b: Brush, x: number, y: number, z: number, yaw: number, o: House) {
  const wall: Mat = { tex: b.rand() < 0.62 ? 'timbered' : 'plaster', tint: walls[Math.floor(b.rand() * walls.length)], warm: 0.1 },
    roof: Mat = { tex: 'shingle', tint: tiles[Math.floor(b.rand() * tiles.length)] },
    stone: Mat = { tex: 'brick', tint: 0x9c8f7c },
    { w, d, h } = o;
  b.at(x, y, z, yaw, () => {
    // Every storey sticks out a little over the one below, on brackets.
    let y0 = 0,
      out = 0;
    const tall = Math.max(1, Math.round(h / 3.1)),
      step = h / tall;
    for (let i = 0; i < tall; i++) {
      const top = y0 + step;
      b.box(-w / 2 - (i ? 0.12 : 0), y0, -d, w / 2 + (i ? 0.12 : 0), top, out, i ? wall : stone, i ? 'nsewb' : 'nsew');
      const n = Math.max(1, Math.floor(w / 2.5));
      for (let k = 0; k < n; k++) {
        if (b.rand() < 0.16) continue;
        const lit = b.rand() < 0.52,
          cx = ((k + 0.5) / n - 0.5) * (w - 0.8);
        b.pane(cx, y0 + step * 0.26, out, 0, 1.05, 1.5, { tex: 'window', tint: lit ? LIT : 0x6f7a78, glow: lit ? 0.85 : 0, warm: lit ? 0.5 : 0 }, undefined, 0.06);
        if (lit && b.rand() < 0.3) b.light(cx, y0 + step * 0.45, out + 0.5, 1.7, 0xffb060, 0.32);
      }
      // And one or two in each side.
      for (const s of [-1, 1])
        if (b.rand() < 0.6) {
          const lit = b.rand() < 0.5;
          b.pane(s * (w / 2 + 0.12), y0 + step * 0.26, -d * b.pick(0.25, 0.6), (s * Math.PI) / 2, 1, 1.4, { tex: 'window', tint: lit ? LIT : 0x6f7a78, glow: lit ? 0.85 : 0 }, undefined, 0.06);
        }
      y0 = top;
      if (i < tall - 1) out += i ? 0.35 : 0.6;
    }
    const r = b.pick(0.7, 1) * o.rise;
    b.roof(-w / 2 - 0.12, -d, w / 2 + 0.12, out, h, r, roof, wall, o.gable ? 'z' : 'x', 0.55);
    if (o.gable) b.pane(0, h + r * 0.18, out, 0, 0.8, 1.1, { tex: 'window', tint: LIT, glow: 0.8 }, undefined, 0.06);
    // A chimney, leaning.
    const cx = b.pick(-w * 0.32, w * 0.32),
      cz = -d * b.pick(0.35, 0.7);
    b.box(cx - 0.5, h, cz - 0.4, cx + 0.5, h + r + 1.6, cz + 0.4, { ...stone, tint: 0xa07a64 }, 'nsewt');
    b.box(cx - 0.28, h + r + 1.6, cz - 0.24, cx + 0.28, h + r + 2.5, cz + 0.24, { tex: 'clay', tint: 0xb8754e }, 'nsewt');
    if (b.rand() < 0.6) b.smoke.push(b.out([cx, h + r + 2.6, cz]));
  });
}

function* houses(b: Brush) {
  // Round the rim, their backs to the town and their best windows to the view.
  for (const s of [-1, 1]) {
    let z = 39;
    while (z > -46) {
      const w = b.pick(6.4, 10),
        c = z - w / 2,
        x = breadth(c) - 0.2,
        lean = Math.atan2(breadth(c + 3) - breadth(c - 3), 6);
      // The toll arch has its own two towers.
      if (s < 0 && c < 15.5 + w / 2 && c > 1 - w / 2) {
        z = 1;
        continue;
      }
      if (x > 6) {
        const d = Math.min(x * 0.8, b.pick(7, 9.5)),
          centre = 1 - Math.abs(c - MID) / HALF;
        house(b, s * x, DECK + 0.4, c, s * (Math.PI / 2 + lean), { w: w - 0.5, d, h: 6.2 + b.rand() * 5 + centre * 9, rise: b.pick(3.4, 5.4), gable: b.rand() < 0.62 });
      }
      z -= w;
      if (b.rand() < 0.2) z -= 2;
      yield;
    }
  }
  gate(b);
  yield;
  // Behind them, higher, the middle of the town.
  for (const [x, z, w, d, h, turn] of [
    [-9, 30, 8, 8, 17, 0], [8, 27, 9, 8, 21, 1], [-11, -10, 9, 9, 24, 1], [10, 6, 8, 9, 27, 0], [9, -12, 10, 9, 25, 1], [-9, 16, 8, 8, 25, 0], [0, -30, 9, 9, 22, 1], [-10, -27, 7, 8, 18, 0], [11, -28, 7, 8, 20, 0], [1, 19, 8, 8, 28, 1], [-1, -41, 8, 8, 14, 0], [0, 37, 7, 8, 13, 1],
  ] as const) {
    house(b, x, DECK, z + d / 2, 0, { w, d, h, rise: b.pick(4, 6), gable: !!turn });
    yield;
  }
  tower(b);
  yield;
  // Washing and ropes between the roofs, and a string of lamps the length of the town.
  const cloths = [0xc9bfa4, 0xa8562f, 0x5f7f8c, 0xd8cdb2, 0x8c3f3a, 0x7d8f62];
  for (const [p, q] of [[[-20, 8, 26], [-15, 11, -4]], [[20, 7, 28], [16, 12, -4]], [[-21, 2, -20], [-12, 9, -40]]] as [P3, P3][]) {
    b.rope(p, q, 0.05, { tex: 'twist', tint: 0xb09a78 }, 1.6);
    for (let i = 1; i < 9; i++) {
      const t = i / 9 + b.rand() * 0.04,
        x = p[0] + (q[0] - p[0]) * t,
        z = p[2] + (q[2] - p[2]) * t,
        y = p[1] + (q[1] - p[1]) * t - 1.6 * 4 * t * (1 - t);
      const m: Mat = { tex: 'quilt', tint: cloths[i % cloths.length] },
        h = b.pick(1.2, 2);
      for (const yaw of [Math.PI / 2, -Math.PI / 2]) b.pane(x, y - h, z, yaw, b.pick(1, 1.5), h, m, undefined, 0.02);
    }
  }
  yield;
}

/** Two stout towers and a room over the way in, with a lamp that is never let go out. */
function gate(b: Brush) {
  const stone: Mat = { tex: 'brick', tint: 0xb0a084, warm: 0.12 },
    roof: Mat = { tex: 'verdigris', tint: 0x9fb8a4 };
  for (const [z0, z1] of [[1.6, 5.8], [10.8, 15]]) {
    b.box(-24.6, DECK - 1, z0, -16, 6, z1, stone, 'nsewb');
    b.box(-25, 6, z0 - 0.4, -15.6, 7, z1 + 0.4, { ...stone, tint: 0xc4b698 });
    b.roof(-24.6, z0, -16, z1, 7, 5, roof, stone, 'x', 0.7);
    for (const y of [-8, -3.4, 1.4]) b.pane(-24.6, y, (z0 + z1) / 2, -Math.PI / 2, 0.9, 1.7, { tex: 'window', tint: LIT, glow: 0.9 });
  }
  // The room over the arch, on the towers.
  b.box(-24.3, DECK + 5.4, 5.8, -16, 2, 10.8, { tex: 'timbered', tint: 0xd9c49c, warm: 0.2 }, 'sewntb');
  b.roof(-24.3, 5.8, -16, 10.8, 2, 3.4, { tex: 'shingle', tint: 0x9a6a52 }, { tex: 'timbered', tint: 0xd9c49c }, 'x', 0.5);
  for (const z of [6.9, 8.3, 9.7]) b.pane(-24.3, -5.6, z, -Math.PI / 2, 1, 1.7, { tex: 'window', tint: LIT, glow: 1 });
  b.beam([-24.6, DECK + 5.2, 5.8], [-24.6, DECK + 5.2, 10.8], 0.7, 0.7, oak, true);
  b.pane(-24.4, -3, 8.3, -Math.PI / 2, 2.4, 2.4, { tex: 'clay', tint: 0xf0e2bc, glow: 0.4 });
  b.light(-25.4, DECK + 4.8, 8.3, 5, 0xffb45c, 0.8);
  // The light from the street lies on the inside of the arch.
  b.quad([-18, DECK, 5.8], [-18, DECK, 10.8], [-18, DECK + 5.4, 10.8], [-18, DECK + 5.4, 5.8], { tex: 'plaster', tint: 0xffc67a, glow: 0.55 });
}

/** Quillon's tower. The roof is a thimble; its previous owner has not come back for it. */
function tower(b: Brush) {
  const stone: Mat = { tex: 'brick', tint: 0xc4b392 },
    brass: Mat = { tex: 'verdigris', tint: 0xe0c070 },
    x = -12.6,
    z = -22.4,
    top = 17;
  b.lathe(x, z, [[DECK, 4.6], [top - 2, 4], [top - 1.6, 4.8], [top, 4.8]], 10, stone);
  for (let i = 0; i < 10; i++) {
    const g = ((i + 0.5) / 10) * Math.PI * 2;
    for (const y of i % 2 ? [-2, 5, 11] : [1.5, 8, 11]) b.pane(x + Math.sin(g) * 4.05, y, z + Math.cos(g) * 4.05, g, 0.9, y === 11 ? 2.4 : 1.5, { tex: 'window', tint: LIT, glow: 0.95 }, undefined, 0.35);
  }
  b.lathe(x, z, [[top, 5.4], [top + 0.5, 5.6], [top + 1, 5.2], [top + 5.4, 4.3], [top + 7.4, 3.2], [top + 8.4, 1.6], [top + 8.7, 0]], 14, { ...brass, uv: 1.5 });
  b.light(x, top - 3, z, 7, 0xffb45c, 0.5);
}
