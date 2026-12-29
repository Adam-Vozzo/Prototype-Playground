/** The library's outside shelf. The cards sag between bindings, and at the top
 * whole sheaves have slumped sideways. Only the last few leaves stand up. */
import { drape, lie, spline, tilted } from '../../kits/line';
import { beam, chance, deco, iron, stockFloor, oak, pages, paper, proof, shade, tau, type Coat, type Mason, type P } from './hall';

const PI = Math.PI;
const stock: Coat = { tex: 'rag', tint: 0xf4f0ec, solid: 'wood', cell: 3 };
const tape: Coat = { tex: 'felt', tint: 0x76636b, solid: false, cell: 4 };

/** A bundle seen on edge. Its outline is shared by its layers, the top sheet
 * and the tapes. Keep a dark reveal between two courses where the edges curl. */
/** One punch right through the bound pack. Its axis goes from eye level
 * on the short card to the Yard latch. Clip the paper in the plane of
 * each folded face, so the cut edges still follow the lean of the book. */
function punch(m: Mason, x: number, z: number, yaw: number) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return (a: P, b: P, d: P, e: P, coat: Coat, uv?: [number, number][]) => {
    const points = [a, b, d, e];
    const distance = (p: P, i: number) => {
      const f = (30 - (x + c * p[0] + s * p[2])) / 62.7,
        u = z + c * p[2] - s * p[0] + 15 + 4.4 * f,
        v = p[1] - 32.68 + 5.12 * f;
      return Math.cos(i * tau / 8) * u + Math.sin(i * tau / 8) * v - 1.28;
    };
    for (let i = 0; i < 8; i++) if (points.every(p => distance(p, i) >= 0)) return m.quad(a, b, d, e, coat, uv);
    let inside = points;
    for (let i = 0; i < 8 && inside.length; i++) {
      const keep: P[] = [], next: P[] = [];
      for (let j = 0; j < inside.length; j++) {
        const p = inside[j], q = inside[(j + 1) % inside.length], h = distance(p, i), k = distance(q, i);
        (h > 0 ? keep : next).push(p);
        if ((h > 0) !== (k > 0)) {
          const cut = p.map((v, n) => v + (q[n] - v) * h / (h - k)) as P;
          keep.push(cut);
          next.push(cut);
        }
      }
      if (keep.length > 2) m.poly(keep, coat);
      inside = next;
    }
  };
}

function ream(m: Mason, x: number, z: number, w: number, d: number, h: number, yaw: number, lean: number, tint: number) {
  const rnd = chance(m, x, 0, z, 22), n = Math.ceil(h / 3.8);
  const sheet = punch(m, x, z, yaw);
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
      const face: Coat = { ...pages, tint: shade(tint, 0.79 + rnd() * 0.28), foot: i ? 0.24 : 0.42, cell: 4.2, glow: 0.23 + 0.32 * (i / n) ** 2 },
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
        sheet(p(j, 1, i), p(j + 0.5, 1, i), p(j + 0.5, 1, i + 1), p(j, 1, i + 1), face);
        sheet(p(j + 0.5, -1, i), p(j, -1, i), p(j, -1, i + 1), p(j + 0.5, -1, i + 1), face);
        if (i === n - 1) sheet(p(j, 1, i + 1), p(j + 0.5, 1, i + 1), p(j + 0.5, -1, i + 1), p(j, -1, i + 1), { ...stock, cell: 6, double: true });
      }
      // Folds protrude where the board has slipped under its straps.
      if (i % 3 === 1) {
        const left = -0.56 + 0.22 * Math.sin(i + z);
        for (let j = 0; j < 6; j++) {
          const point = (a: number, u: number): P => {
            const [x, y, z] = p(left + a * 0.72, 1, i);
            return [x, y + 0.08 - u * u * (0.16 + a * 0.38), z + u * (0.48 + a * 0.42) - 0.06];
          };
          const a = j / 6, b = (j + 1) / 6;
          sheet(point(a, 0), point(a, 1), point(b, 1), point(b, 0), { ...stock, double: true, solid: false, glow: 0.5 });
        }
      }
      for (const s of [-1, 1]) {
        sheet(p(s, s, i), p(s, -s, i), p(s, -s, i + 1), p(s, s, i + 1), face);
        const a = s * 0.61 - 0.043, b = a + 0.086;
        sheet(p(a, 1, i, 0.04), p(b, 1, i, 0.04), p(b, 1, i + 1, 0.04), p(a, 1, i + 1, 0.04), tape);
        if (i === n - 1) sheet(p(a, 1, n, 0.04), p(b, 1, n, 0.04), p(b, -1, n, 0.04), p(a, -1, n, 0.04), { ...tape, glow: 0.2 });
      }
    }
  });
}

