/**
 * The Roost: a nest as wide as a square. What goes for sticks in it was rafters, ladders, oars and masts; it is lined with straw, and with washing. In the middle,
 * on the boss at the end of the reed's arm, which it takes for an egg, lies the Old Kite. One comes in at a height, over the low side, and sees all of that at once.
 *
 *   north-west   the door of the Field (2 up), steps, and the gap everybody has come in by; the end of a very long string goes the same way
 *   middle       level for 18 m all round and nothing over it: the fight (bosses/kite.ts)
 *   south        the arm goes out under the sticks      south-west   the other gap, and the seal of the Sword-Arm
 *   the rim is low where one looks in from (the north, the west) and high behind it
 */
import { b, beam, bears, c, chance, deco, flight, iron, k, lead, mix, rod, shade, slab, slates, tube, turned, type Coat, type Kit, type Mason, type P } from './roof';
import { ring, sag } from '../../kits/line';
import { spline } from './turns';

const tau = Math.PI * 2;
/** Its middle; and from the inner foot of the rim outwards. */
export const NEST: P = [4, 0, 2];
const R0 = 18.7,
  R1 = 22.6,
  /** Two ways in: towards the two doors. */
  GAPS: [number, number][] = [[Math.atan2(-18.7, -22), 0.2], [Math.atan2(-20.5, 21), 0.17]];
const straw: Coat = { tex: 'bentStraw', tint: 0xf0d896, solid: 'earth', foot: 0, cell: 3 },
  stick = (tint: number): Coat => ({ tex: 'rainwood', tint, solid: false, cell: 99 }),
  rope: Coat = { tex: 'twist', tint: 0xf0e4c8, solid: false, uv: 0.4, cell: 99 };
const turnTo = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** How far into a gap that is: 1 in the middle of one, 0 where the rim is whole. */
const gap = (a: number) => Math.max(...GAPS.map(([g, w]) => 1 - Math.min(1, Math.max(0, Math.abs(turnTo(a, g)) - w) / 0.09)));
/** How high the rim is, that way round: 0 is south, a quarter east. */
const high = (a: number) => (3.5 - 1.7 * Math.cos(turnTo(a, Math.atan2(-1, -1.2))) + 0.5 * Math.sin(a * 5 + 1) + 0.4 * Math.sin(a * 11)) * (1 - gap(a));
const at = (a: number, d: number, y: number): P => [NEST[0] + Math.sin(a) * d, y, NEST[2] + Math.cos(a) * d];

/** Bundles of sticks that lean together over a doorway, tied where they cross; few of them on the side one has to see out by. */
function bower(m: Mason, r: Kit, id: string, tint: number, bare = 0) {
  const q = r.doors[id];
  m.at(q.at[0], q.at[1], q.at[2], q.yaw, () => {
    const n = chance(m, 0, 0, 0, 91),
      [w, h] = [q.wide / 2, q.high];
    for (const s of [-1, 1])
      for (let i = s === bare ? 4 : 0; i < 6; i++) {
        const out = w + 0.4 + i * 0.2 + n() * 0.2,
          z = 0.35 + (i % 3) * 0.42;
        m.bar([s * out, i < 2 ? 0 : -0.1, z], [s * (0.75 - i * 0.24), h + 0.9 + n() * 1.5, z + (n() - 0.5) * 0.5], 0.15 + n() * 0.07, { ...stick(shade(tint, 0.7 + n() * 0.6)), solid: 'wood' }, 5, 0.07);
      }
    for (const s of [-1, 1]) tube(m, [[s * 0.9, h + 0.5, 0.2], [s * 0.2, h + 1.15, 0.7], [s * 0.8, h + 0.6, 1.3]], 0.09, rope, { n: 5 });
    m.box(0, -0.1, 0.32, q.wide + 1.6, 0.12, 0.56, { ...lead, cell: 3 });
    c.lamp(m, r, w + 0.1, h - 0.4, 1.35, { kind: 'wall', color: k.hue.glow, reach: 9, power: 1.3 });
  });
}

/** Long willow rods go behind one stake and in front of the next. The big bank
 * carries the feet. Keep the weave tight to it, especially by the two openings. */
