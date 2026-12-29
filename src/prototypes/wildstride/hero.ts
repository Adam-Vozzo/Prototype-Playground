import * as T from 'three';
import { fieldSteps, type Print, type Surface } from './field-feet.ts';
import { fieldAction, type FieldAction } from './field-actions.ts';
import { fieldHands } from './field-hands.ts';
import { makeLine } from './climbing-line.ts';
import { footropeRail } from './footrope.ts';
import { bootPose, rangerStep, type TrailGround } from './gait.ts';
import { Batch, type Point } from './mesh.ts';
import type { Activity } from './pinewatch';

export type FieldWork = 'chop' | 'mine' | 'craft' | 'gather';
type FieldPose = {
  ground?: Surface;
  line?: boolean;
  reveal?: number;
  metres?: number;
  moving?: boolean;
  kind?: string;
  place?: string;
  action?: FieldAction;
  actionProgress?: number;
  reduced?: boolean;
};
type HeroActivity = Activity | FieldWork | 'sew' | null;
export const workContact = 0.55;

const { sin, cos, PI } = Math;
const iron = 0x64636c,
  edge = 0xb7b3a2,
  brass = 0xe4ab57,
  soot = 0x282328;
const hide = 0x683c30,
  boot = 0x3d2928,
  oak = 0xa96942,
  wool = 0xba4229,
  fold = 0x79282a,
  flax = 0xffd788;
const mix = T.MathUtils.lerp;
const smooth = T.MathUtils.smoothstep;

