import { chapel } from './ice-chapel';
import { heronFerry } from './heron-ferry';
import { copperMine } from './copper-mine';
import { harvest } from './harvest';
import * as T from 'three';
import { traveler, beast } from './wayfarers';
import { storyProps } from './story-props';
import { Batch, sigil, type Point } from './mesh';
import {
  workshop,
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
  diamond,
} from './waycraft';

const leatherColor = 0x552f2b;

// +Z faces the road. Progress comes from the save, so scrubbing or
// reopening a route restores its pose without replaying a local timer.
export function waymark(kind: string, seed: number, region: number, chapter?: number) {
  const w = workshop(seed, T.MathUtils.clamp(Math.floor(region), 0, 7));
  w.root.name = 'Waymark / ' + kind;
  switch (kind) {
    case 'ore':
    case 'mushroom':
    case 'fallen':
    case 'spring':
    case 'net':
    case 'bramble':
    case 'hive':
      harvest(kind, w);
      break;
    case 'bell':
      bell(w);
      break;
    case 'traveler':
      traveler(w);
      break;
    case 'beast':
      beast(w);
      break;
    case 'shelter':
      shelter(w);
      break;
    case 'cache':
      cache(w);
      break;
    case 'forge':
      forge(w);
      break;
    case 'tower':
      tower(w);
      break;
    case 'chapel':
      chapel(w);
      break;
    case 'ferry':
      heronFerry(w);
      break;
    case 'mine':
      copperMine(w);
      break;
    case 'shrine':
      shrine(w);
      break;
    case 'gate':
      gate(w);
      break;
    case 'wreck':
      wreck(w);
      break;
    case 'orchard':
      orchard(w);
      break;
    case 'bridge':
      bridge(w);
      break;
    default:
      bell(w);
      break;
  }
  if (chapter !== undefined && region === 0) storyProps(w, chapter);
  w.place(w.frame);
  w.update(0, 0, 0, true);
  return { root: w.root, update: w.update };
}