function basket(m: Mason) {
  const n = chance(m, 0, 0, 0, 451),
    colours = [0xc09f73, 0xebcea0, 0x93785a, 0xdcb37e, 0x90664d],
    count = 58, step = tau / count;
  for (let i = 0; i < count; i++) {
    const a = step * i, h = high(a);
    if (h < 0.5) continue;
    for (const outside of [false, true]) {
      const base = outside ? R1 + 0.25 : R0 + 0.03,
        top = outside ? 21.38 : 20.26;
      const stake = (t: number) => at(a + 0.022 * t, mix(base, top, t), t * h);
      tube(m, [stake(0), stake(0.6), stake(1), stake(1 + n() * 0.65 / h)], 0.105, { ...stick(0xaa855e), solid: 'wood' }, { n: 5 });
      if ((i & 1) !== 0) continue;
      const courses = outside ? 5 : 6;
      for (let j = 0; j < courses; j++) {
        const start = a - step * (1.08 + n() * 0.26), end = a + step * (1.08 + n() * 0.36);
        const pts: P[] = [];
        for (let k = 0; k <= 6; k++) {
          const u = mix(start, end, k / 6), hh = high(u);
          if (hh < 0.3) continue;
          const t = (j + (i % 4 ? 0.36 : 0.69) + Math.sin(u * 9 + j * 2) * 0.22) / courses,
            knee = outside ? 0.6 : 0.64,
            d = t < knee ? mix(base, outside ? R1 - 0.2 : R0 + 0.75, t / knee) : mix(outside ? R1 - 0.2 : R0 + 0.75, 20.9, (t - knee) / (1 - knee)),
            weave = 0.11 + 0.13 * Math.cos(u * count / 2 + j * Math.PI) - 0.19 * Math.abs(k / 3 - 1) ** 4;
          pts.push(at(u, d + (outside ? weave : -weave), hh * t - 0.04));
        }
        if (pts.length > 1) tube(m, pts, (t) => (0.085 + Math.min(4, h) * 0.022) * (1.1 - t * 0.5), { ...stick(colours[(i + j) % colours.length]), solid: 'wood' }, { n: 5 });
      }
    }
    for (let j = 0; j < 3; j++) {
      const u = a + step * n(), y = high(u);
      if (y < 0.5) continue;
      const p = at(u, 20.9, y - 0.35);
      m.card(...p, 1.9, 1.1, u + n() - 0.5, { tex: 'nesting', tint: 0xffdfa6 });
    }
  }
}

/** The tops of broken spars. A few are still in pairs, with the washing caught on the lines. */
function spars(m: Mason) {
  const tips: P[] = [];
  for (const [a, l, lean, w] of [[0.03, 9.6, -0.23, 0.34], [0.27, 13.8, -0.19, 0.48], [0.45, 10, -0.16, 0.32],
    [1.03, 12.6, 0.23, 0.38], [1.35, 15.4, 0.36, 0.47], [1.71, 9.7, 0.28, 0.34], [2.2, 7.6, -0.15, 0.25]] as const) {
    const line = spline([at(a, 20.6, 0.4), at(a + lean * 0.3, 21.4, l * 0.55), at(a + lean, 19.8, l)], 9);
    tube(m, line, (t) => w * (1 - 0.62 * t), { ...stick(0x99785f), solid: 'wood' }, { n: 8 });
    tips.push(line[8]);
    for (const t of [7, 8]) m.bar(line[t - 1], line[t], w * 0.68, t === 7 ? iron : rope, 8, w * 0.61);
  }
  for (const i of [0, 1, 3, 4]) {
    const line = sag(tips[i], tips[i + 1], i === 1 ? 1.8 : 1.1, 12);
    tube(m, line, 0.076, rope);
    for (const j of i === 1 ? [1, 5, 8] : [3, 6]) {
      const hem = (p: P, k: number): P => [p[0] + 0.44, p[1] - k, p[2] - 0.36];
      k.sail(m, line[j], line[j + 2], hem(line[j], 1.8 + i * 0.3), hem(line[j + 2], 1.7 + j * 0.13), { tint: j === 5 ? 0xb89383 : 0xc2c2b3, belly: 0.32 });
    }
  }
}

