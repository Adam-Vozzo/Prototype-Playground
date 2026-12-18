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
  // Separate profiles for the folding petals, lances, annulus, compass needles and fan.
  const crowns = [
    shell((p) =>
      p(
        [
          [-6, -2, 0],
          [11, -9, 1],
          [24, -2, 3],
          [17, 6, 2],
          [2, 6, 0],
        ],
        [12, 0, 6],
        0x414955,
      ),
    ),
    shell((p) => {
      p(
        [
          [-18, -6, 0],
          [26, -2, 2],
          [35, 0, 3],
          [-6, 5, 2],
        ],
        [-2, 0, 6],
        0x384354,
      );
      p(
        [
          [-15, 0, 2],
          [-7, 3, 4],
          [-27, 9, 1],
        ],
        [-15, 4, 6],
        0x65707b,
      );
    }),
    shell((p) =>
      p(
        [
          [-4, -7, 1],
          [4, -10, 2],
          [7, 0, 3],
          [4, 10, 2],
          [-4, 7, 1],
          [-2, 0, 1],
        ],
        [2, 0, 6],
        0x53606a,
      ),
    ),
    shell((p) =>
      p(
        [
          [-5, 0, 1],
          [4, -6, 2],
          [29, 0, 3],
          [4, 6, 2],
        ],
        [7, 0, 7],
        0x48515b,
      ),
    ),
    shell((p) =>
      p(
        [
          [0, -3, 0],
          [19, -5, 2],
          [28, 4, 4],
          [14, 4, 3],
          [0, 2, 0],
        ],
        [14, 0, 6],
        0x374253,
      ),
    ),
  ];
  const lens = new T.SphereGeometry(1, 14, 10);
  const carbon = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.78,
    roughness: 0.29,
    side: T.DoubleSide,
  });
  const armor = carbon.clone();
  armor.metalness = 0.57;
  armor.roughness = 0.34;
  const bronze = carbon.clone();
  bronze.metalness = 0.54;
  bronze.color.set(0xffaf68);
  bronze.emissive.set(0x512108);
  const flare = carbon.clone();
  flare.emissive.set(0xfa9a4f);
  const optic = new T.MeshStandardMaterial({
    color: 0x730401,
    emissive: 0xffac28,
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
      const eye = new T.Mesh(lens, optic);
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
      m.material = hit ? flare : boss ? armor : heavy || variant === 2 ? bronze : carbon;
      if (j === 2 || j === 3) {
        const side = j === 2 ? -1 : 1;
        m.rotation.z = !boss && variant === 3 ? side * 1.34 : !boss && variant === 4 ? -side * 0.72 : 0;
        m.scale.x = !boss && variant === 4 ? 1.35 : 1;
        m.rotation.x = side * (0.18 + (ray ? 0.62 : 0.23) * Math.sin(t * (ray ? 5 : 8) + x * 0.012));
        m.scale.y = side * (ray ? 1.53 : 0.2 + 0.8 * T.MathUtils.smoothstep(arrival, 0.25, 0.82));
      } else if (j >= 4) {
        const k = j - 4;
        const count = [6, 2, 8, 4, 7][variant];
        m.visible = boss && k < count;
        if (!m.visible) return;
        m.geometry = crowns[variant];
        const folded = 1 - T.MathUtils.smoothstep(arrival, 0.26 + k * 0.035, 0.72 + k * 0.035);
        let a = (k * 2 * Math.PI) / count,
          reach = 10;
        if (variant === 0) {
          a += t * 0.43;
          reach = 6 + Math.sin(2 * t);
        }
        if (variant === 1) {
          a = k ? Math.PI / 2 : -Math.PI / 2;
          reach = 14;
        }
        if (variant === 2) {
          a -= t * 0.87;
          reach = 21 + 1.8 * Math.cos(t * 2);
        }
        if (variant === 3) {
          a += 0.36 * t;
          reach = 7;
        }
        if (variant === 4) {
          a = Math.PI + (k - 3) * 0.45;
          reach = 6 + 3 * Math.sin(t * 3 + k);
        }
        a += folded * 2.1;
        reach += folded * 25;
        m.position.set(Math.cos(a) * reach, Math.sin(a) * reach, 3 + folded * (k % 2 ? 15 : -10));
        m.scale.setScalar(1 - 0.5 * folded);
        m.rotation.set(
          0.16 * Math.sin(t * 3 + k),
          folded * 1.27,
          variant === 1 ? (k ? -0.18 : 0.18) + folded : a,
        );
      }
    });
    return g;
  }
  return {
    setTheme({ light }: { light: string }) {
      optic.emissive.set(light);
      optic.color.set(light).multiplyScalar(0.25);
    },
    place,
    flush,
    pool,
    dispose() {
      for (const parts of batches.values()) for (const batch of parts.values()) batch.dispose();
      for (const asset of [...crowns, armor, hull, foil, reflected, lens, carbon, bronze, flare, optic])
        asset.dispose();
    },
  };
}