function noise(seed: number) {
  return () => ((seed = Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}

// A small, tileable, nearest-sampled grain. Facets are projected onto their
// dominant plane in bind space, so the grain stays attached during motion.
export function weathering() {
  const rand = noise(6382),
    pixels = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < pixels.length; i += 4) {
    const shade = rand() < 0.025 ? 161 : 207 + Math.floor(rand() * 6) * 8;
    pixels.set([shade, shade, shade, 255], i);
  }
  const map = new T.DataTexture(pixels, 64, 64);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.NearestFilter;
  map.minFilter = T.NearestMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

export function projectGrain(geometry: T.BufferGeometry, scale = 1.45) {
  const p = geometry.getAttribute('position'),
    n = geometry.getAttribute('normal');
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    // Triangle soup can have smoothed normals. Pick one projection for
    // the entire triangle so the cloth weave cannot stretch at a seam.
    const j = geometry.index ? i : i - (i % 3);
    const x = Math.abs(n.getX(j)),
      y = Math.abs(n.getY(j)),
      z = Math.abs(n.getZ(j));
    uv[2 * i] = (x > y && x > z ? p.getZ(i) : p.getX(i)) * scale;
    uv[2 * i + 1] = (y > x && y > z ? p.getZ(i) : p.getY(i)) * scale;
  }
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
}

type Ring = [y: number, radius: number, depth: number, z?: number, x?: number];

class Piece extends Batch {
  constructor() {
    super(true);
  }

  // Cross-sections run from bottom to top. Offset their centres to shape
  // the heel, knuckles and bend of each joint.
  form(color: number, rings: Ring[], sides = 12) {
    const loops = rings.map(([y, w, d, z = 0, x = 0]) =>
      Array.from({ length: sides }, (_, i): Point => {
        const a = ((i + 0.5) * 2 * PI) / sides;
        return [x + w * sin(a), y, z + d * cos(a)];
      }),
    );
    this.cap(loops[0], color, false, 0.72);
    for (let i = 1; i < loops.length; i++) this.join(loops[i - 1], loops[i], color, 0.98);
    this.cap(loops.at(-1)!, color, true);
  }
  band(color: number, y: number, w: number, d: number, h: number, z = 0) {
    this.form(color, [
      [y, w, d, z],
      [y + h, w, d, z],
    ]);
  }
  mount(parent: T.Object3D, origin: Point, map: T.Texture) {
    const mesh = this.finish();
    // The key light moves around the valley. Keep it out of the albedo.
    projectGrain(mesh.geometry, 0.52);
    mesh.material.map = map;
    mesh.receiveShadow = false;
    mesh.position.set(...origin);
    parent.add(mesh);
    return mesh;
  }
}

function ranger(map: T.Texture, torso: T.Mesh) {
  const g = new Piece(),
    amber = new Piece();
  // Sew the cowl around the face, from its loose peak down to a rolled
  // front seam. The top leans over the eyes and the jaw sits in shadow.
  const cowl = (z: number, y: number, w: number, h: number, tilt = 0) =>
    Array.from({ length: 14 }, (_, i): Point => {
      const a = (i * 2 * PI) / 14;
      return [w * sin(a) * (1 - 0.14 * cos(a)), y + h * cos(a), z - tilt * cos(a)];
    });
  const peak = cowl(0.325, 0.223, 0.026, 0.041);
  const back = cowl(0.129, 0.186, 0.239, 0.224, -0.07);
  const top = cowl(-0.061, 0.19, 0.298, 0.277);
  const brim = cowl(-0.249, 0.166, 0.258, 0.237, 0.074);
  const seam = cowl(-0.26, 0.162, 0.24, 0.216, 0.074);
  const rim = cowl(-0.266, 0.162, 0.216, 0.191, 0.074);
  const lining = cowl(-0.199, 0.156, 0.201, 0.181, 0.049);
  // A folded seam over the crown, finished with three herringbone tacks.
  g.beam(top[0], back[0], 0.009, 0.013, 0x9f3927, 4);
  g.beam(back[0], peak[0], 0.013, 0.011, 0x9f3927, 4);
  function stitch(x: number, t: number): Point {
    const a = Math.abs(x) / mix(back[1][0], peak[1][0], t);
    const axis = (k: number) => mix(mix(back[0][k], peak[0][k], t), mix(back[1][k], peak[1][k], t), a);
    return [x, axis(1) + 0.01, axis(2) + 0.01];
  }
  for (let i = 0; i < 3; i++) {
    const t = 0.025 + i * 0.236;
    const s = i % 2 ? -1 : 1;
    const center = stitch(0, t + 0.118);
    g.beam(stitch(-0.048 * s, t), center, 0.014, 0.016, flax, 4);
    g.beam(center, stitch(0.048 * s, t + 0.236), 0.016, 0.014, flax, 4);
  }
  g.cap(peak, fold, false);
  g.join(peak, back, 0x9a3429);
  g.join(back, top, wool);
  g.join(top, brim, 0xc54b2d);
  g.join(brim, seam, 0xe56236);
  g.join(seam, rim, 0xe69b52);
  g.join(rim, lining, fold);
  g.cap(lining, 0x2b1d21, true);
  g.form(0x593329, [
    [-0.045, 0.055, 0.04, -0.233],
    [0.054, 0.155, 0.072, -0.193],
    [0.154, 0.174, 0.053, -0.181],
  ]);
  // Copper bridge, tapered beard and a warm pair of eyes in the cowl.
  g.form(0xd89663, [
    [0.11, 0.031, 0.016, -0.263],
    [0.133, 0.043, 0.039, -0.26],
    [0.192, 0.019, 0.017, -0.236],
  ]);
  for (const s of [-1, 1]) {
    g.beam([s * 0.056, 0.075, -0.232], [s * 0.03, -0.045, -0.228], 0.036, 0.012, 0x6a3c2c);
  }
  for (const s of [-1, 1]) {
    g.beam([s * 0.014, 0.108, -0.259], [s * 0.116, 0.069, -0.241], 0.037, 0.015, 0x955339, 5);
    amber.beam([s * 0.088, -0.019, 0], [s * 0.088, 0.019, 0], 0.018, 0.022, 0xffebb1, 8);
    g.beam([s * 0.045, 0.243, -0.217], [s * 0.126, 0.23, -0.225], 0.013, 0.009, 0x985737);
    g.beam([s * 0.133, 0.107, -0.22], [s * 0.1, 0.016, -0.215], 0.031, 0.008, 0x6b3929);
  }
  const head = g.mount(torso, [0, 0.643, -0.056], map);
  const crown = new Piece();
  // The hood tapers to a point at the stitched back and projects beyond
  // the brow at the front. Wrap an open band over both of those ridges.
  const outline: Point[] = [
    [0, 0.293, 0.336],
    [0.139, 0.28, 0.244],
    [0.227, 0.27, 0.142],
    [0.274, 0.266, 0.033],
    [0.291, 0.266, -0.061],
    [0.276, 0.27, -0.17],
    [0.23, 0.276, -0.263],
    [0.14, 0.301, -0.325],
    [0, 0.316, -0.353],
  ];
  for (let i = 7; i > 0; i--) {
    const [x, y, z] = outline[i];
    outline.push([-x, y, z]);
  }
  const rimLoop = (height: number, scale: number) =>
    outline.map(([x, y, z]): Point => [x * scale, y + height, z * scale]);
  const lower = rimLoop(0, 1),
    upper = rimLoop(0.048, 0.976);
  const inner = rimLoop(0.048, 0.858),
    seat = rimLoop(0, 0.888);
  crown.join(lower, upper, brass);
  crown.join(upper, inner, flax);
  crown.join(inner, seat, 0x956125);
  crown.join(seat, lower, 0xb97733);
  for (let i = 0; i < upper.length; i += 2) {
    const [x, y, z] = upper[i];
    crown.beam([x, y - 0.009, z], [x * 0.963, y + (i === 8 ? 0.105 : 0.079), z * 0.963], 0.041, 0.004, flax, 4);
  }
  crown.beam([0, 0.34, -0.322], [0, 0.34, -0.365], 0.057, 0.046, flax, 4);
  crown.beam([0, 0.34, -0.365], [0, 0.34, -0.376], 0.034, 0.022, 0x447177, 4);
  const eyes = amber.mount(head, [0, 0.199, -0.227], map);
  eyes.name = 'Ranger eyes';
  return { head, eyes, circlet: crown.mount(head, [0, 0, 0], map) };
}

function jerkin() {
  const g = new Piece();
  g.form(0x42393a, [
    [-0.144, 0.3, 0.203],
    [0.041, 0.249, 0.174],
    [0.211, 0.227, 0.178],
    [0.443, 0.298, 0.21, -0.022],
    [0.611, 0.26, 0.173],
    [0.706, 0.144, 0.137],
  ]);
  g.band(boot, 0.064, 0.266, 0.195, 0.101);
  g.band(oak, 0.153, 0.262, 0.194, 0.019);
  g.box(0, 0.117, -0.192, 0.119, 0.089, 0.025, brass);
  g.box(0, 0.117, -0.21, 0.066, 0.045, 0.012, boot);
  g.box(0.215, 0.066, -0.107, 0.142, 0.154, 0.159, hide);
  g.box(0.215, 0.111, -0.112, 0.156, 0.061, 0.176, oak);
  for (const s of [-1, 1]) {
    g.beam([s * 0.124, 0.139, -0.149], [s * 0.171, 0.535, -0.21], 0.046, 0.056, oak, 5);
    g.box(s * 0.134, 0.273, -0.2, 0.081, 0.041, 0.039, brass);
  }
  g.form(fold, [
    [0.372, 0.419, 0.263],
    [0.501, 0.395, 0.244],
    [0.614, 0.249, 0.209],
  ]);
  g.form(wool, [
    [0.431, 0.422, 0.269],
    [0.544, 0.394, 0.254],
    [0.646, 0.249, 0.212],
  ]);
  g.form(0xde5431, [
    [0.509, 0.327, 0.279, -0.017],
    [0.601, 0.35, 0.298, -0.017],
    [0.693, 0.279, 0.268, -0.017],
  ]);
  g.beam([0.123, 0.489, -0.213], [0.123, 0.489, -0.304], 0.087, 0.052, brass, 6);
  return g;
}

function winterCoat(torso: T.Mesh, arms: ReturnType<typeof arm>[], map: T.Texture) {
  const lambswool = 0xf2ddba,
    shadow = 0xae8461,
    blue = 0x364958;
  const fleece = new Piece();
  // The collar swells over the shoulder seams, leaving the chin and rear
  // bedroll clear. Individual locks hang lower than the woven binding.
  fleece.form(blue, [
    [-0.21, 0.346, 0.228],
    [-0.044, 0.319, 0.205],
    [0.064, 0.258, 0.193],
  ]);
  fleece.band(0xe1c49b, -0.211, 0.349, 0.232, 0.047);
  fleece.form(
    shadow,
    [
      [0.362, 0.438, 0.277],
      [0.519, 0.465, 0.31],
      [0.681, 0.308, 0.26],
    ],
    12,
  );
  for (let i = 0; i < 18; i++) {
    const angle = (2 * PI * i) / 18,
      x = sin(angle),
      z = cos(angle);
    if (z > 0.76) continue;
    fleece.rock(
      0.394 * x,
      0.536 + 0.018 * sin(i * 2.3),
      0.265 * z,
      0.104,
      0.179,
      0.096,
      i % 3 ? 0xdabf9b : 0xb59a78,
      angle,
      1,
      lambswool,
    );
    fleece.beam(
      [0.41 * x, 0.531, 0.28 * z],
      [0.438 * x, 0.317 + 0.053 * cos(4 * i), 0.302 * z],
      0.084,
      0.012,
      i % 2 ? 0xceaf88 : 0xe6c9a3,
      5,
    );
  }
  fleece.beam([0, 0.489, -0.316], [0, 0.489, -0.413], 0.084, 0.072, brass, 8);
  fleece.beam([0, 0.489, -0.41], [0, 0.489, -0.443], 0.05, 0.029, 0x447177, 6);
  const collar = fleece.mount(torso, [0, 0, 0], map);
  collar.name = 'Fur coat';
  const sleeves = arms.map(({ shoulder }) => {
    const cuff = new Piece();
    cuff.form(blue, [
      [-0.26, 0.092, 0.107],
      [-0.161, 0.145, 0.162],
      [-0.003, 0.149, 0.161],
    ]);
    cuff.band(lambswool, -0.252, 0.125, 0.14, 0.074);
    return cuff.mount(shoulder, [0, 0, 0], map);
  });
  return (worn: boolean) => {
    collar.visible = worn;
    sleeves.forEach((sleeve) => (sleeve.visible = worn));
  };
}

function leg(side: number, hips: T.Group, map: T.Texture) {
  const thigh = new Piece();
  // Round the trousers around the actual knee pivot. Both the boot and
  // trousers keep overlapping the fold when the ranger squats to forage.
  thigh.form(0x393435, [
    [-0.49, 0.025, 0.028, -0.008],
    [-0.471, 0.058, 0.063, -0.008],
    [-0.436, 0.081, 0.087, -0.007],
    [-0.392, 0.086, 0.092, -0.006],
    [-0.32, 0.091, 0.094],
    [-0.184, 0.115, 0.139],
    [0.053, 0.117, 0.137],
  ]);
  thigh.band(0x734534, -0.337, 0.096, 0.114, 0.03);
  const hip = thigh.mount(hips, [side * 0.119, 0, 0], map);
  const calf = new Piece();
  calf.form(boot, [
    [-0.395, 0.063, 0.071],
    [-0.298, 0.074, 0.088, 0.008],
    [-0.157, 0.096, 0.102, 0.017],
    [-0.069, 0.092, 0.096],
    [0.002, 0.074, 0.079, -0.006],
    [0.044, 0.05, 0.054, -0.006],
  ]);
  calf.band(0xaf8660, -0.125, 0.105, 0.121, 0.063);
  calf.band(0x916647, -0.27, 0.084, 0.099, 0.027, 0.009);
  calf.band(hide, -0.328, 0.079, 0.088, 0.035);
  const knee = calf.mount(hip, [0, -0.404, 0], map);
  const foot = new Piece();
  foot.form(soot, [
    [-0.113, 0.084, 0.161, -0.068],
    [-0.086, 0.091, 0.167, -0.068],
  ]);
  foot.form(0x613b28, [
    [-0.09, 0.092, 0.166, -0.069],
    [-0.043, 0.086, 0.157, -0.069],
    [0.016, 0.075, 0.084],
    [0.068, 0.066, 0.07],
  ]);
  const ankle = foot.mount(knee, [0, -0.381, 0], map);
  for (const part of [hip, knee, ankle]) part.geometry.scale(1.08, 1, 1.08);
  // Ochre waxed leggings overlap the boot tops. The buckle sits on the
  // outside of the knee so the two legs don't strike it during the stride.
  const gaiter = new Piece();
  gaiter.form(0xb8782a, [
    [-0.362, 0.094, 0.108, 0.004],
    [-0.247, 0.111, 0.126, 0.012],
    [-0.105, 0.133, 0.146, 0.014],
  ]);
  gaiter.band(0x70482b, -0.324, 0.109, 0.12, 0.041, 0.006);
  gaiter.band(0xe7ab48, -0.146, 0.14, 0.157, 0.061, 0.01);
  gaiter.box(0.127 * side, -0.153, 0, 0.031, 0.056, 0.088, brass);
  const waxed = gaiter.mount(knee, [0, 0, 0], map);
  waxed.name = 'Waxed gaiter';
  return { side, hip, knee, ankle, waxed };
}

function arm(side: number, torso: T.Mesh, map: T.Texture) {
  const sleeve = new Piece();
  sleeve.form(0x433e41, [
    [-0.375, 0.021, 0.026],
    [-0.351, 0.055, 0.057],
    [-0.315, 0.074, 0.077],
    [-0.233, 0.084, 0.092],
    [-0.103, 0.101, 0.111],
    [0.025, 0.095, 0.102],
  ]);
  sleeve.form(wool, [
    [-0.127, 0.129, 0.146],
    [-0.037, 0.136, 0.143],
    [0.031, 0.084, 0.109],
  ]);
  sleeve.band(fold, -0.16, 0.132, 0.151, 0.037);
  sleeve.band(brass, -0.141, 0.134, 0.154, 0.019);
  const shoulder = sleeve.mount(torso, [side * 0.259, 0.523, 0], map);
  shoulder.geometry.scale(1.06, 1, 1.06);
  const forearm = new Piece();
  forearm.form(0x493c39, [
    [-0.296, 0.048, 0.052],
    [-0.113, 0.084, 0.087],
    [-0.033, 0.074, 0.077],
    [0.015, 0.062, 0.065],
    [0.045, 0.04, 0.042],
  ]);
  forearm.form(0x9a6042, [
    [-0.251, 0.067, 0.067],
    [-0.088, 0.091, 0.094],
  ]);
  forearm.band(iron, -0.259, 0.069, 0.073, 0.034);
  forearm.band(boot, -0.125, 0.093, 0.095, 0.043);
  forearm.form(0x573322, [
    [-0.398, 0.033, 0.038, -0.018, -side * 0.012],
    [-0.382, 0.058, 0.062, -0.017, -side * 0.008],
    [-0.346, 0.069, 0.08, -0.012],
    [-0.306, 0.064, 0.07, -0.006],
    [-0.27, 0.052, 0.056],
  ]);
  forearm.form(
    0x885033,
    [
      [-0.367, 0.014, 0.019, -0.068, -side * 0.05],
      [-0.348, 0.031, 0.037, -0.062, -side * 0.05],
      [-0.319, 0.039, 0.04, -0.043, -side * 0.047],
      [-0.284, 0.023, 0.024, -0.032, -side * 0.035],
    ],
    8,
  );
  return { side, shoulder, elbow: forearm.mount(shoulder, [0, -0.302, 0], map) };
}

function equipment(arms: ReturnType<typeof arm>[], map: T.Texture) {
  const axe = new Piece();
  axe.band(oak, -0.257, 0.028, 0.029, 0.855);
  axe.band(boot, -0.222, 0.029, 0.031, 0.34);
  axe.band(brass, -0.249, 0.031, 0.032, 0.032);
  axe.band(iron, 0.419, 0.039, 0.041, 0.158);
  axe.box(-0.031, 0.523, 0, 0.137, 0.113, 0.078, iron);
  // A wedge ground down to a thin convex edge.
  const metal = new Piece();
  const blade: [number, number, number][] = [
    [0.017, 0.465, 0.035],
    [0.11, 0.434, 0.024],
    [0.171, 0.311, 0.017],
    [0.246, 0.423, 0.012],
    [0.271, 0.531, 0.012],
    [0.235, 0.681, 0.012],
    [0.097, 0.59, 0.026],
    [0.017, 0.58, 0.037],
  ];
  for (const s of [-1, 1]) {
    for (let i = 0; i < blade.length; i++) {
      const [x, y, d] = blade[i],
        [u, v, e] = blade[(i + 1) % blade.length];
      metal.tri([0.138, 0.53, s * 0.039], [x, y, d * s], [u, v, e * s], i % 2 ? 0x9b9da1 : 0x808890);
      metal.quad([x, y, d * s], [u, v, e * s], [u, v, 0], [x, y, 0], i >= 2 && i < 5 ? edge : iron);
      if (i >= 2 && i < 5)
        metal.quad([x, y, d * s], [u, v, e * s], [u - 0.035, v, s * 0.031], [x - 0.035, y, s * 0.031], 0xd4d5cf);
    }
  }
  const handle = axe.mount(arms[1].elbow, [0, -0.338, -0.012], map);
  const bit = metal.mount(handle, [0, 0, 0], map);
  bit.name = 'Axe blade';
  const spike = new Piece();
  for (const side of [-1, 1]) {
    spike.beam([0, 0.53, 0], [side * 0.24, 0.51, 0], 0.081, 0.064, 0x898b91);
    spike.beam([side * 0.24, 0.51, 0], [side * 0.41, 0.36, 0], 0.068, 0.012, 0xc1c3c4);
  }
  const pick = spike.mount(handle, [0, 0, 0], map);
  pick.name = 'Pick head';
  const wrap = new Piece();
  wrap.band(brass, 0.371, 0.038, 0.039, 0.051);
  wrap.band(0xdcbd8d, 0.134, 0.032, 0.032, 0.236);
  wrap.beam([-0.073, 0.545, 0], [-0.131, 0.664, 0], 0.033, 0.002, 0xd3bf96);
  const binding = wrap.mount(handle, [0, 0, 0], map);
  const disc = new Piece();
  disc.form(
    iron,
    [
      [-0.022, 0.329, 0.329],
      [0.03, 0.329, 0.329],
    ],
    12,
  );
  disc.form(
    0x75442b,
    [
      [0.03, 0.303, 0.303],
      [0.047, 0.303, 0.303],
    ],
    12,
  );
  for (const s of [-1, 1]) {
    for (const x of [0.071, 0.207]) disc.box(x * s, 0.048, 0, 0.01, 0.005, x > 0.1 ? 0.431 : 0.56, boot);
  }
  disc.form(iron, [
    [0.045, 0.119, 0.119],
    [0.097, 0.091, 0.091],
    [0.121, 0.046, 0.046],
  ]);
  for (let i = 0; i < 12; i++) {
    const x = 0.288 * sin((i * PI) / 6),
      z = 0.288 * cos((i * PI) / 6);
    disc.beam([x, 0.047, z], [x, 0.057, z], 0.011, 0.009, brass, 5);
  }
  const shield = disc.mount(arms[0].elbow, [-0.064, -0.236, 0.014], map);
  shield.rotation.order = 'YXZ';
  return { handle, binding, bit, shield, pick };
}

// The folded cloth moves with the holding hand. Stretch a strand from its
// brass eyelet to the actual sewing hand, including the last bit of elbow flex.
function sewingKit(root: T.Group, arms: ReturnType<typeof arm>[], map: T.Texture) {
  const bundle = new Piece();
  bundle.box(0.095, 0, -0.052, 0.382, 0.146, 0.201, 0x385368);
  bundle.box(0.107, 0.064, -0.055, 0.405, 0.059, 0.211, 0x4a6e7e);
  bundle.beam([-0.089, 0.061, -0.164], [0.282, 0.061, -0.164], 0.051, 0.048, 0xe8ce9f);
  for (let j = 0; j < 4; j++) bundle.box(0.041 * j, 0.095, -0.061, 0.021, 0.016, 0.056, flax);
  const cloth = bundle.mount(arms[0].elbow, [0, -0.329, -0.043], map);
  cloth.name = 'Folded wool';
  const thread = new T.Mesh(
    new T.CylinderGeometry(0.009, 0.009, 1, 4),
    new T.MeshBasicMaterial({ color: 0xffd690 }),
  );
  root.add(thread);
  const p = new T.Vector3(),
    q = new T.Vector3(),
    axis = new T.Vector3(0, 1, 0);
  const local = new T.Quaternion();
  return (visible: boolean, unbend: T.Quaternion) => {
    thread.visible = cloth.visible = visible;
    if (!visible) return;
    cloth.quaternion
      .copy(arms[0].elbow.quaternion)
      .invert()
      .multiply(local.copy(arms[0].shoulder.quaternion).invert())
      .multiply(unbend);
    root.worldToLocal(cloth.localToWorld(p.set(0.184, 0.099, -0.058)));
    root.worldToLocal(arms[1].elbow.localToWorld(q.set(0, -0.335, -0.044)));
    thread.position.lerpVectors(p, q, 0.5);
    thread.scale.y = q.sub(p).length();
    thread.quaternion.setFromUnitVectors(axis, q.normalize());
  };
}

function campTools(root: T.Group, elbow: T.Mesh, map: T.Texture) {
  const grip = new T.Group();
  grip.position.set(0, -0.338, -0.012);
  elbow.add(grip);
  const mug = new Piece();
  mug.form(0xac5930, [
    [-0.11, 0.092, 0.092],
    [0.105, 0.123, 0.123],
  ]);
  mug.band(brass, -0.091, 0.104, 0.104, 0.019);
  mug.band(flax, 0.085, 0.133, 0.133, 0.026);
  mug.band(0x422527, 0.11, 0.108, 0.108, 0.004);
  const cup = mug.mount(grip, [-0.154, 0, 0], map);
  const steam = Array.from({ length: 3 }, () => {
    const puff = new T.Mesh(
      new T.OctahedronGeometry(0.031),
      new T.MeshBasicMaterial({
        color: 0xffffed,
        transparent: true,
        depthWrite: false,
      }),
    );
    cup.add(puff);
    return puff;
  });
  const mallet = new Piece();
  mallet.band(oak, -0.139, 0.039, 0.038, 0.63);
  mallet.box(0, 0.389, 0, 0.175, 0.16, 0.345, iron);
  for (const s of [-1, 1]) {
    mallet.box(0, 0.389, s * 0.148, 0.186, 0.178, 0.047, edge);
    mallet.box(s * 0.091, 0.389, 0, 0.015, 0.088, 0.077, brass);
  }
  const hammer = mallet.mount(grip, [0, 0, 0], map);
  hammer.name = 'Crafting hammer';
  const pole = new Piece();
  const tip: Point = [0.31, 0.197, -0.957];
  pole.beam([-0.05, -0.08, 0.211], [0.081, 0.105, -0.245], 0.04, 0.032, hide);
  pole.beam([0.074, 0.094, -0.22], [0.231, 0.211, -0.675], 0.029, 0.022, 0xd4964d);
  pole.beam([0.231, 0.211, -0.675], tip, 0.022, 0.014, flax);
  pole.beam([0.008, 0.005, -0.139], [0.107, 0.005, -0.139], 0.073, 0.076, brass);
  const rod = pole.mount(grip, [0, 0, 0], map);
  const line = new T.Mesh(new T.CylinderGeometry(0.01, 0.009, 1, 5), new T.MeshBasicMaterial({ color: 0xdfd0a6 }));
  root.add(line);
  const bait = new Piece();
  bait.band(0xff5542, 0, 0.064, 0.064, 0.083);
  bait.band(0xffedc4, -0.061, 0.06, 0.06, 0.065);
  const bobber = bait.mount(root, [0, 0, -1.85], map);
  const trout = new Piece();
  trout.form(0xbdd8e1, [
    [-0.38, 0.03, 0.021],
    [-0.21, 0.113, 0.066],
    [-0.084, 0.079, 0.057],
    [0, 0.024, 0.021],
  ]);
  trout.form(0x587989, [
    [-0.4, 0.01, 0.013],
    [-0.215, 0.06, 0.056, 0, 0.076],
    [-0.025, 0.023, 0.025],
  ]);
  trout.form(0x597887, [
    [-0.473, 0.107, 0.034],
    [-0.344, 0.024, 0.022],
  ]);
  for (const s of [-1, 1]) trout.box(-0.018, -0.097, s * 0.056, 0.03, 0.03, 0.013, soot);
  const fish = trout.mount(bobber, [0, -0.069, 0], map);
  const end = new T.Vector3(),
    axis = new T.Vector3(0, 1, 0);

  return (
    activity: HeroActivity,
    t: number,
    blend: number,
    sip: number,
    hit: number,
    reel: number,
    wrist: T.Quaternion,
  ) => {
    grip.visible = !!activity;
    if (activity) grip.quaternion.copy(wrist);
    cup.visible = activity === 'rest' && blend > 0.27;
    hammer.visible = activity === 'craft' || (activity === 'build' && blend > 0.17);
    rod.visible = line.visible = bobber.visible = activity === 'fish' && blend > 0.17;
    if (cup.visible) {
      cup.rotation.x = 0.38 * sip;
      for (let i = 0; i < steam.length; i++) {
        const phase = (t * 0.91 + i / steam.length) % 1;
        steam[i].position.set(phase * 0.122 + 0.042 * sin(phase * 7 + t), 0.145 + phase * 0.352, -phase * 0.069);
        steam[i].material.opacity = (1 - phase) * 0.61;
      }
    }
    if (hammer.visible) hammer.rotation.x = activity === 'craft' ? mix(-0.04, -1.78, hit) : mix(0.4, -1.92, hit);
    if (rod.visible) {
      rod.rotation.x = 0.065 * sin(3.1 * t) + 0.83 * reel;
      // Keep the end in the hole while the tip rocks. Pull the bobber
      // up to the tip on a bite and let the catch swing from the hook.
      root.worldToLocal(rod.localToWorld(end.set(...tip)));
      bobber.position.set(
        end.x * reel,
        mix(-0.03 + 0.014 * sin(t * 4.2), end.y - 0.46, reel),
        mix(-1.85, end.z, reel),
      );
      fish.visible = reel > 0.06;
      fish.rotation.z = 0.38 * sin(17 * t);
      line.position.lerpVectors(end, bobber.position, 0.5);
      line.scale.y = end.sub(bobber.position).length();
      line.quaternion.setFromUnitVectors(axis, end.normalize());
    }
  };
}

function backpack(torso: T.Mesh, map: T.Texture) {
  const bag = new Piece();
  // Deep gusset, flap and two webbing straps. The traveller carries his
  // rolled wool blanket high enough to read over the leather in silhouette.
  function panel(colour: number, z: number, bottom: number, top: number, w: number, depth: number) {
    const edge = Math.min(0.035, (top - bottom) * 0.2);
    const rim = (y: number, shrink: number) =>
      Array.from({ length: 16 }, (_, i): Point => {
        const angle = (i * PI) / 8;
        const corner = (v: number) => Math.sign(v) * Math.abs(v) ** 0.43;
        return [(w - shrink) * corner(sin(angle)), y, z + (depth - shrink) * corner(cos(angle))];
      });
    const a = rim(bottom, edge),
      b = rim(bottom + edge, 0),
      c = rim(top - edge, 0),
      d = rim(top, edge);
    bag.cap(a, colour, false, 0.65);
    bag.join(a, b, colour, 0.72);
    bag.join(b, c, colour);
    bag.join(c, d, colour, 1.1);
    bag.cap(d, colour, true);
  }
  // Padded back and shoulder leathers stay tucked beneath the mantle,
  // even at the high point of the pack's bounce.
  panel(0x4c3029, -0.165, -0.174, 0.211, 0.203, 0.072);
  for (const s of [-1, 1]) {
    bag.beam([s * 0.159, 0.17, -0.095], [s * 0.168, 0.253, -0.238], 0.049, 0.047, hide, 8);
  }
  panel(boot, 0, -0.219, 0.215, 0.25, 0.152);
  panel(0x935037, 0.035, -0.18, 0.189, 0.249, 0.14);
  panel(0x552d22, 0.022, 0.007, 0.136, 0.26, 0.171);
  panel(0xb67041, 0.022, 0.033, 0.202, 0.267, 0.175);
  bag.box(0, 0.043, 0.199, 0.108, 0.142, 0.019, hide);
  bag.beam([0, 0.046, 0.201], [0, 0.046, 0.219], 0.052, 0.047, brass, 6);
  bag.beam([0, 0.046, 0.218], [0, 0.046, 0.224], 0.027, 0.021, 0xffd98b, 4);
  bag.beam([-0.342, 0.298, 0], [0.342, 0.298, 0], 0.123, 0.123, 0xb4a181, 12);
  for (const s of [-1, 1]) {
    bag.box(s * 0.154, 0, 0.178, 0.059, 0.411, 0.046, boot);
    bag.box(s * 0.154, -0.044, 0.202, 0.084, 0.073, 0.022, brass);
    bag.box(s * 0.154, -0.044, 0.217, 0.048, 0.034, 0.011, boot);
    bag.beam([s * 0.128, 0.298, 0], [s * 0.19, 0.298, 0], 0.131, 0.131, boot, 12);
    for (const y of [-0.139, 0.132]) bag.beam([s * 0.154, y, 0.194], [s * 0.154, y, 0.211], 0.014, 0.009, brass);
    bag.beam([s * 0.338, 0.298, 0], [s * 0.348, 0.298, 0], 0.07, 0.066, 0x6e5746, 8);
    bag.beam([s * 0.343, 0.298, 0], [s * 0.35, 0.298, 0], 0.031, 0.033, 0xceb995, 6);
  }
  bag.beam([-0.155, 0.117, 0.186], [-0.271, 0.117, 0.221], 0.019, 0.02, brass);
  const pack = bag.mount(torso, [0, 0.267, 0.35], map);
  // The shoulder pin spans the gap between strap and climbing hook.
  const clip = new Piece();
  clip.beam([0.052, 0.201, 0.124], [0.052, 0.201, 0.31], 0.019, 0.022, 0xb37239, 8);
  clip.beam([0.052, 0.201, 0.299], [0.052, 0.201, 0.33], 0.035, 0.029, brass, 8);
  const pin = clip.mount(pack, [0, 0, 0], map);

  const ironwork = new Piece();
  for (const d of [-1, 1]) {
    const z = d === 1 ? 0.299 : 0.251;
    const head: Point = [d * 0.224, 0.233, z];
    ironwork.beam([-d * 0.208, -0.225, z], head, 0.027, 0.025, 0x845330);
    ironwork.beam([-d * 0.217, -0.235, z], [-d * 0.118, -0.13, z], 0.034, 0.032, 0x313844);
    ironwork.beam([d * 0.156, 0.287, z], [d * 0.342, 0.172, z], 0.043, 0.046, 0x8199a8);
    ironwork.beam([d * 0.342, 0.172, z], [d * 0.356, 0.041, z], 0.047, 0.006, 0xd6e3e5);
    ironwork.beam([d * 0.098, 0.095, z - 0.046], [d * 0.098, 0.095, z + 0.034], 0.052, 0.038, 0xb6884a);
  }
  const climbing = ironwork.mount(pack, [0, 0, 0], map);
  climbing.name = 'Climbing picks';

  const billets = [-1, 1, 0].map((s) => {
    const log = new Piece();
    const length = s === 1 ? 0.26 : s === -1 ? 0.325 : 0.408;
    log.band(0x74442f, -0.188, 0.074, 0.074, length + 0.188);
    log.band(0xf6ba78, length, 0.057, 0.057, 0.009);
    log.band(boot, -0.111, 0.08, 0.08, 0.044);
    log.band(boot, 0.083, 0.08, 0.08, 0.044);
    const piece = log.mount(pack, [s ? 0.292 : 0.37, 0, 0.041 + s * 0.065], map);
    piece.rotation.z = -0.159;
    piece.rotation.x = 0.23 + s * 0.17;
    return piece;
  });

  const cage = new Piece();
  cage.beam([0, 0, 0], [0, -0.084, 0], 0.019, 0.019, brass);
  cage.form(
    boot,
    [
      [-0.126, 0.111, 0.111],
      [-0.092, 0.116, 0.116],
      [-0.062, 0.046, 0.046],
    ],
    6,
  );
  cage.band(brass, -0.31, 0.116, 0.116, 0.046);
  cage.band(boot, -0.33, 0.098, 0.098, 0.032);
  for (const s of [-1, 1]) cage.box(s * 0.096, -0.196, 0, 0.019, 0.167, 0.052, boot);
  const hanger = cage.mount(pack, [-0.262, 0.112, 0.221], map);
  const glass = new Piece();
  glass.band(0xffb639, -0.087, 0.092, 0.092, 0.17);
  glass.band(0xffed94, -0.052, 0.094, 0.094, 0.105);
  const lantern = glass.finish(true);
  lantern.position.y = -0.196;
  hanger.add(lantern);

  function carry(fullness: number, gait: number, turn: number, time: number) {
    for (let i = 0; i < billets.length; i++) billets[i].visible = fullness * billets.length > i;
    hanger.rotation.x = -0.02 + 0.206 * gait + 0.045 * sin(2.7 * time);
    hanger.rotation.z = -0.318 - 0.115 * gait - 0.21 * turn;
    lantern.material.color.setScalar(1 + 0.076 * sin(13 * time));
  }
  return { lantern, carry, climbing, pack, pin };
}

function mantle(torso: T.Mesh) {
  // Draw the stitching and stepped border directly into a 27 × 33 pixel weave.
  const canvas = document.createElement('canvas');
  canvas.width = 27;
  canvas.height = 33;
  const c = canvas.getContext('2d')!,
    rand = noise(102);
  for (let y = 0; y < 33; y++) {
    for (let x = 0; x < 27; x++) {
      const light = Math.min(1, 0.47 + y * 0.024) + 0.079 * cos(0.82 * x) + rand() * 0.14;
      c.fillStyle = `rgb(${160 * light}, ${47 * light}, ${37 * light})`;
      c.fillRect(x, y, 1, 1);
    }
  }
  c.fillStyle = '#742326';
  c.fillRect(0, 31, 27, 2);
  c.fillStyle = '#c48043';
  for (const x of [1, 25]) c.fillRect(x, 0, 1, 30);
  c.fillRect(1, 29, 25, 1);
  c.fillStyle = '#e4b26b';
  for (let i = 0; i < 13; i++) {
    const dy = Math.abs((i % 6) - 3);
    c.fillRect(13 + i, 29 - dy, 1, 1);
    c.fillRect(13 - i, 29 - dy, 1, 1);
  }
  // Hearth rune with a narrow dark border for contrast in the snow.
  c.fillStyle = '#902929';
  c.fillRect(9, 19, 9, 11);
  c.fillStyle = '#eac074';
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 3; i++) {
      c.fillRect(12 + s * i, 19 + i, 3, 1);
      c.fillRect(12 + s * i, 25 - i, 3, 1);
      c.fillRect(12 + s * i, 29 - i, 3, 1);
    }
  }
  c.fillRect(13, 22, 1, 7);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.magFilter = map.minFilter = T.NearestFilter;
  const cloth = new T.Mesh(
    new T.PlaneGeometry(1, 1, 12, 8),
    new T.MeshLambertMaterial({ map, side: T.DoubleSide }),
  );
  torso.add(cloth);
  const geo = cloth.geometry,
    uv = geo.getAttribute('uv');
  const p = geo.getAttribute('position') as T.BufferAttribute;
  p.setUsage(T.DynamicDrawUsage);
  const wear = Array.from({ length: 13 }, (_, i) => rand() * 0.03 + (i % 5 === 0 ? 0.024 : 0));
  return (
    time: number,
    run: number,
    lift: number,
    turn: number,
    upgraded: boolean,
    tuck: number,
    fur: boolean,
    step = 0,
  ) => {
    cloth.material.color.setHex(fur ? 0x9271a4 : upgraded ? 0xffd794 : 0xffffff);
    cloth.material.emissive.setHex(fur ? 0x080d15 : upgraded ? 0x290d01 : 0x0b0301);
    const breeze = (0.063 * sin(3.14 * time) - 0.197 * turn - 0.067 - 0.145 * run) * (1 - tuck);
    // Gravity still pulls the free edge down as the ranger stoops.
    const sag = Math.max(0, -torso.rotation.x - 0.23) * 0.88;
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i) * 2 - 1,
        v = 1 - uv.getY(i);
      const wave = sin(5.8 * time - 5 * v + 2 * u);
      const knee = Math.max(0, u * step);
      const flow = mix(0.36 + 0.325 * run + 0.13 * knee + lift + 0.089 * wave - sag, 0.085, tuck);
      // The pack holds the upper half still. Only the lower folds catch the wind.
      const pinned = Math.min(0.49, v);
      const free = Math.max(0, v - pinned) * (1 - 0.12 * u * u - 0.28 * tuck) - (v === 1 ? wear[i % 13] : 0);
      const x = u * (0.292 + v * (0.139 - 0.145 * tuck)) + free * 2 * breeze;
      const y = 0.537 - pinned - free * cos(flow) + free * 0.054 * wave;
      const z = 0.191 + pinned * 0.105 + free * sin(flow) + (0.018 + free * 0.057) * cos(u * PI * 3.7 + wave);
      p.setXYZ(i, x, y, z);
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  };
}

