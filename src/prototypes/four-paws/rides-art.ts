import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { seesaw, spinner } from './hillside';

const pine = 0x226963,
  gold = 0xffb522,
  coral = 0xee5541,
  cream = 0xffefc5,
  steel = 0xc7d0c9;

// The grain runs along the seesaw and changes with the direction of
// each roundabout panel. The fittings use the plain corner of this map.
function enamel() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d')!;
  let seed = 121;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.fillStyle = '#fff';
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const x = rand() * 290 - 15,
      y = rand() * 256;
    c.fillStyle = i % 4 ? '#4c231615' : '#371b1226';
    c.beginPath();
    c.ellipse(x, y, 0.5 + rand() ** 3 * 17, 0.25 + rand() * 0.61, 0.014 * Math.sin(y), 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#fff';
  c.fillRect(0, 0, 26, 26);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}

// Each moving part is a single mesh. Its local origin sits on the play
// surface so a planted foot and its plank rotate about exactly the same point.
export function makeRides() {
  const root = new T.Group(),
    wheel = new T.Group(),
    beam = new T.Group();
  wheel.position.set(spinner.x, spinner.y, spinner.z);
  beam.position.set(seesaw.x, seesaw.y, seesaw.z);
  root.add(wheel, beam);
  const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.53, map: enamel() });
  const parts: T.BufferGeometry[] = [];
  function add(shape: T.BufferGeometry, colour: number, x: number, y: number, z: number, grain?: number) {
    const part = shape.index ? shape.toNonIndexed() : shape;
    const n = part.attributes.position.count,
      colours = new Float32Array(n * 3),
      tint = new T.Color(colour);
    const { uv, position } = part.attributes;
    for (let j = 0; j < n; j++) {
      tint.toArray(colours, 3 * j);
      if (grain === undefined) uv.setXY(j, 0.05, 0.95);
      else {
        const u = position.getX(j) + x,
          v = position.getZ(j) + z;
        uv.setXY(
          j,
          (u * Math.cos(grain) + v * Math.sin(grain)) * 0.6,
          v * Math.cos(grain) - u * Math.sin(grain),
        );
      }
    }
    part.setAttribute('color', new T.BufferAttribute(colours, 3));
    parts.push(part.translate(x, y, z));
  }
  function batch(parent: T.Group) {
    const mesh = new T.Mesh(mergeGeometries(parts), paint);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    parts.length = 0;
  }
  function disc(colour: number, x: number, y: number, z: number, r: number, h: number, n = 12) {
    add(new T.CylinderGeometry(r, r, h, n), colour, x, y, z);
  }
  function bolt(x: number, y: number, z: number) {
    disc(0x59463f, x, y + 0.003, z, 0.043, 0.009);
    add(new T.SphereGeometry(0.036, 8, 4).scale(1, 0.62, 1), steel, x, y + 0.008, z);
  }
  // Form a bent steel rail from the two sockets and a curved hand grip.
  function rail(points: T.Vector3[], colour: number) {
    const curve = new T.CatmullRomCurve3(points);
    add(new T.TubeGeometry(curve, 28, 0.052, 8), colour, 0, 0, 0);
    for (const p of [points[0], points[points.length - 1]]) {
      disc(pine, p.x, 0.018, p.z, 0.104, 0.04);
      disc(steel, p.x, 0.047, p.z, 0.085, 0.025);
    }
  }
  const r = spinner.r;
  disc(pine, 0, -0.102, 0, r, 0.136, 64);
  disc(cream, 0, -0.069, 0, r + 0.006, 0.045, 64);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const wedge = new T.CylinderGeometry(
      r,
      r,
      0.042,
      8,
      1,
      false,
      a - Math.PI / 8 + 0.004,
      Math.PI / 4 - 0.008,
    );
    add(wedge, i % 2 ? 0xffcf55 : 0x4abfc0, 0, -0.021, 0, Math.PI / 2 - a);
    for (const t of [a - 0.28, a + 0.28]) bolt((r - 0.108) * Math.sin(t), 0, (r - 0.108) * Math.cos(t));
  }
  // A paw on an enamel hub and two curved safety bars make the spin legible.
  disc(cream, 0, 0.006, 0, 0.451, 0.014, 36);
  disc(coral, 0, 0.018, 0, 0.412, 0.016, 36);
  add(new T.SphereGeometry(1, 14, 6).scale(0.162, 0.018, 0.122), cream, 0, 0.026, 0.089);
  for (const sign of [-1, 1]) {
    disc(cream, sign * 0.086, 0.032, -0.137, 0.071, 0.02);
    disc(cream, sign * 0.217, 0.032, -0.021, 0.059, 0.02);
    const points = [
      [-0.66, 0],
      [-0.66, 0.32],
      [-0.625, 0.43],
      [-0.54, 0.478],
      [-0.28, 0.49],
      [0, 0.49],
      [0.28, 0.49],
      [0.54, 0.478],
      [0.625, 0.43],
      [0.66, 0.32],
      [0.66, 0],
    ];
    rail(
      points.map(([a, y]) => new T.Vector3((r - 0.19) * Math.sin(a), y, sign * (r - 0.19) * Math.cos(a))),
      gold,
    );
  }
  batch(wheel);

  const { half, width } = seesaw,
    edge = width / 2;
  // The seats and treads are flush, even at the limit of the rocker.
  const seat = 1.11,
    thickness = 0.112,
    centre = half - seat;
  for (let j = -2; j <= 2; j++) {
    add(
      new RoundedBoxGeometry(centre * 2, 0.132, width / 5 - 0.009, 1, 0.019),
      j % 2 ? 0x76c6a4 : 0x89d7b4,
      0,
      -0.066,
      (j * width) / 5,
      0,
    );
    for (const s of [-1, 1]) bolt(s * (centre - 0.119), 0, (j * width) / 5);
  }
  for (const s of [-1, 1]) {
    const cx = s * (half - seat / 2);
    add(
      new RoundedBoxGeometry(seat, 0.33, width, 2, 0.155).scale(1, thickness / 0.33, 1),
      s < 0 ? coral : 0x4594cd,
      cx,
      -thickness / 2,
      0,
    );
    for (const k of [-1, 1]) {
      const x = cx + k * 0.37;
      for (const z of [-0.62, 0.62]) bolt(x, 0, z);
      // Keep the little grab hoops on the edges so the centre is walkable.
      rail(
        [
          [-0.32, 0],
          [-0.32, 0.24],
          [-0.27, 0.34],
          [-0.17, 0.37],
          [0.17, 0.37],
          [0.27, 0.34],
          [0.32, 0.24],
          [0.32, 0],
        ].map(([dx, y]) => new T.Vector3(s * (centre + 0.03) + dx, y, k * (edge - 0.065))),
        gold,
      );
    }
  }
  for (const k of [-1, 1]) {
    add(new RoundedBoxGeometry(3.69, 0.125, 0.12, 1, 0.026), pine, 0, -0.163, k * 0.65);
    add(new T.BoxGeometry(0.036, 0.004, width - 0.03), cream, k * 0.105, 0.001, 0);
  }
  batch(beam);

  // The base and the two sides of the fulcrum stay fixed as the rides move.
  disc(pine, spinner.x, 0.38, spinner.z, 0.61, 0.29, 24);
  const { x, y, z } = seesaw;
  for (const s of [-1, 1]) {
    const side = z + s * (edge + 0.127);
    add(
      new T.CylinderGeometry(0.054, 0.054, 0.18, 12).rotateX(Math.PI / 2),
      steel,
      x,
      y - 0.054,
      z + s * edge,
    );
    add(new RoundedBoxGeometry(0.84, 0.13, 0.218, 1, 0.04), pine, x, 0.304, side);
    for (const k of [-1, 1]) {
      add(
        new RoundedBoxGeometry(0.209, 0.62, 0.176, 1, 0.043).rotateZ(k * 0.48),
        gold,
        x + k * 0.126,
        0.546,
        side,
      );
    }
    for (const [radius, offset, depth, colour] of [
      [0.208, 0, 0.192, gold],
      [0.128, 0.108, 0.05, pine],
      [0.082, 0.14, 0.04, steel],
    ]) {
      add(
        new T.CylinderGeometry(radius, radius, depth, 16).rotateX(Math.PI / 2),
        colour,
        x,
        y,
        side + s * offset,
      );
    }
  }
  batch(root);
  return { root, wheel, beam };
}
