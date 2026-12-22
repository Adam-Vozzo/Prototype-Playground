/** The floor of the living room, in centimetres. Kept apart from room.ts so it can be tested without a browser. */

/** The rug's radius, and how far the floorboards sit below its pile. */
export const RUG = 100;
export const FLOOR = -1;
/** Height of the ground under a point, with the edge of the rug rounded off. */
export const groundAt = (x: number, z: number) => {
  const t = Math.min(1, Math.max(0, (Math.hypot(x, z) - RUG + 5) / 8));
  return FLOOR * t * t * (3 - 2 * t);
};
