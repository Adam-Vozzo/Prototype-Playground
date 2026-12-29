// Contacts are indexed by distance instead of frame count. The renderer can
// reconstruct tracks on an arbitrary frame, including after a camera change.
export const rangerStep = 0.761;
export const pupStep = 0.324;
export type TrailGround = {
  path: (distance: number) => number;
  height: (x: number, z: number) => number;
};
const { sin, cos, atan2, PI } = Math;
const smooth = (x: number) => x * x * (3 - 2 * x);
const clamp = (n: number) => Math.min(1, Math.max(0, n));
export const heading = (land: TrailGround, d: number) => atan2(land.path(d - 0.4) - land.path(d + 0.4), 0.8);
export function pupPoint(land: TrailGround, d: number) {
  const pd = d + 1.04 + sin(d * 0.35) * 0.54;
  return { x: land.path(pd) - 1.12 + sin(d * 0.41) * 0.21, z: -pd };
}
export function pupYaw(land: TrailGround, d: number) {
  const before = pupPoint(land, d - 0.1),
    after = pupPoint(land, d + 0.1);
  return atan2(before.x - after.x, before.z - after.z);
}
export function bootContact(land: TrailGround, step: number) {
  const d = step * rangerStep,
    side = step % 2 ? -1 : 1;
  const yaw = heading(land, d),
    s = sin(yaw),
    c = cos(yaw);
  const x = land.path(d) + 0.148 * side * c - 0.265 * s,
    z = -d - 0.148 * side * s - 0.265 * c;
  return { x, z, yaw };
}
export function pawContact(land: TrailGround, step: number, front: boolean) {
  const d = step * pupStep,
    yaw = pupYaw(land, d),
    s = sin(yaw),
    c = cos(yaw);
  const point = pupPoint(land, d);
  // Diagonal pairs land together. Opposite paws take the next step.
  const side = (step % 2 ? 1 : -1) * (front ? 1 : -1);
  const x = side * (front ? 0.09 : 0.125),
    z = (front ? -0.217 : 0.24) - 0.15;
  return { x: point.x + x * c + z * s, z: point.z - x * s + z * c, yaw };
}

export function bootPose(land: TrailGround, d: number, side: number) {
  const n = d / rangerStep,
    step = Math.floor((n - (side < 0 ? 1 : 0)) * 0.5) * 2 + (side < 0 ? 1 : 0);
  const phase = (n - step) * 0.5;
  const planted = bootContact(land, step),
    next = bootContact(land, step + 2);
  const swing = clamp((phase - 0.36) / 0.64),
    blend = smooth(swing);
  const x = planted.x + (next.x - planted.x) * blend,
    z = planted.z + (next.z - planted.z) * blend;
  const yaw = planted.yaw + (next.yaw - planted.yaw) * blend;
  const s = sin(yaw) * 0.13,
    c = cos(yaw) * 0.13;
  const slope = atan2(land.height(x - s, z - c) - land.height(x + s, z + c), 0.26);
  const pitch = 0.11 - 0.31 * smooth(clamp(phase / 0.36)) + 0.31 * blend - 0.63 * sin(PI * swing) * (1 - swing);
  const lift = 0.176 * sin(PI * swing) + 0.041 * sin(2 * PI * swing) + (pitch > 0 ? 0.1 : -0.245) * sin(pitch);
  return { x, z, y: land.height(x, z) + 0.115 + lift, pitch: slope + pitch, yaw };
}
