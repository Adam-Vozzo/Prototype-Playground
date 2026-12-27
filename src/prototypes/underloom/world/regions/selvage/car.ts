// The same car in the Berth and at every landing. The Berth gives it a working dial.
import type { Coat, Mason, P } from '../../../areas/mason';
import { beam, deco } from './kit';
import { green, iron, timber } from './bits';

export const brass: Coat = { tex: 'iron', tint: 0xc09a58, solid: false, cell: 9 };

/** The cabin: half walls, glass above, open on the side the stage is. Floor at y 0. */
export function cabin(m: Mason) {
  const [w, d, h] = [2.1, 3.2, 2.35],
    wood: Coat = { ...timber, tint: 0x9c7450, cell: 9 },
    paint: Coat = { ...wood, tint: green };
  m.box(0, -0.12, 0, w, 0.12, d, wood);
  // The doorstep, over the cradle's rail. Without it one goes down between the stage and the car.
  m.box(-1.3, -0.15, 0, 0.5, 0.1, 2.2, { ...wood, tint: 0xc4a070 });
  m.box(0, h, 0, w + 0.3, 0.1, d + 0.4, { ...paint, tint: 0xb0553c });
  for (const s of [-1, 1]) {
    for (const z of [-1, 1]) m.box((s * (w - 0.1)) / 2, 0, (z * (d - 0.1)) / 2, 0.1, h, 0.1, wood, 'tb');
    m.box(0, 0, (s * (d - 0.08)) / 2, w - 0.2, 0.85, 0.08, paint, 'b');
    m.box(0, 0.85, (s * (d - 0.14)) / 2, w - 0.2, 0.06, 0.16, deco({ ...wood, tint: 0xc4a070 }));
    m.clip(0, 0.9, (s * d) / 2, w, h - 0.9, 0.06, 'glass');
  }
  m.box((w - 0.08) / 2, 0, 0, 0.08, 0.85, d - 0.2, paint, 'b');
  m.box((w - 0.14) / 2, 0.85, 0, 0.16, 0.06, d - 0.2, deco({ ...wood, tint: 0xc4a070 }));
  m.clip(w / 2, 0.9, 0, 0.06, h - 0.9, d, 'glass');
  // The bench along the window. Five have sat on it, and the middle one was small.
  m.box(0.72, 0.4, 0, 0.44, 0.07, 2.3, { ...wood, tint: 0xb0946e });
  for (const z of [-1, 1]) m.box(0.72, 0, z, 0.36, 0.4, 0.07, deco(wood), 'tb');
  // Straps to hold.
  for (const z of [-0.8, 0, 0.8]) m.bar([-0.35, h, z], [-0.35, h - 0.42, z], 0.018, deco({ tex: 'cloth', tint: 0xb04a34 }), 3);
}
/** What it swings in: a weaver's shuttle, two long sides coming to a point at each end, on wheels. */
export function cradle(m: Mason) {
  const wood: Coat = { ...timber, tint: 0xb48a58, solid: false, cell: 9 };
  for (const s of [-1, 1]) {
    const pts: P[] = [[s * 0.12, -0.28, -3.3], [s * 1.02, -0.3, -2], [s * 1.32, -0.3, -0.7], [s * 1.32, -0.3, 0.7], [s * 1.02, -0.3, 2], [s * 0.12, -0.28, 3.3]];
    for (let i = 1; i < pts.length; i++) beam(m, pts[i - 1], pts[i], 0.14, 0.46, wood);
    m.bar([s * 1.24, 0, 0], [s * 1.42, 0, 0], 0.16, brass, 8);
    m.bar([0, -0.28, s * 3.2], [0, -0.28, s * 3.6], 0.17, brass, 7, 0.03);
    for (const z of [-2.2, 2.2]) m.bar([s * 0.72, -0.72, z], [s * 0.88, -0.72, z], 0.3, { ...iron, solid: false, cell: 9 }, 9);
  }
  for (const z of [-2.2, 2.2]) {
    m.bar([-0.95, -0.72, z], [0.95, -0.72, z], 0.06, { ...iron, solid: false, cell: 9 }, 5);
    for (const s of [-0.8, 0.8]) m.bar([s, -0.72, z], [s, -0.4, z], 0.05, { ...iron, solid: false, cell: 9 }, 4);
  }
}

export function dialFace(m: Mason, count: number) {
  m.box(0, 0, 0, 0.12, 0.95, 0.12, deco({ ...timber, tint: 0x7c5c3e }));
  m.bar([0, 1.05, 0.02], [0, 1.05, 0.12], 0.25, brass, 10);
  for (let i = 0; i < count; i++) {
    const a = ((i - 2) * Math.PI) / 5;
    m.bar([Math.sin(a) * 0.18, 1.05 + Math.cos(a) * 0.18, 0.11], [Math.sin(a) * 0.18, 1.05 + Math.cos(a) * 0.18, 0.14], 0.03, { ...brass, tint: 0xf0e2c0 }, 6);
  }
}

export function pointer(m: Mason) {
  m.box(0, 0, 0.15, 0.035, 0.16, 0.02, deco({ ...iron, tint: 0x8a2f22 }));
}

export function handle(m: Mason) {
  m.box(0, 0, 0, 0.14, 0.8, 0.14, deco({ ...timber, tint: 0x7c5c3e }));
  m.bar([0, 0.78, 0], [0, 1.18, -0.16], 0.03, brass, 5);
  m.bar([0, 1.14, -0.15], [0, 1.24, -0.19], 0.06, deco({ ...timber, tint: 0xb04a34 }), 7);
}
