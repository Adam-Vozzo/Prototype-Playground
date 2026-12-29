import { societyOf } from '../../../fauna/society';
import type { Room } from '../../types';

/** A flash on the eye of the red cord when it is safe to look past the bank. */
export function glint(r: Room) {
  const { game, m } = r, society = societyOf(game);
  const metal = { tex: 'plain', glow: 1.9, tint: 0xfff1a1, solid: false, double: true } as const;
  const flash = m.part(() => {
    for (const [w, h] of [[0.7, 0.09], [0.09, 1.05]])
      m.quad([-w, 0, 0], [0, h, 0], [w, 0, 0], [0, -h, 0], metal);
  });
  m.place(flash, -5.6, 2.6, -24.92);
  let scale = 0;
  r.every((dt) => {
    if (game.save.taken['th-temper-den']) {
      flash.node.visible = false;
      return;
    }
    const jaw = society.creatures.find((a) => a.species === 'shuttlejaw' && !a.dead && !a.gone && r.box.containsPoint(a.pos));
    const p = game.player.pos;
    const clear = !jaw || (p.x - jaw.pos.x) * Math.sin(jaw.yaw) + (p.z - jaw.pos.z) * Math.cos(jaw.yaw) < 0;
    scale += ((clear ? 1 : 0) - scale) * Math.min(1, dt * 8);
    flash.node.visible = scale > 0.05;
    flash.node.scale.setScalar(scale * (0.13 + 0.9 * Math.max(0, Math.cos(game.time * 3.3)) ** 12));
  });
}
