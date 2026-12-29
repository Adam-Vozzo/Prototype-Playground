import * as T from 'three';
import { Forge, group, knot, brass, bronze, cord, pitch, lantern } from './crossing-craft';
import { shadow } from './crossing-actors';
import type { Point } from './mesh';
import { stepHeight } from './freight';

const { sin, cos, max, min, hypot, acos, atan2, PI } = Math;
const sides = [-1, 1];
const butter = 0xffdea3,
  wool = 0xdec199,
  leather = 0x65362b,
  ink = 0x251c2b,
  dark = 0x38262c;

// Distance-phased stance and a two-link solve. Local down follows the
// slipway so a hoof stays supported even at the sharp change of grade.
function leg(parent: T.Group, x: number, z: number, horse: boolean, coat: number, phase: number) {
  const fore = z > 0;
  const length = horse ? (fore ? 0.379 : 0.408) : 0.354;
  const upper = new Forge(),
    lower = new Forge(),
    foot = new Forge();
  if (horse) {
    upper.loft(
      coat,
      [
        [-length - 0.035, 0.044, 0.044],
        [-length + 0.038, 0.057, 0.063],
        [-0.13, 0.085, fore ? 0.098 : 0.142],
        [0, 0.106, fore ? 0.141 : 0.18],
        [0.097, 0.1, 0.144],
      ],
      8,
    );
    lower.loft(
      dark,
      [
        [-length - 0.02, 0.045, 0.043],
        [-length + 0.037, 0.059, 0.061],
        [-length + 0.13, 0.036, 0.039],
        [-0.05, 0.046, 0.048],
        [0.017, 0.061, 0.062],
        [0.044, 0.036, 0.041],
      ],
      7,
    );
    if (x * z > 0)
      lower.loft(
        wool,
        [
          [-length, 0.056, 0.053],
          [-length + 0.05, 0.063, 0.064],
          [-length + 0.105, 0.044, 0.048],
        ],
        7,
      );
    foot.loft(
      ink,
      [
        [-0.073, 0.074, 0.092, 0, 0.018],
        [-0.051, 0.075, 0.091, 0, 0.014],
        [0.016, 0.055, 0.06],
      ],
      8,
    );
  } else {
    upper.loft(0x45303c, [
      [-length - 0.054, 0.065, 0.087],
      [-length, 0.084, 0.09],
      [-0.13, 0.116, 0.127],
      [0.04, 0.109, 0.112],
    ]);
    lower.loft(leather, [
      [-length - 0.036, 0.074, 0.077],
      [-0.214, 0.076, 0.083],
      [-0.109, 0.094, 0.096],
      [0.012, 0.083, 0.092],
      [0.057, 0.06, 0.062],
    ]);
    lower.loft(0x9e6540, [
      [-0.121, 0.098, 0.106],
      [-0.074, 0.099, 0.109],
    ]);
    foot.loft(dark, [
      [-0.073, 0.103, 0.158, 0, 0.04],
      [-0.031, 0.107, 0.162, 0, 0.04],
    ]);
    foot.loft(0x714333, [
      [-0.033, 0.104, 0.156, 0, 0.04],
      [0.014, 0.102, 0.153, 0, 0.038],
      [0.059, 0.072, 0.082],
    ]);
  }
  const thigh = knot(parent, upper.mesh(), x, 0, z),
    shin = knot(thigh, lower.mesh(), 0, -length),
    sole = knot(shin, foot.mesh(), 0, -length);
  sole.name = horse ? 'Hoof' : 'Boot';
  return (height: number, metres: number, stride: number) => {
    const lengthPerStride = horse ? 1.24 : 1.07;
    const raw = metres / lengthPerStride + phase,
      phaseTime = raw - Math.floor(raw);
    const swing = max(0, (phaseTime - 0.55) / 0.45);
    const dx = (0.275 - phaseTime + swing * swing * (3 - 2 * swing)) * lengthPerStride * stride;
    let dy = height - 0.073 - stride * sin(PI * swing) ** 2 * (horse ? 0.125 : 0.163);
    // A pony can have its hind legs on the slip and its forefeet on the
    // moving punt. Sample each hoof across the change in pitch.
    if (stride && Math.abs(parent.position.x + 32) < 1.25) {
      const pitch = parent.rotation.x,
        azimuth = parent.rotation.y;
      const forward = (z + dx) * cos(pitch) + 0.073 * sin(pitch);
      const at = parent.position.z + cos(azimuth) * forward - sin(azimuth) * x;
      const floor = stepHeight(parent.position.x, at);
      dy -= (stride * (floor - parent.position.y + (z + dx) * sin(pitch))) / cos(pitch);
    }
    const bend = acos(min(1, hypot(dx, dy) / (length * 2))) * (horse && !fore ? -1 : 1);
    thigh.position.y = height;
    thigh.rotation.x = -atan2(dx, dy) - bend;
    shin.rotation.x = 2 * bend;
    sole.rotation.x = -thigh.rotation.x - shin.rotation.x + stride * 0.27 * sin(2 * PI * swing);
  };
}

