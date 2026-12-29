/** A red seam in a pocket. The garment stays, even when its owner has been paid. */
import { thing } from '../../game/registry';
import type { Entity } from '../../game/types';
import type { P3, Room } from '../types';
import { deco } from './common';
import { tube } from './line';

export function sewnIn(r: Room, id: string, [x, y, z]: P3, yaw: number, paper: boolean) {
  const { m, game } = r, at = r.p(x, y, z),
    silk = deco({ tex: 'twist', tint: 0xff2316, glow: 0.86 }),
    gold = deco({ tex: 'brass', tint: 0xffce72, glow: 0.42 }),
    cover = deco({ tex: 'cloth', tint: paper ? 0x4960aa : 0x763f31, double: true }),
    pos = (u: number, v: number, w: number) => r.p(x + Math.cos(yaw) * u + Math.sin(yaw) * w, y + v, z - Math.sin(yaw) * u + Math.cos(yaw) * w),
    // A sewn-on pocket, bagged out at the middle. The yellow running stitch
    // round its edge is part of the coat. The red one across the mouth is not.
    mouth = (s: number): P3 => [s * 0.43, 0.07 * s * s, 0.24 - 0.15 * s * s],
    hem = (s: number): P3 => [s * 0.42, -0.57 + 0.12 * s * s, 0.08 - 0.06 * s * s],
    bag = m.part(() => {
      for (let j = -4; j < 4; j++) {
        const a = j / 4, b = (j + 1) / 4;
        m.quad(hem(a), hem(b), mouth(b), mouth(a), cover);
        m.bar(mouth(a), mouth(b), 0.025, cover, 5);
        m.bar(hem(a), hem(a + 0.15), 0.016, gold, 4);
      }
      for (const s of [-1, 1]) m.tri(hem(s), mouth(s), [0.42 * s, 0.05, -0.07], cover);
    });
  m.place(bag, x, y, z, yaw);
  if (game.save.taken[id]) return;
  const drop = () => r.item(id, r.mark(id).at);
  if (r.get('unsewn')) { drop(); return; }
  // The oilskin hangs high. Let a hand coming up from the door reach
  // the tail beneath its hem, before it can reach the coins.
  const tail: P3[] = paper ? [] : [[-0.08, -0.67, 0.47], [-0.39, -0.52, 0.4]];
  const points: P3[] = [...tail, [-0.59, -0.26, 0.31], [-0.51, -0.03, 0.2],
      ...Array.from({ length: 7 }, (_, j): P3 => {
        const [u, v, w] = mouth(j / 3 - 1);
        return [u, v + (j % 2 ? 0.046 : -0.047), w + 0.032];
      })],
    line = points.map(p => pos(...p)),
    fold = m.part(() => {
      if (paper) {
        const page = deco({ tex: 'cloth', tint: 0xfff5cd, glow: 0.64, double: true });
        m.quad([-0.31, -0.1, 0.11], [0.14, -0.1, 0.11], [0.3, 0.27, 0.05], [-0.18, 0.4, 0.05], page);
        m.tri([-0.18, 0.4, 0.06], [-0.22, 0.24, 0.11], [-0.04, 0.36, 0.09], gold);
        for (const v of [0.17, 0.23]) m.bar([-0.11, v, 0.104], [0.12, v - 0.058, 0.104], 0.012, cover, 4);
      } else {
        for (const u of [-0.15, 0.1]) m.bar([u, 0.05, 0.03], [u, 0.05, 0.1], 0.15, gold, 12);
      }
      tube(m, points.slice(0, tail.length + 3), 0.036, silk, { n: 6 });
    }, false),
    closed: Entity = {
      ...thing('pocket-seam', fold.node, [], at),
      seam: { line: () => line, pulls: 3, undone() {
        r.set('unsewn', 1);
        closed.gone = true;
        drop();
      } },
      update() {},
    };
  closed.node.position.copy(at);
  closed.node.rotation.y = yaw;
  r.add(closed);
}
