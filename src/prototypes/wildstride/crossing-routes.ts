import * as T from 'three';
import {
  Forge,
  knot,
  group,
  lantern,
  pendant,
  oak,
  pitch,
  endgrain,
  bronze,
  brass,
  iron,
  cord,
} from './crossing-craft';
import type { Point } from './mesh';
import { footropeRail } from './footrope';
import type { Valley } from './roam';
import type { Route } from './echo';
import { shipment } from './procession';

type Freight = { route: Route; z?: number };

const { PI, sin, cos, abs, min, max } = Math;
const { smoothstep, clamp } = T.MathUtils;

function bind(b: Forge, x: number, y: number, z: number, r: number) {
  for (let i = 0; i < 4; i++)
    b.beam([x, y + 0.066 * i, z], [x, y + 0.066 * i + 0.058, z], r, r, i === 2 ? 0xb58445 : 0xd1a364, 8);
}

function footrope(parent: T.Group, map: T.Texture) {
  const root = group(parent, 2, 1.5, 21),
    spun = new Forge(),
    tread = new Forge(),
    lit = new Forge();
  for (const end of [0, -18]) {
    const k = end ? -1 : 1,
      b = new Forge();
    b.box(0, -0.137, end, 2.924, 0.321, 0.582, pitch);
    for (const d of [1, -1]) {
      const x = d * 1.081;
      b.beam([x, -0.724, end], [x, 1.804, end], 0.196, 0.148, oak, 8);
      b.beam([x, 1.809, end], [x, 1.859, end], 0.152, 0.139, endgrain, 8);
      b.beam([x, 0.98, end], [x * 1.794, -0.213, end + k * 0.932], 0.083, 0.104, pitch);
      b.box(x, -0.047, end, 0.458, 0.589, 0.446, iron);
      bind(b, x, 1.025, end, 0.189);
      b.hoop(x, 1.496, end + 0.163 * k, 0.098, 0.029, brass, 9);
      lantern(b, lit, x, 2.061, end, 1);
    }
    b.beam([1.391, -0.24, end], [1.391, 1.024, end], 0.14, 0.13, oak, 7);
    b.beam([1.91, -0.24, end], [1.91, 1.024, end], 0.14, 0.13, oak, 7);
    b.beam([1.21, 0.74, end], [2.166, 0.74, end], 0.203, 0.204, iron, 9);
    for (let i = 0; i < 6; i++)
      b.beam([1.414 + 0.081 * i, 0.74, end], [1.49 + 0.081 * i, 0.74, end], 0.281, 0.283, cord, 9);
    knot(root, b.mesh(map)).userData.place = end ? 'north' : 'post';
  }
  // Two thick bridles carry the foot loops. The much thinner blue running
  // line is at the height of the player's hook. There are no solid planks.
  for (const side of [-1, 1]) {
    const x = 0.285 * side;
    tread.beam([x, -0.073, 0], [x, -0.073, -18], 0.082, 0.082, 0xc89051, 8);
    for (let i = 0; i < 18; i++) {
      const p = (n: number): Point => {
        const { width, height } = footropeRail(n);
        return [side * width, height, -n];
      };
      const lower: Point = [x, -0.044, -i];
      spun.beam(p(i), p(i + 1), 0.049, 0.049, cord, 7);
      spun.beam(p(i), lower, 0.029, 0.029, 0xce9851, 5);
      if (i % 3 === 2) spun.beam(p(i), [x, -0.04, -i - 1], 0.024, 0.024, 0xb07849, 5);
    }
  }
  for (let i = 0; i < 50; i++) {
    const z = -0.18 - 0.36 * i;
    tread.beam([-0.42, -0.053, z], [0.42, -0.053, z], 0.062, 0.062, i % 4 ? 0xad713c : cord, 6);
  }
  knot(root, lit.finish(true));
  const span = group(root);
  span.userData.place = 'north';
  knot(span, tread.mesh(map)).userData.noCutaway = true;
  knot(span, spun.mesh(map));
  return span;
}

