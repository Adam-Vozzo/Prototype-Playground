import * as T from 'three';
import type { Hillside } from './hillside';

type Treat = { x: number; y: number; z: number };
const tau = Math.PI * 2;
const glintOffsets = [
  [-0.46, -0.18],
  [0.45, 0.16],
  [0.25, -0.31],
];

// Stamp a single texture for the three baked bones. The edge of the stamp
// follows the pastry cutter, including the notches at either end.
function biscuit() {
  const cutter = new T.Shape();
  cutter.moveTo(-0.16, 0.092);
  for (const s of [1, -1]) {
    cutter.lineTo(s * 0.16, s * 0.092);
    cutter.bezierCurveTo(s * 0.22, s * 0.092, s * 0.217, s * 0.194, s * 0.31, s * 0.194);
    cutter.bezierCurveTo(s * 0.413, s * 0.194, s * 0.452, s * 0.08, s * 0.38, s * 0.018);
    cutter.quadraticCurveTo(s * 0.359, 0, s * 0.38, -s * 0.018);
    cutter.bezierCurveTo(s * 0.452, -s * 0.08, s * 0.413, -s * 0.194, s * 0.31, -s * 0.194);
    cutter.bezierCurveTo(s * 0.217, -s * 0.194, s * 0.22, -s * 0.092, s * 0.16, -s * 0.092);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 192;
  const c = canvas.getContext('2d')!;
  c.setTransform(384, 0, 0, 384, 192, 96);
  c.fillStyle = '#ffc34d';
  c.fillRect(-0.5, -0.25, 1, 0.5);
  c.beginPath();
  for (const p of cutter.getPoints(12)) c.lineTo(p.x, p.y);
  c.closePath();
  c.lineJoin = 'round';
  c.strokeStyle = '#cc6423';
  c.lineWidth = 0.045;
  c.stroke();
  c.strokeStyle = '#fff5a4';
  c.lineWidth = 0.026;
  c.stroke();

  function oval(x: number, z: number, w: number, h: number, a: number, colour: string) {
    c.beginPath();
    c.ellipse(x, z, w, h, a, 0, tau);
    c.fillStyle = colour;
    c.fill();
  }
  let seed = 743;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) {
    oval(rand() - 0.5, rand() * 0.5 - 0.25, rand() * 0.006, 0.003, i, i % 2 ? '#9e461051' : '#fffaac70');
  }
  // A light lip just below each indentation keeps the paw readable at ~50 px.
  for (const offset of [0.009, 0]) {
    const ink = offset ? '#ffe992' : '#83380f';
    for (const s of [-1, 1]) {
      oval(s * 0.019, 0.025 + offset, 0.037, 0.028, 0.5 * s, ink);
      oval(s * 0.023, -0.04 + offset, 0.018, 0.023, 0.15 * s, ink);
      oval(s * 0.065, -0.022 + offset, 0.016, 0.021, 0.5 * s, ink);
      for (const z of [-0.096, 0.096]) oval(s * 0.308, z + offset, 0.018, 0.018, 0, '#b35417');
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const geometry = new T.ExtrudeGeometry(cutter, {
    depth: 0.07,
    bevelSegments: 3,
    bevelSize: 0.024,
    bevelThickness: 0.025,
    curveSegments: 8,
  }).rotateX(-Math.PI / 2);
  const { position, uv } = geometry.attributes;
  const colours = new Float32Array(position.count * 3);
  const crust = new T.Color(0xc97948),
    face = new T.Color(0xffffff);
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, 0.5 + position.getX(i), 0.5 - 2 * position.getZ(i));
    (position.getY(i) < 0.071 ? crust : face).toArray(colours, i * 3);
  }
  geometry.setAttribute('color', new T.BufferAttribute(colours, 3));
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.64 }));
  mesh.castShadow = true;
  return mesh;
}

