// Creature kit: inverse kinematics (ENGINE.md 2.2; techniques.md 2.4 and 2.5).
// Owner: creature kit (assignment 8). Node-safe, erasable syntax, no allocation per tick.
//
//   twoBone(hx, hy, fx, fy, a, b, side, out)
//     Closed form, one square root and no trigonometry: hip H, foot F, thigh a, shin b.
//     Writes the knee to out[0], out[1] and the foot actually reached to out[2], out[3] when out
//     has room for four (the foot is pulled in when F is out of reach). `side` (+1 or -1) is the
//     bend direction, fixed per leg: the knee goes to perp(u) * side, where u = (F - H) / |F - H|
//     and perp(u) = (-u.y, u.x). In screen space (y down) with the foot below the hip, side +1
//     puts the knee toward -x, so for a body facing +x a forward knee is side -1.
//     The reach is clamped to [|a - b| + e, a + b - e] with e = 0.3 px, so a leg never goes fully
//     straight and pops (techniques.md 2.5 item 19).
//
//   fabrik(pts, n, lens, tx, ty, iters)
//     Aristidou and Lasenby 2011 for limbs of three or more bones: pts are packed x, y for n
//     joints, lens the n - 1 bone lengths; joint 0 is the root and stays put. It starts from the
//     last pose, so 2 or 3 iterations a tick are enough. A target out of reach lays the chain
//     straight at it. `pole()` nudges the inner joints toward a point first, for a bend side.
const E = 0.3;

export function twoBone(hx: number, hy: number, fx: number, fy: number, a: number, b: number, side: 1 | -1, out: Float32Array): void {
  let dx = fx - hx, dy = fy - hy;
  let len = Math.sqrt(dx * dx + dy * dy);
  if (len < 1e-6) { dx = 0; dy = 1; len = 1e-6; }
  const ux = dx / len, uy = dy / len;
  const lo = Math.abs(a - b) + E, hi = a + b - E;
  const d = len < lo ? lo : len > hi ? hi : len;
  const p = (a * a - b * b + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, a * a - p * p));
  out[0] = hx + ux * p - uy * h * side;
  out[1] = hy + uy * p + ux * h * side;
  if (out.length >= 4) { out[2] = hx + ux * d; out[3] = hy + uy * d; }
}

export function fabrik(pts: Float32Array, n: number, lens: Float32Array, tx: number, ty: number, iters: number): void {
  if (n < 2) return;
  const rx = pts[0], ry = pts[1];
  let total = 0;
  for (let i = 0; i < n - 1; i++) total += lens[i];
  const ddx = tx - rx, ddy = ty - ry;
  const dist = Math.sqrt(ddx * ddx + ddy * ddy);
  if (dist >= total) {
    // Out of reach: lay the chain straight at the target.
    const ux = dist > 1e-6 ? ddx / dist : 0, uy = dist > 1e-6 ? ddy / dist : 1;
    let s = 0;
    for (let i = 1; i < n; i++) { s += lens[i - 1]; pts[i * 2] = rx + ux * s; pts[i * 2 + 1] = ry + uy * s; }
    return;
  }
  for (let it = 0; it < iters; it++) {
    // Backward: tip on the target, walk to the root restoring lengths.
    pts[(n - 1) * 2] = tx; pts[(n - 1) * 2 + 1] = ty;
    for (let i = n - 2; i >= 0; i--) place(pts, i, i + 1, lens[i]);
    // Forward: root back in place, walk out to the tip.
    pts[0] = rx; pts[1] = ry;
    for (let i = 1; i < n; i++) place(pts, i, i - 1, lens[i - 1]);
    const ex = pts[(n - 1) * 2] - tx, ey = pts[(n - 1) * 2 + 1] - ty;
    if (ex * ex + ey * ey < 0.01) break;
  }
}

/** Put joint i on the line from joint j through its present spot, at distance len from j. */
function place(pts: Float32Array, i: number, j: number, len: number): void {
  const jx = pts[j * 2], jy = pts[j * 2 + 1];
  let dx = pts[i * 2] - jx, dy = pts[i * 2 + 1] - jy;
  let d = Math.sqrt(dx * dx + dy * dy);
  if (d < 1e-6) { dx = 0; dy = 1; d = 1; }
  pts[i * 2] = jx + (dx / d) * len;
  pts[i * 2 + 1] = jy + (dy / d) * len;
}

/** Bend-side preference for fabrik: move every inner joint a share k (0..1) of the way toward a
 *  pole point before the sweeps (techniques.md 2.4 item 16). */
export function pole(pts: Float32Array, n: number, px: number, py: number, k: number): void {
  for (let i = 1; i < n - 1; i++) {
    pts[i * 2] += (px - pts[i * 2]) * k;
    pts[i * 2 + 1] += (py - pts[i * 2 + 1]) * k;
  }
}
