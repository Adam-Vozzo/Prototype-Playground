/**
 * What people and animals have left lying about in the mill, and what they have worn away.
 *
 *   cart      3.4 m   the wool cart, on two wheels as tall as a man, shafts down
 *   skep      1.6 m   a wicker basket on castors, for carrying fleece about; `full` heaps it
 *   swept     2-4 m   boards somebody sweeps every morning, the ridge it makes, and the broom
 *   rubbed    column  a band polished by passing Fleeces, with their wool caught on it
 *   mitts     line    knitted things pegged out to dry between two points
 *   scales    2.6 m   a beam with two pans: wool in one, somebody's idea of a pound in the other
 */
import { beam, c, chance, dark, dist, k, mixP, old, tau, tube, turned, type Coat, type Mason, type P } from './mill';

const spoke: Coat = { ...old, tint: 0x9a8472, solid: 'wood' },
  wicker: Coat = { tex: 'wool', tint: 0xb08a58, solid: 'wood' };

function wheel(m: Mason, x: number, y: number, z: number, R: number, n = 14) {
  const rim: P[] = Array.from({ length: n + 1 }, (_, i) => [x, y + Math.cos((i / n) * tau) * R, z + Math.sin((i / n) * tau) * R]);
  tube(m, rim, 0.09, { ...dark, solid: false, uv: 1 }, { n: 4, caps: false });
  tube(m, rim.map((q) => [q[0], y + (q[1] - y) * 0.92, z + (q[2] - z) * 0.92] as P), 0.1, { ...spoke, solid: false, uv: 1 }, { n: 4, caps: false });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI + 0.2;
    beam(m, [x, y + Math.cos(a) * R * 0.9, z + Math.sin(a) * R * 0.9], [x, y - Math.cos(a) * R * 0.9, z - Math.sin(a) * R * 0.9], 0.08, 0.1, { ...spoke, solid: false });
  }
  m.box(x, y - 0.18, z, 0.44, 0.36, 0.36, { ...spoke, tint: 0x7d6a5c, solid: false });
}
/** Its bed is 1.1 m up; `nose` tips it forward on to its shafts. Runs along z, shafts to +z. */
export function cart(m: Mason, x: number, y: number, z: number, yaw: number, o: { nose?: number; load?: number } = {}) {
  c.tilted(m, x, y, z, yaw, o.nose ?? 0.16, 0, () => {
    for (const s of [-1, 1]) {
      wheel(m, s * 1.25, 0.95, 0, 0.98);
      m.box(s * 0.86, 1.3, 0, 0.1, 0.75, 3.1, { ...spoke, tint: 0x8c5a4a });
      beam(m, [s * 0.62, 1.08, 1.5], [s * 0.5, 0.95, 4], 0.11, 0.13, spoke);
    }
    m.box(0, 1.02, 0, 1.8, 0.16, 3.2, spoke);
    m.box(0, 1.18, -1.55, 1.7, 0.6, 0.1, { ...spoke, tint: 0x8c5a4a });
    beam(m, [-1.3, 0.95, 0], [1.3, 0.95, 0], 0.14, 0.14, dark);
    for (let i = 0; i < (o.load ?? 1); i++) k.bale(m, 0.05, 1.18 + (i > 1 ? 0.9 : 0), -0.75 + (i % 2) * 1.35, 1.5, 0.9, 1.2, { yaw: 0.06 * (i % 2 ? 1 : -1) });
  });
}
export function skep(m: Mason, x: number, y: number, z: number, yaw = 0, full = true) {
  m.at(x, y, z, yaw, () => {
    turned(m, 0, 0.14, 0, [[0, 0.62], [0.5, 0.72], [0.95, 0.78], [1, 0.84], [1.06, 0.78]], 9, wicker, { caps: false });
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) m.box(a * 0.42, 0, b * 0.42, 0.14, 0.16, 0.14, { ...dark, solid: false }, 't');
    if (full) turned(m, 0, 0.8, 0, [[0, 0.74], [0.4, 0.7], [0.68, 0.4], [0.76, 0.02]], 8, { ...k.floor, tint: 0xe9dcc4 }, { caps: false });
    else turned(m, 0, 0.84, 0, [[0, 0.76], [0.06, 0.4], [0.02, 0.02]], 8, { ...k.floor, tint: 0xe9dcc4 }, { caps: false });
  });
}
/** A piece of bare floor w by d, level at `y`. The broom leans on whatever is `lean` from its middle. */
export function swept(m: Mason, x: number, y: number, z: number, w: number, d: number, yaw: number, lean: P) {
  const r = chance(m, x, y, z);
  m.at(x, y, z, yaw, () => {
    m.box(0, 0, 0, w, 0.05, d, { tex: 'plank', tint: 0xb9a690, solid: 'wood', foot: 0 }, 'b');
    // What was swept, along two sides of it.
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const u = ((i + 0.5) / 5 - 0.5) * d;
        m.box(s * (w / 2 + 0.22), -0.1, u, 0.5, 0.3 + r() * 0.2, d / 5, { ...k.floor, solid: false, cell: 3 }, 'b');
      }
  });
  const [a, b, e] = lean;
  m.bar([a, b, e], [a + (x - a) * 0.12, y + 0.3, e + (z - e) * 0.12], 0.035, { ...spoke, solid: false }, 5);
  m.at(a + (x - a) * 0.12, y + 0.04, e + (z - e) * 0.12, yaw, () => m.box(0, 0, 0, 0.5, 0.3, 0.16, { tex: 'wool', tint: 0xb59a62, solid: false }, 'b'));
}
/** What a column looks like where something woolly has leant on it for forty years. `y` is the ground. */
export function rubbed(m: Mason, x: number, y: number, z: number, R: number) {
  const r = chance(m, x, y, z);
  turned(m, x, y + 0.7, z, [[0, R * 1.02], [0.2, R * 1.05], [1.5, R * 1.05], [1.7, R * 1.02]], 8, { tex: 'iron', tint: 0xcfc8cc, solid: false }, { caps: false });
  for (let i = 0; i < 4; i++) {
    const a = r() * tau;
    m.card(x + Math.sin(a) * (R + 0.06), y + 0.6 + r() * 1.4, z + Math.cos(a) * (R + 0.06), 0.7, 0.5, a, { tex: 'wisps', tint: 0xe9dcc4, cell: 99 });
  }
}
const yarns = [0xb4503c, 0x3f5f8c, 0xd2a03a, 0x6d8b64, 0xa8648a];
export function mitts(m: Mason, a: P, b: P, n = 5) {
  const r = chance(m, ...a),
    L = dist(a, b),
    yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]),
    at = (t: number): P => {
      const p = mixP(a, b, t);
      return [p[0], p[1] - Math.sin(t * Math.PI) * L * 0.05, p[2]];
    };
  tube(m, [0, 0.25, 0.5, 0.75, 1].map(at), 0.018, { tex: 'plain', tint: 0xcabf9f, solid: false, uv: 1 }, { n: 4, caps: false });
  for (let i = 0; i < n; i++) {
    const p = at((i + 0.7) / (n + 0.4)),
      h = 0.42 + r() * 0.5;
    m.at(p[0], p[1] - h, p[2], yaw, () => m.box(0, 0, 0, h * 0.55, h, 0.07, { tex: 'wool', tint: yarns[(i * 2 + Math.floor(r() * 2)) % 5], solid: false, cell: 0.7 }));
  }
}
export function scales(m: Mason, x: number, y: number, z: number, yaw: number) {
  m.at(x, y, z, yaw, () => {
    m.box(0, 0, 0, 0.9, 0.2, 0.9, old);
    m.box(0, 0.2, 0, 0.22, 2.5, 0.22, dark);
    beam(m, [-1.5, 2.45, 0], [1.5, 2.85, 0], 0.1, 0.14, { ...dark, tint: 0xb08c60 });
    for (const [u, v, d] of [[-1.45, 2.4, 1.9], [1.45, 2.78, 1.7]] as const) {
      for (const q of [-0.45, 0.45]) m.bar([u, v, 0], [u + q, v - d + 0.1, 0], 0.02, { ...dark, solid: false }, 4);
      turned(m, u, v - d, 0, [[0, 0.3], [0.05, 0.56], [0.14, 0.62]], 9, { ...dark, tint: 0xb08c60 }, { caps: true });
    }
    k.bale(m, -1.45, 0.62, 0, 0.8, 0.55, 0.7, { yaw: 0.3 });
    turned(m, 1.45, 1.2, 0, [[0, 0.18], [0.3, 0.2], [0.36, 0.08], [0.46, 0.1]], 7, dark);
  });
}
