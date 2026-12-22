import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { course } from './game';

const tau = Math.PI * 2;
const { cos, sin } = Math;
const border = (x: number, side: number) =>
  side < 0 ? -2.59 + 0.36 * sin(1.2 * x - 0.4) : 2.3 + 0.28 * cos(1.21 * x + 0.8);

// Bake the path, lawn, canopy shade and ambient contact into one ground map.
// Coordinates in this drawing are world metres in the X,Z plane.
function ground(root: T.Group, random: () => number) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 256;
  const lawn = tile.getContext('2d')!;
  lawn.fillStyle = '#8fb950';
  lawn.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4700; i++) {
    const x = random() * 256,
      z = random() * 256;
    lawn.fillStyle = ['#426a3445', '#f2f68e51', '#08613e30', '#ffffff20'][i % 4];
    lawn.beginPath();
    lawn.ellipse(x, z, 0.8, 1 + random() * 2.4, random() * Math.PI, 0, tau);
    lawn.fill();
  }
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = ctx.createPattern(tile, 'repeat')!;
  ctx.fillRect(0, 0, 2048, 1024);
  const density = canvas.width / 28;
  ctx.setTransform(density, 0, 0, density, 7 * density, 7 * density);
  function shade(x: number, z: number, w: number, h: number, strength = 0.4, tint = '53,32,42') {
    ctx.save();
    ctx.translate(x, z);
    ctx.scale(w, h);
    const grad = ctx.createRadialGradient(0, 0, 0.12, 0, 0, 1);
    grad.addColorStop(0, `rgba(${tint},${strength})`);
    grad.addColorStop(1, `rgba(${tint},0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  for (let i = 0; i < 300; i++)
    shade(
      random() * 28 - 7,
      random() * 14 - 7,
      random() + 0.4,
      random() + 0.3,
      0.14,
      i % 2 ? '255,241,135' : '12,90,44',
    );
  ctx.save();
  ctx.beginPath();
  for (let n = -40; n <= 174; n++) ctx.lineTo(n / 10, border(n / 10, -1));
  ctx.bezierCurveTo(19.5, -2.2, 19.4, 2.5, 17.4, border(17.4, 1));
  for (let n = 174; n >= -40; n--) ctx.lineTo(n / 10, border(n / 10, 1));
  ctx.bezierCurveTo(-5.8, 2.6, -5.65, -2.5, -4, border(-4, -1));
  ctx.closePath();
  ctx.lineWidth = 0.13;
  ctx.strokeStyle = '#6976307a';
  ctx.stroke();
  ctx.clip();
  ctx.fillStyle = '#e78277';
  ctx.fillRect(-6, -4, 26, 8);
  ctx.lineWidth = 0.082;
  ctx.strokeStyle = '#ffdfb1';
  ctx.beginPath();
  ctx.moveTo(-6, -1.45);
  ctx.bezierCurveTo(-3, -3, -2.82, 0.56, -0.32, 1.24);
  ctx.bezierCurveTo(2.2, 2, 6.79, -4.17, 9.6, -1.8);
  ctx.bezierCurveTo(13, 1.3, 16, 1.7, 19, 1.08);
  ctx.lineTo(19, 4);
  ctx.lineTo(-6, 4);
  ctx.fillStyle = '#77b5c6';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(2.8, 3.1);
  ctx.bezierCurveTo(5.25, -0.7, 8.55, -2.2, 10.74, 0.53);
  ctx.bezierCurveTo(13.68, 4.2, 15, -0.85, 20, -1.7);
  ctx.lineTo(20, 4);
  ctx.lineTo(2.8, 4);
  ctx.fillStyle = '#f1aa78';
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffb888';
  ctx.beginPath();
  ctx.ellipse(0.08, -0.37, 2.59, 2.02, -0.23, 0, tau);
  ctx.fill();
  ctx.lineWidth = 0.06;
  ctx.stroke();
  for (const p of course) shade(p.x, p.z, p.w * 0.72 + 0.15, p.d * 0.72, 0.46 / (1 + p.y));
  shade(-3.35, -0.88, 1.31, 1.19);
  shade(-3.35, 1.08, 0.78, 1.08);
  ctx.restore();

  // Groups of overlapping dappled shadows, cast across the edges of the path.
  const blot = document.createElement('canvas');
  blot.width = blot.height = 32;
  const paint = blot.getContext('2d')!;
  const alpha = paint.createRadialGradient(16, 16, 4, 16, 16, 16);
  alpha.addColorStop(0, '#1b294524');
  alpha.addColorStop(1, '#1b294500');
  paint.fillStyle = alpha;
  paint.fillRect(0, 0, 32, 32);
  for (let x = -4.92; x < 19; x += 3.15) {
    for (const side of [-1, 1]) {
      const z = border(x, side) + side * 0.57;
      shade(x, z, 1.64, 1.56, 0.14, '19,34,55');
      for (let n = 0; n < 32; n++) {
        const px = x + (random() - 0.5) * 2.9;
        const pz = z + (random() - 0.5) * 2.35;
        for (let j = 0; j < 8; j++)
          ctx.drawImage(
            blot,
            px + random() * 0.54 - 0.41,
            pz + random() * 0.51 - 0.38,
            0.16 + random() * 0.27,
            0.17 + random() * 0.18,
          );
      }
    }
  }
  function plane(source: HTMLCanvasElement, scale: number, y: number, repeat: number) {
    const map = new T.CanvasTexture(source);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(repeat, (repeat * 0.5 * source.width) / source.height);
    const mesh = new T.Mesh(new T.PlaneGeometry(scale, scale / 2), new T.MeshLambertMaterial({ map }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(7, y, 0);
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  plane(tile, 70, -0.004, 20);
  plane(canvas, 28, 0, 1);
  return {
    shade,
    finish() {
      const grain = document.createElement('canvas');
      grain.width = grain.height = 256;
      const grainCtx = grain.getContext('2d')!;
      const image = grainCtx.createImageData(256, 256);
      for (let i = 0; i < image.data.length; i += 4) {
        image.data[i] = image.data[i + 1] = image.data[i + 2] = random() * 255;
        image.data[i + 3] = 255;
      }
      grainCtx.putImageData(image, 0, 0);
      ctx.resetTransform();
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = 0.105;
      ctx.fillStyle = ctx.createPattern(grain, 'repeat')!;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    },
  };
}

// Extrude an upturned cross-section along a smooth descent. The lips
// gradually flatten and flare out where the slide meets the mat.
function slide() {
  const points = [
    [-0.52, -0.04],
    [-0.54, 0],
    [-0.54, 0.18],
    [-0.52, 0.21],
    [-0.49, 0.22],
    [-0.46, 0.21],
    [-0.44, 0.18],
    [-0.43, 0.06],
    [-0.41, 0.025],
    [-0.37, 0.004],
    [-0.29, 0],
  ];
  points.push(
    ...points
      .slice()
      .reverse()
      .map(([x, y]) => [-x, y]),
  );
  points.push([0.48, -0.073], [-0.48, -0.073]);
  const positions: number[] = [],
    indices: number[] = [];
  const steps = 38,
    stride = points.length;
  for (let j = 0; j <= steps; j++) {
    const f = j / steps;
    const z = -0.26 + 1.98 * f;
    const y = 0.97 - 0.83 * T.MathUtils.smoothstep(f, 0, 0.92);
    const lip = T.MathUtils.smoothstep(f, 0.76, 1);
    for (const [i, [u, v]] of points.entries()) {
      positions.push(
        u * (1 + 0.06 * lip),
        y + v * (v > 0 ? 1 - 0.68 * lip : 1),
        z - Math.pow(u / 0.54, 6) * 0.122 * lip,
      );
      if (j === steps) continue;
      const a = j * stride + i,
        b = j * stride + ((i + 1) % stride);
      indices.push(a, a + stride, b, b, a + stride, b + stride);
    }
  }
  const end = stride * steps;
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(
    points.map(([x, y]) => new T.Vector2(x, y)),
    [],
  ))
    indices.push(a, c, b, end + a, end + b, end + c);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function leaf(rounded = false) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      rounded
        ? [
            0, 0, 0, -0.32, 0.16, 0.49, -0.26, 0.21, 0.89, 0, 0.17, 1, 0.26, 0.21, 0.89, 0.32, 0.16, 0.49, 0,
            0.29, 0.54,
          ]
        : [
            0, 0, 0, -0.41, 0.16, 0.28, -0.32, 0.21, 0.63, 0, 0.17, 1, 0.32, 0.21, 0.63, 0.41, 0.16, 0.28, 0,
            0.29, 0.45,
          ],
      3,
    ),
  );
  geometry.setIndex([0, 1, 6, 1, 2, 6, 2, 3, 6, 3, 4, 6, 4, 5, 6, 5, 0, 6]);
  geometry.computeVertexNormals();
  return geometry;
}

export function makePark() {
  const root = new T.Group();
  let state = 1229;
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const { shade, finish } = ground(root, random);
  const box = new RoundedBoxGeometry(1, 1, 1, 1, 0.12);
  const drum = new T.CylinderGeometry(1, 1, 1, 16);
  const sphere = new T.IcosahedronGeometry(1);
  const petal = leaf(true),
    blade = leaf();
  const foliage = new T.MeshLambertMaterial({ side: T.DoubleSide });
  const painted = new T.MeshStandardMaterial({ roughness: 0.68 });
  const glossy = new T.MeshStandardMaterial({ roughness: 0.28 });

  // Static batches keep thousands of petals, pegs and planks inexpensive.
  const batches = new Map<T.BufferGeometry, { matrix: T.Matrix4; color: number }[][]>();
  const transform = new T.Object3D();
  function add(
    geometry: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    w = 1,
    h = 1,
    d = 1,
    yaw = 0,
    pitch = 0,
    roll = 0,
  ) {
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.rotation.set(pitch, yaw, roll, 'YXZ');
    transform.updateMatrix();
    // Split the densest batches down the course for camera and shadow culling.
    const zone =
      geometry === box || geometry === sphere || geometry === petal || geometry === blade
        ? x < 5.8
          ? 0
          : x < 12
            ? 1
            : 2
        : 0;
    if (!batches.has(geometry)) batches.set(geometry, [[], [], []]);
    batches.get(geometry)![zone].push({ matrix: transform.matrix.clone(), color });
  }
  const teal = 0x6ab9a1,
    wood = 0xd48b55,
    lightWood = 0xf6b970;
  const paints = [0x7ab6da, 0xffce56, 0xfff5d7, 0x8dceaa];
  const slideX = -3.35;
  const shell = slide();
  add(shell, 0xffc427, slideX, 0, 0);
  for (let i = 0; i < 8; i++) {
    const z = -1.46 + i * 0.162;
    add(box, i % 2 ? 0xe59c60 : 0xe9a76f, slideX, 0.91, z, 1.54, 0.1, 0.155);
    for (const side of [-1, 1]) add(drum, 0xc8c0a3, slideX + side * 0.59, 0.962, z, 0.016, 0.009, 0.016);
  }
  for (const side of [-1, 1]) {
    const x = slideX + side * 0.715;
    for (const z of [-1.48, -0.32]) {
      add(drum, wood, x, 0.74, z, 0.114, 1.48, 0.114);
      add(drum, teal, x, 1.36, z, 0.119, 0.11, 0.119);
      add(drum, lightWood, x, 1.481, z, 0.104, 0.014, 0.104);
      add(drum, 0xe3a160, x, 1.49, z, 0.069, 0.006, 0.069);
      add(drum, 0xfbc284, x, 1.496, z, 0.058, 0.007, 0.058);
      shade(x, z, 0.3, 0.29);
    }
    add(box, wood, x, 0.85, -0.9, 0.125, 0.14, 1.34);
    for (let i = 0; i < 4; i++) add(box, teal, x, 1.13, -1.27 + i * 0.244, 0.076, 0.5, 0.146);
    add(box, 0xf9b977, x, 1.36, -0.91, 0.134, 0.12, 1.12);
    add(box, wood, slideX + side * 0.435, 0.43, -1.81, 0.084, 1.19, 0.084, 0, 0.62);
  }
  for (let i = 0; i < 4; i++)
    add(box, paints[i], slideX, 0.12 + 0.19 * i, -2.04 + 0.136 * i, 0.88, 0.06, 0.14);

  const ballPanel = new T.SphereGeometry(1, 5, 16, 0, tau / 8);
  function beachBall(x: number, z: number, r: number) {
    const colors = [0xfff8d6, 0xf96448, 0xfff8d6, 0x52abc3, 0xfff8d6, 0xffca29, 0xfff8d6, 0x61be9a];
    const center = new T.Vector3(x, r, z);
    const tilt = new T.Quaternion().setFromEuler(new T.Euler(-0.55, 0, 0.39));
    for (let i = 0; i < 8; i++) {
      const angle = new T.Euler().setFromQuaternion(
        tilt.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), (i * tau) / 8)),
        'YXZ',
      );
      add(ballPanel, colors[i], x, r, z, r, r, r, angle.y, angle.x, angle.z);
    }
    const cap = new T.Vector3(0, 0.988 * r, 0).applyQuaternion(tilt).add(center);
    add(sphere, 0xffede0, cap.x, cap.y, cap.z, r * 0.24, r * 0.025, r * 0.24, 0, -0.55, 0.39);
    shade(x, z, r * 1.46, r * 1.46);
  }
  beachBall(-1.95, 1.71, 0.293);
  beachBall(11.58, -2.18, 0.263);

  const hoop = new T.TorusGeometry(1, 0.112, 6, 24);
  const bucket = new T.CylinderGeometry(1, 0.75, 1, 20);
  function sandpit(x: number, z: number) {
    add(drum, 0xfdd699, x, 0.062, z, 0.96, 0.124, 0.96);
    shade(x, z, 1.39, 1.39);
    for (let i = 0; i < 26; i++) {
      const a = (i * tau) / 26;
      add(
        box,
        i % 2 ? lightWood : 0xde9456,
        x + 0.975 * sin(a),
        0.11,
        z + 0.975 * cos(a),
        0.225,
        0.23,
        0.16,
        a,
      );
    }
    for (let i = 0; i < 46; i++) {
      const a = random() * tau,
        q = random() * 0.86;
      add(
        sphere,
        i % 2 ? 0xd39c5e : 0xffecd1,
        x + q * sin(a),
        0.124,
        z + q * cos(a),
        0.005 + random() * 0.025,
        0.009,
        0.013,
        a,
      );
    }
    add(bucket, 0xf35d46, x + 0.35, 0.31, z + 0.09, 0.204, 0.37, 0.204);
    add(drum, 0xb43933, x + 0.35, 0.495, z + 0.09, 0.194, 0.008, 0.194);
    add(hoop, 0xffad47, x + 0.35, 0.5, z + 0.09, 0.21, 0.21, 0.21, 0, Math.PI / 2);
    add(hoop, 0xffda4b, x + 0.35, 0.392, z + 0.06, 0.22, 0.22, 0.22, -0.67, 1.09);
    add(box, 0x549ccc, x - 0.31, 0.17, z - 0.01, 0.069, 0.064, 0.52, 0.6);
    add(hoop, 0x549ccc, x - 0.464, 0.17, z - 0.23, 0.121, 0.086, 0.176, 0.6, Math.PI / 2);
    add(box, 0x549ccc, x - 0.115, 0.16, z + 0.28, 0.24, 0.063, 0.265, 0.6);
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5;
      add(
        sphere,
        0xffb01c,
        x + 0.4 + 0.081 * sin(a),
        0.149,
        z + 0.53 + 0.081 * cos(a),
        0.081,
        0.044,
        0.105,
        a,
      );
    }
  }
  sandpit(3.76, -3.08);
  sandpit(13.47, 3.14);

  function fence(x: number, z: number, yaw: number) {
    const count = 9;
    for (const h of [0.15, 0.4])
      add(box, 0xd09860, x - 0.068 * sin(yaw), h, z - 0.068 * cos(yaw), 2.57, 0.099, 0.09, yaw);
    for (let i = 0; i < count; i++) {
      const dx = i * 0.283 - 1.132;
      const px = x + dx * cos(yaw),
        pz = z - dx * sin(yaw);
      const h = 0.58 + 0.06 * sin(i * 0.8);
      add(box, paints[i % 4], px, h / 2, pz, 0.207, h, 0.09, yaw);
      add(box, paints[i % 4], px, h - 0.012, pz, 0.15, 0.15, 0.09, yaw, 0, Math.PI / 4);
      shade(px, pz, 0.23, 0.19, 0.29);
    }
  }
  fence(2.26, 2.75, -0.295);
  fence(0.15, -3.22, 0.25);
  fence(8.27, -3.03, -0.28);
  fence(10.54, 2.84, 0.22);
  fence(15.53, -3.16, 0.3);

  const square = new T.PlaneGeometry().rotateX(-Math.PI / 2);
  function table(x: number, z: number) {
    shade(x, z, 1.32, 1.26);
    for (const s of [-1, 1]) {
      for (const t of [-1, 1])
        add(box, wood, x + 0.52 * s, 0.34, z + t * 0.37, 0.128, 0.86, 0.11, 0, -t * 0.48);
      add(box, wood, x + s * 0.52, 0.303, z, 0.128, 0.098, 1.59);
      for (const size of [0.62, 0.8]) add(box, 0xe5a469, x, 0.373, z + size * s, 1.84, 0.096, 0.17);
    }
    for (let i = -2; i <= 2; i++)
      add(box, i % 2 ? lightWood : 0xe5a469, x, 0.744, z + 0.19 * i, 1.84, 0.092, 0.183);
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 9; j++)
        add(
          square,
          (i + j) % 2 ? 0xff9790 : i % 2 ? 0xe34740 : 0xfff9ef,
          x - 0.38 + 0.099 * (i - 3),
          0.798,
          z + 0.099 * (j - 4),
          0.1,
          0.015,
          0.1,
        );
    add(drum, 0x508a93, x + 0.52, 0.985, z, 0.105, 0.391, 0.105);
    add(drum, 0xf7f1dc, x + 0.52, 1.21, z, 0.101, 0.068, 0.101);
    add(drum, 0xfff3e3, x - 0.39, 0.83, z - 0.12, 0.202, 0.046, 0.202);
    add(sphere, 0xd7432f, x - 0.45, 0.94, z - 0.16, 0.104, 0.103, 0.104);
    add(sphere, 0xffb113, x - 0.29, 0.94, z - 0.04, 0.093, 0.101, 0.094);
  }
  const tables = [
    [6.44, 3.03],
    [-0.37, 4.49],
    [13.17, -3.65],
  ];
  for (const [x, z] of tables) table(x, z);

  // A little kennel just beyond the finish flags.
  const home = 19.14;
  shade(home, -0.58, 1.48, 1.39);
  add(box, wood, home, 0.49, -0.58, 1.48, 0.98, 1.47);
  add(box, wood, home, 0.95, -0.58, 0.97, 0.97, 1.45, 0, 0, Math.PI / 4);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const d = (i + 0.5) * 0.159;
      add(
        box,
        i % 2 ? 0xe84b40 : 0xcf3833,
        home + d * side,
        1.65 - 0.88 * d,
        -0.58,
        0.21,
        0.116,
        1.82,
        0,
        0,
        -side * 0.72,
      );
    }
    add(box, 0xffdfad, home + 0.44 * side, 1.18, 0.35, 1.28, 0.104, 0.086, 0, 0, -side * 0.72);
  }
  add(box, 0xff7059, home, 1.65, -0.58, 0.158, 0.14, 1.87);
  add(box, 0x42272a, home, 0.29, 0.16, 0.76, 0.58, 0.03);
  add(drum, 0x42272a, home, 0.576, 0.16, 0.38, 0.028, 0.38, 0, Math.PI / 2);
  add(bucket, 0x48a8be, home - 0.82, 0.117, 0.96, 0.346, 0.235, 0.346, 0, Math.PI);
  add(hoop, 0x91d7d3, home - 0.82, 0.23, 0.96, 0.248, 0.248, 0.248, 0, Math.PI / 2);
  add(drum, 0x883c23, home - 0.82, 0.236, 0.96, 0.246, 0.017, 0.246);
  for (let i = 0; i < 21; i++) {
    const a = i * 2.4,
      r = Math.sqrt(i) * 0.045;
    add(
      sphere,
      i % 2 ? 0xda8944 : 0xac5b32,
      home - 0.82 + r * cos(a),
      0.25,
      0.96 + r * sin(a),
      0.045,
      0.047,
      0.045,
    );
  }
  shade(home - 0.82, 0.96, 0.54, 0.54);

  function daisy(x: number, z: number, size: number, color = 0xfffcea, base = 0.08) {
    const y = base + random() * 0.05;
    for (let j = 0; j < 9; j++) add(petal, color, x, y, z, size * 0.69, size * 0.5, size, (tau * j) / 9);
    add(sphere, 0xffbd23, x, y + size * 0.21, z, size * 0.38, size * 0.21, size * 0.38);
    shade(x, z, size * 1.17, size * 1.17, 0.32);
  }
  const leaves = [0x86bc42, 0x608e2d, 0xb5d14e, 0x98c947, 0x729e31, 0x459849];
  function shrub(x: number, z: number, size: number, blossoms: boolean) {
    if (tables.some(([tx, tz]) => Math.abs(x - tx) < 0.92 + size && Math.abs(z - tz) < 0.88 + size)) return;
    shade(x, z, size * 1.45, size * 1.45);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4,
        r = size * (i ? 0.46 : 0);
      const px = x + r * sin(a),
        pz = z + r * cos(a);
      const y = size * (i ? 0.36 : 0.74);
      add(sphere, 0x5b982e, px, y * 0.57, pz, size * 0.424, y * 0.6, size * 0.424);
      for (let j = 0; j < 8; j++) {
        const w = size * (0.42 + random() * 0.23);
        add(
          blade,
          leaves[(j + i) % leaves.length],
          px,
          y,
          pz,
          w * 0.8,
          w,
          w,
          (tau * j) / 8 + a,
          random() * 0.78 - 0.28,
          random() - 0.5,
        );
      }
      if (blossoms && i !== 3) daisy(px, pz, size * 0.29, i ? 0xff9eab : 0xffc0d6, y + size * 0.17);
    }
  }
  for (const side of [-1, 1]) {
    for (let x = -5; x < 19; x += 0.12 + random() * 0.15) {
      const z = border(x, side) + side * (0.094 + random() * 0.57);
      const r = random() * 0.105 + 0.049;
      for (let j = 0; j < 6; j++)
        add(blade, leaves[j], x, 0.017, z, r * 0.52, r, r, (j * tau) / 6, -0.47 * random());
      if (random() < 0.39) daisy(x, z, 0.055 + random() * 0.086);
    }
    for (let x = -5.57; x < 19; x += random() * 1.9 + 0.6) {
      const z = border(x, side) + side * (1.3 + random());
      shrub(x, z, 0.49 + random() * 0.49, random() < 0.49);
      shrub(x + 0.53, z + side * 0.6, 0.751 + random() * 0.67, false);
    }
  }
  for (const [x, z, r] of [
    [-4.76, -2.37, 0.93],
    [-5.15, -1.36, 0.65],
    [-4.43, 2.53, 0.56],
    [4.66, 2.82, 0.76],
    [2.04, -2.93, 0.54],
    [0.1, 2.98, 0.58],
    [7.23, -3.14, 0.49],
    [8.78, 2.77, 0.65],
    [15, 3.01, 0.59],
    [19.89, 1.9, 0.84],
    [18.96, -2.59, 0.73],
    [-5.63, 0.82, 0.66],
  ])
    shrub(x, z, r, true);

  finish();
  const tint = new T.Color();
  for (const [geometry, zones] of batches)
    for (const instances of zones) {
      if (!instances.length) continue;
      const material =
        geometry === petal || geometry === blade
          ? foliage
          : geometry === shell || geometry === ballPanel
            ? glossy
            : painted;
      const mesh = new T.InstancedMesh(geometry, material, instances.length);
      instances.forEach(({ matrix, color }, i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, tint.setHex(color));
      });
      mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh);
    }
  return root;
}
