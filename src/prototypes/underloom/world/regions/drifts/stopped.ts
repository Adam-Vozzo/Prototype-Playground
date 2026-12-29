import type { Coat, Mason, P } from '../../../areas/mason';

/**
 * One of the Carder's small sisters, stopped by hand: a Loom Weight stands in its red wheel, and the arm that hung from that lies in front of it.
 * It says in the room before what does the most to the one in the next. `y`: how high the lint lies there.
 */
export function stopped(m: Mason, x: number, y: number, z: number, yaw: number) {
  const iron: Coat = { tex: 'reediron', tint: 0x5e667c, cell: 99, solid: false },
    dull: Coat = { tex: 'iron', tint: 0x6a6c80, cell: 99, solid: false },
    oak: Coat = { tex: 'plank', tint: 0x94715a, cell: 99, solid: 'wood' },
    ash: Coat = { tex: 'limewood', tint: 0xd8c4a4, cell: 99, solid: false },
    lead: Coat = { tex: 'plain', tint: 0xe8602a, cell: 99, solid: false, glow: 0.16 },
    brass: Coat = { tex: 'bellmetal', tint: 0xe0b878, cell: 99, solid: false };
  m.at(x, y, z, yaw, () => {
    // Its back half is under the lint.
    m.box(0, -0.6, -0.5, 2.7, 0.9, 1.9, dull);
    for (const s of [-1, 1]) m.box(s * 0.98, 0.2, -0.5, 0.3, 2.5, 1.5, oak);
    m.box(0, 2.6, -0.5, 2.5, 0.3, 1.7, { ...oak, tint: 0x7e5e4a });
    m.box(0, 0.3, -0.6, 1.66, 2.3, 1.2, { tex: 'wire', tint: 0x9a9cb0, cell: 99, solid: 'metal' });
    // The wheel, on the side one comes from, stuck fast and a little out of true.
    const n = 20,
      R = 0.86,
      t = 0.14,
      p = (i: number, q: number, on: number): P => [Math.cos((i / n) * Math.PI * 2) * q - 0.1, 1.62 + Math.sin((i / n) * Math.PI * 2) * q, 0.62 + on + Math.sin((i / n) * Math.PI * 2) * q * 0.12];
    for (let i = 0; i < n; i++) {
      const out = i % 2 ? R : R * 1.18;
      m.poly([p(i, R * 0.72, t), p(i, out, t), p(i + 1, out, t), p(i + 1, R * 0.72, t)], lead);
      m.quad(p(i, out, t), p(i, out, -t), p(i + 1, out, -t), p(i + 1, out, t), { ...lead, tint: 0xb84a20 });
      m.poly([p(i, 0.16, t * 0.5), p(i, R * 0.72, t * 0.5), p(i + 1, R * 0.72, t * 0.5), p(i + 1, 0.16, t * 0.5)], brass);
      if (i % 2 === 0) for (const e of [i, i + 1]) m.quad(p(e, R, t), p(e, R, -t), p(e, R * 1.18, -t), p(e, R * 1.18, t), { ...lead, double: true });
    }
    m.lathe(-0.1, 1.5, 0.78, [[0, 0.02], [0.02, 0.17], [0.22, 0.17], [0.24, 0.02]], 6, dull, false);
    // What stopped it: iron, with the ring one lifts it by, driven down between the teeth.
    m.lathe(0.55, 1.62, 0.84, [[0, 0.02], [0.03, 0.3], [0.62, 0.36], [0.74, 0.2], [0.8, 0.1], [0.96, 0.1], [0.98, 0.02]], 10, { tex: 'iron', tint: 0x30323e, cell: 99, solid: false }, false);
    for (let i = 0; i < 8; i++) {
      const at = (j: number): P => [0.55 + Math.cos((j / 8) * Math.PI * 2) * 0.17, 2.72 + Math.sin((j / 8) * Math.PI * 2) * 0.17, 0.84];
      m.bar(at(i), at(i + 1), 0.045, brass, 5);
    }
    // And its arm, where it came down.
    m.bar([-0.55, 1.4, 0.72], [-1.15, 0.55, 1.5], 0.13, iron, 5);
    m.bar([-1.15, 0.55, 1.5], [-0.35, 0.16, 2.75], 0.11, iron, 5);
    m.box(-0.3, 0.12, 2.85, 1.5, 0.26, 0.3, ash);
    for (let i = 0; i < 7; i++) m.bar([-0.93 + i * 0.21, 0.14, 2.92], [-0.93 + i * 0.21, 0.02, 3.4], 0.03, { tex: 'plain', tint: 0xc4cad8, cell: 99, solid: false }, 4);
  });
}
