import { beam, c, chance, dark, deco, iron, old, shade, tau, tube, type Coat, type Mason, type P } from './mill';
import { bench, boots, skin } from './dress';

const cloth = [0x534973, 0x538489, 0xa47754, 0x748666, 0x955443, 0xbfb4a0, 0x404b68];
const brass = deco({ tex: 'brass', tint: 0xc49c62 });
const strap: Coat = { ...dark, solid: false, cell: 99 };

/** From the peg down. The last coat has the pin in its left pocket. */
function greatcoat(m: Mason, tint: number, h: number, left: boolean) {
  const wool = deco({ tex: 'cloth', tint, uv: 2 }),
    binding = { ...wool, tint: shade(tint, 0.65) },
    collar = { ...wool, tint: 0xdacbb4 };
  // The seams run down the sides. A ripple in the hem dies away towards the shoulders.
  const rings = [[-h, 0.33, 0.15], [-h * 0.56, 0.245, 0.128], [-0.3, 0.27, 0.14], [-0.17, 0.23, 0.12], [-0.09, 0.096, 0.08]];
  skin(m, rings.map(([y, w, d], j) => Array.from({ length: 17 }, (_, i): P => {
    const a = i * tau / 16, f = Math.cos(a * 5) * (j === 0 ? 0.035 : 0.009);
    return [Math.sin(a) * (w + f), y + (j === 0 ? f : 0), Math.cos(a) * (d + f)];
  })), { ...wool, double: true });
  tube(m, [[0, -0.13, -0.05], [0, 0.025, -0.04], [0, 0.025, 0.02], [0, -0.12, 0.02]], 0.023, binding, { n: 4 });
  for (const side of [-1, 1]) {
    const end = side * 0.355, y = -0.68 * h;
    tube(m, [[side * 0.18, -0.24, 0], [side * 0.31, -0.32, 0], [side * 0.35, y + 0.23, 0.04], [end, y, 0.09]], (t) => 0.116 - t * 0.036, wool, { n: 7 });
    m.bar([end, y + 0.075, 0.075], [end, y - 0.01, 0.092], 0.087, binding, 7);
    const lapel: [P, P, P, P] = [[0, -0.44, 0.157], [side * 0.18, -0.2, 0.119], [side * 0.098, -0.075, 0.031], [0, -0.16, 0.14]];
    if (side < 0) lapel.reverse();
    m.quad(...lapel, { ...collar, double: true });
  }
  beam(m, [0, -0.42, 0.141], [0, -h + 0.08, 0.173], 0.036, 0.022, binding);
  for (let i = 0; i < 3; i++) m.bar([0, -0.46 - i * 0.15, 0.128], [0, -0.46 - i * 0.15, 0.185], 0.027, brass, 6);
  m.box(left ? -0.13 : 0.13, -0.87, 0.13, 0.17, 0.15, 0.04, binding);
}

/** Forty coats. The two nearest rows also have a coat hanging across the end. */
export function cloakroom(m: Mason) {
  const rand = chance(m, -7, 1, 3);
  for (const [row, x] of [-7, -1, 5].entries()) {
    const bar = { ...old, tint: 0x71534a };
    m.box(x, 1.71, -5, 0.28, 0.28, 17, bar);
    for (const z of [-13.34, -7.8, -2.2, 3.34]) {
      m.box(x, 0, z, 0.23, 1.71, 0.23, bar, 'tb');
      m.box(x, 0, z, 0.31, 0.16, 0.31, strap, 'b');
      m.box(x, 1.66, z, 0.305, 0.35, 0.22, strap);
    }
    bench(m, [x + 0.62, 0, 3], [x + 0.62, 0, -13]);
    boots(m, [x - 0.16, 0, 3], [x - 0.16, 0, -13], 9);
    const peg = (empty: boolean, tint: number, special = false) => {
      tube(m, [[0, 0, 0], [0, -0.055, 0.21], [0, -0.02, 0.31], [0, 0.065, 0.32]], 0.026, brass, { n: 5 });
      if (!empty) m.at(0, -0.043, 0.256, (rand() - 0.5) * 0.27, () => greatcoat(m, tint, special ? 1.23 : 1.02 + 0.33 * rand(), special));
    };
    for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
      const special = !row && side < 0 && !i;
      m.at(x + side * 0.138, 1.85, 2.4 - 2.44 * i, side * Math.PI / 2, () =>
        peg((i === 6 && side > 0 && row !== 1) || (i === row + 1 && side < 0 && row > 0), special ? 0xb84c35 : cloth[Math.floor(rand() * cloth.length)], special));
    }
    if (row !== 2) m.at(x, 1.85, 3.49, 0, () => peg(false, row ? 0x988463 : 0x3c848c));
  }
}

/** The shop's packing cases are also the stair. Keep their lids clear. */
export function packingCase(m: Mason, x: number, y: number, z: number, w: number, h: number, d: number, tint: number) {
  m.box(x, y, z, w, h, d, { ...old, tint, cell: 1.2 }, y ? '' : 'b');
  const oak = deco({ tex: 'plank', tint: shade(tint, 1.26) }),
    n = Math.max(1, Math.round(h / 1.5));
  for (let i = 0; i < n; i++) {
    const bottom = y + h * i / n, top = bottom + h / n;
    for (const a of [bottom + 0.03, top - 0.13]) {
      m.box(x, a, z + d / 2, w, 0.1, 0.1, oak);
      for (const s of [-1, 1]) m.box(x + s * w / 2, a, z, 0.1, 0.1, d, oak);
    }
    for (const s of [-1, 1]) m.box(x + s * (w / 2 - 0.18), bottom + 0.01, z + d / 2 + 0.049, 0.089, h / n - 0.02, 0.044, strap);
    const u = x - w * 0.21, v = bottom + h / n * 0.48, face = z + d / 2;
    c.tilted(m, u, v, face + 0.015, 0, 0, Math.sin(x + v) * 0.16, () => {
      m.box(0, -0.12, 0, 0.39, 0.24, 0.018, deco({ tint: 0xe5d9b8 }));
      for (let j = 0; j < 3; j++) m.box(0, 0.055 - j * 0.055, 0.012, 0.27 - j * 0.045, 0.018, 0.009, { ...iron, solid: false });
    });
  }
}
