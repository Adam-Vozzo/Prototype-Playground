import { Sphere, Vector3 } from 'three';
import type { Ray } from 'three';
import { AIM_LIMIT, floorHeight } from './game.ts';
import type { Particle } from './game';

const lip = floorHeight(AIM_LIMIT);

/** Solve for the end of the free-flight arc on the empty dish. A pile in
 * the way may intercept the throw, but it never changes where we aim. */
export function aimAtDish(ray: Ray, radius: number, aim: Vector3) {
  const { origin, direction } = ray;
  // Project onto the rim first, keeping the direction well-defined even
  // when looking along the horizon. Only the physical throw is bounded.
  const down = Math.max(0, -direction.y);
  const drop = origin.y - radius - lip;
  aim.copy(origin).multiplyScalar(down).addScaledVector(direction, drop);
  aim.y = 0;
  if (aim.length() >= AIM_LIMIT * down) return aim.setLength(AIM_LIMIT);

  // The landing centre is one shot radius above the concave floor.
  // Bisect its height between the bottom and rim to sub-pixel precision.
  let low = radius, high = radius + lip;
  for (let i = 0; i < 17; i++) {
    const h = (low + high) * 0.5;
    ray.at((origin.y - h) / down, aim);
    if (h > floorHeight(Math.hypot(aim.x, aim.z)) + radius) high = h;
    else low = h;
  }
  aim.y = 0;
  return aim.clampLength(0, AIM_LIMIT);
}

const contact = new Vector3(), ball = new Sphere();

/** Hit testing is only for choosing the handle of a pull. */
export function pickFold(ray: Ray, particles: readonly Particle[]) {
  let nearest = Infinity, picked: Particle | undefined;
  for (const p of particles) {
    ball.center.copy(p.pos);
    ball.radius = p.radius * 1.08;
    if (!ray.intersectSphere(ball, contact)) continue;
    const d = contact.distanceToSquared(ray.origin);
    if (d >= nearest) continue;
    nearest = d;
    picked = p;
  }
  return picked;
}
