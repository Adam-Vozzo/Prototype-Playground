import { standards } from './standards';
import { cloudbank, tide } from './estuary';
import * as T from 'three';
import { Forms, type P } from './forms';
import { pavement, halo, turn, random } from './paint';
import { garden } from './garden';
import { brass, cream, iron, streets, type Light } from './quay';

function orrery(f: Forms, scene: T.Object3D, light: Light) {
  const x = -3,
    z = -1.7,
    bronze = 0x316263;
  f.lathe(
    x,
    0,
    z,
    [
      [0, 2.32],
      [0.15, 2.32],
      [0.19, 2.18],
      [0.28, 2.18],
      [0.36, 2.04, iron],
      [0.64, 2.04, bronze],
      [0.7, 2.12, brass],
      [0.86, 2.12],
      [0.91, 1.98],
      [0.91, 1.81],
      [0.7, 1.78, iron],
    ],
    0xad8873,
    16,
    'stone',
  );
  f.lathe(
    x,
    0.73,
    z,
    [
      [0, 1.83],
      [0.048, 1.83],
    ],
    0x387883,
    16,
  );
  f.lathe(
    x,
    0.71,
    z,
    [
      [0, 0.78],
      [0.27, 0.78],
      [0.32, 0.68, brass],
      [0.73, 0.42],
      [1.04, 0.36],
      [1.11, 0.52, brass],
      [1.23, 0.57],
      [1.43, 1.1],
      [1.55, 1.13, brass],
      [1.63, 1.03],
      [1.68, 0.85, 0x629580],
      [1.72, 0.34],
      [1.99, 0.25],
      [2.14, 0.29, brass],
    ],
    bronze,
    12,
    'wash',
  );
  for (let i = 0; i < 16; i++) {
    const a = (i * turn) / 16;
    const p = (s: number, y: number): P => [x + Math.sin(a) * s, y, z + Math.cos(a) * s];
    f.bar(p(2.003, 0.5), p(2.087, 0.5), 0.103, brass, 0.052, 4);
    f.bar(p(0.46, 1.17), p(0.78, 2.03), 0.057, brass, 0.052, 5);
  }
  // The basin has a fluted bronze well, paired copper lips, and a setting
  // for each hour, repeated on the rim of the moving armillary above.
  f.lathe(
    x,
    0.806,
    z,
    [
      [0, 2.148],
      [0.042, 2.147],
      [0.058, 2.129, cream],
      [0.061, 1.954, iron],
    ],
    brass,
    16,
    '',
    1,
    false,
  );
  f.lathe(
    x,
    0.211,
    z,
    [
      [0, 2.197],
      [0.048, 2.192],
      [0.065, 2.174, 0x94653b],
      [0.066, 2.07, iron],
    ],
    iron,
    16,
  );
  f.lathe(
    x,
    1.845,
    z,
    [
      [0, 0.51],
      [0.071, 0.612],
      [0.097, 0.59, cream],
      [0.1, 0.38, iron],
    ],
    brass,
    12,
  );
  f.lathe(
    x,
    2.055,
    z,
    [
      [0, 1.114],
      [0.063, 1.177],
      [0.115, 1.145, 0x764939],
      [0.117, 1.04, iron],
    ],
    brass,
    12,
  );
  for (let j = 0; j < 16; j++) {
    const a = (turn * j) / 16;
    const p = (r: number, y: number, b = 0): P => [x + r * Math.sin(a + b), y, z + r * Math.cos(a + b)];
    for (const s of [-1, 1]) {
      f.bar(p(2.03, 0.58, 0.062 * s), p(2.034, 0.46, 0.134 * s), 0.022, brass, 0.027, 4);
      f.bar(p(2.034, 0.46, 0.134 * s), p(2.03, 0.4, 0.081 * s), 0.026, brass, 0.012, 4);
    }
    f.bar(p(2.085, 0.5), p(2.109, 0.5), 0.052, cream, 0.029, 4);
    f.bar(p(1.786, 0.926), p(1.974, 0.926), 0.041, j % 4 ? iron : brass, 0.041, 4);
    if (j % 2 === 0) {
      f.bar(p(0.914, 2.239), p(1.013, 2.239), 0.117, 0x9a643a, 0.103, 7);
      f.bar(p(1.014, 2.239), p(1.05, 2.239), 0.063, iron, 0.052, 7);
    }
  }
  const ball = new Forms();
  for (let j = 0; j < 3; j++) {
    const rot = new T.Euler(0.4 + j * 0.86, j * 0.9, j * 0.6);
    const u = (a: number): P => new T.Vector3(0.98 * Math.cos(a), 0.98 * Math.sin(a), 0).applyEuler(rot).toArray();
    for (let i = 0; i < 24; i++) {
      const p = u((turn * i) / 24);
      const b = p.map((v) => v * (i % 6 ? 1.07 : 1.17)) as P;
      ball.bar(p, b, i % 6 ? 0.023 : 0.057, cream, 0.015, 4);
    }
    for (let i = 0; i < 32; i++)
      ball.bar(u((turn * i) / 32), u((turn * (i + 1)) / 32), 0.044, j === 1 ? 0xffd884 : brass, 0.046);
  }
  ball.lathe(
    0,
    0,
    0,
    [
      [-0.45, 0.01],
      [-0.17, 0.148],
      [0, 0.51],
      [0.17, 0.148],
      [0.45, 0.01],
    ],
    cream,
    8,
  );
  ball.bar([0, -1.06, 0], [0, 1.43, 0], 0.04, brass);
  ball.lathe(
    0,
    1.04,
    0,
    [
      [0, 0.016],
      [0.27, 0.16],
      [0.65, 0.004],
    ],
    brass,
    6,
  );
  const dial = new T.Group();
  ball.finish(dial);
  scene.add(dial);
  dial.position.set(x, 3.72, z);
  light(x, 3.72, z, 2.6);
  const drifts = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      color: 0x92cabc,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      opacity: 0.53,
    }),
    110,
  );
  drifts.frustumCulled = false;
  scene.add(drifts);
  const seed = random(51);
  const scatter = Array.from({ length: 110 }, () => [seed() * turn, 0.91 + seed() * 0.822, seed()]);
  const matrix = new T.Matrix4();
  const drops = new T.BufferGeometry(),
    points = new Float32Array(8 * 21 * 3);
  drops.setAttribute('position', new T.BufferAttribute(points, 3));
  const water = new T.Points(
    drops,
    new T.PointsMaterial({ color: 0xb1f3dd, size: 0.07, opacity: 0.71, transparent: true, depthWrite: false }),
  );
  scene.add(water);
  water.frustumCulled = false;
  const rings = new T.InstancedMesh(
    new T.RingGeometry(0.88, 1, 20),
    new T.MeshBasicMaterial({ color: 0xc3f4e5, transparent: true, opacity: 0.54, side: T.DoubleSide }),
    16,
  );
  scene.add(rings);
  return (t: number) => {
    dial.rotation.y = t * 0.38;
    scatter.forEach(([a, r, w], i) => {
      const h = a + 0.12 * Math.sin(t * 0.61 + w * 9);
      const l = 0.58 + 0.41 * Math.cos(t * 3.57 + 7 * r + 12 * w);
      matrix.makeRotationX(-Math.PI / 2).scale(new T.Vector3(0.23 * l, 0.031 * l, 1));
      matrix.setPosition(x + r * Math.sin(h), 0.786, z + r * Math.cos(h));
      drifts.setMatrixAt(i, matrix);
    });
    drifts.instanceMatrix.needsUpdate = true;
    for (let j = 0; j < 8; j++) {
      const a = (j * turn) / 8,
        c = Math.cos(a),
        s = Math.sin(a);
      for (let k = 0; k < 21; k++) {
        const u = (t * 1.72 + k / 21) % 1,
          i = (j * 21 + k) * 3,
          d = 1.01 + 0.48 * u;
        points[i] = x + d * s;
        points[i + 1] = 2.29 + 0.28 * u - 1.804 * u * u;
        points[i + 2] = z + d * c;
      }
      for (let k = 0; k < 2; k++) {
        const rad = 0.026 + 0.286 * ((t * 1.03 + j * 0.19 + 0.5 * k) % 1);
        rings.setMatrixAt(
          j * 2 + k,
          new T.Matrix4()
            .makeRotationX(-Math.PI / 2)
            .scale(new T.Vector3(rad, rad, rad))
            .setPosition(x + 1.49 * s, 0.798, z + 1.49 * c),
        );
      }
    }
    rings.instanceMatrix.needsUpdate = true;
    drops.attributes.position.needsUpdate = true;
  };
}

