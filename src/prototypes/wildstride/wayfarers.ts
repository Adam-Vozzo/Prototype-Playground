import { Batch } from './mesh';
import {
  type Workshop,
  iron,
  ink,
  timber,
  wood,
  brass,
  gilt,
  red,
  wool,
  sin,
  cos,
  PI,
  sides,
  ease,
  loft,
  cord,
  pennant,
} from './waycraft';

// Tove. The red tail of the scarf reappears on the clappers.
export function traveler(w: Workshop) {
  const green = 0x376963,
    spruce = 0x254448,
    mint = 0x639584,
    fur = 0xe1c198;
  const braid = 0x8b4830,
    leather = 0x57352b;
  pennant(w, -0.79, -0.42, 3.03, 1);
  const boots = w.frame;
  const glass = new Batch();
  // The pole light signals the mail is running again.
  boots.beam([-0.79, 2.26, -0.422], [-1.238, 2.26, -0.414], 0.068, 0.062, wood);
  boots.beam([-1.184, 2.26, -0.414], [-1.184, 2.041, -0.414], 0.025, 0.021, iron);
  boots.beam([-1.184, 1.942, -0.414], [-1.184, 2.077, -0.414], 0.195, 0.059, brass);
  boots.beam([-1.184, 1.639, -0.414], [-1.184, 1.696, -0.414], 0.133, 0.167, iron);
  glass.beam([-1.184, 1.689, -0.414], [-1.184, 1.956, -0.414], 0.123, 0.15, gilt);
  const signal = w.shine(glass, 0xff9e45, [-1.184, 1.825, -0.251], 1.832);
  for (const d of sides) {
    const z = 0.16 + 0.091 * d;
    boots.beam([0.13 * d, 0.76, 0.16], [0.156 * d, 0.223, z], 0.13, 0.088, iron);
    loft(boots, [
      [-0.03, 0.132, 0.227, ink, 0.17 * d, z + 0.065],
      [0.057, 0.136, 0.22, leather, 0.17 * d, z + 0.065],
      [0.157, 0.122, 0.183, leather, 0.165 * d, z + 0.045],
      [0.193, 0.115, 0.129, timber, 0.16 * d, z],
      [0.37, 0.123, 0.136, leather, 0.155 * d, z],
      [0.38, 0.139, 0.141, fur, 0.154 * d, z],
      [0.425, 0.134, 0.142, fur, 0.153 * d, z],
    ]);
    boots.box(0.158 * d, 0.244, z + 0.117, 0.119, 0.033, 0.06, brass);
  }
  const cloak = new Batch();
  loft(
    cloak,
    [
      [0.495, 0.372, 0.296, spruce],
      [0.53, 0.383, 0.314, fur],
      [0.593, 0.37, 0.305, green],
      [0.88, 0.296, 0.245, spruce],
      [0.966, 0.288, 0.256, green],
      [1.2, 0.343, 0.265, mint],
      [1.297, 0.272, 0.202, spruce],
      [1.342, 0.168, 0.153, spruce],
    ],
    10,
  );
  for (let i = 0; i < 10; i++) {
    const a = i * 0.2 * PI;
    cloak.beam(
      [0.33 * sin(a), 0.558, 0.271 * cos(a)],
      [0.376 * sin(a), 0.514, 0.312 * cos(a)],
      0.047,
      0.035,
      fur,
      6,
    );
  }
  // Pack frame, leather flap, straps, buckle and a rolled blanket.
  cloak.box(0, 1, -0.367, 0.57, 0.694, 0.336, timber);
  cloak.box(0, 1.171, -0.53, 0.593, 0.274, 0.092, wood);
  cloak.box(0, 1.043, -0.587, 0.126, 0.136, 0.041, brass);
  cloak.box(0, 1.046, -0.609, 0.062, 0.074, 0.019, ink);
  cloak.beam([-0.413, 1.374, -0.411], [0.413, 1.374, -0.411], 0.128, 0.128, fur, 9);
  for (const d of sides) {
    cloak.beam([d * 0.413, 1.374, -0.411], [d * 0.418, 1.374, -0.411], 0.073, 0.073, wood, 7);
    cloak.beam([d * 0.175, 1.374, -0.411], [d * 0.232, 1.374, -0.411], 0.139, 0.139, leather, 9);
    cord(
      cloak,
      [
        [d * 0.212, 0.845, -0.499],
        [d * 0.204, 1.318, -0.213],
        [d * 0.233, 1.29, 0.095],
        [d * 0.226, 0.984, 0.188],
        [d * 0.24, 0.912, 0.114],
      ],
      0.038,
      leather,
    );
  }
  cord(
    cloak,
    [
      [-0.24, 1.277, 0.129],
      [-0.076, 1.089, 0.26],
      [0.211, 0.853, 0.184],
    ],
    0.036,
    timber,
  );
  cloak.box(0.209, 0.815, 0.196, 0.239, 0.21, 0.157, wood, 0.35);
  cloak.box(0.225, 0.862, 0.26, 0.251, 0.087, 0.081, timber, 0.35);
  cloak.box(0.238, 0.834, 0.293, 0.06, 0.065, 0.04, brass, 0.35);
  loft(
    cloak,
    [
      [1.195, 0.19, 0.254, 0x862832, 0, 0.034],
      [1.268, 0.326, 0.305, red],
      [1.374, 0.302, 0.276, 0xa82831],
      [1.411, 0.231, 0.263, red],
    ],
    10,
  );
  cord(
    cloak,
    [
      [0.119, 1.326, 0.2],
      [0.249, 1.22, 0.225],
      [0.262, 1.066, 0.225],
      [0.346, 0.949, 0.289],
    ],
    0.067,
    red,
  );
  cord(
    cloak,
    [
      [0.119, 1.326, 0.2],
      [0.149, 1.12, 0.251],
      [0.119, 0.978, 0.266],
    ],
    0.057,
    0xb9292b,
  );
  cloak.beam([0.255, 1.278, 0.154], [0.255, 1.278, 0.243], 0.059, 0.059, gilt);
  // Free hand hooks around the strap.
  cloak.beam([0.276, 1.191, 0], [0.411, 0.928, 0.095], 0.149, 0.125, green);
  cloak.beam([0.397, 0.938, 0.076], [0.321, 1.073, 0.24], 0.126, 0.103, mint);
  cloak.beam([0.357, 1.03, 0.2], [0.32, 1.099, 0.241], 0.114, 0.116, fur);
  cloak.rock(0.313, 1.133, 0.253, 0.09, 0.134, 0.082, leather);
  const body = w.place(cloak, [0, 0, 0.16]);
  const arm = new Batch();
  arm.rock(0, -0.01, 0, 0.138, 0.176, 0.129, green);
  arm.beam([0, 0, 0], [-0.12, -0.253, 0.028], 0.133, 0.114, green);
  arm.beam([-0.12, -0.253, 0.021], [-0.164, -0.271, 0.26], 0.122, 0.093, green);
  arm.beam([-0.157, -0.271, 0.206], [-0.165, -0.271, 0.267], 0.116, 0.117, fur);
  arm.rock(-0.172, -0.259, 0.326, 0.104, 0.142, 0.11, leather);
  arm.rock(-0.098, -0.236, 0.363, 0.052, 0.073, 0.043, timber);
  // Packet with a real folded edge and a wax seal.
  arm.box(-0.216, -0.102, 0.354, 0.311, 0.258, 0.042, wool);
  arm.tri([-0.372, 0.023, 0.38], [-0.061, 0.023, 0.38], [-0.216, -0.099, 0.38], 0xd9b78a);
  arm.beam([-0.216, -0.099, 0.373], [-0.216, -0.099, 0.409], 0.051, 0.051, red);
  const sleeve = w.place(arm, [-0.276, 1.176, 0], body);
  const face = new Batch();
  loft(
    face,
    [
      [-0.021, 0.134, 0.146, 0xb26041, 0, 0.052],
      [0.047, 0.225, 0.21, 0xe1a371, 0, 0.053],
      [0.188, 0.254, 0.244, 0xf1b679, 0, 0.03],
      [0.311, 0.249, 0.226, braid],
      [0.371, 0.173, 0.173, braid],
    ],
    10,
    0.1,
  );
  face.rock(0, 0.109, 0.262, 0.036, 0.048, 0.03, 0xc37654);
  cord(
    face,
    [
      [-0.046, 0.066, 0.245],
      [0, 0.055, 0.253],
      [0.046, 0.071, 0.245],
    ],
    0.011,
    leather,
  );
  for (const d of sides) {
    face.rock(d * 0.144, 0.105, 0.207, 0.054, 0.027, 0.031, 0xde795c);
    cord(
      face,
      [
        [d * 0.067, 0.217, 0.257],
        [d * 0.14, 0.226, 0.216],
      ],
      0.014,
      leather,
    );
    face.beam([d * 0.186, 0.316, 0.139], [d * 0.244, 0.102, 0.135], 0.087, 0.068, braid);
    face.beam([d * 0.218, 0.21, 0.027], [d * 0.225, -0.026, 0.115], 0.082, 0.047, timber);
  }
  face.beam([0, 0.224, -0.083], [0, -0.081, -0.131], 0.219, 0.155, braid);
  // Knit cap curves toward the weight of a wool pom.
  loft(
    face,
    [
      [0.242, 0.284, 0.285, spruce],
      [0.269, 0.307, 0.306, mint],
      [0.379, 0.298, 0.294, spruce],
      [0.427, 0.271, 0.273, green],
      [0.541, 0.184, 0.208, green, -0.055, -0.041],
      [0.578, 0.106, 0.11, green, -0.122, -0.091],
      [0.552, 0.03, 0.04, green, -0.236, -0.134],
    ],
    10,
  );
  face.rock(-0.249, 0.546, -0.134, 0.099, 0.126, 0.094, fur);
  for (let i = 0; i < 10; i++) {
    const a = i * 0.2 * PI;
    face.beam(
      [0.302 * sin(a), 0.313, 0.302 * cos(a)],
      [0.302 * sin(a), 0.355, 0.302 * cos(a)],
      0.019,
      0.019,
      wool,
      5,
    );
  }
  const head = w.place(face, [0, 1.352, 0.047], body);
  const eyes = new Batch();
  for (const d of sides) {
    eyes.box(d * 0.097, 0, 0.237, 0.044, 0.073, 0.035, ink, d * 0.374);
    eyes.box(d * 0.092, 0.018, 0.256, 0.016, 0.019, 0.008, wool, d * 0.374);
  }
  const look = w.place(eyes, [0, 0.159, 0], head);
  w.cues.push((t, p, dark, reduced) => {
    signal(0.153 + 0.78 * ease(p, 0.104, 0.723) + 0.17 * dark, dark);
    const gesture = ease(p, 0.07, 0.65);
    const breath = 0.5 + 0.5 * sin(t * 2.4);
    body.position.y = 0.013 * breath;
    body.rotation.y = 0.07 * sin(t * 0.98) + 0.09 * gesture;
    head.rotation.y = 0.31 * sin(t * 0.82) * (1 - 0.81 * gesture);
    head.rotation.z = -0.08 + 0.2 * gesture + 0.035 * sin(t * 1.4);
    head.rotation.x = 0.08 - 0.19 * gesture + 0.046 * sin(t * 2.1);
    look.scale.y = reduced ? 1 : 1 - 0.95 * ease(cos(t * 1.68), 0.991, 0.9998);
    sleeve.rotation.set(
      -0.06 - 0.489 * gesture + 0.037 * sin(t * 2.32),
      -0.06 + 0.16 * gesture,
      -0.06 - 0.41 * gesture,
    );
  });
}

export { storyWildlife as beast } from './wildlife';
