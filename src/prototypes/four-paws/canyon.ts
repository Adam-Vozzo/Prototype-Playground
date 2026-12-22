import * as T from 'three';

const V = T.Vector3;
const tau = 2 * Math.PI;

// A periodic noise tile at two scales: chalky grit on the sandstone and
// softer, larger banks of coloured mist at the bottom of the ravine.
function texture(random: () => number, mist: boolean) {
  const size = 256;
  const noise = new Float32Array(size * size);
  for (let n = 4; n <= size; n *= 2) {
    const tile = Float32Array.from({ length: n * n }, () => random() - 0.5);
    const at = (x: number, y: number) => tile[(y % n) * n + (x % n)];
    const gain = mist ? 2.5 / n ** 0.75 : 0.14 + n * 0.00085;
    for (let j = 0; j < size; j++) {
      const v = (j * n) / size,
        y = Math.floor(v);
      for (let i = 0; i < size; i++) {
        const u = (i * n) / size,
          x = Math.floor(u);
        const a = T.MathUtils.lerp(at(x, y), at(x + 1, y), u - x);
        const b = T.MathUtils.lerp(at(x, y + 1), at(x + 1, y + 1), u - x);
        noise[j * size + i] += T.MathUtils.lerp(a, b, v - y) * gain;
      }
    }
  }
  const data = new Uint8Array(size * size * 4);
  noise.forEach((n, i) => {
    const v = T.MathUtils.clamp(n + 0.5, 0, 1);
    const grain = 155 + v * 100;
    if (mist) data.set([27 + v * 47, 78 + v * 84, 84 + v * 80, 255], i * 4);
    else data.set([grain, grain, grain, 255], i * 4);
  });
  const map = new T.DataTexture(data, size, size);
  if (mist) map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = map.needsUpdate = true;
  return map;
}

