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
import { spline } from './turns';

const tau = Math.PI * 2;
/** Its middle; and from the inner foot of the rim outwards. */
export const NEST: P = [4, 0, 2];
const R0 = 18.7,
  R1 = 22.6,
  /** Two ways in: towards the two doors. */
  GAPS: [number, number][] = [[Math.atan2(-18.7, -22), 0.2], [Math.atan2(-20.5, 21), 0.17]];
const straw: Coat = { tex: 'wool', tint: 0xf0d896, solid: 'earth', foot: 0, cell: 3 },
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
        m.bar([s * out, i < 2 ? 0 : -0.1, z], [s * (0.75 - i * 0.24), h + 0.9 + n() * 1.5, z + (n() - 0.5) * 0.5], 0.15 + n() * 0.07, { ...stick(shade(tint, 0.7 + n() * 0.6)), solid: i < 3 ? 'wood' : false }, 5, 0.07);
      }
    for (const s of [-1, 1]) tube(m, [[s * 0.9, h + 0.5, 0.2], [s * 0.2, h + 1.15, 0.7], [s * 0.8, h + 0.6, 1.3]], 0.09, rope, { n: 5 });
    m.box(0, -0.1, 0.32, q.wide + 1.6, 0.12, 0.56, { ...lead, cell: 3 });
    c.lamp(m, r, w + 0.1, h - 0.4, 1.35, { kind: 'wall', color: k.hue.glow, reach: 9, power: 1.3 });
  });
}