export function world(scene: T.Scene) {
  const f = new Forms(),
    r = random(701);
  scene.fog = new T.FogExp2(0xb09481, 0.0187);
  const sky = cloudbank();
  const flags = standards(scene),
    current = tide(scene);
  const dome = new T.Mesh(
    new T.SphereGeometry(104, 48, 48),
    new T.MeshBasicMaterial({ map: sky, side: T.BackSide, fog: false }),
  );
  scene.add(dome);
  const moon = new T.Mesh(
    new T.CircleGeometry(6.35, 48),
    new T.MeshBasicMaterial({ color: 0xffedca, fog: false }),
  );
  moon.position.set(17, 14, -74);
  scene.add(moon);
  const glow = halo('#ff9223', '61', true);
  const glint = new T.SpriteMaterial({
    map: glow,
    blending: T.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  });
  const light: Light = (x, y, z, k) => {
    const s = new T.Sprite(glint);
    s.center.set(0.5, 0.5);
    s.position.set(x, y, z);
    s.scale.set(k, k, 1);
    scene.add(s);
    return s;
  };
  light(17, 14, -72, 34);
  f.floor(4, -0.015, 1, 44, 22, 0xffffff, pavement());
  f.box(4, -1.7, 1, 43.98, 1.67, 21.98, 0x554252, 'stone');

  for (let i = 0; i < 1800; i++) {
    const x = r() * 78 - 39,
      z = r() * 66 - 33;
    f.floor(x, -1.67, z, r() * 1.75 + 0.1, 0.02 + r() * 0.06, r() < 0.12 ? 0xffab76 : 0x536473);
  }
  const row = new Forms(),
    shops = new T.Group();
  scene.add(shops);
  const lamps: T.Sprite[] = [];
  streets(
    row,
    (x, y, z, k) => {
      const lamp = light(x, y, z, k);
      lamps.push(lamp);
      return lamp;
    },
    f,
  );
  row.finish(shops);
  const basin = new Forms(),
    sculpture = new T.Group();
  const fountain = orrery(basin, sculpture, (x, y, z, k) => {
      const star = light(x, y, z, k);
      sculpture.add(star);
      return star;
    }),
    wind = garden(f, scene, light);
  basin.finish(sculpture);
  scene.add(sculpture);
  f.finish(scene);
  return (t: number, camera: T.Camera, focus: T.Vector3, visit?: import('./responses').Visit) => {
    dome.position.copy(camera.position);
    sky.offset.x = t * 0.00082;
    flags(t, camera);
    current(t);
    moon.quaternion.copy(camera.quaternion);
    shops.visible = visit?.kind === 'post' || camera.position.z > -7;
    for (const l of lamps) l.visible = shops.visible;
    const dir = camera.position.clone().sub(focus).setY(0).normalize();
    const v = new T.Vector3(-3, 0, -1.7).sub(focus).setY(0);
    sculpture.visible =
      visit?.kind === 'fountain' ||
      dir.dot(v) < 1.4 ||
      Math.abs(v.x * dir.z - v.z * dir.x) > 2.31 ||
      camera.position.distanceTo(focus) > 14;
    fountain(t);
    wind(t, camera, focus, visit);
  };
}
