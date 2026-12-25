import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// The three carriages share a single set of body, lighting and door buffers.
// All positions inside a carriage are relative to rail centre at platform level.
export function makeTrain(scene: T.Scene) {
  const station = new T.Group();
  scene.add(station);
  station.visible = false;
  station.position.z = 29;
  const lead = new T.Group(),
    car = new T.Group(),
    left = new T.Group(),
    right = new T.Group();
  const tar = 0x1a201e,
    iron = 0x414947,
    steel = 0x90968a,
    cream = 0xe0c996,
    red = 0xb6442f,
    wood = 0x674337;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#e9e6d2';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 7600; i++) {
    g.fillStyle = i % 13 ? '#32160f30' : '#210f0499';
    g.fillRect(Math.random() * 256, Math.random() * 256, i % 10 ? 1 : 3, i % 7 ? 1 : Math.random() * 18);
  }
  const dirt = new T.CanvasTexture(canvas);
  const paint = new T.MeshPhongMaterial({
    vertexColors: true,
    map: dirt,
    shininess: 7,
    specular: 0x292922,
    emissive: 0x11100d,
  });
  const lit = new T.MeshBasicMaterial({ vertexColors: true, map: dirt });
  let parts: T.BufferGeometry[] = [];
  function part(shape: T.BufferGeometry, c: number, x: number, y: number, z: number) {
    const geo = shape.index ? shape.toNonIndexed() : shape;
    const n = geo.attributes.position.count,
      cols = new Float32Array(n * 3),
      rgb = new T.Color(c);
    for (let i = 0; i < n; i++) rgb.toArray(cols, i * 3);
    geo.setAttribute('color', new T.BufferAttribute(cols, 3));
    parts.push(geo.translate(x, y, z));
  }
  function box(c: number, x: number, y: number, z: number, w: number, h: number, d: number, a = 0) {
    part(new T.BoxGeometry(w, h, d).rotateZ(a), c, x, y, z);
  }
  function batch(parent: T.Group, material: T.Material = paint) {
    parent.add(new T.Mesh(mergeGeometries(parts), material));
    for (const p of parts) p.dispose();
    parts = [];
  }
  // Rail stringers, conductor wire, sleepers and platform apron.
  box(iron, 0, 0.145, -2.89, 51, 0.29, 2.47);
  box(cream, 0, 0.299, -1.86, 51, 0.015, 0.19);
  for (let i = -25; i < 26; i++) box(tar, i, 0.31, -1.86, 0.19, 0.016, 0.195);
  for (const z of [-0.86, 0.86]) {
    box(iron, 0, -0.82, z, 850, 0.66, 0.49);
    box(steel, 0, -0.39, z, 850, 0.16, 0.1);
  }
  for (let i = -56; i <= 110; i++) box(tar, i, -0.56, 0, 0.23, 0.17, 3);
  box(iron, 0, 4.41, 0, 850, 0.045, 0.045);
  for (let x = -40; x < 100; x += 17) {
    box(iron, x, -2, 2.25, 0.18, 14, 0.18);
    box(iron, x, 4.66, 1, 0.14, 0.18, 3);
    box(wood, x, 4.53, 0, 0.15, 0.28, 0.15);
  }
  batch(station);
  // Front wall with true openings for doors and passenger windows.
  box(iron, 0, 0.308, 0, 16, 0.3, 3);
  box(tar, 0, 0.16, 0, 16.25, 0.16, 2.63);
  box(cream, 0, 1.61, 1.43, 16, 2.46, 0.12);
  box(iron, 0, 2.94, 0, 16.18, 0.25, 3.11);
  box(steel, 0, 3.105, 0, 16, 0.16, 2.56);
  box(cream, 0, 2.638, -1.42, 16, 0.41, 0.16);
  box(red, 0, 2.77, -1.514, 16, 0.075, 0.04);
  const bays = [
    [-8, -6.7, 1],
    [-5.1, 1, 4],
    [2.6, 8, 3],
  ];
  for (const [a, b, n] of bays) {
    const length = b - a,
      m = (a + b) / 2;
    box(red, m, 0.898, -1.415, length, 0.898, 0.155);
    box(cream, m, 1.24, -1.504, length, 0.24, 0.038);
    for (const y of [0.56, 0.9, 1.19]) box(y === 0.9 ? red : cream, m, y, -1.519, length, 0.036, 0.04);
    for (let k = 0; k < n; k++) {
      const w = length / n,
        x = a + w * (k + 0.5);
      box(cream, x - w / 2 + 0.074, 1.87, -1.42, 0.148, 1.17, 0.17);
      for (const d of [-1, 1]) {
        box(tar, x + d * (w / 2 - 0.124), 1.87, -1.443, 0.1, 1.118, 0.177);
        box(tar, x, 1.87 + d * 0.502, -1.443, w - 0.144, 0.101, 0.177);
      }
      box(steel, x, 2.19, -1.454, w - 0.18, 0.036, 0.16);
      box(wood, x, 1.07, 0.55, w - 0.18, 1.13, 0.4);
      box(tar, x, 0.89, 0.28, w - 0.16, 0.13, 0.69);
      box(steel, x, 1.62, 0.52, w - 0.21, 0.052, 0.4);
      box(iron, x, 1.93, 1.34, w - 0.12, 1.24, 0.132);
    }
  }
  for (const x of [-5.9, 1.8]) {
    box(iron, x, 0.39, -1.494, 1.71, 0.128, 0.32);
    for (const side of [-1, 1]) {
      box(cream, x + side * 0.808, 1.45, -1.482, 0.114, 2.02, 0.131);
      box(steel, x + side * 0.866, 1.42, -1.624, 0.034, 1.1, 0.034);
      box(steel, x + side * 0.866, 1.92, -1.558, 0.032, 0.044, 0.173);
      box(steel, x + side * 0.866, 0.885, -1.558, 0.032, 0.044, 0.173);
    }
  }
  for (const side of [-1, 1]) {
    box(cream, side * 7.94, 1.61, 0, 0.19, 2.36, 2.97);
    box(red, side * 8.045, 0.865, 0, 0.04, 0.91, 2.975);
    box(tar, side * 8.07, 1.905, 0, 0.03, 1.05, 2.56);
    box(iron, side * 6.1, -0.035, 0, 2.47, 0.24, 2.64);
    for (const x of [5.37, 6.81])
      part(new T.CylinderGeometry(0.35, 0.35, 2.38, 12).rotateX(Math.PI / 2), tar, x * side, 0.028, 0);
    box(iron, side * 3.9, 3.255, 0, 3.1, 0.24, 2);
    for (let k = 0; k < 13; k++) box(tar, side * 3.9 - 1.2 + k * 0.2, 3.38, 0, 0.084, 0.04, 1.61);
  }
  for (const s of [-1, 1]) {
    box(iron, s * 0.6, 3.83, 0, 1.73, 0.062, 0.08, s * 0.689);
    box(steel, s * 0.6, 3.83, 0.45, 1.73, 0.062, 0.08, s * 0.689);
  }
  box(iron, 0, 4.38, 0, 0.16, 0.06, 1.68);
  box(tar, -8.238, 1.5, 0, 0.42, 2.63, 2.36);
  batch(car);
  for (const [a, b, n] of bays)
    for (let j = 0; j < n; j++) {
      const w = (b - a) / n,
        x = a + (j + 0.5) * w;
      box(j === 1 ? 0x516553 : 0xb78d51, x, 1.937, 1.247, w - 0.31, 0.945, 0.04);
      box(0xffedaa, x, 2.705, 0.22, w - 0.19, 0.087, 0.326);
    }
  for (const x of [-5.9, 1.8]) {
    box(0xff4010, x + 0.664, 2.585, -1.527, 0.103, 0.125, 0.062);
    box(0xffd080, x, 2.637, 0.32, 1.32, 0.113, 0.21);
    box(0xb39a63, x, 0.466, 0, 1.576, 0.024, 2.89);
  }
  for (const s of [-1, 1])
    for (const z of [-1, 1]) {
      box(s === 1 ? 0xffe29c : 0xff2a12, s * 8.087, 0.987, z, 0.081, 0.176, 0.258);
      box(0x394941, s * 8.101, 1.908, z * 0.62, 0.03, 0.842, 1.026);
    }
  batch(car, lit);
  for (const s of [-1, 1]) {
    for (const x of [-5.9, 1.8]) {
      const u = x + s * 0.392;
      box(cream, u, 1.46, -1.318, 0.782, 2, 0.113);
      box(red, u, 0.809, -1.399, 0.776, 0.69, 0.035);
      box(tar, u, 1.822, -1.388, 0.559, 0.953, 0.045);
      box(iron, u, 1.822, -1.422, 0.467, 0.837, 0.04);
      box(tar, x + s * 0.027, 1.457, -1.424, 0.042, 2, 0.064);
    }
    batch(s < 0 ? left : right);
  }
  const sign = document.createElement('canvas');
  sign.width = 512;
  sign.height = 64;
  const ink = sign.getContext('2d')!;
  ink.fillStyle = '#161b19';
  ink.fillRect(0, 0, 512, 64);
  ink.fillStyle = '#ffdc82';
  ink.font = 'bold 47px monospace';
  ink.textAlign = 'center';
  ink.fillText('05:00  KATOWICE', 256, 49);
  const display = new T.Mesh(
    new T.PlaneGeometry(2.425, 0.303),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(sign) }),
  );
  display.position.set(-0.18, 2.621, -1.554);
  display.rotation.y = Math.PI;
  car.add(display, left, right);
  for (let i = -1; i <= 1; i++) {
    const copy = i === 0 ? car : car.clone();
    copy.position.x = i * 16.55;
    lead.add(copy);
  }
  station.add(lead);
  return {
    update(t: number) {
      station.visible = t >= 0;
      if (t < 0) return;
      const elapsed = Math.max(0, t - 3),
        x = 0.84 * elapsed ** 2;
      const moving = Math.min(1, elapsed);
      lead.position.set(x, moving * (0.011 * Math.sin(x * 3) + 0.009 * Math.cos(13 * t)), 0);
      lead.rotation.x = moving * 0.011 * Math.sin(10 * t);
      const slide = 1 - T.MathUtils.smoothstep(t, 2, 2.88);
      for (const coach of lead.children) {
        const n = coach.children.length;
        coach.children[n - 2].position.x = -0.804 * slide;
        coach.children[n - 1].position.x = 0.804 * slide;
      }
    },
  };
}
