import * as T from 'three';
import { bake, ball, box, enamel, group, ink, instances, mesh, random, rod, tau, v } from './shapes';

// Each alternate channel replaces the landmarks, keeping the circle of play intact.
function airFish() {
  const g = new T.Group();
  ball(g, 0xff4a19, 0, 0, 0, 2.41, 1.23, 0.89, 22);
  ball(g, 0xffd999, 0.27, -0.35, 0, 2.04, 0.927, 0.852, 18);
  ball(g, 0xff5617, 0.93, 0.31, 0, 1.44, 0.89, 0.81, 18);
  for (const s of [-1, 1]) {
    ball(g, 0xfff0ca, 1.37, 0.27, s * 0.693, 0.464, 0.485, 0.268);
    ball(g, ink, 1.5, 0.29, s * 0.889, 0.235, 0.26, 0.116);
    ball(g, 0xffffff, 1.57, 0.38, s * 0.989, 0.051);
    ball(g, 0xff8412, -0.11, -0.13, s * 0.9, 0.855, 0.287, 0.163).rotation.z = 0.46;
    for (let k = 0; k < 3; k++) {
      ball(g, 0xffb617, -1 - k * 0.28, 0.3, s * (0.79 - k * 0.055), 0.076, 0.43 - k * 0.057, 0.074).rotation.z =
        0.29;
    }
  }
  ball(g, 0xff8220, -0.55, 1.04, 0, 1.05, 0.39, 0.15).rotation.z = -0.21;
  return bake(g);
}

function aquarium(scene: T.Scene) {
  const rand = random(732),
    fish = airFish(),
    mat = enamel();
  const school = Array.from({ length: 21 }, (_, i) => {
    const pivot = group(scene);
    mesh(pivot, fish, mat);
    const tail = group(pivot, -2, 0, 0);
    for (const s of [-1, 1]) ball(tail, 0xff7722, -0.79, s * 0.49, 0, 1.087, 0.49, 0.217).rotation.z = -s * 0.53;
    pivot.scale.setScalar(i < 2 ? 1.85 : 0.4 + rand() * 0.83);
    return { pivot, tail };
  });
  const bubbles = instances(
    scene,
    new T.TorusGeometry(1, 0.048, 5, 19),
    new T.MeshBasicMaterial({ color: 0xb9faff, transparent: true, opacity: 0.54 }),
    136,
  );
  const dummy = new T.Object3D();
  return (t: number, camera: T.Camera) => {
    school.forEach(({ pivot, tail }, i) => {
      const a = t * (0.112 + (i % 6) * 0.021) + i * 2.4 - 0.54;
      const r = i < 2 ? 25 : 19 + 11 * Math.cos(i * 2.85);
      pivot.position.set(r * Math.sin(a), 9 + 2.12 * Math.sin(i * 83 + t * 0.72) + (i % 3), -r * Math.cos(a));
      pivot.rotation.set(0.11 * Math.cos(t + i), -a, 0.12 * Math.sin(t + i), 'YXZ');
      tail.rotation.y = Math.sin(t * 4 + i) * 0.53;
    });
    dummy.quaternion.copy(camera.quaternion);
    for (let i = 0; i < bubbles.count; i++) {
      dummy.position.set(
        23 * Math.sin(i * 827) + Math.sin(t + i),
        ((t * 1.6 + i * 7.618) % 18) - 0.4,
        23 * Math.cos(i * 5.321),
      );
      dummy.scale.setScalar(0.081 + 0.33 * Math.pow(Math.sin(i * 347), 6));
      dummy.updateMatrix();
      bubbles.setMatrixAt(i, dummy.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;
  };
}

function watchers(scene: T.Scene) {
  const g = new T.Group();
  const coat = 0x301247;
  ball(g, coat, 0, 0, 0, 3.6, 3.42, 3.35, 24);
  ball(g, 0x100a23, 0, -0.25, 2.04, 3.09, 2.5, 1.94, 22);
  rod(g, 0x8128b8, v(0, 1.24, 0), v(0, 1.95, 0), 4.99, 3.5, 32);
  ball(g, 0xef2579, 0, 1.23, 0, 5, 0.22, 5, 32);
  ball(g, 0x8128b8, 0, 1.83, 0, 3.5, 2.19, 3.5, 24);
  rod(g, ink, v(0, 3.82, 0), v(0, 4.97, 0), 0.18);
  for (const s of [-1, 1]) ball(g, 0xff3042, s * 1.56, 5, 0, 1.62, 0.22, 0.62);
  const geo = bake(g),
    mat = enamel();
  const masks = Array.from({ length: 12 }, () => {
    const obj = group(scene);
    mesh(obj, geo, mat);
    for (const s of [-1, 1])
      ball(obj, new T.MeshBasicMaterial({ color: 0xfff287 }), s * 1.06, -0.12, 3.86, 0.32, 0.71, 0.163);
    return obj;
  });
  const towers = new T.Group();
  for (let i = 0; i < 52; i++) {
    const a = (i * tau) / 52;
    const p = group(towers, 36 * Math.sin(a), 0, 36 * Math.cos(a));
    p.rotation.y = a;
    box(p, ink, 0, 0, 0, 3.81, 19 + 8 * Math.sin(i * 31), 3.6);
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 3; k++)
        box(p, (j + i + k) % 4 === 0 ? 0xfd236f : 0xffd169, k - 1, 1 + j * 1.66, -1.85, 0.47, 1, 0.09);
  }
  mesh(scene, bake(towers), mat);
  return (t: number, camera: T.Camera) => {
    masks.forEach((m, i) => {
      const a = (i * tau) / 12 + 0.05 * Math.sin(t);
      m.position.set(25 * Math.sin(a), 6.4 + 3.6 * Math.sin(t * 0.67 + i * 39), 25 * Math.cos(a));
      m.lookAt(camera.position);
      m.rotateZ(0.17 * Math.sin(i + t * 0.75));
      const size = 0.7 + 0.23 * Math.cos(i * 412);
      m.scale.set(size, size * (0.91 + 0.11 * Math.sin(t * 2 + i)), size);
    });
  };
}

export function visions(scene: T.Scene, dream: number) {
  if (dream === 1) return aquarium(scene);
  if (dream === 2) return watchers(scene);
  return () => {};
}