function blanket(b: Forge, shade: number, y: number, z: number, half: number) {
  b.beam([-half, y, z], [half, y, z], 0.127, 0.122, shade, 10);
  for (const d of sides) {
    b.beam([d * half * 0.56, y, z], [d * half * 0.72, y, z], 0.132, 0.131, leather, 10);
    b.beam([d * half, y, z], [d * (half + 0.013), y, z], 0.094, 0.088, wool, 9);
    b.beam([d * half, y, z], [d * (half + 0.015), y, z], 0.061, 0.055, shade, 9);
  }
}

export function porter(parent: T.Group, shade: T.Texture, side: number) {
  const root = group(parent),
    trunk = group(root),
    body = new Forge();
  root.name = side < 0 ? 'Linn · outrider' : 'Sune · merchant';
  const feet = sides.map((d) => leg(root, d * 0.129, 0, false, 0, d < 0 ? 0 : 0.5));
  shadow(root, shade, 1.1, 1.1);
  const coat = side < 0 ? 0x2d6678 : 0x91422f,
    sash = side < 0 ? 0xf29944 : 0xe4af60,
    skin = side < 0 ? 0xb97653 : 0xe9aa76,
    hair = side < 0 ? dark : 0x863e26;
  body.loft(
    coat,
    [
      [-0.211, 0.285, 0.23],
      [-0.154, 0.292, 0.232],
      [0.072, 0.222, 0.168],
      [0.363, 0.245, 0.183],
      [0.495, 0.257, 0.167],
      [0.558, 0.163, 0.137],
    ],
    11,
  );
  body.loft(
    sash,
    [
      [-0.191, 0.294, 0.239],
      [-0.158, 0.296, 0.241],
    ],
    11,
  );
  body.loft(leather, [
    [0.019, 0.251, 0.193],
    [0.094, 0.245, 0.194],
  ]);
  body.box(0, 0.06, 0.187, 0.114, 0.074, 0.03, brass);
  body.box(0, 0.06, 0.204, 0.079, 0.044, 0.013, dark);
  body.loft(skin, [
    [0.49, 0.094, 0.104],
    [0.721, 0.104, 0.093],
  ]);
  body.loft(
    wool,
    [
      [0.365, 0.276, 0.203],
      [0.506, 0.332, 0.242],
      [0.551, 0.287, 0.201],
    ],
    12,
  );
  body.loft(sash, [
    [0.487, 0.248, 0.218],
    [0.552, 0.27, 0.222],
    [0.615, 0.205, 0.18],
  ]);
  body.oval(0, 0.464, 0.229, 0.049, 0.052, 0.022, brass, 6);
  body.loft(0x875035, [
    [0.032, 0.182, 0.089, 0, -0.222],
    [0.104, 0.236, 0.124, 0, -0.223],
    [0.398, 0.229, 0.141, 0, -0.226],
    [0.454, 0.197, 0.113, 0, -0.222],
  ]);
  for (const d of sides) {
    body.rail([d * 0.201, 0.512, 0.154], [d * 0.146, 0.1, 0.13], 0.044, 0.065, leather);
    body.rail([d * 0.119, 0.03, -0.325], [d * 0.132, 0.468, -0.373], 0.041, 0.032, pitch);
    body.box(d * 0.126, 0.23, -0.364, 0.059, 0.061, 0.027, brass);
  }
  blanket(body, coat, 0.553, -0.29, 0.274);
  knot(trunk, body.mesh());
  const head = new Forge();
  head.loft(
    skin,
    [
      [-0.086, 0.083, 0.094, 0, 0.034],
      [-0.021, 0.149, 0.151, 0, 0.023],
      [0.083, 0.16, 0.168],
      [0.188, 0.143, 0.166],
      [0.226, 0.081, 0.122],
    ],
    11,
  );
  head.loft(hair, [
    [-0.072, 0.13, 0.088, 0, -0.093],
    [0.121, 0.186, 0.137, 0, -0.048],
    [0.211, 0.169, 0.143, 0, -0.025],
  ]);
  for (const d of sides) {
    head.oval(d * 0.069, 0.056, 0.159, 0.018, 0.027, 0.016, ink, 6);
    head.beam([d * 0.036, 0.103, 0.167], [d * 0.106, 0.109, 0.125], 0.014, 0.018, hair, 5);
    head.oval(d * 0.139, 0.04, 0.063, 0.04, 0.119, 0.066, hair, 6);
    head.oval(d * 0.157, 0.004, 0.008, 0.024, 0.038, 0.029, skin, 6);
    if (side < 0) {
      for (let i = 0; i < 4; i++)
        head.oval(d * (0.164 + 0.009 * sin(4 * i)), -0.04 - i * 0.056, -0.065, 0.044, 0.063, 0.051, hair, 6);
      head.oval(d * 0.154, -0.232, -0.065, 0.042, 0.025, 0.048, brass, 6);
    } else head.oval(d * 0.066, -0.023, 0.169, 0.091, 0.041, 0.048, 0xb26539, 7);
  }
  head.oval(0, 0.017, 0.169, 0.034, 0.044, 0.034, side < 0 ? 0xa75c43 : 0xce7951, 7);
  if (side > 0) {
    head.loft(hair, [
      [-0.168, 0.053, 0.053, 0, 0.123],
      [-0.069, 0.138, 0.083, 0, 0.106],
      [0.003, 0.141, 0.062, 0, 0.105],
    ]);
    head.loft(
      0x57433a,
      [
        [0.12, 0.191, 0.19],
        [0.167, 0.268, 0.277],
        [0.192, 0.263, 0.268],
        [0.206, 0.179, 0.195],
        [0.306, 0.157, 0.158],
        [0.335, 0.125, 0.122],
      ],
      12,
    );
    head.loft(
      coat,
      [
        [0.204, 0.191, 0.201],
        [0.255, 0.182, 0.188],
      ],
      12,
    );
  } else {
    head.loft(
      coat,
      [
        [0.107, 0.202, 0.214],
        [0.199, 0.231, 0.238],
        [0.257, 0.194, 0.203, 0, -0.033],
        [0.334, 0.088, 0.118, 0, -0.119],
        [0.311, 0.054, 0.063, 0, -0.22],
      ],
      10,
    );
    head.loft(
      butter,
      [
        [0.125, 0.22, 0.228],
        [0.177, 0.237, 0.239],
      ],
      10,
    );
    head.oval(0, 0.29, -0.237, 0.067, 0.086, 0.072, butter);
  }
  const face = knot(trunk, head.mesh(), 0, 0.668, 0.011);

  const arms = sides.map((d) => {
    const sleeve = new Forge(),
      glove = new Forge();
    sleeve.loft(coat, [
      [-0.334, 0.08, 0.082],
      [-0.103, 0.109, 0.11],
      [0, 0.111, 0.117],
      [0.076, 0.062, 0.078],
    ]);
    glove.loft(coat, [
      [-0.234, 0.079, 0.083],
      [-0.139, 0.092, 0.091],
      [0.012, 0.083, 0.095],
      [0.047, 0.051, 0.052],
    ]);
    glove.loft(wool, [
      [-0.235, 0.088, 0.088],
      [-0.182, 0.091, 0.096],
    ]);
    glove.oval(0, -0.291, 0.007, 0.072, 0.093, 0.067, 0x9b5e35);
    glove.oval(-d * 0.048, -0.272, 0.057, 0.032, 0.053, 0.037, 0xba743e, 7);
    const arm = knot(trunk, sleeve.mesh(), 0.259 * d, 0.468);
    const elbow = knot(arm, glove.mesh(), 0, -0.302);
    arm.rotation.z = 0.151 * d;
    const hanger = group(elbow, 0, -0.293, 0.018);
    if (d === side) {
      const lamp = new Forge(),
        light = new Forge();
      for (const k of sides) lamp.beam([k * 0.038, 0, 0], [k * 0.091, -0.162, 0], 0.015, 0.014, bronze);
      lamp.beam([-0.092, -0.163, 0], [0.092, -0.163, 0], 0.017, 0.018, bronze);
      lamp.beam([-0.058, 0, 0], [0.058, 0, 0], 0.021, 0.021, bronze);
      lantern(lamp, light, 0, -0.378, 0, 0.797);
      knot(hanger, lamp.mesh());
      knot(hanger, light.finish(true));
    }
    return { d, arm, elbow, hanger };
  });
  function pose(t: number, walk: number, metres: number, slope: number, wave: number) {
    const cycle = (2 * PI * metres) / 1.07;
    const height = 0.771 - walk * (0.052 + 0.023 * cos(2 * cycle)) + 0.004 * sin(t * 2.3);
    trunk.position.y = height;
    trunk.rotation.x = 0.027 - slope * 0.8 + walk * 0.097;
    trunk.rotation.y = 0.046 * walk * cos(cycle);
    trunk.rotation.z = 0.028 * walk * sin(cycle);
    face.rotation.y = 0.12 * sin(t * 1.09) + side * (0.087 - 0.57 * wave);
    face.rotation.x = -0.057 + 0.062 * sin(t * 1.7) + 0.08 * walk;
    for (const step of feet) step(height, metres, walk);
    for (const { d, arm, elbow, hanger } of arms) {
      const holding = d === side;
      const lift = holding ? wave * 0.74 : 0;
      arm.rotation.x = holding
        ? -0.36 - lift + 0.096 * walk * cos(cycle)
        : -0.13 - 0.42 * walk * d * cos(cycle);
      elbow.rotation.x = holding ? -0.77 - lift * 0.54 : -0.22;
      hanger.rotation.set(
        -trunk.rotation.x - slope - arm.rotation.x - elbow.rotation.x + 0.116 * walk * sin(cycle),
        0,
        -d * 0.151,
      );
    }
  }
  return { root, pose };
}

