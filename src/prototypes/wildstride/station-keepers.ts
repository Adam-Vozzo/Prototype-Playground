import * as T from 'three';
import { Forge, brass, bronze, iron, knot, oak, tar } from './crossing-craft';
import type { Realm } from './roam';
import type { Point } from './mesh';

const { sin, cos, PI, sqrt, max } = Math;
const linen = 0xf0deb9,
  skin = 0xd49065,
  leather = 0x6b3724,
  glove = 0xa05a32;
const uniform = {
  frost: [0x29476a, 0x6294ab, 0x823e22],
  fen: [0x284c52, 0xdf9439, 0xb3a381],
  crag: [0x703237, 0xb65430, 0x3d2d31],
};

// All three trades use the same planted stride. Tools belong to their
// workpiece (eye, net or billet), and the elbows solve back to the shoulder.
export function keeper(role: Realm, blur: T.Texture) {
  const root = new T.Group(),
    smith = role === 'crag',
    watch = role === 'frost';
  const [coat, cuff, hair] = uniform[role];
  const legs = new Forge(),
    chest = new Forge(),
    face = new Forge();
  const wool = watch ? linen : smith ? leather : 0xb74327;
  const slip = (s: number) => s * (smith ? 0.085 : 0.045);
  for (const s of [-1, 1]) {
    const x = s * 0.15,
      z = slip(s);
    legs.loft(0x403744, [
      [0.22, 0.086, 0.088, x, z],
      [0.435, 0.104, 0.118, x, z + 0.032],
      [0.71, 0.12, 0.13, 0.119 * s],
      [0.89, 0.108, 0.132, 0.115 * s],
    ]);
    legs.loft(leather, [
      [0.012, 0.113, 0.176, x, z + 0.053],
      [0.082, 0.111, 0.18, x, z + 0.05],
      [0.15, 0.085, 0.118, x, z + 0.02],
      [0.31, 0.105, 0.094, x, z],
    ]);
    legs.loft(tar, [
      [0, 0.115, 0.18, x, z + 0.053],
      [0.045, 0.117, 0.18, x, z + 0.053],
    ]);
    legs.loft(wool, [
      [0.272, 0.114, 0.11, x, z],
      [0.33, 0.12, 0.116, x, z],
    ]);
    legs.box(x, 0.236, z + 0.095, 0.061, 0.056, 0.024, bronze);
  }
  knot(root, legs.mesh());
  const shadow = knot(
    root,
    new T.Mesh(
      new T.PlaneGeometry(1.45, 1.09),
      new T.MeshBasicMaterial({
        color: 0x231625,
        map: blur,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      }),
    ),
    0,
    0.017,
    0.02,
  );
  shadow.rotation.x = -PI / 2;
  chest.loft(
    coat,
    [
      [-0.24, 0.303, 0.216],
      [-0.16, 0.31, 0.207],
      [0.118, 0.235, 0.168],
      [0.38, 0.267, 0.179],
      [0.49, 0.286, 0.194],
      [0.561, 0.192, 0.148],
      [0.59, 0.152, 0.135],
    ],
    12,
  );
  chest.loft(cuff, [
    [-0.227, 0.308, 0.219],
    [-0.185, 0.316, 0.216],
  ]);
  chest.loft(leather, [
    [0.05, 0.263, 0.193],
    [0.138, 0.26, 0.193],
  ]);
  chest.box(0, 0.098, 0.196, 0.108, 0.068, 0.027, brass);
  chest.box(0, 0.098, 0.214, 0.069, 0.033, 0.012, tar);
  chest.loft(skin, [
    [0.526, 0.107, 0.111],
    [0.722, 0.106, 0.102],
  ]);
  chest.loft(wool, [
    [0.491, 0.286, 0.203],
    [0.56, 0.263, 0.204],
    [0.622, 0.18, 0.153],
  ]);
  if (smith) {
    chest.loft(0x643628, [
      [-0.274, 0.26, 0.043, 0, 0.193],
      [0.16, 0.183, 0.042, 0, 0.161],
      [0.442, 0.139, 0.042, 0, 0.163],
    ]);
    for (const s of [-1, 1]) {
      chest.rail([s * 0.116, 0.43, 0.18], [s * 0.18, 0.569, 0.071], 0.056, 0.035, leather);
      chest.box(s * 0.119, 0.401, 0.204, 0.04, 0.043, 0.023, brass);
    }
  } else if (watch) {
    for (let i = 0; i < 11; i++) {
      const a = (i * 2 * PI) / 11;
      chest.oval(0.246 * sin(a), 0.518 + 0.012 * cos(a * 3), 0.158 * cos(a), 0.084, 0.09, 0.083, linen, 6);
    }
    chest.rail([-0.146, 0.479, 0.183], [0.134, 0.126, 0.164], 0.068, 0.042, leather);
    chest.oval(0.086, 0.194, 0.176, 0.063, 0.067, 0.04, brass);
  } else {
    chest.rail([-0.13, 0.503, 0.161], [-0.193, 0.236, 0.205], 0.096, 0.039, wool);
    chest.rail([-0.18, 0.294, 0.193], [-0.185, 0.271, 0.198], 0.102, 0.042, linen);
  }
  const waist = knot(root, chest.mesh(), 0, 0.79);
  face.loft(
    skin,
    [
      [-0.111, 0.071, 0.074, 0, 0.04],
      [-0.052, 0.141, 0.128, 0, 0.039],
      [0.044, 0.16, 0.153, 0, 0.027],
      [0.157, 0.169, 0.154, 0, 0.019],
      [0.22, 0.139, 0.13],
      [0.258, 0.07, 0.081],
    ],
    12,
  );
  face.loft(hair, [
    [-0.079, 0.129, 0.068, 0, -0.088],
    [0.09, 0.175, 0.113, 0, -0.063],
    [0.18, 0.181, 0.166],
    [0.274, 0.079, 0.082],
  ]);
  for (const s of [-1, 1]) {
    face.oval(s * 0.156, 0.019, 0.009, 0.027, 0.048, 0.023, skin, 6);
    face.oval(s * 0.063, 0.055, 0.172, 0.015, 0.02, 0.013, 0x251925, 7);
    face.beam([s * 0.036, 0.084, 0.175], [s * 0.101, 0.102, 0.148], 0.01, 0.013, hair);
    face.oval(0.141 * s, 0.114, 0.061, 0.046, 0.099, 0.072, hair, 7);
    if (!watch && !smith) {
      face.oval(s * 0.065, -0.017, 0.177, 0.081, 0.032, 0.038, linen, 7);
    }
  }
  face.oval(0, 0.016, 0.182, 0.028, 0.041, 0.039, 0xc2754b, 7);
  if (watch) {
    face.loft(
      coat,
      [
        [-0.17, 0.158, 0.133, 0, -0.065],
        [0.019, 0.201, 0.167, 0, -0.051],
        [0.183, 0.211, 0.216],
        [0.29, 0.156, 0.164, 0, -0.05],
        [0.347, 0.044, 0.054, 0, -0.104],
      ],
      12,
    );
    face.loft(
      cuff,
      [
        [0.128, 0.219, 0.221],
        [0.18, 0.217, 0.225],
      ],
      12,
    );
    for (const s of [-1, 1]) face.oval(s * 0.164, -0.005, 0.085, 0.049, 0.16, 0.072, coat);
  } else if (smith) {
    face.loft(
      cuff,
      [
        [0.127, 0.186, 0.189],
        [0.186, 0.203, 0.195],
        [0.257, 0.156, 0.155],
        [0.284, 0.066, 0.078],
      ],
      12,
    );
    face.oval(0.021, 0.221, -0.159, 0.114, 0.126, 0.111, hair);
    for (const s of [-1, 1]) {
      face.beam([0.072 * s, 0.172, 0.153], [0.072 * s, 0.172, 0.214], 0.071, 0.069, bronze, 10);
      face.beam([0.072 * s, 0.172, 0.214], [0.072 * s, 0.172, 0.222], 0.053, 0.05, 0x203849, 10);
      face.box(0.072 * s - 0.014, 0.183, 0.222, 0.033, 0.011, 0.006, 0xb8e4ec);
    }
  } else {
    face.loft(hair, [
      [-0.194, 0.042, 0.044, 0, 0.124],
      [-0.108, 0.118, 0.085, 0, 0.113],
      [-0.042, 0.149, 0.092, 0, 0.094],
    ]);
    face.loft(
      cuff,
      [
        [0.118, 0.274, 0.282, 0, -0.012],
        [0.168, 0.206, 0.221],
        [0.284, 0.178, 0.191],
        [0.331, 0.127, 0.131],
      ],
      12,
    );
    face.loft(
      0x8e5628,
      [
        [0.178, 0.211, 0.223],
        [0.212, 0.205, 0.218],
      ],
      12,
    );
  }
  const head = knot(waist, face.mesh(), 0, 0.689, 0.017);
  const down = new T.Vector3(0, -1, 0),
    direction = new T.Vector3(),
    side = new T.Vector3();
  const arms = [-1, 1].map((s) => {
    const sleeve = new Forge(),
      fore = new Forge(),
      mitt = new Forge();
    sleeve.loft(coat, [
      [-0.338, 0.078, 0.081],
      [-0.236, 0.096, 0.089],
      [-0.058, 0.109, 0.117],
      [0.026, 0.106, 0.102],
      [0.089, 0.049, 0.055],
    ]);
    sleeve.loft(cuff, [
      [-0.271, 0.097, 0.098],
      [-0.208, 0.1, 0.101],
    ]);
    fore.loft(smith ? skin : coat, [
      [-0.278, 0.068, 0.066],
      [-0.17, 0.086, 0.081],
      [-0.021, 0.084, 0.089],
      [0.048, 0.06, 0.068],
    ]);
    fore.loft(smith ? leather : cuff, [
      [-0.252, 0.083, 0.084],
      [-0.181, 0.09, 0.088],
    ]);
    mitt.oval(0, 0, 0, 0.068, 0.08, 0.073, glove);
    mitt.oval(-s * 0.05, 0.014, 0.032, 0.036, 0.047, 0.045, 0xcc8652, 7);
    const arm = knot(root, sleeve.mesh()),
      elbow = knot(root, fore.mesh()),
      hand = knot(root, mitt.mesh());
    return (reach: T.Vector3) => {
      const pt = arm.position
        .set(s * 0.263, 0.473, 0)
        .applyQuaternion(waist.quaternion)
        .add(waist.position);
      direction.subVectors(reach, pt);
      const d = direction.length();
      direction.normalize();
      const span = (0.33 ** 2 - 0.297 ** 2 + d * d) / (2 * d);
      side.set(s * 0.54, -1, -0.61);
      side.addScaledVector(direction, -side.dot(direction)).normalize();
      elbow.position
        .copy(pt)
        .addScaledVector(direction, span)
        .addScaledVector(side, sqrt(max(0, 0.33 ** 2 - span * span)));
      arm.quaternion.setFromUnitVectors(down, direction.subVectors(elbow.position, pt).normalize());
      elbow.quaternion.setFromUnitVectors(down, direction.subVectors(reach, elbow.position).normalize());
      hand.position.copy(reach);
      hand.quaternion.copy(elbow.quaternion);
    };
  });
  const work = new Forge(),
    lit = new Forge(),
    tool = new Forge();
  if (watch) {
    // Seat the ocular on the right eyebrow and let the brass tube turn
    // with the head. The two grips travel with its hand-polished barrel.
    for (const [a, b, r, c] of [
      [0.188, 0.301, 0.034, tar],
      [0.294, 0.433, 0.046, bronze],
      [0.412, 0.577, 0.058, leather],
      [0.563, 0.661, 0.068, bronze],
      [0.647, 0.689, 0.081, brass],
      [0.688, 0.697, 0.063, 0x24435b],
    ])
      tool.beam([-0.062, 0.056, a], [-0.062, 0.056, b], r, r, c, 12);
    tool.oval(-0.082, 0.077, 0.697, 0.022, 0.012, 0.004, 0xc3efef, 6);
    knot(head, tool.mesh());
  } else if (smith) {
    work.loft(
      oak,
      [
        [0, 0.281, 0.211, -0.071, 0.58],
        [0.521, 0.234, 0.189, -0.071, 0.58],
      ],
      10,
    );
    for (const h of [0.078, 0.46]) work.box(-0.071, h, 0.58, 0.516, 0.064, 0.396, iron);
    work.loft(iron, [
      [0.49, 0.278, 0.173, -0.071, 0.58],
      [0.608, 0.173, 0.098, -0.071, 0.58],
      [0.731, 0.15, 0.11, -0.071, 0.58],
      [0.832, 0.253, 0.121, -0.071, 0.58],
    ]);
    work.box(-0.07, 0.828, 0.58, 0.531, 0.121, 0.247, 0x59616b);
    work.beam([-0.314, 0.83, 0.58], [-0.557, 0.879, 0.58], 0.101, 0.015, iron, 10);
    work.beam([0.25, 0.978, 0.334], [-0.023, 0.916, 0.618], 0.024, 0.02, tar, 6);
    work.beam([0.219, 0.953, 0.302], [-0.018, 0.916, 0.541], 0.023, 0.02, tar, 6);
    lit.box(-0.138, 0.913, 0.575, 0.261, 0.047, 0.072, 0xff7e1d);
    lit.box(-0.186, 0.918, 0.575, 0.129, 0.047, 0.074, 0xffea8b);
    tool.beam([0, 0, -0.099], [0, 0, 0.34], 0.022, 0.034, oak, 7);
    tool.box(0, 0.01, 0.293, 0.118, 0.216, 0.108, iron);
    for (const s of [-1, 1]) tool.box(0, 0.01 + 0.109 * s, 0.293, 0.129, 0.025, 0.114, 0x959194);
    tool.box(0, 0.009, 0.353, 0.06, 0.044, 0.014, bronze);
  } else {
    // Diamond net set between two salt-worn poles, with cork floats.
    const corner = (u: number, v: number): Point => [
      (u - 4) * 0.198,
      1.227 - v * 0.099 - 0.142 * sin((u * PI) / 8),
      0.546 + 0.041 * sin(v * 0.24),
    ];
    for (const s of [-1, 1]) {
      work.beam([s * 0.812, 0, 0.546], [s * 0.818, 1.38, 0.546], 0.073, 0.054, oak);
      work.beam([s * 0.818, 1.19, 0.546], [s * 0.818, 1.274, 0.546], 0.076, 0.077, linen);
    }
    for (let u = 0; u <= 8; u++) {
      const [x, y, z] = corner(u, 0);
      if (u < 8) work.beam([x, y, z], corner(u + 1, 0), 0.017, 0.017, 0xab8058, 5);
      if (!(u % 2)) work.oval(x, y, z, 0.061, 0.056, 0.054, u === 4 ? linen : 0xb8482f, 6);
      for (let j = 0; j < 8; j++)
        if (!((u + j) % 2)) {
          for (const s of [-1, 1])
            if (u + s >= 0 && u + s <= 8)
              work.beam(corner(u, j), corner(u + s, j + 1), 0.008, 0.008, 0x849f9c, 4);
        }
    }
    tool.beam([-0.06, -0.121, -0.034], [0.086, 0.14, 0.069], 0.017, 0.009, linen, 5);
    tool.beam([-0.043, -0.083, -0.019], [0.046, 0.075, 0.043], 0.028, 0.028, bronze);
  }
  if (!watch) knot(root, work.mesh());
  const handheld = watch ? null : knot(root, tool.mesh());
  const flash = smith ? knot(root, lit.finish(true)) : null;
  const sparks = new Forge();
  if (smith)
    for (let i = 0; i < 12; i++) {
      const p: Point = [sin(i * 2.4) * 0.46, 0.13 + 0.36 * sin(i * 0.892) ** 2, cos(i * 2.4) * 0.315];
      sparks.beam(p, [p[0] * 1.13, p[1] * 1.1, p[2] * 1.1], 0.013, 0.004, i % 3 ? 0xff9f33 : 0xffffab, 4);
    }
  const flecks = smith ? knot(root, sparks.finish(true)) : null;
  root.traverse((o) => {
    if (o instanceof T.Mesh) o.material.userData.noSnow = true;
  });
  const target = new T.Vector3();
  function update(t: number, reduced: boolean) {
    const phase = t % 4.8,
      scan = sin(t * 0.76),
      breath = sin(t * 2.8);
    if (watch) {
      waist.rotation.set(-0.038 + 0.014 * breath, scan * 0.38, 0);
      head.rotation.set(0.022 + 0.092 * sin(t * 0.53), 0.229 * scan, 0.018 * breath);
      for (let i = 0; i < 2; i++) {
        target
          .set(i ? -0.018 : -0.117, 0.022, i ? 0.421 : 0.321)
          .applyQuaternion(head.quaternion)
          .add(head.position)
          .applyQuaternion(waist.quaternion)
          .add(waist.position);
        arms[i](target);
      }
    } else if (smith && handheld && flecks && flash) {
      // A pair of blows. Separate the slow draw from the quick fall and
      // anchor the point of the hammer at the top of the glowing billet.
      const p = (phase + 0.905) % 4.8,
        u = p > 1.81 ? p - 1.81 : p % 0.905;
      const swing =
        (p > 1.81 ? 0.32 : 1.21) *
        (T.MathUtils.smoothstep(u, 0.041, 0.639) - T.MathUtils.smoothstep(u, 0.669, 0.905));
      waist.rotation.x = 0.186 - 0.139 * swing + 0.013 * breath;
      head.rotation.set(0.348 - 0.117 * swing, -0.132, 0);
      handheld.position.set(-0.185, 1.05 + 0.325 * swing, 0.281 + 0.108 * swing);
      handheld.rotation.x = -swing;
      arms[0](handheld.position);
      arms[1](target.set(0.215, 0.97, 0.352));
      flecks.visible = !reduced && p >= 0.905 && u < 0.372;
      flecks.position.set(-0.185, 0.951 + u * 0.82 - u * u * 5, 0.572);
      flecks.scale.set(3.2 * u, 0.3 + u * 2, 2.2 * u);
      flash.scale.y = 1 + 0.0015 * breath;
    } else if (handheld) {
      const ply = t * 3.28 + 0.409 * sin(t * 2.53),
        pull = 0.5 + 0.5 * sin(ply);
      waist.rotation.set(0.102 + 0.072 * pull, 0.071 * cos(ply), 0);
      head.rotation.set(0.29 + 0.072 * sin(ply + 0.21), -0.141 + 0.228 * scan, 0);
      handheld.position.set(-0.31 + 0.166 * pull, 1.037 + 0.092 * cos(ply), 0.312 + 0.202 * pull);
      handheld.rotation.x = 0.352 * sin(ply);
      arms[0](handheld.position);
      arms[1](target.set(0.199, 1.108 + 0.021 * cos(ply), 0.503));
    }
  }
  update(0, true);
  return { root, update };
}