function halo() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const c = canvas.getContext('2d')!;
  const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
  g.addColorStop(0, '#652908ac');
  g.addColorStop(0.31, '#85401480');
  g.addColorStop(0.48, '#ffd6498f');
  g.addColorStop(1, '#ffc40000');
  c.fillStyle = g;
  c.fillRect(0, 0, 96, 96);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const glow = new T.Mesh(
    new T.PlaneGeometry(1.6, 1.16).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  glow.position.y = 0.018;
  return glow;
}

export function makeBiscuits(treats: readonly Treat[]) {
  const root = new T.Group(),
    bone = biscuit(),
    glow = halo();
  const items = treats.map(({ x, y, z }, i) => {
    const group = new T.Group(),
      snack = bone.clone();
    group.add(snack, glow.clone());
    group.position.set(x, y, z);
    group.rotation.y = i % 2 ? -0.38 : 0.34;
    root.add(group);
    return { group, snack, eaten: -Infinity };
  });
  // Two small shared batches cover idle glints and all simultaneous bursts.
  const star = new T.Shape();
  star.moveTo(0, 1);
  star.quadraticCurveTo(0.09, 0.12, 0.77, 0);
  star.quadraticCurveTo(0.09, -0.12, 0, -1);
  star.quadraticCurveTo(-0.09, -0.12, -0.77, 0);
  star.quadraticCurveTo(-0.09, 0.12, 0, 1);
  const glints = new T.InstancedMesh(
    new T.ShapeGeometry(star, 4).rotateX(-1.24),
    new T.MeshBasicMaterial({ color: 0xfffed0 }),
    treats.length * 4,
  );
  const crumbs = new T.InstancedMesh(
    new T.IcosahedronGeometry(1),
    new T.MeshLambertMaterial({ color: 0xffbf3a }),
    treats.length * 11,
  );
  glints.frustumCulled = crumbs.frustumCulled = false;
  root.add(glints, crumbs);
  const matrix = new T.Matrix4();
  function update(t: number, found: ReadonlySet<number>, reduced: boolean, park: Hillside) {
    glints.count = crumbs.count = 0;
    items.forEach((item, i) => {
      const { group, snack } = item;
      const { x, y, z, ride } = park.treats[i];
      group.position.set(x, y, z);
      if (ride === 'wheel') group.rotation.y = -0.38 - park.spin;
      if (ride === 'beam') group.rotation.z = park.tilt;
      const phase = reduced ? 0 : 3.5 * t + 2 * i;
      group.visible = !found.has(i);
      if (group.visible) {
        item.eaten = Infinity;
        snack.position.y = 0.157 + 0.045 * Math.sin(phase);
        snack.rotation.z = 0.055 * Math.cos(phase);
        for (let j = 0; j < glintOffsets.length; j++) {
          const [dx, dz] = glintOffsets[j];
          const size = reduced ? 0.082 : 0.068 * (1 + Math.sin(phase + 2.1 * j));
          glints.setMatrixAt(
            glints.count++,
            matrix.makeScale(size, size, size).setPosition(x + dx, y + 0.24, z + dz),
          );
        }
        return;
      }
      // Already-collected treats stay gone when switching dog models.
      if (item.eaten === Infinity) item.eaten = reduced ? -Infinity : t;
      const u = (t - item.eaten) / 0.54;
      if (reduced || u >= 1 || u < 0) return;
      for (let k = 0; k < 15; k++) {
        const a = (k < 4 ? (k * tau) / 4 + 0.7 : 2.4 * k) + i;
        const r = (0.17 + 0.68 * u) * (0.72 + (k % 4) * 0.14);
        const h = 0.22 + u * ((1 - u) * (1.4 + (k % 3)) - 0.18);
        const batch = k < 4 ? glints : crumbs;
        const size = (batch === crumbs ? 0.063 : 0.157) * (1 - u * u);
        batch.setMatrixAt(
          batch.count++,
          matrix.makeScale(size, size, size).setPosition(x + r * Math.cos(a), y + h, z + r * Math.sin(a)),
        );
      }
    });
    for (const batch of [glints, crumbs]) {
      batch.visible = batch.count > 0;
      if (batch.visible) batch.instanceMatrix.needsUpdate = true;
    }
  }
  return { root, update };
}
