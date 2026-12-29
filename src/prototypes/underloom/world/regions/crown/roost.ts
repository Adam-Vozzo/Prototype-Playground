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
    colours = [0x594752, 0x90776a, 0x473746, 0x665867, 0x30293a],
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
  // Two wet withies twisted together, disappearing into the bank at each gap.
  for (const side of [-1, 1]) {
    const pts: P[] = [];
    for (let i = 0; i <= 216; i++) {
      const a = tau * i / 216, h = high(a);
      if (h > 0.65) {
        pts.push(at(a, 20.52 + side * 0.15 * Math.sin(27 * a), h - 0.17 + side * 0.15 * Math.cos(27 * a)));
      }
      if (h <= 0.65 || i === 216) {
        if (pts.length > 1) tube(m, pts, 0.16, { ...stick(side > 0 ? 0x9c99a4 : 0x594a55), glow: 0.12 }, { n: 5 });
        pts.length = 0;
      }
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
  // One whole mainsail for a bedspread. Both clews snagged high,
  // the middle tucked down into the wicker under the tail.
  for (const i of [1, 4]) sailcloth(m, tips[i], i === 1 ? -1 : 1);
  for (const i of [0, 4]) {
    const line = sag(tips[i], tips[i + 1], 1.1, 12);
    tube(m, line, 0.076, rope);
    for (const j of [3, 6]) {
      const hem = (p: P, k: number): P => [p[0] + 0.44, p[1] - k, p[2] - 0.36];
      k.sail(m, line[j], line[j + 2], hem(line[j], 1.8 + i * 0.3), hem(line[j + 2], 1.7 + j * 0.13), { tint: 0xe6d1a3, belly: 0.32 });
    }
  }
}

function sailcloth(m: Mason, tip: P, side: number) {
  const red: Coat = { tex: 'rag', double: true, uv: 2, cell: 99, solid: false, glow: 0.68 };
  const a = Math.atan2(tip[0] - NEST[0], tip[2] - NEST[2]);
  const radius = Math.hypot(tip[0] - NEST[0], tip[2] - NEST[2]);
  // u runs along the upper hem from the dip to the spar, v down
  // over a roll of sail and into the twigs. The outer corners flare.
  function cloth(u: number, v: number): P {
    const angle = mix(0.59, a, u) + side * 0.34 * u * u * v;
    const bow = Math.sin(Math.PI * u), belly = Math.sin(Math.PI * v);
    const lip = mix(high(0.59) + 0.4, tip[1], u) - 1.58 * bow;
    const d = mix(mix(20.28, radius, u) - 0.65 * bow, 19.55, v);
    return at(angle, d - belly * (1.28 + 0.32 * Math.cos(10 * Math.PI * u)),
      mix(lip, high(angle) * (0.36 + 0.12 * Math.cos(8 * Math.PI * u)), v));
  }
  const rows = [0, 0.045, 0.074, 0.14, 0.26, 0.42, 0.56, 0.68, 0.75, 0.79, 0.94, 1];
  const gold = 0xffcf81, wine = 0x83223b;
  for (let i = 0; i < 40; i++) {
    const u = i / 40, w = (i + 1) / 40;
    for (let j = 1; j < rows.length; j++) {
      const v = rows[j - 1], t = rows[j];
      const tint = j === 2 || j === 9 ? gold : j === 1 || j === 11 ? wine
        : shade(i % 8 < 4 ? 0xff3929 : 0xe82b33, 0.65 + 0.35 * Math.sin(i * Math.PI / 8) ** 2);
      m.quad(cloth(u, v), cloth(w, v), cloth(w, t), cloth(u, t), { ...red, tint },
        [[u * 6, v * 4], [w * 6, v * 4], [w * 6, t * 4], [u * 6, t * 4]]);
    }
  }
  for (const v of [0, 0.95]) tube(m, Array.from({ length: 41 }, (_, i) => cloth(i / 40, v)), 0.103, rope, { n: 5 });
  // Reinforced diamonds, each the size of a door.
  for (const u of [0.27, 0.58, 0.859]) {
    const seam: P[] = [];
    for (let k = 0; k <= 16; k++) {
      const x = Math.abs(8 - k) / 4 - 1;
      seam.push(cloth(u + x * 0.111, 0.426 + Math.sign(k - 8) * (1 - Math.abs(x)) * 0.257));
    }
    tube(m, seam, 0.103, { ...rope, glow: 0.67, tint: gold }, { n: 5, caps: false });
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

  const n = chance(m, 0, 0, 0, 57);
  lining(m);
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
    p.slice(1).forEach((_, j) => m.quad(q[j], p[j], p[j + 1], q[j + 1], { ...straw, tint: [0x685462, 0x3b344a, 0x30293a, 0x493643][j], solid: 'wood' }));
  }
  // Split ends projecting above the skyline. Each one starts in the weave.
  const split = chance(m, 0, 0, 0, 769);
  for (let j = 0; j < 122; j++) {
    const a = j * tau / 122, h = high(a);
    if (h < 1) continue;
    const side = j % 3 ? 1 : -1;
    m.bar(at(a, 20.85, h - 0.64), at(a + side * (0.09 + split() * 0.14), 20.95 + split() * 0.44, h + 0.3 + split() ** 3 * 1.65),
      0.09 + split() * 0.1, stick(j % 3 ? 0x483127 : 0x705036), 5, 0.024);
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
  for (const a of [0.4, 1.9, 3.1, 5]) m.lamp(...at(a, 17, 5.5), 0xaacfff, 10, 2.25);
  // A warm patch behind the spread wings, with a little reflected light under the bill.
  m.lamp(8, 5.3, 7, 0xffedc2, 15, 2.9);
  m.lamp(1, 3.4, -2, 0xffe4ba, 8, 1.65);
}

/** The nest is worn right down to the rivet. Loose straw drifts into the
 * lee of the bank. The iron, the trailing string and both gaps stay clear. */
function lining(m: Mason) {
  const n = chance(m, 4, 0, 2, 119), count = 72;
  const rise = (a: number, d: number) => {
    const track = Math.min(1, Math.max(0, (Math.abs(turnTo(a, -0.19)) * d - 2.4) / 2.2));
    const drift = 0.56 + 0.23 * Math.sin(5 * a + d * 0.48) + 0.16 * Math.sin(11 * a + d * 1.27);
    // Tamp the bed in centimetre layers. The centre stays flat against the iron.
    const depth = track * (1 - gap(a)) * drift * (Math.max(0, d - 5) / 14) ** 2;
    return 0.02 + Math.round(49 * depth) * 0.01;
  };
  const bed = (a: number, d: number, y = 0) => at(a, d, rise(a, d) + y);
  const rows = [2.94, 4.5, 6, 8, 10, 12.3, 14, 15.7, 17, 18, 18.98];
  // Uneven, light-catching courses, with the straw running round the hollow.
  const spoke = (i: number, j: number): [number, number] => {
    const a = tau * i / count, d = rows[j];
    return [a, j && j < rows.length - 1 ? d + 0.46 * Math.sin(3 * a + 0.5 * j) + 0.25 * Math.cos(8 * a - j) : d];
  };
  const tints = [0x34232a, 0x533330, 0x956247, 0xc39261, 0xe5c58a, 0xf2dbab, 0xc6975e, 0xd3a86d, 0x8d633e, 0x513224, 0x38211f];
  // Use the same colour on both sides of a joint. Lighter tongues of
  // straw run in towards the bird where its feet have raked the bed.
  const colour = (a: number, j: number) => shade(tints[j],
    1 + 0.13 * Math.sin(7 * a + j) + 0.11 * Math.sin(13 * a - j * 0.66));
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < rows.length - 1; j++) {
      const points = [spoke(i, j), spoke(i, j + 1), spoke(i + 1, j + 1), spoke(i + 1, j)];
      const u = Math.round(tau * (rows[j] + rows[j + 1]) / 6);
      m.quad(bed(...points[0]), bed(...points[1]), bed(...points[2]), bed(...points[3]),
        { ...straw, tint: 0xffffff }, points.map(([a, d]) => [a * u / tau, d / 3]),
        { tint: points.map(([a], k) => colour(a, k === 1 || k === 2 ? j + 1 : j)) });
    }
  }
  // Frayed wisps over the seams, heavy at one end, fanning out at the
  // other. These sit a finger above the bedding and carry no weight.
  const wisps = chance(m, 4, 0, 2, 183);
  for (let i = 0; i < 390; i++) {
    const j = 1 + i % 6, a = tau * wisps(), d = rows[j] + wisps() - 0.5;
    const length = 0.78 + wisps() * 1.64, sweep = (wisps() - 0.35) * 2;
    const tint = shade(tints[j + (i % 4 ? 1 : 0)], 0.84 + wisps() * 0.38);
    for (let k = 0; k < 4; k++) {
      const b = a + k * 0.12 / d, l = length * (0.56 + wisps() * 0.44);
      const foot = bed(b, Math.max(3.02, d - 0.56 * l), 0.014 + k * 0.005);
      const tip = bed(b + (sweep + k * 0.05) / d, d + 0.44 * l, 0.014 + k * 0.005);
      const dx = tip[0] - foot[0], dz = tip[2] - foot[2];
      const edge = (w: number): P => [
        foot[0] + dx * 0.39 + dz * w, foot[1] * 0.61 + tip[1] * 0.39 + 0.06, foot[2] + dz * 0.39 - dx * w,
      ];
      m.quad(foot, edge(-0.043), tip, edge(0.052),
        deco({ ...straw, cell: 99, tint: shade(tint, 0.82 + wisps() * 0.34) }));
    }
  }
  // Torn swathes with their dark cut edges facing the hollow. Only litter:
  // the ground and the track across the iron have exactly their old shape.
  const litter = chance(m, 0, 0, 0, 768);
  for (let i = 0; i < 142; i++) {
    const a = tau * litter(), d = 8.6 + litter() * 9.45, length = (2.2 + litter() * 3.6) / d;
    if (gap(a + length / 2) > 0 || Math.abs(turnTo(a + length / 2, -0.19)) * d < 4.4) continue;
    const wide = 0.48 + litter() * 0.85, deep = (d - 6) * (0.012 + litter() * 0.019);
    const tuft = (u: number, side: number) => bed(a + length * u, d + side * wide + 0.42 * Math.sin(a * 10 + 3 * u),
      0.018 + deep * Math.sin(Math.PI * u) * (side ? 0.16 : 1));
    const coat = deco({ ...straw, tint: [0xffe1a2, 0xdcad70, 0xd1af7a, 0xb9915a][i % 4], cell: 99 });
    for (let j = 0; j < 5; j++) {
      const u = j / 5, v = (j + 1) / 5;
      const p = tuft(u, 0), q = tuft(v, 0);
      m.quad(p, tuft(u, 1), tuft(v, 1), q, coat, [[u, 0], [u, 0.5], [v, 0.5], [v, 0]]);
      m.quad(p, q, [q[0], q[1] - deep, q[2]], [p[0], p[1] - deep, p[2]], { ...coat, tint: 0x492f26 });
    }
    for (let j = 0; j < 12; j++) {
      const u = 0.2 + litter() * 0.63;
      const p = tuft(u, 0), q = tuft(u + 0.05, 0), end = bed(a + (u + litter() * 0.32) * length, d - 0.25 - litter() * 0.65, 0.04);
      m.tri(p, q, end, { ...coat, tint: j % 3 ? 0xf0cb89 : 0x8b5834 });
    }
  }
  // Flattened swathes in the middle, longer stalks piled against the weave.
  for (let i = 0; i < 275; i++) {
    const a = n() * tau, d = 4 + 14 * Math.sqrt(n());
    if (gap(a) > 0.3 || Math.abs(turnTo(a, -0.19)) * d < 2.3) continue;
    const tint = [0xe9c57c, 0x9a7851, 0xffebbb, 0xffdfa1, 0xbb9354][i % 5];
    for (let j = 0; j < 4; j++) {
      const b = a + n() * 0.065, r = d + n() * 0.33, l = (0.52 + n() * 1.36) / r;
      const knee = bed(b + l * 0.58, r + n() * 0.16, 0.03 + n() * (d > 14 ? 0.13 : 0.04));
      const stalk = deco({ ...straw, cell: 99, solid: false, tint: shade(tint, 0.88 + 0.24 * n()) });
      m.tri(knee, bed(b, r, 0.01), bed(b + l * 0.58, r + 0.21, 0.035), stalk);
      m.tri(bed(b + l, r + 0.14, 0.008), knee, bed(b + l * 0.58, r + 0.21, 0.035), stalk);
    }
  }
  // Corners of bedding caught beneath the straw, turning back at the seams.
  for (const [a, d, w, l, tex, tint] of [[2.7, 13.5, 4.4, 3.2, 'quilt', 0xd69e87], [1.3, 15.3, 3.6, 4.6, 'awning', 0x95a7ac], [-0.6, 14.7, 5, 3, 'awning', 0xe0d4c0], [4.4, 15.8, 3, 3, 'quilt', 0x8199a6], [0.48, 10, 2.6, 3.4, 'quilt', 0xc39476]] as const) {
    const corner = (u: number, v: number) => bed(a + ((u - 0.5) * w + v) / d, d + (v - 0.5) * l - 0.7 * u,
      0.065 + 0.056 * Math.sin(12 * u + 5 * v) + 0.16 * u ** 4 * v ** 3);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) {
      const u = i / 8, v = j / 5;
      m.quad(corner(u, v), corner(u, v + 0.2), corner(u + 0.125, v + 0.2), corner(u + 0.125, v), deco({ tex, tint, cell: 3 }),
        [[u, v], [u, v + 0.2], [u + 0.125, v + 0.2], [u + 0.125, v]]);
    }
    tube(m, Array.from({ length: 9 }, (_, j) => corner(j / 8, 1)), 0.053, rope, { n: 5 });
  }
  // Brass buttons, still joined by a thread.
  for (const [a, d, s] of [[-1.96, 12.5, 0.62], [-1.86, 13.4, 0.48], [0.88, 14, 0.86]]) {
    const [x, y, z] = bed(a, d);
    turned(m, x, y, z, [[-0.12, s], [0.07, s], [0.13, s * 0.9], [0.06, s * 0.78]], 16, deco({ ...iron, solid: false, tint: 0xffbf6c }), { caps: 'top' });
    for (const e of [-1, 1]) for (const f of [-1, 1])
      m.bar([x + e * s * 0.24, y + 0.05, z + f * s * 0.24], [x + e * s * 0.24, y + 0.07, z + f * s * 0.24], s * 0.12, stick(0x463631), 6);
  }
  tube(m, [bed(-1.96, 12.5, 0.09), bed(-1.9, 12.85, 0.16), bed(-1.86, 13.4, 0.1)], 0.04, rope);
}
