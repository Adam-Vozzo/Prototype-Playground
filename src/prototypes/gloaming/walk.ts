import * as T from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { type Resident } from '../characters/landing';
import { halo, lamps } from './paint';
import { acting, type ActingCue } from './acting';
type Point = [number, number];
const pt = ([x, y]: Point) => new T.Vector2(x, y);

type Route = { title: string; size: number; radius: number; steps: Point[] };
// The first two points set the opening composition. Visits and direction
// changes happen at destinations, never at intermediate pathfinding corners.
export const routes: Record<Resident, Route> = {
  Vey: {
    title: 'Dead-letter clerk',
    size: 0.49,
    radius: 0.58,
    steps: [
      [-2.82, 2.05],
      [2.58, 4.65],
      [9, 3.1],
      [16.45, 4.77],
      [17.67, -4.83],
      [10, -5.54],
      [5, -4.8],
      [0.25, -1.65],
      [-4.5, -5.46],
      [-9.85, -4.32],
      [-7, 1.68],
    ],
  },
  Marrow: {
    title: 'Keeper of the bell',
    size: 0.425,
    radius: 1.13,
    steps: [
      [1.65, -2.2],
      [0.91, 3.62],
      [-4, 6.34],
      [-9.9, 4.7],
      [-10.7, -2],
      [-7.46, -4.2],
      [-6.9, -0.7],
      [-4.81, 2.77],
      [1.4, 1.7],
    ],
  },
  Rook: {
    title: 'Breakwater warden',
    size: 0.49,
    radius: 0.76,
    steps: [
      [2.35, 5.87],
      [-6.8, 6.46],
      [-10.27, 3.38],
      [-10.83, -3.28],
      [-6, -5.35],
      [0.82, -5.42],
      [5, -5.18],
      [6.11, -0.45],
      [12, 5.7],
      [18, 5.4],
      [17.88, -2.26],
      [15, -5.45],
      [6.05, -5.1],
      [5.27, 4.32],
    ],
  },
  Sable: {
    title: 'Velvet siren',
    size: 0.48,
    radius: 0.56,
    steps: [
      [-6.5, -0.26],
      [-5.9, 4],
      [0.28, 5.53],
      [6.85, 1.15],
      [11.73, 3.07],
      [17.6, 4.42],
      [17.87, -2.52],
      [13.86, -5.53],
      [7, -4.4],
      [6.29, 4.92],
      [-0.17, 2.72],
      [-6.5, 1.16],
    ],
  },
  Wick: {
    title: 'Lamplighter',
    size: 0.47,
    radius: 0.57,
    steps: [
      [14.3, 3.22],
      [7.13, 4.8],
      [1.9, 2.3],
      [1.45, -3.89],
      [6.34, -4.25],
      [7.07, 0.45],
      [9.52, 3.58],
      [15.73, 5.48],
      [17.91, -2.69],
      [14.86, -5.49],
      [7.32, -5.14],
      [5.45, 1.9],
    ],
  },
  Brine: {
    title: 'Fishmonger',
    size: 0.51,
    radius: 0.77,
    steps: [
      [-8.09, 4.47],
      [-4.43, 5.07],
      [1.79, 3.96],
      [5.72, 1.21],
      [5.32, -4.18],
      [-0.69, -5.21],
      [-5.16, -5.49],
      [-9.92, -3.8],
      [-10.69, 2.5],
    ],
  },
  Mirren: {
    title: 'Milliner',
    size: 0.485,
    radius: 0.74,
    steps: [
      [7.31, -1.1],
      [6.09, 3.68],
      [10.21, 5.25],
      [17.14, 3.5],
      [17.36, -3.19],
      [11, -5.33],
      [4.31, -4.59],
      [1.55, 2.53],
      [-4.55, 3.39],
      [-7.28, -0.74],
      [-5.59, -5.18],
      [1.39, -5.25],
    ],
  },
};
const obstacles = [
  [-3, -1.7, 2.23],
  [12, -1.7, 3.48],
  ...lamps.map(([x, z]) => [x, z, 0.42]),
  [-9, 2.69, 0.5],
  [16, 1.4, 0.49],
];
const clamp = T.MathUtils.clamp;
export const check = (p: T.Vector2, r: number) =>
  p.x >= -11.38 &&
  p.x <= 18.46 &&
  p.y >= (p.x > 7.55 ? -6.42 : -5.7) &&
  p.y <= 6.86 &&
  obstacles.every(([x, y, s]) => (p.x - x) ** 2 + (p.y - y) ** 2 >= (s + r) ** 2);
