import * as T from 'three';
import { Forge, group, knot, brass, cord, oak, endgrain } from './crossing-craft';
import { ground } from './geography';
const { sin, cos, PI, min, max, hypot, atan2 } = Math;
const { smoothstep } = T.MathUtils;
const cream = 0xefd6a0,
  hide = 0x653828,
  blue = 0x305960,
  peach = 0xd29864;
export const contactMap = () => {
  const t = document.createElement('canvas');
  t.width = t.height = 32;
  const c = t.getContext('2d')!,
    g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, '#160b1ece');
  g.addColorStop(0.45, '#160b1e70');
  g.addColorStop(1, '#160b1e00');
  c.fillStyle = g;
  c.fillRect(0, 0, 32, 32);
  return new T.CanvasTexture(t);
};
export function shadow(root: T.Group, map: T.Texture, w: number, d: number) {
  const feet = knot(
    root,
    new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })),
    0,
    0.044,
    0,
  );
  feet.rotation.x = -PI / 2;
  return feet;
}

// Both characters face +Z at rest. The folded hood, winter apron and crook
// all follow moving joints, even during the small changes of weight at rest.
function villager(parent: T.Group, map: T.Texture, iva: boolean) {
  const pivot = group(parent),
    waist = group(pivot, 0, 0.78),
    shoulders = group(waist);
  pivot.name = iva ? 'Iva • ropewright' : 'Orri • shepherd';
  shadow(pivot, map, 1.44, 1.15);
  const tunic = iva ? 0x427a80 : 0x947130,
    cloth = iva ? 0xf5dcae : 0x527061;
  const b = new Forge(),
    head = new Forge();
  b.loft(tunic, [
    [-0.2, 0.289, 0.19],
    [-0.13, 0.31, 0.21],
    [0.09, 0.223, 0.169],
    [0.315, 0.263, 0.178],
    [0.49, 0.279, 0.19],
    [0.55, 0.205, 0.15],
    [0.59, 0.155, 0.123],
  ]);
  b.loft(hide, [
    [0.065, 0.256, 0.202],
    [0.14, 0.251, 0.19],
  ]);
  b.box(0, 0.105, 0.193, 0.095, 0.073, 0.022, brass);
  b.box(0, 0.105, 0.209, 0.055, 0.043, 0.015, hide);
  b.loft(
    0x59392c,
    [
      [-0.039, 0.073, 0.067, 0.246, 0.036],
      [0.041, 0.098, 0.074, 0.246, 0.036],
      [0.115, 0.073, 0.047, 0.246, 0.036],
    ],
    7,
  );
  b.beam([0.249, 0.044, 0.102], [0.249, 0.047, 0.118], 0.022, 0.023, brass, 6);
  if (iva) {
    for (const k of [-1, 1]) {
      b.rail([k * 0.185, 0.539, 0.113], [k * 0.102, 0.147, 0.17], 0.043, 0.04, hide);
      b.box(k * 0.149, 0.349, 0.172, 0.039, 0.042, 0.047, brass);
    }
    b.quad(
      [-0.207, -0.197, 0.202],
      [0.206, -0.197, 0.202],
      [0.171, 0.064, 0.193],
      [-0.171, 0.064, 0.193],
      0x974e2c,
    );
    b.rail([-0.207, -0.174, 0.207], [0.207, -0.174, 0.207], 0.016, 0.026, endgrain);
    for (let i = 0; i < 3; i++) b.hoop(-0.246, -0.02, 0.19 + 0.022 * i, 0.103, 0.016, cord, 10);
  } else {
    b.loft(0x314b44, [
      [-0.286, 0.329, 0.188, 0, -0.131],
      [-0.221, 0.326, 0.19, 0, -0.108],
      [0.317, 0.259, 0.148, 0, -0.125],
      [0.529, 0.319, 0.21, 0, -0.054],
      [0.612, 0.218, 0.161],
    ]);
    for (let i = -3; i <= 3; i++)
      b.oval(i * 0.082, 0.49 + 0.012 * i * i, 0.172 - 0.009 * i * i, 0.076, 0.094, 0.066, cream, 6);
  }
  b.loft(iva ? 0xaf4626 : cream, [
    [0.5, 0.195, 0.188],
    [0.563, 0.216, 0.201],
    [0.637, 0.172, 0.163],
  ]);
  b.loft(peach, [
    [0.548, 0.099, 0.086],
    [0.728, 0.098, 0.099],
  ]);
  knot(shoulders, b.mesh());
  const face = group(shoulders, 0, 0.698, 0.005);
  head.loft(
    peach,
    [
      [-0.085, 0.081, 0.088, 0, 0.035],
      [-0.044, 0.143, 0.126, 0, 0.034],
      [0.073, 0.163, 0.157, 0, 0.025],
      [0.187, 0.158, 0.153, 0, 0.018],
      [0.242, 0.106, 0.117, 0, 0.005],
    ],
    11,
  );
  head.oval(0, 0.001, 0.181, 0.027, 0.039, 0.036, 0xc0784c, 6);
  const hair = iva ? 0x713527 : 0xb9ab8b;
  for (const k of [-1, 1]) {
    head.oval(k * 0.062, 0.051, 0.17, 0.015, 0.022, 0.01, 0x2b1f23, 6);
    head.beam([k * 0.036, 0.089, 0.174], [k * 0.102, 0.096, 0.142], 0.009, 0.014, hair, 6);
    head.oval(k * 0.164, 0.014, 0.016, 0.031, 0.049, 0.021, peach, 6);
    head.oval(k * 0.126, 0.117, 0.054, 0.059, 0.139, 0.076, hair, 7);
    if (iva) {
      head.oval(k * 0.17, -0.044, 0.058, 0.017, 0.021, 0.012, brass, 6);
      for (let i = 0; i < 5; i++)
        head.oval(
          k * (0.187 + 0.01 * sin(4 * i)),
          -0.018 - i * 0.056,
          -0.066 + 0.018 * i,
          0.049 - i * 0.003,
          0.054,
          0.05,
          i % 2 ? 0x863e26 : hair,
          6,
        );
      head.oval(k * 0.194, -0.244, 0.009, 0.044, 0.026, 0.045, brass, 6);
    } else {
      head.oval(k * 0.064, -0.031, 0.18, 0.075, 0.029, 0.025, 0xdfd2b5, 6);
      head.oval(k * 0.14, -0.011, 0.091, 0.036, 0.115, 0.061, hair, 7);
    }
  }
  if (iva) {
    head.loft(hair, [
      [-0.133, 0.102, 0.079, 0, -0.089],
      [0.067, 0.184, 0.108, 0, -0.076],
      [0.205, 0.176, 0.148, 0, -0.045],
      [0.263, 0.103, 0.093],
    ]);
    head.loft(
      blue,
      [
        [0.146, 0.204, 0.201],
        [0.204, 0.224, 0.212],
        [0.287, 0.182, 0.166, -0.021, -0.043],
        [0.327, 0.112, 0.111, -0.058, -0.079],
        [0.346, 0.057, 0.068, -0.097, -0.113],
      ],
      11,
    );
    head.loft(0x589699, [
      [0.129, 0.207, 0.207],
      [0.184, 0.211, 0.219],
    ]);
    head.oval(0.106, 0.164, 0.19, 0.032, 0.035, 0.015, brass, 6);
  } else {
    head.loft(hair, [
      [-0.245, 0.034, 0.047, 0.027, 0.14],
      [-0.105, 0.116, 0.101, 0, 0.115],
      [-0.012, 0.142, 0.076, 0, 0.095],
    ]);
    head.loft(tunic, [
      [-0.157, 0.172, 0.16, 0, -0.1],
      [0.094, 0.214, 0.163, 0, -0.071],
      [0.227, 0.194, 0.182, 0, -0.025],
      [0.345, 0.095, 0.11, 0, -0.068],
      [0.407, 0.031, 0.043, 0, -0.147],
    ]);
    head.loft(0xb98638, [
      [0.119, 0.219, 0.218],
      [0.171, 0.23, 0.222],
      [0.203, 0.209, 0.207],
    ]);
  }
  knot(face, head.mesh());
  const limbs = [-1, 1].map((side) => {
    const leg = new Forge();
    leg.loft(0x423634, [
      [-0.52, 0.071, 0.083],
      [-0.35, 0.088, 0.097, 0, 0.037],
      [-0.12, 0.116, 0.121],
      [0.022, 0.103, 0.106],
    ]);
    leg.loft(0x5d382a, [
      [-0.769, 0.101, 0.154, 0, 0.031],
      [-0.7, 0.105, 0.147, 0, 0.04],
      [-0.6, 0.083, 0.084],
      [-0.452, 0.092, 0.093],
    ]);
    leg.loft(0x31242a, [
      [-0.78, 0.106, 0.167, 0, 0.036],
      [-0.741, 0.108, 0.169, 0, 0.036],
    ]);
    leg.loft(0x905638, [
      [-0.502, 0.097, 0.106],
      [-0.436, 0.102, 0.105],
    ]);
    const hip = knot(waist, leg.mesh(), 0.131 * side, 0, 0);
    const arm = new Forge(),
      fore = new Forge();
    arm.loft(cloth, [
      [-0.333, 0.079, 0.08],
      [-0.151, 0.096, 0.091],
      [-0.024, 0.114, 0.114],
      [0.049, 0.093, 0.092],
      [0.078, 0.046, 0.053],
    ]);
    fore.loft(tunic, [
      [-0.271, 0.062, 0.064],
      [-0.226, 0.079, 0.084],
      [-0.074, 0.077, 0.088],
      [0.005, 0.073, 0.078],
      [0.05, 0.043, 0.048],
    ]);
    fore.loft(hide, [
      [-0.246, 0.071, 0.067],
      [-0.177, 0.082, 0.083],
    ]);
    fore.oval(0, -0.294, 0.002, 0.069, 0.1, 0.067, 0xad6838, 7);
    fore.oval(-side * 0.055, -0.27, 0.04, 0.033, 0.041, 0.041, 0xbc773f, 6);
    if (iva && side === 1) {
      for (let i = 0; i < 3; i++) fore.hoop(0, -0.32, 0.029 - 0.017 * i, 0.093 - i * 0.011, 0.016, cord, 9);
      fore.beam([-0.094, -0.304, 0.027], [0.103, -0.304, 0.027], 0.021, 0.032, brass, 6);
    }
    if (!iva && side === 1) {
      // Shepherd's crooked ash staff, pinned through the mitten.
      fore.beam([0, -0.327, 0.053], [0, -0.894, -0.532], 0.024, 0.021, oak, 7);
      fore.beam([0, -0.327, 0.053], [0, 0.22, 0.609], 0.023, 0.026, endgrain, 7);
      for (let k = 0; k < 8; k++) {
        const a = (i: number): [number, number, number] => [
          0.078 - 0.078 * cos(i * 0.47),
          0.22 + 0.059 * sin(i * 0.47),
          0.609 + 0.059 * sin(i * 0.47),
        ];
        fore.beam(a(k), a(k + 1), 0.024, 0.024, endgrain, 5);
      }
    }
    const shoulder = knot(shoulders, arm.mesh(), side * 0.265, 0.484);
    shoulder.rotation.z = side * 0.116;
    const elbow = knot(shoulder, fore.mesh(), 0, -0.3);
    return { hip, shoulder, elbow, side };
  });
  const line = iva
    ? knot(
        pivot,
        new T.Mesh(new T.CylinderGeometry(0.012, 0.015, 1, 6), new T.MeshLambertMaterial({ color: cord })),
      )
    : null;
  const ends = [new T.Vector3(), new T.Vector3()],
    toward = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  function pose(t: number, walk: number, stride: number, work = 0, wave = 0) {
    const breath = sin(t * 2.4);
    waist.position.y = 0.781 + 0.004 * breath + 0.031 * walk * (1 - 2 * cos(stride) ** 2);
    shoulders.rotation.x = 0.045 + 0.082 * walk + 0.083 * work + 0.028 * work * sin(t * 4.1);
    shoulders.rotation.z = 0.018 * breath + 0.041 * walk * sin(stride);
    shoulders.rotation.y = 0.027 * sin(t * 0.68) + 0.063 * walk * cos(stride);
    face.rotation.x = (0.19 + 0.03 * breath) * work - 0.057 + 0.044 * sin(t * 1.8);
    face.rotation.y = 0.21 * sin(t * 1.07) * (1 - walk) + 0.036 * walk;
    for (const { hip, shoulder, elbow, side } of limbs) {
      hip.rotation.x = 0.46 * walk * side * sin(stride);
      shoulder.rotation.x =
        -0.109 - 0.36 * walk * side * sin(stride) - work * (0.545 + side * 0.26 * sin(t * 4.1));
      elbow.rotation.x = -0.28 - 0.49 * work;
      if (!iva && side === 1) {
        shoulder.rotation.x = -0.156 - 0.054 * walk * sin(stride);
        elbow.rotation.x = -0.65;
      }
      if (!iva && side === -1) {
        shoulder.rotation.z = side * (0.116 + wave * (1.814 + 0.169 * sin(6.76 * t)));
        elbow.rotation.z = side * wave * (1.06 + 0.22 * sin(t * 6.76));
      }
    }
    if (line) {
      // Thread stays taut between the knuckles as the wrists move apart.
      line.visible = work > 0.6;
      if (line.visible) {
        for (let i = 0; i < 2; i++) {
          ends[i].set(0, -0.302, 0.023);
          pivot.worldToLocal(limbs[i].elbow.localToWorld(ends[i]));
        }
        toward.subVectors(ends[1], ends[0]);
        line.scale.y = toward.length();
        line.position.lerpVectors(ends[0], ends[1], 0.5);
        line.quaternion.setFromUnitVectors(up, toward.normalize());
      }
    }
  }
  return { pivot, pose };
}
function sheep(parent: T.Group, map: T.Texture, id: number) {
  const pivot = group(parent),
    body = group(pivot, 0, 0.618);
  pivot.name = 'Bellwether ' + (id + 1);
  pivot.scale.setScalar([1, 0.92, 0.86, 0.76][id]);
  const feet = shadow(pivot, map, 1.17, 1.76);
  const tuft = id === 1 ? 0xdec699 : id === 2 ? 0xb29976 : 0xf5e4c6;
  const fleece = new Forge(),
    mask = new Forge(),
    dark = 0x493338;
  fleece.oval(0, -0.019, 0, 0.341, 0.329, 0.562, tuft, 11);
  for (let i = 0; i < 10; i++) {
    const a = (2 * PI * i) / 10;
    fleece.oval(0.192 * sin(a), 0.072 + 0.031 * sin(2.45 * i), 0.369 * cos(a), 0.176, 0.206, 0.216, tuft, 8);
  }
  fleece.oval(0, 0.158, 0.069, 0.296, 0.196, 0.393, tuft, 8);
  fleece.oval(0, -0.039, -0.524, 0.081, 0.136, 0.069, tuft, 6);
  fleece.oval(0, 0.084, 0.405, 0.19, 0.201, 0.176, tuft);
  const neck = new Forge();
  neck.beam([0, 0, 0], [0, 0.018, 0.223], 0.162, 0.143, tuft, 9);
  neck.beam([0, 0.007, 0.084], [0, 0.009, 0.126], 0.161, 0.168, cord, 9);
  neck.loft(brass, [
    [-0.219, 0.069, 0.06, 0, 0.114],
    [-0.111, 0.046, 0.05, 0, 0.114],
  ]);
  const throat = knot(body, neck.mesh(), 0, 0.061, 0.389);
  knot(body, fleece.mesh());
  mask.loft(
    dark,
    [
      [-0.218, 0.069, 0.085, 0, 0.213],
      [-0.144, 0.093, 0.119, 0, 0.16],
      [-0.016, 0.14, 0.153, 0, 0.077],
      [0.102, 0.162, 0.149, 0, 0.021],
      [0.152, 0.118, 0.123],
    ],
    8,
  );
  mask.oval(0, 0.116, 0.035, 0.178, 0.114, 0.164, tuft, 8);
  for (const side of [-1, 1]) {
    mask.beam([0.112 * side, 0.087, 0.049], [0.261 * side, 0.015, 0.014], 0.074, 0.019, dark, 6);
    mask.oval(0.101 * side, 0.01, 0.188, 0.017, 0.022, 0.02, 0xffedbb, 6);
    mask.oval(0.104 * side, 0.011, 0.196, 0.012, 0.016, 0.02, 0x110918, 5);
    if (!id) {
      for (let i = 0; i < 8; i++) {
        const a = (i: number): [number, number, number] => [
          side * (0.105 + i * 0.017),
          0.081 + 0.122 * sin(0.55 * i),
          0.113 + 0.147 * cos(i * 0.55),
        ];
        mask.beam(a(i), a(i + 1), 0.044 - i * 0.004, 0.04 - i * 0.004, 0xc39357, 6);
      }
    }
  }
  const head = knot(body, mask.mesh(), 0, 0.132, 0.555);
  const leg = new Forge();
  leg.loft(
    dark,
    [
      [-0.421, 0.043, 0.064, 0, 0.009],
      [-0.373, 0.051, 0.062],
      [-0.332, 0.031, 0.042],
      [-0.18, 0.049, 0.041, 0, -0.034],
      [-0.09, 0.044, 0.047],
      [0, 0.069, 0.076],
    ],
    6,
  );
  const foot = leg.mesh();
  const legs = [-1, 1].flatMap((side) =>
    [-1, 1].map((front) => ({ hoof: knot(body, foot.clone(), side * 0.182, -0.199, front * 0.287), side, front })),
  );
  function pose(t: number, walk: number, stride: number, graze: number, slope: number) {
    body.position.y = 0.618 + 0.008 * sin(t * 2) + walk * 0.022 * sin(stride * 2);
    body.rotation.x = slope;
    feet.rotation.x = -PI / 2 + slope;
    body.rotation.z = 0.028 * walk * sin(stride);
    head.rotation.y = (0.19 * sin(t * 1.3) + 0.14 * sin(t * 0.77)) * (1 - walk);
    head.position.y = 0.131 - 0.414 * graze;
    head.position.z = 0.558 + 0.02 * graze;
    throat.rotation.x = atan2(0.061 - head.position.y, head.position.z - 0.389);
    throat.scale.z = hypot(0.061 - head.position.y, head.position.z - 0.389) / 0.192;
    head.rotation.x = 0.14 + 0.1 * walk * sin(stride * 2) + 0.598 * graze + 0.039 * sin(t * 4.5);
    for (const { hoof, side, front } of legs)
      hoof.rotation.x = walk * 0.61 * side * front * sin(stride) + 0.09 * front;
  }
  return { pivot, pose };
}