function bell(w: Workshop) {
  const { frame: b, trim, stone, magic, region, rand } = w;
  for (const d of sides) {
    const x = 1.19 * d;
    // Clamped posts, iron heels, salt lines and stone footings.
    b.rock(x, 0.08, 0, 0.55, 0.52, 0.66, stone, x);
    b.box(x, 0.41, 0, 0.61, 0.26, 0.6, stone);
    b.beam([x, 0.35, 0], [x * 0.92, 3.55, 0], 0.255, 0.196, timber, 8);
    for (const h of [0.6, 0.8, 2.77, 3.1]) {
      const s = x * (1 - h * 0.024);
      b.box(s, h, 0, 0.48, 0.14, 0.47, iron);
      b.box(s, h + 0.077, 0, 0.48, 0.04, 0.475, brass);
      for (const a of sides) b.box(s, h, a * 0.246, 0.084, 0.08, 0.04, gilt);
    }
    for (const a of sides) {
      cord(
        b,
        [
          [x, 0.201, 1.05 * a],
          [x * 0.97, 1.48, 0],
        ],
        0.124,
        timber,
      );
      b.rock(x, 0.06, 0.91 * a, 0.29, 0.42, 0.28, stone);
      b.beam([x * 0.92, 2.43, 0.12 * a], [x * 0.34, 3.28, 0.12 * a], 0.115, 0.075, wood, 5);
      for (let j = 0; j <= region; j++) {
        const y = 1.24 + j * 0.172;
        const hx = x * (1 - 0.024 * y);
        cord(
          b,
          [
            [hx - 0.115, y + 0.055, a * 0.2],
            [hx, y - 0.04, a * 0.228],
            [hx + 0.115, y + 0.055, a * 0.2],
          ],
          0.02,
          brass,
        );
      }
    }
  }
  b.box(0, 3.29, 0, 3.29, 0.31, 0.59, timber);
  b.box(0, 3.41, 0, 3.39, 0.075, 0.63, wood);
  b.box(0, 3.14, 0, 3.18, 0.083, 0.57, iron);
  // Overlapping, scalloped shingles on both pitches of the roof.
  for (const side of sides) {
    b.tri([-1.48, 3.42, 0.5 * side], [1.48, 3.42, 0.5 * side], [0, 4.23, 0.5 * side], timber);
    for (let row = 0; row < 4; row++) {
      const a = row * 0.414,
        r = a + 0.46;
      for (let i = 0; i < 7; i++) {
        const z = (i - 3) * 0.236;
        const sh = (x: number, dz: number): Point => [x * side, 4.335 - 0.542 * x - 0.04 * row, z + dz];
        const p = sh(r + 0.032 * rand(), 0.063);
        const c =
          region >= 6 && rand() > 0.27 ? w.frost : [trim, 0x554452, 0x4d4750, 0x685663][Math.floor(rand() * 4)];
        b.quad(sh(a, -0.12), sh(a, 0.12), sh(r, 0.12), sh(r, -0.12), c, 0.77 + 0.36 * rand());
        b.tri(sh(r, -0.12), sh(r, 0.12), p, c);
      }
    }
    b.beam([0, 4.27, 0.815 * side], [0, 4.7, 1.045 * side], 0.106, 0.028, brass);
    for (const d of sides) {
      const z = d * 0.84;
      cord(
        b,
        [
          [0, 4.32, z],
          [side * 1.68, 3.26, z],
          [side * 1.92, 3.48, z],
        ],
        0.099,
        wood,
      );
      cord(
        b,
        [
          [0, 4.21, z],
          [side * 1.62, 3.19, z],
        ],
        0.042,
        gilt,
      );
    }
    diamond(b, 0, 3.75, 0.523 * side, 0.31, 0.423, brass);
    diamond(b, 0, 3.77, 0.61 * side, 0.192, 0.27, trim);
  }
  b.beam([0, 4.32, -0.95], [0, 4.32, 0.95], 0.12, 0.12, timber);
  // Local bells keep a tally of strokes on the uprights. Their roof
  // profiles, foundations and ties carry clues to their chapter.
  for (const d of sides) {
    if (region === 0) {
      // Twin birds stamped on the spoon.
      for (const p of sides) {
        const u = (x: number, y: number): Point => [x * d, y, 0.581 * p];
        b.tri(u(0.367, 3.563), u(0.546, 3.727), u(0.859, 3.564), gilt);
        b.tri(u(0.555, 3.662), u(0.423, 3.847), u(0.445, 3.592), brass);
      }
    } else if (region === 1) {
      // Net floats and a wet kelp-coloured line.
      cord(
        b,
        [
          [1.696 * d, 3.257, 0],
          [1.527 * d, 2.647, 0.1],
          [1.585 * d, 1.976, 0.025],
        ],
        0.033,
        wool,
      );
      for (const h of [2.082, 2.382, 2.682])
        b.rock(1.555 * d, h, 0.073, 0.107, 0.179, 0.137, h === 2.382 ? wool : trim);
    } else if (region === 3 || region === 6) {
      for (let j = 0; j < 4; j++) {
        const h = (j % 2 ? 0.318 : 0.569) + rand() * 0.338;
        const x = (1.2 - j * 0.253) * d;
        const y = 4.241 - 0.563 * Math.abs(x);
        const direction = region === 6 ? -1 : 1;
        b.beam(
          [x, y + (region === 6 ? 0.127 : 0), 0.593],
          [x + d * 0.087, y + direction * h, 0.696],
          0.133,
          0.017,
          region === 6 ? w.frost : iron,
          5,
        );
      }
    } else if (region === 4) {
      for (const s of sides) {
        cord(
          b,
          [
            [d * 1.604, 3.291, s * 0.491],
            [d * 1.72, 2.352, s * 0.432],
            [d * 1.643, 1.997, s * 0.499],
          ],
          0.042,
          s === 1 ? trim : wool,
        );
        b.rock(d * 1.639, 2.011, s * 0.499, 0.112, 0.192, 0.129, gilt);
      }
    } else if (region === 5) {
      for (let j = 0; j < 3; j++)
        b.beam(
          [1.17 * d, -0.12, 0.052],
          [d * (1.56 + j * 0.141), 0.329 + rand() * 0.643, (j - 1) * 0.485],
          0.148,
          0.041,
          stone,
        );
    } else if (region === 7) {
      for (const s of sides)
        cord(
          b,
          [
            [1.669 * d, 3.253, 0.735 * s],
            [1.541 * d, 3.945, 0.631 * s],
            [0.968 * d, 4.23, 0.547 * s],
            [0.702 * d, 4.602, 0.477 * s],
          ],
          0.062,
          gilt,
        );
    }
  }
  let pulley: T.Mesh | undefined;
  if (region === 2) {
    const lift = new Batch();
    for (const d of sides) lift.beam([d * 0.138, 0, 0], [d * 0.066, -1, 0], 0.04, 0.048, iron);
    pulley = w.place(lift, [0, 3.209, 0]);
    for (let course = 0; course < 2; course++)
      for (let i = 0; i < 11; i++) {
        const a = ((i + 0.5 * course) * 2 * PI) / 11;
        b.box(0.923 * sin(a), 0.086 + 0.246 * course, 0.923 * cos(a), 0.514, 0.239, 0.24, stone, a);
      }
  }
  const bell = new Batch(),
    tongue = new Batch(),
    light = new Batch();
  // The shell turns under at the mouth, leaving a real cavity.
  loft(
    bell,
    [
      [-0.49, 0.39, 0.39, 0x56352f],
      [-1.29, 0.666, 0.666, 0x8b502d],
      [-1.32, 0.763, 0.763, gilt],
      [-1.22, 0.763, 0.763, 0xb25e2e],
      [-1.18, 0.69, 0.69, 0x6a3a2b],
      [-1.15, 0.645, 0.645, brass],
      [-1.05, 0.596, 0.596, gilt],
      [-1.02, 0.581, 0.581, brass],
      [-0.52, 0.467, 0.467, 0xefb75e],
      [-0.477, 0.51, 0.51, 0x89502b],
      [-0.43, 0.5, 0.5, 0xe4a658],
      [-0.34, 0.406, 0.406, brass],
      [-0.28, 0.218, 0.218, ink],
    ],
    12,
    0.43,
    false,
  );
  bell.beam([0, -0.29, 0], [0, -0.254, 0], 0.22, 0.22, iron, 12);
  bell.beam([0, -0.35, 0], [0, 0.03, 0], 0.136, 0.105, brass);
  bell.beam([-0.33, -0.133, 0], [0.33, -0.133, 0], 0.085, 0.085, iron);
  bell.beam([0, -0.5, 0], [0, -0.49, 0], 0.41, 0.41, ink, 12);
  for (const d of sides) {
    diamond(bell, 0, -0.78, 0.56 * d, 0.245, 0.316, ink);
    diamond(light, 0, -0.78, 0.612 * d, 0.135, 0.198, magic);
  }
  const swing = w.place(bell, [0, 3.12, 0]);
  const glow = w.shine(light, magic, [0, -0.8, 0.73], 2.32, swing);
  tongue.beam([0, 0, 0], [0, -1.21, 0], 0.042, 0.047, ink);
  tongue.beam([0, -0.83, 0], [0, -1.04, 0], 0.122, 0.1, brass);
  tongue.rock(0, -1.182, 0, 0.142, 0.235, 0.139, gilt);
  tongue.beam([0, -1.26, 0], [0, -1.36, 0], 0.076, 0.085, red);
  const tie: Point[] = [
    [0, -1.31, 0],
    [0.23, -1.34, 0.09],
    [0.39, -1.74, 0.16],
    [0.59, -1.98, 0.12],
  ];
  cord(tongue, tie, 0.054, red);
  cord(
    tongue,
    [
      [0, -1.32, 0],
      [-0.1, -1.5, 0],
      [-0.064, -1.8, 0.02],
    ],
    0.041,
    red,
  );
  const clapper = w.place(tongue, [0, -0.46, 0], swing);
  w.cues.push((t, p, dark, reduced) => {
    const striking = sin(p * PI);
    if (pulley) {
      swing.position.y = 2.298 + 0.821 * striking;
      pulley.scale.y = 3.334 - swing.position.y;
    }
    swing.rotation.z = reduced ? 0 : (0.022 + 0.24 * striking + 0.046 * p) * sin(3.5 * t);
    clapper.rotation.z = reduced ? 0 : (0.05 + 0.39 * striking + 0.075 * p) * sin(3.5 * t - 1.62);
    glow(0.08 + ease(p, 0.04, 0.92) * (0.85 + 0.14 * sin(t * 3.1)), dark);
  });
}

