import * as THREE from 'three';
import type { Leg } from '../../core/leg';
import type { Rgb } from '../../core/types';
import { Glows, K, Mesher } from '../../paint/mesher';
import { signs } from '../signs';
import { TURN } from './film';

/** The blue P over the kerb where you turn in: a pole behind the barrier, a board with an arrow under it, lit by two lamps on arms. Solid pieces and glows, both in the world. */
export function turning(leg: Leg, make: (g: Glows) => THREE.BufferGeometry): { solid: THREE.BufferGeometry; glow: THREE.BufferGeometry; at: THREE.Vector3 } {
  const edge = -leg.at(TURN).half, f = leg.at(TURN), P = (d: number, h: number, on = 0): number[] => [...leg.place(TURN + on, edge + d, h)], at = new THREE.Vector3(...(P(0, 0) as [number, number, number])), m = new Mesher(at), g = new Glows(at);
  const road = (d: number, h: number): [number, number, number] => [TURN, edge + d, h], steel: Rgb = [0.34, 0.37, 0.4];
  const bar = (d0: number, h0: number, d1: number, h1: number, w: number, on = 0): void => { m.near(TURN, edge + d0, h1).use({ color: steel, kind: K.STEEL, seed: 0.3 }); for (const s of [-1, 1]) { const A = d1 - d0 > h1 - h0 ? [[d0, h0 - w], [d1, h0 - w], [d1, h0 + w], [d0, h0 + w]] : [[d0 - w, h0], [d0 + w, h0], [d0 + w, h1], [d0 - w, h1]], q = A.map(([d, h]) => P(d!, h!, on + s * w)); if (s > 0) q.reverse(); m.quad(q[0]!, q[1]!, q[2]!, q[3]!); }
    for (const s of [-1, 1]) { const q = d1 - d0 > h1 - h0 ? [P(d0, h0 + s * w, on - w), P(d1, h0 + s * w, on - w), P(d1, h0 + s * w, on + w), P(d0, h0 + s * w, on + w)] : [P(d0 + s * w, h0, on - w), P(d0 + s * w, h0, on + w), P(d0 + s * w, h1, on + w), P(d0 + s * w, h1, on - w)]; if (d1 - d0 > h1 - h0 ? s < 0 : s < 0) q.reverse(); m.quad(q[0]!, q[1]!, q[2]!, q[3]!); } };
  const board = (key: string, d0: number, h0: number, d1: number, h1: number): void => {
    const q = (on: number): number[][] => [P(d0, h0, on), P(d1, h0, on), P(d1, h1, on), P(d0, h1, on)], [a, b, c, e] = q(-0.16) as [number[], number[], number[], number[]], roads = [road(d0, h0), road(d1, h0), road(d1, h1), road(d0, h1)];
    m.use({ color: [1, 1, 1], kind: K.SIGN, glow: 0.62 }).quad(a, b, c, e, { uv: [...signs().uv(key)] as [number, number, number, number], roads }); const [x, y, z, w] = q(-0.1) as [number[], number[], number[], number[]]; m.near(TURN, edge, h1).use({ color: [0.2, 0.22, 0.25], kind: K.STEEL, seed: 0.6 }).quad(y, x, w, z);
  };
  bar(-0.35, -0.6, -0.35, 6.7, 0.13); for (const h of [4.55, 6.15]) bar(-2.1, h, 1.5, h, 0.07);
  board('kind:parking', -2.2, 4.3, 1.6, 6.2); board('way:L', -0.2, 2.75, 1.3, 4.25);
  for (const d of [-1.3, 0.7]) { const a = P(d, 6.62, -0.95), b = P(d, 6.2); m.near(TURN, edge + d, 6.5).use({ color: steel, kind: K.STEEL }); m.quad([b[0]!, b[1]! - 0.03, b[2]!], [a[0]!, a[1]! - 0.03, a[2]!], [a[0]!, a[1]! + 0.03, a[2]!], [b[0]!, b[1]! + 0.03, b[2]!]); m.use({ color: [1, 0.93, 0.8], kind: K.PLAIN, glow: 1 }).box(a[0]!, a[1]! - 0.06, a[2]!, f.heading, 0.5, 0.09, 0.14, { top: true, bottom: true }); g.add(P(d, 6.5, -0.95), [0.85, 0.9, 1], 0.7, 1); }
  g.add(P(-0.3, 5.3, -0.4), [0.12, 0.3, 0.9], 2.6, 3); return { solid: m.build(), glow: make(g), at };
}