export function makeCanyon() {
  const group = new T.Group();
  let seed = 2108;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const jitter = () => random() * 2 - 1;
  const mist = texture(random, true);
  mist.repeat.set(5, 3);
  const clouds = new T.Mesh(new T.PlaneGeometry(62, 37), new T.MeshBasicMaterial({ map: mist }));
  clouds.rotation.x = -Math.PI / 2;
  clouds.position.set(8, -9, -3);
  group.add(clouds);

  // Fade the foot of each column into the same cloud field as the floor.
  // This applies only to the scenery, keeping the course and dog crisp.
  function finish(params: T.MeshLambertMaterialParameters = {}) {
    const material = new T.MeshLambertMaterial(params);
    material.onBeforeCompile = (shader) => {
      shader.uniforms.mist = { value: mist };
      shader.vertexShader =
        'varying vec3 cliff;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
        #ifdef USE_INSTANCING
          cliff = (instanceMatrix * vec4(position, 1.)).xyz;
        #else
          cliff = position;
        #endif`,
        );
      shader.fragmentShader =
        'varying vec3 cliff; uniform sampler2D mist;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        vec2 coord = vec2((cliff.x + 23.) * 5./62., (15.5 - cliff.z) * 3./37.);
        float depth = smoothstep(1.5, 7.8, -cliff.y);
        outgoingLight = mix(outgoingLight, texture2D(mist, coord).rgb, depth);
        #include <opaque_fragment>`,
        );
    };
    return material;
  }

  // All of the service structures are static. Batch by primitive across the
  // whole canyon, including the more distant maintenance track.
  const parts = [
    new T.BoxGeometry(),
    new T.CylinderGeometry(0.5, 0.5, 1, 10),
    new T.OctahedronGeometry(0.55),
  ].map((geometry) => ({ geometry, matrices: [] as T.Matrix4[], colors: [] as T.Color[] }));
  const [box, tube, stone] = parts;
  const up = new V(0, 1, 0);
  const fog = new T.Color(0x367f82);
  function haze(color: number, y: number, strength = 1) {
    const depth = T.MathUtils.smoothstep(-y, 0, 7) * 0.76;
    return new T.Color(color).multiplyScalar(strength * (1 - 0.7 * depth)).lerp(fog, depth);
  }
  function part(shape: typeof box, color: number, p: T.Vector3, scale: T.Vector3, q = new T.Quaternion()) {
    shape.matrices.push(new T.Matrix4().compose(p, q, scale));
    shape.colors.push(haze(color, p.y));
  }
  function block(color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    part(box, color, new V(x, y, z), new V(w, h, d));
  }
  function bar(color: number, a: T.Vector3, b: T.Vector3, width: number, round = false) {
    const q = new T.Quaternion().setFromUnitVectors(up, new V().subVectors(b, a).normalize());
    part(round ? tube : box, color, new V().lerpVectors(a, b, 0.5), new V(width, a.distanceTo(b), width), q);
  }

  const positions: number[] = [],
    colors: number[] = [],
    uv: number[] = [];
  function vertex(p: T.Vector3, c: T.Color) {
    positions.push(p.x, p.y, p.z);
    colors.push(c.r, c.g, c.b);
    uv.push(p.x * 0.62 + p.y * 0.28, p.z * 0.62 - p.y * 0.78);
  }

  // Keep each fracture running down the entire pillar, but chip the edges
  // and recess the softer layers at different heights from pillar to pillar.
  function bluff(x: number, z: number, y: number, rx: number, rz: number) {
    const shade = 0.87 + random() * 0.26;
    const rim = Array.from({ length: 14 }, (_, i) => {
      const a = ((i + jitter() * 0.25) * tau) / 14;
      const edge = (u: number) => Math.sign(u) * Math.pow(Math.abs(u), 0.6) * (0.95 + jitter() * 0.05);
      return new V(rx * edge(Math.cos(a)), jitter() * 0.022, rz * edge(Math.sin(a)));
    });
    const top = new V(x, y, z);
    let last: T.Vector3[] = [];
    let lastTint = new T.Color();
    function layer(depth: number, size: number, hex: number) {
      const tint = haze(hex, y - depth, shade);
      const ring = rim.map((p) => {
        const point = p
          .clone()
          .multiplyScalar(size * (1 + jitter() * 0.024))
          .add(top);
        point.y -= depth + jitter() * Math.min(0.08, depth * 0.035);
        return point;
      });
      ring.forEach((p, i) => {
        const j = (i + 1) % ring.length;
        if (!last.length) {
          vertex(top, tint);
          vertex(ring[j], tint);
          vertex(p, tint);
        } else {
          const factor = 1 + 0.075 * jitter();
          const high = lastTint.clone().multiplyScalar(factor);
          const low = tint.clone().multiplyScalar(factor);
          vertex(p, low);
          vertex(last[i], high);
          vertex(last[j], high);
          vertex(last[j], high);
          vertex(ring[j], low);
          vertex(p, low);
        }
      });
      last = ring;
      lastTint = tint;
    }
    const shelf = 0.27 + random() * 0.28;
    layer(0, 0.9, 0xf2a567);
    // Taper a fissure inwards along the same triangular face as the cap.
    // Using the face's own basis keeps it flush even on sloping stones.
    if (Math.abs(z) < 5.6 && x > -6 && x < 23) {
      for (const start of [0, 6]) {
        const i = (start + Math.floor(20 * shelf)) % rim.length;
        const a = last[i],
          b = last[(i + 1) % rim.length];
        const crack = new T.Color(0xb55d37);
        const edge = (j: number, sign: number) => {
          const t = 0.55 + Math.cos(x * 3 + j * 3) * 0.1 + sign * (5 - j) * 0.005;
          const pt = top.clone().lerp(a.clone().lerp(b, t), 1 - j * shelf * 0.22);
          pt.y += 0.002;
          return pt;
        };
        for (let j = 0; j < 5; j++) {
          const u = edge(j, -1),
            v = edge(j + 1, 1);
          vertex(u, crack);
          vertex(edge(j + 1, -1), crack);
          vertex(v, crack);
          vertex(v, crack);
          vertex(edge(j, 1), crack);
          vertex(u, crack);
        }
      }
    }
    layer(0.055, 0.98, 0xffc68a);
    layer(shelf - 0.1, 1, 0xc56941);
    layer(shelf, 0.94, 0x873f2d);
    layer(shelf + 0.085, 1.01, 0xe18a50);
    layer(shelf + 0.52, 0.98, 0xb24c32);
    layer(shelf + 0.68, 0.88, 0x74342a);
    layer(shelf + 0.79, 1.04, 0xc6683b);
    layer(2.36, 1.09, 0x883e33);
    layer(4.3, 1.16, 0x6f3934);
    layer(7, 1.28, 0x483138);
    layer(11, 1.47, 0x38353b);

    // Wind-blown gravel rests in small clusters on the exposed caps.
    if (y < -1.5 || x < -6 || x > 23) return;
    for (let k = 0; k < 3; k++) {
      const u = jitter() * 0.53,
        v = jitter() * 0.53;
      for (let i = 0; i < 7; i++) {
        const r = (0.03 + random() * 0.18) / Math.sqrt(i + 1);
        const p = new V(x + rx * (u + jitter() * 0.19), y + 0.012, z + rz * (v + jitter() * 0.19));
        part(
          stone,
          [0xa85338, 0xe8874a, 0xffc180][i % 3],
          p,
          new V(r, r * 0.72, r * 1.22),
          new T.Quaternion().setFromEuler(new T.Euler(random(), random(), random())),
        );
      }
    }
  }

  // Near the start the launch deck sits against a shelf. Farther along the
  // route, the two rims periodically recede to reveal the track below.
  bluff(-3.53, -0.38, 0.21, 1.84, 1.85);
  bluff(-4.9, 1.46, 0.56, 1.28, 1.68);
  bluff(-3.33, 1.72, -0.79, 1.38, 1.15);
  bluff(-2.32, -2.99, 0.51, 1.74, 1.1);
  bluff(-0.63, -3.42, 0.05, 1.2, 1.36);
  bluff(0.7, -3.34, -0.58, 0.93, 1.1);
  bluff(4.87, -3.43, 0.24, 1.38, 1.27);
  bluff(4.57, 3.38, 0.04, 1.22, 1.22);
  for (const side of [-1, 1]) {
    for (let x = 6; x < 18; x += 1.38 + random()) {
      const height = jitter() * 0.95 - 0.13;
      const radius = 0.95 + random() * 0.55;
      bluff(x, side * (2.23 + radius + random() * 1.54), height, 0.92 + random() * 0.8, radius);
    }
    for (let x = -14; x < 31; x += 1.83 + random()) {
      bluff(x, side * (6.61 + jitter() * 0.71), 0.4 + jitter() * 1.1, 1.85, 2.79);
      bluff(x + 0.8, side * 11.1, 1.36 + jitter(), 2.87, 3.62);
    }
  }
  for (const x of [-8.2, 20.6, -13.5, 26.4]) {
    for (let z = -4; z < 6; z += 2.82) bluff(x, z, 0.5 + jitter(), 3.26, 2.53);
  }
  const rock = new T.BufferGeometry();
  rock.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  rock.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  rock.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  rock.computeVertexNormals();
  const cliffs = new T.Mesh(rock, finish({ vertexColors: true, map: texture(random, false) }));
  cliffs.castShadow = cliffs.receiveShadow = true;
  group.add(cliffs);

  const dark = 0x28383d,
    steel = 0x447b7c,
    oxidized = 0x6ca29a,
    gold = 0xffb33f;
  function yucca(x: number, y: number, z: number) {
    for (let i = 0; i < 20; i++) {
      const angle = i * 2.4;
      const len = random() * 0.2 + 0.085;
      const rise = random() * 0.16 + 0.1;
      const p = new V(x + Math.cos(angle) * len, y + rise, z + Math.sin(angle) * len);
      const base = new V(x, y - 0.03, z);
      const q = new T.Quaternion().setFromUnitVectors(up, new V().subVectors(p, base).normalize());
      part(
        stone,
        [0x686637, 0xb5ae5b, 0x768353, 0xe2c765][i % 4],
        base.lerp(p, 0.5),
        new V(0.05, len + rise, 0.048),
        q,
      );
    }
  }
  yucca(-2.33, 0.21, 0.33);
  yucca(-3.95, 0.56, 1.14);
  yucca(-1.59, 0.51, -2.67);
  yucca(-0.12, 0.05, -2.71);
  yucca(4.55, 0.24, -2.71);
  yucca(4.23, 0.04, 2.95);

  // Pipe run and bolted saddle brackets at the mouth of the mine.
  for (const offset of [0, 0.38]) {
    const x = -3.56 + offset;
    const paint = offset ? 0xc16132 : steel;
    bar(paint, new V(x, 0.61, -5), new V(x, 0.61, 1.08), 0.24, true);
    for (let i = 0; i < 7; i++) {
      const elbow = (a: number) => new V(x, 0.34 + Math.cos(a) * 0.27, 1.08 + Math.sin(a) * 0.27);
      bar(paint, elbow((i * Math.PI) / 14 - 0.057), elbow(((i + 1) * Math.PI) / 14 + 0.057), 0.24, true);
    }
    bar(paint, new V(x, 0.34, 1.35), new V(x, -0.8, 1.35), 0.24, true);
    for (const [h, diameter, color] of [
      [-0.48, 0.28, dark],
      [-0.57, 0.31, oxidized],
      [-0.66, 0.34, dark],
    ]) {
      bar(color, new V(x, h + 0.05, 1.35), new V(x, h - 0.05, 1.35), diameter, true);
    }
    for (const z of [-2.04, -0.87, 0.64]) {
      bar(dark, new V(x, 0.61, z - 0.069), new V(x, 0.61, z + 0.069), 0.295, true);
      bar(oxidized, new V(x, 0.61, z - 0.04), new V(x, 0.61, z + 0.04), 0.308, true);
    }
  }
  block(steel, -3.37, -0.75, 1.35, 1.08, 0.2, 0.53);
  for (const x of [-3.81, -2.93]) {
    for (const z of [1.18, 1.52]) block(dark, x, -0.62, z, 0.07, 0.065, 0.07);
  }
  for (const z of [-2.04, -0.87, 0.64]) {
    block(dark, -3.37, 0.31, z, 1.13, 0.25, 0.22);
    block(oxidized, -3.37, 0.44, z, 1.17, 0.07, 0.28);
    for (const x of [-3.86, -2.88]) block(dark, x, 0.49, z, 0.085, 0.07, 0.085);
  }
  // An isolation valve on the feed line.
  const spindle = new V(-3.18, 0.91, 0.04);
  bar(dark, new V(-3.18, 0.56, 0.04), spindle, 0.13, true);
  const wheel = (a: number) =>
    new V(spindle.x + Math.cos(a) * 0.19, spindle.y, spindle.z + Math.sin(a) * 0.19);
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16;
    bar(0xc63523, wheel(a - 0.035), wheel(a + tau / 16 + 0.035), 0.047, true);
    if (i % 4 === 0) bar(0xc63523, spindle, wheel(a), 0.038, true);
  }
  block(gold, spindle.x, spindle.y + 0.022, spindle.z, 0.064, 0.052, 0.064);

  // The feed continues along the rim, crossing gullies on wire supports.
  const pylons = [
    new V(4.94, 0.24, -2.82),
    new V(7.54, 0.34, -3.1),
    new V(9.52, -0.43, -3.34),
    new V(13.61, -0.01, -3.88),
    new V(15.68, -0.82, -3.2),
    new V(17.23, 0.22, -3.4),
  ];
  pylons.forEach(({ x, y, z }, i) => {
    block(steel, x, y, z, 0.49, 0.15, 0.44);
    block(dark, x, (y + 1) / 2, z, 0.16, 1 - y, 0.16);
    block(oxidized, x, 1, z, 0.16, 0.1, 0.53);
    for (const side of [-1, 1]) {
      const pin = new V(x, 1.06, z + side * 0.18);
      part(tube, gold, pin, new V(0.1, 0.11, 0.1));
      if (!i) continue;
      const prev = pylons[i - 1].clone().setY(pin.y);
      prev.z += side * 0.18;
      let start = prev;
      for (let k = 1; k <= 10; k++) {
        const p = prev.clone().lerp(pin, k / 10);
        p.y -= 0.46 * Math.sin((Math.PI * k) / 10);
        bar(dark, start, p, 0.024);
        start = p;
      }
    }
  });
  for (const x of [18.53, 19.83]) {
    block(dark, x, 1.33, -0.5, 1.22, 0.16, 1.22);
    for (const [bottom, top, width, paint] of [
      [1.4, 1.92, 1.07, steel],
      [1.92, 2.06, 1.13, gold],
      [2.06, 2.11, 1.05, oxidized],
    ]) {
      bar(paint, new V(x, bottom, -0.5), new V(x, top, -0.5), width, true);
    }
    bar(dark, new V(x, 2.1, -0.5), new V(x, 2.16, -0.5), 0.46, true);
    for (let j = -2; j <= 2; j++) block(steel, x, 2.17, -0.5 + 0.08 * j, j % 2 ? 0.36 : 0.3, 0.035, 0.03);
  }
  yucca(18.43, 1.33, 0.56);
  yucca(19.23, 0.86, 1.97);
  yucca(9.31, -0.43, -3.15);

  // Narrow catwalks and trestles farther down the gorge are deliberately
  // smaller, dimmer and less saturated than the playable platforms.
  function catwalk(y: number, path: number[][]) {
    const points = path.map(([x, z]) => new V(x, y, z));
    points.forEach((p, i) => {
      block(dark, p.x, y - 0.075, p.z, 0.67, 0.12, 0.67);
      block(oxidized, p.x, y, p.z, 0.63, 0.044, 0.63);
      for (const side of [-1, 1]) {
        block(dark, p.x + side * 0.22, y - 2.5, p.z, 0.074, 5, 0.074);
        bar(steel, new V(p.x + side * 0.22, y, p.z), new V(p.x - side * 0.22, y - 0.71, p.z), 0.044);
        block(gold, p.x + side * 0.25, y + 0.03, p.z + side * 0.25, 0.068, 0.062, 0.068);
      }
      if (!i) return;
      const a = points[i - 1],
        length = p.distanceTo(a);
      const dir = new V().subVectors(p, a).normalize();
      const across = new V(-dir.z, 0, dir.x);
      const rotation = new T.Quaternion().setFromAxisAngle(up, -Math.atan2(dir.z, dir.x));
      const center = new V().lerpVectors(a, p, 0.5);
      part(box, steel, center.clone().addScaledVector(up, -0.09), new V(length, 0.11, 0.46), rotation);
      const count = Math.max(1, Math.ceil((length - 0.55) / 0.25));
      for (let k = 0; k < count; k++) {
        const d = (length - 0.55) / count;
        const pos = a.clone().addScaledVector(dir, 0.275 + d * (k + 0.5));
        part(box, 0xbdaf88, pos.addScaledVector(up, -0.026), new V(d - 0.012, 0.038, 0.42), rotation);
      }
      for (const s of [-1, 1]) {
        const start = a
          .clone()
          .addScaledVector(across, s * 0.21)
          .addScaledVector(dir, 0.28);
        const end = p
          .clone()
          .addScaledVector(across, s * 0.21)
          .addScaledVector(dir, -0.28);
        const height = new V(0, 0.2, 0);
        const posts = Math.ceil(length / 0.42);
        for (let k = 0; k <= posts; k++) {
          const foot = start.clone().lerp(end, k / posts);
          bar(gold, foot, foot.clone().add(height), 0.018);
        }
        bar(gold, start.add(height), end.add(height), 0.023);
      }
    });
  }
  catwalk(-3.85, [
    [-4, 1.6],
    [-1.55, 1.6],
    [-0.58, 0.64],
    [1.1, 0.64],
    [2.1, 1.65],
    [4.52, 1.65],
    [5.65, 0.51],
    [8.14, 0.51],
    [9.69, 2.06],
    [12.2, 2.06],
    [13.47, 0.79],
    [18.56, 0.79],
  ]);
  catwalk(-3.22, [
    [-1.8, -3.65],
    [1.53, -3.65],
    [2.31, -2.87],
    [6.49, -2.87],
    [7.75, -4.13],
    [9.96, -4.13],
    [11.13, -2.96],
    [13.89, -2.96],
    [15.14, -4.21],
    [18, -4.21],
  ]);

  const enamel = finish();
  for (const { geometry, matrices, colors } of parts) {
    const mesh = new T.InstancedMesh(geometry, enamel, matrices.length);
    matrices.forEach((matrix, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, colors[i]);
    });
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