// Braced shear legs carry twin running cables. The sheaves and the crank
// turn with distance travelled so they also stop dead when the deck stops.
function cableLift(parent: T.Group, map: T.Texture) {
  const root = group(parent, 32, 1.5, 0),
    b = new Forge(),
    light = new Forge(),
    cables = new Forge(),
    banners = new Forge();
  const carriage = group(root, 0, 0, 19.5),
    cart = new Forge(),
    deck = new Forge(),
    lanterns = new Forge();
  root.userData.place = 'cradle';
  carriage.userData.landing = 'finalLift';
  carriage.userData.place = 'cradle';
  const south = b,
    north = new Forge();
  for (const k of [1, -1]) {
    const b = k === 1 ? south : north;
    const z = 12 + k * 9.74;
    for (let i = 0; i < 7; i++)
      b.box(0, -0.121, z + k * (i * 0.288 - 0.606), 4.322, 0.286, 0.28, i % 2 ? 0x79462f : 0x946242);
    for (const d of [-1, 1]) {
      const x = d * 2.462;
      b.box(x, 0.038, z, 0.916, 1.501, 1.044, 0x5d5350);
      b.box(x, 0.721, z, 0.95, 0.216, 1.079, 0x8b7a6e);
      b.rail([x, 0.739, z], [x * 0.843, 5.982, z], 0.412, 0.467, oak);
      b.rail([x * 1.026, -0.224, z + 2.521 * k], [x * 0.867, 4.478, z], 0.251, 0.207, pitch);
      b.rail([x * 1.494, -0.091, z + 0.19 * k], [x * 0.924, 3.391, z], 0.309, 0.253, pitch);
      b.rail([x * 0.897, 2.968, z], [x * 0.396, 4.781, z], 0.211, 0.241, oak);
      b.beam([x * 0.967, 1.148, z], [x * 0.967, 1.457, z], 0.329, 0.31, iron, 8);
      bind(b, x * 0.887, 4.587, z, 0.346);
      b.beam([x * 0.838, 5.77, z], [x * 0.838, 6.318, z], 0.331, 0.058, bronze, 6);
      b.rail([x * 0.94, 3.449, z], [x * 1.331, 3.495, z], 0.157, 0.167, pitch);
      b.beam([x * 1.287, 3.482, z], [x * 1.287, 3.143, z], 0.037, 0.037, iron);
      lantern(b, light, x * 1.287, 2.796, z, 1.293);
      b.beam([d * 1.323, 4.8, z], [d * 1.323, 4.8, z + k * 1.013], 0.207, 0.209, iron, 10);
      b.beam([d * 1.323, 4.8, z + k * 1.009], [d * 1.323, 4.8, z + k * 1.136], 0.307, 0.31, bronze, 10);
      b.rail([d * 2.818, 5.489, z], [0, 6.496, z], 0.394, 0.233, pitch);
      b.rail([d * 2.776, 5.653, z], [0, 6.639, z], 0.29, 0.12, endgrain);
      b.rail([d * 1.696, 5.211, z], [0, 6.286, z], 0.199, 0.197, oak);
    }
    b.box(0, 4.856, z, 5.926, 0.41, 0.446, pitch);
    b.box(0, 5.181, z, 6.133, 0.192, 0.568, endgrain);
    b.rail([0, 4.911, z], [0, 6.654, z], 0.154, 0.228, oak);
    b.hoop(0, 5.644, z + 0.235 * k, 0.391, 0.069, bronze);
    b.beam([0, 5.644, z + 0.23 * k], [0, 5.644, z + 0.3 * k], 0.132, 0.136, brass, 10);
  }
  for (let i = 0; i < 10; i++)
    deck.box(0, -0.078, -1.35 + i * 0.3, 3.589, 0.156, 0.288, i % 2 ? endgrain : 0xa06d45);
  for (const side of [-1, 1]) {
    const x = side * 1.737;
    cables.beam([side * 1.323, 4.694, 1.379], [side * 1.323, 4.694, 22.621], 0.063, 0.063, iron, 8);
    cables.beam([side * 1.323, 4.494, 2.286], [side * 1.323, 4.494, 21.712], 0.034, 0.034, cord, 7);
    const z = 12 + 9.743 * side;
    for (const d of [1, -1]) pendant(banners, d * 2.172, 4.639, z + 0.29 * side, 1.377, 1.22);
    deck.box(x, -0.198, 0, 0.211, 0.345, 3.143, pitch);
    cart.box(x, 0.593, 0, 0.121, 0.112, 2.88, oak);
    cart.beam([x, 0.296, -1.36], [x, 0.296, 1.36], 0.018, 0.027, cord);
    for (const k of [-1, 1]) {
      cart.box(x, 0.291, k * 1.408, 0.168, 0.844, 0.187, oak);
      cart.beam([x, -0.144, k * 1.418], [side * 1.323, 4.443, 0.404 * k], 0.051, 0.049, 0x794926, 7);
      cart.beam([x, 0.699, k * 1.402], [x, 0.792, k * 1.402], 0.107, 0.112, bronze, 7);
    }
    cart.box(1.323 * side, 4.477, 0, 0.199, 0.198, 1.141, oak);
    cart.box(1.323 * side, 4.611, 0, 0.111, 0.315, 0.767, iron);
    cart.rail([1.323 * side, 4.371, 0], [0, 3.988, 0], 0.201, 0.138, oak);
    lantern(cart, lanterns, x, 0.982, 1.392, 0.922);
  }
  const drum = new Forge();
  for (const d of [-1, 1]) {
    const x = d * 1.323;
    drum.beam([x - 0.127, 0, 0], [x + 0.127, 0, 0], 0.247, 0.247, iron, 14);
    drum.beam([x + 0.128 * d, 0, 0], [x + 0.183 * d, 0, 0], 0.192, 0.192, bronze, 14);
    for (let i = 0; i < 4; i++) {
      const p: Point = [x + 0.193 * d, 0.17 * sin((i * PI) / 2), 0.17 * cos((i * PI) / 2)];
      drum.beam([x + 0.193 * d, 0, 0], p, 0.017, 0.021, brass, 5);
    }
  }
  // A locked runner points down into the gorge until the winch is repaired.
  const roll = knot(carriage, drum.mesh(map), 0, 4.95, 0);
  knot(carriage, cart.mesh(map));
  knot(carriage, deck.mesh(map)).userData.noCutaway = true;
  const runningLights = knot(carriage, lanterns.finish(true));
  const safety = new Forge();
  for (const d of [-1, 1]) safety.beam([1.323 * d, 0, 0], [1.323 * d, 0, 1], 0.057, 0.057, 0x936034, 7);
  const ties = knot(root, safety.mesh(map), 0, 4.8, 21.74);
  const line = knot(root, cables.mesh(map));
  const flags = knot(root, banners.mesh(map));
  const spool = new Forge();
  const y = 1.227;
  for (const d of [-1, 1]) {
    const x = 3.625 + 0.516 * d;
    b.box(x, 0.574, 22.619, 0.177, 1.624, 0.277, pitch);
    spool.beam([d * 0.469, 0, 0], [d * 0.566, 0, 0], 0.492, 0.489, iron, 14);
  }
  for (let i = 0; i < 12; i++)
    spool.beam([i * 0.078 - 0.46, 0, 0], [i * 0.078 - 0.387, 0, 0], 0.35, 0.354, i % 4 ? cord : bronze, 10);
  spool.beam([-0.64, 0, 0], [0.72, 0, 0], 0.097, 0.112, pitch);
  spool.beam([0.674, 0, 0], [0.674, 0.33, 0.02], 0.063, 0.059, bronze);
  spool.beam([0.673, 0.319, 0.02], [0.98, 0.319, 0.02], 0.038, 0.039, oak);
  knot(root, b.mesh(map));
  knot(root, light.finish(true));
  knot(root, north.mesh(map)).userData.place = 'finalLift';
  const wheel = knot(root, spool.mesh(map), 3.625, y, 22.619);
  const baskets = shipment(carriage, false);
  return (progress: number, z: number, loaded: boolean) => {
    baskets.visible = loaded;
    flags.visible = progress > 0.002;
    flags.scale.y = 0.001 + 0.999 * progress;
    flags.position.y = 4.639 * (1 - flags.scale.y);
    line.visible = progress > 0;
    line.scale.z = 0.001 + 0.999 * progress;
    line.position.z = 22.62 * (1 - line.scale.z);
    carriage.position.z = z - 1.944 * (1 - progress);
    carriage.position.y = -0.95 * (1 - progress);
    carriage.rotation.x = 0.341 * (1 - progress);
    ties.visible = progress < 1;
    if (ties.visible) {
      const dz = carriage.position.z + 4.95 * sin(carriage.rotation.x) - 21.74,
        dy = carriage.position.y + 4.95 * cos(carriage.rotation.x) - 4.8;
      ties.rotation.x = -Math.atan2(dy, dz);
      ties.scale.z = Math.hypot(dy, dz);
    }
    runningLights.visible = progress > 0.95;
    wheel.rotation.x = (z - 19.5) * 2.84 + progress * PI * 4;
    roll.rotation.x = -(z - 19.5) * 4;
  };
}