function flame(w: Workshop, x: number, y: number, z: number, scale: number) {
  const mount = new T.Group();
  mount.position.set(x, y, z);
  w.root.add(mount);
  // Keep the origin on the fuel when the tongues stretch.
  const tongues = new Batch();
  for (const d of [-1, 1, 0]) {
    const u = d * 0.207;
    loft(
      tongues,
      [
        [0, 0.134, 0.193, 0xfc6029, u],
        [0.205, 0.152, 0.187, 0xffaf34, u * 0.8],
        [0.421, 0.1, 0.12, 0xffec77, u + 0.063],
        [0.833 - 0.244 * Math.abs(d), 0.005, 0.005, gilt, u - 0.113],
      ],
      6,
    );
  }
  const glow = w.shine(tongues, 0xff8224, [0, 0.302, 0.326], 2.97, mount);
  w.cues.push((t, p, dark) => {
    const fuel = 0.19 + 0.81 * ease(p, 0, 0.73);
    mount.scale.set(scale, scale * fuel * (1 + 0.12 * sin(t * 7.81) + 0.08 * sin(t * 11)), scale);
    mount.rotation.z = 0.085 * sin(t * 5.23);
    glow(0.34 + fuel * (1 + 0.1 * sin(t * 8.61)), dark);
  });
}

function shelter(w: Workshop) {
  const { frame: b, stone } = w;
  const cx = -0.35;
  const hide = w.region >= 5 ? 0xe39849 : 0xca5831;
  // A tightly pegged ridge, sagging panels and a lining behind the open flap.
  const ridge = (z: number) => 2.5 - 0.14 * sin(((z + 1.31) * PI) / 2.046);
  const end = (d: number, z: number, height: number): Point => [
    cx + d * (1 - height) * 1.24,
    ridge(z) * height + 0.061,
    z,
  ];
  for (const d of sides) {
    for (let i = 0; i < 6; i++) {
      const a = -1.31 + 0.34 * i,
        e = a + 0.34;
      for (const [lo, hi, c] of [
        [0, 0.079, 0x943331],
        [0.079, 0.108, gilt],
        [0.108, 0.851, i % 2 === 0 ? hide : 0xdb713d],
        [0.851, 0.91, wool],
        [0.91, 1, hide],
      ]) {
        b.quad(end(d, a, lo), end(d, a, hi), end(d, e, hi), end(d, e, lo), c);
      }
    }
    b.beam(end(d, -1.31, 0), end(d, 0.73, 0), 0.052, 0.052, timber);
    for (const z of [-1.283, 0.718]) {
      b.beam([cx + d * 1.226, -0.069, z], [cx - d * 0.133, 2.78, z], 0.063, 0.054, timber);
      b.beam([cx - 0.137, 2.546, z], [cx + 0.137, 2.546, z], 0.076, 0.076, brass);
    }
    b.quad(end(d, 0.732, 0), [cx + d * 0.784, 0.06, 0.748], [cx, 1.873, 0.744], end(d, 0.732, 1), hide, 0.827);
    cord(
      b,
      [
        [cx + 0.778 * d, 0.071, 0.761],
        [cx, 1.883, 0.765],
      ],
      0.042,
      wool,
    );
    b.tri([cx, 2.55, 0.73], [cx, 1.89, 0.748], [cx + d * 0.283, 1.978, 0.733], hide);
  }
  b.tri(end(-1, -1.31, 0), end(1, -1.31, 0), end(1, -1.31, 1), 0x824033);
  b.beam([cx, 2.5, -1.522], [cx, 2.5, 0.949], 0.072, 0.072, timber);
  b.box(cx, 0.073, -0.264, 2.183, 0.065, 1.946, leatherColor);
  b.box(cx, 0.127, -0.193, 1.05, 0.087, 1.536, w.trim);
  b.beam([cx - 0.51, 0.232, -0.794], [cx + 0.51, 0.232, -0.794], 0.142, 0.142, wool, 8);
  for (const d of sides)
    b.beam([cx + d * 0.242, 0.232, -0.794], [cx + d * 0.311, 0.232, -0.794], 0.152, 0.152, timber, 8);
  // Blackened soup pot and its brass spoon next to the pegs.
  const kx = -0.592,
    kz = 1.196;
  loft(
    b,
    [
      [0.019, 0.243, 0.227, iron, kx, kz],
      [0.152, 0.329, 0.327, ink, kx, kz],
      [0.391, 0.306, 0.291, iron, kx, kz],
      [0.433, 0.349, 0.344, 0xa85429, kx, kz],
    ],
    9,
  );
  b.beam([kx - 0.106, 0.418, kz], [kx - 0.297, 0.799, kz - 0.1], 0.028, 0.039, gilt);
  b.rock(kx - 0.31, 0.806, kz - 0.1, 0.059, 0.138, 0.042, brass);
  cord(
    b,
    [
      [kx - 0.292, 0.362, kz],
      [kx - 0.245, 0.66, kz],
      [kx, 0.732, kz],
      [kx + 0.245, 0.66, kz],
      [kx + 0.292, 0.362, kz],
    ],
    0.029,
    iron,
  );
  const x = 0.804,
    z = 1.192;
  for (let i = 0; i < 9; i++) {
    const a = (i * 2 * PI) / 9;
    b.rock(x + 0.535 * sin(a), 0.066, z + 0.529 * cos(a), 0.198, 0.277, 0.178, stone, a);
  }
  for (const d of sides)
    b.beam([x - 0.372, 0.152, z + d * 0.222], [x + 0.371, 0.193, z - d * 0.222], 0.101, 0.083, ink);
  flame(w, x, 0.19, z, 1.16);
}
function cache(w: Workshop) {
  const { frame: b, trim } = w;
  // Cargo sled with curved runner noses, towrope, chocks and a field chest.
  for (const d of sides) {
    const z = 0.57 * d;
    cord(
      b,
      [
        [-1.71, 0.102, z],
        [1.344, 0.102, z],
        [1.693, 0.24, z],
        [1.846, 0.51, z],
      ],
      0.099,
      timber,
    );
    cord(
      b,
      [
        [1.566, 0.254, z],
        [1.715, 0.367, z],
        [1.755, 0.452, z],
      ],
      0.035,
      brass,
    );
    cord(
      b,
      [
        [1.796, 0.46, z],
        [1.984, 0.121, 0.262 * d],
        [2.064, 0.067, 0.05 * d],
      ],
      0.027,
      wool,
    );
    for (const x of [-1.227, 0.05, 1.183]) {
      b.box(x, 0.239, z, 0.146, 0.339, 0.144, timber);
      b.box(x, 0.218, z, 0.158, 0.054, 0.155, brass);
    }
    b.box(-0.129, 0.429, 0.628 * d, 3.036, 0.118, 0.134, wood);
  }
  for (let j = 0; j < 11; j++)
    b.box(-1.464 + 0.264 * j, 0.365, 0, 0.255, 0.132, 1.556, j % 2 === 0 ? timber : wood);
  const cx = -0.436;
  b.box(cx, 0.782, 0, 1.434, 0.674, 1.111, leatherColor);
  for (let i = 0; i < 3; i++) b.box(cx, 0.574 + i * 0.209, 0, 1.485, 0.19, 1.152, i === 1 ? timber : wood);
  for (const d of sides) {
    b.box(cx + d * 0.49, 0.777, 0, 0.089, 0.677, 1.192, iron);
    b.box(cx, 0.675, d * 0.603, 0.201, 0.298, 0.058, brass);
    b.box(cx, 0.69, d * 0.639, 0.088, 0.147, 0.035, ink);
  }
  b.box(cx, 1.122, 0, 1.297, 0.014, 0.946, ink);
  const lid = new Batch();
  lid.box(0, 0.055, 0.579, 1.56, 0.163, 1.221, timber);
  lid.box(0, 0.173, 0.579, 1.56, 0.106, 1.086, trim);
  for (const d of sides) lid.box(d * 0.49, 0.129, 0.579, 0.089, 0.281, 1.244, iron);
  lid.box(0, 0.006, 1.211, 0.172, 0.273, 0.05, gilt);
  const hatch = w.place(lid, [cx, 1.099, -0.58]);
  const gold = new Batch();
  for (let i = 0; i < 14; i++) {
    const x = cx + (w.rand() - 0.5) * 1.245,
      z = (w.rand() - 0.5) * 0.794;
    gold.rock(x, 0.033 + w.rand() * 0.046, z, 0.19, 0.19, 0.162, i % 2 === 0 ? brass : gilt);
  }
  const coins = w.place(gold, [0, 0.781, 0], w.root, true);
  const rollX = 0.825;
  for (const [y, z] of [
    [0.694, -0.294],
    [0.694, 0.272],
    [1.087, 0],
  ]) {
    b.beam([rollX - 0.411, y, z], [rollX + 0.418, y, z], 0.243, 0.243, y > 1 ? wool : trim, 9);
    for (const d of sides)
      b.beam([rollX + 0.213 * d, y, z], [rollX + 0.27 * d, y, z], 0.253, 0.253, leatherColor, 9);
  }
  w.cues.push((_t, p) => {
    const open = ease(p, 0.115, 0.74);
    hatch.rotation.x = -1.67 * open;
    coins.position.y = 0.756 + 0.371 * open - 0.248 * ease(p, 0.79, 1);
    coins.visible = p > 0.24 && p < 0.93;
  });
}

