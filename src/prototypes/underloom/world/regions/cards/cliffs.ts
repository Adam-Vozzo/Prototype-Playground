/** The library's outside shelf. The cards sag between bindings, and at the top
 * whole sheaves have slumped sideways. Only the last few leaves stand up. */
import { beam, chance, deco, iron, oak, pages, shade, tau, type Coat, type Mason, type P } from './hall';

const stock: Coat = { tex: 'rag', tint: 0xffebd2, solid: 'wood', cell: 3 };
const tape: Coat = { tex: 'felt', tint: 0x76636b, solid: false, cell: 4 };

/** A bundle seen on edge. Its outline is shared by its layers, the top sheet
 * and the tapes. Keep a dark reveal between two courses where the edges curl. */
function ream(m: Mason, x: number, z: number, w: number, d: number, h: number, yaw: number, lean: number, tint: number) {
  const rnd = chance(m, x, 0, z, 22), n = Math.ceil(h / 3.8);
  m.at(x, 0, z, yaw, () => {
    const point = (u: number, v: number, i: number): P => {
      const f = i / n, lift = f * 0.66;
      return [
        w * u / 2 + lean * f * f + 0.56 * Math.sin(f * 5) + 0.23 * Math.sin(4 * i + z),
        h * f + lift * (u * u * w * 0.095 + lean * u * 0.36),
        d * v / 2 + Math.sin(f * 4 + x) * 0.46 + u * f * 0.7,
      ];
    };
    for (let i = 0; i < n; i++) {
      const face: Coat = { ...pages, tint: shade(tint, 0.79 + rnd() * 0.28), foot: i ? 0.24 : 0.42, cell: 4.2, glow: 0.04 + 0.17 * (i / n) ** 2 },
        p = (u: number, v: number, j: number, offset = 0): P => {
          const a = point(u, v, j);
          a[2] += (0.16 * Math.sin(j * 2) + offset) * v;
          if (j === n && offset) {
            // Lay the tape on the straight chord of the top sheet.
            const t = (Math.abs(u) - 0.5) * 2;
            a[1] += 0.025 + 0.66 * w * 0.095 * (0.25 + 0.75 * t - u * u);
          }
          return a;
        };
      for (let j = -1; j < 1; j += 0.5) {
        m.quad(p(j, 1, i), p(j + 0.5, 1, i), p(j + 0.5, 1, i + 1), p(j, 1, i + 1), face);
        m.quad(p(j + 0.5, -1, i), p(j, -1, i), p(j, -1, i + 1), p(j + 0.5, -1, i + 1), face);
        if (i === n - 1) m.quad(p(j, 1, i + 1), p(j + 0.5, 1, i + 1), p(j + 0.5, -1, i + 1), p(j, -1, i + 1), { ...stock, cell: 6, double: true });
      }
      for (const s of [-1, 1]) {
        m.quad(p(s, s, i), p(s, -s, i), p(s, -s, i + 1), p(s, s, i + 1), face);
        const a = s * 0.61 - 0.043, b = a + 0.086;
        m.quad(p(a, 1, i, 0.04), p(b, 1, i, 0.04), p(b, 1, i + 1, 0.04), p(a, 1, i + 1, 0.04), tape);
        if (i === n - 1) m.quad(p(a, 1, n, 0.04), p(b, 1, n, 0.04), p(b, -1, n, 0.04), p(a, -1, n, 0.04), { ...tape, glow: 0.2 });
      }
    }
  });
}

/** A folded card, its top corner cut away. Holes grouped in broad staves with
 * clear paper between. On the sunward side the whole page is translucent. */
function leaf(m: Mason, x: number, z: number, w: number, h: number, yaw: number, lean: number, tint: number, bow = 1) {
  m.at(x, 0, z, yaw, () => {
    const p = (u: number, v: number): P => [u * w / 2 + v * lean, v * (h + u * lean * 0.4 - Math.max(0, u - 0.6) * 5), (Math.sin(v * 3.7) * 0.91 + u * u * 0.5 + v * 1.2) * bow],
      n = Math.ceil(h / 4);
    for (let j = 0; j < n; j++) {
      const a = j / n, b = (j + 1) / n;
      for (const [l, r] of [[-1, -0.89], [-0.89, -0.17], [-0.17, 0.6], [0.6, 1]]) {
        const written = j % 3 !== 1 && l > -1 && l < 0.6,
          uv = written ? 8 : 3.2,
          coat: Coat = { tex: written ? 'punchhole' : 'rag', tint: l === -1 ? 0xb79687 : tint, solid: 'wood', double: true, cell: 4.5, glow: (z > 0 ? 0.26 : 0.09) + a * 0.24 };
        m.quad(p(l, a), p(r, a), p(r, b), p(l, b), coat, [[l * w / 2 / uv, a * h / uv], [r * w / 2 / uv, a * h / uv], [r * w / 2 / uv, b * h / uv], [l * w / 2 / uv, b * h / uv]]);
      }
    }
  });
}

