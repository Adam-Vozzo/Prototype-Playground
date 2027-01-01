import * as T from 'three';
import type { Drive } from '../drive.ts';
import { HALF, mod, randomStream, route, smooth } from '../route.ts';
import { RAIN, type Batch } from './batch.ts';
import { openAir } from './cover.ts';

// The road builder supplies (offset, height, station) for its structural
// triangles. Cache full-width decks once, independently of chunk visibility.
// Tunnels use the route definition even if their roof is split at the median.
function shelter(scene: T.Scene) {
  const mask = new Uint8Array(route.length);
  for (let i = 0; i < mask.length; i++) {
    if (route.tunnel(i-1) || route.tunnel(i+1)) mask[i] = 1;
  }
  scene.traverse(node => {
    if (!(node instanceof T.Mesh)) return;
    const street = node.geometry.getAttribute('street'), index = node.geometry.index;
    if (!street || !index) return;
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i), b = index.getX(i+1), c = index.getX(i+2);
      if (street.getY(a) < 4 || street.getY(b) < 4 || street.getY(c) < 4) continue;
      const xa = street.getX(a), xb = street.getX(b), xc = street.getX(c);
      if (Math.min(xa,xb,xc) > -4 || Math.max(xa,xb,xc) < 4) continue;
      const s = street.getZ(a), t = street.getZ(b), u = street.getZ(c);
      const end = Math.ceil(Math.max(s,t,u));
      for (let j = Math.floor(Math.min(s,t,u)); j < end; j++) mask[mod(j, route.length)] = 1;
    }
  });
  return mask;
}

export const maxRain = 960;

// Five consecutive eight-metre slices cover a 27 m visible interval
// even when the first and last are only partially in the field of view.
const slices = 5, span = 8, perSlice = maxRain / slices, height = 8.1;

export function createRain(scene: T.Scene, batch: Batch, course: Drive['road'], network: boolean) {
  let roofs: Uint8Array | undefined;
  function covered(s: number) {
    if (network || course !== route) return course.tunnel(s);
    roofs ??= shelter(scene);
    return !!roofs[Math.floor(mod(s, route.length))];
  }
  function amountAt(s: number, wet: number) {
    if (wet <= .85 || covered(s)) return 0;
    if (network) return smooth((wet - .85) / .15) * openAir(course.enclosure(s));
    let shade = 0;
    for (let i = -2; i <= 2; i++) if (covered(s + i)) shade += 3 - Math.abs(i);
    return smooth((wet - .85) / .15) * (1 - shade / 9);
  }

  const cells = Array.from({length: slices}, () => ({
    index: NaN,
    drops: Array.from({length: perSlice}, () => ({
      s: 0, base: new T.Vector3(), right: new T.Vector3(), up: new T.Vector3(),
      phase: 0, strip: 0, fall: 0, wind: 0, seed: 0, air: 0,
    })),
  }));
  const point = new T.Vector3(), velocity = new T.Vector3();
  const up = new T.Vector3(0, 1, 0);

  // Index by road distance, fall by simulation time. Reversing, a rewind
  // or a quality change finds the same drops. Recycling only at the far
  // edge avoids sprinkling new paths into the middle of a close pass.
  function draw(d: Drive, cameraS: number, backwards: boolean, wet: number, quality: number, reset: boolean) {
    if (network) course = d.road;
    if (reset) for (const cell of cells) cell.index = NaN;
    if (wet <= .85) return;
    const lo = cameraS + (backwards ? -28 : 1), hi = lo + 27;
    if (course.tunnel(lo) && course.tunnel(hi)) return;
    const amount = smooth((wet - .85) / .15);
    const count = Math.floor(perSlice * (.25 + .75 * amount) * (quality === 0 ? .54 : 1));
    for (let k = Math.floor(lo / span); k <= Math.floor(hi / span); k++) {
      const cell = cells[mod(k, slices)];
      if (cell.index !== k) {
        cell.index = k;
        const random = randomStream(15291 ^ Math.imul(k, 0x9e3779b1));
        for (const drop of cell.drops) {
          drop.s = (k + random()) * span;
          drop.phase = random() * height;
          drop.strip = random();
          drop.fall = 4.2 + 3.3 * random();
          drop.wind = .34 + .68 * random();
          drop.seed = random();
          drop.air = covered(drop.s) ? 0 : network ? openAir(course.enclosure(drop.s)) : 1;
          course.at(drop.s, 0, 0, drop.base);
          course.tangent(drop.s, velocity);
          drop.right.crossVectors(velocity, up).normalize();
          // Use the same sloped cross-section as the portal mesh.
          drop.up.crossVectors(drop.right, velocity);
        }
      }
      for (let i = 0; i < count; i++) {
        const drop = cell.drops[i];
        if (!drop.air || drop.s < lo || drop.s > hi) continue;
        const fall = drop.phase + d.clock * drop.fall;
        const cycle = Math.floor(fall / height);
        const h = height - (fall - cycle * height);
        // At cloud height a new path starts in a different lateral strip.
        // Leave room for spray and headlamp light on the paired road.
        const u = mod(drop.strip + cycle * (.39 + .23 * drop.seed), 1);
        const across = network ? (u < .77 ? u * 16 - 6.16 : (u - .77) * 43 + 6.16) : (u * 2 - 1) * (HALF + 1.5);
        const x = across + drop.wind * ((height - h) / drop.fall - .67);
        if (h < 1.52 && Math.abs(drop.s - d.s) < 2.4 && Math.abs(x - d.x) < 1.12) continue;
        point.copy(drop.base).addScaledVector(drop.right, x).addScaledVector(drop.up, h);
        velocity.copy(drop.right).multiplyScalar(drop.wind).addScaledVector(drop.up, -drop.fall);
        const energy = (.072 + .40 * drop.seed ** 3) * amount * drop.air * smooth(h * 4) * smooth(height - h);
        batch.add(RAIN, point, velocity, .0024, energy, drop.seed);
      }
    }
  }
  return Object.assign(draw, {amountAt});
}