function nearest(p: T.Vector2, r: number) {
  const q = p.clone();
  for (let i = 0; i < 5; i++) {
    q.set(clamp(q.x, -11.35, 18.45), clamp(q.y, q.x > 7.55 ? -6.4 : -5.67, 6.83));
    for (const [x, y, s] of obstacles) {
      const a = new T.Vector2(x, y);
      if (q.distanceTo(a) < s + r + 0.016) {
        if (q.equals(a)) q.x += 0.01;
        q.sub(a)
          .setLength(s + r + 0.017)
          .add(a);
      }
    }
  }
  return q;
}
export function clear(a: T.Vector2, b: T.Vector2, r: number) {
  const x = b.x - a.x,
    y = b.y - a.y;
  return obstacles.every(([u, v, s]) => {
    const t = clamp(((u - a.x) * x + (v - a.y) * y) / (x * x + y * y || 1), 0, 1);
    return (a.x + x * t - u) ** 2 + (a.y + y * t - v) ** 2 >= (s + r) ** 2;
  });
}
// A visibility graph around the fountain, lawn, planters and lamp bases.
// Also handles destinations picked by the user on the far side of town.
function findPath(a: T.Vector2, b: T.Vector2, r: number) {
  let end = nearest(b, r);
  if (!check(end, r)) {
    let best = Infinity;
    for (let i = 0; i < 24; i++) {
      const t = (i * Math.PI) / 12;
      const trial = nearest(end.clone().add(new T.Vector2(Math.cos(t), Math.sin(t))), r);
      if (check(trial, r) && trial.distanceTo(b) < best) {
        end = trial;
        best = trial.distanceTo(b);
      }
    }
  }
  if (clear(a, end, r)) return [end];
  const nodes = [a, end];
  for (const [x, z, s] of obstacles) {
    const n = s > 1 ? 20 : 9;
    for (let i = 0; i < n; i++) {
      const t = (i * 2 * Math.PI) / n,
        d = (r + s) / Math.cos(Math.PI / n) + 0.04;
      const p = new T.Vector2(x + d * Math.cos(t), z + d * Math.sin(t));
      if (check(p, r)) nodes.push(p);
    }
  }
  const dist = nodes.map(() => Infinity),
    prev = nodes.map(() => -1),
    seen = new Set<number>();
  dist[0] = 0;
  while (seen.size < nodes.length) {
    let u = -1,
      cost = Infinity;
    for (let i = 0; i < nodes.length; i++)
      if (!seen.has(i) && dist[i] < cost) {
        cost = dist[i];
        u = i;
      }
    if (u < 0) return [];
    if (u === 1) break;
    seen.add(u);
    for (let i = 1; i < nodes.length; i++) {
      const next = cost + nodes[u].distanceTo(nodes[i]);
      if (!seen.has(i) && dist[i] > next && clear(nodes[u], nodes[i], r)) {
        dist[i] = next;
        prev[i] = u;
      }
    }
  }
  const path = [];
  for (let u = 1; u > 0; u = prev[u]) path.unshift(nodes[u]);
  return path;
}

