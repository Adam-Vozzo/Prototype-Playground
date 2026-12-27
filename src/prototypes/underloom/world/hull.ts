/**
 * What keeps bodies in a room under a roof: the four sides of its box, with holes where its doors are. A wall may have windows, bars,
 * cloth or a crack behind a heap, and nobody has to think of every one of them. Only bodies are held (Solids.panes): light, eyes,
 * thread and the camera go through.
 */
import type { Pane } from '../game/solids';
import type { Atlas, Face, PlacedRoom } from './atlas';
import type { Doorway } from './types';

/** Room round a door's own opening, for frames, arches and sills that slope. */
const PAD = 0.6;
/** How far inside the box they stand: a floor may end a little before it does. */
const IN = 0.3;

export function hull(atlas: Atlas, room: PlacedRoom, doors: Record<string, Doorway>): Pane[] {
  if (room.plan.open || !room.plan.at || !room.plan.size) return [];
  const { at, size } = room.plan,
    sides: [face: Face, axis: 0 | 2, inward: 1 | -1][] = [
      ['n', 2, 1],
      ['s', 2, -1],
      ['w', 0, 1],
      ['e', 0, -1],
    ];
  return sides.map(([face, axis, inward]) => {
    const along = axis === 0 ? 2 : 0,
      edge = at[axis] - (inward * size[axis]) / 2,
      pane: Pane = {
        axis,
        inward,
        at: edge + inward * IN,
        thick: IN,
        u: [at[along] - size[along] / 2, at[along] + size[along] / 2],
        // A little below the floor, for whoever stands in a dip. Not above the roof: whoever walks up there is in the room over this one.
        v: [at[1] - 1, at[1] + size[1]],
        holes: [],
      };
    for (const d of Object.values(doors))
      if (d.face === face) {
        const u = at[along] + d.at[along],
          v = at[1] + d.at[1];
        pane.holes.push([u - d.wide / 2 - PAD, u + d.wide / 2 + PAD, v - PAD, v + d.high + PAD]);
      }
    for (const [side, a, b, y0, y1] of room.plan.gaps ?? []) if (side === face) pane.holes.push([at[along] + a, at[along] + b, at[1] + y0, at[1] + y1]);
    // The way between two other rooms may cut a corner of this one's box.
    for (const door of atlas.doors.values()) {
      if (door.id in doors) continue;
      const a = atlas.sill(door, door.a)?.at,
        b = atlas.sill(door, door.b)?.at;
      if (!a || !b || Math.min(a[axis], b[axis]) - 1.5 > edge || Math.max(a[axis], b[axis]) + 1.5 < edge) continue;
      const w = (door.wide ?? 2.6) / 2 + PAD;
      pane.holes.push([Math.min(a[along], b[along]) - w, Math.max(a[along], b[along]) + w, Math.min(a[1], b[1]) - PAD, Math.max(a[1], b[1]) + (door.high ?? 3) + PAD]);
    }
    return pane;
  });
}
