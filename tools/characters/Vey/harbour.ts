import * as T from 'three';

type Point = [number, number, number];
type Level = [y: number, radiusX: number, radiusZ?: number, dx?: number, dz?: number];

// A disused packet landing. Coordinates inside the group are aligned with
// the main camera. No lights or fog are applied to the character.
export function harbour(scene: T.Scene) {
  const quay = new T.Group();
  quay.name = 'The packet landing';
  quay.rotation.y = Math.atan2(4, 11.8);
  scene.add(quay);
  const { cos, sin, PI } = Math;
  let seed = 1842;
  const dice = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const colour = (c: number) => new T.Color(c);
  const tint = new T.Vector3(1, 1, 1);
  const haze = colour(0xb1bda6);
  const palette = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < palette.length; i += 4) {
    palette[i] = dice() * 256;
    palette[i + 1] = dice() * 256;
    palette[i + 2] = dice() * 256;
    palette[i + 3] = 255;
  }
  const grain = new T.DataTexture(palette, 128, 128);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.needsUpdate = true;

  // The sky and tidal flats share a horizon colour. The stretched bands
  // in the water are fixed to the surface, including when seen from above.
  function air(water: boolean) {
    const surface = new T.Mesh(
      water ? new T.PlaneGeometry(225, 225).rotateX(-PI / 2) : new T.SphereGeometry(126, 28, 16),
      new T.ShaderMaterial({
        uniforms: { grain: { value: grain }, haze: { value: haze }, tint: { value: tint } },
        side: T.DoubleSide,
        vertexShader: `
          varying vec3 p;
          void main(){
            p=position;
            gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          }`,
        fragmentShader: `
          varying vec3 p;
          uniform sampler2D grain;
          uniform vec3 haze;
          uniform vec3 tint;
          float n(vec2 v) {
            vec2 t = smoothstep(0.,1.,fract(v));
            vec2 g = floor(v)+.5;
            return mix(mix(texture2D(grain,g/128.).r,texture2D(grain,(g+vec2(1,0))/128.).r,t.x),
                       mix(texture2D(grain,(g+vec2(0,1))/128.).r,texture2D(grain,(g+1.)/128.).r,t.x),t.y);
          }
          void main(){
            ${
              water
                ? `
            vec2 q=floor(p.xz*9.)/9.;
            vec2 v=q*vec2(.68,3.2);
            float chop=.56*n(v*.31)+.29*n(v)+.15*n(v*2.);
            float line=step(.68,chop)+.55*step(.79,chop);
            float reflection=smoothstep(.986,1.,dot(normalize(p.xz),normalize(vec2(.178,-1.))));
            vec3 ink=mix(vec3(.024,.046,.049),vec3(.157,.201,.177),floor(8.*chop)/8.);
            ink+=vec3(.052,.05,.041)*line+vec3(.19,.17,.101)*reflection*line;
            vec3 c=mix(ink,haze,smoothstep(5.,80.,length(p.xz)));
            `
                : `
            vec3 dir=normalize(p);
            vec2 q=floor(vec2(atan(dir.x,-dir.z),dir.y)*600.)/600.;
            float cloud=.57*n(q*vec2(5.,9.))+.28*n(q*vec2(16.,33.))+.15*n(q*vec2(61.,110.));
            float height=smoothstep(-.012,.55,dir.y);
            vec3 c=mix(haze,vec3(.057,.127,.137),height);
            c+=smoothstep(.0,.32,dir.y)*(floor(cloud*42.)/42.-.52)*.31;
            float d=length(q-vec2(.172,.176));
            c+=vec3(.23,.153,.069)*exp(-13.*d)+vec3(.26,.253,.175)*step(d,.027)*smoothstep(.22,.51,cloud);
            `
            }
            gl_FragColor=vec4(c*tint,1.);
            #include <colorspace_fragment>
          }`,
      }),
    );
    if (water) surface.position.y = -1.27;
    quay.add(surface);
  }
  air(false);
  air(true);

  // Batch the landing, offshore buildings and islands as one vertex-lit
  // mesh. Small variations in the blocks break up the faceted silhouettes.
  const pos: number[] = [],
    rgb: number[] = [],
    uv: number[] = [];
  const sun = new T.Vector3(0.52, 0.88, -0.27).normalize();
  let offshore = true;
  function quad(a: Point, b: Point, c: Point, d: Point, ink: number, light = 1) {
    const n = new T.Triangle(new T.Vector3(...a), new T.Vector3(...b), new T.Vector3(...c)).getNormal(
      new T.Vector3(),
    );
    const tint = colour(ink).multiplyScalar(light * (0.56 + 0.49 * Math.max(0, n.dot(sun))));
    for (const p of a === d ? [a, b, c] : [a, b, d, b, c, d]) {
      const r = Math.hypot(p[0], p[2]);
      const veil = Math.min(
        0.992,
        1 - Math.exp(-0.00086 * Math.max(0, r - 6) ** 2) + (r > 15 ? Math.max(0, 0.16 - p[1] * 0.039) : 0),
      );
      const k = tint.clone().lerp(haze, veil);
      pos.push(...p);
      rgb.push(k.r * 1.12, k.g * 1.12, k.b * 1.12);
      if (offshore) uv.push(0.5 / 128, 0.5 / 128);
      else if (Math.abs(n.y) > 0.68) uv.push(p[0] / 4, p[2] / 4);
      else uv.push((Math.abs(n.x) > 0.68 ? p[2] : p[0]) / 4, p[1] / 4);
    }
  }
  function ring(x: number, y: number, z: number, w: number, d: number, sides = 4, turn = 0): Point[] {
    return Array.from({ length: sides }, (_, i) => {
      const a = ((i + 0.5) * PI * 2) / sides + turn;
      return [x + w * cos(a), y, z + d * sin(a)];
    });
  }
  function stack(x: number, z: number, levels: Level[], ink: number, sides = 4, turn = 0) {
    let last: Point[] = [];
    for (const [y, w, d = w, dx = 0, dz = 0] of levels) {
      const k = sides === 4 ? Math.SQRT2 : 1;
      const row = ring(x + dx, y, z + dz, w * k, d * k, sides, turn);
      last.forEach((p, i) => {
        const j = (i + 1) % sides;
        quad(p, row[i], row[j], last[j], ink, 0.84 + dice() * 0.27);
      });
      last = row;
    }
    for (let i = 2; i < sides; i++) quad(last[0], last[i], last[i - 1], last[0], ink);
  }
  function beam(a: Point, b: Point, r: number, ink: number) {
    const v = new T.Vector3(...a),
      w = new T.Vector3(...b);
    const dir = w.clone().sub(v).normalize();
    const side = dir
      .clone()
      .cross(Math.abs(dir.y) < 0.9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0))
      .setLength(r);
    const up = dir.clone().cross(side);
    const dx = [side, up, side.clone().negate(), up.clone().negate()];
    const p = dx.map((d) => v.clone().add(d).toArray());
    const q = dx.map((d) => w.clone().add(d).toArray());
    for (let i = 0; i < 4; i++) quad(p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i], ink);
  }

  // The far shore drops away in front of the camera.
  for (let i = 0; i < 40; i++) {
    const a = (i * PI) / 20;
    const r = 58 + dice() * 22;
    const x = sin(a) * r,
      z = -cos(a) * r;
    const h = (2 + dice() * 8) * (1 - 0.91 * Math.pow(Math.max(0, cos(a)), 23));
    stack(
      x,
      z,
      [
        [-2, 14, 9],
        [h * 0.77, 10, 7],
        [h, 8, 6, 1],
      ],
      0x423d39,
      8,
      a,
    );
    if (i > 2 && i < 38) {
      for (let j = 0; j < 5; j++) {
        const w = 1 + dice() * 2.4,
          y = h + 1 + dice() * 6;
        stack(
          x + dice() * 9 - 4,
          z,
          [
            [-2, w],
            [y, w],
            [y + 0.87 * w, w * 0.17, w],
          ],
          0x38342c,
        );
      }
      if (i % 3 === 0)
        stack(
          x,
          z,
          [
            [-2, 1.55],
            [h + 7, 1.1],
            [h + 9, 1.4],
            [h + 13, 0.07],
          ],
          0x282524,
          6,
        );
    }
  }

  // Broken arcades, a row of chimneys and the crooked signal belfry.
  function arcade(x: number, z: number, dx: number, dz: number, count: number) {
    const pier = (k: number, y: number, offset: number): Point => [x + dx * k, y, z + dz * k + offset];
    for (let i = 0; i <= count; i++) {
      stack(
        x + dx * i,
        z + dz * i,
        [
          [-2, 1.38, 1.6],
          [1, 1.02, 1.28],
          [4, 0.96, 1.3],
          [4.2, 1.19, 1.4],
          [4.45, 1.19, 1.4],
          [4.46, 0.79, 1.2],
          [6.95, 0.69, 1.2],
          [i === 0 ? 6.99 : 7.45, 0.69, 1.2],
        ],
        0x433b34,
      );
      if (i === count) break;
      for (let j = 0; j < 8; j++) {
        const a = (j * PI) / 8,
          b = ((j + 1) * PI) / 8;
        const u = i + 0.5 - 0.46 * cos(a),
          v = i + 0.5 - 0.46 * cos(b);
        const y = 3.6 + 2.9 * sin(a),
          h = 3.6 + 2.9 * sin(b);
        const fringe = i === 0 && j < 3 ? 0.15 * (3 - j) : 0;
        for (const d of [-1.22, 1.22]) {
          quad(
            pier(u, y, d),
            pier(v, h, d),
            pier(v, 7.43 - fringe, d),
            pier(u, 7.43 - fringe, d),
            0x484441,
            0.8 + dice() * 0.33,
          );
          const cap = d * 1.014;
          quad(pier(u, y, cap), pier(v, h, cap), pier(v, h + 0.35, cap), pier(u, y + 0.35, cap), 0x675d52);
        }
        quad(
          pier(u, 7.43 - fringe, -1.22),
          pier(u, 7.43 - fringe, 1.22),
          pier(v, 7.43 - fringe, 1.22),
          pier(v, 7.43 - fringe, -1.22),
          0x676153,
        );
        quad(pier(u, y, -1.22), pier(u, y, 1.22), pier(v, h, 1.22), pier(v, h, -1.22), 0x24201c);
      }
      beam(pier(i + (i === 0 ? 0.27 : 0), 7.51, 0), pier(i + 1, 7.51, 0), 0.19, 0x363635);
      for (const k of [0.38, 0.64, 0.9]) beam(pier(i + k, 7.35, 0.69), pier(i + k, 7.92, 0.69), 0.08, 0x302f28);
      beam(pier(i + 0.37, 7.85, 0.69), pier(i + 0.91, 7.85, 0.69), 0.053, 0x312b27);
    }
  }
  arcade(6.55, -28, 8.9, 1.55, 4);
  arcade(-20, 31, 9.1, -1.5, 5);
  const wall = 0x564033,
    roof = 0x282c28;
  function belfry(x: number, z: number) {
    stack(
      x,
      z,
      [
        [-2, 5.7, 4],
        [0.46, 4.9, 3.6],
        [0.93, 4.7, 3.3],
      ],
      0x302b29,
      8,
    );
    stack(
      x,
      z,
      [
        [0.6, 1.6],
        [1.4, 1.6],
        [1.7, 1.21],
        [6.8, 0.99, 0.99, -0.26],
        [6.89, 1.22, 1.22, -0.26],
        [7.22, 1.22, 1.22, -0.26],
      ],
      wall,
    );
    for (const dx of [-1, 1])
      for (const dz of [-1, 1]) {
        beam([x + dx - 0.26, 7.1, z + dz], [x + dx - 0.42, 9.12, z + dz], 0.2, 0x342d26);
      }
    for (const dx of [-0.61, 0.14])
      stack(
        x + dx,
        z + 1.05,
        [
          [4.91, 0.15, 0.13],
          [5.94, 0.15, 0.13],
          [6.15, 0.01, 0.13],
        ],
        0x171513,
      );
    stack(
      x - 0.35,
      z,
      [
        [7.58, 0.69],
        [7.77, 0.69],
        [7.95, 0.5],
        [8.69, 0.43],
        [8.88, 0.14],
        [9.2, 0.1],
      ],
      0x28231e,
      8,
    );
    stack(
      x - 0.42,
      z,
      [
        [9, 1.48],
        [9.23, 1.45],
        [10.06, 0.66, 0.66, -0.2],
        [12.64, 0.05, 0.05, -0.33],
      ],
      roof,
    );
    beam([x - 0.75, 12.25, z], [x - 0.73, 13.75, z], 0.078, roof);
    beam([x - 1.42, 13.47, z], [x - 0.09, 13.42, z], 0.071, roof);
    stack(
      x - 2.45,
      z,
      [
        [-1, 1.5],
        [3.55, 1.55],
        [4.93, 0.13, 1.65],
      ],
      wall,
    );
    stack(
      x + 2.47,
      z,
      [
        [-1, 1.33],
        [2.68, 1.33],
        [3.69, 1.36, 0.14],
      ],
      wall,
    );
    for (const dx of [-3.26, -2.48, -1.7]) {
      const a = x + dx,
        d = z + 1.572;
      quad(
        [a - 0.15, 1.92, d],
        [a + 0.15, 1.92, d],
        [a + 0.15, 2.67, d],
        [a - 0.15, 2.67, d],
        dx === -2.48 ? 0xe2a15a : 0x181715,
      );
      beam([a - 0.19, 2.37, d + 0.01], [a + 0.19, 2.37, d + 0.01], 0.054, roof);
    }
    beam([x - 4.09, 3.55, z + 1.61], [x - 2.45, 5.02, z + 1.69], 0.078, roof);
    beam([x - 2.45, 5.02, z + 1.69], [x - 0.81, 3.55, z + 1.61], 0.078, roof);
    for (const dx of [-3.5, -2.4, 2, 3.1]) {
      const h = dx < 0 ? 5.9 + dice() * 2 : 4.16 + dice();
      stack(
        x + dx,
        z - 0.41,
        [
          [1, 0.34],
          [h, 0.22],
          [h + 0.2, 0.29],
          [h + 0.44, 0.29],
        ],
        0x34312d,
        6,
      );
    }
  }
  belfry(-7.21, -35.5);
  belfry(15.53, 27.5);

  function sag(a: Point, b: Point, bow: number, r: number) {
    let last = a;
    for (let j = 1; j <= 10; j++) {
      const k = j / 10;
      const next: Point = [
        a[0] + k * (b[0] - a[0]),
        a[1] + k * (b[1] - a[1]) - 4 * bow * k * (1 - k),
        a[2] + k * (b[2] - a[2]),
      ];
      beam(last, next, r, 0x201c16);
      last = next;
    }
  }
  function line(posts: Point[]) {
    posts.forEach(([x, y, z], i) => {
      const lean = dice() * 0.8 - 0.4;
      beam([x + lean, -2, z], [x, y + 0.47, z], 0.168, 0x3c3526);
      beam([x - 1.3, y - 0.1, z], [x + 1.3, y, z], 0.13, 0x3c3526);
      for (const offset of [-1, 0.98]) {
        beam([x + offset, y - 0.12, z], [x + offset, y + 0.23, z], 0.09, 0x26221c);
        if (i > 0) {
          const [a, b, c] = posts[i - 1];
          sag([x + offset, y + 0.19, z], [a + offset, b + 0.19, c], offset < 0 ? 1.6 : 1.1, 0.037);
        }
      }
    });
  }
  line([
    [-24, 10, 1],
    [-11.7, 7.9, -18],
    [-8.8, 6.7, -34],
  ]);
  line([
    [28, 6, -11],
    [17, 5, -18],
    [15.45, 4, -25],
  ]);
  line([
    [-17, 9, 30],
    [-6, 8.5, 22],
    [4, 10, 35],
    [15, 7, 28],
  ]);

  // Irregular ashlar blocks and low, gorse-covered shoals.
  offshore = false;
  const stone = [0x74705e, 0x6a685c, 0x7a7868, 0x797668, 0x686856, 0x77725e];
  function grass(x: number, y: number, z: number, length: number) {
    const c = dice() < 0.48 ? 0x808055 : 0x6f7143;
    for (let i = 0; i < 7; i++) {
      const u = x + dice() * 0.27 - 0.13,
        v = z + dice() * 0.27 - 0.13;
      const h = length * (0.56 + dice() * 0.86),
        dx = (dice() - 0.5) * h,
        dz = (dice() - 0.5) * h;
      quad(
        [u - 0.034, y, v],
        [u + 0.038, y, v + 0.014],
        [u + dx, y + h, v + dz],
        [u + dx - 0.034, y + h * 0.86, v + dz],
        c,
        0.8 + dice() * 0.44,
      );
    }
  }
  for (let i = 0; i < 24; i++) {
    const a = ((i + dice()) * PI) / 12;
    if (cos(a) > 0.72 || cos(a) < -0.9) continue;
    const r = 21 + dice() * 12,
      x = r * sin(a),
      z = -r * cos(a),
      h = 0.1 + dice() * 3;
    stack(
      x,
      z,
      [
        [-2, 7, 5],
        [-0.97, 6.7, 4.84, 0.38],
        [h - 0.44, 5, 2.9],
        [h, 4.8, 2.77],
      ],
      0x383831,
      7,
      a,
    );
    stack(
      x,
      z,
      [
        [h - 0.38, 5.04, 2.91],
        [h + 0.15, 4.6, 2.57],
      ],
      0x555433,
      7,
      a,
    );
    for (let k = 0; k < 8; k++) {
      const t = a + (k * PI) / 4,
        width = 0.58 + 1.02 * cos(t * 5) ** 2;
      const u = x + 4.72 * cos(t),
        v = z + 2.93 * sin(t);
      const rise = (h + 1.45) * sin(a * 3 + t * 5) ** 2 - 1.13;
      stack(
        u,
        v,
        [
          [-2, width + 0.91, width + 0.26],
          [rise - 0.41, width + 0.17, width],
          [rise, width * 0.69, width * 0.8, -0.44],
        ],
        0x46433a,
        5,
        t,
      );
    }
    for (let j = 0; j < 15; j++) {
      const u = x + dice() * 5 - 2.5,
        v = z + dice() * 2 - 1;
      grass(u, h + 0.1, v, 0.47);
      if (j % 4 === 0)
        stack(
          u,
          v,
          [
            [h, 0.81],
            [h + dice() * 0.94, 0.6, 0.54, 0.31],
          ],
          0x49473d,
          6,
          a,
        );
    }
  }
  for (const [x, z] of [
    [-11.7, -18],
    [12.2, -13.2],
  ]) {
    stack(
      x,
      z,
      [
        [-2, 4.18, 2.6],
        [0.45, 3.5, 2.04],
        [0.79, 3.1, 1.86],
      ],
      0x47463c,
      7,
    );
    stack(
      x,
      z,
      [
        [0.63, 3.32, 1.98],
        [0.91, 3.11, 1.85],
      ],
      0x606141,
      7,
    );
    for (let j = 0; j < 28; j++) grass(x + dice() * 4 - 2, 0.89, z + dice() * 1.8 - 0.9, 0.37);
    for (let j = 0; j < 8; j++)
      stack(
        x + 3.45 * cos(j * 0.79),
        z + 2 * sin(j * 0.79),
        [
          [-2, 1.4],
          [dice() * 1.6 - 0.91, 0.85, 0.88],
        ],
        0x47453c,
        6,
        j,
      );
  }
  const pierStart = pos.length / 3;
  stack(
    0,
    2.91,
    [
      [-2, 4.27, 6.9],
      [-0.085, 4.14, 6.9],
    ],
    0x403d31,
  );
  for (let i = 0; i < 12; i++) {
    const z = 10.69 + 2.5 * i;
    stack(
      0,
      z,
      [
        [-2, 2.63, 1.25],
        [-0.025, 2.51, 1.25],
      ],
      0x5b5846,
    );
    if (i % 3 === 1)
      for (const s of [-1, 1])
        stack(
          s * 2.21,
          z,
          [
            [-0.2, 0.2],
            [0.96, 0.15],
          ],
          0x2e2c23,
        );
  }
  for (let row = 0; row < 26; row++) {
    const z = -3.73 + row * 0.524;
    for (let x = -4.11; x < 4.1;) {
      const end = Math.min(4.12, x + 0.47 + dice() * 0.72);
      const w = (end - x) * 0.5,
        u = (x + end) * 0.5;
      const y = Math.abs(u) < 3.7 && Math.abs(z) < 3.4 ? 0 : dice() * 0.023 - 0.016;
      const col = stone[Math.floor(dice() * stone.length)];
      stack(
        u,
        z,
        [
          [-0.146, w, 0.258],
          [y - 0.036, w - 0.005, 0.256],
          [y, Math.max(0.01, w - 0.03), 0.236],
        ],
        col,
      );
      x = end;
    }
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 11; j++) {
      const z = -3.35 + j * 1.23;
      stack(
        s * 3.99,
        z,
        [
          [-0.4, 0.27, 0.6],
          [0.135 + dice() * 0.045, 0.264, 0.59],
        ],
        0x615e4b,
      );
    }
    for (let i = 0; i < 51; i++)
      grass(s * (3.22 + 0.6 * dice()), -0.022, dice() * 11 - 3.85, 0.16 + dice() * 0.22);
    for (let j = 0; j < 3; j++) {
      const z = j * 5 - 3.4;
      stack(
        s * 3.97,
        z,
        [
          [0, 0.23],
          [0.63, 0.17],
          [0.71, 0.21],
          [0.84, 0.2],
          [0.91, 0.13],
        ],
        0x35322c,
        7,
      );
      if (j > 0) sag([s * 3.97, 0.61, z - 5], [s * 3.97, 0.61, z], 0.44, 0.026);
    }
  }
  for (let i = 0; i < 18; i++) grass((dice() - 0.5) * 7.36, -0.018, -3.82 + dice() * 0.13, 0.12 + dice() * 0.21);

  // A tiled, nearest sampled stone wash, with mineral flecks and moss.
  const wash = new Uint8Array(palette.length);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const n = (k: number) => palette[4 * (Math.floor(y / k) * 128 + Math.floor(x / k))] / 255;
      const i = (y * 128 + x) * 4;
      const w = 0.36 * n(1) + 0.27 * n(2) + 0.19 * n(4) + 0.1 * n(8) + 0.08 * n(16);
      const moss = w < 0.33;
      const f = Math.min(255, 124 + 142 * w);
      wash[i] = moss ? f * 0.78 : f;
      wash[i + 1] = moss ? f * 0.95 : f;
      wash[i + 2] = moss ? f * 0.6 : f;
      wash[i + 3] = 255;
    }
  // Sample a neutral texel on distant silhouettes. This keeps them soft
  // when the user zooms and the fog should conceal surface detail.
  wash.set([228, 228, 228, 255]);
  const map = new T.DataTexture(wash, 128, 128);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.NearestMipmapLinearFilter;
  map.needsUpdate = true;
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  const stoneWash = new T.MeshBasicMaterial({ map, side: T.DoubleSide, vertexColors: true });
  // At narrow aspect ratios the orbit passes behind the distant telegraph
  // poles and belfries. Cut only the scenery on the camera side of the pier.
  const cutaway = new T.Plane();
  cutaway.constant = 9;
  const distant = stoneWash.clone();
  distant.clippingPlanes = [cutaway];
  geo.addGroup(0, pierStart, 0);
  geo.addGroup(pierStart, pos.length / 3 - pierStart, 1);
  const scenery = new T.Mesh(geo, [distant, stoneWash]);
  scenery.onBeforeRender = (_renderer, _scene, camera) => {
    cutaway.normal.set(-camera.position.x, 0, -camera.position.z).normalize();
  };
  quay.add(scenery);

  const fade = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 64 * 64; i++) {
    const d = Math.hypot((i % 64) - 31.5, Math.floor(i / 64) - 31.5) / 32;
    fade[4 * i + 3] = 255 * Math.pow(Math.max(0, 1 - d * d), 2.5);
  }
  const shade = new T.DataTexture(fade, 64, 64);
  shade.magFilter = shade.minFilter = T.LinearFilter;
  shade.needsUpdate = true;
  const shadows = new T.Group();
  shadows.rotation.y = -quay.rotation.y;
  quay.add(shadows);
  const patch = new T.PlaneGeometry(1, 1);
  const materials = [0.54, 0.75].map(
    (opacity) => new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false, opacity }),
  );
  function shadow(x: number, z: number, w: number, d: number, local = false) {
    const spot = new T.Mesh(patch, materials[+local]);
    spot.rotation.x = -PI / 2;
    spot.position.set(x, 0.009, z);
    spot.scale.set(w, d, 1);
    shadows.add(spot);
    return spot;
  }
  // Extract contact shadows from the soles, claw tips, train and staff of the
  // selected export. The hands and the bell are free to move above them.
  return (actor: T.Object3D, light: [number, number, number]) => {
    tint.set(...light);
    stoneWash.color.setRGB(...light);
    distant.color.copy(stoneWash.color);
    shadows.clear();
    actor.updateMatrixWorld(true);
    const feet: T.Vector3[] = [];
    const contacts: { mesh: T.Mesh; vertex: number; spot: T.Mesh }[] = [];
    actor.traverse((mesh) => {
      if (!(mesh instanceof T.Mesh) || !mesh.visible || mesh.parent instanceof T.Mesh) return;
      const attr = mesh.geometry.attributes.position;
      const v = new T.Vector3();
      for (let j = 0; j < attr.count; j++) {
        v.fromBufferAttribute(attr, j).applyMatrix4(mesh.matrixWorld);
        if (v.y > 0.103 || feet.some((f) => f.distanceToSquared(v) < 0.116)) continue;
        feet.push(v.clone());
        contacts.push({ mesh, vertex: j, spot: shadow(v.x, v.z, 0.86, 0.86, true) });
      }
    });
    const base = new T.Box3().setFromPoints(feet);
    const extent = base.getSize(new T.Vector3());
    shadow(0, 0, Math.max(3.1, extent.x * 1.43), Math.max(1.95, extent.z * 1.5));
    // Follow the heel, train, staff ferrule and individual mechanical feet.
    const point = new T.Vector3();
    return () => {
      actor.updateMatrixWorld();
      for (const { mesh, vertex, spot } of contacts) {
        mesh.getVertexPosition(vertex, point).applyMatrix4(mesh.matrixWorld);
        spot.position.set(point.x, 0.009, point.z);
        const falloff = 0.86 * (1 - T.MathUtils.smoothstep(point.y, 0.09, 0.74));
        spot.visible = falloff > 0;
        spot.scale.set(falloff, falloff, 1);
      }
    };
  };
}
