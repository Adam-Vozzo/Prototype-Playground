import { districts, forks, hasIntake, height, track, walls, yards } from './course.ts';
import { neighbourhood } from './neighbourhood.ts';
import { planYard } from './service.ts';

export interface BoostPad {
  route: 'garden' | 'yard' | 'wall' | 'viaduct' | 'roofs';
  x: number;
  d: number;
  y: number;
  dy: number;
  width: number;
  depth: number;
}

// Measure from the real roof in each district. Nothing on the normal
// through-line should change speed just because a different seed was rolled.
export function boostPads() {
  const pads: BoostPad[] = [];
  if (hasIntake) {
    // The inside edge of the west roof, across the second garden jump.
    const roof = neighbourhood().find((t) => t.side < 0 && t.d === 59.4)!;
    const x = roof.x + roof.width / 2 - 1.48;
    const d = roof.d + 1.08;
    pads.push({
      route: 'garden',
      x,
      d,
      y: roof.y + roof.dy * (d - roof.d),
      dy: roof.dy,
      width: 1.9,
      depth: 3.2,
    });
  }
  for (const yard of yards) {
    // Jump from the loading canopy. Cut across the near roof early enough
    // to line up with the slot between the rooms on the opposite bank.
    const { buildings, roofSide } = planYard(yard);
    const court = buildings.find((b) => b.kind === 'roof')!;
    const opening = roofSide - (yard.cross + 1.15);
    const x = yard.first.x + yard.side * (roofSide - opening / 2);
    pads.push({
      route: 'yard',
      x,
      d: yard.first.end - 4.26,
      y: yard.first.y + court.h,
      dy: 0,
      width: Math.min(1.8, opening - 0.38),
      depth: 2.99,
    });
  }
  for (const w of walls) {
    // The wall itself is a high line. Leave room to turn across the
    // pipe bridge first and stay clear of the rail feet on its outer rim.
    pads.push({
      route: 'wall',
      x: w.x - w.side * 0.82,
      d: w.lip + 0.79,
      y: w.y + 5,
      dy: 0,
      width: 1.32,
      depth: 3.1,
    });
  }
  for (const {
    shortcut: [, cut],
    side,
  } of forks) {
    // Land wide out of the first jump to carry speed into the second.
    const d = cut.start + 3.4;
    pads.push({
      route: 'viaduct',
      x: cut.x - side * 1.72,
      d,
      y: height(cut, d),
      dy: cut.dy,
      width: 2,
      depth: 3.4,
    });
  }
  for (const zone of districts) {
    if (zone.kind !== 'roofs') continue;
    // Outside shoulder between the staggered roofs, opposite the fan.
    const ramp = track(zone.start + 1);
    const deck = track(ramp.end + 6);
    const d = deck.start + 3.3;
    pads.push({
      route: 'roofs',
      x: deck.x + zone.side * 2.38,
      d,
      y: height(deck, d),
      dy: deck.dy,
      width: 1.64,
      depth: 3.2,
    });
  }
  return pads.sort((a, b) => a.d - b.d);
}
