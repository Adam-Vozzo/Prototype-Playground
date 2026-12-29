/** What the Nibs have hung up to air, and what has been left in the wind. */
import { c, type Coat, type Mason, type P, type ShapeKit } from './bits';

const rope: Coat = { tex: 'twist', tint: 0xe19d66, solid: false, glow: 0.36, cell: 99 };
const bone: Coat = { tex: 'plank', tint: 0xffcc83, solid: false, glow: 0.54, cell: 99 };
const iron: Coat = { tex: 'plain', tint: 0x602f45, solid: false, glow: 0.26 };
const cotton: Coat = { tex: 'roving', tint: 0xfff1d0, solid: false, double: true, glow: 0.45, cell: 99 };

function button(m: Mason, x: number, y: number, z: number, h: number, tint: number) {
  const on = (u: number, v: number, d: number): P => [x + h * u, y + h * v, z + h * d];
  const face = { ...bone, tint };
  m.bar(on(0, 0, -0.13), on(0, 0, 0), h, face, 18);
  c.tube(m, c.ring(x, y, z, h * 0.93, { n: 18, up: true }), h * 0.075, bone, { n: 5, caps: false });
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) m.bar(on(s * 0.25, t * 0.25, 0), on(s * 0.25, t * 0.25, 0.03), 0.107 * h, iron, 8);
    c.tube(m, [on(-0.25, 0.25 * s, 0.03), on(0, 0, 0.14 + s * 0.063), on(0.25, -0.25 * s, 0.03)], h * 0.052, rope, { n: 5 });
  }
}

/** A broken rosary of coat buttons. Washing rather too small for the line. */
export function line(m: Mason, r: ShapeKit, bed: (x: number, z: number) => number) {
  r.mark('spawn.th-6', -15.47, 0.23, 14.04, 2.41);
  r.mark('spawn.th-12', 15.43, 8.11, -1.03, -1.84);
  const toes = [[-13.6, 7], [-3, 6.6], [3.6, 10.4], [-9, -3.4]];
  for (const [x, z] of toes) {
    // Leave headroom even on the uphill side of the cuff.
    const h = Math.max(...[-1.2, 0, 1.2].flatMap(dx => [-0.5, 0, 0.65].map(dz => bed(x + dx, z + dz)))) + 0.86;
    for (const s of [-1, 1]) {
      const a = x + s * 0.89;
      m.bar([a, bed(a, z) - 0.1, z], [a, h + 1.09, z], 0.059, iron, 6);
      m.bar([a, h + 1.02, z], [a, h + 1.13, z], 0.096, bone, 8);
    }
    // Eaves made from the cuff of a mitten.
    const p = (i: number, d: number): P => [x + 0.97 * Math.sin(i * Math.PI / 18), h + 0.88 + 0.53 * Math.cos(i * Math.PI / 18) - 0.19 * d, z - 0.27 + d * 0.72];
    for (let j = -9; j < 9; j++) {
      const coat = j % 4 < 2 ? cotton : { ...cotton, tint: 0xdb784f };
      m.quad(p(j, 0), p(j + 1, 0), p(j + 1, 1), p(j, 1), coat);
    }
    c.tube(m, Array.from({ length: 19 }, (_, i) => p(i - 9, 1)), 0.054, rope, { n: 4 });
    m.lamp(x, h + 0.67, z + 0.39, 0xff923c, 3.2, 3.5);
  }
  // The big buttons pinch the quilt to the head of the bed.
  for (const [x, y, z, rad, tint] of [[-11, 10.7, -16.33, 3.06, 0x347584], [-4, 7.32, -16.31, 2.15, 0xa25738], [4.2, 10.8, -16.3, 2.65, 0x617941]]) {
    button(m, x, y, z, rad, tint);
    m.bar([x, y, z - 1.23], [x, y, z - 0.08], 0.32, iron, 8);
    const pull: P[] = [];
    for (let i = 0; i < 11; i++) pull.push([x + 0.5 * Math.sin(i * 0.64), y + i * (19.5 - y) / 10, z - 0.65 + Math.sin(i * 0.3) * 0.23]);
    c.tube(m, pull, 0.21, rope, { n: 6 });
  }
  const lineAt = (t: number): P => [-14.6 + 21.8 * t, 9.63 - 2.42 * Math.sin(Math.PI * t), 2.6 - 5.4 * t];
  for (const i of [0, 1]) {
    const [x, y, z] = lineAt(i);
    m.bar([x, y - 0.25, z], [x, 18.96, z], 0.093, rope, 6);
    button(m, x, y, z + 0.13, 0.47, 0x6b917c);
  }
  c.tube(m, Array.from({ length: 29 }, (_, i) => lineAt(i / 28)), 0.047, rope, { n: 5 });
  for (let i = 0; i < 12; i++) {
    if (i === 3 || i === 9) continue;
    const t = 0.06 + i * 0.079;
    const [x, y, z] = lineAt(t), h = 0.78 + (i % 3) * 0.21;
    const point = (u: number, v: number): P => [x + u + v * 0.18, y - h * v, z - u * 0.25 + v * v * 0.31];
    const coat = { ...cotton, tint: [0xdd7755, 0xffdc90, 0x529398, 0xf4b598][i % 4], sway: true };
    for (const [a, b, l] of [[0, 0.18, 0.36], [0.18, 0.71, 0.29], [0.71, 0.98, 0.35]])
      m.quad(point(-l, a), point(l, a), point(l, b), point(-l, b), a ? coat : cotton);
    m.bar(point(0, -0.17), point(0, 0.27), 0.063, bone, 5);
  }
  r.halo(-4, 8.6, -15.6, 0xffca83, 6, 0.23, 0);
}

