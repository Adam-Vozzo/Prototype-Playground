import * as T from 'three';

// Folded shell panels share a narrow polished bevel. Local +X is the nose.
type XYZ = [number, number, number];
function shell(build: (plate: (rim: XYZ[], peak: XYZ, color: number) => void) => void) {
  const xyz: number[] = [],
    rgb: number[] = [];
  function triangle(a: XYZ, b: XYZ, c: XYZ, color: number) {
    const ink = new T.Color(color);
    xyz.push(...a, ...b, ...c);
    for (let j = 0; j < 3; j++) rgb.push(ink.r, ink.g, ink.b);
  }
  build((rim, peak, color) => {
    const inset = rim.map(([x, y, z]): XYZ => [
      x * 0.93 + peak[0] * 0.07,
      y * 0.93 + peak[1] * 0.07,
      z + 0.46,
    ]);
    rim.forEach((a, i) => {
      const j = (i + 1) % rim.length;
      triangle(inset[i], inset[j], peak, color);
      triangle(a, rim[j], inset[j], 0x829095);
      triangle(a, inset[j], inset[i], 0x60686b);
      triangle(rim[j], a, [peak[0], peak[1], -3], 0x101821);
    });
  });
  const mesh = new T.BufferGeometry();
  mesh.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  mesh.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  mesh.computeVertexNormals();
  return mesh;
}

