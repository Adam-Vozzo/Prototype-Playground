/**
 * The Storm Cellar: a round vault under the slates, and in the middle of it one bottle as big as a house, with a whole thunderstorm put down in it. Round the walls,
 * in bins, the small ones: four hundred flashes, dated. All the light there is comes out of glass.
 *
 *   north-east   the hatch, and a brick passage that opens into the vault
 *   middle       the demijohn on its cradle. Under it one can lie flat, and nothing that is let go in here reaches there
 *   round it     steps up to its neck. On the cork stands the one that never struck (mark 'last')
 */
import { bears, beam, c, chance, dark, deco, duck, iron, k, lead, mix, shade, timber, tube, turned, type Coat, type Kit, type Mason, type P } from './roof';
import { ring } from '../../kits/line';
import { round, way } from './turns';

const tau = Math.PI * 2;
/** The big bottle: its middle, how high its cradle is, and its shape from there up. */
export const C: P = [3, 0, 1.6],
  LIFT = 1.75,
  // Height, radius, and where the blower rolled the foot and lip back on themselves.
  GLASS = [
    [0, 1.72, 1], [0.09, 2.18, 1], [0.23, 2.44, 0.45], [0.51, 2.79], [0.94, 3.08],
    [1.57, 3.29], [2.24, 3.36], [2.94, 3.29], [3.52, 3.14], [4.05, 2.87], [4.58, 2.43],
    [5.05, 1.83], [5.43, 1.27], [5.72, 1.03], [6.06, 0.92], [6.68, 0.9],
    [6.82, 0.99, 0.6], [6.9, 1.073, 1], [7.13, 1.074, 1], [7.21, 0.98, 1], [7.18, 0.88, 1],
  ],
  CORK = LIFT + 7.5;
/** The vault, seen from above: half as wide as this, x and z; its bins go in another metre. */
const [RX, RZ, SPRING, TOP] = [10.8, 8.8, 5.6, 11.8];
/** Where the passage comes in, as far round as that. */
const IN: [number, number] = [-0.98, -0.1];
const brick: Coat = { tex: 'ruinbrick', tint: 0x9a88ac, cell: 3, solid: 'stone' };