/** 56 x 44 x 56. */
export function roost(m: Mason, r: Kit) {
  r.mark('spawn.kr-9', -14.5, 2.03, -24.9, 0.59);
  r.mark('spawn.kr-10', -17.9, 0.04, 24.6, 2.4);
  bower(m, r, 'kr-9', 0xc8b8a0, 1);
  bower(m, r, 'kr-10', 0x8a7468);
  slab(m, -24, -27.96, 27, 28, 0, slates, { open: 's' });
  // A turned-up lip on the west. The last truss and its lower boards are scenery.
  m.box(-24.89, -0.17, 0, 1.84, 0.23, 55.8, lead);
  m.box(-25.68, -0.22, 0, 0.36, 0.56, 55.9, k.copper);
  tube(m, [[-25.68, 0.34, -27.96], [-25.68, 0.34, 27.96]], 0.09, k.copper, { n: 8 });
  for (let z = -27; z < 28; z += 4.5) {
    const y = 0.68 + 0.15 * Math.sin(z);
    m.box(-25.72, 0.19, z, 0.24, y - 0.06, 0.26, { ...stick(0x7d6254), solid: 'wood' });
    if (z < 27) tube(m, sag([-25.72, y, z], [-25.72, 0.68 + 0.15 * Math.sin(z + 4.5), z + 4.5], 0.14, 6), 0.07, { ...rope, solid: 'cloth' });
  }
  slab(m, -20, -27.95, -8, -23.8, 2, lead, { open: 'n' });
  for (const x of [-19.4, -17.48, -11.9, -8.6]) {
    m.box(x, -0.04, -24.32, 0.58, 1.98, 0.62, { ...stick(0x806b56), solid: 'wood' });
    m.box(x, 1.02, -24.32, 0.63, 0.16, 0.68, iron);
  }
  beam(m, [-20, 1.21, -24.31], [-8, 1.21, -24.31], 0.72, 0.28, { ...stick(0x906a52), solid: 'wood' });
  flight(m, [-14.7, 0, -20], [-14.7, 2, -23.9], 5, { ...stick(0xd4b893), solid: 'wood' }, 'lr');

  // The lining: straw, paler where it is lain on, and what has been fetched to go on it.
  const N = 72,
    n = chance(m, 0, 0, 0, 57);
  for (let i = 0; i < N; i++) {
    const [a, e] = [(i / N) * tau, ((i + 1) / N) * tau];
    for (const [d0, d1, tint] of [[2.9, 5, 0xffefc1], [5, 8, 0xffe9b4], [8, 12, 0xf2d397], [12, 16, 0xe8c48e], [16, R0 + 0.3, 0xc19a69]] as const) {
      const u = Math.round(tau * (d0 + d1) / 6) / N;
      m.quad(at(a, d0, 0.022), at(a, d1, 0.022), at(e, d1, 0.022), at(e, d0, 0.022),
        { ...straw, tint: shade(tint, 0.96 + n() * 0.08), solid: false },
        [[i * u, d0 / 3], [i * u, d1 / 3], [(i + 1) * u, d1 / 3], [(i + 1) * u, d0 / 3]]);
    }
  }
  for (const [a, d, w, l, tex, tint] of [[2.7, 12.6, 4.4, 3.2, 'quilt', 0xd8a890], [1.3, 14.6, 3.6, 4.6, 'awning', 0xc8c0b0], [-0.6, 13.6, 5, 3, 'awning', 0xe0d4c0], [4.4, 14.8, 3, 3, 'quilt', 0xa8b8c8], [0.35, 8.6, 2.6, 3.4, 'quilt', 0xc8b0a0], [3.6, 7.4, 2.8, 2.2, 'awning', 0xe8d0a8]] as const)
    m.at(...at(a, d, 0), a * 1.7, () => m.quad([-w / 2, 0.034, l / 2], [w / 2, 0.034, l / 2 - 0.4], [w / 2 - 0.3, 0.034, -l / 2], [-w / 2 + 0.2, 0.034, -l / 2 + 0.2], deco({ tex, tint, cell: 3 })));
  // The arm, and the boss on the end of it. Flush, all of it: somebody has to be able to fight here.
  const steel: Coat = { ...lead, tint: 0xc8c0b4, cell: 3 };
  beam(m, [4, -0.02, 2], [-0.9, -0.02, 27.4], 4.4, 0.12, steel);
  turned(m, 4, 0, 2, [[0, 3], [0.05, 2.94]], 20, steel, { caps: 'top' });
  for (let i = 0; i < 10; i++) turned(m, ...at((i / 10) * tau, 2.5, 0.04), [[0, 0.17], [0.05, 0.1]], 6, deco({ ...iron, tint: 0xd8d0c0, cell: 99 }), { caps: 'top' });
  for (const d of [2.13, 2.83]) tube(m, ring(4, 0.051, 2, d, { n: 48 }), 0.035, { ...k.copper, solid: false });
  r.mark('kite', ...NEST, GAPS[0][0]);
  r.mark('stitch', 4, 0.1, -4);
  // Pickup starts at 2 m. A held leap here tops out at 1.84, a forward turn clears it.
  r.mark('kr-lint-bow', NEST[0], 3.1, NEST[2]);

  // The rim: a bank one can't get up, inside and out.
  const S = 54;
  for (let i = 0; i < S; i++) {
    const [a, e] = [(i / S) * tau, ((i + 1) / S) * tau],
      [h, g] = [high(a), high(e)];
    if (h + g < 0.5) continue;
    const top = 20.9,
      row = (x: number, hh: number): P[] => [at(x, R0, -0.05), at(x, R0 + 0.75, hh * 0.64 - 0.05), at(x, top, hh - 0.05), at(x, R1 - 0.2, hh * 0.6 - 0.05), at(x, R1 + 0.3, -0.05)],
      [p, q] = [row(a, h), row(e, g)];
    p.slice(1).forEach((_, j) => m.quad(q[j], p[j], p[j + 1], q[j + 1], { ...straw, tint: [0xe0c484, 0xb89a68, 0x8c7458, 0x6c5c50][j], solid: 'wood' }));
  }
  basket(m);
  spars(m);
  // A ladder, a door, an oar: somebody will have looked for those.
  const ladder = (a: number, y: number, l: number) => {
    const [p, q] = [at(a - l / 44, 19.72, y), at(a + l / 44, 20.22, y + 1.5)];
    for (const [i, end] of [[-1, p], [1, q]] as const) {
      const point = a + i * l / 44;
      m.bar(at(point, 20.6, 0.1), [end[0], end[1] + 0.78, end[2]], 0.12, { ...stick(0x836343), solid: 'wood' });
      tube(m, ring(end[0], end[1], end[2], 0.135, { turns: 3, rise: 0.22, n: 21 }), 0.042, rope);
    }
    for (const s of [0, 0.62]) m.bar([p[0], p[1] + s, p[2]], [q[0], q[1] + s, q[2]], 0.07, stick(0xf4e8cc), 5);
    for (let i = 1; i < 9; i++) m.bar([mix(p[0], q[0], i / 9), mix(p[1], q[1], i / 9), mix(p[2], q[2], i / 9)], [mix(p[0], q[0], i / 9), mix(p[1], q[1], i / 9) + 0.62, mix(p[2], q[2], i / 9)], 0.05, stick(0xf4e8cc), 4);
  };
  ladder(1.05, 3.5, 7);
  ladder(-1.25, 1.6, 6);
  m.at(...at(2.35, 19.6, 1.2), 2.35 + Math.PI, () => {
    m.quad([-0.8, 0, 0.2], [0.8, 0.3, 0.2], [0.55, 2.7, -0.7], [-1, 2.4, -0.7], { ...stick(0x7fb0c8), cell: 3 });
    m.bar([0.4, 1.4, -0.1], [0.44, 1.42, 0.1], 0.08, deco({ ...iron, tint: 0xffe0a0, cell: 99 }), 6);
  });
  // Washing, over the top of it.
  for (const [a, tint] of [[0.8, 0xf4ecdc], [1.5, 0xd86850], [-1.5, 0xe8dcc4], [2.8, 0x9ab0c0], [0.3, 0xf0e0c0]] as const) {
    const h = high(a);
    m.quad(at(a - 0.05, R0 + 0.42, h * 0.34), at(a + 0.05, R0 + 0.42, h * 0.3), at(a + 0.045, 20.7, h + 0.14), at(a - 0.05, 20.7, h + 0.1), { tex: 'rag', tint, solid: false, double: true, cell: 3 });
  }
  // The straw blows out of both gaps, thinning to an occasional blade on the wet roof.
  for (const [g, w] of GAPS) {
    for (let i = 0; i < 90; i++) {
      const a = g + (0.5 - n()) * w * 2.2, d = 18.6 + 6.5 * n() ** 2,
        p = at(a, d, 0.035), l = 0.18 + n() * 0.7;
      m.bar(p, at(a + (n() - 0.5) * 0.03, d + l, 0.045), 0.022, { ...stick(n() > 0.5 ? 0xffecba : 0xc4a172), tex: 'bentStraw' }, 3, 0.009);
    }
  }
  // The end of the string on the reel next door. This is where it was let go to.
  tube(m, spline([[-14.4, 2.06, -27.9], [-14, 2.06, -25], [-14.1, 2.07, -23.8], [-14.2, 1.27, -22], [-13.8, 0.07, -18.6], [-10.6, 0.07, -15.4], [-9.4, 0.07, -11.4], [-6.2, 0.07, -8.8], [-4.8, 0.07, -5.4]], 22), 0.067, { ...rope, glow: 0.18 }, { n: 5, caps: false });
  for (const s of [-0.5, 0, 0.5]) m.bar([-4.8, 0.07, -5.4], [-4.6 + s * 0.7, 0.08, -4.7 + Math.abs(s) * 0.3], 0.03, rope, 3, 0.01);
  // The roof it is on.
  rod(m, r, -22.4, 0, 6, 6);
  rod(m, r, 25.6, 0, -19.6, 7, 0.1);
  k.stackpots(m, 22, 0, -21.6, 5, { pots: 4 });
  k.stackpots(m, -22.4, 0, -18.4, 4.2, { yaw: Math.PI / 2, pots: 2 });
  b.cable(m, [-22.4, 5.6, 6], [-17.4, 2.2, 6.4], { r: 0.05, sag: 0.3, bare: 'ab', hold: false, coat: bears.rope });
  m.lamp(2, 7, 0, 0xffedce, 19, 1.35);
}
