/** All of the far world as flat arrays. No three.js here: it is made in a worker of its own (sketcher.ts), or in Node, or where there is no worker between pictures. */
import type { Atlas } from '../atlas';
import { Brush, type P3 } from './brush';
import { land } from './ground';
import { loom } from './loom';
import { regions, tidy } from './regions';
import { town } from './town';

/** Every triangle of it, in Node or here. */
export function* sketch(atlas: Atlas): Generator<void, { brush: Brush; ids: Map<string, number> }> {
  const brush = new Brush(),
    // `id`: what stands in for a room. `id+`: the outside of an open room's walls. `id!`: land and works that are in the way when one is in it. `id?`: the hill, which is in the way of that room's window. `id?!`: the piece of the hill that cuts a corner of that room. At most 255.
    ids = new Map<string, number>(),
    of = (id: string, make = true) => {
      if (make && !ids.has(id)) {
        if (ids.size < 255) ids.set(id, ids.size + 1);
        else console.error(`underloom: no number left for '${id}' in the far view, so it can't be put away`);
      }
      return ids.get(id) ?? 0;
    };
  yield* land(brush);
  const from = brush.index.n;
  yield* loom(brush, of);
  const to = brush.index.n;
  yield* town(brush, of);
  yield* regions(brush, atlas, of);
  yield* tidy(brush, atlas, of, [[0, from], [to, brush.index.n]]);
  // The loom stands in many rooms and is meant to, but not across the way in.
  yield* tidy(brush, atlas, of, [[from, to]], true);
  return { brush, ids };
}

type Loose = { pos: Float32Array; way: Float32Array; tone: Uint8Array; misc: Uint8Array; index: Uint32Array };
/** What is left of the brush when everything is drawn: ready for the card. */
export interface Drawn {
  /** The solid things in eight pieces, by where they are, so that what is behind the camera costs nothing. Each has its own corners: the card takes them one piece at a time. */
  pieces: { pos: Float32Array; uvs: Float32Array; nrm: Int8Array; tone: Uint8Array; misc: Uint8Array; index: Uint32Array; low: P3; high: P3; bounds: Float32Array }[];
  halo: Loose;
  veil: Loose;
  ids: [id: string, number: number][];
}
/** Which of the eight pieces a corner is in. */
const piece = (x: number, y: number, z: number) => (z > 250 ? (x < 0 ? 0 : 1) : x < -105 ? 2 : x > 88 ? 3 : z < -140 ? 4 : y > 62 ? 5 : y < -30 ? 6 : 7);

export function* draw(atlas: Atlas): Generator<void, Drawn> {
  const { brush: b, ids } = yield* sketch(atlas),
    pos = b.pos.done(),
    all = b.index.done(),
    lists = { pos: [pos, 3], uvs: [b.uvs.done(), 2], nrm: [b.nrm.done(), 4], tone: [b.tone.done(), 4], misc: [b.misc.done(), 4] } as const,
    where = new Uint8Array(all.length / 3),
    count = new Uint32Array(8);
  yield;
  for (let i = 0; i < all.length; i += 3) {
    const c = all[i] * 3;
    count[(where[i / 3] = piece(pos[c], pos[c + 1], pos[c + 2]))] += 3;
  }
  const pieces: Drawn['pieces'] = [];
  for (let k = 0; k < 8; k++) {
    if (!count[k]) continue;
    yield;
    const index = new Uint32Array(count[k]),
      mine = new Uint32Array(count[k]), // which corners it has
      now = new Int32Array(pos.length / 3).fill(-1); // and what they are called in it
    let [n, corners] = [0, 0];
    for (let i = 0; i < all.length; i++) {
      if (where[Math.floor(i / 3)] !== k) continue;
      const c = all[i];
      if (now[c] < 0) mine[(now[c] = corners++)] = c;
      index[n++] = now[c];
    }
    yield;
    const own = <A extends Float32Array | Int8Array | Uint8Array>([from, size]: readonly [A, number]): A => {
        const to = from.slice(0, corners * size) as A;
        for (let i = 0; i < corners; i++) for (let a = 0; a < size; a++) to[i * size + a] = from[mine[i] * size + a];
        return to;
      },
      low: P3 = [Infinity, Infinity, Infinity],
      high: P3 = [-Infinity, -Infinity, -Infinity],
      p = own(lists.pos);
    for (let i = 0; i < p.length; i++) {
      low[i % 3] = Math.min(low[i % 3], p[i]);
      high[i % 3] = Math.max(high[i % 3], p[i]);
    }
    // Neighbours were usually painted together. Keep their order (some faces touch), but
    // give the camera a box for every 512 triangles, including all three corners at a boundary.
    const bounds = new Float32Array(6 * Math.ceil(index.length / (512 * 3)));
    for (let j = 0, b = 0; j < index.length; b += 6) {
      bounds.fill(Infinity, b, b + 3);
      bounds.fill(-Infinity, b + 3, b + 6);
      const end = Math.min(j + 512 * 3, index.length);
      for (; j < end; j++)
        for (let a = 0; a < 3; a++) {
          const v = p[3 * index[j] + a];
          bounds[b + a] = Math.min(v, bounds[b + a]);
          bounds[b + a + 3] = Math.max(v, bounds[b + a + 3]);
        }
    }
    pieces.push({ pos: p, uvs: own(lists.uvs), nrm: own(lists.nrm), tone: own(lists.tone), misc: own(lists.misc), index, low, high, bounds });
  }
  const loose = (p: Brush['halo']): Loose => ({ pos: p.pos.done(), way: p.way.done(), tone: p.tone.done(), misc: p.misc.done(), index: p.index.done() });
  return { pieces, halo: loose(b.halo), veil: loose(b.veil), ids: [...ids] };
}
/** Everything in it that can be handed over instead of copied. */
export const buffersOf = (d: Drawn) => [...d.pieces, d.halo, d.veil].flatMap((l) => Object.values(l).flatMap((a) => (ArrayBuffer.isView(a) ? [a.buffer as ArrayBuffer] : [])));
