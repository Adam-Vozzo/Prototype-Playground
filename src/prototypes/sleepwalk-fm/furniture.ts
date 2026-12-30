import * as T from 'three';
import { bake, ball, box, enamel, group, ink, instances, mesh, random, rod, tau, v } from './shapes';
import type { Fold } from './fold';
import type { Flock } from './flock';

const pink = 0xff386a,
  cream = 0xffefc4;
function ring(g: T.Object3D, c: number, r: number, w: number, x = 0, y = 0, z = 0) {
  return mesh(g, new T.TorusGeometry(r, w, 8, 40), c, x, y, z);
}
function clock() {
  const g = new T.Group();
  ball(g, ink, 0, 0, 0, 2, 2, 0.33, 32);
  ball(g, cream, 0, 0, 0.15, 1.8, 1.8, 0.34, 32);
  ring(g, pink, 1.84, 0.11, 0, 0, 0.27);
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12;
    box(g, ink, Math.sin(a) * 1.49, Math.cos(a) * 1.49, 0.43, 0.096, 0.31, 0.09).rotation.z = -a;
  }
  rod(g, ink, v(0, 0, 0.54), v(0.97, 0.84, 0.54), 0.065);
  rod(g, ink, v(0, 0, 0.54), v(-0.83, 0.04, 0.54), 0.09);
  ball(g, pink, 0, 0, 0.55, 0.19);
  for (const s of [-1, 1]) {
    ball(g, pink, s * 1.34, 1.66, 0, 0.76, 0.38, 0.65).rotation.z = -s * 0.64;
    rod(g, ink, v(s * 0.86, -1.4, 0), v(s * 1.26, -2.23, 0), 0.15, 0.06);
  }
  return g;
}
function pencil() {
  const g = new T.Group();
  rod(g, 0xffaf00, v(0, 0, 0), v(0, 5.55, 0), 0.49, 0.49, 6);
  rod(g, 0xffdca2, v(0, 5.55, 0), v(0, 6.7, 0), 0.489, 0.12, 6);
  rod(g, ink, v(0, 6.7, 0), v(0, 7.04, 0), 0.128, 0.003, 6);
  rod(g, 0x7a7aa3, v(0, 0.62, 0), v(0, 1, 0), 0.53, 0.53);
  rod(g, pink, v(0, -0.24, 0), v(0, 0.63, 0), 0.5);
  return g;
}
function duck() {
  const g = new T.Group();
  const gold = 0xffc100;
  ball(g, gold, 0, 1.06, 0, 1.7, 1.14, 2.15, 22);
  ball(g, gold, 0, 2.44, 1, 1.3, 1.25, 1.27, 20);
  ball(g, 0xff5311, 0, 2.19, 2.21, 0.89, 0.235, 0.656, 16);
  ball(g, 0xec3913, 0, 2.045, 2.14, 0.73, 0.161, 0.56);
  ball(g, gold, 0, 1.62, -1.61, 0.65, 0.65, 1.09).rotation.x = 0.56;
  for (const s of [-1, 1]) {
    ball(g, 0xff9206, 1.29 * s, 1.23, -0.14, 0.539, 0.65, 1.27).rotation.x = 0.33;
    ball(g, ink, s * 0.638, 2.68, 2.036, 0.143, 0.21, 0.131);
    ball(g, 0xfffef1, s * 0.66, 2.76, 2.13, 0.051);
    ball(g, pink, s * 0.92, 2.364, 1.88, 0.149, 0.084, 0.12);
  }
  const hat = group(g, 0, 3.4, 1);
  hat.rotation.z = -0.17;
  rod(hat, 0xe83158, v(0, 0, 0), v(0, 0.49, 0), 0.59, 0.74);
  for (let j = 0; j < 6; j++) {
    const a = (j * tau) / 6;
    const x = Math.sin(a) * 0.53,
      z = Math.cos(a) * 0.53;
    rod(hat, 0xe83158, v(x, 0.35, z), v(x * 1.39, 0.84, z * 1.39), 0.34, 0.014);
    ball(hat, cream, x * 1.39, 0.85, z * 1.39, 0.1);
  }
  return g;
}
function cassette() {
  const g = new T.Group();
  box(g, ink, 0, 0, 0, 4.8, 3, 0.57, 0.21);
  box(g, 0xf73492, 0, 0.24, 0.27, 4.41, 2.08, 0.129, 0.06);
  box(g, cream, 0, 0.94, 0.36, 4.23, 0.47, 0.04);
  box(g, ink, 0, 0.06, 0.38, 3.64, 1.12, 0.074);
  for (const s of [-1, 1]) {
    ring(g, 0x51ebf4, 0.46, 0.084, s * 1.19, 0.064, 0.46);
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      box(g, cream, 1.19 * s + 0.32 * Math.cos(a), 0.064 + 0.32 * Math.sin(a), 0.5, 0.14, 0.09, 0.04).rotation.z =
        a;
    }
  }
  for (let i = 0; i < 3; i++)
    box(g, [0xf72f92, 0xffdf32, 0x35ffff][i], 0, -0.92 - 0.12 * i, 0.32, 3.1, 0.115, 0.051);
  return g;
}
function cat() {
  const g = new T.Group(),
    c = 0xffbf8d;
  ball(g, c, 0, 0.55, 0, 2.84, 2, 1.72, 24);
  for (const s of [-1, 1]) {
    const ear = group(g, s * 1.86, 1.67, 0.05);
    ear.rotation.z = -s * 0.31;
    rod(ear, c, v(0, 0, 0), v(0, 1.75, 0), 1.12, 0.19, 3);
    rod(ear, 0xff7196, v(0, 0.13, 0.39), v(0, 1.43, 0.18), 0.78, 0.063, 3);
    ball(g, c, s * 1.84, -0.81, 1.18, 0.716, 0.56, 0.69);
    for (let j = 0; j < 3; j++) ball(g, pink, s * 1.84 + 0.29 * (j - 1), -0.91, 1.819, 0.09, 0.127, 0.062);
    ball(g, 0xff7899, s * 1.53, 0.18, 1.424, 0.441, 0.206, 0.12);
    for (let i = 0; i < 3; i++) rod(g, ink, v(s * 1.78, 0.1 * i, 1.42), v(s * 3.21, (i - 1) * 0.45, 1.3), 0.031);
    for (let i = 0; i < 6; i++) {
      const eye = (u: number) =>
        v(s * (0.56 + u * 0.146), 0.74 - 0.176 * Math.sin((u * Math.PI) / 6), 1.78 - 0.057 * u);
      rod(g, ink, eye(i), eye(i + 1), 0.064);
    }
  }
  ball(g, 0x9a3758, 0, 0.23, 1.73, 0.161, 0.102, 0.074);
  for (let j = -1; j <= 1; j++) ball(g, 0xe3774d, j * 0.51, 2.05, 0.916, 0.137, 0.51, 0.34).rotation.x = -0.6;
  return g;
}
function monitor() {
  const g = new T.Group();
  box(g, ink, 0, 1.6, 0, 3.8, 3.15, 1.47, 0.26);
  box(g, 0x7022b9, 0, 1.6, 0.71, 3.46, 2.84, 0.44, 0.2);
  box(g, 0x100a2a, 0, 1.6, 0.87, 3.17, 2.54, 0.39, 0.174);
  for (let i = 0; i < 5; i++) ring(g, i % 2 ? 0xfd3988 : 0x4fe9f0, 0.97 - i * 0.174, 0.068, 0, 1.6, 1.073);
  ball(g, cream, 0, 1.6, 1.07, 0.44, 0.44, 0.13);
  ball(g, ink, 0, 1.6, 1.21, 0.221, 0.24, 0.065);
  for (const s of [-1, 1]) rod(g, 0x171130, v(0, 3, 0), v(s * 0.96, 4, 0), 0.047);
  return g;
}

