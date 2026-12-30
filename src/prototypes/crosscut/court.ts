// World distances stay fixed as the camera follows the fight.
export const centre = { x: 1536, y: 1536 };
export const court = {
  size: 3072, ring: 660, low: 790, high: 970, landing: 1220, outer: 1420,
  stairs: 8, halfAngle: 0.14,
};
export const sector = Math.PI * 2 / court.stairs;
type XY = { x: number, y: number };
export function radial(p: XY) {
  return Math.hypot(p.x - centre.x, p.y - centre.y);
}
export function bearing(p: XY) {
  return Math.atan2(p.y - centre.y, p.x - centre.x);
}
export function polar(r: number, angle: number) {
  return { x: centre.x + Math.cos(angle) * r, y: centre.y + Math.sin(angle) * r };
}
export function onSpoke(p: XY) {
  const a = bearing(p);
  return Math.abs(a - Math.round(a / sector) * sector) <= court.halfAngle + 1e-8;
}
export function walkable(p: XY) {
  const r = radial(p);
  return r <= court.outer + 1e-6 && (r <= court.low + 1e-6 || r >= court.high - 1e-6 || onSpoke(p));
}
export function elevation(p: XY) {
  return Math.max(0, Math.min(1, (radial(p) - court.low) / (court.high - court.low)));
}

// Tree crowns between stair mouths. The artwork, fog and both fighters'
// sight lines share the same centres. Only the outer fringe is off the map.
export const trees = Array.from({ length: court.stairs }, (_, i) =>
  [50, 53, 53, 50].map((radius, j) => ({
    ...polar(902, (i + 0.5) * sector + (j - 1.5) * 0.106), radius,
  })),
).flat();

export function treesBlock(a: XY, b: XY) {
  // A segment wholly within the lower court cannot reach a crown.
  if (radial(a) <= court.low && radial(b) <= court.low) return false;
  const dx = b.x - a.x, dy = b.y - a.y;
  const d2 = dx * dx + dy * dy;
  if (!d2) return false;
  for (const tree of trees) {
    const x = tree.x - a.x, y = tree.y - a.y;
    const t = Math.max(0, Math.min(1, (x * dx + y * dy) / d2));
    if ((x - t * dx) ** 2 + (y - t * dy) ** 2 <= tree.radius ** 2) return true;
  }
  return false;
}