/** 24 x 12 x 20. */
export function cellar(m: Mason, r: Kit) {
  const n = chance(m, 0, 0, 0, 5),
    on = (t: number, y: number, out = 0): P => [Math.cos(t) * (RX + out), y, Math.sin(t) * (RZ + out)];
  // The roof continues over the backs of the bins, beyond the spring of the vault.
  r.ceiling({ ...brick, tint: 0x372844, cell: 6 });
  // The floor: a ring of flags, darker to the wall, and boards under the glass.
  for (let i = 0; i < 24; i++) {
    const [a, e] = [(i / 24) * tau, ((i + 1) / 24) * tau];
    m.tri([0, 0.008, 0], on(e, 0.008, 1.05), on(a, 0.008, 1.05), { ...brick, tint: 0x8c84a0, foot: 0 });
  }

  // The mason laid the flags in rings round the receiver. Pale stone wears
  // through where the cellarer walks, with brass in the two expansion joints.
  const pave = chance(m, 0, 0, 0, 94);
  const flag = (a: number, d: number, y: number): P => [Math.cos(a) * RX * d, y, Math.sin(a) * RZ * d];
  for (let row = 0; row < 8; row++) {
    const count = 12 + 5 * row;
    for (let j = 0; j < count; j++) {
      const a = (j + row * 0.39) * tau / count, e = a + tau / count - 0.004;
      const y = 0.018 + pave() * 0.006, d = (row + 0.04) / 8, r = (row + 1) / 8;
      const tint = shade([0x655569, 0x79708a, 0x9a8c8b, 0xc8b2a1, 0xdecbb9, 0xdccbb5, 0xa4919e, 0x857992][row], 0.83 + pave() * 0.31);
      m.quad(flag(a, d, y), flag(e, d, y), flag(e, r, y), flag(a, r, y), deco({ ...brick, tint, cell: 2 }));
    }
  }
  for (const d of [0.39, 0.735]) tube(m, Array.from({ length: 61 }, (_, j) => flag(j * tau / 60, d, 0.02)), 0.046, deco(k.copper), { n: 5, caps: false });
  // Everything in here is seen from the middle.
  const turnedIn = (a: P, b: P, e: P, d: P, coat: Coat) => m.quad(b, a, d, e, coat);
  // The bins, and piers between them.
  const N = 11,
    bays: [number, number, boolean][] = [[IN[0], IN[1], true]];
  for (let i = 0; i < N; i++) bays.push([mix(IN[1], IN[0] + tau, i / N), mix(IN[1], IN[0] + tau, (i + 1) / N), false]);
  const joints: number[] = [];
  for (const [t0, t1, open] of bays) {
    const pad = open ? 0.03 : 0.085,
      [a, e] = [t0 + pad, t1 - pad],
      head = open ? 4.3 : 4.5,
      S = 6,
      arch = (j: number) => head - (open ? 1.1 : 1) * (1 - Math.sin((j / S) * Math.PI)) ** 1.6,
      at = (j: number) => mix(a, e, j / S);
    joints.push(t0, ...Array.from({ length: S + 1 }, (_, j) => at(j)));
    // The pier, its two flanks, and the wall over the arch.
    turnedIn(on(t0 + pad, 0), on(t0, 0), on(t0, SPRING), on(t0 + pad, SPRING), brick);
    turnedIn(on(t1, 0), on(t1 - pad, 0), on(t1 - pad, SPRING), on(t1, SPRING), brick);
    if (!open) {
      turnedIn(on(a, 0, 1.05), on(a, 0), on(a, arch(0)), on(a, arch(0), 1.05), brick);
      turnedIn(on(e, 0), on(e, 0, 1.05), on(e, arch(0), 1.05), on(e, arch(0)), brick);
    }
    for (let j = 0; j < S; j++) {
      const [p, q] = [at(j), at(j + 1)],
        [h, g] = [arch(j), arch(j + 1)];
      turnedIn(on(q, g), on(p, h), on(p, SPRING), on(q, SPRING), brick);
      if (open) continue;
      turnedIn(on(p, h, 1.05), on(p, h), on(q, g), on(q, g, 1.05), { ...brick, tint: 0x5c5068, solid: false });
    }
    // An edge of paler brick along the arch.
    tube(m, Array.from({ length: S + 1 }, (_, j) => on(at(j), arch(j), -0.02)), 0.11, deco({ ...brick, tint: 0xb8a4b8 }), { n: 4, caps: false });
    if (open) continue;
    // The back of each bin and the returns used to stop short below the arch.
    // Carry a second wythe right round behind the pier to close the joints.
    for (let i = 0; i < 4; i++) {
      const p = mix(t0, t1, i / 4), q = mix(t0, t1, (i + 1) / 4);
      m.quad(on(p, -0.02, 1.12), on(q, -0.02, 1.12), on(q, SPRING, 1.12), on(p, SPRING, 1.12), { ...brick, tint: 0x443759, double: true });
      m.quad(on(p, 0.012), on(q, 0.012), on(q, 0.012, 1.12), on(p, 0.012, 1.12), { ...brick, double: true });
    }
    for (const y of [0.08, 3.12, 4.98]) {
      const p = on(t0, y, -0.07);
      turned(m, ...p, [[0, 0.42], [0.11, 0.48], [0.19, 0.36]], 8, deco({ ...brick, tint: 0xceafa3 }));
    }
    beam(m, on(t0, 0.14, -0.03), on(t0, 5.3, -0.03), 0.54, 0.49, brick);
    turnedIn(on(e, 0, 1.05), on(a, 0, 1.05), on(a, head, 1.05), on(e, head, 1.05), { ...brick, tint: 0x40384e });
    // Three shelves of weather.
    const long = Math.hypot(on(e, 0)[0] - on(a, 0)[0], on(e, 0)[2] - on(a, 0)[2]);
    for (const y of [0.24, 1.66, 3]) {
      turnedIn(on(e, y, -0.03), on(a, y, -0.03), on(a, y, 1), on(e, y, 1), deco({ ...timber, tint: 0x9c90a0 }));
      turnedIn(on(e, y - 0.12, -0.03), on(a, y - 0.12, -0.03), on(a, y, -0.03), on(e, y, -0.03), deco({ ...timber, tint: 0xd8c4c0 }));
      const each = y > 2.5 ? 0.69 : 0.72,
        num = Math.floor(long / each);
      for (let i = 0; i < num; i++) {
        if (n() < 0.14) continue;
        const t = mix(a, e, (i + 0.5 + (n() - 0.5) * 0.1) / num),
          s = (y > 2.5 ? 0.62 : 0.78) + n() * 0.42;
        if (y > 2.5 && (i < 1 || i > num - 2)) continue;
        const p = on(t, y, 0.34 + n() * 0.24);
        bottle(m, p[0], p[1], p[2], s, n());
      }
    }
  }
  // Bright rims round the vault, then a dark well overhead.
  for (const y of [4.88, 5.34]) tube(m, Array.from({ length: 65 }, (_, j) => on(tau * j / 64, y, -0.1)), 0.07, deco(k.copper), { n: 6, caps: false });
  // The vault: ribs that go up from the piers and meet round a plug of iron.
  const dome = (t: number, u: number): P => {
    const s = Math.cos((u * Math.PI) / 2);
    return [Math.cos(t) * RX * s, SPRING + (TOP - SPRING) * Math.sin((u * Math.PI) / 2), Math.sin(t) * RZ * s];
  };
  const U = 5;
  for (let i = 0; i < joints.length; i++)
    for (let j = 0; j < U; j++) {
      const [a, e] = [joints[i], joints[(i + 1) % joints.length]],
        [u, v] = [j / U, (j + 1) / U];
      const tint = shade(0x7c6c90, 1 - j * 0.07);
      if (j === U - 1) m.tri(dome(a, u), dome(e, u), dome(a, 1), { ...brick, tint });
      else turnedIn(dome(e, u), dome(a, u), dome(a, v), dome(e, v), { ...brick, tint });
    }
  for (const [t] of bays) tube(m, [0, 0.2, 0.4, 0.6, 0.8, 0.94].map((u) => dome(t, u)), 0.17, deco({ ...brick, tint: 0xa894ac }), { n: 5, caps: false });

  // Close the spandrels all the way up to the course under the roof.
  // From the last stair a jumping hand could catch the back of the vault.
  for (let i = 0; i < joints.length; i++) {
    const a = joints[i], b = joints[(i + 1) % joints.length];
    const p = on(a, 11.99), q = on(b, 11.99);
    m.quad(on(b, SPRING), on(a, SPRING), p, q, brick);
    m.tri([0, 11.99, 0], q, p, brick);
  }

  // The passage from the hatch.
  const [w0, w1] = [on(IN[0], 0), on(IN[1], 0)],
    wall = (p: P, q: P, h: number, coat = brick) => m.quad(p, q, [q[0], h, q[2]], [p[0], h, p[2]], coat);
  const door = r.doors['kr-7'],
    dl = door.at[0] - door.wide / 2;
  wall([w0[0], 0, w0[2]], [dl - 0.5, 0, -9.96], 4.4);
  // The right jamb falls short of the corner of the passage.
  wall([dl + door.wide, 0, -9.91], [11.6, 0, -9.91], 4.4);
  wall([11.6, 0, -9.96], [11.6, 0, w1[2]], 4.4);
  wall([11.6, 0, w1[2]], [w1[0], 0, w1[2]], 4.4);
  turnedIn([w0[0], 4.3, w0[2]], [w1[0], 4.3, w1[2]], [11.6, 4.3, -9.96], [dl - 0.5, 4.3, -9.96], { ...brick, tint: 0x5c5068 });
  turnedIn([w1[0], 4.3, w1[2]], [11.6, 4.3, w1[2]], [11.6, 4.3, -9.96], [11.6, 4.3, -9.96], { ...brick, tint: 0x5c5068 });
  m.quad([11.6, 0, w1[2]], [11.6, 0, -9.96], [dl - 0.5, 0, -9.96], [w0[0], 0, w0[2]], { ...brick, tint: 0x8c84a0, foot: 0 });
  // The hatch: a copper collar, thick as a drum's.
  m.at(door.at[0], 0, door.at[2], door.yaw, () => {
    const h = door.high;
    for (const s of [-1, 1]) m.box(s * (door.wide / 2 + 0.35), 0, 0.3, 0.7, 4.4, 0.52, { ...lead, cell: 3 }, 'b');
    m.box(0, h, 0.3, door.wide, 4.4 - h, 0.52, { ...lead, cell: 3 });
    tube(m, [[-door.wide / 2 - 0.06, 0, 0.66], [-door.wide / 2 - 0.06, h * 0.82, 0.66], [-door.wide / 4, h + 0.1, 0.66], [door.wide / 4, h + 0.1, 0.66], [door.wide / 2 + 0.06, h * 0.82, 0.66], [door.wide / 2 + 0.06, 0, 0.66]], 0.17, deco({ ...k.copper, tint: 0xe0a080 }), { n: 7 });
  });

  demijohn(m, r);
  // The cellarer's brass rail carries small pools of light up the spiral.
  const thread = deco({ ...k.copper, tint: 0xf6b460, cell: 99 });

  // Round it and up: boards on posts, and on ropes from the ribs where there is no room for a post.
  const R = 4.4,
    path: P[] = [];
  const [T0, TURNS, UP] = [-0.62, -1.4, CORK - 0.42];
  for (let i = 0; i <= 26; i++) {
    const u = i / 26,
      a = T0 + u * TURNS * tau,
      d = u > 0.9 ? mix(R, 2, (u - 0.9) / 0.1) : R;
    path.push([C[0] + Math.cos(a) * d, 0.03 + UP * Math.min(1, u / 0.95), C[2] + Math.sin(a) * d]);
  }
  const line = way(m, path, [1.5, 1.4, 1.3, 1.3, 1.3, 1.2], { n: 46, coat: { ...duck, tint: 0xe9b67d }, rail: 'r', tint: 0xd8b0a0, thick: 0.1 });
  const edge = line.map(([x, y, z]): P => [x + (x - C[0]) * 0.16, y - 0.076, z + (z - C[2]) * 0.16]);
  tube(m, edge, 0.109, thread, { n: 8 });
  for (const i of [2, 11, 20, 29, 38]) {
    const [x, y, z] = edge[i];
    m.bar([x, y - 0.44, z], [x, y, z], 0.066, thread, 6);
    turned(m, x, y - 0.71, z, [[0, 0.09], [0.12, 0.16], [0.34, 0.14], [0.4, 0.08]], 8, deco({ tint: 0xffcc7c, glow: 0.95 }));
    turned(m, x, y - 0.37, z, [[0, 0.22], [0.14, 0.07]], 8, thread);
    m.lamp(x, y - 0.54, z, 0xffaf5b, 4.5, 1.3);
  }
  line.forEach((p, i) => {
    if (i < 4 || i % 4) return;
    const [dx, dz] = [p[0] - C[0], p[2] - C[2]],
      l = Math.hypot(dx, dz),
      q: P = [p[0] + (dx / l) * 0.86, p[1] - 0.2, p[2] + (dz / l) * 0.86];
    if (l < 3.8) return;
    m.bar([q[0], 0, q[2]], q, 0.1, { ...timber, tint: 0x9c8c98, cell: 5 }, 5);
    beam(m, [p[0] - (dx / l) * 0.62, p[1] - 0.22, p[2] - (dz / l) * 0.62], [p[0] + (dx / l) * 0.94, p[1] - 0.22, p[2] + (dz / l) * 0.94], 0.14, 0.18, deco(dark));
  });
  round(m, C[0], UP, C[2], 1.12, 2.5, { n: 14, coat: { ...duck, tint: 0xe4d0c4 }, ribs: 7 });
  for (let i = 0; i < 4; i++) {
    const a = T0 + (TURNS - 0.16 - i * 0.22) * tau;
    m.bar([C[0] + Math.cos(a) * 2.4, UP - 0.1, C[2] + Math.sin(a) * 2.4], [C[0] + Math.cos(a) * 3.1, 11.1, C[2] + Math.sin(a) * 2.9], 0.05, deco(bears.rope), 4);
  }

  // What the cellarer has left lying: a stool, a book on it, crates of empties, and by the wall what is in the crate that was not dated.
  m.box(-3.8, 0, 5.4, 1.1, 0.72, 0.8, { ...timber, cell: 99 }, 'b');
  r.mark('page', -3.8, 0.72, 5.4);
  m.box(-9.3, 0, -2.4, 1.5, 1.2, 1.5, { ...timber, cell: 99 }, 'b');
  r.mark('temper', -9.3, 1.2, -2.4);
  c.clutter(m, -2.4, 0, -6.2, 0.3, ['crate', 'jar', 'jar', 'crate'], { n: 4 });
  // Light: out of the glass, and one warm one by the way out.
  for (const [x, y, z, l, h] of [[-7.5, 3, -4, 9, 0xb0a6ff], [-7, 3, 5.4, 8, 0x8ab0ff], [6.6, 3, 6, 8, 0xa08cff], [0, 3, -7, 8, 0x90a8ff]] as const) m.lamp(x, y, z, h, l, 1.55);
  c.lamp(m, r, 10.9, 3.4, -6.4, { kind: 'wall', yaw: -Math.PI / 2, color: k.hue.glow, reach: 7, power: 1.4 });
  for (const p of [[-6, 6.4, 5], [6.4, 6.4, 3], [-6, 6.8, -4]]) r.mark('den', p[0], p[1], p[2]);
}

