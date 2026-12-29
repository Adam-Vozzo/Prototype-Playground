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

/** Her train hangs spread over the rail, pleated at the neck and scalloped
 * where the good wool ends. The eye of each feather is a loop of gold braid. */
export function train(m: Mason) {
  const gold = deco({ tex: 'twist', tint: 0xffce80, glow: 0.55 }),
    oak = deco({ tex: 'beech', tint: 0x935f44 }),
    rod = 27.2;
  tube(m, [[20.44, rod, -7], [20.44, rod, 7]], 0.26, oak, { n: 10 });
  for (const z of [-6.7, 6.7]) tube(m, [[20.1, rod, z], [21.55, rod, z]], 0.35, gold, { n: 8 });
  for (let i = -6; i <= 6; i++) {
    const point = (u: number, v: number): P => {
      const t = (i + u - 0.5) / 6.5, fold = Math.sin(Math.PI * u);
      return [20.5 - 0.27 * (1 - v) - (0.52 + v * 0.8) * fold - 0.24 * Math.sin(v * Math.PI),
        rod - v * (19 - 5.6 * t * t + 1.04 * fold), t * (6.2 + v * 11.6)];
    };
    drape(m, 10, 24, point, { tex: 'cloth', tint: i % 2 ? 0x1c6669 : 0x255166, glow: 0.2 }, { wide: 2.4, high: 17 });
    const braid = (a: number, b: number, n: number, radius: number) =>
      tube(m, Array.from({ length: n + 1 }, (_, j) => point(j / n, a + b * Math.sin(Math.PI * j / n))), radius, gold, { n: 5 });
    braid(1, 0, 10, 0.1);
    braid(0.94, -0.02, 10, 0.038);
    for (const k of [1, 0.52]) {
      const eye = Array.from({ length: 25 }, (_, j): P => {
        const a = j * Math.PI / 12, v = Math.cos(a), [x, y, z] = point(0.5 + 0.32 * k * Math.sin(a) * (1 + 0.26 * v), 0.82 + k * 0.1 * v);
        return [x - 0.036, y, z];
      });
      tube(m, eye, k * 0.065, k === 1 ? gold : deco({ tex: 'twist', tint: 0x77d6bf, glow: 0.55 }), { n: 5, caps: false });
    }
  }
  m.lamp(17.5, 16.4, -2, 0xffde99, 14, 2.1);
}
