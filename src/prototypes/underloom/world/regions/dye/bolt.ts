/** The Woad Vat, for as long as its rod lets go. */
import * as T from 'three';
import { air, calm } from '../../../look/air';
import type { P3, Room } from '../../types';
import { HOOKS, LEVEL, OVER, RX, RZ, hang } from './cables';

/** What one sees when it lets go: every cable with a thread of light on it, and the air as bright as noon. Gently, for whoever has asked for that. */
export function bolt(r: Room) {
  const { game: g } = r,
    lit = new T.Group(),
    glow = new T.MeshBasicMaterial({ color: 0xbfe2ff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false }),
    line = (pts: P3[], R: number) => lit.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => r.p(...p))), 22, R, 4), glow));
  HOOKS.forEach((h, i) => i % 2 && line(hang(h).map(([x, y, z], k): P3 => [x + (k % 2 ? 0.16 : -0.16), y + 0.1 + (k % 2) * 0.22, z]), 0.05));
  line([[RX, LEVEL + 2.4, RZ], [RX + 0.4, LEVEL + 1.5, RZ + 0.3], [RX - 0.3, LEVEL + 0.8, RZ - 0.2], [RX + 0.2, LEVEL - 0.2, RZ + 0.1]], 0.09);
  line([[2, 7.4, -4], [6, 8.2, -1.6], [9.4, 8.95, 0.2], [12, 7.7, 1], [13.2, 3.6, 1.2], [13.6, 1.1, 1.3], [14.5, 2, 1.4]], 0.06);
  // Over the rim and down, for whoever is standing at the door and wondering.
  line(OVER.map(([x, y, z], k): P3 => [x + (k % 2 ? 0.2 : -0.2), y + 0.24, z]), 0.07);
  lit.visible = false;
  r.m.group.add(lit);
  const fog = new T.Color(),
    day = new T.Color(0x9cc8f4);
  let t = 9,
    on = false;
  const inside = () => {
    const o = r.p(0, 0, 0),
      p = g.player.pos;
    return Math.abs(p.x - o.x) < 22 && Math.abs(p.z - o.z) < 22 && p.y > o.y - 1 && p.y < o.y + 24;
  };
  const dark = () => {
    if (!on) return;
    on = lit.visible = false;
    air.uBolt.value = 0;
    if (inside()) air.uFog.value.copy(fog);
  };
  r.every((dt) => {
    if (!on) return;
    t += dt;
    const soft = calm || g.save.settings.dim,
      // Once, and a little after-thought.
      k = soft ? 0.35 * Math.max(0, Math.sin(Math.min(1, t / 1.2) * Math.PI)) : Math.max(0, 1 - t / 0.5) ** 1.4;
    if (t > (soft ? 1.2 : 0.5) || !inside()) return dark();
    air.uBolt.value = 0.85 * k;
    air.uFog.value.copy(fog).lerp(day, k);
    glow.opacity = k;
  });
  r.off(dark);
  return () => {
    if (!inside()) return;
    if (!on) fog.copy(air.uFog.value);
    on = lit.visible = true;
    t = 0;
  };
}
