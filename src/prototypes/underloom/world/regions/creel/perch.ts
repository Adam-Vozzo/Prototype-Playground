import type { Mason, P } from '../../../areas/mason';
import { laid } from '../../../look/paint';
import { chance, deco, drape, shade, tube } from '../../kits/common';
import { SEAMS } from './dress';
import { deck } from './scaffold';

/** Oil goes dark where shoes don't take it off. Cut the top at the seams in
 * the plank sheet. The lip, the joists and the one flat collider stay as laid. */
export function trodden(m: Mason, x0: number, z0: number, x1: number, z1: number, y: number, open: string, path: [number, number][]) {
  const quad = m.quad.bind(m);
  m.quad = (a, b, c, d, coat, uv, soft) => {
    if (coat.tex === 'plank' && coat.solid && a[1] === y && c[1] === y)
      return quad(a, b, c, d, { ...coat, unseen: true });
    quad(a, b, c, d, coat, uv, soft);
  };
  deck(m, x0, z0, x1, z1, y, { open });
  m.quad = quad;

  const rand = chance(m, x0, y, z0, 158), size = laid('plank'),
    rows = Math.ceil(z1 - z0), wood = deco({ tex: 'plank' });
  for (let n = Math.floor(x0 / size); n * size < x1; n++) for (let i = 0; i < 9; i++) {
    const a = Math.max(x0, (n + SEAMS[i]) * size), b = Math.min(x1, (n + SEAMS[i + 1]) * size);
    if (b <= a) continue;
    const x = (a + b) / 2, wear = 0.89 + 0.15 * rand(), width = 1.6 + 0.66 * rand(),
      colour = (z: number) => {
        let near = Infinity;
        for (let j = 1; j < path.length; j++) {
          const [u, v] = path[j - 1], dx = path[j][0] - u, dz = path[j][1] - v,
            t = Math.max(0, Math.min(1, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz)));
          near = Math.min(near, Math.hypot(x - u - t * dx, z - v - t * dz));
        }
        return shade(0xffecd5, wear * (0.43 + 0.57 * Math.exp(-0.55 * (near / width) ** 2)));
      };
    let last = z0, tint = colour(z0);
    for (let j = 1; j <= rows; j++) {
      const z = z0 + (z1 - z0) * j / rows, next = colour(z);
      m.quad([a, y, z], [b, y, z], [b, y, last], [a, y, last], wood, undefined, { tint: [next, next, tint, tint] });
      last = z;
      tint = next;
    }
  }
}

/** No sun in the backs of her presses. Keep the rails and the shelf fronts bright. */
export function shaded(m: Mason, build: () => void) {
  const quad = m.quad.bind(m);
  m.quad = (a, b, c, d, coat, uv, soft) => quad(a, b, c, d, coat.tex === 'spools'
    ? { ...coat, tint: shade(coat.tint ?? 0xffffff, 0.54), glow: 0 } : coat, uv, soft);
  build();
  m.quad = quad;
}

// Reels lying end-on in the actual recesses, well behind the lip of the rack.
// A bare pigeonhole beside them gives the eye a measure of the depth.
export function tier(m: Mason, z: number, rows: number) {
  const rand = chance(m, 0, 0, z, 43),
    pin = deco({ tex: 'beech', tint: 0xb19264 }),
    yarn = [0x42637a, 0x6c6579, 0x606787, 0x328481, 0x946467, 0x317c85];
  m.at(0, 0, z, z < 0 ? 0 : Math.PI, () => {
    for (let i = 0; i < 10; i++) for (let j = 0; j < rows; j++) {
      const x = -18 + 4 * i, y = 0.123 + 3.2 * j;
      if (rand() < 0.22) continue;
      const pair = rand() < 0.54;
      for (const k of pair ? [-1, 1] : [0]) {
        const r = pair ? 0.67 + rand() * 0.18 : 1.08 + rand() * 0.24,
          centre = x + (pair ? k * 0.9 : rand() - 0.5),
          at = (d: number): P => [centre, y + r, d],
          front = -0.12 - rand() * 0.37,
          cloth = deco({ tex: 'wound', tint: yarn[Math.floor(rand() * yarn.length)], glow: 0.16 });
        tube(m, [at(-1.13), at(front)], r, cloth, { n: 10 });
        tube(m, [at(front - 0.02), at(front + 0.08)], r * 0.31, pin, { n: 8 });
        tube(m, [at(front + 0.08), at(front + 0.09)], r * 0.15, deco({ tint: 0x21192b }), { n: 6 });
      }
      if (rand() < 0.43) m.box(x + 0.84, y - 0.17, 0.12, 0.56, 0.29, 0.035, pin, 'n');
    }
  });
}

/** The train is pinned open like a great fan above her perch. Each pleat
 * ends in a scallop and an eye. The gold cord runs on the ridges of the folds. */
export function train(m: Mason) {
  const gold = deco({ tex: 'twist', tint: 0xffc76b, glow: 0.94 }),
    silk = deco({ tex: 'twist', tint: 0x80ffeb, glow: 0.73 }),
    dark = deco({ tex: 'cloth', tint: 0x142544, double: true }),
    brass = deco({ tex: 'brass', tint: 0xffbc5e, glow: 0.42 });
  for (let i = -6; i <= 6; i++) {
    const point = (u: number, v: number, lift = 0): P => {
      const t = (i + u - 0.5) / 6.5, a = t * 1.39,
        fold = Math.sin(Math.PI * u), r = 2.3 + v * (15.05 + 1.42 * fold),
        x = 20.76 - fold * (0.28 + v * 0.72) - 0.49 * Math.sin(Math.PI * v);
      return [x - lift, 4.7 + r * Math.cos(a) * 1.16, r * Math.sin(a)];
    };
    drape(m, 12, 20, point, { tex: 'cloth', tint: i % 2 ? 0x02a6ac : 0x008492, glow: 0.48 }, { wide: 2.6, high: 18 });
    for (const v of [0.96, 1])
      tube(m, Array.from({ length: 13 }, (_, j) => point(j / 12, v, 0.04)), v === 1 ? 0.116 : 0.04, gold, { n: 5 });
    tube(m, Array.from({ length: 15 }, (_, j) => point(0.5, 0.68 * j / 14, 0.05)), 0.054, silk, { n: 5 });
    const eye = (a: number, k: number): P => {
      const v = Math.cos(a);
      return point(0.5 + 0.37 * k * Math.sin(a) * (1 + 0.26 * v), 0.793 + 0.115 * k * v, 0.06);
    };
    for (const k of [1, 0.59]) {
      const loop = Array.from({ length: 25 }, (_, j) => eye(j * Math.PI / 12, k));
      tube(m, loop, k === 1 ? 0.088 : 0.073, k === 1 ? gold : silk, { n: 5, caps: false });
    }
    drape(m, 12, 3, (u, v) => eye(u * Math.PI * 2, 0.58 * v), dark, { wide: 4, high: 0.9 });
    const [x, y, z] = point(0.5, 1);
    tube(m, [[x - 0.14, y, z], [21.55, y, z]], 0.135, brass, { n: 8 });
  }
  // A brass rosette holds the whole train to the back wall.
  tube(m, [[19.97, 5.55, 0], [21.55, 5.55, 0]], 1.93, brass, { n: 20 });
  tube(m, [[19.68, 5.55, 0], [19.98, 5.55, 0]], 1.57, dark, { n: 20 });
  m.lamp(17.6, 15.2, 0, 0x6cfff3, 13, 1.6);
}
