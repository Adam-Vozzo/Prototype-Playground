import {
  layout,
  center,
  districts,
  hasIntake,
  finale,
  height,
  randomSource,
  seed,
  slabs,
  track,
  walls,
} from './course.ts';

// The street datum runs continuously across the gaps between the main roofs.
// A separate building can pass through that gap at a different elevation.
export function datum(d: number) {
  const s = track(d);
  if (d >= s.start && d <= s.end) return { x: center(s, d), y: height(s, d) };
  const a = [...slabs].reverse().find((s) => !s.step && s.end <= d),
    b = slabs.find((s) => !s.step && s.start >= d);
  if (!a || !b) return { x: center(s, d), y: height(s, d) };
  const t = (d - a.end) / (b.start - a.end);
  return { x: center(a, a.end) * (1 - t) + b.x * t, y: height(a, a.end) * (1 - t) + b.y * t };
}

export type Use = 'court' | 'steps' | 'loggia' | 'garden' | 'roof';
export interface Terrace {
  x: number;
  y: number;
  d: number;
  width: number;
  depth: number;
  dx: number;
  dy: number;
  side: number;
  use: Use;
  jump: boolean;
  transfer?: number;
  quay?: boolean;
}

// Plan the side elevations from the same survey as the running surface. The
// inner edge can touch the street, recede to form a light well, or project
// back across the end of a court. The whole width of each roof is playable.
export function neighbourhood() {
  const terraces: Terrace[] = [];
  const rng = randomSource(seed ^ 54827);
  function wing(side: number) {
    return function deck(
      d: number,
      end: number,
      inside: number,
      outside: number,
      first: number,
      last: number,
      use: Use = 'roof',
      jump = false,
      shift = 0,
    ) {
      const a = datum(d),
        b = datum(end),
        depth = end - d;
      const x = a.x + side * (inside + outside) * 0.5;
      const y = a.y + first;
      terraces.push({
        x,
        y,
        d,
        width: outside - inside,
        depth,
        side,
        use,
        jump,
        dx: (b.x - a.x + side * shift) / depth,
        dy: (b.y + last - y) / depth,
      });
    };
  }
  // The start is a plaza. West goes through the elevated filter house,
  // east descends the broad amphitheatre beside the discharge. The roofs
  // touch at the long landings, where it's possible to change sides.
  if (hasIntake) {
    const west = wing(-1),
      east = wing(1);
    west(3, 12, 6, 18, 0.08, 0.18, 'court');
    west(12, 23, 6, 22, 0.18, 2.1, 'garden', true);
    west(26.6, 38, 7, 24, 1.2, 0.18, 'loggia');
    west(38, 44, 7, 19, 0.18, 0.15, 'court');
    west(44, 56, 10.95, 23, 0.15, 1.15, 'garden', true);
    west(59.4, 65, 10.95, 24, 0.3, 0.5, 'roof');
    west(65, 74, 7.5, 21, 0.5, 0.18, 'court');
    east(3, 12, 6, 17, 0.08, -0.15, 'court');
    east(12, 22, 6, 19, -0.15, -0.65, 'steps');
    east(22, 35, 9.5, 23, -0.65, -0.22, 'loggia');
    east(35, 43, 7, 21, -0.22, -0.18, 'court');
    east(43, 60, 11.1, 20, -0.18, -1.35, 'garden');
    east(60, 66, 11.1, 24, -1.35, -0.16, 'steps');
    east(66, 74, 7.5, 19, -0.16, 0.18, 'court');
  }
  for (const zone of districts) {
    if (zone.kind === 'intake') continue;
    const { kind, start: d, end, side } = zone;
    const entry = track(d + 0.1);
    const out = wing(side),
      back = wing(-side);
    // Split the footprint where the main building changes direction. Its
    // neighbours meet the same corner even when their grades differ.
    function turn(
      w: ReturnType<typeof wing>,
      a: number,
      corner: number,
      b: number,
      inner: number,
      outer: number,
      h0: number,
      h1: number,
      use: Use,
    ) {
      const mid =
        datum(a).y + h0 + ((datum(b).y + h1 - datum(a).y - h0) * (corner - a)) / (b - a) - datum(corner).y;
      w(a, corner, inner, outer, h0, mid, use === 'loggia' ? 'roof' : use);
      w(corner, b, inner, outer, mid, h1, use);
    }
    const reach = 23 + Math.floor(rng() * 5);
    if (kind === 'arcade') {
      // A high route by the clerestory. The return is across a wide planted
      // roof on the opposite side of the valley from the direct jump.
      back(d, d + 11, 6.5, 21, 0.14, 0.2, 'court');
      back(d + 11, entry.end, 11.1, reach, 0.2, 1.7, 'loggia');
      back(entry.end, entry.end + 10, 5.5, 22, 1.7, 1.45, 'court', true);
      back(entry.end + 13.6, end - 2, 6.62, 19, 0.6, 0.13, 'garden');
      out(d + 12, entry.end, 11, 20, -1.2, 0.15, 'garden');
      out(entry.end, entry.end + 10, 5.5, 20, 0.15, 0.7, 'roof');
    } else if (kind === 'wall') {
      const w = walls.find((w) => w.lip > d && w.lip < end)!;
      out(d, d + 13, 5, 19, 0.17, 0.14, 'court');
      out(d + 13, w.lip - 3, 9, reach, 0.14, -0.86, 'steps');
      out(w.lip - 3, w.lip + 9, 14, reach + 3, -0.86, -1.25, 'loggia');
      out(w.lip + 9, w.end + 2, 7, reach, -1.25, -0.95, 'roof');
      out(w.end + 2, w.end + 13, 6.5, 19, -0.95, 0.15, 'garden');
      // This cross terrace lets you drop from the wall plant onto the
      // lower mechanical rooms and cut back to the high road.
      back(w.end + 1.6, w.end + 14, 6.5, 20, 0.93, 0.13, 'court');
    } else if (kind === 'atrium') {
      const a = entry.end;
      // Head out onto the nosing above the gate, then turn ninety degrees
      // into the arcade or descend the long exterior stairs to the pool.
      back(d, a, 6, 22, 0.14, 2.6, 'court');
      back(a, a + 14, 11.5, reach, 2.6, 3.3, 'garden');
      back(a + 14, a + 21, 11.5, reach, 3.3, 2.8, 'roof', true);
      const corner = track(end - 2).start;
      turn(back, a + 24.4, corner, end - 1, 6, 22, 1.4, 0.13, 'steps');
      out(a + 1, a + 19, 11.65, 22, -0.5, -1, 'loggia');
      turn(out, a + 19, corner, end - 1, 6, 19, -1, 0.15, 'court');
    } else if (kind === 'roofs') {
      // Offset canopies over the two alleys turn a double forward jump
      // into a diagonal transfer. The middle garden is a switching point.
      out(d, entry.end - 4, 6, 21, 0.12, 1.8, 'court', true);
      out(entry.end - 0.6, entry.end + 9, 10, reach, 0.25, 0.6, 'roof');
      const mid = track(entry.end + 5);
      out(entry.end + 9, mid.end, 4.5, reach, 0.6, 0.15, 'garden');
      turn(out, mid.end, track(end - 1).start, end, 6, 21, 0.15, 0.16, 'loggia');
      back(d + 1, entry.end, 6, 18, 0.13, -0.7, 'garden');
      // From the unroofed side, take the outside line at speed or move
      // a few steps inward to make the shorter jump on the central roof.
      // Both landings feed back into the same turn before the next district.
      const dice = randomSource(seed ^ Math.floor(mid.start * 103));
      const distance = (layout === 'Flow' ? 10.4 : layout === 'Switchbacks' ? 8.5 : 9) + dice() * 1.45;
      // The approach shears towards the café. Reserve a real stair flight
      // and keep the downhill end clear of the square promenade.
      const span = Math.min(
        layout === 'Switchbacks' ? 6.5 : 9.8 + dice() * 1.8,
        27.78 - 11 * 0.3 - 6 - Math.abs(datum(mid.end + 15.17).x - mid.x),
        27.98 - 6 - Math.abs(datum(mid.end + 18.74).x - mid.x),
      );
      back(mid.start, mid.end, 4.5, 18, -0.35, -0.18, 'roof', true);
      terraces.at(-1)!.transfer = distance;
      back(mid.end + distance, end, 6, 6 + span, 0.44, 0.11, 'court');
      terraces.at(-1)!.quay = true;
    } else if (finale === 'spillway') {
      for (const side of [-1, 1]) {
        const exit = wing(side);
        exit(d, d + 19, 7, 20, 0.15, side * 1.1, 'court');
        exit(d + 19, d + 36, 10.65, reach, side * 1.1, side * 1.6, side > 0 ? 'garden' : 'loggia', side > 0);
        turn(
          exit,
          d + 36 + (side > 0 ? 3.7 : 0),
          track(d + 48).start,
          d + 52,
          8,
          reach,
          side > 0 ? 0.5 : -1.6,
          0.18,
          'roof',
        );
        exit(d + 52, d + 64, 8, 18, 0.18, 0.12, 'court');
      }
    }
  }
  return terraces;
}
