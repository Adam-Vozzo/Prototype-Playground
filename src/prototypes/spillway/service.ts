import type { Yard } from './course.ts';

// The window kit measures down from the roof. Reserve space for the
// parapet and a sill even when the last floor would only partly fit.
export const roomRows = (height: number) => Math.max(0, 1 + Math.floor((height - 0.58 - 1.62 - 0.54) / 3.85));

// Dimensions are in the local street frame. Both the contact solver and
// the visible shells use these exact footprints, including overhead spans.
type Kind = 'tenement' | 'room' | 'fan' | 'loading' | 'roof' | 'flyover' | 'gate' | 'slab' | 'pier' | 'vault';
export function planYard(yard: Yard) {
  const { first, last, side, reach, halfLane, portal, cross, late } = yard;
  const lot = first.width / 2,
    seam = first.end - first.start,
    beyond = last.start - first.start;
  const inside = reach - halfLane,
    width = late ? 2.27 : 2.66;
  const port = -Math.min(inside - 1.35, 4.95 + (0.5 - (portal % 1)) * 1.2);
  const left = port - width,
    right = port + width;
  // Both rises are below the 1.44 m running jump. The thin slab leaves
  // standing headroom for the transverse alley underneath it.
  const deck = 1.08, bridge = 2.28, soffit = bridge - .24;
  const back = portal + 6.2;
  const ramp = seam - 9.25;
  const roofSide = Math.min(inside - 0.22, cross + 4.8);
  // No occupied bay if it cannot take a real room behind the window.
  // In a pinched block the roof garden opens all the way to the street.
  const courtSide = cross - 5.9 + inside >= 3.4 ? cross - 5.9 : -inside;
  const passA = 0.55,
    passB = Math.min(inside - 1.35, passA + (late ? 4.7 : 3.9));
  const buildings: { a: number; b: number; v: number; end: number; h: number; base: number; kind: Kind }[] = [];
  function add(a: number, b: number, v: number, end: number, h: number, base: number, kind: Kind) {
    buildings.push({ a, b, v, end, h, base, kind });
  }
  // Two apartment wings face a transfer deck where the old servicing
  // floor has been opened up. Two quick jumps reach the flyover.
  add(-lot + 0.42, left, portal, back, late ? 7.2 : 12.1, -0.2, 'tenement');
  add(right, inside, portal, back, late ? 11.3 : 7.7, 3.15, 'tenement');
  // A delivery tunnel crosses the ground floor. Its roller door is
  // wedged above a crouched runner and both guide channels sit in masonry.
  add(right, passA, portal, back, 3.15, -0.2, 'pier');
  add(passB, inside, portal, back, 3.15, -0.2, 'pier');
  add(passA, passB, portal + 0.54, portal + 0.72, 3.15, 1.16, 'gate');
  add(left, right, portal, back, deck, -0.2, 'loading');
  add(left, right, portal + 0.3, back - 0.12, deck + 4.55, deck + 4.04, 'slab');
  add(left, right, portal + 0.58, back - 0.44, deck + 7.72, deck + 4.55, 'room');
  // The high line runs along the awning over the back lane. Its end
  // is set by the next building, so its gap survives a changed block size.
  add(left + 0.08, right - 0.08, back - 1.84, back, bridge, deck, 'fan');
  add(left - 0.18, right + 0.18, back, ramp, bridge, soffit, 'flyover');
  // The ground route takes a right-angle turn behind the block and
  // doubles back through a narrow gap between workrooms and apartments.
  add(inside, lot - 0.01, portal + 2.9, portal + 3.53, late ? 0.84 : 1.02, -0.08, 'vault');
  if (late) add(inside, lot, portal + 4.86, portal + 6.16, 6.35, 3.64, 'slab');
  add(-inside, lot - 0.41, seam - 5.28, seam, 2.39, -0.17, 'roof');
  add(roofSide, lot - 0.41, seam - 5.18, seam - 0.09, late ? 6.9 : 9.68, 2.39, 'room');
  if (courtSide > -inside) add(-inside, courtSide, seam - 4.9, seam - 0.3, 5.68, 2.39, 'room');
  // Opposite bank. A blocked sightline at the back of the roof makes
  // the player turn across the loading court to get out to the street.
  add(-inside, lot - 0.19, beyond, beyond + 5.9, 1.41, -1.37, 'roof');
  if (courtSide > -inside)
    add(-inside, courtSide, beyond + 0.2, beyond + 5.66, late ? 10.92 : 6.86, 1.41, 'tenement');
  add(courtSide, Math.min(roofSide, cross + 1.15), beyond + 3.34, beyond + 5.9, 6.29, 1.41, 'room');
  add(roofSide, lot - 0.19, beyond + 0.38, beyond + 5.9, late ? 5.4 : 10.49, 1.41, 'tenement');
  // Descend via the loading dock, or drop straight to the street.
  add(cross + 1.15, roofSide, beyond + 5.9, beyond + 7.48, 0.14, -1.38, 'loading');
  const boxes = buildings.map(({ a, b, v, end, h, base }) => ({
    x: first.x + side * (a + b) * 0.5,
    d: first.start + v,
    width: b - a,
    depth: end - v,
    height: h - base,
    y: first.y + h,
  }));
  return {
    buildings,
    boxes,
    port,
    left,
    right,
    inside,
    seam,
    beyond,
    back,
    deck, bridge, soffit,
    lot,
    ramp,
    roofSide,
    courtSide,
    passA,
    passB,
  };
}
