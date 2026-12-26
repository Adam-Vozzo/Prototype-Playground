/** A wall of lint: soft, packed, and in the way until somebody comes through it at speed. The lock of the running stitch. */
import * as T from 'three';
import type { Coat } from '../../../areas/mason';
import type { Mark, Room } from '../../types';

/** Stands with its foot at the mark, across the way the mark looks. `id`: its place in the save. `burst` runs when it goes, or at once if it has gone. */
export function lintWall(r: Room, id: string, mark: Mark, w: number, h: number, burst?: () => void) {
  if (r.get('burst:' + id)) return burst?.();
  const { game: g } = r,
    o = r.p(0, 0, 0),
    at = mark.at,
    n = new T.Vector3(Math.sin(mark.yaw), 0, Math.cos(mark.yaw)),
    part = r.m.part(() => {
      const c: Coat = { tex: 'thrum', tint: 0xd6d0b8, solid: 'cloth', cell: 1 };
      r.m.box(0, 0, 0, w, h, 0.9, c, 'b');
      for (let i = 0; i < 14; i++) {
        const x = (r.rand() - 0.5) * w * 0.9,
          y = 0.3 + r.rand() * (h - 0.9),
          s = i % 2 ? 1 : -1;
        r.m.lathe(x, y - 0.3, s * 0.36, [[0, 0.1], [0.12, 0.42], [0.4, 0.5], [0.66, 0.36], [0.76, 0.05]], 7, { ...c, solid: false });
      }
    }, true);
  r.m.place(part, at.x - o.x, at.y - o.y, at.z - o.z, mark.yaw);
  let give = 0,
    gone = false,
    said = 0;
  r.every((dt) => {
    if (gone) return;
    const p = g.player,
      d = p.pos.clone().sub(at),
      deep = Math.abs(d.dot(n)),
      side = Math.abs(d.x * n.z - d.z * n.x);
    said -= dt;
    const close = deep < 1.75 && side < w / 2 + 0.2 && d.y > -1 && d.y < h,
      into = -p.vel.dot(n) * Math.sign(d.dot(n));
    // Before they touch: a dash that meets something solid is over in that step.
    if (close && into > 2 && (p.move === 'dash' || p.move === 'slide')) {
      gone = true;
      r.set('burst:' + id);
      if (part.mover) g.solids.removeMover(part.mover);
      part.node.removeFromParent();
      const mid = at.clone().setY(at.y + h * 0.45);
      g.fx.burst('lint', mid, { count: 60, speed: 7, dir: p.vel.clone().normalize(), color: 0xe6dfc6 });
      g.fx.burst('dust', mid, { count: 26, speed: 4 });
      g.shake(0.45);
      g.sound.play('lint.burst', mid);
      g.hitstop(0.05);
      return burst?.();
    }
    // Walked into, it gives, and gives you back.
    const lean = close && deep < 1 && into > 0.5 ? 1 : 0;
    if (lean && said < 0) {
      said = 1.2;
      g.sound.play('lint.push', at);
      g.fx.burst('lint', p.pos.clone().setY(p.pos.y + 0.8), { count: 5, color: 0xe6dfc6 });
    }
    give += (lean - give) * Math.min(1, dt * 9);
    part.node.scale.z = 1 - give * 0.16;
  });
}
