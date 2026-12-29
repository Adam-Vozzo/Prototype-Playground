/**
 * At the head of the Dripping Stair, against the wall by the hole in it: a very small knot, with one arm. Two buttons hang over it on threads. It is after
 * the one that swings, and misses, and the one that hangs still it has never noticed. It will have a go at whoever walks by, too, as far as it can reach,
 * and lose them as soon as they stand still. The large one through the hole is no cleverer.
 */
import * as T from 'three';
import { chemistry } from '../../../sim/elements';
import type { Room } from '../../types';
import { c, type Coat, type P } from './bits';

const ROPE: Coat = { tex: 'twist', tint: 0x6f86a8, solid: false, cell: 99, glow: 0.14 },
  /** Where it sits, how high the nails are, and how far its arm goes. */
  AT: P = [5.7, 34, -12.1],
  NAIL = 3.1,
  LONG = 2.05,
  REACH = 1.5;

export function clutch(r: Room) {
  if (r.flag('#snarl')) return;
  const { game, m } = r,
    button = (tint: number) => m.part(() => c.tilted(m, 0, 0, 0, 0, Math.PI / 2, 0, () => (c.turned(m, 0, -0.04, 0, [[0, 0.2], [0.03, 0.25], [0.08, 0.2], [0.05, 0.05]], 12, { tex: 'plain', tint, solid: false, cell: 99, glow: 0.3 })))),
    knot = m.part(() => {
      for (let i = 0; i < 7; i++) {
        const [a, b, q] = [i * 1.1, 0.5 * Math.sin(i * 2.3), 0.3 + 0.05 * Math.sin(i * 1.7)];
        c.tube(m, Array.from({ length: 13 }, (_, j): P => {
          const u = (j / 12) * Math.PI * 2,
            [x, y] = [Math.cos(u) * q, Math.sin(u) * q * 0.86];
          return [x * Math.cos(a) + 0.09 * Math.sin(u * 2 + i), 0.32 + y * Math.cos(b), x * Math.sin(a) + y * Math.sin(b)];
        }), 0.095, i % 3 === 2 ? { ...ROPE, tint: 0x8aa2c0 } : ROPE, { n: 6, caps: false });
      }
    }),
    lively = button(0xe8b04a),
    quiet = button(0xc85a4a),
    [x, y, z] = AT,
    v = new T.Vector3(),
    w = new T.Vector3(),
    root = r.p(x, y + 0.45, z + 0.1),
    hand = root.clone(),
    want = new T.Vector3(),
    bob = new T.Vector3(),
    nails = [r.p(x - 0.55, y + NAIL, z - 0.55), r.p(x + 1.0, y + NAIL, z - 0.55)],
    cord = new T.Color(0xf2e2c8),
    rope = new T.Color(0x7f97b8);
  const pins = m.part(() => {
    for (const a of [-0.55, 1]) m.bar([a, NAIL, -1.3], [a, NAIL, -0.5], 0.03, { tex: 'iron', tint: 0x9a98a0, solid: false, cell: 99 }, 5);
  });
  m.place(pins, x, y, z);
  m.place(knot, x, y, z);
  const own = r.p(0, 0, 0);
  quiet.node.position.copy(nails[1]).sub(own).y -= LONG - 0.12;
  r.every((dt) => {
    if (game.area.room !== r.id) return;
    const { strokes } = chemistry(game),
      { player: p, time } = game,
      swing = 0.62 * Math.sin(time * 2.7),
      near = Math.hypot(p.pos.x - root.x, p.pos.z - root.z) < 4.2 && Math.abs(p.pos.y - own.y - y) < 2,
      felt = near && Math.hypot(p.vel.x, p.vel.z) > 0.5;
    bob.copy(nails[0]).add(v.set(Math.sin(swing) * LONG, -Math.cos(swing) * LONG, 0));
    lively.node.position.copy(bob).sub(own);
    lively.node.rotation.z = swing;
    // A little behind what moves, always.
    if (felt) want.copy(p.pos).setY(p.pos.y + 0.7);
    else if (near) want.copy(root).add(v.set(0.35 * Math.sin(time * 1.9), -0.32, 0.55));
    else want.copy(nails[0]).add(v.set(Math.sin(0.62 * Math.sin(time * 2.7 - 0.55)) * LONG, -Math.cos(swing) * LONG + 0.05, 0.1));
    want.sub(root).clampLength(0, REACH).add(root);
    hand.lerp(want, 1 - Math.exp(-dt * (felt ? 9 : near ? 3 : 14)));
    knot.node.rotation.y = 0.12 * Math.sin(time * 2.7 - 0.5);
    knot.node.scale.setScalar(1 + 0.02 * Math.sin(time * 5.1));
    // Its arm, and three fingers that open on the way out.
    v.copy(root);
    for (let i = 1; i <= 6; i++) {
      const u = i / 6;
      w.copy(root).lerp(hand, u).y += Math.sin(Math.PI * u) * 0.28;
      strokes.line(v, w, 0.2 - 0.05 * u, 'thread', 0, rope, 1);
      v.copy(w);
    }
    const shut = 0.5 + 0.5 * Math.sin(time * 5.4);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + 0.5;
      w.copy(hand).sub(root).normalize().multiplyScalar(0.2).add(hand);
      w.x += Math.cos(a) * 0.16 * shut;
      w.y += Math.sin(a) * 0.16 * shut;
      strokes.line(hand, w, 0.09, 'thread', 0, rope, 1);
    }
    strokes.line(nails[0], v.copy(bob).setY(bob.y + 0.2), 0.03, 'thread', 0, cord, 1);
    strokes.line(nails[1], v.copy(nails[1]).setY(nails[1].y - LONG + 0.3), 0.03, 'thread', 0, cord, 1);
  });
}