function forge(w: Workshop) {
  const { frame: b, stone } = w;
  const x = -0.341,
    z = -0.347;
  loft(
    b,
    [
      [-0.131, 1.067, 1.028, stone, x, z],
      [0.3, 1.064, 1.021, iron, x, z],
      [0.382, 0.966, 0.978, stone, x, z],
      [1.165, 0.924, 0.899, 0x723f38, x, z],
      [1.319, 0.75, 0.749, iron, x, z],
      [1.436, 0.702, 0.698, 0x8b4f3e, x, z],
      [1.823, 0.412, 0.426, stone, x, z],
      [2.576, 0.331, 0.348, iron, x, z],
      [2.671, 0.442, 0.448, stone, x, z],
      [2.813, 0.435, 0.444, ink, x, z],
    ],
    10,
  );
  for (const [h, r, n] of [
    [0.176, 1.002, 13],
    [0.513, 0.906, 12],
    [0.836, 0.871, 12],
    [1.141, 0.801, 11],
    [2.65, 0.319, 8],
  ]) {
    for (let i = 0; i < n; i++) {
      const a = (2 * PI * (i + 0.36 * Math.round(h / 0.31))) / n;
      if (h > 0.31 && h < 1.04 && cos(a) > 0.606) continue;
      b.box(x + r * sin(a), h, z + r * cos(a), (5.793 * r) / n, 0.281, 0.215, i % 3 ? stone : 0x584b51, a);
    }
  }
  b.box(x, 0.713, 0.524, 1.234, 0.895, 0.207, ink);
  for (let i = 0; i < 9; i++) {
    const a = ((i - 4) * PI) / 8;
    b.box(x + 0.673 * sin(a), 0.648 + 0.58 * cos(a), 0.582, 0.22, 0.235, 0.341, i % 2 === 0 ? 0x966054 : wood);
  }
  b.box(x, 0.287, 0.767, 1.49, 0.254, 0.671, stone);
  for (let i = -2; i <= 2; i++) b.box(x + i * 0.176, 0.451, 0.773, 0.079, 0.08, 0.548, iron);
  flame(w, x, 0.473, 0.783, 0.956);
  // A farrier's stump with foot, horn, square heel and a hinged hammer.
  const ax = 1.099,
    az = 0.744;
  b.beam([ax, -0.143, az], [ax, 0.63, az], 0.451, 0.39, timber, 9);
  for (const h of [0.132, 0.526]) b.beam([ax, h, az], [ax, h + 0.052, az], 0.429, 0.429, iron, 9);
  b.box(ax, 0.704, az, 0.654, 0.105, 0.464, iron);
  b.box(ax, 0.817, az, 0.341, 0.203, 0.249, iron);
  b.box(ax, 0.977, az, 0.723, 0.172, 0.367, 0x58515c);
  b.beam([ax + 0.316, 0.955, az], [ax + 0.717, 1.036, az], 0.124, 0.02, 0x69636a, 7);
  b.box(ax, 0.663, az - 0.61, 0.158, 1.378, 0.157, timber);
  b.beam([ax - 0.145, 1.324, az - 0.61], [ax + 0.145, 1.324, az - 0.61], 0.08, 0.08, brass);
  b.box(ax, 1.072, az, 0.481, 0.037, 0.096, 0xd85b28);
  const hammer = new Batch();
  hammer.beam([0, 0, 0], [0.036, -0.055, 0.681], 0.047, 0.049, wood);
  hammer.box(0.025, -0.043, 0.619, 0.166, 0.294, 0.179, iron);
  hammer.box(0.025, -0.197, 0.619, 0.167, 0.033, 0.179, 0xa29382);
  const swing = w.place(hammer, [ax, 1.324, az - 0.61]);
  w.cues.push((t, p, _dark, reduced) => {
    const working = p > 0 && p < 1 && !reduced;
    swing.rotation.x = working ? -0.925 * (0.5 + 0.5 * sin(t * 5.3)) ** 1.5 : 0;
  });
}

