import { bearing, centre, court, polar, radial, sector, walkable } from './court.ts';
import type { Point } from './fight.ts';

const gap = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
export const bodyGap = 84;

// A click on stone goes to the closest lip or side of an open stair.
export function floorPoint(p: Point): Point {
  if (walkable(p)) return { x: p.x, y: p.y };
  const r = radial(p), angle = bearing(p);
  if (r > court.outer) return polar(court.outer, angle);
  const lip = polar(r - court.low < court.high - r ? court.low : court.high, angle);
  const axis = Math.round(angle / sector) * sector;
  const side = axis + Math.sign(angle - axis) * court.halfAngle;
  const stair = polar(Math.max(court.low, r * Math.cos(angle - side)), side);
  return gap(p, lip) < gap(p, stair) ? lip : stair;
}

// A line can cross the cliff band twice. Each crossing must fit inside
// one stair wedge. The wedges are convex, so checking both ends suffices.
export function clearPath(a: Point, b: Point): boolean {
  if (radial(a) <= court.low + 1e-6 && radial(b) <= court.low + 1e-6) return true;
  const x = a.x - centre.x, y = a.y - centre.y;
  const dx = b.x - a.x, dy = b.y - a.y;
  const length2 = dx * dx + dy * dy;
  if (length2 < 1e-12) return true;
  const offset2 = (x * dy - y * dx) ** 2 / length2;
  const high2 = (court.high - 1e-6) ** 2;
  if (offset2 >= high2) return true;
  const nearest = -(x * dx + y * dy) / length2;
  const outer = Math.sqrt((high2 - offset2) / length2);
  const inner = Math.sqrt(Math.max(0, (court.low + 1e-6) ** 2 - offset2) / length2);
  function open(from: number, to: number) {
    const start = Math.max(0, from), end = Math.min(1, to);
    if (end <= start) return true;
    const angle = (t: number) => Math.atan2(y + dy * t, x + dx * t);
    const axis = Math.round(angle(start) / sector) * sector;
    return Math.abs(angle(start) - axis) <= court.halfAngle + 1e-8
      && Math.cos(angle(end) - axis) >= Math.cos(court.halfAngle + 1e-8);
  }
  if (!inner) return open(nearest - outer, nearest + outer);
  return open(nearest - outer, nearest - inner) && open(nearest + inner, nearest + outer);
}

// Stair corners join the lower court to short chords around the upper lip.
// Precompute the links that never change.
const nodes: Point[] = [];
for (let i = 0; i < court.stairs; i++) {
  const axis = i * sector;
  for (const edge of [axis - court.halfAngle, axis + court.halfAngle]) {
    nodes.push(polar(court.low, edge), polar(court.high, edge));
  }
  const spacing = sector / 8;
  for (let k = 0; k < 8; k++) nodes.push(polar(court.high / Math.cos(spacing), axis + k * spacing));
}
const links = nodes.map(a => nodes.map(b => clearPath(a, b)));

export function bodyBlocks(a: Point, b: Point, body: Point) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const projected = ((body.x - a.x) * dx + (body.y - a.y) * dy) / (dx * dx + dy * dy || 1);
  const t = Math.max(0, Math.min(1, projected));
  return Math.hypot(a.x + dx * t - body.x, a.y + dy * t - body.y) < bodyGap - 1e-6;
}

// A* only when the direct order is blocked. Extra corners allow a fighter
// to pass a rival standing in Stone at the entrance to a stair.
export function nextCorner(a: Point, goal: Point, body?: Point): Point {
  const points = nodes.slice();
  if (body) {
    const r = bodyGap / Math.cos(Math.PI / 16);
    for (let i = 0; i < 16; i++) {
      const angle = i * Math.PI / 8;
      const p = { x: body.x + r * Math.cos(angle), y: body.y + r * Math.sin(angle) };
      if (walkable(p)) points.push(p);
    }
  }
  const start = points.push(a) - 1;
  const end = points.push(goal) - 1;
  const remaining = points.map(p => gap(p, goal));
  const cost = points.map(() => Infinity);
  const via = points.map(() => -1);
  const closed = points.map(() => false);
  cost[start] = 0;
  for (;;) {
    let i = -1, best = Infinity;
    for (let j = 0; j < points.length; j++) {
      if (!closed[j] && cost[j] + remaining[j] < best) {
        best = cost[j] + remaining[j];
        i = j;
      }
    }
    if (i < 0) return a;
    if (i === end) {
      while (via[i] !== start) i = via[i];
      return points[i];
    }
    closed[i] = true;
    for (let j = 0; j < points.length; j++) {
      if (closed[j]) continue;
      const from = points[i], to = points[j];
      const d = gap(from, to);
      if (d < 1e-5 || cost[i] + d >= cost[j]) continue;
      if (!(links[i]?.[j] ?? clearPath(from, to))) continue;
      if (body && bodyBlocks(from, to, body)) continue;
      cost[j] = cost[i] + d;
      via[j] = i;
    }
  }
}
