/** Small carpentry the rooms round the town share. */
import type { Doorway } from '../../types';
import { beam, deco, shade, type Coat, type Mason, type P } from '../../kits/common';

export const boards: Coat = { tex: 'plank', tint: 0xa58a68, solid: 'wood', cell: 2.6 };
export const timber: Coat = { tex: 'blackoak', tint: 0x9c8064, solid: 'wood', foot: 0, cell: 3 };
export const iron: Coat = { tex: 'girder', tint: 0x9a8c78, solid: 'metal', foot: 0, cell: 3 };
/** The town's own green, as on its lamps, its hoops and its bucket. */
export const green = 0x7fa894;
export const lampGold = 0xffc27a;

const yaws = { n: Math.PI, s: 0, e: Math.PI / 2, w: -Math.PI / 2, up: 0, down: 0 };
/** A doorway standing by itself in the outer 0.6 m of the box: two posts `side` wide, a lintel `over` high, and a sill. */
export function portal(m: Mason, q: Doorway, coat: Coat, o: { side?: number; over?: number; sill?: Coat } = {}) {
  const side = o.side ?? 0.9,
    over = o.over ?? 0.9;
  m.at(...q.at, yaws[q.face], () => {
    for (const s of [-1, 1]) m.box(s * (q.wide / 2 + side / 2), 0, -0.3, side, q.high + over, 0.6, coat, 'b');
    m.box(0, q.high, -0.3, q.wide, over, 0.6, coat, 'ew');
    m.box(0, -0.2, -0.33, q.wide, 0.226, 0.66, { ...(o.sill ?? timber), tint: shade((o.sill ?? timber).tint!, 1.5) }, 'bnsew');
  });
}
const oak = timber;
/** An open wooden stair, seen from below as well: its foot at (x,y,z), going up along -z of the frame. */
export function steps(m: Mason, x: number, y: number, z: number, yaw: number, w: number, rise: number, run: number, o: { coat?: Coat; rails?: string; frame?: Coat } = {}) {
  const n = Math.max(1, Math.round(rise / 0.36)),
    timber = o.frame ?? oak,
    c = o.coat ?? boards;
  m.at(x, y, z, yaw, () => {
    for (let i = 0; i < n; i++) m.box(0, ((i + 1) * rise) / n - 0.115, (-(i + 0.5) * run) / n, w, 0.1, run / n + 0.12, { ...c, tint: shade(c.tint!, i % 3 ? 1 : 0.9), cell: 9 });
    for (const [s, k] of [[-1, 'w'], [1, 'e']] as const) {
      const X = (s * (w + 0.1)) / 2;
      beam(m, [X, -0.05, 0], [X, rise - 0.15, -run], 0.12, 0.36, { ...timber, solid: false });
      if (!(o.rails ?? 'we').includes(k)) continue;
      const posts = Math.max(2, Math.round(Math.hypot(rise, run) / 2.6));
      for (let i = 0; i <= posts; i++) m.box(X, (rise * i) / posts, (-run * i) / posts, 0.1, 1.05, 0.1, deco(timber), 'b');
      beam(m, [X, 1.05, 0], [X, rise + 1.05, -run], 0.12, 0.09, deco(timber));
      beam(m, [X, 0.55, 0], [X, rise + 0.55, -run], 0.05, 0.05, deco(timber));
for (let i = 0; i < posts; i++) m.clip(X, (rise * i) / posts, (-run * (i + 0.5)) / posts, 0.08, 1.05 + rise / posts, run / posts, 'wood');
    }
  });
}
/** Loose end over a line: washing, a rag, a sign of the town. Hangs from the points between a and b. The wind takes a cloth by its v squared: 0 at the line, 1 at the hem, or it flies about the whole room. */
export function washing(m: Mason, a: P, b: P, tints: readonly number[], h = 0.9) {
  m.bar(a, b, 0.018, deco({ tex: 'twist', tint: 0x9c8c70 }), 3);
  const n = tints.length;
  tints.forEach((t, i) => {
    const at = (k: number, y: number): P => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - y, a[2] + (b[2] - a[2]) * k],
      [k0, k1] = [(i + 0.14) / n, (i + 0.86) / n],
      long = h * (0.7 + ((i * 7) % 5) * 0.12);
    m.quad(at(k0, long), at(k1, long), at(k1, 0), at(k0, 0), { tex: 'cloth', tint: t, double: true, sway: true, solid: false, cell: 9 }, [[0, 1], [0.8, 1], [0.8, 0], [0, 0]]);
  });
}

/** A rim board all round a floor whose top is at y, hiding the ends of its joists, so that its edge is as thick as what bears it. `skip` sides (nsew) where it runs on. */
export function skirt(m: Mason, x: number, y: number, z: number, w: number, d: number, o: { h?: number; out?: number; coat?: Coat; skip?: string } = {}) {
  const { h = 0.72, out = 0.16, skip = '' } = o,
    c: Coat = { ...timber, cell: 5, solid: 'wood', ...o.coat };
  for (const s of [-1, 1]) {
    if (!skip.includes(s > 0 ? 's' : 'n')) m.box(x, y - h - 0.035, z + s * (d / 2 + out), w + out * 2 + 0.1, h, 0.1, c, '');
    if (!skip.includes(s > 0 ? 'e' : 'w')) m.box(x + s * (w / 2 + out), y - h - 0.045, z, 0.1, h - 0.02, d + out * 2 - 0.1, c, 'ns');
  }
}