/** A folded card, its top corner cut away. Holes grouped in broad staves with
 * clear paper between. On the sunward side the whole page is translucent. */
function leaf(m: Mason, x: number, z: number, w: number, h: number, yaw: number, lean: number, tint: number, bow = 1) {
  const sheet = punch(m, x, z, yaw);
  m.at(x, 0, z, yaw, () => {
    const p = (u: number, v: number): P => [u * w / 2 + v * lean, v * (h + u * lean * 0.4 - Math.max(0, u - 0.6) * 5), (Math.sin(v * 3.7) * 0.91 + u * u * 0.5 + v * 1.2) * bow],
      n = Math.ceil(h / 4);
    for (let j = 0; j < n; j++) {
      const a = j / n, b = (j + 1) / n;
      for (const [l, r] of [[-1, -0.89], [-0.89, -0.17], [-0.17, 0.6], [0.6, 1]]) {
        const written = j % 3 !== 1 && l > -1 && l < 0.6,
          uv = written ? 8 : 3.2,
          coat: Coat = { tex: written ? 'punchhole' : 'rag', tint: l === -1 ? 0xb79687 : tint, solid: 'wood', double: true, cell: 4.5, glow: (z > 0 ? 0.26 : 0.09) + a * 0.24 };
        sheet(p(l, a), p(r, a), p(r, b), p(l, b), coat, [[l * w / 2 / uv, a * h / uv], [r * w / 2 / uv, a * h / uv], [r * w / 2 / uv, b * h / uv], [l * w / 2 / uv, b * h / uv]]);
      }
    }
  });
}