function shrine(w: Workshop) {
  const { frame: b, stone, magic, region } = w;
  const rune = new Batch(),
    candles = new Batch();
  for (const d of [-1, 0, 1]) {
    const h = d === 0 ? 3.269 : d === 1 ? 1.618 : 1.966;
    const x = d * 1.106,
      z = d === 0 ? -0.582 : 0.113;
    const r = d === 0 ? 0.647 : 0.379;
    loft(
      b,
      [
        [-0.21, r * 1.26, r * 0.92, stone, x, z],
        [0.28, r * 1.18, r * 0.88, iron, x, z],
        [0.38, r, r * 0.65, stone, x, z],
        [h * 0.73, r * 0.83, r * 0.623, stone, x, z],
        [h * 0.904, r * 0.78, r * 0.479, stone, x - 0.014, z],
        [h, r * 0.35, r * 0.38, w.frost, x + 0.04, z],
      ],
      7,
    );
    for (const s of sides) {
      const front = z + s * r * 0.595;
      const size = d === 0 ? 1.204 : 0.641;
      b.box(x, h * 0.594, front, r * 1.15, size * 1.34, 0.118, iron);
      sigil(rune, x, h * 0.594, front + s * 0.071, size, d === 0 ? magic : gilt, Math.abs(d));
    }
    b.beam([x, h * 0.272, z], [x, h * 0.272 + 0.118, z], r * 1.047, r * 1.02, w.trim, 7);
    b.beam([x, h * 0.272 + 0.041, z], [x, h * 0.272 + 0.068, z], r * 1.063, r * 1.049, gilt, 7);
  }
  // A thread with prayer tags is strung between the two outer stones.
  for (const d of sides) {
    const a: Point = [d * 1.115, d === 1 ? 1.26 : 1.583, 0.087],
      e: Point = [d * 0.728, 1.207, -0.209];
    cord(b, [a, e, [0.344 * d, 1.457, -0.558]], 0.029, wool);
    b.beam(e, [d * 0.713, 0.905, -0.207], 0.053, 0.067, red);
  }
  b.rock(0, 0.231, 0.731, 1.079, 0.461, 0.66, stone);
  b.box(0, 0.574, 0.709, 1.78, 0.125, 0.806, iron);
  b.box(0, 0.64, 0.708, 1.726, 0.036, 0.763, brass);
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.231,
      z = 0.697 + 0.17 * sin(i * 1.358),
      y = 0.805 + w.rand() * 0.271;
    b.beam([x, 0.648, z], [x, y, z], 0.081, 0.075, wool, 7);
    candles.beam([x, y, z], [x, y + 0.124, z], 0.056, 0.008, 0xffc36b);
  }
  for (let i = 0; i < region + 2; i++) {
    const x = (w.rand() - 0.5) * 1.218;
    b.rock(x, 0.694, 1, 0.092, 0.062, 0.071, w.trim);
  }
  const glow = w.shine(rune, magic, [0, 1.997, 0.007], 2.122);
  const votives = w.shine(candles, 0xff8934, [0, 1.002, 0.98], 2.256);
  w.cues.push((t, p, dark) => {
    glow(0.048 + 0.98 * ease(p, 0.362, 0.929), dark);
    votives((0.13 + 0.866 * ease(p, 0.057, 0.565)) * (1 + 0.076 * sin(t * 6.364)), dark);
  });
}

function gate(w: Workshop) {
  const { frame: b, magic, stone } = w;
  const trace = new Batch();
  const leaves: T.Mesh[] = [];
  for (const d of sides) {
    const x = 1.385 * d;
    b.box(x, 1.426, 0, 0.726, 3.126, 0.798, stone);
    for (const y of [0.348, 0.664, 2.417, 2.729]) {
      b.box(x, y, 0, 0.924, 0.163, 1.048, iron);
      b.box(x, y + 0.094, 0, 0.978, 0.052, 1.083, brass);
    }
    b.rock(x, 0.081, 0, 0.687, 0.419, 0.73, stone);
    for (const s of sides) {
      b.box(x, 1.559, 0.407 * s, 0.308, 1.36, 0.082, iron);
      for (const y of [1.021, 1.553, 2.061]) diamond(trace, x, y, 0.462 * s, 0.102, 0.187, magic);
    }
    const panel = new Batch();
    for (let i = 0; i < 5; i++) {
      const h = 2.695 + Math.sqrt(1 - ((i - 4.5) * 0.203) ** 2);
      panel.box(-d * (i + 0.5) * 0.2, h * 0.5, 0, 0.191, h, 0.19, i % 2 === 0 ? timber : leatherColor);
    }
    for (const s of sides) {
      for (const y of [0.502, 2.476]) {
        panel.box(-d * 0.441, y, s * 0.109, 0.903, 0.154, 0.068, iron);
        for (let i = 0; i < 3; i++) panel.box(-d * (0.11 + 0.319 * i), y, 0.151 * s, 0.058, 0.058, 0.041, gilt);
      }
      const line = (x: number, y: number): Point => [-x * d, y, 0.131 * s];
      cord(panel, [line(0.976, 0.641), line(0.314, 1.589), line(0.976, 2.517)], 0.055, brass);
      cord(panel, [line(0.976, 0.911), line(0.554, 1.589), line(0.976, 2.231)], 0.029, gilt);
      diamond(panel, -d * 0.847, 1.587, s * 0.137, 0.155, 0.291, brass);
      diamond(panel, -d * 0.847, 1.587, s * 0.191, 0.079, 0.162, w.trim);
    }
    leaves.push(w.place(panel, [d, 0, 0]));
  }
  // Individual wedge-shaped voussoirs over the operating doors.
  for (let i = 0; i < 13; i++) {
    const a = ((i - 6) * PI) / 13;
    const r = i === 6 ? 1.861 : 1.65 + 0.084 * (i % 2);
    const corner = (u: number, v: number, z: number): Point => [u * sin(a + v), 2.7 + u * cos(a + v), z];
    const segment = (z: number) => [
      corner(1, -0.119, z),
      corner(1, 0.119, z),
      corner(r, 0.119, z),
      corner(r, -0.119, z),
    ];
    const front = segment(0.489),
      back = segment(-0.489);
    b.join(back, front, stone, 0.858, 0.25);
    for (const d of sides) {
      b.cap(segment(d * 0.489), i === 6 ? iron : stone, d === 1, 0.859 + 0.191 * (i % 2));
      b.quad(
        corner(1.33, -0.12, d * 0.497),
        corner(1.33, 0.12, d * 0.497),
        corner(1.38, 0.12, d * 0.497),
        corner(1.38, -0.12, d * 0.497),
        brass,
      );
    }
  }
  for (const d of sides) {
    diamond(b, 0, 4.104, 0.523 * d, 0.289, 0.427, iron);
    diamond(trace, 0, 4.104, 0.61 * d, 0.148, 0.291, magic);
  }
  const glow = w.shine(trace, magic, [0, 4.07, 0.687], 2.686);
  w.cues.push((t, p, dark) => {
    const unlocked = ease(p, 0.282, 0.964);
    for (let i = 0; i < leaves.length; i++) leaves[i].rotation.y = sides[i] * 1.462 * unlocked;
    glow(0.177 + 0.803 * ease(p, 0.019, 0.459) + 0.059 * sin(t * 2.482), dark);
  });
}

