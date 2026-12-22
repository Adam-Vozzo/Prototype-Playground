import * as T from 'three';
import { bounds, creek } from './hillside';

const tau = 2 * Math.PI;
const { cos, sin } = Math;

// Give each picket its own shallow roof and a soft highlight along the grain.
function picket() {
  const profile = new T.Shape();
  profile.moveTo(-0.089, 0);
  profile.lineTo(0.089, 0);
  profile.lineTo(0.089, 0.56);
  profile.lineTo(0, 0.64);
  profile.lineTo(-0.089, 0.56);
  return new T.ExtrudeGeometry(profile, {
    depth: 0.07,
    bevelSegments: 1,
    bevelThickness: 0.01,
    bevelSize: 0.01,
  }).translate(0, 0, -0.035);
}

// One tiny folded leaf, with its tip bending down.
function leaf() {
  const g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [0, 0, 0, -0.42, 0.24, 0.52, 0, 0.39, 0.52, 0.42, 0.24, 0.52, 0, 0.14, 1],
      3,
    ),
  );
  g.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 3]);
  g.computeVertexNormals();
  return g;
}

/** The fence follows the actual play boundary. Everything beyond it is scenery. */
export function makeGarden(ground: (x: number, z: number) => number) {
  const group = new T.Group();
  let state = 719;
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const box = new T.BoxGeometry();
  const board = picket();
  const drum = new T.CylinderGeometry(0.83, 1, 1, 8);
  const clump = new T.IcosahedronGeometry(1);
  const blade = leaf();
  const paint = new T.MeshLambertMaterial();
  const foliage = new T.MeshLambertMaterial({ side: T.DoubleSide });
  const transform = new T.Object3D();
  type Part = { matrix: T.Matrix4; colour: number };
  const batches = new Map<T.BufferGeometry, Part[][]>();

  function add(
    geo: T.BufferGeometry,
    colour: number,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    yaw = 0,
    pitch = 0,
    roll = 0,
  ) {
    transform.position.set(x, y, z);
    transform.scale.set(width, height, depth);
    transform.rotation.set(pitch, yaw, roll, 'YXZ');
    transform.updateMatrix();
    // Cull dense plantings in strips. From the middle of the park most of
    // these never need to go through the camera or shadow passes.
    const side = z < bounds.north ? 0 : z > bounds.south ? 1 : x < 0 ? 2 : 3;
    const key = geo === blade || geo === clump || geo === board ? side : 0;
    if (!batches.has(geo)) batches.set(geo, [[], [], [], []]);
    batches.get(geo)![key].push({ matrix: transform.matrix.clone(), colour });
  }

  const honey = 0xd58b4c,
    mint = 0x53a994,
    pine = 0x296b59;
  const west = bounds.west - 0.14,
    east = bounds.east + 0.14,
    north = bounds.north - 0.12,
    south = bounds.south + 0.27;
  const shades = [0xf8c88b, 0xeaaa6c, 0xf2bb7e, 0xf8c488];
  function fence(x: number, z: number, length: number, alongZ = false) {
    const yaw = alongZ ? -Math.PI / 2 : 0;
    const n = Math.round(length / 0.28),
      spacing = length / n;
    const xx = (u: number) => x + (alongZ ? 0 : u);
    const zz = (u: number) => z + (alongZ ? u : 0);
    for (let i = 0; i < n; i++) {
      const u = i * spacing,
        a = ground(xx(u), zz(u)),
        b = ground(xx(u + spacing), zz(u + spacing));
      const px = xx(u + spacing / 2),
        pz = zz(u + spacing / 2);
      const base = ground(px, pz);
      for (const h of [0.14, 0.42]) {
        add(
          box,
          honey,
          px,
          (a + b) * 0.5 + h,
          pz,
          Math.hypot(spacing, b - a) + 0.014,
          0.076,
          0.085,
          yaw,
          0,
          Math.atan2(b - a, spacing),
        );
      }
      const post = i % 7 === 0;
      if (post) {
        add(box, mint, px, base + 0.32, pz, 0.16, 0.75, 0.16);
        add(box, 0xf7d09f, px, base + 0.704, pz, 0.185, 0.05, 0.185);
      } else {
        add(board, shades[i % shades.length], px, base - 0.055, pz, 1, 0.96 + 0.08 * random(), 1, yaw);
      }
    }
  }
  fence(west, north, -1 - west);
  fence(1, north, east - 1);
  fence(west, south, east - west);

  // Timber footpaths cross the outflow on either side. Leave the water
  // visible between the boards and let the fence continue as a handrail.
  for (const x of [west, east]) {
    const dir = x === west ? -1 : 1,
      start = 3.08,
      end = 5.32;
    const high = ground(x, start),
      low = ground(x, end);
    const pitch = Math.atan2(high - low, end - start);
    const deck = (z: number) => high + 0.12 + ((low - high) * (z - start)) / (end - start);
    fence(x, north, 3.08 - north, true);
    fence(x, 5.32, south - 5.32, true);
    for (let j = 0; j < 12; j++) {
      const z = 3.1 + j * 0.2;
      add(box, shades[j % 4], x + dir * 0.6, deck(z), z, 1.3, 0.11, 0.184 / cos(pitch), 0, pitch);
    }
    for (const lane of [0, 1.17]) {
      const px = x + dir * lane;
      add(box, honey, px, deck(4.2) + 0.37, 4.2, 0.085, 0.094, 2.35 / cos(pitch), 0, pitch);
      for (let k = 0; k < 4; k++) {
        const pz = start + ((end - start) * k) / 3,
          y = deck(pz);
        const foot = ground(px, pz) - 0.13;
        add(drum, pine, px, (foot + y + 0.46) / 2, pz, 0.082, y + 0.46 - foot, 0.082);
        add(drum, 0xffbc62, px, y + 0.46, pz, 0.078, 0.053, 0.078);
      }
    }
  }

  // A closed garden gate with a paw-shaped brass crest. A dog-sized
  // path continues into the trees on the other side.
  const entry = Math.max(ground(-1, north), ground(1, north));
  const lintelZ = north - 0.24;
  for (const side of [-1, 1]) {
    const base = ground(side, north) - 0.04;
    add(box, pine, side, (entry + 1.23 + base) * 0.5, north - 0.12, 0.18, entry + 1.23 - base, 0.38);
    add(box, 0xffbb61, side, entry + 1.23, lintelZ, 0.227, 0.07, 0.227);
    add(drum, 0xffe8a4, side, entry + 1.29, lintelZ, 0.072, 0.091, 0.072);
    for (let i = 0; i < 5; i++) {
      const x = side * (0.1 + i * 0.18);
      const foot = ground(x, north) - 0.06;
      add(board, mint, x, foot, north, 0.8, 1.26 - 0.07 * i + (entry - 0.06 - foot) / 0.64, 1);
    }
  }
  add(box, pine, 0, entry + 1.11, lintelZ, 2.36, 0.175, 0.41);
  add(box, mint, 0, entry + 1.22, lintelZ, 2.46, 0.079, 0.46);
  for (const offset of [0.07, 0.235]) {
    add(box, 0xffebbe, 0, entry + 1.271, lintelZ + offset - 0.16, 1.96, 0.024, 0.025);
  }
  add(drum, pine, 0, entry + 1.27, lintelZ, 0.35, 0.086, 0.35);
  add(drum, 0xfac05c, 0, entry + 1.33, lintelZ + 0.067, 0.13, 0.042, 0.112);
  for (let k = 0; k < 4; k++) {
    const t = (k - 1.5) * 0.73;
    add(drum, 0xffd985, 0.18 * sin(t), entry + 1.33, lintelZ + 0.026 - 0.18 * cos(t), 0.048, 0.042, 0.058);
  }
  for (let i = 0; i < 14; i++) {
    const z = north - 0.35 - i * 0.59,
      x = (i % 2 ? -0.19 : 0.19) + 0.54 * sin(i * 0.27);
    const slope = Math.atan(ground(x + 0.5, z) - ground(x - 0.5, z));
    add(drum, i % 2 ? 0xe4c590 : 0xf2d6aa, x, ground(x, z) + 0.016, z, 0.68, 0.096, 0.36, 0, 0, slope);
  }

  function sprig(x: number, y: number, z: number, r: number, colours: number[]) {
    const phase = random() * tau;
    for (let j = 0; j < 7; j++) {
      const l = r * (0.79 + 0.32 * random());
      add(
        blade,
        colours[j % colours.length],
        x,
        y,
        z,
        l * 0.74,
        l,
        l,
        phase + (j * tau) / 7,
        random() * 0.5 - 0.33,
      );
    }
  }

  const greens = [0x83b63b, 0x669c37, 0x9cc643, 0x569b50, 0x94bc44];
  const blooms = [
    [0xff94aa, 0xffbbce, 0xe37f9f],
    [0xa48bdc, 0xc1b8fc, 0x867ccb],
    [0xfff3d8, 0xfffefa, 0xffe7b8],
  ];
  function bush(x: number, z: number, r: number, flowers = false) {
    const y = ground(x, z);
    const petals = blooms[Math.floor(random() * blooms.length)];
    add(clump, 0x438643, x, y + r * 0.19, z, r, r * 0.74, r);
    for (let k = 0; k < 5; k++) {
      const a = k * 2.4;
      const dx = x + (k ? 0.48 * r * cos(a) : 0),
        dz = z + (k ? 0.48 * r * sin(a) : 0);
      const h = y + (k ? 0.55 : 0.78) * r;
      sprig(dx, h, dz, r * 0.64, greens);
      if (flowers && k % 2 === 0) {
        for (let j = 0; j < 7; j++) {
          const t = (j * tau) / 6;
          const size = r * (0.139 + 0.042 * random());
          add(
            clump,
            petals[j % 3],
            dx + (j ? 0.18 * r * sin(t) : 0),
            h + r * (j ? 0.32 : 0.43),
            dz + (j ? 0.18 * r * cos(t) : 0),
            size,
            size * 0.9,
            size,
            t,
          );
        }
      }
    }
  }

  // A discontinuous flowering hedge leaves room to see the creek and the gate.
  for (const side of [-1, 1]) {
    for (let x = west - 0.46; x <= east + 0.55; x += 0.64 + random() * 0.62) {
      if (side < 0 && Math.abs(x) < 1.31) continue;
      const z = (side < 0 ? north : south) + side * (0.7 + random() * 0.33);
      bush(x, z, 0.39 + random() * 0.29, random() < 0.66);
    }
    for (let z = north; z <= south; z += 0.57 + random() * 0.68) {
      if (Math.abs(z - 4.2) < 1.63) continue;
      const x = (side < 0 ? west : east) + side * (0.73 + random() * 0.35);
      bush(x, z, 0.4 + random() * 0.33, random() < 0.7);
    }
  }

  const crowns = [
    [0x36804c, 0x62a144, 0x88bd45, 0xa8cc50],
    [0x286746, 0x438e52, 0x63ad55, 0x83bf4a],
    [0x587728, 0x99ab36, 0xbcc340, 0xdfcf5a],
  ];
  function oak(x: number, z: number, r: number, distant = false) {
    const y = ground(x, z);
    const h = 1.13 + r * 0.33;
    const colours = crowns[Math.floor(random() * crowns.length)];
    add(drum, 0x845039, x, y + h * 0.45, z, r * 0.16, h * 1.18, r * 0.16);
    add(clump, colours[0], x, y + h - 0.28, z, r * 0.9, r * 0.51, r * 0.94);
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4,
        t = Math.sqrt(j / 9),
        d = r * t * 0.68;
      const bx = x + d * sin(a),
        bz = z + d * cos(a);
      const by = y + h + r * (0.4 - 0.54 * t),
        s = r * (0.36 + random() * 0.17);
      add(clump, colours[t < 0.6 ? 2 : 1], bx, by, bz, s, s * 0.83, s, a);
      if (!distant || j < 3) sprig(bx, by + s * 0.46, bz, s * 0.89, colours.slice(1));
    }
  }
  for (const side of [-1, 1]) {
    for (let x = west - 6.7; x < east + 7.8; x += 1.94 + random() * 1.12) {
      if (side < 0 && Math.abs(x) < 1.82) continue;
      const z = side < 0 ? north : south;
      oak(x, z + side * (2.14 + random() * 0.82), 0.97 + 0.38 * random());
      oak(x + 1.26, z + side * (4.73 + random()), 1.15 + 0.2 * random(), true);
    }
    for (let z = north; z < south + 0.5; z += 1.77 + random() * 1.16) {
      const x = side < 0 ? west : east;
      if (Math.abs(z - creek(x)) > 1.48) oak(x + side * (1.94 + random()), z, 1.08 + 0.26 * random());
      if (Math.abs(z + 0.93 - creek(x)) > 1.48) oak(x + side * (4.08 + random() * 1.4), z + 0.93, 1.3, true);
    }
  }

  const tint = new T.Color();
  for (const [geo, sections] of batches) {
    for (const section of sections) {
      if (!section.length) continue;
      const mesh = new T.InstancedMesh(geo, geo === blade ? foliage : paint, section.length);
      section.forEach(({ matrix, colour }, i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, tint.setHex(colour));
      });
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
  return group;
}
