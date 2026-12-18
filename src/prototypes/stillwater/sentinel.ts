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
    g.scale.setScalar(size);
    g.children.forEach((obj, j) => {
      const m = obj as T.Mesh;
      if (j === 1) return;
      m.material = hit ? flare : heavy || boss ? bronze : carbon;
      if (j === 2 || j === 3) {
        const side = j === 2 ? -1 : 1;
        m.rotation.x = side * (0.18 + (ray ? 0.62 : 0.23) * Math.sin(t * (ray ? 5 : 8) + x * 0.012));
        m.scale.y = side * (ray ? 1.53 : 1);
      } else if (j >= 4) {
        m.visible = boss;
        const theta = (j * Math.PI) / 4 + t * 0.86;
        m.position.set(Math.cos(theta) * 11, Math.sin(theta) * 11, 1);
        m.rotation.set(0.28 * Math.sin(theta * 3 + t), 0, theta + 2.96);
      }
    });
    return g;
  }
  return {
    place,
    pool,
    dispose() {
      for (const asset of [hull, foil, lens, carbon, bronze, flare, ruby]) asset.dispose();
    },
  };
}
