// Device axes are right/up in the natural orientation. Some browsers
// pre-rotate motion samples, or leave screen.orientation at zero.
export function motionAngle(reported: number, legacy: number | undefined, landscape: boolean, gx: number, gy: number, previous?: number) {
  // Only infer "down" when it is unambiguous, at initialisation or rotation.
  // Never change basis in the middle of a tilt gesture.
  if (Math.abs(gy) > 5 && Math.abs(gy) > 2 * Math.abs(gx)) return gy < 0 ? 0 : 180;
  if (Math.abs(gx) > 5 && Math.abs(gx) > 2 * Math.abs(gy)) return gx < 0 ? 90 : 270;
  if (previous != null) return previous;
  if (legacy != null && (Math.abs(legacy) % 180 === 90) === landscape &&
      (reported % 180 === 90) !== landscape) return (legacy + 360) % 360;
  return reported;
}

export function rotateSample(v: {x: number; y: number}, angle: number) {
  const {x, y} = v;
  if (angle === 90) { v.x = -y; v.y = x; }
  if (angle === 180) { v.x = -x; v.y = -y; }
  if (angle === 270) { v.x = y; v.y = -x; }
}