export function cliffs(m: Mason) {
  const oat = 0xe5d0be, lilac = 0xb5abb3, pink = 0xd7b2a6;
  // In front of the closed north face. A notch for the marked card at the east end.
  ream(m, -21, -16.26, 10, 3.8, 46, -0.14, 3, lilac);
  ream(m, -12, -16.8, 8, 4, 33, 0.16, -2, oat);
  ream(m, 10, -16.4, 9, 3, 43, 0.21, 3.8, pink);
  ream(m, 23, -16.5, 7, 4, 24, -0.14, -1.4, oat);
  leaf(m, -16, -14, 9, 50, 0.61, 4.2, oat);
  leaf(m, -5, -17.3, 8.4, 45, 0.2, -4, pink);
  leaf(m, 5, -18.5, 7.5, 50, -0.12, -4.5, oat);
  leaf(m, 17.9, -14, 10, 48, -0.62, 4, lilac);
  leaf(m, 27, -18.4, 11, 39, 0.04, 2.3, oat);
  // The open side. Light reaches the bed through the spaces the fallen ones left.
  ream(m, -13, 16.8, 7, 4.4, 48, 3.14, -3.4, pink);
  ream(m, 2, 15.4, 9, 4.3, 35, 2.98, 2.4, oat);
  ream(m, 24, 15.6, 9, 4.3, 46, 3.28, 4, lilac);
  leaf(m, -9, 18, 11, 42, 3.32, -3.6, oat);
  leaf(m, 5, 14.7, 8, 50, 3.84, 5.2, oat);
  leaf(m, 14, 17.4, 11, 44, 3.2, 3.4, pink);
  leaf(m, 29.9, 16, 8.3, 50, 2.57, -1.6, oat);
  leaf(m, 34, -10.8, 11, 48, -1.43, -3.8, lilac);
  // Leave a window above the short one but carry a backing of punched
  // paper up behind the hoist. Keep it beyond the ropes at x = 34.8.
  leaf(m, 35.65, 4, 17, 45, -Math.PI / 2, -2.8, oat, 0.28);
  // The upper half of the Ear, seen again from the other side of the gorge.
  m.at(-35.18, 31, -3.1, Math.PI / 2, () => {
    m.box(0, -0.6, 1.78, 26.2, 0.6, 3.94, oak);
    for (const x of [-10, -4, 4, 10]) beam(m, [x, -5, -0.1], [x, -0.58, 3.52], 0.46, 0.45, oak);
    for (let i = 0; i < 18; i++) {
      const u = i / 18, v = (i + 1) / 18,
        edge = (t: number, y: number, offset = 0): P => [26 * t - 13, y, Math.sin(t * Math.PI) * 3.5 + offset],
        top = (t: number) => 18.4 - 2.4 * Math.cos(t * tau);
      for (const [a, b] of [[0, 7.1], [7.1, 12.7], [12.7, 20]]) {
        const holes = a === 7.1;
        m.quad(edge(u, a), edge(v, a), edge(v, b === 20 ? top(v) : b), edge(u, b === 20 ? top(u) : b),
          { tex: holes ? 'punchhole' : 'rag', tint: holes ? 0xb99582 : 0xe8c2ac, glow: 0.22, cell: 3, solid: 'wood', double: true });
        if (holes) m.quad(edge(u, a, -0.12), edge(v, a, -0.12), edge(v, b, -0.12), edge(u, b, -0.12), { tex: 'plain', glow: 1, tint: 0xffce90, cell: 99, solid: false });
      }
      if (i % 2 === 0) m.bar(edge(u, 0), edge(u, top(u)), 0.11, deco(oak), 5);
    }
  });
  leaf(m, -28, 19.27, 13, 50, 3.14, -1.6, oat, 0.18);
  ream(m, -31.8, 12.4, 12.4, 5.8, 30.85, 1.58, -0.5, oat);
  ream(m, -22, 13.9, 7, 7, 31.15, 2.98, -0.4, lilac);
  for (const [x, z, w, h, a] of [[-13, 11.8, 9, 4, 3.2], [-4, 13.7, 12, 2.6, 2.98], [8, 12.5, 8, 6, 3.41], [21, 12.8, 8, 3, 3.12], [29, 14, 8, 5, 2.84], [32.6, -8, 9, 4, -1.46], [-25, -12.4, 5, 5, 0.32]]) {
    ream(m, x, z, w, 4.4, h, a, 0.4, oat);
  }
}