function tower(w: Workshop) {
  const { frame: b, trim, stone } = w;
  const shaft = new Batch(),
    lamp = new Batch();
  for (const d of sides) {
    for (const s of sides) {
      b.rock(d * 0.881, 0.122, s * 0.681, 0.377, 0.622, 0.351, stone);
      b.beam([d * 0.881, 0.081, s * 0.681], [d * 0.558, 3.201, s * 0.524], 0.159, 0.109, timber);
      b.beam([d * 0.81, 0.729, s * 0.677], [-d * 0.589, 2.715, s * 0.54], 0.077, 0.098, wood);
      b.beam([d * 0.844, 0.698, s * 0.581], [d * 0.548, 2.767, -s * 0.556], 0.077, 0.098, wood);
      b.box(d * 0.683, 3.414, s * 0.515, 0.166, 1.424, 0.133, timber);
      b.box(d * 0.592, 4.342, s * 0.49, 0.12, 0.582, 0.128, iron);
    }
    for (let i = 0; i < 5; i++)
      b.box(0, 2.934 + i * 0.212, 0.515 * d, 1.377, 0.201, 0.113, i % 2 === 0 ? trim : timber);
    for (let i = 0; i < 5; i++)
      b.box(0.687 * d, 2.934 + i * 0.212, 0, 0.114, 0.201, 1.051, i % 2 === 1 ? trim : timber);
    b.box(d * 0.941, 3.038, -0.154, 0.067, 0.761, 0.077, timber);
    b.box(d * 0.931, 3.398, 0, 0.105, 0.124, 1.53, gilt);
    b.box(d * 0.781, 0.497, 0, 0.211, 0.181, 1.619, timber);
    b.box(0, 0.497, d * 0.722, 1.916, 0.181, 0.199, timber);
  }
  for (let i = 0; i < 9; i++) b.box(0, 0.293 + 0.29 * i, -0.714, 0.459, 0.054, 0.101, wood);
  for (const d of sides) b.box(0.206 * d, 1.426, -0.714, 0.053, 2.906, 0.091, timber);
  b.box(0, 2.764, 0, 2.057, 0.181, 1.675, wood);
  b.box(0, 4.011, 0, 1.713, 0.219, 1.501, timber);
  lamp.box(0, 4.358, 0, 1.193, 0.525, 1.001, 0xffc55c);
  loft(
    b,
    [
      [4.604, 1.206, 1.069, iron],
      [4.705, 1.23, 1.082, trim],
      [5.361, 0.131, 0.134, gilt],
      [5.621, 0.036, 0.036, gilt],
    ],
    8,
  );
  b.beam([0, 3.786, 0.434], [0, 3.786, 0.973], 0.181, 0.123, iron);
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2;
    const v = (x: number, y: number, z = 0): Point => [cos(a) * x - sin(a) * y, sin(a) * x + cos(a) * y, z];
    shaft.beam(v(0, 0), v(0.012, 1.904), 0.065, 0.043, wood);
    shaft.beam(v(0.391, 0.598), v(0.528, 1.816), 0.028, 0.039, timber);
    for (let j = 0; j < 5; j++) {
      const lo = 0.591 + j * 0.238,
        r = 0.391 + 0.028 * j;
      shaft.quad(
        v(0, lo),
        v(r, lo, 0.062),
        v(r + 0.028, lo + 0.236, 0.073),
        v(0, lo + 0.236),
        j === 1 || j === 4 ? trim : wool,
      );
    }
  }
  shaft.beam([0, 0, -0.073], [0, 0, 0.124], 0.212, 0.227, iron, 9);
  shaft.beam([0, 0, 0.124], [0, 0, 0.19], 0.163, 0.151, gilt, 8);
  const blades = w.place(shaft, [0, 3.786, 0.899]);
  const glow = w.shine(lamp, 0xff9632, [0, 4.358, 0.754], 2.718);
  w.cues.push((t, p, dark, reduced) => {
    blades.rotation.z = 0.73 + (reduced ? 0 : t * 0.371 + p * PI * 2);
    glow(0.075 + 0.981 * ease(p, 0.364, 0.932), dark);
  });
}