// The blue scarf is the reply from the ridge. Each length of wool pivots
// at the preceding hem, with the tassels last to catch up to the mitten.
function child(parent: T.Group) {
  const seat = group(parent, 0, 0.313, -0.048);
  const parka = new Forge(),
    hood = new Forge(),
    sleeve = new Forge();
  const rust = 0xcd5d2d,
    blue = 0x177ed1,
    fur = 0xffeac0,
    skin = 0xeaa576;
  const torso = group(seat);
  torso.name = 'The blue scarf';
  for (const d of sides) {
    parka.beam([0, 0.048, 0], [0.226 * d, 0.002, 0.189], 0.079, 0.077, cord);
    parka.beam([0.226 * d, 0.002, 0.189], [0.251 * d, -0.218, 0.198], 0.069, 0.058, leather);
    parka.oval(0.251 * d, -0.208, 0.229, 0.061, 0.062, 0.082, pitch, 7);
  }
  parka.loft(rust, [
    [-0.004, 0.177, 0.119],
    [0.144, 0.144, 0.125],
    [0.269, 0.17, 0.128],
    [0.315, 0.103, 0.089],
  ]);
  parka.loft(fur, [
    [0.258, 0.179, 0.161],
    [0.311, 0.164, 0.15],
  ]);
  parka.beam([-0.133, 0.254, 0], [-0.158, 0.093, 0.077], 0.081, 0.061, rust);
  parka.beam([-0.158, 0.097, 0.077], [-0.106, 0.071, 0.179], 0.061, 0.053, rust);
  parka.oval(-0.099, 0.076, 0.189, 0.052, 0.051, 0.067, dark);
  knot(torso, parka.mesh());
  hood.oval(0, 0.036, -0.034, 0.176, 0.184, 0.164, rust);
  hood.oval(0, 0.014, 0.036, 0.163, 0.156, 0.131, fur);
  hood.oval(0, 0, 0.058, 0.132, 0.126, 0.138, skin, 10);
  for (const d of sides) {
    hood.oval(0.052 * d, 0.021, 0.183, 0.013, 0.019, 0.011, ink, 6);
    hood.oval(0.068 * d, -0.016, 0.174, 0.026, 0.016, 0.014, 0xcd6948, 6);
  }
  hood.oval(0, -0.023, 0.196, 0.019, 0.016, 0.009, pitch, 5);
  hood.oval(0, 0.196, -0.069, 0.05, 0.051, 0.051, fur);
  const face = knot(torso, hood.mesh(), 0, 0.407, 0);
  sleeve.beam([0, 0, 0], [0.167, 0.007, 0.019], 0.076, 0.06, rust);
  sleeve.beam([0.153, 0.007, 0.019], [0.241, 0.086, 0.081], 0.059, 0.049, rust);
  sleeve.beam([0.215, 0.061, 0.062], [0.239, 0.089, 0.081], 0.059, 0.052, fur);
  sleeve.oval(0.254, 0.097, 0.093, 0.051, 0.054, 0.051, dark, 7);
  const arm = knot(torso, sleeve.mesh(), 0.127, 0.246, 0.009);
  let joint: T.Object3D = group(arm, 0.262, 0.113, 0.101);
  const strips = Array.from({ length: 5 }, (_, i) => {
    const cloth = new Forge();
    cloth.box(0, -0.058, 0, 0.026, 0.12, 0.141, i === 3 ? 0xcfeafe : blue);
    if (i === 4) for (let k = -1; k <= 1; k++) cloth.box(0, -0.134, k * 0.049, 0.024, 0.05, 0.03, blue);
    joint = knot(joint, cloth.mesh(), 0, i === 0 ? 0 : -0.113, 0);
    return joint;
  });
  return (t: number, wave: number, slope: number) => {
    torso.rotation.x = -0.58 * slope + 0.036 * sin(t * 1.43);
    face.rotation.y = 0.3 * sin(t * 1.24) + 0.77 * wave;
    arm.rotation.z = -0.3 + wave * (1.09 + 0.25 * sin(t * 5.8));
    arm.rotation.y = 0.74 * wave;
    strips.forEach((strip, i) => {
      strip.rotation.x = i ? 0.116 * sin(t * 5.8 - i * 0.8) : 0.38 + 0.97 * wave;
      strip.rotation.z = i ? 0.14 * sin(t * 5.8 - i) : 0.75 - 0.36 * wave - 0.54 * arm.rotation.z;
    });
  };
}