/** The cross trees take the weight of the rotating cards. The rail over
 * their backs carries the keeper of the hoist and ends at her awning. */
export function gantry(m: Mason) {
  streamer(m);
  const wood = { ...oak, tint: 0xab8781, cell: 4 };
  for (const x of [-14, 2, 16, 29]) {
    for (const z of [-18.8, 18.8]) {
      m.box(x, 0, z, 0.86, 38.48, 0.86, wood, 'bt');
      beam(m, [x, 33, z], [x, 38.08, z * 0.53], 0.54, 0.56, wood);
    }
    m.box(x, 38.08, 0, 0.82, 0.94, 38.65, wood);
    m.box(x, 39.02, 9, 0.68, 1.22, 1.75, wood);
  }
  m.box(-0.1, 40.24, 9, 70.5, 0.76, 1.9, wood, 'ew', { tex: 'plank', tint: 0xffd8b2, solid: 'wood', cell: 1.6 });
  for (const s of [-1, 1]) {
    m.box(0, 41, 9 + s * 0.88, 70.3, 0.048, 0.105, deco({ ...pages, glow: 0.38 }), 'b');
    for (let x = -15; x < 31; x += 3.8) m.box(x, 40.83, 9 + s * 0.93, 0.14, 0.22, 0.08, deco(iron));
  }
  for (const x of [-14, 2, 16]) {
    const z = x === -14 ? -4 : x === 2 ? -9 : -2;
    m.box(x, 39.02, z, 1.52, 0.62, 1.52, wood);
    for (const s of [-1, 1]) beam(m, [x, 40.14, z], [x, 39.11, z + s * 2.9], 0.26, 0.26, deco(iron));
  }
  // Hangers clear of the ladder. A real head for the ring.
  for (const x of [-24, -17.4]) {
    m.box(x, 31.94, 13.93, 0.26, 14.55, 0.26, wood);
    beam(m, [x, 38, 13.93], [x, 40.45, 10.2], 0.28, 0.29, wood);
  }
  m.box(-20.5, 46.23, 13.93, 7.4, 0.48, 0.52, wood);
  m.box(-20.5, 46.43, 14.5, 0.55, 0.46, 3.3, wood);
  m.bar([-20.5, 45.61, 15.3], [-20.5, 46.5, 15.3], 0.066, deco(iron), 6);
  // Uprights at the hoist and the one bright thing in view, a canvas shade.
  for (const x of [29, 35]) {
    for (const z of [3.95, 11.5]) m.box(x, 0, z, 0.34, 47.6, 0.34, wood, 'b');
    m.box(x, 47.2, 7.7, 0.39, 0.43, 8.4, wood);
  }
  m.box(32, 46.8, 6.2, 6.4, 0.48, 0.52, wood);
  // The car slides between the two guide ropes. Each is taken round a
  // pulley on the head beam and planted in the floor in an iron shoe.
  for (const x of [31.66, 34.74]) {
    m.bar([x, 0, 6.2], [x, 46.9, 6.2], 0.075, deco(iron), 7);
    m.box(x, 0, 6.2, 0.28, 0.31, 0.28, deco(iron), 'b');
    m.bar([x, 46.67, 5.87], [x, 46.67, 6.53], 0.36, deco(iron), 10);
  }
  for (const z of [4.1, 11.3]) beam(m, [35, 36.8, z], [35, 40.43, 9], 0.28, 0.42, wood);
  m.box(35, 40.18, 7.72, 0.38, 0.73, 7.62, wood);
  const cloth = (t: number, v: number): P => [29 + 6 * t, 47.6 - Math.sin(t * Math.PI) * (1.1 + 0.21 * Math.cos(v * tau)) - 1.9 * Math.max(0, v - 1) * 8, 3.54 + 8.4 * Math.min(v, 1)];
  for (let i = 0; i < 8; i++) {
    const u = i / 8, v = u + 0.125;
    for (let j = 0; j < 9; j++) {
      const a = j / 8, b = a + 0.125;
      m.quad(cloth(u, a), cloth(v, a), cloth(v, b), cloth(u, b), { tex: 'rag', tint: j === 1 || j === 7 ? 0xffdab2 : i % 2 ? 0x0b968c : 0x097a78, glow: 0.34, double: true, solid: false, cell: 99 });
    }
  }
}