function wreck(w: Workshop) {
  const { frame: b, trim, stone } = w;
  // A half-buried clinker hull. Work lengthways from the splintered end
  // of each strake to the stem, pinching alternate boards at the waterline.
  const station = (d: number, t: number, h: number): Point => [
    -1.364 + 2.648 * t + 0.128 * h,
    -0.183 + h + 0.677 * t ** 4,
    d * (0.41 + h * 0.572) * (1 - t ** 2),
  ];
  for (const d of sides) {
    for (let j = 0; j < 6; j++) {
      const h = j * 0.18;
      for (let i = 0; i < 6; i++) {
        const lo = i === 0 ? -0.15 * w.rand() : i / 6,
          hi = (i + 1) / 6;
        const c = i % 3 === 0 ? wood : timber;
        b.quad(
          station(d, lo, h),
          station(d, hi, h),
          station(d, hi, h + 0.181),
          station(d, lo, h + 0.181),
          j === 4 ? trim : c,
          j < 2 ? 0.71 : 1,
        );
        if (j === 5) b.beam(station(d, lo, h + 0.18), station(d, hi, h + 0.18), 0.067, 0.067, brass, 5);
      }
    }
    for (const t of [0.087, 0.335, 0.62]) {
      const [x, y, z] = station(d, t, 0.968);
      b.beam([x, y, z], [x + 0.039, 0.024, z * 0.414], 0.085, 0.129, leatherColor);
    }
    // A shield with its iron boss and rubbed rim still hanging from the rail.
    const x = -0.564,
      y = 0.773,
      z = 0.955 * d;
    b.beam([x, y, z - 0.092 * d], [x, y, z], 0.418, 0.418, iron, 12);
    b.beam([x, y, z], [x, y, z + 0.044 * d], 0.373, 0.373, trim, 12);
    b.beam([x, y, z + 0.044 * d], [x, y, z + 0.083 * d], 0.132, 0.112, brass, 8);
    b.rock(-1.123, 0.061, d * 0.701, 0.431, 0.437, 0.441, stone);
  }
  cord(
    b,
    [
      [1.273, 0.189, 0],
      [1.437, 1.061, 0],
      [1.475, 1.714, 0],
      [1.236, 2.032, 0],
      [1.312, 2.356, 0],
    ],
    0.131,
    timber,
  );
  b.beam([1.25, 2.278, 0], [1.691, 2.319, 0], 0.176, 0.104, brass);
  b.beam([1.293, 2.303, 0], [1.094, 2.636, 0], 0.117, 0.027, wood);
  b.beam([1.448, 2.278, 0], [1.672, 2.124, 0], 0.066, 0.024, gilt);
  // Split spar, salt-stained remnants of the striped mail sail.
  const sail = new Batch(),
    light = new Batch();
  b.beam([-0.244, 0.017, 0], [-0.937, 3.458, -0.101], 0.127, 0.079, timber);
  b.beam([-1.583, 2.738, -0.328], [0.578, 3.022, 0.206], 0.064, 0.055, wood);
  cord(
    b,
    [
      [1.43, 1.67, 0],
      [0.128, 2.036, -0.322],
      [-0.893, 3.294, -0.097],
    ],
    0.021,
    wool,
  );
  cord(
    b,
    [
      [-1.463, 0.151, 0],
      [-1.392, 1.862, -0.352],
      [-0.911, 3.304, -0.091],
    ],
    0.023,
    brass,
  );
  for (let i = 0; i < 6; i++) {
    const x = (i - 3) * 0.348;
    const drop = 0.568 + 0.529 * w.rand();
    const row = (u: number, h: number): Point => [u - 0.123 * h, -h + 0.133 * u, 0.25 * u + 0.26 * sin(h * 1.951)];
    const c = i % 2 ? red : wool;
    sail.quad(row(x, 0), row(x + 0.348, 0), row(x + 0.348, 0.524), row(x, 0.524), c);
    sail.tri(row(x, 0.524), row(x + 0.348, 0.524), row(x + 0.072, drop), c, 0.884);
  }
  const flag = w.place(sail, [-0.51, 2.865, -0.056]);
  for (let i = 0; i < 4; i++) b.box(-0.68 + 0.309 * i, 0.649, 0, 0.297, 0.087, 1.249, timber);
  b.beam([0.68, 1.35, 0.036], [0.68, 1.862, -0.138], 0.042, 0.032, iron);
  light.box(0.68, 1.218, 0.036, 0.298, 0.327, 0.245, gilt);
  for (const y of [1.047, 1.399]) b.box(0.68, y, 0.036, 0.344, 0.069, 0.303, iron);
  const glow = w.shine(light, 0xff8e34, [0.68, 1.216, 0.233], 1.924);
  w.cues.push((t, p, dark) => {
    flag.rotation.x = 0.116 * sin(t * 2.382) + 0.042 * sin(t * 4.14);
    glow(0.034 + ease(p, 0.225, 0.82), dark);
  });
}

function orchard(w: Workshop) {
  const { frame: b, rand } = w;
  const pear = w.region === 4;
  const fruits = pear ? 0xffdc58 : 0xfc4326;
  const canopy = new Batch(),
    harvest = new Batch();
  const leaf = w.region >= 5 ? 0x536b64 : 0x687435;
  const shade = w.region >= 5 ? 0x445852 : 0x505d34;
  const top = w.region >= 5 ? w.frost : 0xb7ae4a;
  const stem: Point = [-0.116, 1.238, 0.111];
  const fork: Point = [0.237, 2.009, 0.024];
  b.beam([0, -0.148, 0], stem, 0.317, 0.213, timber, 7);
  b.beam(stem, fork, 0.231, 0.166, timber, 7);
  for (let i = 0; i < 5; i++)
    b.beam([-0.07, 0.584, 0.04], [0.825 * sin(i * 1.257), -0.031, 0.78 * cos(i * 1.257)], 0.177, 0.046, timber);
  const apple = (batch: Batch, x: number, y: number, z: number) => {
    batch.rock(x, y, z, 0.135, 0.184, 0.134, fruits);
    batch.beam([x, y + 0.1, z], [x + 0.042, y + 0.191, z], 0.019, 0.014, timber, 4);
  };
  for (let i = 0; i < 8; i++) {
    const a = i * 2.397;
    const r = i === 7 ? 0.064 : 0.83 + 0.351 * rand();
    const h = 2.215 + i * 0.179 + 0.249 * rand();
    const x = sin(a) * r,
      z = cos(a) * r;
    const joint: Point = [x * 0.649, h - 0.667, z * 0.583];
    b.beam(i < 3 ? stem : fork, joint, 0.142, 0.108, timber);
    b.beam(joint, [x, h, z], 0.111, 0.071, wood);
    b.beam(joint, [x - 0.319, h + 0.162, z - 0.163], 0.085, 0.047, timber);
    // Each bough bears a layered mass and a distinct cluster of fruit.
    canopy.rock(x, h, z, 0.704, 0.693, 0.632, leaf, a, 1, top);
    for (let j = 0; j < 3; j++) {
      const u = a + j * 2.094;
      const fx = x + 0.473 * sin(u),
        fz = z + 0.449 * cos(u);
      canopy.rock(fx, h - 0.038, fz, 0.391, 0.4, 0.354, j === 1 ? shade : leaf, u, 1, j ? top : leaf);
      apple(canopy, fx + 0.208 * sin(u), h - 0.324, fz + 0.208 * cos(u));
      if (j === 0 && i % 2 === 0) apple(canopy, fx + 0.307 * sin(a + 0.5), h - 0.133, fz + 0.26 * cos(a + 0.5));
    }
  }
  // Low bough and a small nest to keep or graft.
  b.beam([-0.061, 1.257, 0.11], [-0.931, 1.662, 0.491], 0.119, 0.045, timber);
  b.beam([-0.538, 1.476, 0.34], [-0.634, 1.663, 0.842], 0.08, 0.044, timber);
  b.beam([-0.708, 1.551, 0.503], [-0.704, 1.72, 0.511], 0.127, 0.281, wood, 9);
  for (let i = 0; i < 3; i++)
    b.rock(-0.701 + 0.117 * sin(i * 2.1), 1.773, 0.52 + 0.105 * cos(i * 2.1), 0.072, 0.129, 0.081, wool);
  const crown = w.place(canopy);
  const bx = 0.88,
    bz = 0.918;
  loft(
    b,
    [
      [-0.031, 0.294, 0.281, wood, bx, bz],
      [0.231, 0.364, 0.341, timber, bx, bz],
      [0.274, 0.374, 0.351, wood, bx, bz],
      [0.384, 0.408, 0.389, brass, bx, bz],
      [0.433, 0.422, 0.405, leatherColor, bx, bz],
    ],
    10,
  );
  for (const d of sides) {
    cord(
      b,
      [
        [bx + d * 0.363, 0.411, bz],
        [bx + d * 0.302, 0.749, bz],
        [bx, 0.867, bz],
      ],
      0.033,
      brass,
    );
    apple(b, d * 0.697, 0.087, 1.293);
  }
  for (let j = 0; j < 5; j++) apple(harvest, 0.238 * sin(1.257 * j), 0, 0.199 * cos(j * 1.257));
  apple(harvest, 0, 0.109, 0.014);
  const picked = w.place(harvest, [bx, 0.18, bz]);
  w.cues.push((t, p, _dark, reduced) => {
    const shake = reduced ? 0 : 0.056 * sin(p * PI) * sin(t * 7.318);
    crown.rotation.z = 0.012 * sin(t * 1.72) + shake;
    crown.rotation.x = 0.017 * sin(t * 1.017);
    picked.position.y = 0.168 + 0.324 * ease(p, 0.146, 0.88);
  });
}

