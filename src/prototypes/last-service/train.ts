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
    brass = 0xc79f60,
    navy = 0x34406d,
    wood = 0x71374a;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#e9e6d2';
  g.fillRect(0, 0, 256, 256);
  let seed = 43;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 7600; i++) {
    g.fillStyle = i % 13 ? '#32160f30' : '#210f0499';
    g.fillRect(random() * 256, random() * 256, i % 10 ? 1 : 3, i % 7 ? 1 : random() * 18);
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
  function ring(x: number, y: number, z: number, r: number, t: number, c = brass) {
    part(new T.TorusGeometry(r, t, 6, 24), c, x, y, z);
  }
  function disc(x: number, y: number, z: number, r: number, c: number) {
    part(new T.CircleGeometry(r, 24).rotateY(Math.PI), c, x, y, z);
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
  box(navy, 0, 2.77, -1.514, 16, 0.075, 0.04);
  box(navy, 0, 2.91, -1.511, 16.14, 0.18, 0.16);
  for (const y of [2.74, 2.826, 2.98]) box(brass, 0, y, -1.584, 16.1, 0.026, 0.035);
  box(brass, -0.18, 2.613, -1.524, 2.49, 0.362, 0.044);
  const bays = [
    [-8, -6.7, 1],
    [-5.1, 1, 4],
    [2.6, 8, 3],
  ];
  for (const [a, b, n] of bays) {
    const length = b - a,
      m = (a + b) / 2;
    box(navy, m, 0.898, -1.415, length, 0.898, 0.155);
    box(cream, m, 1.24, -1.504, length, 0.24, 0.038);
    for (const y of [0.56, 0.9, 1.19]) box(y === 0.9 ? brass : cream, m, y, -1.519, length, 0.036, 0.04);
    box(brass, m, 1.322, -1.537, length, 0.064, 0.081);
    box(wood, m, 1.242, -1.532, length, 0.037, 0.052);
    for (let k = 0; k < n; k++) {
      const w = length / n,
        x = a + w * (k + 0.5);
      box(cream, x - w / 2 + 0.074, 1.87, -1.42, 0.148, 1.17, 0.17);
      for (const d of [-1, 1]) {
        box(tar, x + d * (w / 2 - 0.124), 1.87, -1.443, 0.1, 1.118, 0.177);
        box(tar, x, 1.87 + d * 0.502, -1.443, w - 0.144, 0.101, 0.177);
      }
      // Brass rebates edge the open windows. Velvet drapes are gathered halfway down.
      for (const d of [-1, 1]) {
        box(brass, x + d * (w / 2 - 0.106), 1.89, -1.537, 0.029, 1.076, 0.019);
        box(brass, x, 1.89 + d * 0.523, -1.537, w - 0.21, 0.029, 0.019);
        const rail = x + d * (w / 2 - 0.2);
        for (let l = 0; l < 4; l++) {
          const u = rail - d * l * 0.039;
          box(l % 2 ? navy : 0x54618a, u, 2.046, -1.225, 0.068, 0.76, 0.063, d * l * 0.063);
          box(l % 2 ? navy : 0x54618a, u, 1.502, -1.225, 0.068, 0.323, 0.063, -d * l * 0.131);
        }
        box(brass, rail, 1.656, -1.262, 0.21, 0.046, 0.052);
        for (const y of [0.659, 1.039]) disc(x + d * (w / 2 - 0.084), y, -1.504, 0.019, brass);
        box(brass, x + d * (w / 2 - 0.084), 0.852, -1.503, 0.015, 0.266, 0.018);
      }
      // The same winged punch as the viaduct validators.
      for (let i = 0; i < 3; i++)
        box(brass, x, 0.852 + i * 0.047, -1.544, 0.54 + i * 0.104, 0.022, 0.024);
      disc(x, 0.893, -1.56, 0.132, navy);
      ring(x, 0.893, -1.57, 0.102, 0.016);
      box(brass, x, 0.893, -1.57, 0.071, 0.071, 0.017, Math.PI / 4);
      box(steel, x, 2.19, -1.454, w - 0.18, 0.036, 0.16);
      box(wood, x, 1.07, 0.55, w - 0.18, 1.13, 0.4);
      box(tar, x, 0.89, 0.28, w - 0.16, 0.13, 0.69);
      box(steel, x, 1.62, 0.52, w - 0.21, 0.052, 0.4);
      box(iron, x, 1.93, 1.34, w - 0.12, 1.24, 0.132);
    }
  }
  for (const x of [-5.9, 1.8]) {
    box(navy, x, 2.615, -1.518, 1.613, 0.332, 0.058);
    box(brass, x, 2.444, -1.531, 1.713, 0.052, 0.103);
    for (const side of [-1, 1]) {
      ring(x + side * 0.631, 2.609, -1.563, 0.076, 0.024);
      box(brass, x + side * 0.786, 1.454, -1.556, 0.035, 1.996, 0.022);
      box(wood, x + side * 0.741, 1.512, 1.31, 0.064, 2.181, 0.21);
    }
    box(wood, x, 1.664, 1.318, 1.446, 1.313, 0.162);
    box(brass, x, 1.664, 1.212, 1.331, 1.207, 0.068);
    box(brass, x, 0.41, -1.652, 1.643, 0.04, 0.018);
    box(iron, x, 0.39, -1.494, 1.71, 0.128, 0.32);
    for (const side of [-1, 1]) {
      box(cream, x + side * 0.808, 1.45, -1.482, 0.114, 2.02, 0.131);
      box(brass, x + side * 0.866, 1.42, -1.624, 0.034, 1.1, 0.034);
      box(brass, x + side * 0.866, 1.92, -1.558, 0.032, 0.044, 0.173);
      box(brass, x + side * 0.866, 0.885, -1.558, 0.032, 0.044, 0.173);
    }
  }
  for (const side of [-1, 1]) {
    box(cream, side * 7.94, 1.61, 0, 0.19, 2.36, 2.97);
    box(navy, side * 8.045, 0.865, 0, 0.04, 0.91, 2.975);
    box(tar, side * 8.07, 1.905, 0, 0.03, 1.05, 2.56);
    box(iron, side * 6.1, -0.035, 0, 2.47, 0.24, 2.64);
    for (const x of [5.37, 6.81])
      part(new T.CylinderGeometry(0.35, 0.35, 2.38, 12).rotateX(Math.PI / 2), tar, x * side, 0.028, 0);
    for (const x of [5.37, 6.81]) {
      ring(x * side, 0.028, -1.195, 0.289, 0.031, steel);
      part(
        new T.CylinderGeometry(0.14, 0.14, 0.26, 12).rotateX(Math.PI / 2),
        iron,
        x * side,
        0.028,
        -1.326,
      );
      disc(x * side, 0.028, -1.46, 0.094, brass);
    }
    box(steel, side * 6.09, 0.03, -1.364, 1.493, 0.091, 0.063);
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
      box(j === 1 ? 0x98876b : 0xe7b76e, x, 1.937, 1.247, w - 0.31, 0.945, 0.04);
      box(0xffedaa, x, 2.705, 0.22, w - 0.19, 0.087, 0.326);
    }
  for (const x of [-5.9, 1.8]) {
    for (const side of [-1, 1]) disc(x + side * 0.631, 2.609, -1.565, 0.063, 0xffdc8f);
    box(0xffe8b4, x, 2.597, -1.55, 0.76, 0.069, 0.037);
    box(0xe4b875, x, 1.664, 1.168, 1.256, 1.101, 0.038);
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
      box(navy, u, 0.809, -1.399, 0.776, 0.69, 0.035);
      box(navy, u, 1.769, -1.383, 0.724, 1.236, 0.014);
      for (const y of [0.56, 0.9, 1.19, 1.327, 2.31]) box(brass, u, y, -1.416, 0.766, 0.031, 0.013);
      ring(u, 1.815, -1.403, 0.271, 0.028);
      ring(u, 1.815, -1.401, 0.316, 0.009);
      ring(u, 1.815, -1.403, 0.236, 0.012, tar);
      box(brass, u - s * 0.21, 1.205, -1.43, 0.047, 0.322, 0.034);
      for (let j = 0; j < 12; j++)
        disc(
          u + 0.304 * Math.cos((Math.PI * j) / 6),
          1.815 + 0.304 * Math.sin((Math.PI * j) / 6),
          -1.404,
          0.009,
          cream,
        );
      box(tar, x + s * 0.027, 1.457, -1.424, 0.042, 2, 0.064);
    }
    batch(s < 0 ? left : right);
    for (const x of [-5.9, 1.8]) disc(x + s * 0.392, 1.815, -1.399, 0.23, 0xd9b57c);
    batch(s < 0 ? left : right, lit);
  }
  const sign = document.createElement('canvas');
  sign.width = 512;
  sign.height = 64;
  const ink = sign.getContext('2d')!;
  const notice = new T.CanvasTexture(sign);
  let showing = '';
  function board(line: string) {
    if (showing === line) return;
    showing = line;
    ink.fillStyle = '#070924';
    ink.fillRect(0, 0, 512, 64);
    ink.fillStyle = '#f9dc98';
    ink.font = 'bold 47px monospace';
    ink.textAlign = 'center';
    ink.fillText(line, 256, 49);
    ink.fillStyle = '#070924b8';
    ink.fillRect(0, 31, 512, 2);
    notice.needsUpdate = true;
  }
  const display = new T.Mesh(new T.PlaneGeometry(2.425, 0.303), new T.MeshBasicMaterial({ map: notice }));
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
    update(t: number, aired = false) {
      station.visible = t >= 0;
      if (t < 0) return;
      board(t > 1.25 && t < 3.75 ? (aired ? '46 NAMES ON FILE' : '01 NAME ON FILE') : '05:00  KATOWICE');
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
