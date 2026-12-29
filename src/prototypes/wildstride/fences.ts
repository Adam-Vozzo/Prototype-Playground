import { places, type Place } from './echo.ts';
import { biome } from './geography.ts';
import type { Site } from './roam.ts';

// Fence runs in local metres. The same endpoints are used for carpentry,
// steering and plant placement. The meadow gate is wide enough for one
// traveller, with a clean centre line on the navigation grid.
type Rail = readonly [x: number, z: number, endX: number, endZ: number];
const gate: readonly Rail[] = [
  [-5.5, -0.5, 0, -0.5],
  [2.1, -0.5, 5.85, -0.5],
];
export const fences: Partial<Record<Place, readonly Rail[]>> = {
  woolly: gate,
  stile: [...gate, [-3, -3.3, 3, -3.3], [-3, -5.3, 3, -5.3], [-2.74, -0.5, -2.74, -5.3], [2.74, -0.5, 2.74, -5.3]],
  flag: [
    [-5, -1.47, -2, -1.47],
    [2, -1.47, 5, -1.47],
  ],
};

export const rails = (Object.keys(fences) as Place[]).flatMap((id) => {
  const [x, z] = places[id];
  return fences[id]!.map(([a, b, c, d]) => ({
    x: x + (a + c) / 2,
    z: z + (b + d) / 2,
    halfX: Math.abs(a - c) / 2,
    halfZ: Math.abs(b - d) / 2,
    // Include the post radius and leave room for the ranger's pack and Moss.
    obstacle: 0.82,
  }));
});

export function nearRail(rail: (typeof rails)[number], x: number, z: number, distance: number) {
  const dx = Math.max(0, Math.abs(x - rail.x) - rail.halfX);
  const dz = Math.max(0, Math.abs(z - rail.z) - rail.halfZ);
  return dx * dx + dz * dz < distance * distance;
}

// Resolve the few overlapping spawns after scattering. Rejecting draws from
// the seed stream would move unrelated trees and invalidate saved site IDs.
export function clearFences(sites: Site[]) {
  const reserved = (x: number, z: number) => rails.some((rail) => nearRail(rail, x, z, 2));
  for (const p of sites) {
    if (p.place || !reserved(p.x, p.z)) continue;
    find: for (let r = 0.5; r <= 12; r += 0.5) {
      for (let i = 0; i < 16; i++) {
        const angle = (i * Math.PI) / 8;
        const x = p.x + r * Math.cos(angle),
          z = p.z + r * Math.sin(angle);
        if (reserved(x, z) || (Math.abs(x) < 4 && z >= 95 && z <= 105) || biome(x, z) !== p.area) continue;
        if (sites.some((q) => q !== p && (x - q.x) ** 2 + (z - q.z) ** 2 < (q.place ? 6 : 3) ** 2)) continue;
        p.x = x;
        p.z = z;
        break find;
      }
    }
  }
}