export class Walker {
  node = new T.Group();
  mixer: T.AnimationMixer;
  walk: T.AnimationAction;
  idle: T.AnimationAction;
  stride: number;
  position: T.Vector2;
  route: Route;
  path: T.Vector2[] = [];
  next = 1;
  wait = 0;
  manual = false;
  speed = 0;
  private readonly act: ReturnType<typeof acting>;
  cue?: ActingCue;
  facing?: T.Vector2;
  private readonly exposure = { value: 1 };
  private gait = 0;
  private stuck = 0;
  private halted = 0;
  get radius() {
    return this.route.radius;
  }
  constructor(
    readonly name: Resident,
    glb: GLTF,
  ) {
    this.route = routes[name];
    const { size, radius, steps } = this.route;
    this.position = nearest(pt(steps[0]), radius);
    const body = glb.scene;
    body.scale.setScalar(size);
    this.node.add(body);
    this.stride = body.userData.stride * size;
    if (!this.stride) throw Error('Missing stride for ' + name);
    this.mixer = new T.AnimationMixer(body);
    const action = (key: string) => this.mixer.clipAction(glb.animations.find((a) => a.name === key)!).play();
    this.idle = action('Idle');
    this.walk = action('Walk');
    this.walk.time = ((this.position.x + 16) * 0.38) % this.walk.getClip().duration;
    this.path = findPath(this.position, pt(steps[1]), radius);
    this.speed = this.stride / this.walk.getClip().duration;
    this.gait = 1;
    this.idle.setEffectiveWeight(0);
    this.node.rotation.y = Math.atan2(this.path[0].x - this.position.x, this.path[0].y - this.position.y);
    const mat = new T.MeshBasicMaterial({
      map: halo('#190f23', 'f7', true),
      transparent: true,
      depthWrite: false,
      opacity: 0.87,
    });
    const shadow = new T.Mesh(new T.PlaneGeometry(radius * 3.2, radius * 2.32), mat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0.13, 0.024, 0.026);
    this.node.add(shadow);
    // Fade an occluder and its projected shadow together. A fixed pixel
    // threshold keeps the depth writing and cutout borders of the GLBs.
    const materials = new Set<T.Material>();
    this.node.traverse((o) => {
      if (o instanceof T.Mesh) for (const m of [o.material].flat()) materials.add(m);
    });
    for (const m of materials) {
      m.onBeforeCompile = (shader) => {
        shader.uniforms.coverage = this.exposure;
        shader.fragmentShader =
          'uniform float coverage;\n' +
          shader.fragmentShader.replace(
            '#include <alphatest_fragment>',
            `
          #include <alphatest_fragment>
          if(coverage<1.0 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>=coverage) discard;
        `,
          );
      };
    }
    this.act = acting(name, body, this.mixer, glb.animations);
    this.draw(0);
  }
  reveal(show: boolean, dt: number) {
    this.exposure.value = clamp(this.exposure.value + dt * (show ? 3.6 : -4.3), 0, 1);
    this.node.visible = this.exposure.value > 0;
  }
  go(destination: T.Vector2) {
    this.facing = undefined;
    this.path = findPath(this.position, destination, this.radius);
    this.manual = !!this.path.length;
    this.wait = 0;
    this.stuck = 0;
    this.halted = 0;
    return this.path.at(-1);
  }
  move(dt: number, cast: Walker[]) {
    const p = this.position,
      r = this.radius;
    const base = this.stride / this.walk.getClip().duration;
    const goal = this.path[0];
    let distance = 0;
    if (goal) {
      const dir = goal.clone().sub(p),
        remain = dir.length();
      dir.normalize();
      const forward = dir.clone();
      let throttle = clamp(remain * 2.5, 0.23, 1);
      for (const other of cast) {
        if (this === other) continue;
        const delta = other.position.clone().sub(p);
        // Give a stationary encounter enough room to keep its sight line clear.
        const extra = !this.facing && other.facing && !other.path.length ? 0.46 : 0;
        const gap = delta.length() - r - other.radius - extra;
        if (gap > 1.64 || delta.dot(forward) < 0) continue;
        // A passer beyond a reserved stopping point shouldn't pull us off it.
        if (this.facing && delta.dot(forward) > remain && goal.distanceTo(other.position) > r + other.radius)
          continue;
        const across = forward.cross(delta);
        if (Math.abs(across) < r + other.radius + extra + 0.12) {
          const amount = clamp(1.6 - gap, 0, 1);
          const side = Math.abs(across) < 0.09 ? 1 : Math.sign(across);
          dir.addScaledVector(new T.Vector2(forward.y, -forward.x), side * amount * 1.8);
          throttle = Math.min(throttle, clamp(0.54 + gap, 0.32, 1));
        }
      }
      // Follow the tangent instead of pushing into a rim if a passer-by
      // displaced us from the planned line around a planter or the fountain.
      for (const [x, z, s] of obstacles) {
        const normal = new T.Vector2(p.x - x, p.y - z);
        if (normal.length() > s + r + 0.116) continue;
        normal.normalize();
        const inward = -dir.dot(normal);
        if (inward > 0.055) {
          const left = dir.cross(normal) > 0 ? 1 : -1;
          dir.addScaledVector(normal, inward + 0.04);
          dir.addScaledVector(new T.Vector2(normal.y, -normal.x), 0.32 * left);
        }
      }
      let yaw = this.node.rotation.y;
      const desired = Math.atan2(dir.x, dir.y),
        delta = desired - yaw;
      const diff = Math.atan2(Math.sin(delta), Math.cos(delta));
      yaw += clamp(diff, -dt * 3.3, dt * 3.3);
      this.node.rotation.y = yaw;
      const step = Math.min(remain, dt * base * throttle * clamp(1.33 - Math.abs(diff) * 0.7, 0, 1));
      const trial = nearest(p.clone().addScaledVector(dir.set(Math.sin(yaw), Math.cos(yaw)), step), r);
      for (const other of cast) {
        if (this === other) continue;
        const separation = trial.clone().sub(other.position);
        const baseLimit = (r + other.radius) * 0.97;
        const limit =
          !this.facing && other.facing && !other.path.length
            ? Math.max(baseLimit, Math.min(baseLimit + 0.46, p.distanceTo(other.position)))
            : baseLimit;
        if (separation.length() < limit) trial.copy(other.position).add(separation.setLength(limit));
      }
      const q = nearest(trial, r);
      distance = q.distanceTo(p);
      this.halted = distance < dt * 0.055 ? this.halted + dt : 0;
      if (goal.distanceTo(q) < remain - 0.0001 && distance > dt * 0.05) this.stuck = 0;
      else this.stuck += dt;
      p.copy(q);
      if (
        remain < 0.16 ||
        (this.facing && this.path.length === 1 && remain < 0.38 && this.halted > 0.12) ||
        (this.stuck > 1.4 && remain < 1.45)
      ) {
        this.path.shift();
        this.stuck = 0;
        if (!this.path.length) this.wait = this.manual ? 3.5 : 1.1 + (this.next % 3) * 0.55;
      } else if (this.halted > 2.55 + r && !this.manual) {
        // Two opposing walkers at the edge of the path. The smaller
        // resident gives way first and doubles back to the previous stop.
        this.next = (this.next + this.route.steps.length - 1) % this.route.steps.length;
        this.path = findPath(p, pt(this.route.steps[this.next]), r);
        this.halted = this.stuck = 0;
      } else if (this.stuck > 1.5) {
        // Traffic in the narrow passage behind the lawn usually flows west.
        // If blocked, give way by following the wider path along the quay.
        const end = this.path.at(-1)!;
        const exit = new T.Vector2(p.x < 12 ? 6 : 17.8, 3.9);
        this.path =
          p.x > 7 && p.y < -3.6 && end.distanceTo(exit) > 3
            ? [...findPath(p, exit, r), ...findPath(exit, end, r)]
            : findPath(p, end, r);
        this.stuck = 0;
      }
    } else if (this.facing) {
      // Keep the partner or prop in sight while the other walker catches up.
      const bearing = Math.atan2(this.facing.x - p.x, this.facing.y - p.y) - this.node.rotation.y;
      this.node.rotation.y += clamp(Math.atan2(Math.sin(bearing), Math.cos(bearing)), -dt * 3.65, dt * 3.65);
    } else {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.manual = false;
        this.next = (this.next + 1) % this.route.steps.length;
        this.path = findPath(p, pt(this.route.steps[this.next]), r);
      }
    }
    this.speed = distance / dt;
    this.gait = T.MathUtils.damp(this.gait, Math.min(1, (this.speed / base) * 3), 13, dt);
    this.walk.time = (this.walk.time + distance / base) % this.walk.getClip().duration;
  }
  draw(dt: number) {
    this.walk.setEffectiveWeight(this.gait).setEffectiveTimeScale(0);
    this.idle.setEffectiveWeight(1 - this.gait);
    this.mixer.update(dt);
    this.act(dt, this.cue);
    this.node.position.set(this.position.x, 0, this.position.y);
  }
}