export function cliffs(m: Mason) {
  const oat = 0xf2f0ea, lilac = 0xb4bede, pink = 0xdcd2dc;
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

/** At the Yard latch. Each row gives the two free corners of a card in plan,
 * the depth of its fold and the turn of one corner. The other end is pinched
 * between the shelf and the bound part of the packet. */
export function burst(m: Mason) {
  const tie: Coat = { tex: 'rag', tint: 0x17b9a1, solid: false, double: true, glow: 0.52, cell: 99 };
  type Corners = [number, number, number, number, number, number];
  function packet(left: number, right: number, y: number, z: number, leaves: [Corners, Corners, Corners, Corners]) {
    const edge = { ...pages, tint: 0xeec69d, glow: 0.21, cell: 99 },
      width = right - left, mid = (left + right) / 2;
    // Two bands still grip the heavy end, just underneath the shelf.
    m.box(mid, y - 2.15, z - 1.06, width, 1.65, 2.38, edge, 'tb');
    m.quad([left, y - 2.15, z - 2.25], [right, y - 2.15, z - 2.25],
      [right, y - 2.15, z + 0.13], [left, y - 2.15, z + 0.13], { ...paper, tint: 0xc5a28b, glow: 0.15, cell: 99 });
    for (const back of [0.32, 1.84]) {
      m.box(mid, y - 2.18, z - back, width + 0.06, 1.68, 0.32, { ...tape, glow: 0.14 }, 'tns');
    }

    function sheet([ax, az, bx, bz, fall, curl]: Corners, layer: number) {
      const thick = [0.13, 0.16, 0.19, 0.26][layer],
        tint = [0xffe5b8, 0xd8aa91, 0xffedce, 0xd5b6a8][layer],
        face = { ...paper, tint, glow: layer % 2 ? 0.22 : 0.37, cell: 99 },
        rim = { ...edge, tint: layer % 2 ? 0xb78369 : 0xffebc8 },
        uv = (u: number, v: number): [number, number] => [u * 1.1 + layer / 3, -v * 1.72],
        at = (u: number, v: number, height = 0): P => {
          const x = left + width * u,
            turn = (curl > 0 ? u : 1 - u) ** 4 * v ** 4;
          return [
            x + (ax + (bx - ax) * u - x) * v,
            y - layer * 0.24 - fall * v * (0.38 + 0.62 * v) + Math.abs(curl) * turn + height,
            z + (az + (bz - az) * u - z) * v - 0.24 * turn,
          ];
        };
      // One mesh for the picture and the footing. Align the punches with the
      // card, including where its edge turns back on itself.
      for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) {
        const l = i / 5, r = (i + 1) / 5, s = j / 6, t = (j + 1) / 6,
          a = at(l, s), b = at(r, s), c = at(l, t), d = at(r, t),
          e = at(l, s, -thick), f = at(r, s, -thick), g = at(l, t, -thick), h = at(r, t, -thick),
          lo = face.glow * (0.25 + s), hi = face.glow * (0.25 + t);
        m.quad(c, d, b, a, face, [uv(l, t), uv(r, t), uv(r, s), uv(l, s)], { glow: [hi, hi, lo, lo] });
        m.quad(g, e, f, h, face, [uv(l, t), uv(l, s), uv(r, s), uv(r, t)], { glow: [hi, lo, lo, hi] });
        if (!i) m.quad(e, g, c, a, rim);
        if (i === 4) m.quad(h, f, b, d, rim);
        if (j === 5) m.quad(g, h, d, c, rim);
      }
      return at;
    }
    const top = sheet(leaves[0], 0);
    for (let i = 1; i < leaves.length; i++) sheet(leaves[i], i);
    return top;
  }
  // The long edge runs away to the left, opening a view of the carpet
  // before the corner. The lower fan leaves a clear drop on its right.
  const high = packet(-32.02, -28.42, 26, -14.4, [
    [-29.86, -9.26, -26.49, -10.95, 2.03, -0.54],
    [-30.89, -9.22, -27.02, -11.83, 2.43, -0.7],
    [-31.08, -10.6, -27.49, -11.27, 2.85, -0.78],
    [-32.18, -10.87, -28.35, -12.12, 3.15, -0.89],
  ]);
  const low = packet(-34.98, -31.56, 13, -9, [
    [-30.64, -4.36, -26.65, -6.07, 0.77, 0.36],
    [-31.76, -4.25, -27.75, -6.31, 1.05, -0.49],
    [-32.73, -5.33, -28.61, -5.68, 1.52, 0.42],
    [-33.98, -5.68, -29.97, -6.89, 1.94, -0.57],
  ]);

  // Follow the actual creases, fold over the last edge, then trail back
  // over the walk and tuck the end under the slipped cards by the runner.
  type Band = [P, P];
  const band = (x: number, y: number, z: number, twist = 0): Band => {
    const dx = 0.52 * Math.cos(twist), dz = 0.52 * Math.sin(twist);
    return [[x - dx, y, z - dz], [x + dx, y, z + dz]];
  };
  const over: Band[] = [band(-29.62, 26.04, -16.94)];
  for (let i = 0; i <= 6; i++) over.push([high(0.2, i / 6, 0.04), high(0.48, i / 6, 0.04)]);
  over.push(band(-28.64, 24.07, -9.72, -0.46), band(-28.61, 23.86, -9.57, -0.42),
    band(-29.24, 21.5, -8.56), band(-29.76, 17.1, -8.14), band(-30.32, 13.8, -7.73), band(-30.32, 12.99, -7.52));
  for (let i = 3; i <= 6; i++) {
    const u = 0.66 - (i - 3) * 0.08;
    over.push([low(u - 0.14, i / 6, 0.04), low(u + 0.14, i / 6, 0.04)]);
  }
  // At the tear one ply doubles back. Separate the last few strands.
  const fold: Band = [[-29.53, 12.32, -4.44], [-28.22, 12.33, -4.87]],
    crest: Band = [[-29.5, 12.6, -4.64], [-28.31, 12.72, -5.14]],
    fray = (u: number, d = 0): P => [-29.74 + u * 1.16 - d * 0.31, 12.48 + u * 0.05 + d * 0.22, -5.34 - u * 0.42 - d];
  m.quad(...fold, crest[1], crest[0], { ...tie, tint: 0x104f53 });
  m.quad(...crest, fray(1), fray(0), { ...tie, tint: 0x39cdb1 });
  const ends = [0.23, 0.4, 0.16, 0.31, 0.28, 0.55, 0.33, 0.62, 0.46];
  ends.forEach((d, i) => {
    const a = i / ends.length, b = (i + 1) / ends.length;
    m.quad(fray(a), fray(b), fray(b - 0.02, d * 0.82), fray(a, d), { ...tie, tint: i % 2 ? 0x29af98 : 0x39cdb1 });
  });
  over.push([[-29.48, 12.37, -4.63], [-28.27, 12.49, -5.1]], fold, band(-28.96, 12.08, -4.55, -0.24));
  const loose = spline([
    [-29.26, 11.61, -4.65], [-29.34, 9.3, -4.92], [-29.12, 7.8, -6.42],
    [-28.3, 6.7, -8.26], [-27.5, 5.74, -8.84], [-26.86, 4.78, -8.59],
    [-26.33, 2.58, -6.78], [-26.12, 0.28, -5.46],
  ], 24);
  loose.forEach(([x, y, z], i) => over.push(band(x, y, z, Math.sin(i * PI / 24) * 0.84)));
  for (let i = 1; i < over.length; i++) {
    const [a, b] = over[i - 1], [c, d] = over[i];
    m.quad(a, b, d, c, tie);
  }
}

