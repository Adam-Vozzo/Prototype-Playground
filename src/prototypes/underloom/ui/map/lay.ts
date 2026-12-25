/**
 * Where every room and door stands on the map: straight from the plan. A room nobody has placed yet is left out. No game code here, so
 * Node can run it too.
 */
import type { Atlas } from '../../world/atlas';
import type { P3 } from '../../world/types';

/** How high open land is drawn, metres. */
const HEM = 6;

export interface Spot {
  id: string;
  /** Middle of the bottom of the box, as in the plan. */
  at: P3;
  size: P3;
  /** Out in the open: no ceiling, so on the map only a hem to stand in, not a box. */
  open?: boolean;
}
export interface Laid {
  spots: Map<string, Spot>;
  /** A door's sill on each side: the same point twice, but for a lift. */
  ends: Map<string, [P3, P3]>;
}

export function lay(atlas: Atlas): Laid {
  const spots = new Map<string, Spot>(),
    ends = new Map<string, [P3, P3]>();
  for (const { id, plan } of atlas.rooms.values()) if (plan.at && plan.size) spots.set(id, { id, at: plan.at, size: plan.open ? [plan.size[0], Math.min(HEM, plan.size[1]), plan.size[2]] : plan.size, open: plan.open });
  for (const d of atlas.doors.values()) if (d.at && spots.has(d.a) && spots.has(d.b)) ends.set(d.id, [d.at, d.kind === 'lift' ? (d.atB ?? d.at) : d.at]);
  return { spots, ends };
}
