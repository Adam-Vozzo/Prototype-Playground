/** Every other region from outside. First a plain wall round each closed room, with holes where its doors are; then what each region is made of and stands on. */
import type { Atlas, PlacedRoom } from '../atlas';
import type { Brush, Mat, P3 } from './brush';

type Side = 'n' | 's' | 'e' | 'w' | 't' | 'b';
/** What the rooms of a region are made of: walls, what is overhead, what is underneath. */
const stuff: Record<string, [wall: Mat, top: Mat, bottom: Mat]> = {
  selvage: [{ tex: 'timbered', tint: 0xcdb48c }, { tex: 'shingle', tint: 0x8a5f4c }, { tex: 'underboards', tint: 0xa08a70 }],
  thrums: [{ tex: 'thrum', tint: 0x8d9a78 }, { tex: 'thrum', tint: 0x9db184 }, { tex: 'underboards', tint: 0x7d8468 }],
  drifts: [{ tex: 'brick', tint: 0xb9aebb }, { tex: 'snowroof', tint: 0xe6e2ee }, { tex: 'underboards', tint: 0x9a92a6 }],
  creel: [{ tex: 'racked', tint: 0xc09a66 }, { tex: 'dustboard', tint: 0xc8ab7c }, { tex: 'underboards', tint: 0x9a7c54 }],
  dye: [{ tex: 'vatbrick', tint: 0x7a6260 }, { tex: 'vatbrick', tint: 0x6a5654 }, { tex: 'vatbrick', tint: 0x4a3c3c }],
  moth: [{ tex: 'damask', tint: 0x8f9cb0 }, { tex: 'quilt', tint: 0xa2a8bc }, { tex: 'damask', tint: 0x5c6880 }],
  harness: [{ tex: 'boneplaster', tint: 0xd9cdb4 }, { tex: 'greyfelt', tint: 0xa8a294 }, { tex: 'greyfelt', tint: 0x8d8678 }],
  treadles: [{ tex: 'wetwood', tint: 0x6f7468 }, { tex: 'wetwood', tint: 0x7a8072 }, { tex: 'wetwood', tint: 0x4d524c }],
  cards: [{ tex: 'tally', tint: 0xd6c49a }, { tex: 'tally', tint: 0xe0d0aa }, { tex: 'dustboard', tint: 0x9a8662 }],
  crown: [{ tex: 'plank', tint: 0x7f8580 }, { tex: 'shingle', tint: 0x8c98a0 }, { tex: 'underboards', tint: 0x6d726e }],
  roll: [{ tex: 'weave', tint: 0xb06a52 }, { tex: 'weave', tint: 0xb87a5c }, { tex: 'weave', tint: 0x8c5444 }],
  reed: [{ tex: 'girder', tint: 0xb0b4b4 }, { tex: 'girder', tint: 0xc0c4c4 }, { tex: 'girder', tint: 0x8c9090 }],
};
/** Rooms that something else is drawn for. */
const own = new Set(['selvage.town', 'roll.outer', 'roll.galleries', 'roll.rubbings', 'roll.before', 'roll.names', 'roll.office', 'roll.core']);

export const boxOf = (r: PlacedRoom): [P3, P3] => {
  const [x, y, z] = r.plan.at!,
    [w, h, d] = r.plan.size!;
  return [[x - w / 2, y, z - d / 2], [x + w / 2, y + h, z + d / 2]];
};
/** One side of a room's box, a hand's breadth outside it, with its doors left out. */
export function face(b: Brush, atlas: Atlas, r: PlacedRoom, side: Side, mat: Mat, out = 0.06) {
  const [lo, hi] = boxOf(r),
    o = r.plan.at!,
    level = side === 't' || side === 'b',
    a = side === 'e' || side === 'w' ? 2 : 0,
    u = level ? 2 : 1;
  let parts: [number, number, number, number][] = [[lo[a], hi[a], lo[u], hi[u]]];
  for (const d of Object.values(atlas.doorways(r.id))) {
    if (d.face !== (level ? (side === 't' ? 'up' : 'down') : side)) continue;
    const h = d.wide / 2 + 0.35,
      c = o[a] + d.at[level ? 0 : a],
      v = o[u] + d.at[u],
      hole = level ? [c - h, c + h, v - h, v + h] : [c - h, c + h, v - 0.3, v + d.high + 0.35];
    parts = parts.flatMap(([x0, x1, y0, y1]): [number, number, number, number][] => {
      if (hole[0] >= x1 || hole[1] <= x0 || hole[2] >= y1 || hole[3] <= y0) return [[x0, x1, y0, y1]];
      const p: [number, number, number, number][] = [];
      if (hole[0] > x0) p.push([x0, hole[0], y0, y1]);
      if (hole[1] < x1) p.push([hole[1], x1, y0, y1]);
      const m0 = Math.max(x0, hole[0]),
        m1 = Math.min(x1, hole[1]);
      if (hole[2] > y0) p.push([m0, m1, y0, hole[2]]);
      if (hole[3] < y1) p.push([m0, m1, hole[3], y1]);
      return p;
    });
  }
  for (const [p, q, s, t] of parts) {
    if (side === 's') b.box(p, s, 0, q, t, hi[2] + out, mat, 's');
    if (side === 'n') b.box(p, s, lo[2] - out, q, t, 0, mat, 'n');
    if (side === 'e') b.box(0, s, p, hi[0] + out, t, q, mat, 'e');
    if (side === 'w') b.box(lo[0] - out, s, p, 0, t, q, mat, 'w');
    if (side === 't') b.box(p, 0, s, q, hi[1] + out, t, mat, 't');
    if (side === 'b') b.box(p, lo[1] - out, s, q, 0, t, mat, 'b');
  }
}

export function* regions(b: Brush, atlas: Atlas, of: (id: string) => number): Generator<void> {
  let n = 0;
  for (const [id, r] of atlas.rooms) {
    if (r.plan.open || own.has(id)) continue;
    const [wall, top, bottom] = stuff[r.region.id];
    b.room = of(id);
    for (const s of 'nsew') face(b, atlas, r, s as Side, wall);
    face(b, atlas, r, 't', top);
    face(b, atlas, r, 'b', bottom);
    if (++n % 6 === 0) yield;
  }
  b.room = 0;
}
