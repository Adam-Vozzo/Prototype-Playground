import type { Course, Point, Waypoint } from './course';

type Crossing = Point & { dx: number; dz: number };

export interface Terrain {
  crossings: Crossing[];
  devices: { stop: Waypoint; target?: Waypoint }[];
  height(x: number, z: number): number;
  wet(x: number, z: number): boolean;
  /** The sprout overlaps a solid object when its feet are at (x, y, z). */
  blocked?(x: number, y: number, z: number): boolean;
  /** Resting here would put the next takeoff inside a solid or below an overhang. */
  unsafeRest?(x: number, y: number, z: number): boolean;
  /** Signed distance in world units. Negative samples are in water. */
  waterDistance(x: number, z: number): number;
}

// Terrain, collision and the course map all index the same solid columns.
export const cell = .25, terrainMargin = 10;
// Models grow by adding blocks. All placed scenery shares this world-space pitch.
export const voxel = .15;
const cache = new Map<Course, Terrain>();
const smooth = (n: number) => n <= 0 ? 0 : n >= 1 ? 1 : n * n * (3 - 2 * n);
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

type Ribbon = { a: Point; b: Point; width: number; bow: number };

// The story islands are laid out around an individual decision. Each entry
// chooses a shoulder width, the hops that cross small inlets, and a landing
// with space for a longer approach. A negative inlet opens to the other bank.
// Long flights over the deep cuts are drawn separately, from device targets.
type Shape = [width: number, inlets: number[], clearing: number, terrace?: 'right' | 'far' | 'pair', lookout?: number];
const shapes: Record<string, Shape> = {
  'First Flight': [3.8, [], 2],
  Cloverleaf: [3.2, [3, -7], 4, 'right'],
  'Brook Pocket': [3.6, [-2], 3, 'pair'],
  'Vixen Trail': [3.1, [2, 5], 2],

  'Spring Thaw': [3.8, [], 3],
  Icebreaker: [3.1, [-2], 4, 'right'],
  Snowbridge: [3.6, [4], 8, 'far'],
  'Double Drift': [3.2, [], 1],

  Crossfire: [3.1, [-2], 3],
  'First Briar': [3.5, [], 2, 'right'],
  'Red Teeth': [3.3, [3], 4, 'far'],
  Stokehold: [3.4, [-1], 2],

  'First Frost': [4.2, [], 3],
  'Glacier Tongue': [3.3, [4], 3, 'right'],
  'Curling Club': [3.8, [-4], 2, 'pair'],
  'Frozen Spring': [3.5, [1], 2],

  'First Updraft': [3.9, [], 1],
  'The Lookout': [3.2, [4], 3, 'right'],
  'Paper Kite': [3.4, [-1], 2],
  'Cloud Ladder': [3.6, [], 4],

  'Tuning Fork': [3.7, [], 3],
  'Copper Lining': [3.3, [-2], 4, 'right', 2],
  'Double Tongue': [3.6, [4], 1, 'pair'],
  'The Chime': [3.2, [-1], 4],
  Pinball: [3.7, [], 4],
  'Gong Show': [3.8, [2], 7, undefined, 4],

  'First Light': [3.7, [], 3],
  'Folded Letter': [3.5, [4], 3, 'right'],
  'Star Shoot': [3.1, [-2], 4, 'pair'],
  'Lantern Chain': [3.3, [3], 2],

  'Honey Trap': [4.1, [], 2],
  'Gold Drops': [3.6, [-4], 3, 'pair'],
  Cradle: [3.8, [1], 5],
  'Royal Jelly': [3.2, [4], 3],

  Castaway: [3.1, [2, -5], 3],
  'Stepping Out': [3.2, [-3, 5], 4, 'right'],
  'Lily Lanterns': [3.4, [-1, -4], 2],
  'Rising Tide': [3.1, [1, -5], 3],

  'Opening Bell': [3.6, [], 3],
  'Paper Lanterns': [3.3, [4], 2, 'pair'],
  'Round the Block': [3.2, [-1], 4, 'pair'],
  'Last Orders': [3.1, [4], 5, 'right'],

  Crucible: [3.3, [2], 3],
  'Stone Teeth': [3.1, [-1], 4, 'pair', 2],
  'Flame Garden': [3.4, [1, 5], 3],
  'On the Rim': [3.2, [3], 5],

  'Fallen Apples': [4, [], 2],
  Birdsong: [3.8, [-2], 4, 'right'],
  Windfall: [3.5, [1], 3, 'pair'],
  'Home at Last': [3.5, [3, -8], 5],
};

// Move the shoulder and its architecture together so the plinth always
// has a level patch without displacing a shot or covering an inlet.
export const terrace = (course: Course) => shapes[course.name]?.[3];

