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
const C: P = [3, 0, 1.6],
  LIFT = 1.75,
  GLASS: [number, number][] = [[0, 1.5], [0.5, 2.7], [1.5, 3.25], [2.8, 3.3], [4, 2.85], [5, 1.9], [5.7, 1.05], [6.8, 0.84], [6.95, 1.06], [7.2, 1.06]],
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
  // The floor: a ring of flags, darker to the wall, and boards under the glass.
  for (let i = 0; i < 24; i++) {
    const [a, e] = [(i / 24) * tau, ((i + 1) / 24) * tau];
    m.tri([0, 0.008, 0], on(e, 0.008, 1.05), on(a, 0.008, 1.05), { ...brick, tint: 0x8c84a0, foot: 0 });
  }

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
    turnedIn(on(e, 0, 1.05), on(a, 0, 1.05), on(a, head, 1.05), on(e, head, 1.05), { ...brick, tint: 0x40384e });
    // Three shelves of weather.
    const long = Math.hypot(on(e, 0)[0] - on(a, 0)[0], on(e, 0)[2] - on(a, 0)[2]);
    for (const y of [0.24, 1.66, 3]) {
      turnedIn(on(e, y, -0.03), on(a, y, -0.03), on(a, y, 1), on(e, y, 1), deco({ ...timber, tint: 0x9c90a0 }));
      turnedIn(on(e, y - 0.12, -0.03), on(a, y - 0.12, -0.03), on(a, y, -0.03), on(e, y, -0.03), deco({ ...timber, tint: 0xd8c4c0 }));
      const each = y > 2.5 ? 0.62 : 0.5,
        num = Math.floor(long / each);
      for (let i = 0; i < num; i++) {
        if (n() < 0.14) continue;
        const t = mix(a, e, (i + 0.5 + (n() - 0.5) * 0.3) / num),
          s = (y > 2.5 ? 0.62 : 0.78) + n() * 0.42;
        if (y > 2.5 && (i < 1 || i > num - 2)) continue;
        const p = on(t, y, 0.34 + n() * 0.24);
        bottle(m, p[0], p[1], p[2], s, n());
      }
    }
  }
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

  // The passage from the hatch.
  const [w0, w1] = [on(IN[0], 0), on(IN[1], 0)],
    wall = (p: P, q: P, h: number, coat = brick) => m.quad(p, q, [q[0], h, q[2]], [p[0], h, p[2]], coat);
  const door = r.doors['kr-7'],
    dl = door.at[0] - door.wide / 2;
  wall([w0[0], 0, w0[2]], [dl - 0.5, 0, -9.96], 4.4);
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
  const line = way(m, path, [1.5, 1.4, 1.3, 1.3, 1.3, 1.2], { n: 46, coat: { ...duck, tint: 0xe4d0c4 }, rail: 'r', tint: 0xd8b0a0, thick: 0.1 });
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
  for (const [x, y, z, l, h] of [[-7.5, 3, -4, 8, 0x9a90ff], [-7, 3, 5.4, 8, 0x8ab0ff], [6.6, 3, 6, 8, 0xa08cff], [0, 3, -7, 8, 0x90a8ff]] as const) m.lamp(x, y, z, h, l, 1.2);
  c.lamp(m, r, 10.9, 3.4, -6.4, { kind: 'wall', yaw: -Math.PI / 2, color: k.hue.glow, reach: 7, power: 1.4 });
  for (const p of [[-6, 6.4, 5], [6.4, 6.4, 3], [-6, 6.8, -4]]) r.mark('den', p[0], p[1], p[2]);
}

