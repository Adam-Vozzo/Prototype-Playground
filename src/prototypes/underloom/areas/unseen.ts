/**
 * Faces that are there and never drawn, because there is no place in the room from which anybody could see them: the back of a wall that stands against another, the foot of a post inside
 * a step. Which ones they are is found by looking, from everywhere one can stand: node tools/underloom/anatomy/unseen.mjs <region.room>. A face is known by where its corners are, so one
 * that has been moved since is simply drawn again until the tool is run next.
 */
import { Vector3 } from 'three';
import { Mason, type Coat, type P, type Soft } from './mason';

const CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',
  LONG = 5;
/** For the tool, which has to see everything. */
export const blinkers = { off: false };

/** The name of a face: its four corners in the room's own space, to the centimetre, in any order. */
export function named(m: Mason, corners: P[], ox: number, oy: number, oz: number): string {
  const v = new Vector3();
  let [a, b] = [0, 0];
  for (const p of corners) {
    v.set(...p).applyMatrix4(m.frame);
    let h = 0x9e3779b9;
    for (const c of [v.x - ox, v.y - oy, v.z - oz]) h = Math.imul(h ^ (Math.round(c * 100) + 0x8000), 0x5bd1e995) ^ (h >>> 13);
    a = (a + Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)) >>> 0;
    b = (b + Math.imul(h ^ (h >>> 12), 0x297a2d39)) >>> 0;
  }
  let s = '';
  for (let i = 0; i < LONG; i++) s += CODE[((i < 3 ? a : b) >>> (4 + (i % 3) * 7)) & 63];
  return s;
}

/** Builds, and leaves undrawn what is on the list. Called in the room's own frame. */
export function without(m: Mason, list: string | undefined, build: () => void) {
  if (!list || blinkers.off) return build();
  const names = new Set<string>(),
    { x, y, z } = m.world(0, 0, 0);
  for (let i = 0; i < list.length; i += LONG) names.add(list.slice(i, i + LONG));
  m.quad = (a: P, b: P, c: P, d: P, coat: Coat, uv?: [number, number][], soft?: Soft) =>
    Mason.prototype.quad.call(m, a, b, c, d, names.has(named(m, [a, b, c, d], x, y, z)) ? { ...coat, unseen: true } : coat, uv, soft);
  try {
    build();
  } finally {
    delete (m as { quad?: unknown }).quad;
  }
}
