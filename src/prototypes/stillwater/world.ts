import type { Point } from './game';
export type Site = Point & { black?: boolean; id: string; kind: 'relay' | 'cache'; r: number };
export type Wall = Point & { w: number; h: number };
// Keep a full walker stride
// clear on either side of each freestanding partition, even across cells.
const size = 810;
export const spaSize = { w: 224, h: 156 };
export const halfPane = { x: 67.5, y: 61.2 };
export const walkerClearance = 36;
export const pickupReach = walkerClearance + 5;
export function rimPoint(center: Point, p: Point) {
  return {
    x: center.x + Math.max(-halfPane.x, Math.min(halfPane.x, p.x - center.x)),
    y: center.y + Math.max(-halfPane.y, Math.min(halfPane.y, p.y - center.y)),
  };
}
// Resolve the nearest point on the actual rectangle, including its corners.
// An opening remains a hole after its offering has been collected.
export function keepOnGlass(center: Point, p: Point, clearance: number) {
  const edge = rimPoint(center, p);
  let dx = p.x - edge.x,
    dy = p.y - edge.y;
  let d = Math.hypot(dx, dy);
  if (d >= clearance) return;
  if (!d) {
    const x = p.x - center.x,
      y = p.y - center.y;
    if (halfPane.x - Math.abs(x) < halfPane.y - Math.abs(y)) {
      dx = Math.sign(x) || 1;
      edge.x = center.x + dx * halfPane.x;
    } else {
      dy = Math.sign(y) || 1;
      edge.y = center.y + dy * halfPane.y;
    }
    d = 1;
  }
  p.x = edge.x + (dx * clearance) / d;
  p.y = edge.y + (dy * clearance) / d;
}

function hash(x: number, y: number, seed: number) {
  let s = seed ^ Math.imul(x, 73856093) ^ Math.imul(y, 19349663);
  s = Math.imul(s ^ (s >>> 16), 0x7feb352d);
  return (s ^ (s >>> 15)) >>> 0;
}
function court(col: number, row: number, seed: number) {
  const walls: Wall[] = [];
  const x = col * size,
    y = row * size,
    s = hash(col, row, seed),
    home = !row && !col;
  // Each junction belongs to its southeast room. Its arms stop at
  // least 140 units from the centre line of the neighbouring aisle.
  function wall(u: number, v: number, w: number, height: number) {
    walls.push({ x: x + u, y: y + v, w, h: height });
  }
  const west = 160 + ((s >>> 4) % 81),
    east = 160 + ((s >>> 12) % 81);
  const north = 160 + ((s >>> 16) % 81),
    south = 160 + ((s >>> 20) % 81);
  const junction = (s >>> 8) % 5;
  wall(-west, -20, west + east, 40);
  if (junction !== 1) wall(-20, -north, 40, north - 20);
  if (junction !== 2) wall(-20, 20, 40, south - 20);

  // Rotate complete compositions so adjoining courts share a deliberate
  // approach while changing the line of sight through each room.
  const turn = home ? 0 : (s >>> 6) % 4;
  function partition(u: number, v: number, w: number, height: number) {
    for (let j = 0; j < turn; j++) [u, v, w, height] = [size - v - height, u, height, w];
    wall(u, v, w, height);
  }
  switch (home ? 0 : (s >>> 11) % 14) {
    case 0: // Arrival court, open centre and two staggered approaches.
      partition(359, 72, 52, 178);
      partition(520, 366, 218, 52);
      partition(155, 550, 180, 44);
      break;
    case 1: // L-shaped loggia.
      partition(381, 110, 48, 319);
      partition(429, 381, 255, 48);
      break;
    case 2: // Split gallery, offset entrances.
      partition(90, 381, 394, 48);
      partition(381, 562, 48, 182);
      break;
    case 3: // Four independent piers.
      partition(377, 112, 56, 128);
      partition(377, 570, 56, 128);
      partition(112, 377, 128, 56);
      partition(570, 377, 128, 56);
      break;
    case 4: // Two galleries with a central firing lane.
      partition(215, 266, 380, 50);
      partition(215, 494, 380, 50);
      break;
    case 5: // Long screen with flanking passages.
      partition(385, 140, 40, 530);
      break;
    case 6: // Broad reflecting pool with paired fins at opposite gates.
      partition(72, 385, 148, 40);
      partition(590, 385, 148, 40);
      break;
    case 7: // Two offset corners frame a diagonal crossing.
      partition(172, 180, 225, 48);
      partition(172, 228, 48, 154);
      partition(413, 582, 225, 48);
      partition(590, 428, 48, 154);
      break;
    case 8: // Quiet court with a pair of short screens.
      partition(250, 142, 44, 194);
      partition(516, 474, 44, 194);
      break;
    case 9: // A three-sided refuge. Break a volley, then dash out of the mouth.
      partition(216, 240, 48, 330);
      partition(264, 240, 302, 48);
      partition(264, 522, 302, 48);
      break;
    case 10: // Staggered gates funnel pursuing packs into a diagonal firing lane.
      partition(126, 284, 321, 44);
      partition(363, 482, 321, 44);
      break;
    case 11: // Island with four passing lanes for circling a boss.
      partition(300, 306, 210, 198);
      break;
    case 12: // Paired T screens, shelter from either side with an open central run.
      partition(142, 270, 46, 270);
      partition(188, 382, 128, 46);
      partition(622, 270, 46, 270);
      partition(494, 382, 128, 46);
      break;
    case 13: // Alternating slalom. Slow a pack and shoot across the exits.
      partition(173, 221, 46, 229);
      partition(382, 370, 46, 229);
      partition(591, 221, 46, 229);
      break;
  }
  return walls;
}