// Each point on the far side carries a little of the weather. The
// blown outside is separate so the reflections can follow the eye.
function demijohn(m: Mason, r: Kit) {
  const [x, , z] = C, n = chance(m, x, 0, z, 9);
  const at = (a: number, j: number, d = -0.06): P => [
    x + Math.cos(a) * (GLASS[j][1] + d), LIFT + GLASS[j][0], z + Math.sin(a) * (GLASS[j][1] + d),
  ];
  const sky = [0x41ecff, 0x89faff, 0x35c8fe, 0x277efa, 0x125af4, 0x2735ca, 0x441cac, 0x451783,
    0x391063, 0x211349, 0x210e51, 0x332078, 0x39329f, 0x394eac, 0x4974bf, 0x65add4, 0xaacbef];
  for (let j = 1; j < sky.length; j++)
    for (let i = 0; i < 28; i++) {
      const a = i * tau / 28, b = (i + 1) * tau / 28;
      const color = (t: number, h: number) => shade(sky[h], 0.85 + 0.15 * Math.sin(t * 4 + h * 0.5));
      m.quad(at(a, j - 1), at(b, j - 1), at(b, j), at(a, j), { solid: false, glow: 0.86, cell: 99 }, undefined,
        { tint: [color(a, j - 1), color(b, j - 1), color(b, j), color(a, j)] });
    }

  // Rain boiling up into cold towers, lit from the charge under them.
  cloud(m, [x, 4.97, z], 2.04, 0.71, 1.92);
  for (let i = 0; i < 8; i++) {
    const a = i * tau / 8, size = 0.57 + n() * 0.38;
    cloud(m, [x + Math.cos(a) * 1.54, 4.89 + n() * 0.43, z + Math.sin(a) * 1.49], size, size * 0.84, size);
  }
  cloud(m, [x - 0.89, 5.65, z + 0.09], 1.25, 0.94, 1.07);
  cloud(m, [x + 0.78, 5.64, z - 0.41], 1.15, 1.02, 1.21);
  cloud(m, [x + 0.04, 6.35, z], 0.99, 0.98, 1.02);
  for (let i = 0; i < 7; i++) {
    const a = i * tau / 7 + 0.31;
    cloud(m, [x + Math.cos(a) * 1.06, 5.66 + 0.39 * Math.sin(3 * a), z + Math.sin(a) * 1.07], 0.76, 0.74, 0.75);
  }
  for (let i = 0; i < 42; i++) {
    const a = n() * tau, d = 0.55 + n() * 1.24, y = 2.41 + n() * 1.84;
    const p: P = [x + Math.cos(a) * d, y, z + Math.sin(a) * d];
    m.bar(p, [p[0] + 0.08, y + 0.11 + n() * 0.32, p[2] + 0.03], 0.009, { tint: 0x77bcfd, glow: 0.95, solid: false }, 3, 0.003);
  }
  // The afterimage forks down to the middle of the copper dish.
  const bolt = (points: P[], w: number) => tube(m, points.map(([u, y, v]): P => [x + u, y, z + v]),
    (t) => w * (1 - 0.75 * t), { tint: 0xe0fcff, glow: 1, solid: false }, { n: 4, caps: false });
  bolt([[-0.42, 4.77, 0.38], [-0.26, 4.02, 0.2], [-0.02, 3.67, -0.16], [-0.22, 3.36, -0.35], [0.46, 2.86, 0.11], [0.2, 2.68, 0.04], [0, 1.79, 0]], 0.062);
  bolt([[-0.02, 3.67, -0.16], [0.72, 3.38, -0.27], [0.97, 3.02, -0.53], [1.62, 2.55, -0.78]], 0.029);
  bolt([[-0.22, 3.36, -0.35], [-0.83, 3.17, -0.82], [-1.19, 2.71, -0.81]], 0.023);
  // The glass itself is drawn by the live room. A climber slides
  // down its shoulder and can stand on the turned lip below the cork.
  for (let i = 0; i < 24; i++) {
    const a = i * tau / 24, b = (i + 1) * tau / 24;
    for (let j = 1; j < GLASS.length; j++)
      m.quad(at(b, j - 1, 0), at(a, j - 1, 0), at(a, j, 0), at(b, j, 0), { solid: 'stone', unseen: true });
  }
  // Condensation runs down into a copper gutter. Six straps
  // continue down the legs to the drain let into the flags.
  const copper = deco({ ...k.copper, tint: 0xe68b46, glow: 0.39 });
  const patina = deco({ ...k.copper, tint: 0x4a8899, glow: 0.43 });
  turned(m, x, 0.019, z, [[0.018, 3.21], [0.026, 3.07], [0.026, 2.71], [0.018, 2.62]], 36, patina, { caps: false });
  for (const d of [2.69, 3.12]) tube(m, ring(x, 0.041, z, d, { n: 36 }), 0.029, copper, { n: 4, caps: false });
  turned(m, x, LIFT, z, [[-0.3, 2.71], [-0.23, 2.79], [-0.07, 2.85], [0.04, 2.85], [0.08, 2.71], [0.04, 2.61]], 32, copper, { caps: false });
  turned(m, x, LIFT, z, [[0.026, 2.66], [0.046, 2.27], [0.074, 1.58], [0.044, 0.3]], 32, patina, { caps: 'top' });
  for (const d of [0.34, 0.69, 1.42])
    tube(m, ring(x, LIFT + 0.075, z, d, { n: 24 }), 0.028, deco({ tint: 0x76efff, glow: 1 }), { n: 4, caps: false });
  // Its cradle: a ring of iron and boards on short legs, high enough to lie down under.
  turned(m, x, LIFT - 0.32, z, [[0, 2.72], [0.32, 2.72]], 16, { ...iron, tint: 0x8c8090, cell: 4 }, { caps: 'top' });
  m.poly(Array.from({ length: 16 }, (_, i): P => [x + Math.cos((i / 16) * tau) * 2.72, LIFT - 0.32, z + Math.sin((i / 16) * tau) * 2.72]), { ...dark, cell: 4 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * tau + 0.2, foot: P = [x + Math.cos(a) * 2.9, 0, z + Math.sin(a) * 2.9];
    beam(m, foot, [x + Math.cos(a) * 2.6, LIFT - 0.13, z + Math.sin(a) * 2.6], 0.34, 0.34, { ...timber, tint: 0xa08c94, cell: 99 });
    turned(m, ...foot, [[-0.01, 0.32], [0.09, 0.32], [0.2, 0.26]], 8, copper, { caps: 'top' });
    const strap: P[] = [
      [foot[0], 0.13, foot[2]],
      [x + Math.cos(a) * 2.86, LIFT, z + Math.sin(a) * 2.86],
      [x + Math.cos(a) * 2.81, LIFT + 0.42, z + Math.sin(a) * 2.81],
      at(a, 4, 0.014),
    ];
    tube(m, strap, 0.066, copper, { n: 6 });
  }
  // Its cork, and what stands on that.
  turned(m, x, LIFT + 6.4, z, [[0, 0.8], [0.4, 0.86], [1.1, 0.99]], 10, { tex: 'greyfelt', tint: 0xd8a878, cell: 99, solid: 'wood' });
  // A crimp over the cork, pegged to the ring of boards.
  turned(m, x, CORK, z, [[-0.52, 1.12], [-0.32, 1.15], [-0.27, 1.06], [-0.08, 1.02], [0.025, 0.95], [0.011, 0.8]], 24, copper, { caps: false });
  for (let j = 0; j < 12; j++) {
    const c = Math.cos(j * tau / 12), s = Math.sin(j * tau / 12);
    beam(m, [x + c * 1.03, CORK - 0.34, z + s * 1.03], [x + c * 1.39, CORK - 0.404, z + s * 1.39], 0.15, 0.068, copper);
  }
  // Under its own stopper a horizon as fine as a hair.
  const last = [
    [0, 0.2, 0x142579], [0.05, 0.24, 0x1245b7], [0.24, 0.25, 0x147ad6],
    [0.34, 0.255, 0x71eaff], [0.37, 0.255, 0xf2ffff], [0.42, 0.25, 0x9ddeff],
    [0.53, 0.22, 0x499cec], [0.65, 0.085, 0x155cc1], [0.8, 0.085, 0x366ce0], [0.86, 0.115, 0x8cc4f4],
  ];
  for (let j = 1; j < last.length; j++) {
    const p = (i: number, k: number): P => [x + Math.sin(i * tau / 12) * last[k][1], CORK + last[k][0], z + Math.cos(i * tau / 12) * last[k][1]];
    const a = last[j - 1][2], b = last[j][2];
    for (let i = 0; i < 12; i++)
      m.quad(p(i, j - 1), p(i + 1, j - 1), p(i + 1, j), p(i, j), { solid: false, glow: 1 }, undefined,
        { tint: [a, a, b, b] });
  }
  turned(m, x, CORK + 0.84, z, [[0, 0.08], [0.1, 0.095]], 7, deco({ tex: 'greyfelt', tint: 0xd8a878 }), { caps: 'top' });
  tube(m, ring(x, CORK + 0.7, z, 0.1, { n: 8 }), 0.022, deco({ ...bears.rope, tint: 0xe0c8a0 }), { n: 4, caps: false });
  // One goes round it, hat and all.
  m.clip(x, CORK, z, 0.72, 1, 0.72);
  r.mark('last', x, CORK, z);
  m.lamp(x, LIFT + 2, z, 0xa8c4ff, 15, 3.6);
  m.lamp(x, CORK + 1, z, 0xc8a8ff, 10, 2);
  m.lamp(-4, 7.4, 0, 0x8c78ff, 9, 1.1);
  r.halo(x, LIFT + 0.29, z, 0x90dfff, 2.4, 0.54, 0.3);
  r.halo(x, CORK + 0.36, z, 0x88daff, 2.4, 0.29, 0.23);
}
function cloud(m: Mason, [x, y, z]: P, w: number, h: number, d: number) {
  const rows = [0xf6ffff, 0xbcefff, 0x529eff, 0x5b46e2, 0x6641c7, 0xb88cef, 0xd8e3ff];
  const count = w < 1 ? 8 : 12;
  const point = (i: number, j: number) => {
    const a = i * tau / count, t = j * Math.PI / 6;
    const u = Math.sin(t) * Math.sin(a), v = Math.sin(t) * Math.cos(a), b = -Math.cos(t);
    const scale = 1 + 0.065 * Math.sin(a * 3 + x + t * 2) * Math.sin(t);
    const p: P = [x + w * u * scale, y + h * b, z + d * v * scale];
    const k = Math.hypot(p[0] - C[0], p[2] - C[2]);
    const light = 0.94 + 0.13 * u - k * 0.11 + Math.cos(a * 3 + z) * Math.sin(t) * 0.073;
    return { p, normal: [u, b, v] as P, tint: shade(rows[j], light) };
  };
  const grid = Array.from({ length: count + 1 }, (_, i) => rows.map((_, j) => point(i, j)));
  for (let i = 0; i < count; i++) for (let j = 0; j < 6; j++) {
    const q = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]];
    m.quad(q[0].p, q[1].p, q[2].p, q[3].p, { solid: false, glow: 0.91, cell: 99 }, undefined,
      { nor: q.map((p) => p.normal), tint: q.map((p) => p.tint) });
  }
}

