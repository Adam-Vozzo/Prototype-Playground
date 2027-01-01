import type { Vector3 } from 'three';
import { allLinks, links, backStation, reverseId, type Link } from '../layout/index.ts';
import { carriagewaySpacing } from '../layout/paired.ts';
import { roads } from '../layout/survey.ts';

export type Design = 'lantern' | 'ridge' | 'flats' | 'channel' | 'longwater' |
  'zinc' | 'spur' | 'customs' | 'inlet' | 'canal';
export type Crossing = { s: number; half: number; under: number; ramp?: boolean };
export const offset = carriagewaySpacing * .5;
export type Span = { design: Design; feet: number[]; edge: number };

// Stations of the actual foundations, along the surveyed bridge interval.
// Leave the flanking viaduct open to let the driver see the span in profile.
export function span(link: Link): Span | undefined {
  if (link.id >= links.length) {
    const original = links[reverseId(link.id)], model = span(original);
    if (!model) return;
    // Reverse station distances are measured along a different arc.
    return { ...model, feet: model.feet.map(s => backStation(original, s)).reverse() };
  }
  const range = roads[link.id].bridge;
  if (!range) return;
  const [a, b] = range;
  function site(design: Design, edge: number, ...offsets: number[]) {
    const feet = offsets.map(s => a + s);
    if (feet[feet.length - 1] >= b) throw Error('Bridge outside ' + link.name);
    return { design, edge, feet };
  }
  switch (link.name) {
    case 'Lantern Bridge': return site('lantern', 9.54, 224, 446, 950, 1158);
    case 'Signal Ridge': return site('ridge', 8.3, 46, 227, 410, 610, 778);
    case 'Tidal Flats': return site('flats', 8, 70, 280, 670, 1060, 1260);
    case 'High Channel': return site('channel', 7.1, 170, 394, 654, 814);
    case 'Longwater': return site('longwater', 7.1, 70, 310, 610, 860);
    case 'Cape Zinc': return site('zinc', 6.6, 170, 320, 480, 630);
    case 'Channel Spur': return site('spur', 9.31, 190, 466, 664);
    case 'Customs Cut': return site('customs', 6.6, 61, 222, 384, 540, 700, 855);
    case 'Zinc Inlet': return site('inlet', 7.7, 133, 369, 605);
    case 'Canal Road': return site('canal', 6.7, 200, 352, 504, 656);
    default: return site('canal', 6.7, (b - a) * .18, (b - a) * .5, (b - a) * .82);
  }
}

type Segment = { a: Vector3; dx: number; dz: number; link: Link; start: number; length: number };

// Find the actual over-road, including at oblique crossings and above a
// covered road. Neither junction neighbours nor navigation order imply it.
export function crossings() {
  const grid = new Map<number, Segment[]>();
  const openings: Crossing[][] = allLinks.map(() => []);
  for (const link of allLinks) {
    let a = link.at(0);
    for (let s = 0; s < link.length; s += 9) {
      const end = Math.min(link.length, s + 9);
      const b = link.at(end);
      const dx = b.x - a.x, dz = b.z - a.z;
      const cell = Math.floor(a.x / 32) * 2048 + Math.floor(a.z / 32);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const parts = grid.get(cell + i * 2048 + j);
        if (!parts) continue;
        for (const part of parts) {
          if (part.link === link || Math.abs(a.y - part.a.y) < 10) continue;
          const det = dx * part.dz - dz * part.dx;
          if (Math.abs(det) < .0001) continue;
          const x = part.a.x - a.x, z = part.a.z - a.z;
          const u = (x * part.dz - z * part.dx) / det;
          const v = (x * dz - z * dx) / det;
          if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
          const sine = Math.abs(det) / (Math.hypot(dx, dz) * Math.hypot(part.dx, part.dz));
          const upper = a.y > part.a.y;
          const a0 = links[link.id % links.length], b0 = links[part.link.id % links.length];
          const ramp = a0.prev[0] === b0.prev[0] || a0.next[0] === b0.next[0];
          openings[upper ? link.id : part.link.id].push({
            s: upper ? s + u * (end - s) : part.start + v * part.length,
            half: (ramp ? 13.4 : 16) / sine, under: upper ? part.link.id : link.id, ramp,
          });
        }
      }
      const segment = { a, dx, dz, start: s, link, length: end - s };
      const bucket = grid.get(cell);
      if (bucket) bucket.push(segment);
      else grid.set(cell, [segment]);
      a = b;
    }
  }
  // The two lower lanes often cross the same upper span a few metres
  // apart. Carry a single continuous opening over both of them instead
  // of planting a support in the neighbouring carriageway.
  for (const [id, list] of openings.entries()) {
    list.sort((a, b) => a.s - a.half - (b.s - b.half));
    let n = 0;
    for (const next of list) {
      const a = Math.max(7, next.s - next.half);
      const b = Math.min(allLinks[id].length - 7, next.s + next.half);
      const prev = list[n - 1];
      if (prev && a <= prev.s + prev.half + 13) {
        const lo = prev.s - prev.half, hi = Math.max(b, prev.s + prev.half);
        prev.s = (lo + hi) * .5;
        prev.half = (hi - lo) * .5;
        prev.under = Math.min(prev.under, next.under);
        prev.ramp ||= next.ramp;
      } else {
        list[n++] = { ...next, s: (a + b) * .5, half: (b - a) * .5 };
      }
    }
    list.length = n;
  }
  return openings;
}

// Do not run a rhythm of columns through a crossing or a suspended span.
// The two neighbouring ramps at Old Customs share the middle pier.
export function supports(link: Link, gaps: Crossing[], bridge?: Span) {
  const fixed: number[] = [];
  for (const { s, half } of gaps) {
    if (bridge && s >= bridge.feet[0] && s <= bridge.feet[bridge.feet.length - 1]) continue;
    fixed.push(s - half, s + half);
  }
  fixed.sort((a, b) => a - b);
  for (let i = 1; i < fixed.length; i++) {
    if (fixed[i] - fixed[i - 1] < 15) {
      fixed.splice(i - 1, 2, (fixed[i - 1] + fixed[i]) * .5);
      i--;
    }
  }
  const ordinary: number[] = [];
  const stations = [0, ...fixed, ...(bridge?.feet ?? []), link.length].sort((a, b) => a - b);
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    const mid = .5 * (a + b);
    if (gaps.some(g => Math.abs(mid - g.s) < g.half)) continue;
    if (bridge && mid > bridge.feet[0] && mid < bridge.feet[bridge.feet.length - 1]) continue;
    const start = a ? a : 21, end = b === link.length ? b - 21 : b;
    if (end <= start + 6) continue;
    const bays = Math.max(1, Math.round((end - start) / 46));
    for (let j = a ? 1 : 0; j <= bays; j++) {
      if (j === bays && b < link.length) break;
      ordinary.push(start + j * (end - start) / bays);
    }
  }
  return { ordinary, fixed };
}