/** The copyists threaded a run across the gorge. The canvas
 * ties twist in the draught above the moving leaves. */
function streamer(m: Mason) {
  const from: P = [-16, 49.8, -13.9], to: P = [29, 47.5, 3.95],
    line = (t: number, v: number): P => {
      const arc = Math.sin(t * Math.PI), roll = 0.48 + 0.64 * Math.sin(t * tau - 1);
      return [
        from[0] + (to[0] - from[0]) * t - v * Math.cos(roll) * 1.2,
        from[1] + (to[1] - from[1]) * t - 6.1 * arc + v * Math.sin(roll) * 3.2,
        from[2] + (to[2] - from[2]) * t + v * Math.cos(roll) * 3.2,
      ];
    };
  m.box(-16, 0, -13.9, 0.54, 50.7, 0.54, oak, 'b');
  for (const t of [0, 1]) beam(m, line(t, -1.1), line(t, 1.1), 0.32, 0.34, oak);
  const edge: Coat = { tex: 'rag', tint: 0x166f71, glow: 0.42, double: true, solid: false, cell: 99 };
  for (let i = 0; i < 28; i++) {
    const a = i / 28, b = (i + 1) / 28;
    for (const [l, r] of [[-1, -0.86], [-0.86, -0.72], [-0.72, 0.72], [0.72, 0.86], [0.86, 1]]) {
      const holes = l === -0.72, cloth = l === -1 || r === 1;
      m.quad(line(a, l), line(b, l), line(b, r), line(a, r),
        cloth ? edge : { tex: holes ? 'punchhole' : 'rag', tint: 0xffdbb0, glow: 0.58, double: true, cell: 3, solid: false },
        [[a * 6, l * 0.4], [b * 6, l * 0.4], [b * 6, r * 0.4], [a * 6, r * 0.4]]);
    }
    if (i % 2 === 0) beam(m, line(a, -0.91), line(a, 0.91), 0.094, 0.07, deco(oak));
  }
  for (const t of [1 / 7, 2 / 7, 3 / 7, 4 / 7, 5 / 7, 6 / 7]) {
    const corner = line(t, -1), len = t === 5 / 7 ? 4.8 : 1.8 + Math.sin(t * tau) * 1.2,
      fly = (u: number, side: number): P => [
        corner[0] + 1.4 * u + side * (0.56 - 0.15 * u),
        corner[1] + 0.08 - len * u + 0.16 * side,
        corner[2] + 1.1 * Math.sin(u * 4 + t * 12) * u + 1.8 * u + side * 0.22,
      ];
    for (let j = 0; j < 7; j++) {
      const a = j / 7, b = (j + 1) / 7;
      m.quad(fly(a, -1), fly(a, 1), fly(b, 1), fly(b, -1), { ...edge, tint: j === 5 ? 0xffdfb1 : 0x00968a });
    }
  }
}

/** Offcuts collect at the foot of the shelves. The flat ones follow the
 * draught under the gates. Curl the free ends up off the boards. */
export function scraps(m: Mason, x: number, y: number, z: number, yaw: number, n: number) {
  const rnd = chance(m, x, y, z, 36);
  m.at(x, y, z, yaw, () => {
    for (let i = 0; i < n; i++) {
      const len = 0.44 + rnd() * 0.7, w = len * 0.27,
        coat: Coat = { tex: 'rag', solid: false, cell: 99, double: true, tint: i % 2 ? 0xf4dec0 : 0xcdb5a4 };
      m.at(i * 0.47, 0.014, (rnd() - 0.5) * 1.2, rnd() * 3, () => {
        const point = (s: number, t: number): P => [w * s, t * t * (0.087 + s * 0.045), t * len - len / 2];
        for (const a of [0, 0.5]) m.quad(point(-1, a + 0.5), point(1, a + 0.5), point(1, a), point(-1, a), coat);
      });
    }
  });
}