function slipway(parent: T.Group, map: T.Texture) {
  const root = group(parent, -32, -3.99, 0),
    light = new Forge(),
    guide = new Forge();
  root.userData.place = 'keel';
  // Upper face follows the same 1:2.35 slope as the walkable height field.
  for (const k of [1, -1]) {
    const b = new Forge(),
      z = 12 + k * 7,
      toZ = (t: number) => z + k * t;
    for (let i = 0; i < 36; i++) {
      const lo = (i * 13) / 36,
        hi = ((i + 0.947) * 13) / 36;
      b.rail(
        [0, lo * 0.425 - 0.092, toZ(lo)],
        [0, hi * 0.425 - 0.092, toZ(hi)],
        3.394,
        0.167,
        i % 5 ? (i % 2 ? 0x905a38 : 0x805235) : 0xa26440,
      );
    }
    for (const d of [1, -1]) {
      const x = 1.697 * d;
      b.rail([x, -0.158, z], [x, 5.371, toZ(13)], 0.211, 0.41, pitch);
      for (let i = 0; i <= 5; i++) {
        const u = i * 2.6,
          v = u * 0.425;
        b.beam([x, v - 1.77, toZ(u)], [x, v + 1.253, toZ(u)], 0.126, 0.108, oak, 7);
        b.beam([x, v + 1.244, toZ(u)], [x, v + 1.28, toZ(u)], 0.11, 0.112, endgrain, 7);
        bind(b, x, v + 0.816, toZ(u), 0.137);
        if (i === 5 || !i) lantern(b, light, x, v + 1.565, toZ(u), 1.087);
        if (i < 5) {
          const mid: Point = [x, v + 1.286, toZ(u + 1.3)];
          b.beam([x, v + 0.928, toZ(u)], mid, 0.042, 0.042, cord);
          b.beam(mid, [x, v + 2.034, toZ(u + 2.6)], 0.042, 0.042, cord);
        }
      }
      b.beam([x, -0.217, z], [x * 1.378, -0.252, z], 0.103, 0.106, pitch);
      b.beam([x * 1.311, -1.768, z], [x * 1.311, 0.924, z], 0.137, 0.139, pitch);
      bind(b, x * 1.311, 0.603, z, 0.177);
    }
    knot(root, b.mesh(map)).userData.place = k === 1 ? 'keel' : 'finalFerry';
  }
  for (const d of [-1, 1])
    guide.beam([d * 2.221, 0.717, 5], [d * 2.221, 0.717, 19], 0.046, 0.046, 0xe1b97d, 7);
  knot(root, light.finish(true));
  const cable = knot(root, guide.mesh(map));
  const punt = group(root, 0, 0, 17.5),
    hull = new Forge(),
    deck = new Forge(),
    lamps = new Forge();
  punt.userData.place = 'keel';
  punt.userData.landing = 'finalFerry';
  // Clinker strakes flare at the gunwale, with a flat loading ramp at
  // either end. The return rope passes through both guide fairleads.
  const ring = (w: number, d: number, y: number): Point[] => [
    [-w * 0.733, y, d],
    [w * 0.733, y, d],
    [w, y, d * 0.693],
    [w, y, -d * 0.693],
    [w * 0.733, y, -d],
    [-w * 0.733, y, -d],
    [-w, y, -d * 0.693],
    [-w, y, d * 0.693],
  ];
  for (let i = 0; i < 6; i++) {
    const w = 1.521 + i * 0.077,
      d = 1.328 + 0.026 * i;
    deck.join(
      ring(w, d, -0.751 + i * 0.131),
      ring(w + 0.098, d + 0.039, -0.602 + i * 0.131),
      i === 5 ? 0x96422a : i % 2 ? 0x744329 : 0x583527,
    );
  }
  for (let i = 0; i < 12; i++) {
    const z = -1.375 + i * 0.25;
    deck.box(0, -0.073, z, 3.737 - max(0, abs(z) - 1) * 1.974, 0.146, 0.24, i % 2 ? 0xa16944 : 0x955b32);
  }
  for (const d of [-1, 1]) {
    const x = d * 1.744;
    for (const k of [-1, 1]) {
      hull.rail([x, -0.064, k * 1.099], [x, 0.627, k * 1.237], 0.13, 0.17, pitch);
      hull.beam([x, -0.017, k * 0.788], [d * 2.222, 0.679, k * 0.78], 0.055, 0.052, oak, 7);
      hull.hoop(d * 2.222, 0.731, k * 0.78, 0.079, 0.026, bronze, 9);
      hull.rail([x, 0.236, k * 0.91], [x, -0.09, k * 0.46], 0.107, 0.091, oak);
    }
    hull.rail([x, 0.505, -1.311], [x, 0.505, 1.311], 0.16, 0.113, oak);
    hull.beam([x, 0.262, -1.126], [x, 0.262, 1.126], 0.024, 0.023, cord, 6);
    hull.beam([x, 0.202, -1.267], [x, 1.607, -1.267], 0.081, 0.059, pitch, 7);
    lantern(hull, lamps, x, 1.887, -1.267, 1.188);
    hull.beam([x, 0.044, -1.132], [x, 0.043, 1.139], 0.089, 0.088, endgrain, 8);
  }
  knot(punt, hull.mesh(map));
  const runningLights = knot(punt, lamps.finish(true));
  knot(punt, deck.mesh(map)).userData.noCutaway = true;
  const surge = new Forge();
  for (let i = 0; i < 15; i++) {
    const x = i % 2 ? -1 : 1;
    surge.oval(
      x * (1.604 + 0.394 * sin(i * 2.476)),
      0,
      sin(i * 0.753) * 1.317,
      0.251,
      0.037,
      0.326,
      i % 3 ? 0xb7d3bd : 0x78a9a7,
      5,
    );
  }
  const foam = knot(punt, surge.mesh(), 0, -0.592, 0);
  foam.userData.noShadow = true;
  const shutters = shipment(punt, true);
  return (progress: number, z: number, t: number, loaded: boolean) => {
    shutters.visible = loaded;
    runningLights.visible = progress > 0.95;
    cable.visible = progress > 0;
    punt.position.z = z;
    punt.position.y = (progress - 1) * 0.418 + 0.025 * sin(t * 1.714);
    punt.rotation.z = 0.011 * sin(t * 0.937) + 0.18 * (1 - progress);
    foam.visible = progress > 0.995;
    foam.scale.x = 1 + 0.112 * sin(t * 1.872);
  };
}