export function pony(parent: T.Group, shade: T.Texture, side: number) {
  const root = group(parent),
    withers = group(root),
    barrel = new Forge();
  root.name = side < 0 ? 'Rune · dun pony' : 'Bruni · bay pony';
  const coat = side < 0 ? 0xbc8751 : 0x88442c,
    mane = side < 0 ? 0x493534 : 0x251b26,
    cloth = side < 0 ? 0x993822 : 0x286374;
  shadow(root, shade, 1.36, 2.06);
  // The haunch, rib cage and point of the shoulder share continuous
  // transverse rings. Leave the lower throat clear of the breast strap.
  const belly = [
    [-0.644, 0.038, 0.063, 0.02],
    [-0.587, 0.18, 0.194, 0.027],
    [-0.433, 0.257, 0.291, 0.027],
    [-0.227, 0.265, 0.271, -0.013],
    [-0.043, 0.28, 0.273, -0.042],
    [0.192, 0.284, 0.293, -0.033],
    [0.38, 0.237, 0.305, 0.013],
    [0.517, 0.17, 0.228, 0.008],
    [0.563, 0.063, 0.119, 0.019],
  ].map(([z, w, h, y]) =>
    Array.from({ length: 12 }, (_, i): Point => [w * sin((i * PI) / 6), y - h * cos((i * PI) / 6), z]),
  );
  barrel.cap(belly[0], coat, false);
  for (let i = 1; i < belly.length; i++) barrel.join(belly[i - 1], belly[i], coat);
  barrel.cap(belly.at(-1)!, coat, true);
  // Saddlecloth follows the barrel. Two leather loops hold each pannier
  // against the saddle tree, with a contrasting wool roll lashed above.
  for (const d of sides) {
    const border = [
      [0, 0.273],
      [0.196, 0.223],
      [0.259, 0.136],
      [0.301, -0.011],
      [0.295, -0.213],
    ];
    for (let i = 0; i < border.length - 1; i++) {
      const pt = (j: number, z: number): Point => [d * border[j][0], border[j][1], z];
      barrel.quad(pt(i, -0.386), pt(i, 0.206), pt(i + 1, 0.206), pt(i + 1, -0.386), cloth);
      barrel.quad(pt(i, -0.391), pt(i, -0.356), pt(i + 1, -0.356), pt(i + 1, -0.391), butter);
    }
    const u = d * 0.341;
    barrel.loft(
      0xa87141,
      [
        [-0.104, 0.079, 0.19, u, -0.075],
        [-0.031, 0.131, 0.243, u, -0.075],
        [0.193, 0.134, 0.242, u, -0.075],
        [0.22, 0.119, 0.229, u, -0.075],
      ],
      10,
    );
    barrel.loft(
      leather,
      [
        [0.148, 0.144, 0.246, u, -0.075],
        [0.247, 0.132, 0.259, u, -0.075],
      ],
      10,
    );
    for (const j of sides) {
      const s = -0.075 + 0.126 * j;
      barrel.rail([d * 0.13, 0.285, s], [d * 0.46, 0.24, s], 0.049, 0.042, pitch);
      barrel.rail([d * 0.46, 0.254, s], [d * 0.452, -0.047, s], 0.044, 0.035, pitch);
      barrel.box(d * 0.477, 0.097, s, 0.036, 0.053, 0.061, brass);
    }
    barrel.beam([d * 0.24, 0.14, 0.169], [d * 0.184, -0.072, 0.485], 0.033, 0.046, leather);
    barrel.beam([d * 0.19, -0.071, 0.488], [0, -0.057, 0.559], 0.043, 0.039, leather);
  }
  barrel.oval(0, -0.07, 0.568, 0.062, 0.067, 0.034, brass, 6);
  barrel.box(0, 0.281, -0.113, 0.373, 0.063, 0.408, leather);
  blanket(barrel, cloth, 0.418, side > 0 ? -0.375 : -0.166, 0.363);
  const passenger = side > 0 ? child(withers) : undefined;
  const lamp = new Forge(),
    light = new Forge();
  lamp.beam([side * 0.422, 0.19, -0.25], [side * 0.461, 0.12, -0.39], 0.021, 0.022, bronze);
  lantern(lamp, light, side * 0.46, -0.034, -0.397, 0.567);
  knot(withers, lamp.mesh());
  knot(withers, light.finish(true));
  knot(withers, barrel.mesh());
  const tail = new Forge();
  tail.loft(mane, [
    [-0.599, 0.043, 0.051, 0.01, -0.114],
    [-0.539, 0.079, 0.098, 0.02, -0.097],
    [-0.328, 0.069, 0.087, 0, -0.086],
    [-0.122, 0.058, 0.089, 0, -0.064],
    [0.003, 0.054, 0.038],
  ]);
  const brush = knot(withers, tail.mesh(), 0, 0.102, -0.555);
  const neck = new Forge(),
    mask = new Forge();
  neck.loft(
    coat,
    [
      [-0.133, 0.133, 0.163],
      [0.036, 0.196, 0.211],
      [0.218, 0.163, 0.199, 0, 0.082],
      [0.419, 0.119, 0.157, 0, 0.165],
      [0.541, 0.099, 0.116, 0, 0.202],
    ],
    11,
  );
  neck.loft(mane, [
    [0.106, 0.061, 0.076, 0, -0.1],
    [0.251, 0.083, 0.091, 0, -0.096],
    [0.448, 0.071, 0.082, 0, 0.027],
    [0.593, 0.044, 0.066, 0, 0.138],
  ]);
  const poll = knot(withers, neck.mesh(), 0, 0.063, 0.344);
  mask.loft(
    coat,
    [
      [-0.227, 0.085, 0.085, 0, 0.335],
      [-0.162, 0.095, 0.129, 0, 0.279],
      [-0.059, 0.121, 0.182, 0, 0.157],
      [0.03, 0.148, 0.187, 0, 0.093],
      [0.131, 0.137, 0.154, 0, 0.044],
      [0.176, 0.076, 0.095, 0, 0.019],
    ],
    11,
  );
  mask.oval(0, -0.189, 0.332, 0.106, 0.093, 0.133, side < 0 ? 0xe6c898 : 0x503034);
  mask.oval(0, 0.13, 0.143, 0.083, 0.072, 0.071, mane, 7);
  for (const d of sides) {
    mask.beam([d * 0.074, 0.12, 0.003], [d * 0.123, 0.276, 0.002], 0.067, 0.018, coat, 7);
    mask.beam([d * 0.079, 0.159, 0.049], [d * 0.119, 0.262, 0.018], 0.036, 0.009, mane, 6);
    mask.oval(d * 0.116, 0.046, 0.195, 0.021, 0.032, 0.024, ink, 7);
    mask.oval(d * 0.128, 0.057, 0.205, 0.009, 0.011, 0.01, butter, 5);
    mask.oval(d * 0.068, -0.17, 0.423, 0.024, 0.02, 0.014, dark, 6);
    mask.beam([d * 0.065, 0.12, -0.062], [d * 0.15, -0.002, 0.084], 0.024, 0.019, leather);
    mask.beam([d * 0.15, -0.002, 0.084], [d * 0.096, -0.155, 0.283], 0.022, 0.019, leather);
    mask.beam([d * 0.099, -0.164, 0.279], [0, -0.087, 0.354], 0.023, 0.018, brass);
    mask.oval(d * 0.148, -0.005, 0.083, 0.028, 0.031, 0.031, brass, 6);
  }
  const head = knot(poll, mask.mesh(), 0, 0.438, 0.211);
  const legs = sides.flatMap((d) =>
    sides.map((f) => leg(root, d * 0.151, f * 0.389, true, coat, (d > 0 ? 0.5 : 0) + (f > 0 ? 0.23 : 0))),
  );
  function pose(t: number, walk: number, metres: number, slope: number, alert: number) {
    const stride = (2 * PI * metres) / 1.24;
    const height = 0.812 - walk * (0.075 - 0.01 * sin(2 * stride)) + 0.006 * sin(t * 2.5);
    withers.position.y = height + 0.13;
    withers.rotation.z = 0.02 * walk * sin(stride);
    poll.rotation.x = 0.162 + 0.043 * sin(2.25 * t) + walk * 0.102 * sin(2 * stride) - 0.2 * alert;
    head.rotation.y = -side * (0.126 + 0.14 * sin(t * 0.92)) * (1 - walk);
    head.rotation.x = 0.047 + 0.051 * sin(t * 1.21) - walk * 0.07 * sin(2 * stride - 0.43);
    brush.rotation.z = 0.149 * sin(t * 1.36) + walk * sin(stride) * 0.136;
    brush.rotation.x = 0.16 + walk * 0.28;
    passenger?.(t, alert, slope);
    for (const step of legs) step(height, metres, walk);
  }
  return { root, pose };
}