/** The inspection frame on the first shelf. The chain goes between
 * two rollers, with the first three rows of the gates held up to the light. */
export function inspection(m: Mason, rows: string[]) {
  const brass = deco({ tex: 'brass', tint: 0xf8c57f, glow: 0.54, cell: 99 });
  const ink = { ...oak, tint: 0x69647a, cell: 1.6 };
  m.at(-30.78, 32, 9.72, 0, () => {
    for (const x of [-3.21, 3.21]) {
      m.box(x, 0, -0.24, 0.32, 10.8, 0.44, ink, 'bt');
      for (const h of [0.32, 3.36, 7.8]) {
        m.box(x, h - 0.24, -0.16, 0.41, 0.48, 0.54, brass);
        m.bar([x, h, 0.11], [x, h, 0.18], 0.136, deco(iron), 12);
      }
    }
    for (const h of [0.32, 3.36, 7.8]) {
      m.bar([-3.1, h, -0.18], [3.1, h, -0.18], 0.21, brass, 16);
      for (const x of [-2.88, 2.88]) m.bar([x - 0.125, h, -0.18], [x + 0.125, h, -0.18], 0.26, brass, 16);
    }
    // Two repeats across and two down. The lower roller will draw the
    // next repeat over the last, leaving the pattern in place.
    const twice = rows.map((line) => line + line);
    proof(m, [...twice, ...twice], 0.35, 0.79, 2.48, 0.65);
    for (const x of [-3, 3]) m.box(x, 0.47, -0.1, 0.12, 2.8, 0.12, brass, 'bt');
    for (const x of [-2.13, 2.13]) for (const y of [0.32, 3.02]) m.box(x, y, -0.11, 0.13, 0.38, 0.17, brass, 'bt');
    // The idle part of the chain is held off the case by the rollers.
    for (let j = 0; j < 3; j++) {
      const h = 3.58 + j * 1.32;
      m.box(0, h, -0.04, 5.54, 1.28, 0.075, { ...stock, glow: 0.45, solid: false });
      for (const x of [-2.4, 2.4]) m.box(x, h - 0.06, 0.012, 0.12, 0.22, 0.04, brass, 'n');
    }
  });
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
    for (const y of [39.02, 40.05]) m.box(x, y, 9, 0.88, 0.19, 1.94, deco(iron), 'bt');
    for (const s of [-1, 1]) {
      beam(m, [x + s * 0.31, 39.22, 9], [x + s * 1.63, 40.26, 9], 0.62, 0.26, deco(wood));
      m.box(x + s * 0.66, 40.22, 9, 0.18, 0.78, 1.94, deco(iron), 't');
    }
  }
  m.box(-0.1, 40.24, 9, 70.5, 0.76, 1.9, wood, 'ew', { ...stockFloor, tint: 0xffe3bc });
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

