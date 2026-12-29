import * as T from 'three';
import { Batch, type Point } from './mesh';
import { projectGrain, weathering } from './hero';
import { random } from './game';

export const sides = [-1, 1];
export const iron = 0x3b3341,
  timber = 0x754536,
  wood = 0xa66847,
  brass = 0xc68d45,
  gilt = 0xf8ce7b,
  red = 0xce3d38,
  wool = 0xf2dab3,
  ink = 0x291f2b;
export const ease = T.MathUtils.smoothstep;
export const { sin, cos, PI } = Math;

// One material per moving assembly. An unlit inlay and a small halo share
// an intensity envelope, so repairs are legible in both sun and dusk.
type Cue = (t: number, p: number, dark: number, reduced: boolean) => void;
export function workshop(seed: number, region: number) {
  const root = new T.Group(),
    frame = new Batch(),
    rand = random(seed);
  const grain = weathering();
  const cues: Cue[] = [];
  const trim = [0xb54734, 0x407787, 0x718253, 0xc04e36, 0x805982, 0x35877e, 0x729cc2, 0x546897][region];
  const stone = [0x746166, 0x586472, 0x626458, 0x544652, 0x6e6875, 0x436263, 0x607487, 0x535577][region];
  const frost = [0xe2b160, 0xc8cfce, 0x94a077, 0xbd7460, 0xc397aa, 0x80ac95, 0xe0e7e8, 0xbecae2][region];
  const magic = [0xffbf5c, 0x82eef5, 0xbfec85, 0xff8047, 0xf8a7c9, 0x6bfcc7, 0xa3e6ff, 0xaaffa7][region];
  function place(g: Batch, origin: Point = [0, 0, 0], parent: T.Object3D = root, unlit = false) {
    const m = g.finish(unlit);
    if (!unlit) {
      projectGrain(m.geometry, 0.78);
      m.material.map = grain;
    }
    parent.add(m);
    m.position.set(...origin);
    return m;
  }
  function shine(g: Batch, color: number, at: Point, width: number, parent: T.Object3D = root) {
    const inlay = place(g, [0, 0, 0], parent, true);
    const size = 32,
      rgba = new Uint8Array(size * size * 4).fill(255);
    for (let i = 0; i < size * size; i++) {
      const r = Math.hypot((i % size) - 15.5, Math.floor(i / size) - 15.5) / 15.5;
      rgba[i * 4 + 3] = 255 * Math.max(0, 1 - r) ** 3;
    }
    const map = new T.DataTexture(rgba, size, size);
    map.minFilter = map.magFilter = T.LinearFilter;
    map.needsUpdate = true;
    const halo = new T.Sprite(
      new T.SpriteMaterial({ map, color, blending: T.AdditiveBlending, depthWrite: false }),
    );
    halo.position.set(...at);
    halo.scale.setScalar(width);
    parent.add(halo);
    return (intensity: number, dark: number) => {
      inlay.material.color.setScalar(0.018 + intensity);
      halo.material.opacity = intensity * (0.52 + 0.48 * dark);
      halo.visible = halo.material.opacity > 0.02;
    };
  }
  const phase = rand() * 6;
  return {
    root,
    frame,
    rand,
    trim,
    stone,
    frost,
    magic,
    region,
    cues,
    place,
    shine,
    update(time: number, progress: number, dark: number, reduced: boolean) {
      const t = reduced ? 0 : time + phase;
      progress = T.MathUtils.clamp(progress, 0, 1);
      for (const cue of cues) cue(t, progress, dark, reduced);
    },
  };
}
export type Workshop = ReturnType<typeof workshop>;

// Spun metal, tailored clothing and masonry share a section sweep.
// Each section specifies the colour of the strip leading to the next.
type Section = [y: number, rx: number, rz: number, color: number, x?: number, z?: number];
export function loft(g: Batch, profile: Section[], n = 8, facets = 0.23, caps = true) {
  let last: Point[] = [];
  profile.forEach(([y, rx, rz, c, x = 0, z = 0], j) => {
    const ring = Array.from({ length: n }, (_, i): Point => {
      const a = ((i + 0.5) * 2 * PI) / n;
      return [x + rx * sin(a), y, z + rz * cos(a)];
    });
    if (j) g.join(last, ring, profile[j - 1][3], 1, facets);
    else if (caps) g.cap(ring, c, false, 0.6);
    if (caps && j === profile.length - 1) g.cap(ring, c, true);
    last = ring;
  });
}

export function cord(g: Batch, points: Point[], radius: number, color: number) {
  for (let i = 1; i < points.length; i++) g.beam(points[i - 1], points[i], radius, radius, color, 5);
}

export function diamond(g: Batch, x: number, y: number, z: number, w: number, h: number, c: number) {
  const top: Point = [x, y + h, z],
    bot: Point = [x, y - h, z],
    mid: Point = [x, y, z + Math.sign(z) * w * 0.45];
  for (const d of sides) {
    const edge: Point = [x + d * w, y, z];
    g.tri(top, mid, edge, c, d < 0 ? 1.3 : 1);
    g.tri(edge, mid, bot, c, d < 0 ? 0.85 : 0.64);
  }
}

// A signal pole with a joint on the lashing, so the free edge can flutter.
export function pennant(w: Workshop, x: number, z: number, h: number, dir: number, c = red) {
  const b = w.frame,
    cloth = new Batch();
  b.beam([x, -0.15, z], [x, h, z], 0.082, 0.049, timber);
  b.beam([x, h - 0.06, z], [x, h + 0.16, z], 0.087, 0.009, gilt);
  b.rock(x, 0.04, z, 0.26, 0.42, 0.23, w.stone);
  for (const y of [h - 0.07, h - 0.62]) b.beam([x, y - 0.048, z], [x, y + 0.035, z], 0.082, 0.082, brass);
  const edge = (i: number, y: number): Point => [i * dir, y + 0.17 * i * i - 0.12 * i, 0.14 * sin(6 * i)];
  for (let i = 0; i < 6; i++) {
    const a = i / 6,
      d = (i + 1) / 6;
    for (const [y, bottom, shade] of [
      [0, -0.068, c],
      [-0.068, -0.097, gilt],
      [-0.097, -0.475, c],
      [-0.475, -0.506, gilt],
      [-0.506, -0.57, c],
    ])
      cloth.quad(edge(a, y), edge(a, bottom), edge(d, bottom), edge(d, y), shade, 0.82 + 0.22 * sin(i * 1.3));
  }
  for (const y of [0, -0.57]) cloth.tri(edge(1, y), edge(1, -0.29), edge(1.35, y), c);
  const banner = w.place(cloth, [x, h - 0.066, z]);
  w.cues.push((t) => {
    banner.rotation.y = 0.21 * sin(t * 2.8) + 0.05 * sin(t * 4.3);
  });
}
