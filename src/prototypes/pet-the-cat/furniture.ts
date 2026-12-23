/**
 * The big things in the room, roughly boxed in, so the camera can keep out of them. Sizes are in
 * centimetres and come from tools/cat/room.py; move something there and it has to move here too.
 */
interface Solid { x: number; z: number; w: number; d: number; from: number; to: number; cos: number; sin: number }

const MARGIN = 9;
const box = (x: number, z: number, w: number, d: number, from: number, to: number, turn = 0): Solid => ({
  x, z, w: w / 2 + MARGIN, d: d / 2 + MARGIN, from: from - MARGIN, to: to + MARGIN, cos: Math.cos((turn * Math.PI) / 180), sin: Math.sin((turn * Math.PI) / 180),
});
const SOLIDS = [
  box(-78, 158, 82, 76, 0, 98, 205), // armchair
  box(-112, -163, 200, 88, 0, 98), // sofa
  box(-178, 150, 78, 74, 0, 176), // cat tree
  box(208, -32, 46, 192, 0, 100), // cabinet, with the record player and the goldfish on it
  box(103, 194, 120, 32, 0, 202), // bookcase
  box(-8, 184, 48, 44, 138, 170), // lampshade
  box(172, -166, 116, 74, 0, 140), // plant
];

/** How far a straight line from (x, y, z) gets before it meets a piece of furniture. */
export function clearance(x: number, y: number, z: number, dx: number, dy: number, dz: number): number {
  let far = Infinity;
  for (const s of SOLIDS) {
    const px = x - s.x, pz = z - s.z, ox = px * s.cos - pz * s.sin, oz = px * s.sin + pz * s.cos;
    const vx = dx * s.cos - dz * s.sin, vz = dx * s.sin + dz * s.cos;
    let a = 0, b = Infinity;
    for (const [o, v, lo, hi] of [[ox, vx, -s.w, s.w], [y, dy, s.from, s.to], [oz, vz, -s.d, s.d]]) {
      if (Math.abs(v) < 1e-9) { if (o < lo || o > hi) b = -1; continue; }
      const p = (lo - o) / v, q = (hi - o) / v;
      a = Math.max(a, Math.min(p, q));
      b = Math.min(b, Math.max(p, q));
    }
    // starting inside one (a cat squeezing past) doesn't count
    if (a > 0 && a < b) far = Math.min(far, a);
  }
  return far;
}

const SPREAD_YAW = 0.34, SPREAD_PITCH = 0.2;
/**
 * How far back the camera can stand from (x, y, z). Nearby directions count too, less and less the
 * further round they are, so an orbiting camera glides in and out past the furniture, never jumps.
 */
export function standoff(x: number, y: number, z: number, yaw: number, pitch: number, want: number): number {
  let room = want;
  for (let i = -5; i <= 5; i++)
    for (let j = -2; j <= 2; j++) {
      const t = Math.min(1, Math.hypot(i / 5, j / 2)), p = pitch + (j / 2) * SPREAD_PITCH, a = yaw + (i / 5) * SPREAD_YAW, c = Math.cos(p);
      const hit = clearance(x, y, z, Math.sin(a) * c, Math.sin(p), Math.cos(a) * c);
      if (hit < room) room = Math.min(room, hit + (want - hit) * t * t * (3 - 2 * t));
    }
  return room;
}
