/** The Woad Vat, for as long as its rod lets go. */
import * as T from 'three';
import { air, calm } from '../../../look/air';
import type { P3, Room } from '../../types';
import { HOOKS, LEVEL, OVER, RX, RZ, canvas, fallen, hang } from './cables';

/** Never two within this long, whoever calls: a flash is a danger to some people from three a second on. (The rod lets go every five seconds.) */
const APART = 2;
/** For whoever has asked for less flashing, or for less movement: it grows light and dark again, and takes this long over it, s. */
const SLOW = 3;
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
  line([[14.6, 2.09, 1.5], [14.6, 2.1, 2.16], [14.5, 2, 2.4], [14.66, 2.18, 2.66], [14.6, 2.1, 2.86]], 0.055);
  // The tent itself goes white: over one, and where a piece of it hangs down in front of the door.
  const white = new T.MeshBasicMaterial({ color: 0xd4eaff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    at: number[] = [];
  for (const rows of [...canvas(), fallen()]) for (let i = 1; i < rows.length; i++) for (let j = 1; j < rows[i].length; j++) {
    const [a, b, c, d] = [rows[i - 1][j - 1], rows[i - 1][j], rows[i][j], rows[i][j - 1]].map((p) => r.p(...p));
    // Both ways round, as one sees it from both.
    for (const v of [a, b, c, a, c, d, c, b, a, d, c, a]) at.push(v.x, v.y, v.z);
  }
  const sheet = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(at, 3));
  // With normals it is the same shader as the threads of light, which is made while the room loads.
  sheet.computeVertexNormals();
  lit.add(new T.Mesh(sheet, white));
  // And throws it back at the floor, the staves and whoever is standing there.
  const lamps = ([[-13.5, 9.6, 16.4, 22, 7], [4, 13, 6, 36, 5]] as const).map(([x, y, z, reach, power]) => ({ power, lamp: Object.assign(g.light.lamp(r.p(x, y, z), 0xc4e0ff, reach, 0), { live: true, on: 0 }) }));
  r.off(() => {
    g.light.lamps = g.light.lamps.filter((l) => !lamps.some((q) => q.lamp === l));
  });
  lit.visible = false;
  r.m.group.add(lit);
  const fog = new T.Color(),
    day = new T.Color(0x9cc8f4);
  let t = 9,
    on = false,
    soft = false,
    since = APART;
  const inside = () => {
    const o = r.p(0, 0, 0),
      p = g.player.pos;
    return Math.abs(p.x - o.x) < 22 && Math.abs(p.z - o.z) < 22 && p.y > o.y - 1 && p.y < o.y + 24;
  };
  const dark = () => {
    if (!on) return;
    on = lit.visible = false;
    for (const { lamp } of lamps) lamp.on = 0;
    air.uBolt.value = 0;
    if (inside()) air.uFog.value.copy(fog);
  };
  r.every((dt) => {
    since += dt;
    if (!on) return;
    t += dt;
    // Once, and a little after-thought. Slowly: up and down like a hill, with no edge anywhere.
    const k = soft ? 0.175 * (1 - Math.cos(Math.min(1, t / SLOW) * Math.PI * 2)) : Math.max(0, 1 - t / 0.5) ** 1.4;
    if (t > (soft ? SLOW : 0.5) || !inside()) return dark();
    air.uBolt.value = 0.85 * k;
    air.uFog.value.copy(fog).lerp(day, k);
    glow.opacity = k;
    white.opacity = 0.85 * k;
    for (const { lamp, power } of lamps) (lamp.on = k > 0.01 ? 1 : 0), (lamp.power = power * k);
  });
  r.off(dark);
  return () => {
    if (!inside() || since < APART || (on && soft)) return;
    since = 0;
    soft = calm || !!g.save.settings.dim;
    if (!on) fog.copy(air.uFog.value);
    on = lit.visible = true;
    t = 0;
  };
}
