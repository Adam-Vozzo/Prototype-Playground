import * as T from 'three';
import { height, riverZ, rng } from './geography';
import { type Valley, type Point } from './roam';
import { workshop } from './waycraft';
import { deer } from './wildlife';
import { hare } from './snow-hare';
import type { Weather } from './seasons';
const { sin, cos, atan2, hypot, PI, abs, min, max } = Math;
const { damp, clamp, smoothstep } = T.MathUtils;
const distance = (a: Point, b: Point) => hypot(a.x - b.x, a.z - b.z);

// Hoof and paw marks are light-catching depressions in the snow. One pool
// covers all the wildlife; print size recedes as fresh flakes cover the trail.
function impressions(scene: T.Object3D) {
  const positions: number[] = [];
  for (const d of [-1, 1]) {
    const a = [d * 0.021, 0, 0.128],
      b = [d * 0.087, 0, -0.053],
      c = [d * 0.028, 0, -0.091];
    positions.push(...a, ...b, ...c, ...a, d * 0.078, 0, 0.061, ...b);
  }
  const shape = new T.BufferGeometry();
  shape.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  const ink = new T.MeshBasicMaterial({
    color: 0x354360,
    depthWrite: false,
    transparent: true,
    side: T.DoubleSide,
  });
  const mesh = new T.InstancedMesh(shape, ink, 112);
  mesh.frustumCulled = false;
  mesh.name = 'Tracks in fresh snow';
  mesh.userData.noCutaway = true;
  ink.userData.animal = true;
  mesh.count = 0;
  scene.add(mesh);
  const trail = Array.from({ length: 112 }, () => ({
    stamp: -100,
    size: 1,
    m: new T.Matrix4(),
  }));
  const matrix = new T.Matrix4(),
    v = new T.Vector3();
  let time = 0,
    cursor = 0;
  function leave(x: number, z: number, yaw: number, size: number) {
    const mark = trail[cursor++ % trail.length];
    const a = 0.115 * sin(yaw),
      b = 0.115 * cos(yaw);
    const pitch = atan2(height(x - a, z - b) - height(x + a, z + b), 0.23);
    mark.m.makeRotationY(yaw).multiply(matrix.makeRotationX(pitch));
    mark.m.setPosition(x, height(x, z) + 0.031, z);
    mark.stamp = time;
    mark.size = size;
  }
  function update(dt: number, climate: Weather) {
    time += dt * (1 + 4 * climate.flurry);
    mesh.visible = climate.snow > 0.18;
    if (!mesh.visible) return;
    ink.opacity = 0.51 * smoothstep(climate.snow, 0.18, 0.84);
    let n = 0;
    for (const p of trail) {
      const age = time - p.stamp;
      if (age >= 60) continue;
      const h = p.size * (1 - smoothstep(age, 28, 60));
      mesh.setMatrixAt(n++, matrix.copy(p.m).scale(v.setScalar(h)));
    }
    mesh.count = n;
    if (n) mesh.instanceMatrix.needsUpdate = true;
  }
  return { leave, update };
}

