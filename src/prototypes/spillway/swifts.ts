import * as T from 'three';
import { finish, hasIntake, track, walls } from './course';

const { sin, cos, atan2, hypot } = Math;
const { smoothstep, euclideanModulo } = T.MathUtils;

// Half-span, leading edge, trailing edge. The wrist projects ahead of
// the chest and the long primaries curve almost back to the fork.
const wing = [
  [0.05, -0.14, 0.13],
  [0.17, -0.2, 0.076],
  [0.32, -0.225, 0.036],
  [0.47, -0.2, 0.037],
  [0.63, -0.125, 0.068],
  [0.78, -0.005, 0.138],
  [0.91, 0.15, 0.225],
  [1, 0.32, 0.325],
];

function swift(material: T.MeshLambertMaterial) {
  const points: number[] = [],
    colors: number[] = [],
    index: number[] = [];
  const color = new T.Color();
  function vertex(x: number, y: number, z: number, tint: number) {
    points.push(x, y, z);
    color.setHex(tint).toArray(colors, colors.length);
  }
  function join(n: number, closed = false) {
    const start = points.length / 3 - 2 * n;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = start + i,
        b = start + ((i + 1) % n);
      index.push(a, b, a + n, b, b + n, a + n);
    }
  }

  // Sections from bill to rump, looking down local -Z. A pale chin is
  // just visible in reflected light when the bird turns across the sun.
  for (const [z, y, r] of [
    [-0.36, 0, 0.004],
    [-0.3, 0.01, 0.036],
    [-0.26, 0.02, 0.075],
    [-0.19, 0.022, 0.088],
    [-0.093, 0, 0.106],
    [0.043, -0.01, 0.093],
    [0.16, -0.006, 0.055],
    [0.24, 0, 0.025],
  ]) {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const throat = z < -0.16 && z > -0.3 && sin(a) < -0.6;
      vertex(r * cos(a), y + r * sin(a), z, throat ? 0xb6aba0 : sin(a) < 0 ? 0x534945 : 0x252e3b);
    }
    if (points.length > 24) join(8, true);
  }
  const tail = points.length / 3;
  for (let i = 1; i < 7; i++) {
    index.push(0, i + 1, i, tail - 8, tail - 8 + i, tail - 7 + i);
  }
  for (const side of [-1, 1]) {
    vertex(0, 0, 0.14, 0x293240);
    vertex(side * 0.05, 0, 0.14, 0x384351);
    vertex(0, 0.016, 0.34, 0x3e3c41);
    vertex(side * 0.096, 0.012, 0.36, 0x393c45);
    join(2);
    vertex(side * 0.14, 0.023, 0.51, 0x242939);
    index.push(points.length / 3 - 3, points.length / 3 - 2, points.length / 3 - 1);
  }
  const shoulders = points.length / 3;
  for (let i = 0; i < 2; i++) {
    for (const [span] of wing) {
      vertex(0, 0, 0, 0x253142);
      vertex(0, 0, 0, span < 0.5 ? 0x3e4856 : 0x303549);
      vertex(0, 0, 0, span < 0.78 ? 0x645750 : 0x494042);
      if (span > wing[0][0]) join(3);
    }
  }
  const geometry = new T.BufferGeometry();
  const pos = new T.Float32BufferAttribute(points, 3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position', pos);
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(index);
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), 1.2);
  const mesh = new T.Mesh(geometry, material);
  mesh.receiveShadow = true;

  function pose(beat: number, power: number, dive: number, bank: number) {
    const lift = 0.12 + power * 0.77 * sin(beat);
    const recover = power * Math.max(0, cos(beat));
    let n = shoulders;
    for (const side of [-1, 1]) {
      const fan = 1 + 0.38 * Math.abs(bank) - 0.41 * dive;
      const fork = tail + (side < 0 ? 0 : 5);
      pos.setX(fork + 3, side * 0.096 * fan);
      pos.setX(fork + 4, side * 0.14 * fan);
      // Preserve bone lengths. Fold the hand back on recovery and delay
      // the outer feathers by a fraction of the shoulder stroke.
      let x = 0.05,
        y = 0.025,
        z = -0.005;
      let lastSpan = x,
        lastMid = z;
      for (const [span, front, back] of wing) {
        const mid = (front + back) / 2,
          chord = back - front;
        const wrist = smoothstep(span, 0.29, 0.55);
        const fold = wrist * (0.45 * dive + 0.4 * recover + 0.055 * side * bank);
        const angle = lift - wrist * (0.17 + 0.39 * power * cos(beat)) - 0.12 * span ** 3;
        const dx = span - lastSpan,
          dz = mid - lastMid;
        const reach = dx * cos(fold) - dz * sin(fold);
        x += reach * cos(angle);
        y += reach * sin(angle);
        z += dx * sin(fold) + dz * cos(fold);
        lastSpan = span;
        lastMid = mid;
        const twist = chord * (0.058 + wrist * 0.21 * power * cos(beat));
        pos.setXYZ(n++, side * x, y + twist, z - chord / 2);
        pos.setXYZ(n++, side * x, y + chord * 0.1, z - chord * 0.16);
        pos.setXYZ(n++, side * x, y - twist, z + chord / 2);
      }
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
  }
  return { mesh, pose };
}

