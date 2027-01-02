import { spur } from '../spur.ts';
import type { Link } from '../layout/index.ts';
import { carriagewaySpacing } from '../layout/paired.ts';
import type { Navigation, Place, Segment } from '../navigation.ts';
import { smooth } from '../../route.ts';
import { stand, workshop } from '../visit.ts';
import { deckPlan } from './roadbed.ts';

export type Point = { x: number; z: number };
export type View = Point & { width: number; height: number; scale: number };
export type Trip = { place: Place; path: readonly number[]; steps?: readonly Segment[]; distance: number };

export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
export function project(p: Point, v: View) {
  return { x: (p.x - v.x) * v.scale + v.width / 2, y: (p.z - v.z) * v.scale + v.height / 2 };
}

// Below six pixels between centrelines an opposing arrow would land
// on top of the driver's. Print just the reachable side at that scale.
export const streetScale = (v: View) => v.scale * carriagewaySpacing >= 6;

export function distance(metres: number, units: number, precision = 1) {
  if (units) {
    if (metres < 161) return Math.round(metres / .3048) + ' ft';
    return (metres / 1609.344).toFixed(precision) + ' mi';
  }
  return metres < 1000 ? Math.round(metres) + ' m' : (metres / 1000).toFixed(precision) + ' km';
}

/** A stop is on the driver's left on either carriageway. Timing beams
 * and tolls still span the through lanes at their surveyed milepost. */
function parking(place: Place) {
  return place.kind === 'garage' || place.kind === 'meet' ? workshop.centre
    : place.kind === 'sprint' || place.kind === 'toll' ? 0 : stand.centre;
}
// A destination can be reached on the opposite carriageway after a turn.
export function approach(trip: Trip) {
  const last = trip.steps?.at(-1);
  return last && last.link !== trip.place.link ? { ...trip.place, link: last.link, s: last.to } : trip.place;
}
export function destination(road: Link, place: Place) {
  return road.at(place.s, parking(place));
}

