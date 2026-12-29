import { planYard } from './service.ts';
import {
  center,
  clearance,
  height,
  forks,
  hurdles,
  yards,
  shutterDepth,
  shutters,
  slabs,
  type Slab,
  track,
  wallEntry,
  walls,
  type Wall,
} from './course.ts';

// A sheared box, using the same near edge and gradients as the rendered form.
// The near face is at d, centred on x, and its upper edge is at y.
export interface Solid {
  x: number;
  d: number;
  y: number;
  width: number;
  depth: number;
  height: number;
  dx?: number;
  dy?: number;
}
type Collider = Solid & { roof?: Slab; stripe?: Wall };

export const body = { radius: 0.3, stand: 1.82, crouch: 0.94, step: 0.31 };
const epsilon = 0.00001;
const bin = 12;
const clamp = (t: number, min: number, max: number) => Math.max(min, Math.min(max, t));

export interface Face {
  box: Solid;
  nx: number;
  nd: number;
  time: number;
}

export function top(s: Solid, d: number) {
  return s.y + (s.dy ?? 0) * clamp(d - s.d, 0, s.depth);
}

function overlaps(s: Solid, x: number, d: number) {
  if (d <= s.d - body.radius + epsilon || d >= s.d + s.depth + body.radius - epsilon) return false;
  const slope = s.dx ?? 0;
  return (
    Math.abs(x - s.x - slope * (d - s.d)) < s.width / 2 + body.radius * Math.sqrt(1 + slope * slope) - epsilon
  );
}

// One snapshot per generated run. Broad-phase bins cover two extra metres on
// each side so a query also has everything needed by the climb and step probes.
export class CollisionWorld {
  private bins = new Map<number, Collider[]>();

  constructor(extras: Solid[]) {
    const add = (s: Collider) => {
      const end = Math.floor((s.d + s.depth + 2) / bin);
      for (let i = Math.floor((s.d - 2) / bin); i <= end; i++) {
        let items = this.bins.get(i);
        if (!items) this.bins.set(i, (items = []));
        items.push(s);
      }
    };
    for (const yard of yards) for (const box of planYard(yard).boxes) add(box);
    for (const s of [...slabs, ...forks.flatMap(f=>f.shortcut)]) {
      add({ ...s, d: s.start, depth: s.end - s.start, height: 160, roof: s });
    }
    for (const s of hurdles) {
      add({ ...s, d: s.start, depth: s.end - s.start, height: s.y - height(track(s.start), s.start) + 0.1 });
    }
    for (const w of walls) {
      add(wallEntry(w));
      add({
        x: w.x - w.side,
        d: w.start,
        y: w.y + 5,
        width: 2,
        depth: w.end - w.start,
        height: 160,
        stripe: w,
      });
    }
    for (const d of shutters) {
      const s = track(d),
        x = center(s, d),
        y = height(s, d);
      add({
        x,
        d,
        y: y + 4.7,
        width: s.width + 2,
        height: 4.7 - clearance,
        depth: shutterDepth,
        dx: s.dx,
        dy: s.dy,
      });
      for (const side of [-1, 1]) {
        add({
          x: x + side * (s.width / 2 + 1.02),
          d: d + shutterDepth / 2 - 1.65,
          y: y + 5.94,
          width: 2,
          height: 160,
          depth: 3.3,
        });
      }
    }
    extras.forEach(add);
  }

  near(d: number) {
    return this.bins.get(Math.floor(d / bin)) ?? [];
  }
}

export function floor(boxes: Collider[], x: number, d: number, feet: number, previousD = d) {
  let above = -Infinity,
    result: Collider | undefined,
    edge: Collider | undefined;
  for (const s of boxes) {
    if (!overlaps(s, x, d)) continue;
    const h = top(s, d);
    // An uphill ramp can rise past the airborne runner's feet during a
    // single horizontal step. Keep it as a landing candidate if the
    // surface started below the feet, even when its new height is above.
    if (h > feet + epsilon && top(s, previousD) > feet + epsilon) continue;
    // A heel can support the last few cm at a real lip. Across a change in
    // grade the centre of the foot follows the new roof without a camera step.
    if (s.roof && (d < s.d || d > s.d + s.depth)) {
      if (!edge || h > top(edge, d)) edge = s;
      continue;
    }
    if (h > above) {
      result = s;
      above = h;
    }
  }
  // A lower roof beneath a separate lip mustn't cancel the heel support.
  return edge && top(edge, d) > above + (result?.roof ? body.step : 0) ? edge : result;
}

export function ceiling(boxes: Solid[], x: number, d: number, feet: number) {
  let low = Infinity;
  for (const s of boxes) {
    if (!overlaps(s, x, d)) continue;
    const base = top(s, d) - s.height;
    if (base >= feet - epsilon && base < low) low = base;
  }
  return low;
}

function clear(boxes: Solid[], x: number, d: number, y: number, size: number, except?: Solid) {
  for (const s of boxes) {
    if (s === except || !overlaps(s, x, d)) continue;
    const h = top(s, d);
    if (h > y + epsilon && h - s.height < y + size - epsilon) return false;
  }
  return true;
}

