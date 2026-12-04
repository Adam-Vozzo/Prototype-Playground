// Pure point tests for painters: ports of eblib.py section 5 (rect, disc, ring, ellipse, arch,
// capsule, handwheel). eblib evaluates these on its X, Y pixel grids (integer pixel indices,
// read as the pixel's sample point), so pass the same x, y a painter loop has: x = 0..319,
// y = 0..179, or the world px a painter works in. Every test keeps eblib's exact comparison
// (strict or not), so a mask drawn here matches the reference painter pixel for pixel.
// Node-safe, allocation-free.

/** eblib.rect: x0 <= x < x1 and y0 <= y < y1. */
export function inRect(x: number, y: number, x0: number, y0: number, x1: number, y1: number): boolean {
  return x >= x0 && x < x1 && y >= y0 && y < y1;
}

/** eblib.disc: distance < r. */
export function inDisc(x: number, y: number, cx: number, cy: number, r: number): boolean {
  const dx = x - cx, dy = y - cy;
  return Math.sqrt(dx * dx + dy * dy) < r;
}

/** eblib.ring: r0 <= distance < r1. */
export function inRing(x: number, y: number, cx: number, cy: number, r0: number, r1: number): boolean {
  const dx = x - cx, dy = y - cy;
  const d = Math.sqrt(dx * dx + dy * dy);
  return d >= r0 && d < r1;
}

/** eblib.ellipse: ((x - cx) / rx)^2 + ((y - cy) / ry)^2 < 1. */
export function inEllipse(x: number, y: number, cx: number, cy: number, rx: number, ry: number): boolean {
  const u = (x - cx) / rx, v = (y - cy) / ry;
  return u * u + v * v < 1;
}

/** eblib.arch: a round-headed opening. A box |x - cx| < half from `base` (exclusive) up to
 *  `spring`, then a semicircle of radius `half` centred on (cx, spring), kept to y < spring + 1. */
export function inArch(x: number, y: number, cx: number, half: number, spring: number, base: number): boolean {
  const dx = x - cx;
  if (Math.abs(dx) < half && y >= spring && y < base) return true;
  const dy = y - spring;
  return Math.sqrt(dx * dx + dy * dy) < half && y < spring + 1;
}

/** eblib.capsule as a signed distance: < 0 inside the tapered capsule from a (radius ra) to b
 *  (radius rb). eblib's mask is capsuleDist(...) < 0. */
export function capsuleDist(x: number, y: number, ax: number, ay: number, bx: number, by: number, ra: number, rb: number): number {
  const dx = bx - ax, dy = by - ay;
  const l2 = dx * dx + dy * dy + 1e-9;
  let h = ((x - ax) * dx + (y - ay) * dy) / l2;
  h = h < 0 ? 0 : h > 1 ? 1 : h;
  const r = ra + (rb - ra) * h;
  const ex = x - ax - dx * h, ey = y - ay - dy * h;
  return Math.sqrt(ex * ex + ey * ey) - r;
}

/** eblib.handwheel with its defaults (rim 2.5, hub 2.5, spoke half-width 1.0): a spoked wheel
 *  seen face on. An odd spoke count draws half-spokes from the hub; an even count draws
 *  spokes / 2 full diameters. */
export function inHandwheel(x: number, y: number, cx: number, cy: number, r: number, spokes: number, rot: number): boolean {
  const RIM = 2.5, HUB = 2.5, SPOKE = 1.0;
  const px = x - cx, py = y - cy;
  const d = Math.sqrt(px * px + py * py);
  if ((d >= r - RIM && d < r) || d < HUB) return true;
  if (!(d < r - RIM / 2)) return false;
  const odd = spokes % 2 === 1;
  const n = odd ? spokes : Math.floor(spokes / 2);
  for (let k = 0; k < n; k++) {
    const a = rot + (2 * Math.PI * k) / spokes;
    const ca = Math.cos(a), sa = Math.sin(a);
    const along = px * ca + py * sa;
    const across = -px * sa + py * ca;
    if (Math.abs(across) < SPOKE && (along > 0 || !odd)) return true;
  }
  return false;
}