/**
 * Paper that has come down softly: round, a little lumpy, and gone into the floor all along its edge. `walls`: sides it lies up against, where it
 * stays high. `clear`: places it has been kicked away from, [x, z, how far]. Gives its height at a place, for whatever lies on it.
 */
export function heap(m: Mason, x: number, z: number, w: number, d: number, h: number, coat: Coat, o: { walls?: string; clear?: [number, number, number][]; cell?: number; rough?: number } = {}) {
  const rnd = chance(m, x, 0, z, 52),
    q = Array.from({ length: 6 }, () => rnd() * tau),
    walls = o.walls ?? '',
    ease = (t: number) => ((t = Math.max(0, Math.min(1, t))), t * t * (3 - 2 * t)),
    off = (u: number, near: string, far: string) => (walls.includes(u < 0 ? near : far) ? 0 : Math.abs(u)),
    f = (u: number, v: number) => {
      const [px, pz] = [x + (u * w) / 2, z + (v * d) / 2],
        far = Math.hypot(off(u, 'w', 'e'), off(v, 'n', 's')),
        lumps = Math.sin(px * 0.83 + q[0]) * Math.sin(pz * 0.71 + q[1]) + 0.5 * Math.sin(px * 1.9 + pz * 0.6 + q[2]) * Math.sin(pz * 1.7 + q[3]);
      let k = ease((1 - far) / 0.86);
      for (const [cx, cz, r] of o.clear ?? []) k *= ease((Math.hypot(px - cx, pz - cz) - r) / (r * 0.9 + 0.8));
      return h * k * (1 + (o.rough ?? 0.3) * lumps) - 0.05 * (1 - ease(k * 6));
    },
    cell = o.cell ?? 0.7,
    [nx, nz] = [Math.round(w / cell), Math.round(d / cell)];
  // Where it is under the floor there is nothing to draw.
  const shown = (u: number, v: number) => {
    const [du, dv] = [2 / nx, 2 / nz];
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) if (f(u + i * du, v + j * dv) > 0) return f(u, v);
    return null;
  };
  lie(m, x, z, w, d, nx, nz, shown, coat);
  return (px: number, pz: number) => f(((px - x) * 2) / w, ((pz - z) * 2) / d);
}

/** One of the bundles that have gone over, from the wall outwards: how it leans (radians from the floor) and where its foot is. */
interface Bundle {
  a: number;
  z: number;
}
const LONG = 8.5;
/**
 * A stack as high as a house that has gone over like a hand of cards, along -z, from a wall at `z0`. Every bundle lies against the next, so the
 * tips make steps of about a metre from the last one up. Gives the line of the tips: height over the floor at `z`.
 */
