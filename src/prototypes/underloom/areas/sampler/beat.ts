/** The Beat bell: strike it and the Toll starts. Round it, three ways to be under something when the reed comes down. */
import * as T from 'three';
import type { Coat } from '../mason';
import { shelter } from '../../sim/props';
import { banner, bell, facing, floorWord, hang, hue, seam, slab, thread, v3, wallRuler, type Yard } from './kit';
import * as plan from './plan';

export function beat(y: Yard) {
  const { m, game } = y,
    b = plan.beat;
  slab(m, b.x, 0, b.z, b.w, b.d, { h: 5 });
  seam(m, [plan.gate.w / 2, 0, 51], [b.x - b.w / 2, 0, 51], 4);
  hang(m, [[b.x + 8.4, 0, b.z - 6], [b.x + 8.4, 0, b.z + 6]]);
  y.spawns.beat = { pos: v3(12.4, 0.1, 47.6), yaw: facing(12.4, 47.6, 17, 51.5) };

  // Headframe: four posts, a wheel, and a bell that has been rung with something heavier than a hand.
  const [x, z] = [17.5, 52],
    wood: Coat = { tex: 'tar', tint: 0x86788a, uv: 3, cell: 2.5, solid: 'wood', foot: 0.3 };
  for (const a of [-1, 1])
    for (const c of [-1, 1]) {
      m.bar([x + a * 2.5, 0, z + c * 1.9], [x + a * 1.5, 7.2, z + c * 1.1], 0.24, wood, 5, 0.18);
      m.box(x + a * 2.5, 0, z + c * 1.9, 0.9, 0.35, 0.9, { tex: 'sm-wall', tint: 0xcfc8d0, uv: 8, cell: 3 }, 'b');
    }
  for (const c of [-1, 1]) {
    m.bar([x - 2.3, 1.6, z + c * 1.72], [x + 1.75, 5.5, z + c * 1.3], 0.11, { ...wood, solid: false }, 4);
    m.bar([x + 2.3, 1.6, z + c * 1.72], [x - 1.75, 5.5, z + c * 1.3], 0.11, { ...wood, solid: false }, 4);
  }
  for (const c of [-1, 1]) m.box(x, 7, z + c * 1.1, 4.4, 0.36, 0.36, wood);
  m.box(x, 7.3, z, 0.5, 0.5, 3.2, wood);
  m.box(x, 7.8, z, 5, 0.16, 4.2, { tex: 'shingle', tint: 0x7f7488, uv: 3, cell: 3, solid: 'wood' });
  m.lathe(x, 7.96, z, [[0, 1.5], [0.9, 0.5], [1.3, 0.12], [2.2, 0.04]], 6, { tex: 'verdigris', tint: 0x7fa598, uv: 2, solid: 'metal' });
  m.bar([x, 7.2, z], [x, 5.1, z], 0.09, { tex: 'sm-twist', tint: hue.dye, uv: 0.5 }, 5);
  bell(y, v3(x, 5.2, z), { id: 'beat-bell', size: 3.3, pitch: 0.02, yaw: 0.4, drop: 0.1 }, () => {
    if (game.cycle.phase === 'calm') {
      game.cycle.call();
      game.shake(0.5, v3(x, 3, z));
      game.ui.toast('The Toll. Find something to stand under.', 'bad');
    } else game.ui.toast('It has already heard you.');
  });
  // A kerb of numerals round it: seconds of warning, laid out like a sundial.
  const warn = 40;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI;
    floorWord(m, String(((i + 1) * warn) / 8), x + Math.sin(a) * 3.9, 0, z + Math.cos(a) * 3.9, 0.42, a, hue.ox);
  }

  // One: a proper shelter.
  shelter(game, v3(24.4, 0, 47.6), facing(24.4, 47.6, 18, 51), 'sampler-shelter');
  // Two: a slab somebody propped against another slab.
  m.with(new T.Matrix4().makeRotationY(-0.5).setPosition(23.6, 0, 54.6), () => {
    m.with(new T.Matrix4().makeRotationZ(0.62).setPosition(-2.6, 0.1, 0), () => m.box(3.1, 0, 0, 7.2, 0.5, 4.2, { tex: 'sm-wall', tint: 0xc4bcc8, uv: 8, cell: 2 }));
    m.box(2.6, 0, 0, 0.7, 3.9, 3.6, { tex: 'sm-wall', tint: 0xa39cac, uv: 8, cell: 2, foot: 0.5 }, 'b');
    m.zone('shelter', 0.9, 0, 0, 3.4, 2.4, 3.6);
    wallRuler(m, [2.24, 0, 1.82], [1, 0], 3.5);
  });
  // Three: under the bench-high table by the seam, on your stomach.
  m.box(11.6, 1.02, 55.6, 3.4, 0.3, 2.2, { tex: 'sm-wall', tint: 0xcfc8d0, uv: 8, cell: 2 });
  for (const a of [-1.4, 1.4]) m.box(11.6 + a, 0, 55.6, 0.4, 1.02, 1.8, { tex: 'sm-wall', tint: 0x9d95a6, uv: 8, cell: 2, foot: 0.5 }, 'b');
  m.zone('shelter', 11.6, 0, 55.6, 2.6, 1.05, 2);
  banner(m, 'beat', 25.4, 2.6, 56.3, 4.4, facing(25.4, 56.3, 0, 40), 2.6);
  thread(m, [v3(17.5, 7.9, 52), v3(12, 6.6, 47), v3(6.6, 9.8, 56)], 0.05, { tint: hue.bone }, 4);
}
