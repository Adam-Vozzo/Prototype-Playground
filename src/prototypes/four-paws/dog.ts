import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const up = new T.Vector3(0, 1, 0);
const cream = 0xfff1d6,
  caramel = 0xd67b36,
  chestnut = 0xa14b24,
  ink = 0x281b20;
const porcelain = 0xffedcc,
  carbon = 0x27313c,
  alloy = 0x69747d,
  rubber = 0x131a23;
type Paint = number | string | ((x: number, y: number, z: number) => T.Color);
type Interest = { excitement: number; phase: number; focus: number; turn: number };

// Smooth signed distance from a patch edge. Paint wraps all the way around the volume.
function patch(distance: number, outer = cream, inner = caramel) {
  return new T.Color(outer).lerp(new T.Color(inner), T.MathUtils.smoothstep(distance, -0.041, 0.041));
}

// Bake each piece into one batch, including its paint and small fittings.
function model(material: T.Material) {
  const parts: T.BufferGeometry[] = [];
  const geometry = () => mergeGeometries(parts)!;
  function add(geometry: T.BufferGeometry, paint: Paint, x: number, y: number, z: number) {
    const position = geometry.getAttribute('position'),
      colors = new Float32Array(position.count * 3);
    const color = new T.Color(typeof paint === 'function' ? 0 : paint);
    for (let i = 0; i < position.count; i++) {
      if (typeof paint === 'function')
        color.copy(paint(position.getX(i), position.getY(i), position.getZ(i)));
      color.toArray(colors, i * 3);
    }
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    geometry.deleteAttribute('uv');
    geometry.translate(x, y, z);
    parts.push(geometry.index ? geometry.toNonIndexed() : geometry);
  }
  return {
    geometry,
    oval(c: Paint, x: number, y: number, z: number, rx: number, ry: number, rz: number) {
      add(new T.SphereGeometry(1, 14, 10).scale(rx, ry, rz), c, x, y, z);
    },
    box(c: Paint, x: number, y: number, z: number, w: number, h: number, d: number, r: number) {
      add(new RoundedBoxGeometry(w, h, d, r > 0.06 ? 3 : 1, r), c, x, y, z);
    },
    pin(c: Paint, x: number, y: number, z: number, r: number, h: number) {
      add(new T.CylinderGeometry(r, r, h, 16), c, x, y, z);
    },
    // Cross sections are [distance along spine, centre height, depth, height radius, width radius].
    coat(paint: Paint, sections: number[][], slices = 48) {
      const positions = [],
        indices = [],
        around = slices >= 48 ? 48 : 24;
      const centre = new T.CatmullRomCurve3(
        sections.map(([x, y, z]) => new T.Vector3(x, y, z)),
        false,
        'catmullrom',
      );
      const radius = new T.CatmullRomCurve3(
        sections.map(([, , , h, w]) => new T.Vector3(h, w)),
        false,
        'catmullrom',
      );
      for (let i = 0; i <= slices; i++) {
        const p = centre.getPoint(i / slices),
          r = radius.getPoint(i / slices);
        for (let j = 0; j < around; j++) {
          const a = (j * 2 * Math.PI) / around;
          positions.push(p.x, p.y + r.x * Math.cos(a), p.z + r.y * Math.sin(a));
          if (i === slices) continue;
          const l = i * around + j,
            n = i * around + ((j + 1) % around);
          indices.push(l, n, l + around, n, n + around, l + around);
        }
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      add(geo, paint, 0, 0, 0);
      // Small swept clumps catch the key light and break up the outline in silhouette.
      const n = geo.getAttribute('normal'),
        p = geo.getAttribute('position'),
        c = geo.getAttribute('color');
      const locks: number[] = [],
        normals: number[] = [],
        tints: number[] = [];
      const normal = new T.Vector3(),
        start = new T.Vector3(),
        flow = new T.Vector3(),
        tangent = new T.Vector3();
      let seed = slices * 97;
      const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      for (let i = around * 2; i < p.count - around * 2; i++) {
        if (random() > 0.49 || p.getY(i) < -0.11) continue;
        normal.fromBufferAttribute(n, i);
        start.fromBufferAttribute(p, i);
        flow.set(-1, -0.16, Math.sin(19 * start.x) * 0.21);
        tangent.crossVectors(normal, flow).normalize();
        flow.crossVectors(tangent, normal);
        const size = 0.023 + 0.034 * random();
        const tint = 0.86 + 0.29 * random();
        start.addScaledVector(tangent, 0.019 * (random() - 0.5)).addScaledVector(normal, -0.003);
        for (const corner of [-1, 0, 1]) {
          const tip = start.clone().addScaledVector(tangent, corner * size * 0.22);
          if (corner === 0) tip.addScaledVector(flow, size).addScaledVector(normal, size * 0.21);
          locks.push(tip.x, tip.y, tip.z);
          normals.push(normal.x, normal.y, normal.z);
          tints.push(c.getX(i) * tint, c.getY(i) * tint, c.getZ(i) * tint);
        }
      }
      const fur = new T.BufferGeometry();
      fur.setAttribute('position', new T.Float32BufferAttribute(locks, 3));
      fur.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
      fur.setAttribute('color', new T.Float32BufferAttribute(tints, 3));
      parts.push(fur);
    },
    build(parent: T.Object3D) {
      const mesh = new T.Mesh(geometry(), material);
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    },
  };
}

// The rump and plume share the same rings of coat. Blend the wag into
// the haunches and let the white tip lag behind the base of the tail.
function waggingCoat(body: T.Group, geometry: T.BufferGeometry, surface: T.Material) {
  const coat = new T.SkinnedMesh(geometry, surface);
  const spine = new T.Bone(),
    base = new T.Bone(),
    tip = new T.Bone();
  base.position.set(-0.75, 0.08, 0);
  tip.position.set(-0.26, 0.069, 0);
  spine.add(base);
  base.add(tip);
  coat.add(spine);
  const pos = geometry.attributes.position;
  const indices = new T.Uint16BufferAttribute(new Uint16Array(pos.count * 4), 4);
  const weights = new T.Float32BufferAttribute(new Float32Array(pos.count * 4), 4);
  for (let i = 0; i < pos.count; i++) {
    const x = -pos.getX(i);
    const a = T.MathUtils.smoothstep(x, 0.635, 0.876);
    const b = T.MathUtils.smoothstep(x, 0.91, 1.115);
    indices.setXYZW(i, 0, 1, 2, 0);
    weights.setXYZW(i, 1 - a, a - b, b, 0);
  }
  geometry.setAttribute('skinIndex', indices);
  geometry.setAttribute('skinWeight', weights);
  coat.bind(new T.Skeleton([spine, base, tip]));
  geometry.addEventListener('dispose', () => coat.skeleton.dispose());
  coat.castShadow = coat.receiveShadow = true;
  body.add(coat);
  return ({ phase, excitement }: Interest) => {
    base.rotation.y = 0.065 + Math.sin(phase) * (0.365 + 0.23 * excitement);
    tip.rotation.y = Math.sin(phase - 0.88) * (0.336 + 0.13 * excitement);
    base.rotation.z = Math.cos(phase) * 0.071 - 0.13 * excitement;
    tip.rotation.z = Math.cos(phase - 0.88) * 0.091;
  };
}

function spaniel(body: T.Group, surface: T.Material) {
  const trunk = model(surface);
  trunk.coat(
    (x, y, z) => {
      const back = -0.29 + 0.12 * Math.sin(7 * z + 0.8) - x;
      const saddle = Math.min(0.272 - Math.hypot(x - 0.163, z + 0.104), x + 0.018 - z * 0.4);
      const belly = y + 0.03 - 0.08 * Math.cos(8 * x + 3 * z) + Math.max(0, -0.73 - x);
      return patch(Math.min(Math.max(back, saddle), belly, x + 0.98));
    },
    [
      [-1.32, 0.29, 0.048, 0, 0],
      [-1.25, 0.262, 0.021, 0.052, 0.047],
      [-1.136, 0.197, -0.035, 0.081, 0.078],
      [-1.011, 0.15, -0.054, 0.092, 0.086],
      [-0.906, 0.12, -0.035, 0.088, 0.079],
      [-0.843, 0.092, -0.016, 0.089, 0.093],
      [-0.793, 0.054, -0.005, 0.12, 0.123],
      [-0.744, 0.023, 0, 0.177, 0.185],
      [-0.668, 0.019, 0, 0.243, 0.273],
      [-0.55, 0.02, 0, 0.29, 0.337],
      [-0.34, 0.015, 0, 0.297, 0.335],
      [-0.1, 0.02, 0, 0.28, 0.311],
      [0.17, 0, 0, 0.305, 0.327],
      [0.39, 0.015, 0, 0.32, 0.318],
      [0.57, 0.055, 0, 0.26, 0.25],
      [0.7, 0.105, 0, 0, 0],
    ],
    90,
  );
  const wag = waggingCoat(body, trunk.geometry(), surface);
  const collar = model(surface);
  collar.pin(0x163647, 0, 0, 0, 0.336, 0.114);
  for (const y of [-0.049, 0.049]) collar.pin(0x24516a, 0, y, 0, 0.34, 0.017);
  collar.box(0xf8ba46, -0.337, 0, 0, 0.044, 0.101, 0.155, 0.021);
  collar.box(0x805538, -0.36, 0, 0, 0.014, 0.049, 0.098, 0.008);
  collar.box(0xffcf6a, -0.371, -0.012, 0, 0.012, 0.025, 0.091, 0.006);
  const strap = collar.build(body);
  strap.rotation.z = -1.4;
  strap.position.set(0.347, 0.021, 0);

  const face = model(surface);
  face.coat(
    (x, y, z) => {
      const blaze = 0.056 + 0.025 * Math.sin(x * 16) + 0.17 * Math.max(0, x);
      return patch(Math.min(Math.abs(z + 0.015 * Math.cos(x * 14)) - blaze, y + 0.1, 0.24 - x));
    },
    [
      [-0.34, -0.02, 0, 0, 0],
      [-0.29, 0.006, 0, 0.18, 0.183],
      [-0.17, 0.025, 0, 0.285, 0.273],
      [0.01, 0.027, 0, 0.323, 0.335],
      [0.15, 0, 0, 0.262, 0.291],
      [0.235, -0.03, 0, 0.19, 0.239],
      [0.32, -0.052, 0, 0.153, 0.192],
      [0.44, -0.04, 0, 0.108, 0.129],
      [0.49, -0.02, 0, 0, 0],
    ],
  );
  face.oval(ink, 0.452, 0.034, 0, 0.077, 0.069, 0.102);
  face.oval(0x624248, 0.467, 0.096, -0.028, 0.029, 0.009, 0.033);
  face.oval(ink, 0.334, -0.144, 0, 0.126, 0.066, 0.127);
  face.oval(0xfb7883, 0.429, -0.17, 0, 0.123, 0.03, 0.078);
  for (const side of [-1, 1]) {
    face.oval(cream, 0.343, -0.056, side * 0.091, 0.142, 0.13, 0.129);
    face.oval(0x492619, 0.195, 0.142, side * 0.165, 0.064, 0.053, 0.061);
    face.oval(ink, 0.213, 0.164, side * 0.162, 0.054, 0.046, 0.053);
    face.oval(0xffffff, 0.208, 0.2, side * 0.16 - 0.019, 0.019, 0.016, 0.019);
  }
  const head = face.build(body);
  head.position.set(0.769, 0.17, 0);
  const ears = [-1, 1].map((side) => {
    const ear = model(surface);
    ear.coat(
      (x, y) => patch(Math.min(y + 0.071, x + 0.27), chestnut, 0xc0692d),
      [
        [-0.385, -0.082, 0.156, 0, 0],
        [-0.351, -0.075, 0.148, 0.091, 0.116],
        [-0.231, -0.04, 0.134, 0.145, 0.164],
        [-0.087, -0.001, 0.069, 0.15, 0.148],
        [0.028, 0.021, -0.016, 0.115, 0.106],
        [0.086, -0.015, -0.063, 0, 0],
      ],
      20,
    );
    const mesh = ear.build(head);
    mesh.position.set(0.008, 0.199, 0.225 * side);
    mesh.scale.z = side;
    return mesh;
  });
  return (time: number, interest: Interest) => {
    wag(interest);
    head.rotation.z = 0.395 + 0.042 * Math.cos(time * 2.38);
    head.rotation.y = interest.turn + (1 - interest.focus) * (-0.09 + 0.093 * Math.sin(time * 1.6));
    ears.forEach((ear, i) => (ear.rotation.x = (i ? 1 : -1) * (0.1 + 0.086 * Math.sin(time * 3.2 - i))));
  };
}

function rover(body: T.Group, surface: T.Material) {
  const hull = model(surface);
  hull.box(carbon, -0.025, -0.033, 0, 1.28, 0.415, 0.86, 0.174);
  hull.box(porcelain, -0.025, 0.038, 0, 1.32, 0.419, 0.896, 0.18);
  hull.box(alloy, -0.088, 0.208, 0, 0.909, 0.117, 0.681, 0.057);
  hull.box(carbon, -0.088, 0.224, 0, 0.884, 0.11, 0.646, 0.054);
  hull.box(rubber, -0.095, 0.269, 0, 0.433, 0.032, 0.461, 0.013);
  for (let i = -1; i <= 1; i++) {
    hull.box(0x424952, -0.101 + i * 0.108, 0.282, 0, 0.069, 0.028, 0.407, 0.014);
  }
  for (const s of [-1, 1]) {
    hull.box(carbon, -0.683, 0.019, s * 0.161, 0.036, 0.171, 0.187, 0.016);
    hull.box(0xfc7842, -0.706, 0.017, s * 0.161, 0.021, 0.048, 0.135, 0.01);
    for (const end of [-1, 1]) {
      hull.pin(alloy, -0.091 + end * 0.359, 0.279, s * 0.234, 0.035, 0.022);
      hull.pin(rubber, -0.091 + end * 0.359, 0.291, s * 0.234, 0.017, 0.007);
    }
  }
  hull.box(carbon, 0.604, 0.015, 0, 0.355, 0.313, 0.371, 0.096);
  for (const s of [-1, 1]) {
    hull.box(0xf7952a, -0.505, 0.229, s * 0.334, 0.135, 0.026, 0.073, 0.009);
    hull.box(carbon, -0.37, 0.229, s * 0.334, 0.05, 0.026, 0.073, 0.009);
    hull.box(0xf7952a, -0.565, 0.229, s * 0.26, 0.04, 0.026, 0.104, 0.009);
  }
  hull.build(body).scale.set(0.897, 0.954, 0.883);
  const face = model(surface);
  face.box(porcelain, 0, 0, 0, 0.524, 0.427, 0.56, 0.145);
  face.box(carbon, 0.049, 0.136, 0, 0.398, 0.18, 0.489, 0.087);
  face.box(rubber, 0.053, 0.174, 0, 0.368, 0.117, 0.462, 0.058);
  for (const s of [-1, 1]) {
    face.box(carbon, -0.127, 0.009, s * 0.271, 0.168, 0.211, 0.076, 0.033);
    face.box(alloy, -0.138, 0.009, s * 0.304, 0.087, 0.109, 0.035, 0.016);
  }
  const head = face.build(body);
  head.position.set(0.67, 0.16, 0);
  const leds = model(new T.MeshBasicMaterial({ vertexColors: true }));
  for (const s of [-1, 1]) leds.box(0x51fffa, 0, 0, s * 0.097, 0.122, 0.041, 0.055, 0.02);
  const eyes = leds.build(head);
  eyes.position.set(0.067, 0.232, 0);
  eyes.castShadow = false;
  return (time: number, interest: Interest) => {
    head.rotation.z = -0.39 + 0.035 * Math.sin(time * 2);
    head.rotation.y = interest.turn - (1 - interest.focus) * 0.13 * Math.sin(time * 1.6);
    eyes.scale.x = 1 - 0.89 * Math.cos(time * 0.72) ** 220;
  };
}

// One tapered sleeve follows each pair of IK links. Round the path through
// the elbow so a straight reach and a folded paw share a continuous outline.
function legSkin(root: T.Group, surface: T.Material, front: number) {
  const sides = 14;
  const radii =
    front > 0
      ? [0.122, 0.145, 0.146, 0.139, 0.132, 0.124, 0.117, 0.112, 0.109, 0.107, 0.103, 0.1, 0.081]
      : [0.138, 0.171, 0.174, 0.171, 0.158, 0.143, 0.13, 0.118, 0.111, 0.107, 0.103, 0.1, 0.081];
  const geometry = new T.BufferGeometry();
  const pos = new T.Float32BufferAttribute(new Float32Array(radii.length * sides * 3), 3);
  const indices: number[] = [],
    tints: number[] = [];
  const circle = Array.from({ length: sides }, (_, j) => {
    const angle = (j * 2 * Math.PI) / sides;
    return [Math.cos(angle), Math.sin(angle)];
  });
  const rings = radii.map((r, i) => {
    const t = i / (radii.length - 1);
    const tint = front > 0 ? new T.Color(cream) : patch(0.55 - t);
    for (let j = 0; j < sides; j++) {
      tints.push(tint.r, tint.g, tint.b);
      if (i === radii.length - 1) continue;
      const n = i * sides + j,
        next = i * sides + ((j + 1) % sides);
      indices.push(n, next, n + sides, next, next + sides, n + sides);
    }
    // Quadratic fillet between the straight thigh and the straight shin.
    const u = t - 0.5;
    const offset = Math.abs(u) < 0.25 ? 0.75 - 4 * u * u : 1 - 2 * Math.abs(u);
    return { t, r, offset, slope: T.MathUtils.clamp(-8 * u, -2, 2) };
  });
  geometry.setIndex(indices);
  geometry.setAttribute('position', pos.setUsage(T.DynamicDrawUsage));
  geometry.setAttribute('color', new T.Float32BufferAttribute(tints, 3));
  const mesh = new T.Mesh(geometry, surface);
  mesh.frustumCulled = false; // Paws always stay in frame. Vertices are in world space.
  mesh.castShadow = mesh.receiveShadow = true;
  root.add(mesh);
  const span = new T.Vector3(),
    flex = new T.Vector3(),
    side = new T.Vector3();
  const center = new T.Vector3(),
    tangent = new T.Vector3(),
    normal = new T.Vector3();
  return (hip: T.Vector3, knee: T.Vector3, ankle: T.Vector3) => {
    span.subVectors(ankle, hip);
    if (span.lengthSq() < 1e-6) span.set(0, -0.001, 0);
    flex.lerpVectors(ankle, hip, 0.5).sub(knee).negate();
    side.crossVectors(span, flex);
    if (side.lengthSq() < 1e-12) side.crossVectors(span, up);
    if (side.lengthSq() < 1e-12) side.set(1, 0, 0);
    side.normalize();
    const reach = span.length(),
      bend = flex.length();
    let n = 0;
    for (const { t, r, offset, slope } of rings) {
      center.lerpVectors(hip, ankle, t).addScaledVector(flex, offset);
      tangent.copy(span).addScaledVector(flex, slope);
      normal.crossVectors(side, tangent).normalize();
      // When the wrist comes up against the shoulder, compress the inside
      // of the elbow to keep successive rings from folding through each other.
      const inner = bend ? Math.min(r, (0.96 * reach * tangent.length()) / (8 * bend)) : r;
      for (const [a, b] of circle) {
        const x = a * (a < 0 ? inner : r),
          y = b * r;
        pos.setXYZ(
          n++,
          center.x + x * normal.x + y * side.x,
          center.y + x * normal.y + y * side.y,
          center.z + x * normal.z + y * side.z,
        );
      }
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
  };
}

function paw(root: T.Group, surface: T.Material, color: string, front: number) {
  const hand = model(surface),
    band = model(surface);
  hand.oval(cream, -0.016, 0.088, 0, 0.13, 0.095, 0.133);
  for (const i of [-1, 0, 1]) hand.oval(cream, i ? 0.069 : 0.095, 0.069, i * 0.081, 0.084, 0.069, 0.065);
  band.pin(color, 0, 0, 0, 0.144, 0.149);
  const hem = new T.Color(color).lerp(new T.Color(0xffffff), 0.12).getHex();
  for (const s of [-1, 1]) band.pin(hem, 0, 0.064 * s, 0, 0.148, 0.019);
  return {
    hand: hand.build(root),
    skin: legSkin(root, surface, front),
    band: band.build(root),
  };
}

function servo(root: T.Group, surface: T.Material, color: string) {
  const foot = model(surface),
    knee = model(surface),
    upper = model(surface),
    lower = model(surface);
  foot.box(rubber, 0, 0.046, 0, 0.338, 0.092, 0.326, 0.045);
  foot.box(color, 0, 0.095, 0, 0.313, 0.087, 0.298, 0.043);
  foot.pin(carbon, 0, 0.149, 0, 0.085, 0.07);
  knee.pin(carbon, 0, 0, 0, 0.112, 0.156);
  knee.pin(color, 0, 0.086, 0, 0.094, 0.038);
  knee.pin(alloy, 0, 0.109, 0, 0.047, 0.014);
  knee.pin(rubber, 0, 0.116, 0, 0.021, 0.008);
  // Like Stillwater's walker, each link has a central shaft and a shorter sleeve.
  upper.pin(carbon, 0, 0, 0, 0.091, 1.08);
  upper.box(porcelain, 0, 0.018, 0, 0.167, 0.637, 0.17, 0.047);
  upper.pin(color, 0, -0.326, 0, 0.128, 0.25);
  lower.pin(alloy, 0, 0, 0, 0.056, 1.06);
  lower.pin(carbon, 0, 0.225, 0, 0.07, 0.555);
  lower.box(porcelain, 0, -0.095, 0, 0.146, 0.49, 0.141, 0.038);
  return {
    hand: foot.build(root),
    upper: upper.build(root),
    lower: lower.build(root),
    bearing: knee.build(root),
  };
}

// Same two-sphere knee construction as Stillwater's rig, with +Y up.
// Here the feet belong to players. Stretch the links at the reach limit instead of sliding a planted foot.
export function makeDog(robot: boolean, colors: readonly string[]) {
  const root = new T.Group(),
    body = new T.Group();
  root.add(body);
  const surface = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: robot ? 0.44 : 0.82,
    metalness: robot ? 0.16 : 0,
  });
  const animate = robot ? rover(body, surface) : spaniel(body, surface);
  const interest: Interest = { excitement: 0, phase: 0, focus: 0, turn: 0 };
  let previous = 0;
  const legs = colors.map((color, i) => {
    const side = i < 2 ? -1 : 1,
      front = i % 2 ? 1 : -1;
    const pieces = robot ? servo(root, surface, color) : paw(root, surface, color, front);
    return { side, front, pieces };
  });
  const axis = new T.Vector3(),
    hip = new T.Vector3(),
    knee = new T.Vector3();
  const ankle = new T.Vector3(),
    pole = new T.Vector3();
  function link(mesh: T.Mesh, start: T.Vector3, end: T.Vector3) {
    axis.subVectors(end, start);
    mesh.position.lerpVectors(start, end, 0.5);
    mesh.scale.y = axis.length();
    mesh.quaternion.setFromUnitVectors(up, axis.normalize());
  }
  function update(
    position: T.Vector3,
    yaw: number,
    pitch: number,
    roll: number,
    feet: readonly T.Vector3[],
    time: number,
    biscuit?: { x: number; y: number; z: number },
  ) {
    body.position.copy(position);
    body.position.y += 0.013 * Math.sin(time * 2.38);
    body.rotation.set(-roll, -yaw, pitch, 'YZX');
    // The nose leads the glance, with a shorter range than the wag. Keep
    // this in the dog's frame even when the camera is following its yaw.
    let excitement = 0,
      focus = 0,
      turn = 0;
    if (biscuit) {
      const dx = biscuit.x - position.x,
        dy = biscuit.y + 0.16 - position.y,
        dz = biscuit.z - position.z;
      const forward = dx * Math.cos(yaw) + dz * Math.sin(yaw) - 0.72,
        side = dx * Math.sin(yaw) - dz * Math.cos(yaw);
      excitement = 1 - T.MathUtils.smoothstep(Math.hypot(dx, dy, dz), 1.65, 3.6);
      focus = 1 - T.MathUtils.smoothstep(Math.hypot(forward, dy, side), 1.15, 2.05);
      turn = T.MathUtils.clamp(Math.atan2(side, Math.max(0.45, forward)), -0.51, 0.51);
    }
    // Integrate wag speed so it doesn't jump when the dog changes pace.
    // A new walk or reduced motion resets to the resting pose.
    if (time < previous || !time) {
      interest.excitement = interest.phase = interest.focus = interest.turn = 0;
      previous = 0;
    }
    const dt = time - previous;
    previous = time;
    interest.excitement = T.MathUtils.damp(interest.excitement, excitement, 6, dt);
    interest.phase += dt * (6.3 + 10.4 * interest.excitement);
    interest.focus = T.MathUtils.damp(interest.focus, focus, 10, dt);
    interest.turn = T.MathUtils.damp(interest.turn, turn * focus, 10, dt);
    animate(time, interest);
    legs.forEach(({ side, front, pieces }, i) => {
      const { hand } = pieces;
      hand.position.copy(feet[i]);
      hand.rotation.y = -yaw - (robot ? 0 : side * (front === 1 ? 0.69 : 1.38));
      hip
        .set(front * 0.465, -0.011, side * (robot ? 0.327 : 0.155))
        .applyQuaternion(body.quaternion)
        .add(body.position);
      ankle.copy(feet[i]);
      ankle.y += robot ? 0.158 : 0.094;
      axis.subVectors(ankle, hip);
      const d = axis.length();
      axis.normalize();
      pole
        .set(robot ? 0.31 * front : -0.7 * front, robot ? 1 : 0.2, side * 0.46)
        .applyQuaternion(body.quaternion);
      // Let the leg straighten near the pole rather than flipping the knee
      // instantaneously when the foot passes through this axis.
      pole.addScaledVector(axis, -pole.dot(axis));
      pole.divideScalar(Math.max(0.18, pole.length()));
      const length = robot ? 0.434 : 0.402;
      const bend = Math.sqrt(Math.max(0.001, length * length - 0.25 * d * d));
      knee.lerpVectors(hip, ankle, 0.5).addScaledVector(pole, bend);
      if ('bearing' in pieces) {
        link(pieces.upper, hip, knee);
        link(pieces.lower, knee, ankle);
        pieces.bearing.position.copy(knee);
      } else {
        pieces.skin(hip, knee, ankle);
        axis.subVectors(ankle, knee);
        const inset = Math.min(0.14, axis.length() * 0.64);
        pieces.band.quaternion.setFromUnitVectors(up, axis.normalize());
        pieces.band.position.copy(ankle).addScaledVector(axis, -inset);
      }
    });
  }
  return { root, update };
}