export function fallen(m: Mason, x: number, z0: number, w: number) {
  const lean = [90, 80, 71, 62, 53, 44, 35, 26, 17, 6].map((g) => (g * Math.PI) / 180),
    rnd = chance(m, x, 0, z0, 53),
    all: Bundle[] = [];
  let z = z0 - 1;
  lean.forEach((a, i) => {
    if (i) z -= Math.sin(a) + Math.cos(a) / Math.tan(lean[i - 1]);
    all.push({ a, z });
    // Two halves to a bundle, never quite in line.
    for (const half of [0, 1]) {
      const long = LONG - 0.25 + rnd() * 0.45,
        warm = shade(0xffecd0, 0.86 + rnd() * 0.3);
      tilted(m, x + (rnd() - 0.5) * 0.5, 0, z, 0, a, 0, () => {
        m.box(0, half * 0.5, -long / 2, w - rnd() * 0.3, 0.49, long, { ...pages, tint: warm, glow: 0.32, cell: 3, foot: 0 }, '', { ...paper, tint: 0xf4dcb6, glow: 0.16, cell: 3 });
      });
    }
  });
  // What is between them is only shadow, but it holds.
  const dark: Coat = { ...pages, tint: 0x8a705c, foot: 0.4, cell: 4 },
    hw = w / 2 - 0.45,
    foot = ({ a, z }: Bundle): [number, number] => [z + Math.min(0.9, 0.5 / Math.sin(a)), 0],
    tip = ({ a, z }: Bundle): [number, number] => [z - Math.cos(a) * LONG * 0.92 + Math.sin(a) * 0.5, Math.sin(a) * LONG * 0.92 + Math.cos(a) * 0.5],
    at = ([z, y]: [number, number], s: number): P => [x + s * hw, y, z];
  for (let i = 1; i < all.length; i++) {
    const [a, b] = [all[i - 1], all[i]];
    for (const s of [-1, 1]) {
      const face: [P, P, P, P] = [at(foot(b), s), at(foot(a), s), at(tip(a), s), at(tip(b), s)];
      if (s < 0) m.quad(...face, dark);
      else m.quad(face[1], face[0], face[3], face[2], dark);
    }
    m.quad(at(tip(a), 1), at(tip(b), 1), at(tip(b), -1), at(tip(a), -1), dark);
  }
  const last = all[all.length - 1],
    toe: [number, number] = [tip(last)[0], 0];
  for (const s of [-1, 1]) m.tri(at(s < 0 ? toe : foot(last), s), at(s < 0 ? foot(last) : toe, s), at(tip(last), s), dark);
  m.quad(at(toe, 1), at(toe, -1), at(tip(last), -1), at(tip(last), 1), dark);
  const tips = all.map(({ a, z }): [number, number] => [z - Math.cos(a) * LONG + Math.sin(a), Math.sin(a) * LONG + Math.cos(a)]);
  const line = (at: number) => {
    const i = Math.max(1, tips.findIndex(([z]) => z <= at)),
      [[za, ya], [zb, yb]] = [tips[i - 1], tips[i]];
    return ya + ((yb - ya) * (at - za)) / (zb - za);
  };
  // Its sides are all slots. Nobody is to get a foot, or the camera, into one of them.
  for (let q = tips[tips.length - 1][0] + 1.5; q < z0; q += 1) for (const s of [-1, 1]) m.clip(x + s * (w / 2 - 0.25), 0, q, 0.5, Math.max(0.6, line(q + 0.5) - 1.3), 1, 'wood');
  return line;
}