export function sectors(p: Point, h: number, seed: number) {
  const walls: Wall[] = [],
    sites: Site[] = [];
  const cache = new Map<string, Wall[]>();
  function room(i: number, j: number) {
    const key = i + ',' + j;
    if (!cache.has(key)) cache.set(key, court(i, j, seed));
    return cache.get(key)!;
  }
  const cx = Math.floor(p.x / size),
    cy = Math.floor(p.y / size);
  for (let j = cy - 4; j <= cy + 4; j++)
    for (let i = cx - 3; i <= cx + 3; i++) {
      if (Math.abs((i + 0.5) * size - p.x) < 1900 && Math.abs((j + 0.5) * size - p.y) < h / 2 + 1700)
        walls.push(...room(i, j));
    }
  // The floor districts, rather than the camera, own installation locations.
  const col = Math.floor((p.x + 877.5) / 1620),
    row = Math.floor((p.y + 367.2) / 1468.8);
  for (let j = row - 3; j <= row + 3; j++)
    for (let i = col - 3; i <= col + 3; i++) {
      const district = hash(i, j, seed);
      const relay = (i + j) % 2 === 0;
      const spa =
        hash(Math.floor(i / 3), Math.floor(j / 2), seed ^ 4321) % 6 ===
        (((i % 3) + 3) % 3) + 3 * (((j % 2) + 2) % 2);
      if (!relay && !spa) continue;
      const x = 1620 * i - 877.5,
        y = 1468.8 * j - 367.2;
      const floors = gallery(i, j, seed);
      function place(kind: Site['kind']) {
        const pool = kind === 'cache';
        // Visit all panel centres in a stable, shuffled order.
        for (let k = 0; k < 144; k++) {
          const index = ((district % 144) + 53 * k) % 144;
          const a = index % 12,
            b = Math.floor(index / 12);
          const q = { x: x + 67.5 + 135 * a, y: y + 122.4 * (b + 0.5) };
          if (Math.hypot(q.x - 300, q.y - 400) < 345) continue;
          const wood = floors.some((f) => block(q, f, 1));
          if (wood !== pool) continue;
          if (
            pool &&
            !floors.some(
              (f) =>
                q.x >= f.x + spaSize.w / 2 + 10 &&
                q.x <= f.x + f.w - spaSize.w / 2 - 10 &&
                q.y >= f.y + spaSize.h / 2 + 10 &&
                q.y <= f.y + f.h - spaSize.h / 2 - 10,
            )
          )
            continue;
          // Leave room to walk the perimeter even at a district boundary.
          if (!pool && (a === 0 || a === 11) && (b === 0 || b === 11)) continue;
          const u = Math.floor(q.x / size),
            v = Math.floor(q.y / size);
          let clear = true;
          for (let m = v - 1; m <= v + 1 && clear; m++)
            for (let n = u - 1; n <= u + 1 && clear; n++)
              if (room(n, m).some((w) => block(q, w, pool ? 151 : 190))) clear = false;
          if (!clear) continue;
          const black = !pool && (i !== 0 || j !== 0) && hash(i, j, seed ^ 7391) % 4 === 0;
          sites.push({ ...q, black, kind, id: i + ',' + j + ':' + kind, r: pool ? 54 : 55 });
          return;
        }
      }
      if (relay) place('relay');
      if (spa) place('cache');
    }
  return { sites, walls };
}
export function block(p: Point, w: Wall, r: number) {
  const dx = p.x - Math.max(w.x, Math.min(w.x + w.w, p.x)),
    dy = p.y - Math.max(w.y, Math.min(w.y + w.h, p.y));
  return dx * dx + dy * dy < r * r;
}
export function slide(p: Point, w: Wall, r: number) {
  if (!block(p, w, r)) return;
  const offsets = [w.x - r - p.x, w.x + w.w + r - p.x, w.y - r - p.y, w.y + w.h + r - p.y];
  const nearest = offsets.reduce((a, b) => (Math.abs(a) < Math.abs(b) ? a : b));
  p[offsets.indexOf(nearest) < 2 ? 'x' : 'y'] += nearest;
}
// Galleries follow the glass module. Their brass thresholds replace whole panel edges.
export function galleries(p: Point, h: number, seed: number) {
  const floors: Wall[] = [];
  const col = Math.floor((p.x + 877.5) / 1620),
    row = Math.floor((p.y + 367.2) / 1468.8);
  const rows = Math.ceil(h / 2937.6) + 1;
  for (let j = row - rows; j <= row + rows; j++)
    for (let i = col - 1; i <= col + 1; i++) {
      floors.push(...gallery(i, j, seed));
    }
  return floors;
}
function gallery(i: number, j: number, seed: number) {
  const floors: Wall[] = [];
  const s = hash(i, j, seed);
  const home = i === 0 && j === 0;
  const x = i * 1620 - 877.5,
    y = j * 1468.8 - 367.2;
  const width = (home ? 6 : 4 + (s % 4)) * 135;
  const length = (home ? 8 : 6 + ((s >>> 4) % 4)) * 122.4;
  const west = home || !!(s & 256);
  floors.push({ x: west ? x : x + 1620 - width, y: y + 244.8, w: width, h: length });
  if (home || s % 3 !== 0) floors.push({ x, y, w: 1620, h: 244.8 });
  return floors;
}