/** The road has been passed through a comb. Five of its eyes still carry flags. */
export function flags(m: Mason, r: ShapeKit, road: P[]) {
  r.mark('spawn.th-7', -19.33, 0.38, -0.77, 1.91);
  r.mark('spawn.th-13', 18.22, 1.83, -17.48, -0.27);
  r.mark('spawn.dr-road', 17.25, 26.16, 18.67, -2.78);
  const indigo = { ...rope, tint: 0x493767, glow: 0.28 };
  const binding = { ...cotton, tint: 0xde3437, glow: 0.51 };
  for (const fraction of [0.108, 0.242, 0.409, 0.606, 0.85]) {
    const i = Math.round(fraction * (road.length - 1)), [x, y, z] = road[i];
    const [a, , b] = road[i - 1], [u, , v] = road[i + 1];
    const yaw = Math.atan2(u - a, v - b);
    m.at(x, y, z, yaw, () => {
      // The bent needles run round the outside of the braid.
      const top = (t: number): P => [2.52 * Math.cos(t), 3.44 + 1.91 * Math.sin(t), 0];
      const hoop: P[] = [[-2.42, -0.36, 0], [-2.52, 1.4, 0], ...Array.from({ length: 17 }, (_, j) => top((16 - j) * Math.PI / 16)), [2.52, 1.4, 0], [2.42, -0.36, 0]];
      c.tube(m, hoop, 0.109, indigo, { n: 7 });
      for (const s of [-1, 1]) {
        m.bar([s * 2.29, -0.32, 0], [s * 2.56, -0.32, 0], 0.19, rope, 8);
        for (let j = 0; j < 6; j++) m.bar([s * 2.52, 2.38 + j * 0.13, 0], [s * 2.52, 2.505 + j * 0.13, 0], 0.16, j % 3 ? binding : bone, 7);
        const fly = (t: number, h: number): P => [s * (2.55 + t * 0.84), 2.94 + Math.sin(t * 6.3) * 0.17 + 0.136 * t - h * (0.48 - 0.24 * t), t * 2.13];
        for (let j = 0; j < 10; j++) m.quad(fly(j / 10, 0), fly(j / 10, 1), fly((j + 1) / 10, 1), fly((j + 1) / 10, 0), { ...binding, sway: true });
      }
      m.bar([0, 4.53, 0], [0, 5.41, 0], 0.045, indigo, 6);
      c.turned(m, 0, 4.21, 0, [[0, 0.087], [0.12, 0.24], [0.41, 0.22], [0.51, 0.066]], 9, { ...bone, tint: 0xffc056, glow: 1.28 });
    });
    m.lamp(x, y + 3.95, z, 0xff9d45, 6.3, 2.73);
  }
}