/** The cloth the fallen stack was bound in. It lies over the tips from `z0` to `z1`, falls down both sides, and is still tied to a beam at `to`: a sail over the way. */
export function binding(m: Mason, x: number, w: number, z0: number, z1: number, tips: (z: number) => number, to: P, wide: number, coat: Coat) {
  const half = w / 2 + 0.32,
    y0 = tips(z0) + 0.2,
    y1 = tips(z1) + 0.2,
    over = (z: number) => y0 + ((y1 - y0) * (z - z0)) / (z1 - z0),
    floats: Coat = { ...coat, solid: false },
    holds: Coat = { ...coat, solid: 'cloth' };
  const waves = (z: number, s: number) => Math.sin(z * 4.1 + s * 1.3) + 0.45 * Math.sin(z * 9.7 + s);
  for (const s of [-1, 1]) {
    const hangs = (u: number, down: number): P => {
      const z = z0 + (z1 - z0) * u,
        hem = 0.75 + 0.42 * Math.sin(z * 1.15 + 2.2 * s) + 0.12 * waves(z, s),
        fold = down ** 0.7 * (0.36 + 0.2 * waves(z, s));
      return [x + s * (half + fold), over(z) + (hem - over(z)) * down, z + (u - 0.5) * -0.9 * down * (1 - down * 0.4)];
    };
    const n = 26, long = [0, 0.12, 0.4, 0.7, 1];
    // Lit on the round of a fold, dark in the hollow: the light in a yard is too even to say so by itself.
    for (let i = 0; i < n; i++) {
      const [p, q] = [i / n, (i + 1) / n],
        k = waves(z0 + (z1 - z0) * (p + q) / 2, s) / 1.45;
      for (let j = 1; j < long.length; j++) {
        const [lo, hi] = [long[j], long[j - 1]];
        m.quad(hangs(p, lo), hangs(q, lo), hangs(q, hi), hangs(p, hi), { ...floats, cell: 99, double: true, tint: shade(coat.tint as number, 0.92 + 0.2 * k * Math.min(1, lo * 1.6)) }, [[p * 3, lo * 2.4], [q * 3, lo * 2.4], [q * 3, hi * 2.4], [p * 3, hi * 2.4]]);
      }
    }
  }
  drape(m, 6, 5, (u, v) => {
    const z = z0 + (z1 - z0) * v;
    return [x + (u * 2 - 1) * half, over(z) + 0.05 * Math.sin(u * 9 + z), z];
  }, holds, { wide: w, high: z1 - z0 });
  // From as wide as the stack to as wide as a hand can bunch it.
  const line = (t: number): P => [x + (to[0] - x) * t, y0 + (to[1] - y0) * t - 1.5 * 4 * t * (1 - t), z0 + (to[2] - z0) * t],
    span = (t: number) => half + (wide / 2 - half) * Math.min(1, t * 1.9) ** 0.7,
    sail = (u: number, t: number): P => {
      const c = line(t), s = u * 2 - 1, pull = Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.5);
      // Draw the creases flat where the binding goes over the beam.
      const lift = pull * Math.min(1, (1 - t) * 5);
      return [c[0] + s * span(t), c[1] + lift * (0.34 * s * s + 0.07 * Math.sin(u * 19)), c[2]];
    };
  drape(m, 10, 16, sail, holds, { wide: 4, high: 14 });
  // Over the beam, and what was left of it hanging down behind.
  drape(m, 10, 4, (u, v) => {
    const [px, py] = sail(u, 1);
    return v < 0.3 ? [px, py + 0.03, to[2] - 1.9 * (v / 0.25)] : [px, py - 3.4 * (v - 0.25) - 0.25 * Math.sin(u * 5), to[2] - 1.95 - 0.1 * Math.sin(u * 19)];
  }, floats, { wide: 3, high: 5 });
}

/**
 * A card that has come down flat and never lain flat: it stands on two edges with its back up, high enough to walk under. Middle of the floor under
 * it, how far apart its feet are, how high its back is and how deep it is; one looks through it along `yaw`. Lined, as cards are, on the side nobody reads.
 */
