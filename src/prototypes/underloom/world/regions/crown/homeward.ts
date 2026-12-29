/** The Old Kite crosses the Slate Field on its way to the Roost. A distant sail only.
 * It goes over the last pair of chimneys and out of sight before we reach its nest. */
import * as T from 'three';
import { keyOf } from '../../../bosses/kite-parts';
import { calm } from '../../../look/air';
import { chemistry } from '../../../sim/elements';
import type { P3, Room } from '../../types';

export async function homeward(r: Room) {
  const { m, game } = r,
    sail = (tint: number) => ({ tex: 'stormcloth', tint, cell: 3, solid: false, double: true } as const),
    bright = (tint: number) => ({ tint, glow: 0.36, solid: false, double: true } as const),
    string = bright(0xffedc8),
    part = (draw: () => void, parent?: T.Object3D) => {
      const { node } = m.place(m.part(draw), 0, 0, 0);
      if (parent) parent.add(node);
      node.position.set(0, 0, 0);
      return node;
    },
    body = part(() => {
      m.poly([[-1, 0, 3], [1, 0, 3], [1, 0, -3.6], [0, 0, -4.6], [-1, 0, -3.6]], sail(0x7785a0));
      m.poly([[-1, 0, 3], [-1.25, -0.2, 3.7], [0, -0.8, 5.5], [1.25, -0.2, 3.7], [1, 0, 3]], sail(0xbad4e6));
      m.poly([[-0.46, -0.47, 4.7], [0, -1.1, 5.8], [0.46, -0.47, 4.7]], bright(0xffaf42));
      m.bar([0, 0, -4.6], [0, 0, 3], 0.1, string, 5);
      for (const s of [-1, 1]) m.bar([s * 0.53, -0.28, 3.8], [s * 0.53, -0.41, 3.8], 0.24, bright(0x27243e), 8);
    }),
    wings = [-1, 1].map((s) => {
      const span = (points: [number, number][]) => points.map(([x, z]): P3 => [x * s, 0, z]),
        arm = part(() => {
          m.poly(span([[0, 3], [3, 1.7], [3, -2], [0, -3.6]]), sail(0x59677f));
          m.bar([0, 0, 3], [3 * s, 0, 1.7], 0.07, string, 5);
        }, body),
        tip = part(() => {
          m.poly(span([[0, 1.7], [3.4, -0.5], [2.6, -1.5], [2, -1.2], [1.2, -2.3], [0, -2]]), sail(0x8596b5));
          m.bar([0, 0, 1.7], [3.4 * s, 0, -0.5], 0.07, string, 5);
        }, arm);
      arm.position.x = s;
      tip.position.x = s * 3;
      return { s, arm, tip };
    });
  body.visible = false;
  const key = (await keyOf(r)).node,
    lead = part(() => m.bar([0, 0, 0], [0, -2.35, 0], 0.05, string, 4), body);
  lead.position.z = 0.6;
  lead.add(key);
  key.rotation.set(-Math.PI / 2, 0, 0.9);
  key.position.set(0, -3.45, 0);
  const tail = Array.from({ length: 8 }, (_, i) => {
    const band = bright([0xee4934, 0xfff6dc, 0xffc356][i % 3]);
    return part(() => {
      m.bar([0, 0, 0], [0, 0, -1.15], 0.045, string, 4);
      for (const s of [-1, 1]) m.poly([[0, 0, -1.15], [s * 0.7, 0.2, -0.85], [s * 0.72, -0.16, -1.45]], band);
    }, body);
  });
  tail[0].position.z = -4.5;
  for (let i = 1; i < tail.length; i++) {
    tail[i - 1].add(tail[i]);
    tail[i].position.z = -1.15;
  }
  // Bend round the ring spar, then rise over the two sleepers and their trail of bows.
  const arc = new T.CatmullRomCurve3([r.p(7, 5.1, 12), r.p(-4, 4.8, 17), r.p(-7, 5.7, 24), r.p(-3, 7, 32), r.p(11, 10, 35), r.p(23, 9, 41), r.p(30, 4, 51)]),
    tangent = new T.Vector3(),
    from = new T.Vector3(), to = new T.Vector3(), blue = new T.Color(0xa9ddff);
  let time = 0;
  r.every((dt) => {
    body.visible = game.world?.here?.id === r.id && !r.flag('#kite') && time < 6;
    if (!body.visible) return;
    if (!time) {
      game.sound.play('kite.cry', arc.points[0]);
      game.ui.hint('crown:homeward', 'Follow the Old Kite to the Roost. Its brass key draws lightning.');
    }
    time = Math.min(time + dt, 6);
    arc.getPointAt(time / 6, body.position);
    arc.getTangentAt(time / 6, tangent);
    const beat = time * 3.4;
    body.rotation.set(-Math.asin(tangent.y), Math.atan2(tangent.x, tangent.z), 0.62 * Math.sin(time * 1.02 - 0.4), 'YXZ');
    for (const { arm, tip, s } of wings) {
      arm.rotation.z = s * (0.16 + 0.28 * Math.sin(beat));
      tip.rotation.z = s * (0.12 + 0.31 * Math.sin(beat - 1));
    }
    lead.rotation.set(0.5 + 0.18 * Math.sin(beat - 0.8), time, -body.rotation.z);
    // A spark runs from the key up the string while it passes the walk.
    if (time > 0.55 && time < 1.5) {
      const { strokes } = chemistry(game), t = (time - 0.55) / 0.95;
      key.getWorldPosition(from);
      lead.getWorldPosition(to);
      strokes.line(from, to, 0.12, 'arc', calm ? 0 : Math.floor(time * 16), blue, 0.65 * Math.sin(Math.PI * t), 0.7);
      strokes.card(from.lerp(to, t), 1.25, 'halo', 0, blue, 0.6 * Math.sin(Math.PI * t), 0.8);
    }
    tail.forEach((link, i) => link.rotation.set(0.09 * Math.sin(beat - 0.65 * i) - 0.045, 0.14 * Math.cos(beat - 0.7 * i), 0.22 * Math.cos(beat - i)));
  });
}