/** One sees its far side through it, so its far side is what is drawn; and on the near one, only what light would leave on glass. */
function demijohn(m: Mason, r: Kit) {
  const [x, , z] = C,
    n = chance(m, x, 0, z, 9),
    S = 18,
    at = (a: number, [y, d]: [number, number], k_ = 1): P => [x + Math.cos(a) * d * k_, LIFT + y, z + Math.sin(a) * d * k_],
    sky = [0x9cdcff, 0x3c8cff, 0x2c50e8, 0x3c2cb8, 0x401c88, 0x34145c, 0x2c4470, 0x4c7ca8, 0x6c9cc8];
  for (let j = 1; j < GLASS.length; j++)
    for (let i = 0; i < S; i++) {
      const [a, e] = [(i / S) * tau, ((i + 1) / S) * tau];
      m.quad(at(a, GLASS[j - 1]), at(e, GLASS[j - 1]), at(e, GLASS[j]), at(a, GLASS[j]), { tint: sky[j - 1], glow: j < 6 ? 0.75 : 0.5, solid: false, cell: 99 });
    }
  // What the light leaves on it: two long panes, a bead along the shoulder, the lip.
  const strip = (a0: number, a1: number, j0: number, j1: number, tint: number) => {
    for (let j = j0; j < j1; j++) m.quad(at(a1, GLASS[j], 1.012), at(a0, GLASS[j], 1.012), at(a0, GLASS[j + 1], 1.012), at(a1, GLASS[j + 1], 1.012), { tint, glow: 0.9, solid: false, cell: 99 });
  };
  for (const a of [-0.9, 0.75, 2.5, 4.1]) strip(a, a + 0.1, 1, 4, 0xf0f8ff), strip(a + 0.17, a + 0.2, 1, 5, 0xb8d0f0);
  tube(m, ring(x, LIFT + 7.08, z, 1.08, { n: 16 }), 0.13, { tint: 0xa8c8e8, glow: 0.4, solid: false, cell: 99 }, { n: 5, caps: false });
  // Rope round it, as one does with those.
  const cord = deco({ ...bears.rope, tint: 0xc8a890 });
  for (const j of [1, 3, 5]) tube(m, ring(x, LIFT + GLASS[j][0], z, GLASS[j][1] + 0.06, { n: 20 }), 0.07, cord, { n: 4, caps: false });
  for (let i = 0; i < 7; i++) tube(m, GLASS.slice(0, 7).map((g) => at((i / 7) * tau + 0.3, [g[0], g[1] + 0.05])), 0.05, cord, { n: 4, caps: false });

  // The weather in it. A cloud with a flat foot, and what comes out from under that.
  for (const [dx, y, dz, w, h, d] of [[0, 2.9, 0, 4.4, 1.5, 4], [-1.2, 3.4, 0.5, 2.4, 1.4, 2.2], [1.1, 3.5, -0.5, 2.5, 1.5, 2.3], [0.1, 4.1, 0.2, 2.6, 1.4, 2.4], [0.2, 5, 0, 1.4, 0.8, 1.3]] as const) lumpy(m, [x + dx, LIFT + y, z + dz], w, h, d, n);
  let p: P = [x - 0.3, LIFT + 3, z + 0.1];
  for (const [dx, dy] of [[0.5, -0.7], [-0.55, -0.55], [0.7, -0.8], [-0.35, -0.7]] as const) {
    const q: P = [p[0] + dx, p[1] + dy, p[2] - dx * 0.5];
    m.bar(p, q, 0.07, { tint: 0xffffff, glow: 1, solid: false, cell: 99 }, 4, 0.05);
    p = q;
  }
  for (let i = 0; i < 16; i++) {
    const a = n() * tau,
      d = 0.5 + n() * 1.6,
      y = LIFT + 0.6 + n() * 1.6;
    m.bar([x + Math.cos(a) * d, y, z + Math.sin(a) * d], [x + Math.cos(a) * d + 0.1, y + 0.6, z + Math.sin(a) * d], 0.014, { tint: 0xd0e8ff, glow: 0.8, solid: false, cell: 99 }, 3);
  }
  // Nobody walks through it.
  for (const yaw of [0, Math.PI / 4]) {
    m.at(x, 0, z, yaw, () => {
      m.clip(0, LIFT + 0.5, 0, 6.2, 4, 2.7);
      m.clip(0, LIFT + 0.5, 0, 2.7, 4, 6.2);
    });
  }
  m.clip(x, LIFT, z, 3, CORK - LIFT, 3);
  // Its cradle: a ring of iron and boards on short legs, high enough to lie down under.
  turned(m, x, LIFT - 0.32, z, [[0, 2.72], [0.32, 2.72]], 16, { ...iron, tint: 0x8c8090, cell: 4 }, { caps: 'top' });
  m.poly(Array.from({ length: 16 }, (_, i): P => [x + Math.cos((i / 16) * tau) * 2.72, LIFT - 0.32, z + Math.sin((i / 16) * tau) * 2.72]), { ...dark, cell: 4 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * tau + 0.2;
    beam(m, [x + Math.cos(a) * 2.9, 0, z + Math.sin(a) * 2.9], [x + Math.cos(a) * 2.6, LIFT + 0.5, z + Math.sin(a) * 2.6], 0.34, 0.34, { ...timber, tint: 0xa08c94, cell: 99 });
  }
  // Its cork, and what stands on that.
  turned(m, x, LIFT + 6.4, z, [[0, 0.8], [0.4, 0.86], [1.1, 0.99]], 10, { tex: 'greyfelt', tint: 0xd8a878, cell: 99, solid: 'wood' });
  // Blue glass, darker to its foot; light along two of its sides; a cork with string over it.
  const last: [number, number, number][] = [[0, 0.2, 0], [0.05, 0.24, 0x1c3aa0], [0.2, 0.25, 0x2454d0], [0.36, 0.255, 0x3a86f4], [0.5, 0.24, 0x2c66e0], [0.62, 0.12, 0x2450c0], [0.68, 0.085, 0x4c90e8], [0.8, 0.085, 0x3a78dc], [0.86, 0.115, 0x8cc4f4]];
  for (let i = 1; i < last.length; i++) turned(m, x, CORK, z, last.slice(i - 1, i + 1).map(([y, d]) => [y, d]), 8, { tint: last[i][2], glow: 0.62, solid: false, cell: 99 }, { caps: false });
  for (const [a, w] of [[0.5, 0.1], [2.7, 0.07], [4.6, 0.1]])
    for (const [j, k_] of [[2, 3], [3, 4]]) {
      const p = (t: number, i: number): P => [x + Math.cos(t) * (last[i][1] + 0.012), CORK + last[i][0], z + Math.sin(t) * (last[i][1] + 0.012)];
      m.quad(p(a + w * 2, j), p(a, j), p(a, k_), p(a + w * 2, k_), { tint: 0xd8f0ff, glow: 0.9, solid: false, cell: 99 });
    }
  turned(m, x, CORK + 0.84, z, [[0, 0.08], [0.1, 0.095]], 7, deco({ tex: 'greyfelt', tint: 0xd8a878 }), { caps: 'top' });
  tube(m, ring(x, CORK + 0.7, z, 0.1, { n: 8 }), 0.022, deco({ ...bears.rope, tint: 0xe0c8a0 }), { n: 4, caps: false });
  // One goes round it, hat and all.
  m.clip(x, CORK, z, 0.72, 1, 0.72);
  r.mark('last', x, CORK, z);
  m.lamp(x, LIFT + 2, z, 0xa8c4ff, 13, 2.4);
  m.lamp(x, CORK + 1, z, 0xc8a8ff, 10, 2);
  m.lamp(-4, 7.4, 0, 0x8c78ff, 9, 1.1);
  r.halo(x, LIFT + 2, z, 0x90b4ff, 6.5, 0.22, 0.3);
}
function lumpy(m: Mason, [x, y, z]: P, w: number, h: number, d: number, n: () => number) {
  const S = 8,
    turn = n() * tau,
    row = (up: number, k_: number): P[] => Array.from({ length: S }, (_, i) => {
      const a = (i / S) * tau + turn,
        q = k_ * (0.85 + n() * 0.28);
      return [x + (Math.sin(a) * w * q) / 2, y + h * up, z + (Math.cos(a) * d * q) / 2];
    }),
    rows = [row(0, 0.8), row(0.35, 1), row(0.75, 0.75), row(1, 0.3)];
  for (let j = 1; j < 4; j++)
    for (let i = 0; i < S; i++) m.quad(rows[j - 1][i], rows[j - 1][(i + 1) % S], rows[j][(i + 1) % S], rows[j][i], { tint: [0x7c84f0, 0x5c4cc0, 0x442c88][j - 1], glow: 0.55, solid: false, cell: 99 });
  m.poly([...rows[0]].reverse(), { tint: 0xa8c4ff, glow: 0.8, solid: false, cell: 99 });
  m.poly(rows[3], { tint: 0x442c88, glow: 0.5, solid: false, cell: 99 });
}

/** The glass, by the weather in it. */
const WEATHER = [0x5c94ff, 0x5c60f0, 0xf0b850, 0x9450e8, 0x4cc8e0];
/** One flash of lightning put down, in a bottle `s` tall. Some have gone out. */
export function bottle(m: Mason, x: number, y: number, z: number, s: number, k_: number) {
  const tint = WEATHER[Math.floor(k_ * 97) % WEATHER.length],
    out = k_ < 0.2,
    fat = 0.2 + (Math.floor(k_ * 31) % 3) * 0.04;
  turned(m, x, y, z, [[0, s * fat], [s * 0.56, s * (fat + 0.02)], [s * 0.74, s * 0.08], [s, s * 0.09]], 6, { tint: shade(tint, out ? 0.55 : 0.82), glow: out ? 0 : 0.42, solid: false }, { caps: false });
  if (!out) turned(m, x, y + s * 0.1, z, [[0, s * (fat + 0.012)], [s * 0.2, s * (fat + 0.022)]], 6, { tint: shade(tint, 2), glow: 1, solid: false, cell: 99 }, { caps: false });
}