export function bowed(m: Mason, x: number, z: number, yaw: number, o: { span: number; high: number; deep: number; lining: Coat; card: Coat }) {
  const n = 18,
    thick = 0.17,
    // Fuller on one side, as it fell.
    at = (t: number, d: number, off: number): P => {
      const a = PI * t,
        lean = 0.16 * Math.sin(a) * o.span,
        [cx, cy] = [-Math.cos(a) * (o.span / 2 + off) + lean, Math.max(0, Math.sin(a)) ** 0.74 * (o.high + off)];
      return [cx, cy + (d > 0 ? 0.5 : -0.2) * Math.sin(a) ** 2, d * o.deep * 0.5 + 0.35 * Math.sin(a * 2)];
    },
    line = { solid: false, cell: 99, double: false } as const;
  m.at(x, 0, z, yaw, () => {
    for (let i = 0; i < n; i++) {
      const [a, b] = [i / n, (i + 1) / n],
        round = 0.86 + 0.26 * Math.sin(PI * (a + b) / 2);
      // Its face, on top; the lining, with a border, under it.
      for (const [d0, d1] of [[-1, 0], [0, 1]]) m.quad(at(a, d1, thick), at(b, d1, thick), at(b, d0, thick), at(a, d0, thick), { ...o.card, double: false });
      for (const [d0, d1, edge] of [[-1, -0.86, 1], [-0.86, 0, 0], [0, 0.86, 0], [0.86, 1, 1]])
        m.quad(at(a, d0, 0), at(b, d0, 0), at(b, d1, 0), at(a, d1, 0), { ...(edge ? o.card : { ...o.lining, tint: shade(o.lining.tint as number, round) }), ...line });
      // Its thickness, all the way round.
      m.quad(at(a, 1, 0), at(b, 1, 0), at(b, 1, thick), at(a, 1, thick), { ...pages, glow: 0.5, ...line });
      m.quad(at(b, -1, 0), at(a, -1, 0), at(a, -1, thick), at(b, -1, thick), { ...pages, glow: 0.5, ...line });
    }
  });
}

/** A strip of carpet laid along a line, on whatever floor there is at `y`. */
export function runner(m: Mason, way: P[], w: number, coat: Coat, trim: Coat) {
  const pts = spline(way, way.length * 6);
  const p = (i: number, s: number, fold = 0): P => {
    const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]],
      l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
      ux = (b[0] - a[0]) / l, uz = (b[2] - a[2]) / l,
      d = s * w * (1 + 0.045 * Math.sin(2.3 * i + s)) + 0.06 * Math.sin(i * 0.48),
      t = fold * (0.33 + 0.31 * s),
      h = Math.abs(s) * (0.008 + 0.015 * Math.sin(i * 1.7 + s)) + (fold <= 1 ? fold * (0.15 - 0.05 * s) : 0.03 + (2 - fold) * 0.12);
    return [pts[i][0] - uz * d + ux * t, pts[i][1] + h, pts[i][2] + ux * d + uz * t];
  };
  for (const [a, b, c] of [[-0.5, -0.46, trim], [-0.46, 0, coat], [0, 0.46, coat], [0.46, 0.5, trim]] as const) {
    const faded = (i: number, s: number) => !s ? (i % 4 ? 0x55948a : 0x70a394) : c.tint!;
    for (let i = 0; i + 1 < pts.length; i++) {
      m.quad(p(i, a), p(i, b), p(i + 1, b), p(i + 1, a), { ...c, solid: false, cell: 99 }, undefined,
        { tint: [faded(i, a), faded(i, b), faded(i + 1, b), faded(i + 1, a)] });
    }
    // A slanting band of pale thread across the turned-back end.
    for (const [lo, hi, tint, glow] of [[0, 1, 0x29796b, 0.31], [1, 1.68, 0x62ac96, 0.52], [1.68, 1.86, 0xffdb9e, 0.63], [1.86, 2, 0x31695e, 0.36]]) {
      m.quad(p(0, a, lo), p(0, b, lo), p(0, b, hi), p(0, a, hi),
        { ...c, tint: c === coat ? tint : c.tint, glow, solid: false, cell: 99 });
    }
  }
}