type Position = [number, number];
const platform = (ferry: boolean, s: number) =>
  ferry
    ? 17.5 - 11 * smoothstep(s, 37, 51)
    : 19.5 - 15 * (smoothstep(s, 21, 31) - smoothstep(s, 35, 42) + smoothstep(s, 46, 56));
function along(path: Position[], fraction: number): Position {
  let total = 0;
  for (let i = 1; i < path.length; i++) total += hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  let remain = fraction * total;
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      [u, w] = path[i];
    const d = hypot(x - u, z - w);
    if (remain <= d) {
      const k = remain / (d || 1);
      return [x + (u - x) * k, z + (w - z) * k];
    }
    remain -= d;
  }
  return path.at(-1)!;
}
export function passengers(root: T.Group) {
  const crowd = group(root),
    map = contactMap(),
    iva = villager(crowd, map, true),
    keeper = villager(crowd, map, false);
  const flock = Array.from({ length: 4 }, (_, i) => sheep(crowd, map, i)),
    focus = new T.Vector3();
  crowd.userData.noCutaway = true;
  iva.pivot.userData.place = 'iva';
  for (const member of [keeper, ...flock]) {
    member.pivot.userData.place = 'shear';
    member.pivot.userData.landing = 'flock';
  }
  // The same simulation clock drives the hoist, the passengers and the
  // camera focus. Seeking or loading a save mid-crossing is deterministic.
  const spots: Position[] = [
    [3.06, 26.84],
    [4.84, 26.98],
    [2.65, 28.29],
    [4.39, 28.46],
    [5.62, 29.05],
  ];
  const berths: Position[] = [
    [-0.91, -0.59],
    [0.91, -0.56],
    [-0.93, 0.72],
    [0.93, 0.71],
    [0, 0.32],
  ];
  function locate(i: number, ferry: boolean, t: number): Position {
    const [x, z] = spots[i],
      [ox, oz] = berths[i];
    const launch = ferry ? 32 : i < 2 ? 17 : 42,
      leave = ferry ? 51 : i < 2 ? 31 : 56;
    const u = ferry ? -32 : 32,
      lane = u + ox;
    const rz = ferry ? oz : i < 2 ? 0 : oz - 0.59;
    const near = ferry ? 17.5 : 19.5,
      far = ferry ? 6.5 : 4.5;
    const delay = ferry ? 0 : 0.38 * i,
      first = near + 3.6 + oz;
    if (t < launch) {
      const route: Position[] = ferry
        ? [
            [4, 27.6],
            [-7, 41.4],
            [-11, 42.7],
            [-28, 42.7],
            [u, 36],
            [u, near + 3.6],
          ]
        : [
            [x, z],
            [19, i === 4 ? 29.05 : 26.5 + oz],
            [lane, i === 4 ? 27.72 : 25.58 + oz],
            [lane, first],
          ];
      const stop = ferry ? 32 : i < 2 ? 17 : i === 4 ? 22.5 : 21;
      const [px, pz] = along(route, smoothTravel((t - delay) / (stop - delay)));
      if (!ferry) return [px, pz];
      const gather = smoothstep(t, 0, 6);
      const rank = i === 4 ? 1.84 - 1.52 * smoothstep(t, 5, 10) : oz;
      return [px + (x - 4) * (1 - gather) + ox * gather, pz + (z - 27.6) * (1 - gather) + rank * gather];
    }
    if (t < leave) {
      const load = smoothTravel((t - launch) / (ferry ? 5 : 4));
      return [lane, first + load * (platform(ferry, t) + rz - first)];
    }
    if (ferry && t <= 61) return [lane, far + rz - 15.714 * smoothTravel((t - leave) / 10)];
    const finish = ferry ? 65 : i < 2 ? 39 : 65,
      finalZ = ferry ? -10 : -1.65;

    const restX = [-2.24, 2.22, -3.26, 3.26, 1.63][i];
    const restZ = [-0.961, -1.043, 0.322, 0.376, 0.796][i];
    if (ferry)
      return along(
        [
          [lane, far + rz - 15.714],
          [u + restX, finalZ + restZ],
        ],
        smoothTravel((t - 61) / 4),
      );
    const k = smoothTravel((t - leave) / (finish - leave));
    return along(
      [
        [lane, far + rz],
        [lane, far - 3],
        [lane, finalZ + oz + 0.57],
        [u + restX, finalZ + restZ],
      ],
      k,
    );
  }
  let previous: number | undefined;
  function update(
    clock: number,
    reduced: boolean,
    opening: number,
    ferry: boolean,
    convoy: number,
    arrival: number,
  ) {
    const t = convoy * 65;
    const now = reduced ? 0 : clock;
    const turn = previous === undefined || clock < previous || reduced ? PI : (clock - previous) * 4.22;
    previous = clock;
    const exit = smoothstep(opening, 0.26, 0.99);
    iva.pivot.visible = opening > 0.191;
    iva.pivot.position.set(-20.05, 1.5, 38.151 + 1.849 * exit);
    iva.pivot.rotation.y = -0.32 * exit - 0.08 * sin(now * 0.69);
    iva.pose(now, sin(exit * PI), exit * PI * 3.4, t === 0 ? 0.78 * exit : 0);
    let lead: Position = spots[0];
    for (let i = 0; i <= 4; i++) {
      const [x, z] = locate(i, ferry, t),
        [px, pz] = locate(i, ferry, max(0, t - 0.264)),
        [nx, nz] = locate(i, ferry, t > 0 ? t + 0.264 : 0);
      let [dx, dz] = [nx - px, nz - pz];
      const stray = i === 3 && t === 0;
      const returning = stray ? 1 - arrival : 0;
      if (stray && arrival > 0 && arrival < 1) {
        dx = -0.448;
        dz = -0.29;
      }
      const walking = !(ferry ? t >= 37 && t <= 51 : i >= 2 ? t >= 46 && t <= 56 : t >= 21 && t <= 31);
      const amount = walking ? min(1, hypot(dx, dz) * 1.85) : 0;
      const actor = i === 4 ? keeper.pivot : flock[i].pivot;
      const angle = atan2(dx, dz),
        idle = i === 4 ? -0.7 : PI / 2 + 1.55 * i + 0.229 * sin(0.74 * now + i);
      // The sheep look over the deck when moving, holding their heading
      // at the rest between the two halves of a load.
      const settled = ferry ? t > 29 && t < 53 : t > (i < 2 ? 15 : 19) && t < (i < 2 ? 32 : 57);
      const facing = settled ? PI + 0.135 * sin(now + i) : idle;
      const side =
        facing + atan2(sin(angle - facing), cos(angle - facing)) * smoothstep(hypot(dx, dz), 0.015, 0.23);
      const y = ground(x, z),
        slope = atan2(
          ground(x - 0.27 * sin(side), z - 0.27 * cos(side)) - ground(x + 0.27 * sin(side), z + 0.27 * cos(side)),
          0.54,
        );
      actor.position.set(x + 6.41 * returning, y, z + 3.86 * returning);
      const a = side - actor.rotation.y;
      actor.rotation.y += T.MathUtils.clamp(atan2(sin(a), cos(a)), -turn, turn);
      if (i === 4) {
        const call = ferry ? 43.4 : 25;
        const wave = smoothstep(t, call, call + 0.68) - smoothstep(t, call + 2.63, call + 3.41);
        keeper.pose(now, amount, 5 * t, 0, reduced ? 0 : wave);
      } else
        flock[i].pose(
          now + i * 3,
          amount,
          stray ? arrival * PI * 14 : t * 10.2 + 2 * i,
          (settled ? 0.28 : 1) * (1 - amount) * smoothstep(0.5 + 0.5 * sin(0.97 * now + 2.7 * i), 0.44, 0.84),
          slope,
        );
      if (!i) lead = [x, z];
    }
    const bx = ferry ? -32 : 32;
    const rides = ferry
      ? smoothstep(t, 32, 37) - smoothstep(t, 51, 55)
      : smoothstep(t, 17, 21) - smoothstep(t, 56, 60);
    focus.set(
      lead[0] + (bx - lead[0]) * rides,
      ground(...lead) + 0.7,
      lead[1] + (platform(ferry, t) - lead[1]) * rides,
    );
    return platform(ferry, t);
  }
  return { update, focus };
}
function smoothTravel(x: number) {
  const u = max(0, min(1, x));
  return u < 0.08 ? (u * u) / 0.1472 : u > 0.92 ? 1 - (1 - u) ** 2 / 0.1472 : (u - 0.04) / 0.92;
}