export function crossings(parent: T.Group, map: T.Texture, v: Valley) {
  const lift = cableLift(parent, map),
    ferry = slipway(parent, map),
    line = footrope(parent, map);
  const o = v.s.opening!;
  let last = v.s.time,
    attached = o.tasks.includes('post') ? 1 : 0;
  const built = (route: Route) => o.built && (o.choice === route || o.tasks.includes('spare'));
  function mechanism(route: Route) {
    const west = route === 'ferry',
      x = west ? -32 : 32,
      far = west ? 6.5 : 4.5,
      near = 24 - far;
    let raised = built(route) ? 1 : 0;
    let z = o.convoy === 1 && built(route) ? clamp(v.s.z, far, near) : near;
    return (dt: number, ride: number, freight?: Freight) => {
      const { s } = v;
      raised = built(route) ? min(1, raised + dt * 0.625) : 0;
      if (o.choice === route && o.convoy < 1) z = ride;
      else if (freight?.route === route && freight.z !== undefined) z = freight.z;
      else if (built(route) && (abs(s.x - x) < 12 || !o.tasks.includes('landing'))) {
        // Each deck responds only on its own approach. A ranger on board
        // always has priority on the full range of the suspended span.
        const distance = clamp(s.z, far, near) - z;
        z +=
          abs(s.x - x) < 1.3 && s.z >= far && s.z <= near ? distance : clamp(distance, -3.16 * dt, 3.16 * dt);
      }
      return { progress: smoothstep(raised, 0, 1), z };
    };
  }
  const east = mechanism('lift'),
    west = mechanism('ferry');
  return (time: number, reduced: boolean, ride: number, freight?: Freight) => {
    const { s } = v,
      o = s.opening!;
    const dt = reduced ? 12 : max(0, s.time - last);
    last = s.time;
    attached = o.tasks.includes('post') ? min(1, attached + dt * 1.4) : 0;
    line.visible = attached > 0;
    line.scale.z = max(0.001, smoothstep(attached, 0, 1));
    const a = east(dt, ride, freight),
      b = west(dt, ride, freight);
    lift(a.progress, a.z, freight?.route === 'lift');
    ferry(b.progress, b.z, time, freight?.route === 'ferry');
  };
}