export function sentinels() {
  const hull = shell((plate) => {
    plate(
      [
        [15, 0, 0],
        [3, 7, 1],
        [-13, 0, 2],
        [3, -7, 1],
      ],
      [1, 0, 7],
      0x202634,
    );
    for (const side of [-1, 1]) {
      plate(
        [
          [12, side * 0.8, 2],
          [3, side * 7, 2],
          [-9, side * 5, 3],
          [-3, side * 1, 6],
        ],
        [2, side * 4, 7],
        0x313643,
      );
    }
    plate(
      [
        [-1, 0, 7],
        [-9, 4, 4],
        [-18, 0, 5],
        [-9, -4, 4],
      ],
      [-8, 0, 8],
      0x111923,
    );
  });
  const foil = shell((plate) => {
    plate(
      [
        [9, 0, 1],
        [-19, 16, 5],
        [-13, 5, 1],
        [-3, -1, 2],
      ],
      [-6, 5, 6],
      0x202735,
    );
    plate(
      [
        [-6, 0, 1],
        [-16, 6, 2],
        [-23, 5, 1],
        [-11, -1, 2],
      ],
      [-13, 3, 4],
      0x363e47,
    );
  });
  const lens = new T.SphereGeometry(1, 14, 10);
  const carbon = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.78,
    roughness: 0.29,
    side: T.DoubleSide,
  });
  const bronze = carbon.clone();
  bronze.color.set(0xffaf68);
  bronze.emissive.set(0x512108);
  const flare = carbon.clone();
  flare.emissive.set(0xfa9a4f);
  const ruby = new T.MeshStandardMaterial({
    color: 0x730401,
    emissive: 0xff1a04,
    emissiveIntensity: 2.2,
    metalness: 0.48,
    roughness: 0.16,
  });
  const pool: T.Group[] = [];
  // One draw per part and finish, shared by all airborne enemies. The pond
  // renders its own individual manta meshes in a separate depth pass.
  const batches = new Map<T.Material, Map<T.BufferGeometry, T.InstancedMesh>>();
  const reflected = foil.clone().scale(1, -1, 1);
  // Restore winding after mirroring, since instance matrices must have positive scale.
  const indices = [];
  for (let j = 0; j < reflected.attributes.position.count; j += 3) indices.push(j, j + 2, j + 1);
  reflected.setIndex(indices);
  const mirror = new T.Matrix4().makeScale(1, -1, 1);
  function flush(scene: T.Scene, count: number) {
    for (const parts of batches.values()) for (const batch of parts.values()) batch.count = 0;
    for (let i = 0; i < count; i++) {
      const group = pool[i];
      group.updateMatrixWorld(true);
      for (const obj of group.children) {
        if (!obj.visible) continue;
        const part = obj as T.Mesh<T.BufferGeometry, T.Material>;
        const flipped = part.scale.y < 0;
        const geometry = flipped ? reflected : part.geometry;
        let parts = batches.get(part.material);
        if (!parts) {
          parts = new Map();
          batches.set(part.material, parts);
        }
        let batch = parts.get(geometry);
        if (!batch) {
          // The normal wave cap is 42, plus the boss and its crown of fins.
          batch = new T.InstancedMesh(geometry, part.material, 64);
          batch.count = 0;
          batch.frustumCulled = false;
          batch.castShadow = true;
          batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
          parts.set(geometry, batch);
          scene.add(batch);
        }
        batch.setMatrixAt(batch.count++, flipped ? part.matrixWorld.multiply(mirror) : part.matrixWorld);
      }
    }
    for (const parts of batches.values())
      for (const batch of parts.values()) {
        batch.visible = batch.count > 0;
        if (batch.visible) batch.instanceMatrix.needsUpdate = true;
      }
  }
  function place(
    i: number,
    x: number,
    y: number,
    z: number,
    a: number,
    size: number,
    boss: boolean,
    t: number,
    hit: boolean,
    heavy: boolean,
    ray = false,
    variant = 0,
    arrival = 1,
  ) {
    let g = pool[i];
    if (!g) {
      g = new T.Group();
      pool.push(g);
      g.add(new T.Mesh(hull, carbon));
      const eye = new T.Mesh(lens, ruby);
      eye.scale.set(3.7, 1.7, 1.4);
      eye.position.set(6, 0, 5.7);
      g.add(eye);
      for (const side of [-1, 1]) {
        const wing = new T.Mesh(foil, carbon);
        wing.scale.y = side;
        wing.position.y = side * 4;
        g.add(wing);
      }
      g.children.forEach((m) => (m.castShadow = !ray));
    }
    if (boss && g.children.length === 4) {
      for (let k = 0; k < 8; k++) {
        const fin = new T.Mesh(foil, carbon);
        fin.castShadow = true;
        g.add(fin);
      }
    }
    g.position.set(x, -y, z);
    g.rotation.z = -a;
    g.scale.set(
      size * (variant === 1 ? 1.42 : variant === 2 ? 0.88 : 1),
      size * (variant === 1 ? 0.56 : variant === 2 ? 1.32 : 1),
      size,
    );
    g.children.forEach((obj, j) => {
      const m = obj as T.Mesh;
      if (j === 1) return;
      m.material = hit ? flare : heavy || boss || variant === 2 ? bronze : carbon;
      if (j === 2 || j === 3) {
        const side = j === 2 ? -1 : 1;
        m.rotation.x = side * (0.18 + (ray ? 0.62 : 0.23) * Math.sin(t * (ray ? 5 : 8) + x * 0.012));
        m.scale.y = side * (ray ? 1.53 : 0.2 + 0.8 * T.MathUtils.smoothstep(arrival, 0.25, 0.82));
      } else if (j >= 4) {
        m.visible = boss && (variant !== 1 || j % 2 === 0);
        const delay = ((j - 4) % 4) * 0.048;
        const unfurled = 1 - T.MathUtils.smoothstep(arrival, 0.34 + delay, 0.84 + delay);
        const theta =
          (j * Math.PI) / 4 + t * (variant === 2 ? -1.46 : 0.86) + unfurled * (variant === 1 ? -3 : 3);
        const radius = (variant === 2 ? 16 : 11) + unfurled * (variant === 1 ? 20 : 24);
        m.scale.setScalar(0.48 + 0.52 * (1 - unfurled));
        m.position.set(Math.cos(theta) * radius, Math.sin(theta) * radius, 1 + unfurled * (j % 2 ? 11 : -8));
        m.rotation.set(0.28 * Math.sin(theta * 3 + t) + unfurled * 1.15, 0, theta + 2.96 + unfurled * 1.2);
      }
    });
    return g;
  }
  return {
    place,
    flush,
    pool,
    dispose() {
      for (const parts of batches.values()) for (const batch of parts.values()) batch.dispose();
      for (const asset of [hull, foil, reflected, lens, carbon, bronze, flare, ruby]) asset.dispose();
    },
  };
}
