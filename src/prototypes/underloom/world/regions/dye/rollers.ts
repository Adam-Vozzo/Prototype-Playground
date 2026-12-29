/** The lengths on the winding drums are the record of the last dip. Once the
 * water has gone they still hang down to its old level. */
import { beam, d, deco, mix, shade, type Coat, type Dye, type Mason, type P } from './cellar';
import { RIBBON } from './dress';
import { skin, smooth } from './skin';
import { blend } from './steam';

const brass: Coat = { tex: 'stainedcopper', tint: 0xdc9966, solid: 'metal', glow: 0.22, cell: 2 },
  axle: Coat = { ...d.bears.wood, tint: 0x804738, cell: 2 };

/** In a wall's frame, the bearing cheeks project over the cloth. The short
 * end turns over the back of the drum. Leave both ends clear of the aisle. */
function drum(m: Mason, x: number, h: number, z: number, width: number, foot: number, dye: Dye, dry: boolean, turn: number, ceiling?: (u: number) => number) {
  const ink = RIBBON[dye], half = width / 2, drop = h - foot;
  m.at(x, h, z, 0, () => {
    m.bar([-half - 1.05, 0, 0], [half + 1.05, 0, 0], 0.32, axle, 12);
    for (const sign of [-1, 1]) {
      const a = sign * (half + 0.62);
      if (ceiling) {
        const rise = ceiling(a) - h;
        m.bar([a, 0.51, 0], [a, rise + 0.08, 0], 0.105, brass, 8);
        m.box(a, rise - 0.34, 0, 0.54, 0.5, 0.72, axle);
      } else {
        m.box(a, -1.32, -z + 0.2, 0.98, 2.7, 0.56, axle);
        beam(m, [a, -0.54, -z], [a, -0.54, 0.52], 0.48, 0.48, axle);
        beam(m, [a, -1.24, -z + 0.28], [a, -0.6, 0.08], 0.29, 0.29, axle);
      }
      m.bar([a - 0.23, 0, 0], [a + 0.23, 0, 0], 0.52, brass, 14);
      m.bar([a - 0.09, 0, 0], [a + 0.09, 0, 0], 0.66, axle, 16);
    }
    const n = ceiling ? 34 : Math.round(width * 2.4), folds = Math.round(width / 2.15),
      // The two narrow changes of weave at the bottom follow the hem.
      heights = ceiling ? [0, drop] : [0, 0.09, 0.21, 0.38, 0.47, 0.63, 1.2, 2.6, 3.1, 3.45, 4.1, 5.6, ...[0.5, 0.68, 0.83, 1].map(t => 5.6 + (drop - 5.6) * t)],
      drape = (u: number, v: number): P => {
        const t = 1 - v / drop, wave = u * folds * Math.PI * 2 + turn + 0.8 * t,
          sweep = Math.sin(t * 2.65) * (1.1 + turn * 0.16),
          fold = Math.sin(wave) * 0.31 + Math.sin(wave * 2 + t * 3) * 0.082;
        return [(u - 0.5) * width * (1 - t * 0.055) + 0.15 * sweep, v - drop + (0.25 * Math.sin(5 * u + turn) + fold * 0.4 + (ceiling ? 3.8 * (u - 0.5) ** 2 - 0.32 * Math.cos(u * 31.4) : 0)) * t, 0.36 + sweep * (1 - (u - 0.5) ** 2 * 2) + fold * smooth(0, 0.3, t)];
      },
      rows = heights.map(v => Array.from({ length: n + 1 }, (_, i) => drape(i / n, v)));
    for (let k = 1; k <= 6; k++) {
      const angle = k * Math.PI / 6;
      rows.push(rows[heights.length - 1].map(([a]): P => [a, 0.36 * Math.sin(angle), 0.36 * Math.cos(angle)]));
    }
    rows.push(rows[rows.length - 1].map(([a]): P => [a, -1.54 + 0.12 * Math.sin(a), -0.39]));
    const face: Coat = { tex: 'dyed', solid: 'cloth', double: true };
    if (ceiling) {
      // Start at the heart and follow the ties out to the four edges.
      // The folds therefore pass through the resist without breaking its line.
      const rim = [...rows[0].slice(0, n).map((_, i) => [i / n, 0]),
        ...Array.from({ length: 24 }, (_, i) => [1, i / 24]),
        ...rows[1].slice(0, n).map((_, i) => [1 - i / n, 1]),
        ...Array.from({ length: 24 }, (_, i) => [0, 1 - i / 24])];
      const colours = new Map<P, number>();
      const ties = rim.map(([u, v]) => {
        const x = (u - 0.5) * width, y = (v - 0.54) * drop,
          length = Math.hypot(x, y), a = Math.atan2(y, x),
          tip = Math.cos(8 * a + 0.31), leaf = Math.cos(8 * a - 0.16),
          star = 1.01 + 0.35 * tip, iris = 2.39 + 0.62 * leaf;
        return [[0, 0xff923f], [0.4, 0xffdf6e], [star, 0xfff5bd], [star + 0.04, 0xd01979],
          [star + 0.21, 0xa9146e], [star + 0.34, 0xfc528b], [iris - 0.28, 0xa92aeb],
          [iris, 0x8124c3], [iris + 0.04, 0xfcb6fa], [iris + 0.2, 0xffedc3],
          [iris + 0.24, 0x4f126e], [iris + 0.42, 0x50107a],
          ...[0.2, 0.45, 0.73, 0.88, 0.91, 0.94, 0.97, 1].map((t, i) =>
            [mix(iris + 0.42, length, t), [0x6f19ce, 0x973af0, 0x7816c3, 0x48137d, 0xffcd80, 0x6a20bd, 0x42196f, 0xffcf88][i]])]
          .map(([r, tint]) => {
            const p = drape(0.5 + x * r / length / width, 0.54 * drop + y * r / length);
            colours.set(p, tint);
            return p;
          });
      });
      skin(m, ties[0].map((_, j) => ties.map(points => points[j])), face,
        (p, normal) => [shade(colours.get(p)!, 0.92 + 0.22 * normal[0]), dry ? 0.72 : 0.98],
        { closed: true, flip: true, uv: (i, j) => [ties[i % ties.length][j][0] / 3, ties[i % ties.length][j][1] / 3] });
      skin(m, rows.slice(1), face, () => [0x631788, 0.75]);
    } else {
      const hems = new Set([...rows[1], ...rows[4]]);
      skin(m, rows, face, (p, normal) => {
        const [a, y] = p, v = y + drop, s = Math.abs(a) / half,
          band = hems.has(p),
          dyeing = 1 - smooth(2.5, drop * 0.84, v + Math.sin(a + turn) * 0.62),
          linen = blend(0x8a6960, 0xffdeb0, smooth(0, 0.85, -y / drop)),
          colour = blend(linen, ink, 0.12 + 0.83 * dyeing),
          light = 0.86 + normal[0] * 0.28 + 0.08 * Math.sin(a * 2.6 + turn);
        return [shade(blend(colour, 0xffecd0, band ? 0.63 : s > 0.97 ? 0.3 : 0), light), 0.22 + (dry ? 0.06 : 0.46) * dyeing];
      }, { uv: (i, j) => [width * i / n / 3, (heights[j] ?? drop + (j - heights.length + 1) * 0.19) / 3] });
    }
    // A turned hem, visible from below and from the side.
    for (let i = 0; i < n; i++) m.bar(rows[0][i], rows[0][i + 1], 0.055, deco({ tex: 'dyed', tint: shade(ink, 0.72) }), 5);
  });
}