function build(course: Course): Terrain {
  const { stops, trails, name, world } = course;
  const friend = { ...course.cache, y: course.cache.y - .5 };
  const anchors = [...stops, friend], path = trails[0].map(i => stops[i]);
  const [width, inlets, glade] = shapes[name] ?? [3.4, [world % 2 ? -3 : 2], 2];
  const crossings: Crossing[] = [], roads: Ribbon[] = [], cuts: Ribbon[] = [], shelves: Ribbon[] = [];
  const xs = anchors.map(p => p.x), zs = anchors.map(p => p.z);
  const left = Math.floor(Math.min(...xs)) - terrainMargin, top = Math.floor(Math.min(...zs)) - terrainMargin;
  const w = Math.ceil((Math.max(...xs) + terrainMargin - left) / cell) + 1;
  const h = Math.ceil((Math.max(...zs) + terrainMargin - top) / cell) + 1;
  const heights = new Float32Array(w * h), water = new Float32Array(w * h).fill(-16);
  const nearest = stops.filter(p => !p.kind).sort((a, b) => distance(a, friend) - distance(b, friend));
  for (const a of nearest.slice(0, 2)) roads.push({ a, b: friend, width: 2.65, bow: .37 });
  const gladeCentre = path[glade] ?? path[1];
  roads.push({ a: gladeCentre, b: gladeCentre, width: width + 1.5, bow: 0 });
  const seen = new Set<number>();
  for (const trail of trails) for (let i = 1; i < trail.length; i++) {
    const key = trail[i - 1] * stops.length + trail[i];
    if (seen.has(key)) continue;
    seen.add(key);
    const a = stops[trail[i - 1]], b = stops[trail[i]];
    const sign = i % 2 ? -1 : 1;
    roads.push({ a, b, width: width + Math.sin(i * 2.1) * .4, bow: sign * .65 });
    const dx = b.x - a.x, dz = b.z - a.z, span = distance(a, b);
    const big = span > 11;
    const inlet = inlets.find(k => Math.abs(k) === i);
    if (!big && (!inlet || span < 6 || trail !== trails[0])) continue;
    // Cut into the side of the road, leaving a narrow piece of bank to
    // walk around a short inlet. Only a long range device spans a full bay.
    const across = (side: number): Point => ({
      x: (a.x + b.x) * .5 - dz / span * side,
      z: (a.z + b.z) * .5 + dx / span * side,
      y: Math.min(a.y, b.y) - .75,
    });
    const side = Math.sign(inlet ?? 1);
    // A chain of lifts climbs one mountainside. Bend a high shoulder
    // around each ravine so the launchers sit on a continuous ridge.
    if (big && a.kind === 'fan') {
      const summit = name === 'Home at Last' && b === stops.at(-1);
      shelves.push({ a, b, width: width + (summit ? 2.4 : 1.25), bow: -side * 2.35 });
      if (summit) shelves.push({ a: b, b, width: 7.7, bow: 0 });
      cuts.push({ a: across(-side * .45), b: across(side * 6.5), width: span * .135, bow: sign * .55 });
      continue;
    }
    cuts.push({ a: across(big ? -6.5 : -side * .55), b: across(side * 6.5),
      width: big ? (span - 7) * .45 : 1.08, bow: sign * (big ? .69 : .22) });
  }

  // Give both the landmark and the cottage solid ground beside the path.
  // Water cuts still win if a route doubles back across either shoulder.
  const terraces: Point[] = [];
  if (name !== 'First Flight') {
    const clearance = (p: Point, { a, b }: Ribbon) => {
      const x = b.x - a.x, z = b.z - a.z;
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1)));
      return Math.hypot(a.x + t * x - p.x, a.z + t * z - p.z);
    };
    const shoulder = (a: Point, b: Point, offset = 0) => {
      const bearing = Math.atan2(a.x - b.x, b.z - a.z) + offset;
      // Work outwards from the preferred side of the path. Leave the
      // incoming shot, the friend and any narrow inlet undisturbed.
      for (let i = 0; i < 32; i++) {
        const angle = bearing + Math.ceil(i / 2) * Math.PI / 16 * (i % 2 ? 1 : -1);
        const p = { x: a.x + 4.4 * Math.cos(angle), y: a.y, z: a.z + 4.4 * Math.sin(angle) };
        if (anchors.some(q => distance(p, q) < 4.2) || roads.some(r => clearance(p, r) < 3) ||
            cuts.some(r => clearance(p, r) < r.width + 2.5)) continue;
        terraces.push(p);
        roads.push({ a, b: p, width: 2.96, bow: .36 });
        return;
      }
    };
    const side = terrace(course);
    if (side !== 'far') shoulder(stops[0], stops[1], side === 'right' ? Math.PI - .44 : 0);
    if (side === 'far' || side === 'pair') shoulder(stops[1], stops[0]);
    shoulder(stops.at(-1)!, stops.at(-2)!);
    // The flanks of these tight circuits are crowded at both ends.
    // Carve a terrace on the outside of the turn for the taller buildings.
    const lookout = shapes[name]?.[4];
    if (lookout) shoulder(path[lookout], path[lookout - 1]);
  }

  if (name === 'First Flight') {
    // The left clearing holds a single mill. A broad stream invites the
    // direct jump, while a timber bridge rewards a detour to the keeper.
    const mill = { x: -4.4, y: 0, z: -.6 }, inn = { x: 4.25, y: .8, z: -11 };
    const deck = { x: 6.9, y: 1.14, z: -5, dx: 0, dz: -1 };
    crossings.push(deck);
    roads.push({ a: stops[0], b: mill, width: 3.15, bow: 0 },
      { a: stops[1], b: inn, width: 3.5, bow: 0 },
      { a: inn, b: deck, width: 2.9, bow: .3 },
      { a: friend, b: deck, width: 2.9, bow: 0 });
    cuts.push({ a: { x: -6, y: -.6, z: -5.7 }, b: { x: 12, y: -.6, z: -5.2 }, width: 1.22, bow: .55 });
  }

  // Stamp the narrow paths near their bounds rather than walking the
  // complete list of paths for every sample in a level's bounding box.
  function stamp({ a, b, width: radius, bow }: Ribbon, wet: boolean) {
    const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz) || 1;
    const margin = radius + Math.abs(bow) + 3;
    const i0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - margin - left) / cell));
    const j0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - margin - top) / cell));
    const i1 = Math.min(w, Math.ceil((Math.max(a.x, b.x) + margin - left) / cell));
    const j1 = Math.min(h, Math.ceil((Math.max(a.z, b.z) + margin - top) / cell));
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      const x = left + i * cell - a.x, z = top + j * cell - a.z;
      const t = Math.max(0, Math.min(1, (x * dx + z * dz) / (length * length)));
      const bulge = bow * 4 * t * (1 - t) / length;
      const u = x - dx * t + dz * bulge, v = z - dz * t - dx * bulge;
      const d = Math.sqrt(u * u + v * v) - radius, k = j * w + i;
      water[k] = wet ? Math.min(water[k], d) : Math.max(water[k], -d);
    }
  }
  for (const road of roads) stamp(road, false);
  for (const shelf of shelves) stamp(shelf, false);
  for (const cut of cuts) stamp(cut, true);
  // A canal cut by a crossing flight must leave a solid centre line
  // under an ice run. Keep the outer edges of the inlet intact.
  for (const road of roads) {
    if ('kind' in road.a && road.a.kind === 'ice') stamp({ ...road, width: 1.6, bow: 0 }, false);
  }

  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = left + i * cell, z = top + j * cell, k = j * w + i;
    let closest = Infinity, base = 0, total = 0, weight = 0;
    for (const p of anchors) {
      const d2 = (p.x - x) ** 2 + (p.z - z) ** 2;
      const influence = 1 / (1 + d2 * d2);
      total += influence * p.y;
      weight += influence;
      if (d2 < closest) { closest = d2; base = p.y; }
    }
    const d = Math.sqrt(closest);
    const bank = water[k] = Math.max(water[k], 2.63 - d);
    const level = total / weight;
    const ground = level - (bank < 0 ? .98 : bank < .68 ? .26 : 0);
    const y = base + (ground - base) * smooth((d - 1.83) / 1.22);
    heights[k] = d <= 1.83 ? base : base + Math.round((y - base) * 4) / 4;
  }
  for (const p of terraces) {
    const row = Math.round((p.z - top) / cell), col = Math.round((p.x - left) / cell);
    for (let j = row - 11; j <= row + 11; j++) for (let i = col - 11; i <= col + 11; i++) {
      const d = Math.hypot(left + i * cell - p.x, top + j * cell - p.z);
      const k = j * w + i;
      if (d >= 2.75 || water[k] < .6) continue;
      const rise = (heights[k] - p.y) * smooth((d - 2) / .75);
      heights[k] = p.y + Math.round(rise / cell) * cell;
    }
  }
  for (const p of crossings) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = left + i * cell - p.x, z = top + j * cell - p.z;
      const u = Math.abs(x * p.dz - z * p.dx), v = Math.abs(x * p.dx + z * p.dz);
      const blend = smooth((1.5 - u) / .62) * smooth((3.67 - v) / 1.17);
      const k = j * w + i;
      heights[k] += (p.y - heights[k]) * blend;
      water[k] = Math.max(water[k], Math.min(.9 - u, 2.55 - v));
    }
  }

  function sample(map: Float32Array, x: number, z: number) {
    const i = Math.max(0, Math.min(w - 1, Math.round((x - left) / cell)));
    const j = Math.max(0, Math.min(h - 1, Math.round((z - top) / cell)));
    return map[j * w + i];
  }
  return {
    crossings,
    devices: stops.flatMap((stop, i) => {
      if (!stop.kind) return [];
      const directed = stop.kind === 'portal' || stop.kind === 'fan' || stop.kind === 'bank';
      return [{ stop, target: directed ? stops[stop.to ?? i + 1] : undefined }];
    }),
    height: (x, z) => sample(heights, x, z),
    waterDistance: (x, z) => sample(water, x, z),
    wet: (x, z) => sample(water, x, z) < 0,
  };
}

export function terrainFor(course: Course, _journey?: Course[]): Terrain {
  let land = cache.get(course);
  if (!land) {
    land = build(course);
    if (cache.size >= 3) cache.delete(cache.keys().next().value!);
    cache.set(course, land);
  }
  return land;
}