export function swifts(scene: T.Scene) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  // Climb in the spray ahead of each cascade, then peel off over the
  // side court. The second pass mirrors with the first wall's handedness.
  const court = [
    [12, 6.35, 25],
    [20, 5.2, 28],
    [31, 9, 29],
    [40, 11, 21],
    [36, 8, 11],
    [23, 7.5, 10],
    [12, 7.9, 7],
    [7, 4.45, 15],
  ];
  const wall = walls[0];
  const deck = track(finish).y;
  const runs = [
    court,
    // Keep the back turn downstream of the arcade's reservoir, even
    // when the wall has the shortest approach and is on the same bank.
    court.map(([x, y, d]) => [wall.x + wall.side * (x + 11), wall.y + y + 5.7, wall.lip + d * 0.88 - 24]),
    // Rise beside the deck beyond the rings, then skim below the gulls.
    [
      [-8, 3.6, 18],
      [7, 3.9, 19],
      [22, 0, 23],
      [31, -2, 34],
      [24, -1.5, 44],
      [4, -0.9, 39],
      [-15, -1.4, 43],
      [-26, -2, 33],
      [-22, 0.5, 21],
    ].map(([x, y, d]) => [x, deck + y, finish + d]),
  ];
  const flights = runs.flatMap((path, i) => {
    // The first circuit follows the intake spray. Other launch districts
    // may have occupied upper floors across this flight path.
    if (i === 0 && !hasIntake) return [];
    const curve = new T.CatmullRomCurve3(
      path.map(([x, y, d]) => new T.Vector3(x, y, -d)),
      true,
    );
    // Include each control point in the distance table to keep speed
    // continuous where short bends meet the long gliding stretches.
    curve.arcLengthDivisions = path.length * 96;
    const length = curve.getLength();
    return Array.from({ length: i === 1 ? 1 : 2 }, (_, j) => {
      const bird = swift(material);
      bird.mesh.scale.setScalar(j ? 0.283 : 0.313);
      scene.add(bird.mesh);
      const phase = i * 2.3 + j * 1.7;
      const speed = 9.5 + i * 0.62;
      const offset = i * 18 - j * 5.4 - 6.8;
      // The follower rides a higher line and gains and loses ground.
      function sample(time: number, point: T.Vector3) {
        const distance = time * speed + offset + 1.6 * sin(time * 0.74 + phase);
        curve.getPointAt(euclideanModulo(distance / length, 1), point);
        point.y += 1.08 * j + 0.42 * sin(time * 1.57 + phase);
      }
      return { ...bird, phase, sample };
    });
  });

  const before = new T.Vector3(),
    after = new T.Vector3(),
    velocity = new T.Vector3();
  const step = 0.24;
  return function update(time: number, position: T.Vector3) {
    for (const { mesh, pose, phase, sample } of flights) {
      const p = mesh.position;
      sample(time, p);
      mesh.visible = position.distanceToSquared(p) < 128 ** 2;
      if (!mesh.visible) continue;
      // Average the turn across a short arc. The inward acceleration
      // determines roll, and the flight tangent gives heading and pitch.
      sample(time - step, before);
      sample(time + step, after);
      velocity.subVectors(after, before).normalize();
      const turn = after.add(before).addScaledVector(p, -2);
      const bank = atan2(turn.x * velocity.z - turn.z * velocity.x, 9.81 * step ** 2);
      const pitch = atan2(velocity.y, hypot(velocity.x, velocity.z));
      mesh.rotation.set(pitch + 0.045, atan2(-velocity.x, -velocity.z), bank, 'YXZ');
      const power = smoothstep(sin(1.87 * time + phase) + pitch, 0.7, 1.03);
      pose(time * (41 + phase) + phase, power, smoothstep(-pitch, 0.06, 0.38), bank);
    }
  };
}