export function rollers(m: Mason, low: boolean, vault: (x: number, z: number) => number) {
  m.at(-27.4, 0, 0, Math.PI / 2, () => {
    for (const [z, dye, width, h, phase] of [[-15.6, 'blue', 10.4, 21.2, 0.4], [0.6, 'yellow', 11.8, 23.4, 2.2], [15, 'red', 10.8, 20.1, 4.3]] as const)
      drum(m, -z, h, 2.55, width, 6.92, dye, low, phase);
  });
  // Above the madder gallery, directly across from the snow shutter.
  m.at(0, 0, 23.4, Math.PI, () => {
    drum(m, -19.8, 25.7, 3.95, 6.6, 15.8, 'red', low, 2.6);
    drum(m, -6.7, 23.6, 3.95, 7.4, 16.6, 'red', low, 0.3);
  });
  // The trial length is hung up between the blue and yellow launders.
  m.at(19.6, 0, 2.4, Math.PI, () => {
    drum(m, 0, 26.55, 0, 10.5, 18.95, 'yellow', low, 1.7, a => vault(19.6 - a, 2.4));
  });
  m.lamp(18.6, 23.4, -2.6, 0xbe45ff, 16, low ? 2.5 : 7);
  m.lamp(17.2, 23.7, -11.5, 0x406aff, 9, 4);
  // Old colour on both sides of the water line, round the stepped collar.
  for (const z of [-10, 6]) {
    const ink = z < 0 ? RIBBON.blue : RIBBON.yellow;
    for (const [y, wide, h] of [[5.86, 2.96, 0.59], [6.45, 2.78, 0.18], [6.63, 2.6, 0.21]]) {
      m.box(-18, y, z, wide, h, wide, { tex: 'slab', tint: blend(0x896462, ink, 0.54), solid: 'stone', cell: 1.2 });
    }
    for (const s of [-1, 1]) m.at(-18, 0, z, s > 0 ? 0 : Math.PI, () => {
      const wet = z < 0 ? s < 0 ? RIBBON.blue : RIBBON.yellow : s < 0 ? RIBBON.yellow : RIBBON.red;
      const rows = [0.72, 5.86, 6.84, 7.11, 7.48, 8.4, 10, 11.2].map(y =>
        Array.from({ length: 9 }, (_, i): P => [mix(-1.2, 1.2, i / 8), y, 1.218]));
      skin(m, rows, { tex: 'vatbrick', solid: false }, ([x, y]) => [blend(0xba9a86, wet, 0.88 * (1 - smooth(6.9, 10.9, y + Math.sin(5 * x + z) * 0.65))), 0.21]);
    });
  }
}
