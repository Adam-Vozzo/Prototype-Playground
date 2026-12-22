import { Vector3 } from 'three';

const turn = Math.PI * 2;
const xAxis = new Vector3(1, 0, 0);

/** Grow a branching, variably thick stroke in space. Each new lobe draws
 * out a neck from its parent. Overlaps fuse when the shape is woven. */
export function growShape(random: () => number) {
  const count = 10 + Math.floor(8 * random());
  const forkRate = random() ** 1.2 * 0.52;
  const spacing = 0.69 + 0.68 * random();
  const depth = 0.14 + random() * 0.73;
  const thickness = 0.171 + 0.163 * random();
  const phase = random() * turn;
  const frequency = 0.49 + 1.05 * random();
  const root = {
    pos: new Vector3(), radius: thickness, angle: random() * turn, vein: false, from: -1,
  };
  const lobes = [root];
  let parent = root;
  let angle = root.angle, bend = (random() - 0.5) * 1.46;
  let pitch = random() * turn;
  for (let i = 1; i < count; ++i) {
    // Fork at an arbitrary old point, including on other branches. Longer
    // uninterrupted runs can close into loops, double back or twist away.
    const fork = i > 2 && random() < forkRate;
    if (fork) {
      parent = lobes[Math.floor(random() * (i - 1))];
      angle = parent.angle + (random() < 0.5 ? -1 : 1) * (0.8 + 1.85 * random());
      bend = (random() - 0.5) * 1.9;
      pitch = random() * turn;
    }
    pitch += 0.34 + random() * 0.7;
    angle += bend + (random() - 0.5) * 0.65;
    const bulge = Math.cos(phase + frequency * i);
    const radius = thickness * (0.79 + 0.4 * bulge + 0.33 * (random() - 0.5));
    const distance = (parent.radius + radius) * (spacing + 0.14 * (random() - 0.5));
    const pos = new Vector3();
    // Deflect a tip that's buried in another fold. Allow partial overlaps
    // so a crowded area can still produce ridges and broad sheets.
    for (let attempt = 0; attempt < 4; ++attempt) {
      pos.set(Math.cos(angle), Math.sin(angle), depth * Math.sin(pitch))
        .normalize().multiplyScalar(distance).add(parent.pos);
      if (attempt === 3 || !lobes.some(p => p !== parent &&
          pos.distanceToSquared(p.pos) < (0.74 * (p.radius + radius)) ** 2)) break;
      angle += 1.7;
    }
    const vein = i === 1 || (random() < (fork ? 0.62 : 0.26) ? !parent.vein : parent.vein);
    parent = { pos, radius, angle, vein, from: lobes.indexOf(parent) };
    lobes.push(parent);
  }

  // Bound the overall reach in the player's hand, keeping enough thickness
  // for the narrowest necks to survive the simulation's coarsest grid.
  const centre = new Vector3();
  let total = 0, extent = 0, volume = 0;
  for (const p of lobes) {
    volume += p.radius ** 3;
    for (const q of lobes) extent = Math.max(extent, p.pos.distanceTo(q.pos) + p.radius + q.radius);
  }
  const scale = Math.min(1.65, 0.49 / Math.max(...lobes.map(p => p.radius)),
    (1.92 + 0.69 * random()) / extent);
  const girth = Math.max(scale, scale ** 0.59, Math.cbrt(0.064 / volume));
  const tilt = -1.22 + 1.42 * random();
  for (const p of lobes) {
    p.pos.multiplyScalar(scale).applyAxisAngle(xAxis, tilt);
    p.radius = Math.max(0.095, p.radius * girth);
    const mass = 0.05 + p.radius * p.radius;
    centre.addScaledVector(p.pos, mass);
    total += mass;
  }
  centre.divideScalar(total);
  for (const p of lobes) p.pos.sub(centre);
  return lobes;
}
