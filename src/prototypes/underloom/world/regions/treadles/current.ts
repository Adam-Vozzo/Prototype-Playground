import * as T from 'three';
import { shaft } from '../../../look/glow';
import { chemistry } from '../../../sim/elements';
import type { Room } from '../../types';
import { deco, iron, oak, type P } from './bed';

/** Follow the water between the piers, drawing only the little pockets of
 * air it carries. A narrowing channel gathers them and they pick up speed. */
function run(r: Room, path: P[], count: number, speed: number, width: number, pinch = false) {
  const g = r.game, pathline = new T.CatmullRomCurve3(path.map((p) => r.p(...p))),
    length = pathline.getLength(), at = new T.Vector3(), silver = new T.Color(0xd2fff2);
  return (time: number, strength = 1) => {
    const { strokes } = chemistry(g);
    for (let i = 0; i < count; i++) {
      const t = (time * speed / length + i * 0.618034) % 1,
        u = pinch ? t * (0.38 + 0.62 * t) : t,
        a = i * 2.4 + time * 1.4, span = width * (pinch ? 1 - u * 0.91 : 1);
      pathline.getPointAt(u, at);
      at.x += Math.sin(a) * span * 0.35;
      at.y += Math.cos(a * 0.75) * span * 0.38;
      at.z += Math.sin(a * 0.35) * span;
      const d = at.distanceToSquared(g.camera.position);
      if (d > 38 * 38 || d < 2) continue;
      const fade = Math.min(1, t * 9, (1 - t) * 15, (d - 2) / 11, (38 * 38 - d) / 600);
      strokes.card(at, 0.085 + 0.035 * (i % 5), 'bubble', 0, silver, strength * fade * 0.85, 0.31);
    }
  };
}

/** The gate under the first pier takes the water off the race. */
export function race(r: Room) {
  const x = r.doors['tr-10'].at[0], g = r.game,
    runs = [
      run(r, [[-31, 9.6, -3], [-18, 9.4, -2], [-10, 7, 0], [-2, 4.7, -1], [10, 3, 0]], 32, 3.6, 1.2),
      run(r, [[-29, 12, 4], [-16, 11, 5], [-8, 8, 3], [-2, 5, 4], [9, 3, 6]], 24, 3.6, 0.8),
      run(r, [[7, 2.8, 0], [12, 2.5, -1], [x, 1.8, -6], [x, 1.5, -12]], 30, 3.8, 1.4, true),
      run(r, [[11, 3.3, 7], [x, 3, 3], [x + 0.6, 2.3, -4], [x, 1.4, -12]], 25, 3.6, 1, true),
    ];
  r.every(() => {
    if (r.box.containsPoint(g.player.pos)) for (const drift of runs) drift(g.time);
  });
}

/** Oak blind counterweighted by the left pedal. The same pull that
 * lifts the toe opens the spillway above the door back to Crank Hall. */
export function spillway(r: Room) {
  const { m, game: g } = r, [, y, z] = r.doors['tr-6'].at,
    blind = () => m.part(() => {
      for (let i = 0; i < 5; i++) m.box(0, i * 0.8, 0, 0.22, 0.8, 5.36, deco({ ...oak, tint: 0x877157 }));
      for (const s of [-1, 1]) m.box(0.13, 0, s * 1.9, 0.16, 4, 0.3, deco(iron));
      m.box(0.1, -0.05, 0, 0.32, 0.35, 5.42, deco({ ...iron, tint: 0xcca468 }));
    }),
    shutter = m.place(blind(), -18.57, y + 6, z),
    upper = m.place(blind(), -18.94, y + 10, z),
    falls = m.part(() => {
      for (const s of [-1, 1]) m.bar([0, 0, s * 1.9], [0, -1, s * 1.9], 0.085, deco(iron), 6);
    }),
    origin = r.p(-18.57, y + 6, z),
    ray = shaft(r.p(-19.06, y + 8.5, z), new T.Vector3(0.64, -1, -0.32), 16, 5.2, 0x95f4ee, 0.46, 1.5),
    high = shaft(r.p(-19.06, y + 13.2, z), new T.Vector3(1, -0.2, -0.52), 14, 3.8, 0x86edff, 0.35, 1.3),
    lamp = m.lamp(-17.9, y + 7, z, 0x9ff9f4, 14, 6),
    along = run(r, [[-16.4, 14, -14], [-17.4, 15, -10], [-18, 17, -4], [-19.6, y + 1.35, z]], 27, 3.2, 0.68, true),
    over = run(r, [[-3, 28.6, -10], [-10, 29, -6], [-14.8, 29, -1], [-16.8, 25, z], [-18, 20, z], [-19.6, y + 1.2, z]], 36, 4.2, 0.65, true);
  m.place(falls, -18.44, 34.7, z);
  lamp.live = true;
  m.group.add(ray, high);
  for (const s of [ray, high]) r.off(() => { s.geometry.dispose(); (s.material as T.ShaderMaterial).dispose(); });
  return (seconds: number) => {
    // The lower leaf catches the upper one halfway up. The last metre
    // of light must still be visible from the pedal when it stands level.
    const open = T.MathUtils.smoothstep(seconds, 2.2, 6.2);
    shutter.node.position.y = origin.y + open * 8;
    upper.node.position.y = origin.y + Math.max(4, open * 8);
    falls.node.scale.y = falls.node.position.y - shutter.node.position.y - 3.94;
    ray.visible = open > 0;
    (ray.material as T.ShaderMaterial).uniforms.size.value.z = Math.min(1, open * 2) * 0.46;
    high.visible = open > 0.75;
    (high.material as T.ShaderMaterial).uniforms.size.value.z = Math.max(0, open - 0.75) * 1.4;
    lamp.on = open;
    if (!open || !r.box.containsPoint(g.player.pos)) return;
    along(g.time, open);
    if (!r.flag('#treadler') && seconds > 9) over(g.time, open);
  };
}
