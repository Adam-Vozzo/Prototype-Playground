import type { Link } from '../layout/index.ts';
import type { Navigation, Place } from '../navigation.ts';
import { fuelWidth } from '../service-sites.ts';

export type Point = { x: number; z: number };
export type View = Point & { width: number; height: number; scale: number };
export type Trip = { place: Place; path: readonly number[]; distance: number };

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
export function project(p: Point, v: View) {
  return { x: (p.x - v.x) * v.scale + v.width / 2, y: (p.z - v.z) * v.scale + v.height / 2 };
}

export function distance(metres: number, units: number) {
  if (units) {
    if (metres < 161) return Math.round(metres / .3048) + ' ft';
    return (metres / 1609.344).toFixed(1) + ' mi';
  }
  return metres < 1000 ? Math.round(metres) + ' m' : (metres / 1000).toFixed(1) + ' km';
}

/** Stop at the destination, even if the road continues through another fork. */
export function firstTurn(nav: Navigation, trip: Trip) {
  let ahead = -nav.s;
  for (let i = 0; i < trip.path.length - 1; i++) {
    const road = nav.links[trip.path[i]];
    ahead += road.length;
    if (road.next.length > 1) {
      const next = trip.path[i + 1];
      return { left: next === road.next[0], road: nav.links[next], ahead, at: road.at(road.length) };
    }
  }
  return null;
}

type Sample = Point & { y: number; s: number };
export type Bounds = { west: number; north: number; east: number; south: number };

function bounds(): Bounds {
  return { west: Infinity, north: Infinity, east: -Infinity, south: -Infinity };
}

function include(b: Bounds, p: Point) {
  b.west = Math.min(b.west, p.x);
  b.east = Math.max(b.east, p.x);
  b.north = Math.min(b.north, p.z);
  b.south = Math.max(b.south, p.z);
}
type Track = { road: Link; points: Sample[]; line: Path2D; extent: Bounds };
type Segment = { a: Sample; b: Sample; road: Link };
type Crossing = Point & { upper: number; lower: number };

/** Index short spans in the XZ plane. Only a true crossing needs a gap in
 * the lower road's ink. A near pass or a shared gore is not a flyover. */
function crossings(tracks: Track[]) {
  const cells = new Map<number, Segment[]>(), result: Crossing[] = [];
  for (const { road, points } of tracks) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], dx = b.x - a.x, dz = b.z - a.z;
      const lx = Math.floor(Math.min(a.x, b.x) / 160), lz = Math.floor(Math.min(a.z, b.z) / 160);
      const hx = Math.floor(Math.max(a.x, b.x) / 160), hz = Math.floor(Math.max(a.z, b.z) / 160);
      for (let x = lx; x <= hx; x++) for (let z = lz; z <= hz; z++) {
        const key = x * 1024 + z;
        let spans = cells.get(key);
        if (!spans) cells.set(key, spans = []);
        for (const { a: c, b: d, road: other } of spans) {
          if (other === road) continue;
          const ex = d.x - c.x, ez = d.z - c.z, det = dx * ez - dz * ex;
          if (Math.abs(det) < 1e-6) continue;
          const u = ((c.x - a.x) * ez - (c.z - a.z) * ex) / det;
          const v = ((c.x - a.x) * dz - (c.z - a.z) * dx) / det;
          if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
          const px = a.x + dx * u, pz = a.z + dz * u;
          if (Math.floor(px / 160) !== x || Math.floor(pz / 160) !== z) continue;
          const rise = a.y + u * (b.y - a.y) - c.y - v * (d.y - c.y);
          if (Math.abs(rise) < 1) continue;
          result.push({ x: px, z: pz, upper: rise > 0 ? road.id : other.id, lower: rise > 0 ? other.id : road.id });
        }
        spans.push({ road, a, b });
      }
    }
  }
  return result;
}

function range(track: Track, from: number, to: number) {
  const line = new Path2D();
  const start = track.road.at(from), end = track.road.at(to);
  line.moveTo(start.x, start.z);
  for (const p of track.points) if (p.s > from && p.s < to) line.lineTo(p.x, p.z);
  line.lineTo(end.x, end.z);
  return line;
}

/** Plan coordinates are in metres, with north at -Z, just like the world.
 * Cache all static paths once per open. Changing the GPS only cuts the two
 * end links. They can be different stretches of the very same carriageway. */
export function survey(nav: Navigation) {
  const extent = bounds();
  const driven = new Path2D(), roads = new Path2D(), tunnels = new Path2D(), bridges = new Path2D();
  const tracks = nav.links.map(road => {
    const points: Sample[] = [], line = new Path2D();
    const local = bounds();
    const n = Math.ceil(road.length / 18);
    let previous: Path2D | null = null;
    for (let i = 0; i <= n; i++) {
      const s = road.length * i / n, { x, y, z } = road.at(s);
      points.push({ x, y, z, s });
      if (i) line.lineTo(x, z);
      else line.moveTo(x, z);
      include(extent, points[i]);
      include(local, points[i]);
      if (!i) continue;
      const p = points[i - 1], mid = (p.s + s) / 2;
      const special = road.tunnel(mid) ? tunnels : road.bridge(mid) ? bridges : null;
      if (special) {
        if (previous !== special) special.moveTo(p.x, p.z);
        special.lineTo(x, z);
      }
      previous = special;
    }
    roads.addPath(line);
    if (nav.visited[road.id]) driven.addPath(line);
    return { road, points, line, extent: local };
  });

  // At street scale the two single-lane ramps need their actual varying
  // width. Build only those decks that come into the enlarged viewport.
  const detail = new Map<number, { pavement: Path2D; divider: Path2D }>();
  function deck(id: number) {
    const cached = detail.get(id);
    if (cached) return cached;
    const { road, points } = tracks[id];
    const pavement = new Path2D(), divider = new Path2D();
    let drawing = false;
    for (let i = 0; i < points.length; i++) {
      const p = points[i], half = road.half(p.s);
      const edge = road.at(p.s, half);
      if (i) pavement.lineTo(edge.x, edge.z);
      else pavement.moveTo(edge.x, edge.z);
      if (half > 4.5) {
        if (drawing) divider.lineTo(p.x, p.z);
        else divider.moveTo(p.x, p.z);
      }
      drawing = half > 4.5;
    }
    for (let i = points.length - 1; i >= 0; i--) {
      const s = points[i].s, edge = road.at(s, -road.half(s) - fuelWidth(id, s));
      pavement.lineTo(edge.x, edge.z);
    }
    pavement.closePath();
    detail.set(id, { pavement, divider });
    return { pavement, divider };
  }

  function route(trip: Trip) {
    const line = new Path2D();
    const pieces = new Map<number, Path2D>(), area = bounds();
    trip.path.forEach((id, i) => {
      const track = tracks[id];
      const from = i === 0 ? nav.s : 0;
      const to = i === trip.path.length - 1 ? trip.place.s : track.road.length;
      include(area, track.road.at(from));
      include(area, track.road.at(to));
      for (const p of track.points) if (p.s > from && p.s < to) include(area, p);
      const path = from || to !== track.road.length ? range(track, from, to) : track.line;
      if (pieces.has(id)) pieces.get(id)!.addPath(path);
      else {
        const part = new Path2D();
        part.addPath(path);
        pieces.set(id, part);
      }
      line.addPath(path);
    });
    return { line, pieces, trip, bounds: area };
  }
  return { tracks, roads, driven, bridges, tunnels, deck, crossings: crossings(tracks),
    bounds: extent, route };
}

export type Survey = ReturnType<typeof survey>;
export type Route = ReturnType<Survey['route']>;