export function furniture(scene: T.Scene, fold: Fold) {
  const d = Math.min(7, fold.dream),
    rand = random(790 + d),
    mat = enamel();
  const cameo = bake([clock, duck, cassette, cat, monitor][d - 3]());
  const cast: T.Mesh[] = [];
  for (let i = 0; i < (d === 7 ? 24 : 14); i++) cast.push(mesh(scene, cameo, mat));
  const props = new T.Group();
  if (d === 3) {
    const pencilGeo = bake(pencil());
    for (let i = 0; i < 20; i++) {
      const m = mesh(scene, pencilGeo, mat);
      m.position.set((i % 2 ? 1 : -1) * (8 + rand() * 3), -0.29, 21 - 5 * Math.floor(i / 2));
      m.rotation.z = 0.22 * Math.cos(i * 231);
      m.scale.setScalar(0.53 + 0.58 * rand());
    }
    for (let i = 0; i < 13; i++) {
      const file = group(props, (i - 6) * 6, -14, -35 - rand() * 4);
      file.rotation.z = rand() * 0.25 - 0.125;
      for (let k = 0; k < 6 + rand() * 4; k++) {
        box(file, k % 2 ? 0x397884 : 0x34707a, 0, k * 3.23, 0, 5.88, 3.18, 4);
        box(file, cream, 0, k * 3.23 + 0.38, 2.06, 2.3, 0.71, 0.18);
        box(file, ink, 0, k * 3.23 - 0.54, 2.17, 1.46, 0.183, 0.36);
      }
    }
  }
  if (d === 4) {
    for (const s of [-1, 1])
      for (let j = 0; j < 12; j++) {
        const buoy = ring(props, j % 2 ? 0xff4236 : 0xffeec7, 1.56, 0.38, s * 19, 4 + rand() * 11, j * 4 - 23);
        buoy.rotation.set(0.2, j * 0.86, 0.47);
      }
  }
  if (d === 5 || d === 7) {
    for (let j = 0; j < 15; j++) {
      const x = (j % 2 ? 1 : -1) * (18 + rand() * 22),
        y = rand() * 48 - 22,
        z = rand() * 64 - 38;
      const planet = group(props, x, y, z);
      const r = 1.2 + rand() * 3.7;
      ball(planet, [0xef359d, 0x0dacf8, 0xfe8b16][j % 3], 0, 0, 0, r, r, r, 22);
      for (let i = 0; i < 3; i++)
        ring(planet, [0x44ecff, 0xffee93, 0xfe5388][i], r * (1.32 + i * 0.11), r * 0.042).rotation.set(
          1.1,
          0.57,
          0,
        );
    }
  }
  if (d === 6) {
    for (let i = 0; i < 60; i++) {
      const a = i * 2.41;
      const pillow = group(props, 36 * Math.cos(a), rand() * 21 - 7, 36 * Math.sin(a));
      for (let k = 0; k < 4; k++)
        ball(pillow, k % 2 ? 0xffe6de : 0xffc9c4, k * 1.7, rand(), 0, 1.6, 1 + rand() * 1.44, 1.7);
    }
  }
  if (props.children.length) mesh(scene, bake(props), mat);
  const points = instances(
    scene,
    d === 4 ? new T.TorusGeometry(0.18, 0.013, 4, 16) : new T.OctahedronGeometry(0.108),
    new T.MeshBasicMaterial({ color: d === 7 ? 0x60ffdf : 0xfffbba }),
    220,
  );
  const obj = new T.Object3D();
  return (game: Flock, camera: T.Camera) => {
    const t = fold.t;
    cast.forEach((m, i) => {
      const k = Math.floor(i / 2),
        s = i % 2 ? 1 : -1;
      let size = 1;
      if (d === 3) {
        m.position.set(s * (5 + k * 3), 7 + 3 * Math.cos(i + t * 0.41), -21 + k * 6);
        size = 0.85 + randScale(i);
      } else if (d === 4) {
        m.position.set(s * (10.9 + (k % 3) * 1.6), 2.9 + Math.cos(i + t * 1.24) + (k % 3) * 3, -5 + k * 5);
        size = i < 2 ? 1.55 : 0.65;
      } else if (d === 5) {
        m.position.set(s * (13 + 4 * Math.cos(i)), 6 * Math.sin(t * 0.6 + i * 5), -22 + k * 8);
        size = 0.83 + 0.58 * Math.sin(i * 4);
      } else if (d === 6) {
        m.position.set(s * 8.42, 6.3 + Math.cos(i + t * 0.68), -22 + k * 7);
        size = 1.12;
      } else {
        const a = (k * tau) / 12;
        m.position.set(s * 13.4, 10 - 7.88 * Math.cos(a), -7.88 * Math.sin(a));
        size = 0.72;
      }
      m.lookAt(camera.position);
      m.rotateZ((d === 3 ? t * 0.43 : 0.16 * Math.sin(t + i)) * s);
      // Props move out of the camera's way at the edges of the sheet.
      const clearance = T.MathUtils.smoothstep(camera.position.distanceTo(m.position), 5, 10);
      m.scale.setScalar(size * clearance);
      m.visible = clearance > 0.03;
    });
    obj.quaternion.copy(camera.quaternion);
    for (let i = 0; i < points.count; i++) {
      const phase = (t * (d === 4 ? 0.17 : 0.065) + i * 0.618) % 1;
      obj.position.set(18 * Math.sin(i * 971) + Math.cos(t + i), phase * 24 - 3, 26 * Math.cos(i * 23.1));
      obj.scale.set(1, d === 4 ? 1 : 2.37, 1).multiplyScalar(0.5 + randScale(i));
      if (d === 7 && game.changing) obj.scale.y *= 5;
      obj.updateMatrix();
      points.setMatrixAt(i, obj.matrix);
    }
    points.instanceMatrix.needsUpdate = true;
  };
}
function randScale(i: number) {
  return 0.5 + 0.5 * Math.cos(13.82 * i);
}
