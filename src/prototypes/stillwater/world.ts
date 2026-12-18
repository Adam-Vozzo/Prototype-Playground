import type { Point } from './game';
export type Site = Point & { id: string; kind: 'garden' | 'relay' | 'cache'; r: number; angle: number };
export type Wall = Point & { w: number; h: number };
// Four garden bays flank two crossing aisles. Keep a full walker stride
// clear on either side of each freestanding partition, even across cells.
const size = 810;
const mid = size / 2;
function hash(x: number, y: number, seed: number) {
  let s = seed ^ Math.imul(x, 73856093) ^ Math.imul(y, 19349663);
  s = Math.imul(s ^ (s >>> 16), 0x7feb352d);
  return (s ^ (s >>> 15)) >>> 0;
}
// One installation per district. A second, independent grid controls repair docks.
function chosen(x: number, y: number, n: number, seed: number) {
  const a = Math.floor(x / n),
    b = Math.floor(y / n);
  return hash(a, b, seed) % (n * n) === (y - b * n) * n + x - a * n;
}
export function sectors(p: Point, h: number, seed: number) {
  const sites: Site[] = [],
    walls: Wall[] = [];
  const cx = Math.floor(p.x / size),
    cy = Math.floor(p.y / size);
  for (let row = cy - 6; row <= cy + 6; row++)
    for (let col = cx - 6; col <= cx + 6; col++) {
      const id = col + ',' + row,
        s = hash(col, row, seed),
        x = col * size,
        y = row * size;
      const home = !row && !col;
      const relay = !home && chosen(col, row, 3, seed);
      const cache = !home && chosen(col, row, 5, seed ^ 4321);
      const corner = (s >>> 7) % 4;
      for (let i = 0; i < 4; i++) {
        const n = (i + corner) % 4;
        const kind =
          i === 0 && relay
            ? 'relay'
            : i === 1 && cache
              ? 'cache'
              : i === 2 || (i === 3 && s % 3 === 0)
                ? 'garden'
                : null;
        if (kind)
          sites.push({
            id: id + ':' + i,
            x: x + (n % 2 ? 609 : 201),
            y: y + (n > 1 ? 609 : 201),
            kind,
            r: kind === 'garden' ? 58 + (s % 17) : 49,
            angle: s % 12,
          });
      }
      if (Math.abs(x + mid - p.x) > 1700 || Math.abs(y + mid - p.y) > h / 2 + 1450) continue;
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
      switch (home ? 0 : (s >>> 11) % 7) {
        case 0: // Arrival court, open centre and two staggered approaches.
          partition(382, 72, 46, 172);
          partition(548, 382, 190, 46);
          break;
        case 1: // L-shaped loggia around a garden.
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
        case 4: // Central plinth with a clear circulation loop.
          partition(339, 339, 132, 132);
          break;
        case 5: // Long screen with flanking passages.
          partition(385, 140, 40, 530);
          break;
        case 6: // Broad reflecting pool with paired fins at opposite gates.
          partition(72, 385, 148, 40);
          partition(590, 385, 148, 40);
          break;
      }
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
      const s = hash(i, j, seed);
      const home = i === 0 && j === 0;
      const x = i * 1620 - 877.5,
        y = j * 1468.8 - 367.2;
      const width = (home ? 6 : 4 + (s % 4)) * 135;
      const length = (home ? 8 : 6 + ((s >>> 4) % 4)) * 122.4;
      const west = home || !!(s & 256);
      floors.push({ x: west ? x : x + 1620 - width, y: y + 244.8, w: width, h: length });
      if (home || s % 3 !== 0) floors.push({ x, y, w: 1620, h: 244.8 });
    }
  return floors;
}