// The shaft runs up local Y and the edge sticks out along X. Specifying both
// axes keeps the blade aligned to the trunk and the pick point facing down.
function toolFrame(shaft: Point, edge: Point) {
  const y = new T.Vector3(...shaft).normalize();
  const z = new T.Vector3(...edge).cross(y).normalize();
  const x = new T.Vector3().crossVectors(y, z);
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z));
}
const axeBack = toolFrame([0.57, 0.808, 0.13], [-0.11, -0.08, -1]);
const axeIn = toolFrame([-0.07, 0.04, -1], [-1, -0.48, 0]);
const pickBack = toolFrame([0.23, 0.84, 0.42], [0, 0, -1]);
const pickIn = toolFrame([-0.32, 0.032, -1], [0, -1, 0]);

export function makeHero() {
  const root = new T.Group(),
    hips = new T.Group(),
    map = weathering();
  root.add(hips);
  const torso = jerkin().mount(hips, [0, 0, 0], map);
  const { head, eyes, circlet } = ranger(map, torso);
  const arms = [-1, 1].map((side) => arm(side, torso, map));
  const legs = [-1, 1].map((side) => leg(side, hips, map));
  for (const { side, ankle } of legs) ankle.name = side > 0 ? 'Right boot' : 'Left boot';
  const { handle, binding, bit, shield, pick } = equipment(arms, map);
  const tools = campTools(root, arms[1].elbow, map);
  const stitch = sewingKit(root, arms, map);
  const wearCoat = winterCoat(torso, arms, map);
  const { lantern, carry, climbing, pack, pin } = backpack(torso, map);
  const line = makeLine(root, pack, arms[1].elbow);
  const footfalls: Print[] = [];
  const fieldGait = fieldSteps(root, footfalls);
  function equip(boots: boolean, picks: boolean) {
    for (const leg of legs) leg.waxed.visible = boots;
    climbing.visible = picks;
  }
  equip(false, false);
  const drape = mantle(torso);
  const up = new T.Vector3(0, 1, 0),
    direction = new T.Vector3(),
    aim = new T.Quaternion(),
    toolAim = new T.Quaternion();

  // Aim both sleeves at contacts in ranger space, leaving the upper arm
  // and gauntlet lengths unchanged. Elbows tuck below their targets.
  const angles = new T.Euler(0, 0, 0, 'YXZ');
  const joint = new T.Quaternion(),
    unbend = new T.Quaternion();
  function reach(index: number, x: number, y: number, z: number, blend: number) {
    const { shoulder, elbow } = arms[index];
    direction.set(x, y, z).sub(hips.position).applyQuaternion(unbend).sub(shoulder.position);
    const d = T.MathUtils.clamp(direction.length(), 0.04, 0.639);
    const bend = Math.acos((d * d - 0.302 ** 2 - 0.338 ** 2) / (2 * 0.302 * 0.338));
    const lift =
      Math.atan2(Math.hypot(direction.z, direction.x), -direction.y) -
      Math.acos((0.302 ** 2 + d * d - 0.338 ** 2) / (2 * 0.302 * d));
    angles.set(lift, Math.atan2(-direction.x, -direction.z), 0);
    shoulder.quaternion.slerp(joint.setFromEuler(angles), blend);
    elbow.rotation.x = mix(elbow.rotation.x, bend, blend);
  }

  const gesture = fieldHands(root, arms[0].elbow, arms[1].elbow, eyes, reach);

  // Roll over the actual contact surface (boot, shoulder, shield, then heel).
  // Measure only during the short dodge, independently of world slope and yaw.
  const inverse = new T.Matrix4(),
    local = new T.Matrix4();
  function plantRoll() {
    root.updateWorldMatrix(true, true);
    inverse.copy(root.matrixWorld).invert();
    let low = Infinity;
    hips.traverseVisible((o) => {
      if (!(o instanceof T.Mesh)) return;
      const m = local.multiplyMatrices(inverse, o.matrixWorld).elements;
      const p = o.geometry.getAttribute('position').array;
      for (let i = 0; i < p.length; i += 3)
        low = Math.min(low, m[1] * p[i] + m[5] * p[i + 1] + m[9] * p[i + 2] + m[13]);
    });
    hips.position.y -= low;
  }

  function pose(
    time: number,
    stride: number,
    jump: number,
    roll: number,
    steer: number,
    tier: number,
    guarded = false,
    swing = 0,
    fullness = 0,
    mining = false,
    activity: HeroActivity = null,
    progress = 0,
    terrain?: TrailGround,
    furCoat = false,
    field?: FieldPose,
  ) {
    footfalls.length = 0;
    const reveal = field?.reduced ? 0 : (field?.reveal ?? 0);
    const offer = smooth(reveal, 0, 0.35) - smooth(reveal, 1.81, 2.18);
    const raise = smooth(reveal, 0.31, 0.94);
    const swingOver = smooth(reveal, 1.15, 1.86);
    const high = sin(PI * swingOver);
    const settle = smooth(reveal, 1.81, 1.96) - smooth(reveal, 1.96, 2.29);
    const step =
      field?.ground && !jump && !roll
        ? fieldGait(time, field.metres ?? 0, field.moving ?? !!stride, field.ground)
        : undefined;
    const span = 21 - root.position.z;
    const balance =
      step && field?.line && !activity && Math.abs(root.position.x - 2) < 0.9
        ? smooth(span, -0.23, 0.87) - smooth(span, 17.13, 18.23)
        : 0;
    if (step && field?.metres !== undefined) stride = (field.metres * PI) / rangerStep;
    wearCoat(furCoat);
    const actionType = field?.action ?? fieldAction(activity, field?.place, field?.kind);
    const journey = field?.actionProgress ?? progress;
    const longTool = activity === 'chop' || activity === 'mine';
    const sewing = activity === 'sew';
    const working = longTool || activity === 'craft' || activity === 'gather';
    const blend = actionType
      ? smooth(journey, 0, 0.145) - smooth(journey, 0.85, 1)
      : sewing
        ? 1
        : working
          ? smooth(progress, 0, 0.29) - smooth(progress, 0.68, 1)
          : activity
            ? smooth(progress, 0, 0.13) - smooth(progress, 0.89, 1)
            : 0;
    const sip = activity === 'rest' ? smooth(progress, 0.32, 0.51) - smooth(progress, 0.62, 0.78) : 0;
    const reel = activity === 'fish' ? smooth(progress, 0.68, 0.82) : 0;
    const beat = (3 * progress) % 1;
    // One animation cycle per real impact. Accelerate into contact, brake
    // against the surface, then let the shoulders settle after the rebound.
    const down = T.MathUtils.clamp((progress - 0.3) / (workContact - 0.3), 0, 1);
    const recoil = smooth(progress, workContact, 0.659) - smooth(progress, 0.659, 0.958);
    const hit = working
      ? down * down * (1 - 0.105 * smooth(progress, workContact, 0.66) - 0.895 * smooth(progress, 0.62, 1))
      : activity === 'build'
        ? smooth(beat, 0.32, 0.6) - smooth(beat, 0.69, 1)
        : 0;
    const pluck =
      activity === 'gather' ? smooth(progress, 0.04, workContact) - smooth(progress, workContact, 0.97) : 0;
    const pat = sin(time * 5.8);
    const tuck = smooth(roll, 0, 0.216) - smooth(roll, 0.761, 1);
    const tumble = -2 * PI * smooth(roll, 0.067, 0.938);
    const air = sin(jump * PI),
      run = step ? step.weight : stride ? (1 - tuck) * (1 - air) : 0;
    const gait = cos(stride) * run,
      breath = sin(time * 2.71);
    // Wind up, cut through the contact point at 45%, then check the blade
    // and recover. The attack pose blends in over the moving legs.
    const load = smooth(swing, 0, 0.22),
      cut = smooth(swing, 0.22, 0.45),
      relax = smooth(swing, 0.59, 1);
    const wind = (load - cut) * (1 - tuck),
      strike = (cut - relax) * (1 - tuck);
    const rebound = sin(PI * smooth(swing, 0.45, 0.72)) * (1 - tuck),
      action = wind + strike;
    hips.position.y = 0.885 + run * (-0.065 + 0.044 * cos(2 * stride + 1.48)) - 0.057 * strike;
    hips.position.z = tuck * 0.25 * cos(tumble);
    hips.rotation.set(tumble, 0.094 * gait - 0.137 * steer - 0.19 * wind + 0.123 * strike, 0.192 * tuck);
    torso.rotation.set(
      -0.063 - 0.187 * run + 0.017 * breath - 1.041 * tuck + 0.14 * wind - 0.346 * strike - 0.055 * rebound,
      -0.24 * gait * (1 - action) - 0.56 * wind + 0.275 * strike + 0.121 * rebound,
      -0.21 * steer + 0.067 * wind - 0.094 * strike,
    );
    head.rotation.set(
      0.033 + 0.134 * run - 0.845 * tuck + 0.145 * strike,
      0.118 * gait + 0.037 * breath + 0.512 * wind - 0.315 * strike,
      0.051 * steer,
    );
    if (actionType) {
      const down = actionType === 'shear' || actionType === 'dip';
      const look = actionType === 'scout' || actionType === 'scope';
      const pull = smooth(progress, 0, workContact) - smooth(progress, workContact, 1);
      hips.position.y -= blend * (down ? 0.173 + 0.072 * pull : 0.024 * pull);
      torso.rotation.x -= blend * (down ? 0.26 + 0.172 * pull : look ? -0.04 : 0.032 + 0.094 * pull);
      torso.rotation.y += blend * (look ? 0.167 * sin(2 * PI * journey) : 0.1 * sin(2 * PI * progress));
      const tilt = actionType === 'scope' ? 0.046 : look || actionType === 'raise' ? 0.15 : undefined;
      head.rotation.x += blend * (tilt ?? (actionType === 'greet' ? 0.075 * pull : -0.178));
    } else if (working) {
      const chop = activity === 'chop',
        gather = activity === 'gather',
        craft = activity === 'craft';
      const brace = smooth(progress, 0.24, 0.595) - smooth(progress, 0.64, 0.99);
      const dip = gather
        ? 0.414 * pluck
        : craft
          ? 0.224 * blend + 0.051 * brace
          : chop
            ? 0.068 * brace
            : 0.129 * brace;
      const lean = gather
        ? -0.915 * pluck
        : craft
          ? -0.357 * blend - 0.239 * brace
          : chop
            ? 0.069 * blend - 0.289 * brace
            : 0.134 * blend - 0.517 * brace;
      const twist = chop ? -0.514 * blend + 0.811 * brace : -0.113 * blend + 0.243 * brace;
      hips.position.y -= dip;
      hips.position.z += gather ? 0.071 * pluck : -0.048 * brace;
      torso.rotation.x += lean;
      torso.rotation.y += twist;
      torso.rotation.z += chop ? 0.117 * blend - 0.162 * brace : 0.031 * blend;
      head.rotation.x -= 0.52 * lean + (gather ? 0.545 : chop ? 0.119 : 0.34) * blend;
      head.rotation.y -= 0.83 * twist;
    } else if (activity) {
      const low = activity === 'rest' || activity === 'pet';
      const sky = activity === 'watch';
      const lean = sky
        ? 0.094
        : activity === 'pet'
          ? -0.68 + pat * 0.038
          : activity === 'build'
            ? -0.088 - 0.35 * hit
            : activity === 'fish'
              ? -0.204 + reel * 0.266
              : -0.256 + 0.057 * sip;
      hips.position.y -= blend * (low ? 0.405 : 0.086 * hit);
      hips.position.z += blend * (low ? (activity === 'rest' ? 0.197 : 0.088) : 0.044 * hit);
      torso.rotation.x = mix(torso.rotation.x, lean + 0.017 * breath, blend);
      torso.rotation.y +=
        blend * (sky ? 0.19 * sin(progress * 2 * PI) : activity === 'build' ? 0.21 * hit - 0.14 : 0);
      head.rotation.x +=
        blend *
        (sky ? 0.56 : activity === 'pet' ? 0.13 : activity === 'fish' ? -0.28 + reel * 0.55 : -0.137 + 0.22 * sip);
      if (sky) head.rotation.y += 0.42 * sin(progress * PI * 2) * blend;
    }
    if (step) {
      // Counterbalance a loaded rucksack. Keep the blue line in the
      // ranger's gaze, then let the right shoulder drop as it takes weight.
      const glance =
        !activity && !field?.reduced ? (1 - run) * (1 - offer) * smooth(sin(time * 0.92), 0.59, 0.99) : 0;
      head.rotation.y += 0.32 * glance * sin(time * 0.52) - offer * (0.22 + 0.35 * high);
      head.rotation.x += 0.042 * glance - 0.28 * offer * (1 - 0.54 * raise) + 0.18 * high;
      torso.rotation.x += 0.048 * run + 0.111 * high - 0.06 * settle;
      torso.rotation.y += 0.073 * gait - 0.129 * offer;
      torso.rotation.z -= 0.024 * gait + 0.054 * settle;
      hips.position.y -= 0.048 * settle;
      hips.position.y -= 0.052 * balance;
      torso.rotation.z += 0.105 * balance * gait;
      torso.rotation.y += 0.089 * balance * gait;
      head.rotation.x -= 0.281 * balance;
    }
    pack.position.y = 0.267 + 0.009 * run * sin(2 * stride) - 0.029 * settle;
    pack.rotation.z = 0.031 * gait - 0.065 * settle;
    const blink = smooth(Math.abs((time % 5.73) - 3.12), 0, 0.103);
    eyes.scale.y = reveal || field?.reduced ? 1 : 0.1 + 0.9 * blink;
    carry(fullness, gait, steer, time);
    circlet.visible = tier >= 3;
    // On the winding trail the ankle stays fixed in world space throughout
    // stance. Solve its actual ground target back through the rotating pelvis.
    if (step || (terrain && run)) {
      const feet = step?.feet ?? legs.map(({ side }) => bootPose(terrain!, -root.position.z, side));
      unbend.copy(root.quaternion).multiply(hips.quaternion).invert();
      const targets = feet.map(({ x, y, z }, i) => {
        const v = new T.Vector3(x, y, z).sub(root.position).applyQuaternion(unbend).sub(legs[i].hip.position);
        v.z -= hips.position.z;
        // Allow the hips to settle rather than lifting the heel off a downslope.
        const reach = Math.sqrt(Math.max(0, 0.784 ** 2 - v.z * v.z - v.x * v.x));
        hips.position.y = Math.min(hips.position.y, v.y + reach);
        return v;
      });
      legs.forEach(({ hip, knee, ankle }, i) => {
        const v = targets[i],
          dy = hips.position.y - v.y;
        const length = T.MathUtils.clamp(Math.hypot(v.x, v.z, dy), 0.024, 0.784);
        const bend = Math.acos((0.404 ** 2 + 0.381 ** 2 - length ** 2) / (2 * 0.404 * 0.381)) - PI;
        const flex =
          Math.atan2(-v.z, Math.hypot(v.x, dy)) +
          Math.acos((0.404 ** 2 + length ** 2 - 0.381 ** 2) / (0.808 * length));
        hip.rotation.set(flex, 0, Math.atan2(v.x, dy), 'ZXY');
        knee.rotation.x = bend;
        angles.set(feet[i].pitch, feet[i].yaw, step?.feet[i].roll ?? 0, 'YXZ');
        ankle.quaternion
          .copy(hip.quaternion)
          .multiply(knee.quaternion)
          .invert()
          .multiply(unbend)
          .multiply(joint.setFromEuler(angles));
      });
    } else
      for (const { side, hip, knee, ankle } of legs) {
        // Each planted foot travels backwards at track speed. Solve the two
        // links to the ankle, then roll onto the toe as the heel lifts.
        const cycle = (stride / (2 * PI) + (side < 0 ? 0.5 : 0)) % 1;
        const t = Math.max(0, (cycle - 0.27) / 0.73);
        const pitch = 0.11 - 0.26 * Math.min(1, cycle / 0.27) + 0.26 * t - 0.82 * sin(PI * t) * (1 - t);
        const z = t > 0 ? 0.3375 - 0.675 * smooth(t, 0, 1) + 0.251 * sin(2 * PI * t) : 2.5 * cycle - 0.3375;
        const footZ = mix(side * 0.089, z, run) + air * (0.342 * side - 0.088) - (activity ? hips.position.z : 0);
        const footY =
          0.116 +
          run * (0.279 * sin(PI * t) + 0.066 * sin(2 * PI * t) + (pitch > 0 ? 0.093 : -0.226) * sin(pitch)) +
          0.23 * air;
        const dy = hips.position.y - footY;
        const length = T.MathUtils.clamp(Math.hypot(footZ, dy), 0.024, 0.784);
        const alpha = Math.acos((0.404 ** 2 + 0.381 ** 2 - length ** 2) / (2 * 0.404 * 0.381)) - PI;
        const beta =
          Math.atan2(-footZ, dy) + Math.acos((0.404 ** 2 + length ** 2 - 0.381 ** 2) / (0.808 * length));
        hip.rotation.set(mix(beta, 2.25 + side * 0.102, tuck), 0, side * (0.089 - 0.04 * run), 'XYZ');
        knee.rotation.x = mix(alpha, -2.213, tuck);
        ankle.rotation.x = mix(pitch * run - beta - alpha, -0.374, tuck);
      }
    for (const { side, shoulder, elbow } of arms) {
      const right = side > 0;
      const draw = right ? -0.75 * wind + 1.53 * strike - 0.25 * rebound : 0.65 * wind - 0.86 * strike;
      const spread = right ? 1.85 * wind - 0.19 * strike : 0.29 * wind + 0.35 * strike;
      shoulder.rotation.set(
        (-0.21 - side * 0.61 * gait - 0.142 * run) * (1 - action) + draw + 0.649 * tuck,
        0,
        side * (0.182 + 0.043 * run + 0.528 * air + 0.092 * tuck + spread),
      );
      elbow.rotation.x = (0.321 + 0.517 * run) * (1 - action) + 0.591 * wind + 0.237 * strike + 1.26 * tuck;
    }
    if (activity) {
      unbend.copy(hips.quaternion).multiply(torso.quaternion).invert();
      const y = hips.position.y;
      if (!actionType)
        switch (activity) {
          case 'chop':
            reach(1, 0.568 - 0.278 * hit, 1.41 - 0.39 * hit, -0.243 - 0.365 * hit + 0.119 * recoil, blend);
            reach(0, -0.226 - 0.282 * hit, 1.206 - 0.165 * hit, -0.531 + 0.193 * hit, blend);
            break;
          case 'mine':
            reach(
              1,
              0.488 - 0.351 * hit + 0.152 * recoil,
              1.817 - 0.921 * hit,
              -0.289 - 0.409 * hit + 0.048 * recoil,
              blend,
            );
            reach(0, -0.192 - 0.287 * hit, 1.312 - 0.47 * hit, -0.478 + 0.082 * hit, blend);
            break;
          case 'gather':
            reach(1, 0.241 - 0.164 * pluck, 1.084 - 0.907 * pluck, -0.47 - 0.256 * pluck, blend);
            reach(0, -0.341, -0.518 * pluck + 1.026, -0.396, blend);
            break;
          case 'craft':
            reach(1, 0.489 - 0.411 * hit * hit, 1.326 - 0.566 * hit, -0.396 - 0.27 * hit + 0.034 * recoil, blend);
            reach(0, -0.275, 0.648 - 0.076 * hit, -0.659, blend);
            break;
          case 'sew': {
            const draw = smooth(progress, 0.04, workContact) - smooth(progress, workContact, 0.93);
            reach(0, -0.193, 1.039 - 0.049 * draw, -0.47, 1);
            reach(1, 0.453 - 0.416 * draw, 1.463 - 0.355 * draw, -0.386 - 0.131 * draw, 1);
            break;
          }
          case 'rest':
            for (const i of [0, 1])
              reach(i, i ? 0.154 : -0.154, y + 0.413 + 0.157 * sip, -0.32 - 0.078 * sip, blend);
            break;
          case 'fish':
            reach(1, 0.368, 1.13 + 0.322 * reel + 0.024 * breath, -0.548, blend);
            reach(0, 0.047, 1.056 + reel * 0.175, -0.449 + 0.057 * sin(12 * time) * reel, blend);
            break;
          case 'watch':
            reach(1, 0.518, 1.498 + 0.039 * breath, -0.426, blend);
            break;
          case 'build':
            reach(1, 0.458 - 0.235 * hit, 1.665 - 0.781 * hit, -0.327 - 0.362 * hit, blend);
            reach(0, -0.362, 1.18 - 0.263 * hit, -0.339 - 0.167 * hit, blend);
            break;
          case 'pet':
            reach(1, 0.052 + 0.058 * pat, 0.804 + 0.027 * cos(time * 5.8), -0.825 + 0.066 * pat, blend);
            reach(0, -0.237, 0.584, -0.325, blend);
            break;
        }
    }
    gesture(actionType, progress, journey, blend);
    if (balance) {
      // Slide one hand ahead of the other along the two braided rails.
      // A turn back towards the south bank swaps the rails, not the arms.
      const c = cos(root.rotation.y),
        s = sin(root.rotation.y);
      unbend.copy(hips.quaternion).multiply(torso.quaternion).invert();
      for (const side of [-1, 1]) {
        const z = -0.092 + side * 0.14 * gait;
        const rail = footropeRail(span - z * c);
        const x = side * rail.width + (2 - root.position.x - s * z) * c;
        reach(side > 0 ? 1 : 0, x, rail.height, z, balance);
      }
    }
    if (offer) {
      unbend.copy(hips.quaternion).multiply(torso.quaternion).invert();
      reach(
        1,
        0.456 + 0.191 * high - 0.037 * swingOver,
        1.175 + 0.224 * raise + 0.214 * high - 0.071 * swingOver,
        -0.561 + 1.011 * swingOver,
        offer,
      );
      reach(0, 0.147, 0.941 + 0.203 * raise, -0.438, offer * (1 - smooth(reveal, 1.08, 1.48)));
    }
    pin.visible = !!field?.line && (!reveal || reveal > 1.6);
    pin.scale.z = climbing.visible ? 1.4 : 1;
    line(!!field?.line, reveal, climbing.visible);
    stitch(sewing, unbend);
    // Keep the grip welded to the gauntlet while aiming the blade in player space.
    const { shoulder, elbow } = arms[1];
    direction
      .set(
        0.511 - 0.13 * wind - 0.784 * strike - 0.25 * rebound - 0.362 * tuck,
        0.788 + 0.134 * wind - 0.912 * strike - 0.226 * rebound - 0.628 * tuck,
        -0.368 + 0.602 * wind - 0.632 * strike + 1.37 * tuck,
      )
      .normalize();
    if (tuck) direction.applyQuaternion(hips.quaternion);
    aim.setFromUnitVectors(up, direction);
    handle.quaternion
      .copy(hips.quaternion)
      .multiply(torso.quaternion)
      .multiply(shoulder.quaternion)
      .multiply(elbow.quaternion)
      .invert();
    tools(actionType ? null : activity, time, blend, sip, hit, reel, handle.quaternion);
    handle.visible = longTool || (!activity && !reveal && !field);
    aim.multiply(joint.setFromAxisAngle(up, 0.218 + 1.16 * strike));
    if (longTool) {
      if (activity === 'mine') toolAim.copy(pickBack).slerp(pickIn, hit);
      else toolAim.copy(axeBack).slerp(axeIn, hit);
      aim.slerp(toolAim, blend);
    }
    handle.quaternion.multiply(aim);
    bit.material.color.setScalar(tier >= 3 ? 2.5 : tier >= 1 ? 1.38 : 1);
    pick.visible = activity === 'mine' || (!activity && mining);
    bit.visible = !pick.visible;
    binding.visible = tier >= 1;
    shield.visible = guarded && !activity;
    shield.rotation.set(PI / 2 - 0.399 * gait, -0.816 - 0.7 * tuck, 0);
    drape(time, run, 0.394 * air, steer + 0.63 * wind - 0.84 * strike, tier >= 2, tuck, furCoat, gait);
    if (tuck) plantRoll();
  }
  pose(0, 0, 0, 0, 0, 0);
  return { root, pose, lantern, equip, footfalls };
}