// These animals belong to particular thickets. They don't respawn beside the
// player. After a fright they'll regroup and gradually work their way back.
export function wildRange(v: Valley, scene: T.Object3D, shadow: (size: number) => T.Mesh) {
  const { s, sites } = v;
  const random = rng(s.seed ^ 9437);
  const tracks = impressions(scene);
  const trees = sites.filter((p) => p.kind === 'wood' && p.area === 'vale');
  const glades = sites.filter((p) => p.kind === 'berries' && p.area === 'vale');
  const agents: (Point & {
    pad: number;
    update: (dt: number, climate: Weather, reduced: boolean, camera: T.Camera) => void;
  })[] = [];
  const open = (x: number, z: number, pad: number) =>
    abs(z - riverZ(x)) > 10.9 &&
    (abs(x) > 5 || z < 94 || z > 103.5) &&
    (abs(x + 32) > 6 || z < 0 || z > 33) &&
    v.nav.clear(x, z, pad);

  function member(origin: Point, small: boolean, leader?: Point) {
    const i = agents.length;
    const w = workshop(s.seed + 158 * i, (i * 3) % 8),
      root = w.root;
    const pose = small ? hare(w) : deer(w, false, !leader && i % 4 === 0);
    // Keep the juvenile close to the adult. Winter browse is under
    // trees, away from open meadows and windblown rain.
    const shelter = trees.reduce<Point>(
      (best, p) => (distance(p, origin) < distance(best, origin) ? p : best),
      trees[0] ?? origin,
    );
    const scale = small ? 0.96 + random() * 0.18 : leader ? 0.51 + random() * 0.065 : 0.72 + random() * 0.08;
    const pad = small ? 0.22 : 0.77 * scale;
    const foot = shadow(small ? 1.13 : 1.78 * scale);
    root.userData.noCutaway = true;
    root.name = small ? 'Mountain hare' : leader ? 'Fawn' : 'Deer';
    const fade = small ? 36 : 57;
    root.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.material.userData.fade = fade;
        o.material.userData.animal = true;
        if (o.geometry.getAttribute('position').count < 132) o.userData.noShadow = true;
      }
    });
    root.scale.setScalar(scale);
    scene.add(root, foot);
    const start = random() * PI * 2;
    let x = origin.x,
      z = origin.z;
    for (let k = 0; k < 64; k++) {
      const a = start + 2.4 * k,
        r = (leader ? 4.8 : 2.6) + k * 0.079;
      x = origin.x + sin(a) * r;
      z = origin.z + cos(a) * r;
      if (
        open(x, z, pad) &&
        agents.every((p) => hypot(x - p.x, z - p.z) > 2.2) &&
        hypot(x - s.x, z - s.z) > 5.6
      )
        break;
      if (k === 63) {
        root.visible = foot.visible = false;
        return;
      }
    }
    const body = { x, z, pad };
    const yaw0 = atan2(origin.x - x, origin.z - z);
    let yaw = yaw0,
      target = yaw0,
      remaining = 0,
      travel = 0,
      nextPrint = 0,
      stride = 0,
      graze = 0.76,
      bound = 0,
      flee = false,
      look = 0,
      rest = 3 + random() * 9,
      surprise = 0,
      alert = false;
    const offset = i * 3.19;

    function crowded(x: number, z: number) {
      for (const other of agents) {
        if (other === body) continue;
        const d2 = (x - other.x) ** 2 + (z - other.z) ** 2;
        if (d2 < (other.pad + pad + 0.42) ** 2 && d2 < (body.x - other.x) ** 2 + (body.z - other.z) ** 2)
          return true;
      }
      return false;
    }

    function heading(threat: boolean, climate: Weather) {
      const goal =
        leader && distance(body, leader) > 5
          ? leader
          : climate.flurry > 0.48 || climate.rain > 0.42 || climate.snow > 0.6
            ? shelter
            : origin;
      const home = distance(body, goal);
      const away = atan2(body.x - s.x, body.z - s.z);
      const aim = threat
        ? away
        : home > (small ? 5 : 8)
          ? atan2(goal.x - body.x, goal.z - body.z) + (random() - 0.5) * 0.95
          : yaw + (random() - 0.5) * PI * 1.38;
      const len = threat
        ? (small ? 7 : 10) + 3 * random()
        : small
          ? 1.4 + random() * 2.1
          : 2.4 + random() * 3.5;
      const sign = random() < 0.5 ? -1 : 1;
      let best = 0;
      for (const skew of [0, 0.39, -0.39, 0.85, -0.85, 1.38, -1.38, 1.78, -1.78, 2.38, -2.38, PI]) {
        if (threat && abs(skew) > 1.78) break;
        const a = aim + skew * sign,
          dx = sin(a),
          dz = cos(a);
        let n = 0;
        // Include the others in the escape corridor. An adult must be
        // able to pass a browsing fawn even when both face the same way.
        while (n + 0.25 <= len) {
          const x = body.x + dx * (n + 0.25),
            z = body.z + dz * (n + 0.25);
          if (!open(x, z, pad) || crowded(x, z)) break;
          n += 0.25;
        }
        const score = n * (1 - 0.167 * abs(skew));
        if (score > best) {
          remaining = n;
          target = a;
          best = score;
        }
        if (n > len - 0.5) break;
      }
      rest = threat ? 2 + random() * 1.9 : 4 + random() * 12;
      flee = threat;
    }

    function update(dt: number, climate: Weather, reduced: boolean, camera: T.Camera) {
      const range = hypot(body.x - camera.position.x, body.z - camera.position.z);
      root.visible = range < fade + 1;
      foot.visible = range < fade * 0.61;
      const d = distance(body, s);
      const noisy = s.work > 0 && (v.target?.kind === 'wood' || v.target?.kind === 'flint');
      const spook = small ? 4.2 : noisy ? 10 : 6.1;
      if (d > spook + 4) alert = false;
      if (!alert && d < spook) {
        alert = true;
        surprise = d < 3 ? 0 : 0.14 + 0.14 * random();
        remaining = 0;
        rest = 0;
      }
      if (remaining <= 0) {
        rest -= dt;
        surprise -= dt;
        if (surprise <= 0 && (d < spook || rest <= 0)) heading(d < spook, climate);
      }
      const diff = atan2(sin(target - yaw), cos(target - yaw));
      const turn = (flee ? 6.7 : 2.1) * dt;
      yaw += clamp(diff, -turn, turn);
      const pace = flee ? (small ? 3.82 : 4.86) : small ? 1.44 : 1.04;
      const step = remaining > 0 && abs(diff) < 0.13 ? min(remaining, dt * pace) : 0;
      if (step) {
        const x = body.x + step * sin(target),
          z = body.z + step * cos(target);
        if (crowded(x, z)) {
          remaining = 0;
          rest = 0.5;
        } else {
          body.x = x;
          body.z = z;
          remaining -= step;
          travel += step / scale;
        }
      }
      if (!root.visible) return;
      const { x, z } = body;
      const slope = (u: number, f: number) =>
        height(x + u * cos(yaw) + f * sin(yaw), z - u * sin(yaw) + f * cos(yaw));
      root.position.set(x, height(x, z), z);
      root.rotation.set(
        atan2(slope(0, -0.47) - slope(0, 0.47), 0.94),
        yaw,
        atan2(slope(0.18, 0) - slope(-0.18, 0), 0.36),
        'YXZ',
      );
      foot.position.set(x, root.position.y + 0.04, z);
      foot.quaternion.copy(root.quaternion);
      foot.rotateX(-PI / 2);
      const t = s.time + offset;
      const aware = d < spook + 3;
      const watching = atan2(s.x - x, s.z - z) - yaw;
      look = damp(look, aware && !remaining ? sin(watching) : 0.29 * cos(t * 0.75), 6, dt);
      graze = damp(
        graze,
        remaining || aware ? 0 : 0.985 - 0.87 * smoothstep(sin(t * 0.85), 0.36, 0.94),
        aware ? 10 : 3,
        dt,
      );
      stride = damp(stride, step > 0 ? 1 : 0, 16, dt);
      bound = damp(bound, step > 0 && flee ? 1 : 0, 9, dt);
      pose(reduced ? t * 0.4 : t, graze, look, travel, stride, bound, climate.snow);
      if (climate.snow > 0.18 && step > 0 && range < 28 && travel >= nextPrint) {
        const spacing = small ? 1 : PI / 2.63;
        const side = Math.floor(travel / spacing) % 2 ? 1 : -1;
        nextPrint = (Math.floor(travel / spacing) + 1) * spacing;
        tracks.leave(
          x + cos(yaw) * side * pad * 0.31,
          z - sin(yaw) * side * pad * 0.31,
          yaw,
          small ? 0.65 : 1,
        );
      }
    }
    return Object.assign(body, { update });
  }

  for (const [i, centre] of [
    [-5, 88],
    [25, 64],
    [-28, 47],
    [-16, -35],
    [36, -20],
  ].entries()) {
    const [x, z] = centre;
    const sorted = glades
      .filter((p) => abs(p.z - riverZ(p.x)) > 14)
      .sort((a, b) => distance(a, { x, z }) - distance(b, { x, z }));
    if (!sorted.length) continue;
    const origin = sorted[0];
    const adult = member(origin, false);
    if (!adult) continue;
    agents.push(adult);
    if (i !== 2) {
      const young = member(origin, false, adult);
      if (young) agents.push(young);
    }
  }
  for (const origin of [
    { x: 5, z: 97 },
    { x: -17, z: 110 },
    { x: 36, z: 81 },
    { x: -41, z: 66 },
    { x: 1, z: 38 },
    { x: -22, z: -23 },
    { x: 25, z: -42 },
  ]) {
    const rabbit = member(origin, true);
    if (rabbit) agents.push(rabbit);
  }
  return (dt: number, climate: Weather, reduced: boolean, camera: T.Camera) => {
    const ticks = max(1, Math.ceil(dt / 0.06));
    for (let i = 0; i < ticks; i++) {
      for (const animal of agents) animal.update(dt / ticks, climate, reduced, camera);
    }
    tracks.update(dt, climate);
  };
}