/** Stop at the destination, even if the road continues through another fork. */
export function firstTurn(nav: Navigation, trip: Trip) {
  let ahead = -nav.s;
  for (let i = 0; i < trip.path.length - 1; i++) {
    const road = nav.links[trip.path[i]];
    const step = trip.steps?.[i];
    if (step?.turn) return { left: false, turn: true, road, ahead: ahead + step.to, at: road.at(step.to) };
    if (trip.path[i + 1] === spur.road) return { left: true, turn: false,
      road: nav.links[spur.road], ahead: ahead + spur.station, at: road.at(spur.station, spur.edge) };
    if (road.id === spur.road) return { left: true, turn: false,
      road: nav.links[spur.from], ahead: nav.s, at: road.at(0) };
    ahead += road.length;
    if (road.next.length > 1) {
      const next = trip.path[i + 1];
      return { left: next === road.next[0], turn: false, road: nav.links[next], ahead, at: road.at(road.length) };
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
export type Track = {
  road: Link; points: Sample[]; extent: Bounds; reachable: boolean;
  line: Path2D; bridge: Path2D; tunnel: Path2D;
};
type IntersectionEdge = { a: Sample; b: Sample; road: Link };
type Crossing = Point & { upper: number; lower: number };

/** Index short spans in the XZ plane. Only a true crossing needs a gap in
 * the lower road's ink. A near pass or a shared gore is not a flyover. */
function crossings(tracks: Track[]) {
  const cells = new Map<number, IntersectionEdge[]>(), result: Crossing[] = [];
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

/** Crossing heights impose a partial order. Paint every lower link first,
 * route and markings included. This also resolves the long, shallow
 * overlaps where the return ramps fly over the outgoing branches. */
function deckOrder(tracks: Track[], spans: Crossing[]) {
  const under = tracks.map(() => [] as number[]);
  for (const { upper, lower } of spans) under[upper].push(lower);
  const done = new Set<number>(), ordered: Track[] = [];
  function add(id: number) {
    if (done.has(id)) return;
    done.add(id);
    under[id].forEach(add);
    ordered.push(tracks[id]);
  }
  for (const { road } of tracks) add(road.id);
  return ordered;
}

function range(track: Track, from: number, to: number, offset: (s: number) => number) {
  const line = new Path2D();
  let last = from, lateral = offset(from);
  const start = track.road.at(from, lateral);
  line.moveTo(start.x, start.z);
  function extend(s: number, sample?: Point) {
    const shift = offset(s);
    // Only the short lateral movements need a finer bend than the survey.
    if (shift !== lateral) for (let at = last + 5; at < s; at += 5) {
      const p = track.road.at(at, offset(at));
      line.lineTo(p.x, p.z);
    }
    const q = shift || !sample ? track.road.at(s, shift) : sample;
    line.lineTo(q.x, q.z);
    last = s;
    lateral = shift;
  }
  if (from <= to) {
    for (const p of track.points) if (p.s > from && p.s < to) extend(p.s, p);
  } else {
    for (let i=track.points.length-1;i>=0;i--) {
      const p=track.points[i];
      if (p.s < from && p.s > to) extend(p.s,p);
    }
  }
  extend(to);
  return line;
}

/** Plan coordinates are in metres, with north at -Z, just like the world.
 * Cache the road paths once per open. The first and last GPS spans can be
 * different stretches of the very same carriageway. */
export function survey(nav: Navigation) {
  const extent = bounds();
  const side = new Set([nav.link.id]);
  if (nav.links[spur.road]) side.add(spur.road);
  if (nav.link.id === spur.road) side.add(spur.from);
  for (const id of side) for (const next of nav.links[id].next) side.add(next);
  const driven = new Path2D(), roads = new Path2D(), tunnels = new Path2D(), bridges = new Path2D();
  const tracks: Track[] = nav.links.map(road => {
    const reachable = side.has(road.id);
    const points: Sample[] = [], line = new Path2D();
    const tunnel = new Path2D(), bridge = new Path2D();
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
      if (!i || !reachable) continue;
      const p = points[i - 1], mid = (p.s + s) / 2;
      const special = road.tunnel(mid) ? tunnel : road.bridge(mid) ? bridge : null;
      if (special) {
        if (previous !== special) special.moveTo(p.x, p.z);
        special.lineTo(x, z);
      }
      previous = special;
    }
    if (reachable) {
      roads.addPath(line);
      tunnels.addPath(tunnel);
      bridges.addPath(bridge);
      if (nav.visited[road.id]) driven.addPath(line);
    }
    return { road, points, line, tunnel, bridge, extent: local, reachable };
  });

  const spans = crossings(tracks), ordered = deckOrder(tracks, spans);
  const overview = tracks.filter(t => t.reachable);
  const overpasses = spans.filter(p => side.has(p.upper) && side.has(p.lower));
  function visible(view: View) {
    const detail = streetScale(view);
    // Include the apron and the pen outside the road's centreline bounds.
    const dx = (view.width / 2 + 20) / view.scale + 16, dz = (view.height / 2 + 20) / view.scale + 16;
    return (detail ? ordered : overview).filter(({ extent: b }) =>
      b.east >= view.x - dx && b.west <= view.x + dx && b.south >= view.z - dz && b.north <= view.z + dz);
  }

  // Build the fine road outlines lazily when they enter the glass.
  const detail = new Map<number, ReturnType<typeof deckPlan>>();
  function deck(id: number) {
    const cached = detail.get(id);
    if (cached) return cached;
    const plan = deckPlan(tracks[id].road, nav.links);
    detail.set(id, plan);
    return plan;
  }

  function route(trip: Trip) {
    const line = new Path2D();
    const pieces = new Map<number, Path2D>(), area = bounds();
    const legs = new Map<number, { from: number; to: number; offset: (s: number) => number }[]>();
    trip.path.forEach((id, i) => {
      const track = tracks[id], { road } = track;
      const step = trip.steps?.[i];
      const from = i === 0 ? nav.s : step?.from ?? 0;
      const last = i === trip.path.length - 1;
      const to = step?.to ?? (last ? trip.place.s : road.length);
      // Ease into the indicated lane at a split and leave the through
      // lanes before the front wall of an enclosed stop. Mileage and turn
      // instructions still come straight from the directed itinerary.
      const fromTurn = i && trip.steps?.[i - 1].turn;
      const gate = trip.path[i + 1] === spur.road;
      const descending = id === spur.road && !last;
      const enter = fromTurn || trip.path[i - 1] === spur.road ? 0 : i && road.prev.length > 1 ? (road.prev[0] === trip.path[i - 1] ? -2.4 : 2.4) : 0;
      const exit = gate ? -9.2 : step?.turn ? 0 : !last && road.next.length > 1 ? (road.next[0] === trip.path[i + 1] ? -2.4 : 2.4) : 0;
      const bay = last ? parking(trip.place) : 0;
      const offset = (s: number) => enter * smooth(1 - s / 58) + exit * smooth(1 - (to - s) / 58)
        + bay * smooth((s - to + (id===spur.road ? 26 : 80)) / (id===spur.road ? 9 : 53));
      const spans = legs.get(id) ?? [];
      spans.push({ from: Math.min(from,to), to: Math.max(from,to), offset });
      legs.set(id, spans);
      include(area, road.at(from, offset(from)));
      include(area, road.at(to, offset(to)));
      for (const p of track.points) if (p.s > Math.min(from,to) && p.s < Math.max(from,to)) include(area, p);
      const path = descending || from || last || enter || exit || step?.turn ? range(track, from, to, offset) : track.line;
      if (gate || descending) {
        const end = gate ? nav.links[spur.road].at(0) : nav.links[spur.from].at(spur.station);
        path.lineTo(end.x,end.z);
        include(area,end);
      }
      if (step?.turn) {
        const peer = trip.steps![i+1], end = nav.links[peer.link].at(peer.from);
        const a = road.at(to+7.6), b = road.at(to+7.6,11.4);
        path.bezierCurveTo(a.x,a.z,b.x,b.z,end.x,end.z);
        include(area,a); include(area,b);
      }
      if (pieces.has(id)) pieces.get(id)!.addPath(path);
      else {
        const part = new Path2D();
        part.addPath(path);
        pieces.set(id, part);
      }
      line.addPath(path);
    });
    function lane(id: number, s: number) {
      return legs.get(id)?.find(leg => s >= leg.from && s <= leg.to)?.offset(s);
    }
    return { line, pieces, lane, trip, bounds: area };
  }
  return { tracks, roads, driven, bridges, tunnels, deck, crossings: spans, overpasses,
    visible, bounds: extent, route };
}

export type Survey = ReturnType<typeof survey>;
export type Route = ReturnType<Survey['route']>;
