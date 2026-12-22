/**
 * You. Nobody ever sees you, only your shadow, so this mesh is drawn in the
 * shadow maps and nowhere else. Every moment you find adds something to it.
 */
import { Group, Mesh, Vector3 } from 'three';
import { Kit } from './kit';
import { plaster } from './materials';

export const HEIGHT = 2.3;
export const RADIUS = 0.34;

/** What each moment adds to the silhouette. All centred on the body axis, feet at 0. */
const PARTS: Record<string, (k: Kit, c: string) => void> = {
  midnight: (k, c) => k.ring(c, 0, 2.05, 0, 0.62, 0.035, [Math.PI / 2, 0, 0]),
  voice: (k, c) => { for (const s of [-1, 1]) k.cone(c, s * 0.2, 2.2, 0, 0.09, 0.5, 8, [0, 0, -s * 0.5]); },
  far: (k, c) => { k.bar(c, [0, 2.2, 0], [0.1, 3.3, 0], 0.025); k.ball(c, 0.1, 3.38, 0, 0.13); },
  sleeper: (k, c) => { for (const s of [-1, 1]) k.tube(c, [[s * 0.2, 1.55, 0], [s * 0.7, 1.5, 0], [s * 1.05, 1.95, 0]], 0.05, 16); },
  orchard: (k, c) => { for (const s of [-1, 1]) { k.tube(c, [[s * 0.12, 2.15, 0], [s * 0.45, 2.6, 0], [s * 0.5, 3.15, 0]], 0.035, 14); k.bar(c, [s * 0.42, 2.55, 0], [s * 0.85, 2.85, 0], 0.028); k.bar(c, [s * 0.49, 2.85, 0], [s * 0.2, 3.1, 0], 0.025); } },
  stair: (k, c) => { for (let i = 0; i < 5; i++) k.box(c, -0.42 - i * 0.13, 0.75 + i * 0.2, 0, 0.16, 0.09, 0.3); },
  dial: (k, c) => k.slab(c, 0, 2.1, 0, [[-0.05, 0], [0.05, 0], [0.62, 1.05]], 0.06, Math.PI / 2),
  vase: (k, c) => { for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; k.box(c, Math.cos(a) * 0.95, 1.3 + Math.sin(a * 2) * 0.45, Math.sin(a) * 0.95, 0.16, 0.2, 0.05, [a, a * 2, 0.6]); } },
  parts: (k, c) => { for (let i = 0; i < 4; i++) k.box(c, 0, 2.5 + i * 0.24, 0, 0.34 - i * 0.07, 0.11, 0.34 - i * 0.07, i * 0.4); },
  well: (k, c) => k.ring(c, 0, 0.75, 0, 0.75, 0.04),
  spire: (k, c) => { for (const s of [-1, 1]) k.bar(c, [s * 0.16, 1.7, 0], [s * 0.62, 3.0, 0], 0.03, 0.008); },
  crowd: (k, c) => { for (const s of [-1, 1]) { k.ball(c, s * 0.36, 1.86, 0, 0.13); k.cone(c, s * 0.36, 1.2, 0, 0.12, 0.6, 8); } },
  theatre: (k, c) => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.bar(c, [s * 0.2, 1.5, 0], [s * (0.75 + i * 0.16), 2.0 - i * 0.42, -0.1], 0.03, 0.012); },
};

const bodyOf = (k: Kit, c: string) =>
  k.lathe(c, 0, 0, 0, [[0.001, 0.02], [0.4, 0.02], [0.33, 0.4], [0.25, 1.0], [0.24, 1.4], [0.19, 1.62], [0.075, 1.72], [0.07, 1.82], [0.001, 1.83]], 28).ball(c, 0, 2.0, 0, 0.205, [0.9, 1.18, 0.95], 0, 22);

/** The whole figure with some of its parts, in one colour, for standing about as a statue. */
export function figureKit(ids: string[], color: string): Kit {
  const k = bodyOf(new Kit(), color);
  for (const id of ids) PARTS[id]?.(k, color);
  return k;
}

export interface Figure {
  group: Group;
  grow(id: string): void;
  reset(ids: string[]): void;
  place(p: Vector3, yaw: number, time: number, moving: number): void;
}

export function createFigure(): Figure {
  const group = new Group();
  group.userData.figure = true;
  group.add(new Mesh(bodyOf(new Kit(), '#fff').build(), plaster));
  const parts = new Map<string, Mesh>();
  const grow = (id: string) => {
    if (parts.has(id) || !PARTS[id]) return;
    const k = new Kit();
    PARTS[id](k, '#fff');
    const m = new Mesh(k.build(), plaster);
    m.scale.setScalar(0.01);
    parts.set(id, m);
    group.add(m);
  };
  return {
    group,
    grow,
    reset(ids) {
      for (const m of parts.values()) {
        group.remove(m);
        m.geometry.dispose();
      }
      parts.clear();
      ids.forEach(grow);
    },
    place(p, yaw, time, moving) {
      group.position.copy(p);
      group.rotation.y = yaw;
      group.rotation.z = Math.sin(time * 5.2) * 0.03 * moving;
      for (const [id, m] of parts) {
        const s = m.scale.x + (1 - m.scale.x) * 0.04;
        m.scale.setScalar(s);
        if (id === 'vase' || id === 'parts' || id === 'well') m.rotation.y = time * 0.5;
      }
    },
  };
}
