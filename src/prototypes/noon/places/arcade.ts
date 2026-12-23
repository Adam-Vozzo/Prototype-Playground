/**
 * The Arcade. A long wall of arches, and behind it a trench with the shadows of
 * the piers lying across. Nothing to find: only the one sentence, and a place
 * to try it out.
 */
import { InstancedMesh, Matrix4 } from 'three';
import { boxHull, type Kit } from '../kit';
import { plaster } from '../materials';
import type { PlaceSpec } from '../types';
import { nightfall } from './nightfall';
import { crisp, V, type P2 } from './shapes';

const X = 1560, Z = -250;
const WX = 1549, THICK = 1.5, HIGH = 15.5, N = 11, GAP = 7.4, OPEN = 4.7, HEAD = 9.6;
const TRENCH = { x: 1558, hw: 6, hd: 43 };
const CREAM = '#fbeccb', SHADE = '#e9a35c', BLUE = '#1f3f92', DEEP = '#1a1240', PINK = '#ee9fa6', TEAL = '#1a7c80';

export const arcade: PlaceSpec = {
  id: 'arcade',
  name: 'The Arcade',
  x: X, z: Z, r: 58, flat: 62,
  pits: [{ shape: 'box', x: TRENCH.x, z: Z, hw: TRENCH.hw, hd: TRENCH.hd }],
  build(b) {
    const y = b.y, k = b.kit(), half = (N * GAP) / 2, r = OPEN / 2;
    const at = (i: number) => Z - half + (i + 0.5) * GAP;
    /** One bay: pier halves, round head and the wall above, facing west. */
    const bay = (q: Kit, z: number, y0: number) => q.arch(CREAM, WX, y0, z, GAP + 0.02, HIGH, THICK, OPEN, HEAD, Math.PI / 2);
    const trench = (q: Kit) => {
      const { x, hw, hd } = TRENCH, D = 13;
      const walls: [number, number, number, number][] = [[x - hw - 0.25, Z, 0.5, hd * 2 + 1], [x + hw + 0.25, Z, 0.5, hd * 2 + 1], [x, Z - hd - 0.25, hw * 2, 0.5], [x, Z + hd + 0.25, hw * 2, 0.5]];
      for (const [cx, cz, w, d] of walls) {
        q.box(PINK, cx, y - 2.6, cz, w, 2.58, d);
        q.box(TEAL, cx, y - 6, cz, w, 3.4, d);
        q.box(BLUE, cx, y - D, cz, w, D - 6, d);
      }
      q.box(DEEP, x, y - D - 0.5, Z, hw * 2, 0.5, hd * 2);
    };

    if (b.day === 0) {
      // Not finished: only the piers, each as far as they got.
      for (let i = 0; i <= N; i++) {
        const h = 14.2 + 3.6 * Math.abs(Math.sin(i * 1.9));
        k.box(CREAM, WX, y, Z - half + i * GAP, THICK, h, GAP - OPEN);
        b.solid({ kind: 'box', x: WX, z: Z - half + i * GAP, hw: THICK / 2, hd: (GAP - OPEN) / 2, y0: y, y1: y + h });
      }
      trench(k);
      b.add(k);
      return;
    }
    trench(k);
    b.words('A SHADOW IS A FLOOR', { x: WX - THICK / 2 - 0.04, y: y + 12.4, z: Z, rot: -Math.PI / 2, size: 4.1, ink: '#1f2f7a' });
    if (b.day === 2) {
      // The bays have come apart and ride up and down like a slow keyboard.
      b.add(k);
      const one = b.kit();
      bay(one, 0, 0);
      const g = one.build();
      const row = new InstancedMesh(g, plaster, N), M = new Matrix4();
      const ride = (time: number) => {
        for (let i = 0; i < N; i++) row.setMatrixAt(i, M.makeTranslation(0, y + 7 + 5.5 * Math.sin(time * 0.45 + i * 0.62), at(i)));
        row.instanceMatrix.needsUpdate = true;
      };
      ride(0);
      b.add(row);
      return {
        update(f) {
          ride(f.time);
        },
      };
    }

    const arch = (c: number): P2[] => {
      const o: P2[] = [[c - r, 0.001], [c - r, HEAD - r]];
      for (let j = 1; j < 24; j++) o.push([c - Math.cos((j / 24) * Math.PI) * r, HEAD - r + Math.sin((j / 24) * Math.PI) * r]);
      return [...o, [c + r, HEAD - r], [c + r, 0.001]];
    };
    k.slab(CREAM, WX, y, Z, [[-half, 0], [half, 0], [half, HIGH], [-half, HIGH]], THICK, Math.PI / 2, Array.from({ length: N }, (_, i) => arch(-half + (i + 0.5) * GAP)));
    for (const s of [-1, 1]) {
      const z = Z + s * (half + 0.9);
      k.box(CREAM, WX, y, z, THICK, HIGH, 1.8);
      b.solid({ kind: 'box', x: WX, z, hw: THICK / 2, hd: 0.9, y0: y, y1: y + HIGH });
      b.caster(boxHull(WX, y, z, THICK, HIGH, 1.8));
    }
    // Cornice, and a line at the height the arches spring from.
    k.box(SHADE, WX, y + HIGH, Z, THICK + 0.7, 0.6, half * 2 + 4.2);
    // A lone wall beyond, to give the arches something to look at.
    k.box(PINK, X + 34, y - 1, Z - 6, 1.4, 10, 46);
    k.box(TEAL, X + 27, y - 0.5, Z + 24, 6, 6.4, 6);
    b.solid({ kind: 'box', x: X + 34, z: Z - 6, hw: 0.7, hd: 23, y0: y, y1: y + 9 });
    b.solid({ kind: 'box', x: X + 27, z: Z + 24, hw: 3, hd: 3, y0: y, y1: y + 5.9 });
    k.lathe(CREAM, X + 24, y, Z + 2, crisp([[1.6, 0], [1.6, 0.5], [0.5, 0.9], [0.42, 6], [0.9, 6.6], [0.9, 7]]), 40);
    k.ball(BLUE, X + 24, y + 8.4, Z + 2, 1.45);
    b.solid({ kind: 'cyl', x: X + 24, z: Z + 2, r: 1.6, y0: y, y1: y + 9 });
    b.add(k);

    // Piers, what is over them, and the corners of the arches: each throws its own floor.
    for (let i = 0; i <= N; i++) {
      const z = Z - half + i * GAP;
      b.solid({ kind: 'box', x: WX, z, hw: THICK / 2, hd: (GAP - OPEN) / 2, y0: y, y1: y + HIGH });
      b.caster(boxHull(WX, y, z, THICK, HIGH, GAP - OPEN));
    }
    b.caster(boxHull(WX, y + HEAD, Z, THICK, HIGH - HEAD + 0.6, half * 2 + 3.6));
    const night = nightfall(b, { shape: 'box', x: TRENCH.x, z: Z, hw: TRENCH.hw, hd: TRENCH.hd }, 12.5);
    const turn = (a: number): P2 => [Math.cos(a) * r, HEAD - r + Math.sin(a) * r];
    for (let i = 0; i < N; i++)
      for (const s of [-1, 1])
        for (let j = 0; j < 4; j++) {
          const p = turn((j / 4) * (Math.PI / 2)), q = turn(((j + 1) / 4) * (Math.PI / 2));
          const flat: P2[] = [p, q, [q[0], HEAD], [r, HEAD], [r, p[1]]];
          b.caster(flat.flatMap(([a, h]) => [-1, 1].map((t) => V(WX + (t * THICK) / 2, y + h, at(i) + s * a))));
        }
    return { update: (f) => night(f.hour) };
  },
};