// A retry needs the whole foot on the surface and space to stand up.
export function safeFooting(boxes: Solid[], s: Solid, x: number, d: number, y: number) {
  const k = s.dx ?? 0;
  return (
    d >= s.d + body.radius &&
    d <= s.d + s.depth - body.radius &&
    Math.abs(x - s.x - k * (d - s.d)) + body.radius * Math.hypot(1, k) <= s.width / 2 &&
    clear(boxes, x, d, y, body.stand, s)
  );
}

// A parallel stride has no inward velocity for the sweep to detect. Check
// the actual point of contact, excluding the prism's expanded corners.
export function wallAt(boxes: Collider[], x: number, d: number, y: number) {
  const waist = y + body.stand / 2;
  for (const box of boxes) {
    const v = d - box.d;
    if (v < -body.radius - epsilon || v > box.depth + body.radius + epsilon) continue;
    const k = box.dx ?? 0;
    const u = x - box.x - k * v;
    let nx = 0,
      nd = 0;
    if (Math.abs(v + body.radius) < epsilon) nd = -1;
    else if (Math.abs(v - box.depth - body.radius) < epsilon) nd = 1;
    else {
      const length = Math.sqrt(1 + k * k);
      if (Math.abs(Math.abs(u) - box.width / 2 - body.radius * length) > epsilon) continue;
      nx = Math.sign(u) / length;
      nd = -k * nx;
    }
    const at = v - nd * body.radius;
    if (at < -epsilon || at > box.depth + epsilon) continue;
    if (Math.abs(x - nx * body.radius - box.x - k * at) > box.width / 2 + epsilon) continue;
    const h = top(box, box.d + at);
    if (waist <= h && waist >= h - box.height) return { box, nx, nd };
  }
}

// Sweep the horizontal body against the four side planes in local prism
// coordinates. The player can glance along a slanted edge or cross a thin pole
// in one tick, so a point overlap at the destination is not sufficient.
export function sweep(
  boxes: Solid[],
  x: number,
  d: number,
  y: number,
  dx: number,
  dd: number,
  size: number,
  grounded: boolean,
) {
  let hit: Face | undefined;
  for (const s of boxes) {
    const k = s.dx ?? 0,
      length = Math.sqrt(1 + k * k);
    const u = x - s.x - k * (d - s.d),
      v = d - s.d - s.depth / 2;
    const du = dx - k * dd;
    const w = s.width / 2 + body.radius * length,
      z = s.depth / 2 + body.radius;
    // Intersect the two intervals while inside the side and end planes.
    // Parallel motion at the boundary and existing floor contacts pass through.
    if (Math.abs(u) < w - epsilon && Math.abs(v) < z - epsilon) continue;
    if (Math.abs(du) < epsilon && Math.abs(u) >= w - epsilon) continue;
    if (Math.abs(dd) < epsilon && Math.abs(v) >= z - epsilon) continue;
    const tx = du ? (-Math.sign(du) * w - u) / du : -Infinity;
    const td = dd ? (-Math.sign(dd) * z - v) / dd : -Infinity;
    const time = Math.max(tx, td);
    if (time < -epsilon || time >= (hit?.time ?? 1)) continue;
    if (du && time >= (Math.sign(du) * w - u) / du - epsilon) continue;
    if (dd && time >= (Math.sign(dd) * z - v) / dd - epsilon) continue;
    const h = top(s, d + dd * time);
    if (h <= y + epsilon || h - s.height >= y + size - epsilon) continue;
    if (grounded && h - y <= body.step && clear(boxes, x + dx, d + dd, h, size, s)) continue;
    const nx = tx > td ? -Math.sign(du) / length : 0;
    const nd = tx > td ? -k * nx : -Math.sign(dd);
    hit = { box: s, nx, nd, time: Math.max(0, time) };
  }
  return hit;
}

// A mantle lifts beside the face before crossing the lip. Check the headroom
// along both parts of that route, including the space above the starting head.
export function ledge(boxes: Solid[], hit: Face, x: number, d: number, y: number) {
  const s = hit.box;
  const inset = Math.min(0.43, s.depth / 2);
  const endD = clamp(d - hit.nd * 0.79, s.d + inset, s.d + s.depth - inset);
  const cx = s.x + (s.dx ?? 0) * (endD - s.d);
  const side = Math.max(0, s.width / 2 - 0.36);
  const endX = clamp(x - hit.nx * 0.79, cx - side, cx + side);
  const endY = top(s, endD);
  if (Math.hypot(x - endX, d - endD) > 1.2 || endY <= y) return;
  const peak = Math.max(top(s, d), endY) + 0.065;
  if (!clear(boxes, x, d, y, body.stand + peak - y)) return;
  for (let i = 1; i <= 8; i++) {
    const t = i / 8;
    if (!clear(boxes, x + (endX - x) * t, d + (endD - d) * t, peak, body.stand)) return;
  }
  if (!clear(boxes, endX, endD, endY, body.stand, s)) return;
  return { x, d, y, endX, endD, endY, peak };
}