/** The glass, by the weather in it. */
const WEATHER = [0x5c94ff, 0x5c60f0, 0xf0b850, 0x9450e8, 0x4cc8e0];
/** One flash of lightning put down, in a bottle `s` tall. Some have gone out. */
export function bottle(m: Mason, x: number, y: number, z: number, s: number, k_: number) {
  const tint = WEATHER[Math.floor(k_ * 97) % WEATHER.length],
    out = k_ < 0.2,
    fat = 0.18 + (Math.floor(k_ * 31) % 3) * 0.036;
  // Apothecary flasks, fat jars and long-necked bottles. The last flash
  // settles at a different height in each, with a meniscus like a wire.
  const shape = Math.floor(k_ * 23) % 3, shoulder = [0.46, 0.64, 0.72][shape], neck = [0.065, 0.088, 0.15][shape];
  const glass = deco({ tint: shade(tint, out ? 0.47 : 0.86), glow: out ? 0 : 0.29, cell: 99 });
  // Carry the globe's reflection round the body, fading into the glass at
  // the foot and shoulder. The glass reads in silhouette even without a flash.
  const body = [[0, fat * 0.8, 0.38], [0.09, fat, 0.88], [shoulder - 0.06, fat, 1], [shoulder, fat, 0.52]],
    aim = Math.atan2(C[0] - x, C[2] - z),
    on = (i: number, j: number): P => [x + s * body[j][1] * Math.sin(i * tau / 10), y + s * body[j][0], z + s * body[j][1] * Math.cos(i * tau / 10)],
    hue = (i: number, j: number) => shade(tint, body[j][2] * (0.35 + 0.74 * Math.max(0, Math.cos(i * tau / 10 - aim + 0.75)) ** 2));
  for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) {
    m.quad(on(i, j), on(i + 1, j), on(i + 1, j + 1), on(i, j + 1), { ...glass, tint: 0xffffff, solid: 'stone' }, undefined,
      { tint: [hue(i, j), hue(i + 1, j), hue(i + 1, j + 1), hue(i, j + 1)] });
  }
  turned(m, x, y, z, [[shoulder * s, s * fat], [(shoulder + 0.14) * s, s * neck], [s * 0.89, s * neck], [0.94 * s, s * (neck + 0.03)]], 10, { ...glass, solid: 'stone', tint: shade(tint, out ? 0.32 : 0.58), glow: 0.09 }, { caps: false });
  if (!out) {
    const level = s * (0.14 + (shoulder - 0.22) * ((k_ * 171) % 1));
    turned(m, x, y + level, z, [[0, s * (fat + 0.009)], [s * (0.011 + k_ * 0.018), s * (fat + 0.011)]], 10, { ...glass, tint: shade(tint, 1.32), glow: 0.53 }, { caps: false });
    // Only a sliver of the globe shows in the curved face.
    const a = Math.atan2(C[2] - z, C[0] - x) + 0.4,
      glint = (h: number, b: number): P => [x + s * fat * Math.cos(a + b), y + h * s, z + s * fat * Math.sin(a + b)],
      silver = deco({ tint: 0xdef5ff, glow: 0.79 });
    m.bar(glint(shoulder - 0.12, 0), glint(shoulder - 0.02, 0.065), 0.021 * s, silver, 4);
    m.bar(glint(shoulder - 0.19, 0), glint(shoulder - 0.165, 0), 0.012 * s, silver, 4);
  }
  turned(m, x, y + s * 0.932, z, [[0, s * neck], [s * 0.084, s * (neck + 0.01)]], 6,
    { tex: 'greyfelt', solid: 'wood', tint: shape === 2 ? 0xb14a2e : 0xc69760, cell: 99 }, { caps: 'top' });
}
