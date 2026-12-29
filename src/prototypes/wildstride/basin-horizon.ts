import * as T from 'three';
import { Batch, type Point } from './mesh';
import { biome, radius, rng } from './geography';
import { boughs, grove } from './wild-boughs';

const { PI, sin, cos, abs, max } = Math;
const tau = 2 * PI;
const pos = (angle: number, r: number, y: number): Point => [r * sin(angle), y, -r * cos(angle)];

// The split crown over the snow and the broken basalt rim to the east
// are fixed bearings whatever direction the player crosses the vale.
function ridge(seed: number) {
  const random = rng(seed ^ 0x26b18);
  const b = new Batch();
  const count = 328;
  const crest: Point[] = [],
    drift: Point[] = [],
    ledge: Point[] = [],
    base: Point[] = [];
  const snow: number[] = [],
    rock: number[] = [];
  const pulse = (a: number, x: number, w: number) => max(0, 1 - abs(a - x) / w);
  for (let i = 0; i < count; i++) {
    const a = (tau * i) / count - PI;
    const north = max(0, cos(a));
    const peak = 25 * pulse(a, -0.085, 0.255) + 19 * pulse(a, 0.128, 0.156) + 10 * pulse(a, -0.721, 0.17);
    const wall = sin(a) > 0.6;
    const south = 1 - T.MathUtils.smoothstep(-cos(a), 0.45, 0.88);
    const sky = 11 + sin(a * 14) * 3.8 + cos(a * 35) * 2.1 + random() * 2.3;
    const h = (sky + peak + 18 * north + (wall ? 5 : 0)) * 1.67 * south - 22 * (1 - south);
    const r = radius + 51 + 5 * cos(a * 7) + 3 * random() + max(0, -cos(a)) * 12;
    const k = north > 0.38;
    crest.push(pos(a, r, h));
    drift.push(pos(a - 0.012 * sin(i), r - 7 - random() * 12, h * (k ? 0.53 + 0.3 * random() : 0.83)));
    ledge.push(pos(a + 0.024 * cos(i * 0.24), r - 12 - random() * 9, h * (0.24 + 0.35 * random())));
    base.push(pos(a, r - 19 - random() * 8, -8));
    rock.push(k ? 0x465570 : wall ? 0x743e37 : 0x405455);
    snow.push(k ? 0xd6deef : wall ? 0xbd7851 : 0x687767);
  }
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count,
      h = crest[i][1];
    const light = (h > crest[j][1] ? 0.79 : 1.17) * (0.87 + 0.16 * random());
    const c = rock[i],
      cap = snow[i];
    b.tri(crest[i], crest[j], drift[i], cap, light);
    b.tri(crest[j], drift[j], drift[i], i % 4 ? cap : c, light * 0.83);
    b.tri(drift[i], drift[j], ledge[j], i % 3 ? c : cap, light * 0.85);
    b.tri(drift[i], ledge[j], ledge[i], c, light * 0.94);
    b.quad(ledge[i], ledge[j], base[j], base[i], c, light * 0.69);
  }
  const peaks = b.finish();
  peaks.name = 'Crown and headlands';
  // A distant peak should be visible from the meadow without making
  // the nearby fog too thin to separate rows of trees.
  peaks.material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <fog_vertex>',
      `
    #include <fog_vertex>
    #ifdef USE_FOG
      vFogDepth*=.83;
    #endif
   `,
    );
  };
  return peaks;
}

export function skyline(seed: number, ground: (x: number, z: number) => number, sea: number) {
  const root = new T.Group();
  const random = rng(seed ^ 0x52c7);
  const b = new Batch();
  const trees = grove();
  for (let i = 0; i < 420; i++) {
    const a = (i * tau) / 420,
      r = radius + 2 + random() * 3.7;
    const [x, , z] = pos(a, r, 0);
    const y = ground(x, z);
    const key = biome(x, z);
    if (y > sea + 0.37 && z < radius * 0.84 && key !== 'crag' && random() > 0.18 + sin(a * 22) * 0.39) {
      const h = 3.6 + 6.4 * random();
      trees.plant(
        x,
        y - 0.47,
        z,
        h * (0.35 + random() * 0.23),
        h,
        a,
        Math.floor(4 * random()),
        0.61 + 0.36 * random(),
      );
    }
    if (i % 3 !== 0) continue;
    if (key === 'crag' && z < radius * 0.68) {
      const pillar = 4 + 4 * cos(a * 18) + random() * 11;
      for (let j = 0; j < 4; j++) {
        const theta = a + 0.027 * j;
        const d = r + 5 + random() * 4;
        const start = pos(theta, d, sea - 2);
        const top = 6 + pillar * (0.63 + 0.59 * random());
        const end = pos(theta + 0.02, d - 0.49, top);
        const middle = pos(theta + 0.015, d - 0.37, top * 0.74 - 1);
        b.beam(start, middle, 3.4, 2.4, 0x573434, 6, 0.76 + random() * 0.44);
        b.beam(middle, end, 2.25, 1.97, 0x945335, 6, 0.82 + random() * 0.3);
        b.beam(end, [end[0], end[1] + 0.26, end[2]], 2.13, 2, 0xc47945, 6);
        if (j % 2 === 0) b.rock(end[0], top - 0.04, end[2], 1.72, 0.91, 1.83, 0x8e4f33, theta, 1, 0xb6733e);
      }
    } else if (key === 'frost') {
      const high = 6 + random() * 12;
      const [u, , v] = pos(a, r + 7, 0);
      b.rock(u, 4, v, 6, high, 4, 0x536076, a, 1, 0xdbe7ee);
      b.rock(u + 3, 3, v - 0.5, 4, high * 0.9, 5, 0x686675, a + 0.6, 0.76, 0xeeeef6);
    } else {
      if (z > radius * 0.77 && sin(16 * a) < 0.5) continue;
      const [u, , v] = pos(a, r + 7 + random() * 18, 0);
      const w = 2 + random() * 4;
      b.rock(u, sea - 0.92, v, w, 1 + random() ** 2 * 5, 3, 0x4c5257, a, 0.89, 0x74736a);
      b.rock(
        u + w * 0.8,
        sea - 0.8,
        v - 0.7,
        1 + 0.35 * w,
        1 + random() * 1.8,
        2,
        0x4c5257,
        a + 0.75,
        0.7,
        0x737a83,
      );
    }
  }
  root.add(b.finish(), trees.finish(boughs(seed ^ 791, 1)), ridge(seed));
  return root;
}
