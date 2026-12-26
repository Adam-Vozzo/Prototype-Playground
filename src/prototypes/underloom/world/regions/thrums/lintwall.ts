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
      const c: Coat = { tex: 'roving', tint: 0xc8a090, solid: 'cloth', cell: 1 };
      r.m.box(0, 0, 0, w, h, 0.9, c, 'b');
      // Stuffed: it bulges out of both sides, and over the top.
      const puff = (x: number, y: number, q: number, s: number) => {
        const tint = [0xe8ccb4, 0xdcbca8, 0xdcb8ac, 0xf0d8c0][Math.floor(r.rand() * 4)],
          at = (i: number, j: number): [number, number, number] => {
            const [a, up] = [(i / 9) * Math.PI * 2, (j / 3) * (Math.PI / 2)];
            return [x + Math.cos(a) * Math.cos(up) * q * s, Math.max(0.01, y + Math.sin(a) * Math.cos(up) * q * 0.86), s * (0.4 + Math.sin(up) * q * 0.55)];
          };
        for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) r.m.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), { ...c, tint, solid: false, cell: 99 });
      };
      const [nx, ny] = [Math.round(w / 0.95), Math.round(h / 0.85)];
      for (const s of [-1, 1])
        for (let j = 0; j < ny; j++)
          for (let i = 0; i < nx; i++) puff(((i + 0.5 + (j % 2 ? 0.25 : -0.25)) / nx - 0.5) * w + (r.rand() - 0.5) * 0.2, ((j + 0.5) / ny) * h + (r.rand() - 0.5) * 0.16, 0.62 + r.rand() * 0.16, s);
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