/** 56 x 44 x 56. */
export function roost(m: Mason, r: Kit) {
  bower(m, r, 'kr-9', 0xc8b8a0, 1);
  bower(m, r, 'kr-10', 0x8a7468);
  slab(m, -24, -24, 27, 28, 0, slates, { open: 's' });
  slab(m, -20, -27.95, -8, -23.8, 2, lead, { open: 'n' });
  flight(m, [-14.7, 0, -20], [-14.7, 2, -23.9], 5, lead);

  // The lining: straw, paler where it is lain on, and what has been fetched to go on it.
  const N = 40,
    n = chance(m, 0, 0, 0, 57);
  for (let i = 0; i < N; i++) {
    const [a, e] = [(i / N) * tau, ((i + 1) / N) * tau];
    for (const [d0, d1, tint] of [[2.9, 8, 0xfff0bc], [8, 14, 0xf4dea0], [14, R0 + 0.3, 0xdcc080]] as const) m.quad(at(a, d0, 0.022), at(a, d1, 0.022), at(e, d1, 0.022), at(e, d0, 0.022), deco({ ...straw, tint: shade(tint, 0.94 + n() * 0.12) }));
  }
  for (const [a, d, w, l, tex, tint] of [[2.7, 12.6, 4.4, 3.2, 'quilt', 0xd8a890], [1.3, 14.6, 3.6, 4.6, 'awning', 0xc8c0b0], [-0.6, 13.6, 5, 3, 'awning', 0xe0d4c0], [4.4, 14.8, 3, 3, 'quilt', 0xa8b8c8], [0.35, 8.6, 2.6, 3.4, 'quilt', 0xc8b0a0], [3.6, 7.4, 2.8, 2.2, 'awning', 0xe8d0a8]] as const)
    m.at(...at(a, d, 0), a * 1.7, () => m.quad([-w / 2, 0.034, l / 2], [w / 2, 0.034, l / 2 - 0.4], [w / 2 - 0.3, 0.034, -l / 2], [-w / 2 + 0.2, 0.034, -l / 2 + 0.2], deco({ tex, tint, cell: 3 })));
  // The arm, and the boss on the end of it. Flush, all of it: somebody has to be able to fight here.
  const steel: Coat = { ...lead, tint: 0xc8c0b4, cell: 3 };
  beam(m, [4, -0.02, 2], [-0.9, -0.02, 27.4], 4.4, 0.12, steel);
  turned(m, 4, 0, 2, [[0, 3], [0.05, 2.94]], 20, steel, { caps: 'top' });
  for (let i = 0; i < 10; i++) turned(m, ...at((i / 10) * tau, 2.5, 0.04), [[0, 0.17], [0.05, 0.1]], 6, deco({ ...iron, tint: 0xd8d0c0, cell: 99 }), { caps: 'top' });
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
  // What it is built of. Long things, laid round, each over the last.
  const TINTS = [0xf0e4d0, 0xb8a890, 0x8a7460, 0xd8c8b0, 0x6c5c54, 0xc89878];
  for (let i = 0; i < 92; i++) {
    const a = (i / 92) * tau + n() * 0.06,
      h = high(a),
      l = 2.4 + n() * 3.4,
      t = (n() - 0.5) * 0.9,
      d = R0 + 0.7 + n() * 3,
      up = h * (0.35 + n() * 0.75);
    if (gap(a) > 0.02 || gap(a + l / 24) > 0.4 || gap(a - l / 24) > 0.4) continue;
    const p = at(a - (l * 0.5) / d, d + t, Math.max(0.1, up - n() * 1.2)),
      q = at(a + (l * 0.5) / d, d - t, up + n() * 1.1);
    m.bar(p, q, 0.12 + n() * 0.17, stick(TINTS[i % 6]), 5, 0.07 + n() * 0.08);
  }
  // The largest stand up out of it behind, like the ribs of something: from the door they are round the Kite's shoulders.
  for (const [a, l, lean, w] of [[0.62, 9.6, 0.2, 0.34], [0.95, 13.4, 0.34, 0.44], [1.32, 11, -0.16, 0.36], [1.75, 8.4, 0.3, 0.3], [0.2, 7.4, -0.3, 0.28], [2.2, 6.4, -0.24, 0.26]] as const)
    tube(m, spline([at(a, 20.6, 0.4), at(a + lean * 0.3, 21.4, l * 0.55), at(a + lean, 19.8, l)], 7), (t) => w * (1 - 0.7 * t), stick(0x7c6858), { n: 6 });
  // A ladder, a door, an oar: somebody will have looked for those.
  const ladder = (a: number, y: number, l: number) => {
    const [p, q] = [at(a - l / 44, 20.2, y), at(a + l / 44, 20.8, y + 1.5)];
    for (const s of [0, 0.62]) m.bar([p[0], p[1] + s, p[2]], [q[0], q[1] + s, q[2]], 0.07, stick(0xf4e8cc), 5);
    for (let i = 1; i < 9; i++) m.bar([mix(p[0], q[0], i / 9), mix(p[1], q[1], i / 9), mix(p[2], q[2], i / 9)], [mix(p[0], q[0], i / 9), mix(p[1], q[1], i / 9) + 0.62, mix(p[2], q[2], i / 9)], 0.05, stick(0xf4e8cc), 4);
  };
  ladder(1.05, 3.1, 7);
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
  // The end of the string on the reel next door. This is where it was let go to.
  tube(m, spline([[-14.4, 2.06, -27.9], [-14, 2.06, -25], [-14.2, 1.1, -22], [-13.8, 0.07, -18.6], [-10.6, 0.07, -15.4], [-9.4, 0.07, -11.4], [-6.2, 0.07, -8.8], [-4.8, 0.07, -5.4]], 22), 0.06, rope, { n: 4, caps: false });
  for (const s of [-0.5, 0, 0.5]) m.bar([-4.8, 0.07, -5.4], [-4.6 + s * 0.7, 0.08, -4.7 + Math.abs(s) * 0.3], 0.03, rope, 3, 0.01);
  // The roof it is on.
  rod(m, r, -22.4, 0, 6, 6);
  rod(m, r, 25.6, 0, -19.6, 7, 0.1);
  k.stackpots(m, 22, 0, -21.6, 5, { pots: 4 });
  k.stackpots(m, -22.4, 0, -18.4, 4.2, { yaw: Math.PI / 2, pots: 2 });
  b.cable(m, [-22.4, 5.6, 6], [-17.4, 2.2, 6.4], { r: 0.05, sag: 0.3, bare: 'ab', hold: false, coat: bears.rope });
  m.lamp(4, 9, 2, 0xffe8c0, 34, 0.8);
}