function bridge(w: Workshop) {
  const { frame: b, stone } = w;
  // The ford keeps the two banks and its waterline within the footprint.
  loft(
    b,
    [
      [-0.117, 1.63, 1.793, 0x374d59],
      [0.047, 1.628, 1.792, 0x4c8292],
    ],
    14,
  );
  const ripple = new Batch();
  for (let j = 0; j < 14; j++) {
    const x = (w.rand() - 0.5) * 1.613,
      z = (0.826 + 0.617 * w.rand()) * (j % 2 ? 1 : -1);
    ripple.box(x, 0.058, z, 0.116 + 0.286 * w.rand(), 0.004, 0.03, 0x90b7bc);
  }
  const water = w.place(ripple);
  // Four bolted wire shoes on each side. Rail and braces follow the crown.
  const y = (x: number) => 0.854 - 0.128 * x * x;
  for (const d of sides) {
    for (const x of [-1.573, -0.706, 0.706, 1.573]) {
      const z = d * 0.648;
      b.beam([x, -0.186, z], [x, y(x) + 0.77, z], 0.107, 0.071, timber);
      b.beam([x, y(x) + 0.618, z], [x, y(x) + 0.775, z], 0.119, 0.108, iron);
      b.beam([x, y(x) + 0.77, z], [x, y(x) + 0.837, z], 0.116, 0.083, brass);
      b.rock(x, 0.061, z, 0.314, 0.369, 0.316, stone);
    }
    for (const s of sides) {
      b.beam([s * 1.791, 0.366, d * 0.524], [s * 0.03, 0.764, d * 0.524], 0.084, 0.105, timber);
      b.beam([s * 1.59, 0.041, d * 0.586], [s * 0.628, 0.734, d * 0.586], 0.071, 0.075, wood);
      b.beam([s * 1.595, 1.241, d * 0.643], [s * 0.72, 1.46, d * 0.643], 0.042, 0.042, wool);
      b.rock(d * 1.634, 0.092, s * 0.17, 0.397, 0.376, 0.331, stone);
    }
    cord(
      b,
      [
        [-0.71, 1.461, 0.648 * d],
        [0, 1.336, 0.648 * d],
        [0.71, 1.461, 0.648 * d],
      ],
      0.033,
      brass,
    );
  }
  if (w.region === 2) {
    const caps = new Batch();
    for (const d of sides) {
      for (let i = 0; i < 4; i++) {
        const x = d * (0.84 + 0.113 * i),
          z = 0.811 + 0.162 * (i % 2);
        const h = 0.173 + (0.493 - 0.118 * i) * w.rand();
        b.beam([x, 0.041, z], [x, h, z], 0.034, 0.028, wool);
        caps.beam([x, h, z], [x, h + 0.102, z], 0.136, 0.044, w.magic, 7);
      }
    }
    const glow = w.shine(caps, w.magic, [0, 0.283, 1.143], 1.81);
    w.cues.push((_t, p, dark) => glow(0.11 + ease(p, 0.143, 0.898), dark));
  }
  const repairs: T.Mesh[] = [];
  for (let j = -6; j <= 6; j++) {
    const x = j * 0.267;
    if (Math.abs(j) > 1) b.box(x, y(x), 0, 0.253, 0.093, 1.481, j % 2 === 0 ? wood : timber);
    else {
      const plank = new Batch();
      plank.box(0, 0, -0.733, 0.252, 0.092, 1.486, wood);
      for (const d of sides) plank.box(0, 0.05, -0.738 + 0.579 * d, 0.069, 0.019, 0.063, iron);
      repairs.push(w.place(plank, [x, y(x), 0.733]));
    }
  }
  w.cues.push((t, p) => {
    water.position.z = 0.084 * sin(t * 1.436);
    water.scale.x = 0.971 + 0.09 * sin(t * 1.342);
    for (let j = 0; j < repairs.length; j++) {
      const mend = ease(p, 0.051 + 0.252 * j, 0.346 + 0.26 * j);
      const board = repairs[j];
      board.rotation.x = -0.551 * (1 - mend);
      board.rotation.y = (j - 1) * 0.139 * (1 - mend);
      board.visible = j !== 1 || mend > 0.018;
    }
  });
}
