import * as T from 'three';
import { biome, habitat, riverZ, height, radius, rng } from './geography';
import { runnel } from './basin-habitat';
import { Batch, type Point } from './mesh';

const { sin, cos, abs, hypot, min, PI } = Math;
const { smoothstep } = T.MathUtils;
const tau = PI * 2;
const altitude = (x: number, z: number) => height(x, z) * 2.15;
const shore = -4.85;
const rings = 76;
const sectors = 6 * rings;
const lip = radius + 5.5;
const polar = (r: number, a: number, y: number): Point => [r * sin(a), y, r * cos(a)];

// Hand-coloured strata. Use the same geography as the playable ground,
// with small tidal channels in the wettest depressions of Reed Marsh.
function pigments(seed: number) {
  const side = 384;
  const pixels = new Uint8Array(side * side * 4);
  const random = rng(seed ^ 0xa91583);
  const phase = tau * random();
  const color = new T.Color(),
    wash = new T.Color();
  const palette = (...colors: number[]) => colors.map((c) => new T.Color(c));
  const [fawn, gold, ochre, olive] = palette(0xffda76, 0xe3a23f, 0xb47234, 0x889248);
  const [snow, blue, slate, ice] = palette(0xf1f8ff, 0x8bb3d9, 0x405475, 0xa2daec);
  const [sienna, copper, iron, clay] = palette(0xc55936, 0xf6964b, 0x713540, 0xe27949);
  const [moss, reed, peat, pool, shallows] = palette(0x508865, 0xacc362, 0x265856, 0x176880, 0x59c8bc);
  for (let row = 0; row < side; row++) {
    const z = ((row + 0.5 - side / 2) * radius * 2) / side;
    for (let col = 0; col < side; col++) {
      const x = ((col + 0.5 - side / 2) * radius * 2) / side;
      const r = hypot(x, z);
      if (r > radius + 2) continue;
      const y = altitude(x, z);
      const { ice: chill, bog, red } = habitat(x, z);
      const roll = sin(0.25 * x + 0.107 * z + phase) * cos(z * 0.203) - 0.6 * sin(0.28 * z - 0.093 * x);
      const fleck = sin(0.96 * x - 0.51 * z) * cos(z * 0.66 + 0.43 * x + phase);
      const stain = 0.44 * roll + 0.21 * fleck + 0.34 * (random() - 0.5);
      const light = (altitude(x + 1.3, z - 1.2) - y) * 0.5;
      const line = (y + 0.045 * fleck + 0.03 * stain) / 2.15;
      const contour = 1 - smoothstep(abs(line - Math.round(line)), 0.012, 0.063);
      let shading = 1 + 0.12 * stain + 0.14 * (random() - 0.5) - 0.092 * contour;
      // Paint through the same transition field as the ground. In the
      // overlap, pines, wet peat and oxidised stone break up the tree line.
      color.copy(gold).lerp(fawn, smoothstep(stain, 0.1, 0.69) * 0.73);
      color.lerp(olive, 0.75 * smoothstep(-y + stain * 2.1, -0.38, 2));
      color.lerp(ochre, 0.54 * smoothstep(y - 0.38 * roll, 1.5, 5.8));
      if (bog > 0) {
        const water = runnel(x, z, y / 2.15);
        wash.copy(moss).lerp(reed, 0.75 * smoothstep(stain, 0.05, 0.68));
        wash.lerp(peat, smoothstep(-y - stain * 0.54, 1.6, 3.55) * 0.73);
        wash.lerp(shallows, 0.87 * smoothstep(water, 0.02, 0.61));
        wash.lerp(pool, smoothstep(water, 0.53, 0.95));
        if (water > 0.84 && random() < 0.042) wash.lerp(ice, 0.42);
        color.lerp(wash, bog);
      }
      if (red > 0) {
        wash.copy(sienna).lerp(clay, smoothstep(stain, -0.52, 0.67));
        wash.lerp(iron, 0.77 * smoothstep(-light - 0.5 * stain, -0.09, 0.55));
        wash.lerp(copper, 0.8 * smoothstep(light + 0.64 * stain, 0.06, 0.68));
        color.lerp(wash, red);
      }
      if (chill > 0) {
        wash.copy(blue).lerp(snow, smoothstep(y + stain * 3.5, -0.8, 15));
        wash.lerp(ice, 0.64 * smoothstep(stain, 0.06, 0.7));
        wash.lerp(slate, 0.74 * smoothstep(-light + 0.34 * stain, 0.14, 0.72));
        shading -= chill * (0.09 + 0.12 * contour + 0.13 * smoothstep(-light, 0, 0.56));
        color.lerp(moss, Math.min(0.68, 2.3 * chill * (1 - chill)));
        color.lerp(wash, chill);
      }
      const bank = abs(z - riverZ(x)) + stain;
      if (bank < 13) {
        color.lerp(peat, 0.71 * (1 - smoothstep(bank, 7, 13)));
        color.lerp(shallows, 0.78 * (1 - smoothstep(bank, 6.1, 8.2)));
        color.lerp(pool, 1 - smoothstep(bank, 4.3, 7.1));
      }
      const edge = smoothstep(r + 0.31 * stain, radius - 1.5, radius);
      color.multiplyScalar(shading - 0.15 * edge);
      const i = 4 * (row * side + col);
      color.convertLinearToSRGB();
      pixels[i] = min(255, color.r * 255);
      pixels[i + 1] = min(255, color.g * 255);
      pixels[i + 2] = min(255, color.b * 255);
      pixels[i + 3] = 255;
    }
  }
  const texture = new T.DataTexture(pixels, side, side);
  texture.colorSpace = T.SRGBColorSpace;
  texture.magFilter = T.NearestFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// Each successive ring gains six vertices, keeping facets a similar
// size at the centre and around the rim. The last ring is a true circle.
function surface(seed: number) {
  const random = rng(seed ^ 0x85bd3);
  const points: number[] = [],
    uv: number[] = [],
    faces: number[] = [];
  function vertex(r: number, a: number) {
    const x = r * sin(a),
      z = r * cos(a);
    const id = points.length / 3;
    points.push(x, altitude(x, z), z);
    uv.push(0.5 + x / (2 * radius), 0.5 + z / (2 * radius));
    return id;
  }
  let inner = [vertex(0, 0)];
  for (let k = 1; k <= rings; k++) {
    const n = 6 * k;
    const outer = Array.from({ length: n }, (_, i) => {
      const spread = k === rings ? 0 : 0.32;
      return vertex((k * radius) / rings + spread * (random() - 0.5), ((i + spread * (random() - 0.5)) * tau) / n);
    });
    const m = inner.length;
    let i = 0,
      j = 0;
    while (j < n || i < m) {
      const a = inner[i % m],
        b = outer[j % n];
      if ((j + 1) * m <= (i + 1) * n) faces.push(a, b, outer[++j % n]);
      else {
        const c = inner[++i % m];
        if (m > 1) faces.push(a, b, c);
      }
    }
    inner = outer;
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry, new T.MeshLambertMaterial({ map: pigments(seed) }));
  mesh.name = 'Painted relief';
  return mesh;
}

function rim(b: Batch, seed: number) {
  const random = rng(seed ^ 0x2d97e);
  const ring = (i: number) => {
    const a = (tau * i) / sectors;
    const [x, , z] = polar(radius, a, 0);
    const y = altitude(x, z);
    const shelf = 0.48 + 0.71 * random() + 0.22 * sin(15 * a);
    const depth = y - shore;
    const bank = radius + 1.22 + 0.55 * sin(a * 29) + 0.63 * random();
    const terrain = biome(x, z);
    const rock = { vale: 0x78504a, frost: 0x505871, fen: 0x384856, crag: 0x78353a }[terrain];
    const cap = { vale: 0xdeb965, frost: 0xdce6ed, fen: 0x719459, crag: 0xe79455 }[terrain];
    const section = [
      polar(radius, a, y),
      polar(radius + 0.13, a, y - min(depth * 0.22, 0.37 + 0.36 * random())),
      polar(radius + shelf * 0.23, a, y - depth * (0.31 + random() * 0.18)),
      polar(radius + shelf * 0.76, a, y - depth * (0.48 + random() * 0.14)),
      polar(bank, a, shore),
      polar(bank + 0.11 + random() * 0.42, a, shore),
      polar(bank + 0.64 + 0.5 * random(), a, shore),
      polar(lip - 0.62, a, shore),
    ];
    return { section, rock, cap };
  };
  const slices = Array.from({ length: sectors }, (_, i) => ring(i));
  for (let i = 0; i < sectors; i++) {
    const left = slices[i],
      right = slices[(i + 1) % sectors];
    const tint = 0.75 + 0.46 * random();
    const colors = [left.cap, left.rock, left.rock, 0x303246, 0xb6e8dc, 0x33bbbb, 0x117c90];
    const shade = [
      1,
      tint,
      tint * (i % 3 === 0 ? 1.1 : 0.78),
      tint,
      0.64 + 0.47 * random(),
      0.74 + 0.32 * random(),
      0.9 + 0.18 * random(),
    ];
    for (let j = 0; j < colors.length; j++) {
      b.quad(left.section[j], left.section[j + 1], right.section[j + 1], right.section[j], colors[j], shade[j]);
    }
    if (i % 4 === 0) {
      const a = (tau * i) / sectors;
      const p = lip - 1.53 - 0.56 * random();
      b.tri(
        polar(p, a, shore + 0.026),
        polar(p + 0.21, a, shore + 0.026),
        polar(p, a + 0.009 + 0.013 * random(), shore + 0.026),
        0x92e4d5,
      );
    }
  }
  const base = (r: number, y: number) => Array.from({ length: 152 }, (_, i) => polar(r, (tau * i) / 152, y));
  const layers = [
    [lip - 0.62, shore, 0xf5c779],
    [lip, shore - 0.12, 0xa96637],
    [lip, shore - 0.72, 0x5a3941],
    [lip - 0.4, shore - 1.02, 0x2d2735],
    [lip - 0.4, -9.35, 0x84604a],
    [lip - 0.03, -9.74, 0xf0ad51],
    [lip - 0.03, -10.4, 0x5f403e],
    [lip - 1, -11, 0x211e30],
  ];
  let last = base(layers[0][0], layers[0][1]);
  for (let i = 1; i < layers.length; i++) {
    const next = base(layers[i][0], layers[i][1]);
    b.join(next, last, layers[i - 1][2], 1, 0.075);
    last = next;
  }
  b.cap(last, 0x211e30, false);
  for (let i = 0; i < 96; i++) {
    const a = (tau * i) / 96;
    const long = i % 4 === 0;
    const w = long ? 0.007 : 0.0037;
    b.quad(
      polar(lip - 0.36, a - w, -6.22),
      polar(lip - 0.36, a + w, -6.22),
      polar(lip - 0.36, a + w, long ? -8.86 : -7.58),
      polar(lip - 0.36, a - w, long ? -8.86 : -7.58),
      long ? 0xeab966 : 0x896045,
    );
  }
}

function geology(b: Batch, seed: number) {
  const random = rng(seed ^ 0x6a338);
  // Alternating spurs and narrow gullies below each cap. The foot of
  // every buttress follows the underlying slope instead of a level ring.
  function spur(x: number, z: number, w: number, h: number) {
    const n = 10;
    const top: Point = [x + w * 0.18, altitude(x, z) + h, z - w * 0.14];
    const base: Point[] = [],
      walls: Point[] = [],
      frost: Point[] = [];
    const off = random() * 0.5;
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n + off;
      const face = w * (0.91 + random() * 0.25) * (i % 2 === 0 ? 0.78 : 1.08);
      const u = x + face * sin(a),
        v = z + face * 0.81 * cos(a);
      const d = min(1, (radius - 0.42) / hypot(u, v));
      const p: Point = [d * u, altitude(d * u, d * v), d * v];
      const stripe = (t: number): Point => [
        p[0] + t * (top[0] - p[0]),
        p[1] + t * (top[1] - p[1]),
        p[2] + t * (top[2] - p[2]),
      ];
      base.push([p[0], p[1] - 1.31, p[2]]);
      walls.push(stripe(0.15 + 0.09 * random()));
      frost.push(stripe(0.43 + 0.27 * random() + 0.07 * sin(2 * a)));
    }
    b.join(base, walls, 0x667b94, 0.73, 0.26);
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      const dark = j % 3 === 0;
      b.tri(walls[j], walls[k], frost[j], dark ? 0x405474 : 0x8194af);
      b.tri(walls[k], frost[k], frost[j], dark ? 0x6e81a2 : 0xc3d3e9);
      b.tri(frost[j], frost[k], top, dark ? 0xbccee8 : 0xfafdff);
    }
  }
  for (const [x, z, w, h] of [
    [-71, -40, 7, 9],
    [-59, -51, 9, 13],
    [-52, -64, 6, 7],
    [-28, -73, 11, 11],
    [-9, -80, 14, 16],
    [2, -81, 9, 9],
    [25, -75, 7, 7],
    [44, -62, 14, 15],
    [61, -51, 10, 11],
    [74, -35, 6, 7],
  ]) {
    spur(x * 1.72, z * 1.72, w * 1.4, h * 1.4);
    spur(x * 1.72 - w * 0.58, z * 1.72 + w * 0.44, w * 0.63, h * (0.46 + 0.3 * random()));
  }
  for (const a of [0.69, 0.86, 1.24, 1.66, 1.85]) {
    for (let i = 0; i < 9; i++) {
      const [x, , z] = polar(radius - 3.4 - random() * 6, a + 0.15 * random(), 0);
      if (biome(x, z) !== 'crag') continue;
      const y = altitude(x, z);
      const h = 1.5 + random() * 6.4;
      b.beam([x, y - 3, z], [x - 0.52, y + h, z], 3.1, 1.87, 0x934239, 6, 0.71 + 0.58 * random());
      b.beam([x - 0.52, y + h, z], [x - 0.54, y + h + 0.52, z], 1.97, 1.85, 0xe78951, 6);
    }
  }
}

export function relief(seed: number): T.Group {
  const root = new T.Group();
  root.name = 'Valley relief';
  const b = new Batch();
  rim(b, seed);
  geology(b, seed);
  const base = b.finish();
  base.name = 'Rock, tidal fringe and brass mount';
  root.add(surface(seed), base);
  return root;
}
