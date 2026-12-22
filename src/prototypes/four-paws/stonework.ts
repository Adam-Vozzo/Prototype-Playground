import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  bounds, creek, dryStones, ground, mudEdge, mudHill, rocks, southRim, stairs, westRim,
} from './hillside';

const turn = Math.PI * 2;
const { sin, cos } = Math;

// Project a single mottled surface across the tops and sides of the stone.
function sandstone(random: () => number) {
  const image = document.createElement('canvas');
  image.width = image.height = 256;
  const c = image.getContext('2d')!;
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2700; i++) {
    const scale = i < 70 ? 4 : 1;
    c.fillStyle = i < 70 ? '#bf592318' : i % 3 ? '#8d583922' : '#41293d1d';
    c.beginPath();
    c.ellipse(
      random() * 256,
      random() * 256,
      (0.4 + random() * 2) * scale,
      (0.2 + random() * 0.97) * scale,
      0.3 * sin(i),
      0,
      turn,
    );
    c.fill();
  }
  const map = new T.CanvasTexture(image);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return new T.MeshLambertMaterial({ map, vertexColors: true });
}

export function makeStonework() {
  const root = new T.Group();
  let seed = 916;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const stone = sandstone(random);
  const pieces: T.BufferGeometry[] = [];
  function add(g: T.BufferGeometry, colour: number, top: number) {
    const { position: p, uv, normal } = g.attributes;
    const colors = new Float32Array(p.count * 3);
    const tint = new T.Color(colour),
      shade = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i),
        ny = normal.getY(i);
      const bevel = ny > 0.12 && ny < 0.95 && top - y < 0.11;
      const light = bevel ? 1.39 : 0.74 + 0.26 * Math.max(0, ny);
      shade
        .copy(tint)
        .multiplyScalar(light)
        .toArray(colors, 3 * i);
      uv.setXY(i, (p.getX(i) + 0.38 * y) * 0.64, (p.getZ(i) - 0.79 * y) * 0.64);
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    pieces.push(g);
  }
  function flush() {
    const mesh = new T.Mesh(mergeGeometries(pieces), stone);
    mesh.receiveShadow = mesh.castShadow = true;
    root.add(mesh);
    pieces.length = 0;
  }

  // Keep the landing surface level. A worn bevel follows the ellipse,
  // with deeper chips and an undercut below the water-worn lip.
  for (const [i, r] of [...rocks, ...dryStones].entries()) {
    const dry = i >= rocks.length;
    const g = new T.CylinderGeometry(1, 1, 1, 20, 5);
    const p = g.attributes.position;
    const levels = dry
      ? [r.y, r.y - 0.032, r.y - 0.088, r.y - 0.12, r.y - 0.27, r.y - 0.38]
      : [r.y, r.y - 0.042, r.y - 0.123, r.y - 0.157, 0.11, -0.04];
    for (let j = 0; j < p.count; j++) {
      const ring = Math.round((0.5 - p.getY(j)) * 5),
        x = p.getX(j),
        z = p.getZ(j);
      const angle = Math.atan2(x, z);
      const wear = 0.03 * sin(angle * 7 + i) + 0.052 * cos(angle * 4 - i);
      const radius = [0.946 + wear * 0.42, 1, 0.991 + wear, 0.92 + wear, 0.97 - wear, 0.94][ring];
      const height = levels[ring] + (ring > 1 ? wear * 0.67 : ring === 1 ? wear * 0.25 : 0);
      p.setXYZ(j, r.x + x * radius * r.rx, height, r.z + z * radius * r.rz);
    }
    const surface = g.toNonIndexed();
    surface.computeVertexNormals();
    const colour = dry ? [0xd6c9b4, 0xece1c6, 0xd0c2af, 0xdbd7c0][i % 4] : [0xd99870, 0xe2ab7b, 0xf2bd89][i];
    add(surface, colour, r.y);
  }
  flush();

  // Exposed layers of earth on the two steep sides. Let the upper
  // stratum tuck under the turf and widen the base a little for each seam.
  for (const side of [-1, 1]) {
    const layers = [0xa56440, 0xda9460, 0xc37b52, 0xe1a877];
    for (const [i, colour] of layers.entries()) {
      const face = new T.PlaneGeometry(1, 1, 96, 3);
      const p = face.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const x = mudHill.start + (0.5 + side * p.getX(j)) * (bounds.east + 1 - mudHill.start);
        const edge = mudEdge(x, side);
        const top = ground(x, edge - side * 0.01);
        const depth = top - ground(x, edge + side * 0.01);
        const t = 0.5 - p.getY(j);
        const f = (i + t) / layers.length;
        const seam = f + 0.08 * sin(f * Math.PI) * (sin(x * 3.7 + f * 6) + 0.28 * cos(x * 13));
        const lip = [0.012, 0.048, 0.059, 0.034][Math.round(t * 3)] + f * (0.1 + 0.047 * cos(x * 8 + i));
        p.setXYZ(j, x, top - seam * depth - 0.024 - t * 0.03, edge + side * lip);
      }
      face.computeVertexNormals();
      add(face.toNonIndexed(), colour, Infinity);
    }
  }
  flush();

  for (const [i, s] of stairs.entries()) {
    for (let row = 0; row <= i; row++) {
      const top = s.y - 0.3 * row;
      const g = new RoundedBoxGeometry(s.w, 0.3, s.d, 1, 0.035);
      g.translate(s.x, top - 0.15, s.z);
      add(g, row ? 0xc78559 : [0xe7af7b, 0xf2c189, 0xffd79e][i], top);
    }
  }
  // Stagger the joints below the coping, bending each course around
  // the two gently curved edges of the picnic terrace.
  const last = stairs[stairs.length - 1],
    lip = last.x + last.w / 2;
  for (const west of [true, false]) {
    const start = west ? -1.42 : lip,
      end = west ? 2.17 : 5.04;
    const edge = west ? westRim : southRim;
    for (let row = 0; row < 4; row++) {
      const cap = row === 3,
        top = 0.24 + (row + 1) * 0.3;
      const stride = cap ? 0.63 : 0.72;
      for (let u = start; u < end - 0.06;) {
        const left = end - u;
        const width = left < stride + 0.22 ? left : u === start && row % 2 ? stride * 0.58 : stride;
        const depth = cap ? 0.31 : 0.29;
        const g = new RoundedBoxGeometry(width - 0.003, cap ? 0.318 : 0.3, depth, 1, cap ? 0.022 : 0.019);
        const p = g.attributes.position;
        for (let j = 0; j < p.count; j++) {
          const along = u + width / 2 + p.getX(j);
          // Keep the exposed edge flush against the last tread. Sink
          // the bed joints just below a tread to avoid coplanar faces.
          const y = top - 0.15 + p.getY(j) - (cap ? 0.002 : 0.011);
          const bank = ((west ? 0.16 : 0.17) * (1.44 - y)) / 1.2;
          const outside = p.getZ(j) - depth / 2 + bank + 0.024;
          if (west) p.setXYZ(j, Math.max(lip - 0.008, edge(along) - outside), y, along);
          else p.setXYZ(j, along, y, edge(along) + outside);
        }
        g.computeVertexNormals();
        add(g, cap ? 0xf9d097 : [0xde986e, 0xce875e, 0xe4a372][Math.floor(random() * 3)], top);
        u += width;
      }
    }
  }
  flush();

  // A single small batch for all the creek pebbles, reeds and daisies.
  const pebble = new T.IcosahedronGeometry(1);
  const pose = new T.Object3D();
  const details: { matrix: T.Matrix4; colour: number }[] = [];
  function dot(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    colour: number,
    yaw = 0,
    pitch = 0,
  ) {
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    pose.rotation.set(pitch, yaw, 0, 'YXZ');
    pose.updateMatrix();
    details.push({ matrix: pose.matrix.clone(), colour });
  }
  function sprout(x: number, z: number, bloom: boolean) {
    const y = ground(x, z);
    for (let i = 0; i < 7; i++) {
      const angle = i * 2.4,
        size = 0.076 + random() * 0.108;
      const green = [0x46904f, 0x6aa331, 0x98bc38, 0xbad951][i % 4];
      dot(
        x + 0.07 * sin(angle),
        y + size * 0.42,
        z + 0.07 * cos(angle),
        0.043,
        size,
        0.025,
        green,
        angle,
        0.37 + random() * 0.84,
      );
    }
    if (!bloom) return;
    for (let i = 0; i < 7; i++) {
      const a = (i * turn) / 7;
      dot(x + 0.061 * sin(a), y + 0.2, z + 0.061 * cos(a), 0.029, 0.019, 0.057, 0xfffcdb, a, -0.27);
    }
    dot(x, y + 0.214, z, 0.05, 0.038, 0.05, 0xffae23);
  }
  for (const side of [-1, 1]) {
    for (let x = bounds.west + 0.22; x < bounds.east - 0.2; x += 0.28 + random() * 0.29) {
      const bank = creek(x) + side * (0.83 + random() * 0.22);
      if (rocks.some((r) => Math.hypot(x - r.x, bank - r.z) < r.rx + 0.19)) continue;
      for (let i = 0; i < 3; i++) {
        const px = x + (random() - 0.5) * 0.24,
          pz = bank + (random() - 0.5) * 0.27;
        const r = 0.045 + random() * 0.101;
        dot(px, ground(px, pz), pz, r, r * 0.53, r * 0.81, [0xc7906a, 0xe9bb87, 0x958879][i], x + i);
      }
      if (random() < 0.48) sprout(x, bank + side * 0.19, random() < 0.38);
    }
  }
  for (const [x, z] of [
    [2.04, -1.32],
    [1.83, -1.17],
    [2.1, -0.85],
    [1.97, -0.61],
    [2.14, 0.04],
    [2.66, 2.72],
    [2.84, 2.73],
    [3.18, 2.86],
    [3.94, 2.78],
    [4.1, 2.64],
    [4.3, 2.83],
    [4.8, 2.6],
  ]) {
    sprout(x, z, random() < 0.52);
  }
  for (const side of [-1, 1]) {
    for (let x = mudHill.start; x < bounds.east - 0.2; x += 0.38 + random() * 0.57) {
      // The banks grow reeds at their feet, and daisies on the dry summit.
      const edge = mudEdge(x, side);
      sprout(x, edge + side * (0.16 + random() * 0.25), random() < 0.38);
      const z = edge + side * 0.14;
      dot(x, ground(x, z), z, 0.11 + 0.07 * sin(x * 4), 0.13, 0.12, 0xc88b61, x);
      if (x > mudHill.crest) {
        sprout(x, edge - side * 0.28, true);
        sprout(x + 0.14, edge - side * 0.49, random() < 0.5);
      }
    }
  }
  const plants = new T.InstancedMesh(pebble, new T.MeshLambertMaterial(), details.length);
  const tint = new T.Color();
  details.forEach(({ matrix, colour }, i) => {
    plants.setMatrixAt(i, matrix);
    plants.setColorAt(i, tint.setHex(colour));
  });
  plants.receiveShadow = plants.castShadow = true;
  root.add(plants);
  return root;
}
