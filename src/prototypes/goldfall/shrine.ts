import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = T.Vector3;
const { sin, cos, PI } = Math,
  tau = 2 * PI;
const polar = (a: number, r: number, y: number) => new V(sin(a) * r, y, cos(a) * r);

export function shrine(scene: T.Scene) {
  let seed = 317;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const jitter = (v: number) => v * (rand() * 2 - 1);
  const pick = (palette: number[]) => palette[Math.floor(rand() * palette.length)];
  const gold = [0xffcc50, 0xffe595, 0xffca24, 0xffefae];
  const brass = 0xbc8742,
    edge = 0xffdfa1,
    patina = 0x355059,
    black = 0x17232f;
  const cube = new T.BoxGeometry(),
    gem = new T.SphereGeometry(0.5, 9, 6),
    leaf = new T.OctahedronGeometry(0.5),
    light = cube.clone();
  const pillar = new T.CylinderGeometry(0.5, 0.5, 1, 16);
  const dummy = new T.Object3D();
  const batches = new Map<T.BufferGeometry, { matrix: T.Matrix4; color: T.Color }[]>();
  function put(
    shape: T.BufferGeometry,
    p: T.Vector3,
    x: number,
    y: number,
    z: number,
    c: number,
    angle = 0,
    lean = 0,
    tilt = 0,
  ) {
    dummy.position.copy(p);
    dummy.scale.set(x, y, z);
    dummy.rotation.set(tilt, angle, lean, 'YXZ');
    dummy.updateMatrix();
    if (!batches.has(shape)) batches.set(shape, []);
    batches.get(shape)!.push({ matrix: dummy.matrix.clone(), color: new T.Color(c) });
  }
  // Turned metal profiles share a centre and contact surfaces with the glass.
  const turned: T.BufferGeometry[] = [];
  function tint(g: T.BufferGeometry, c: number) {
    const n = g.getAttribute('position').count,
      colors = new Float32Array(n * 3);
    const col = new T.Color(c);
    for (let i = 0; i < n; i++) col.toArray(colors, 3 * i);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    turned.push(g);
  }
  function lathe(c: number, ...profile: number[][]) {
    tint(
      new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        144,
      ),
      c,
    );
  }
  function torus(r: number, y: number, wire: number, c: number) {
    tint(new T.TorusGeometry(r, wire, 8, 144).rotateX(PI / 2).translate(0, y, 0), c);
  }
  lathe(
    black,
    [0, -1.25],
    [2.9, -1.25],
    [3.2, -1.16],
    [3.22, -1.03],
    [3, -0.94],
    [2.92, -0.8],
    [3.37, -0.64],
    [3.42, -0.54],
    [3.42, -0.06],
    [3.31, 0.02],
    [0, 0.02],
  );
  lathe(brass, [2.95, -1.23], [3.25, -1.16], [3.25, -1.1], [3.22, -1.04], [3.02, -0.99]);
  lathe(patina, [2.94, -0.9], [3.12, -0.77], [3.37, -0.69], [3.47, -0.59], [3.44, -0.52]);
  for (const [r, y, w, c] of [
    [3.24, -1.13, 0.038, edge],
    [3.19, -1.02, 0.029, brass],
    [3, -0.88, 0.035, edge],
    [3.42, -0.62, 0.07, brass],
    [3.44, -0.52, 0.025, edge],
    [3.43, -0.12, 0.032, brass],
    [3.41, -0.04, 0.06, edge],
    [3.33, 0.03, 0.059, brass],
    [3.29, 0.11, 0.025, edge],
  ])
    torus(r, y, w, c);
  for (let k = 0; k < 96; k++) {
    const a = (k * tau) / 96;
    for (const side of [-1, 1])
      put(cube, polar(a + side * 0.015, 3.43, -0.32), 0.023, 0.37, 0.033, brass, a, side * 0.65);
    put(
      k % 4 === 0 ? light : gem,
      polar(a, 3.45, -0.32),
      0.08,
      0.12,
      0.05,
      k % 4 === 0 ? 0xffdc80 : patina,
      a,
      PI / 4,
    );
    put(cube, polar(a, 3.07, -0.85), 0.05, 0.12, 0.09, brass, a);
  }
  // The foot casts a soft pool of reflected light onto the surface beneath it.
  const floor = new T.Mesh(
    new T.PlaneGeometry(17, 17),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
    varying vec2 v;
    void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;
    void main(){
      float r=length(v-.5)*17.;
      float f=smoothstep(2.7,3.5,r)*exp(-max(r-3.45,0.)*1.17);
      gl_FragColor=vec4(vec3(.035,.092,.126),f);
    }`,
    }),
  );
  floor.rotation.x = -PI / 2;
  floor.position.y = -1.255;
  scene.add(floor);
  const glassProfile = [
    [3.28, 0.03],
    [3.28, 4.36],
  ];
  for (let i = 1; i <= 48; i++)
    glassProfile.push([3.28 * cos((i * PI) / 96), 4.36 + 3.01 * sin((i * PI) / 96)]);
  const glass = new T.Mesh(
    new T.LatheGeometry(
      glassProfile.map(([x, y]) => new T.Vector2(x, y)),
      160,
    ),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
      varying vec3 n;
      void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
      fragmentShader: `
      varying vec3 n;
      void main(){
        vec3 v=normalize(n);
        float f=pow(1.-abs(v.z),4.);
        float strip=exp(-pow(abs(abs(v.x)-.93)*54.,2.))*.085;
        float glint=pow(max(dot(v,normalize(vec3(-.67,.61,.4))),0.),100.);
        gl_FragColor=vec4(vec3(.43,.78,1.),.002+f*.84+strip+glint*.61);
      }`,
    }),
  );
  scene.add(glass);
  lathe(
    brass,
    [0.68, 7.3],
    [0.63, 7.37],
    [0.42, 7.4],
    [0.23, 7.51],
    [0.15, 7.63],
    [0.03, 7.84],
    [0, 7.87],
  );
  torus(0.64, 7.34, 0.045, edge);
  torus(0.26, 7.51, 0.034, edge);
  // A repeating lancet arcade follows the rear curve of the garden.
  const stone = [0x526775, 0x465362, 0x787b76, 0x3c515d];
  const bays = 6,
    span = 0.52,
    radius = 2.78;
  for (let i = 0; i <= bays; i++) {
    const a = PI + (i - bays / 2) * span;
    for (const [y, w, h, c] of [
      [0.34, 0.54, 0.68, black],
      [0.71, 0.49, 0.09, brass],
      [0.82, 0.4, 0.18, patina],
      [1.69, 0.31, 1.58, 0x566471],
      [2.49, 0.39, 0.09, edge],
      [2.59, 0.47, 0.14, patina],
      [2.7, 0.52, 0.09, brass],
      [2.94, 0.27, 0.45, black],
    ]) {
      put(pillar, polar(a, radius, y), w, h, w, c, a);
    }
    for (let k = 0; k < 8; k++)
      put(
        pillar,
        polar(a, radius, 1.66).add(polar((k * PI) / 4, 0.15, 0)),
        0.065,
        1.63,
        0.065,
        k % 2 ? patina : 0x869392,
      );
    for (let j = 0; j < 7; j++)
      put(pillar, polar(a, radius, 3.18 + j * 0.074), 0.38 - j * 0.053, 0.09, 0.38 - j * 0.053, brass);
    if (i === bays) break;
    for (const side of [-1, 1]) {
      const mid = a + span / 2;
      const p = (f: number) => polar(mid + side * (span / 2) * (1 - f * f), radius, 2.75 + 1.33 * f);
      for (let j = 0; j < 18; j++) {
        const from = p(j / 18),
          to = p((j + 1) / 18),
          v = from.clone().lerp(to, 0.5);
        const lean = side * Math.atan((((2 * radius * span) / 2) * (j + 0.5)) / 18 / 1.33);
        put(cube, v, 0.28, from.distanceTo(to) + 0.012, 0.34, pick(stone), mid, lean);
        put(
          cube,
          v.clone().add(polar(mid, -0.185, 0)),
          0.074,
          from.distanceTo(to) + 0.018,
          0.041,
          brass,
          mid,
          lean,
        );
      }
    }
  }
  for (const [r, y, w] of [
    [3.425, -0.13, 0.022],
    [3.21, -1.03, 0.016],
    [3.4, -0.61, 0.019],
  ]) {
    const line = new T.Mesh(
      new T.TorusGeometry(r, w, 6, 140),
      new T.MeshBasicMaterial({ color: 0xffedab }),
    );
    line.position.y = y;
    line.rotation.x = PI / 2;
    scene.add(line);
  }
  const metal = new T.MeshPhongMaterial({ vertexColors: true, shininess: 32, specular: 0xefd89a });
  scene.add(new T.Mesh(mergeGeometries(turned), metal));
  for (const g of turned) g.dispose();
  // Planting rests on a continuous, undulating bed. The centre path is left clear.
  const ground = (x: number, z: number) =>
    0.14 + 0.08 * sin(3 * x + z) * cos(4 * z) + 0.13 * sin(1.8 * x - z) ** 2 + 0.13 * (1 - z / 3);
  const bed = new T.CircleGeometry(3.26, 112).rotateX(-PI / 2);
  scene.add(new T.Mesh(bed, new T.MeshLambertMaterial({ color: 0x182a25 })));
  for (let i = 0; i < 740; i++) {
    const a = rand() * tau,
      r = Math.sqrt(rand()) * 3.04,
      v = polar(a, r, 0);
    v.y = ground(v.x, v.z) * 0.37;
    put(gem, v, 0.55, 0.09 + v.y * 3.5, 0.52, pick([0x123131, 0x253834, 0x416140, 0x2a4742]), a);
  }
  for (let i = 0; i < 3900; i++) {
    const a = rand() * tau,
      r = Math.sqrt(rand()) * 3.12,
      v = polar(a, r, 0);
    if (Math.abs(v.x) < 0.92 && v.z > 0.63) continue;
    const h = 0.13 + rand() ** 3 * 0.53;
    v.y = ground(v.x, v.z) + h * 0.18;
    put(
      leaf,
      v,
      0.055,
      h * 1.5,
      0.083,
      pick([0x538942, 0x295349, 0x709447, 0x133f31, 0x96ae47]),
      a,
      jitter(0.68),
    );
  }
  for (let i = 0; i < 38; i++) {
    const a = rand() * tau,
      r = 1.8 + rand() * 1.08;
    if (cos(a) > 0.84) continue;
    const c = sin(a) > 0 ? pick([0x69c5ff, 0x49fff6, 0x7c62ff]) : pick([0xff5a82, 0xff8d4c, 0xff3366]);
    for (let j = 0; j < 15; j++) {
      const v = polar(a, r, 0).add(polar(rand() * tau, rand() * 0.39, 0));
      const h = 0.29 + rand() * 0.45;
      v.y = ground(v.x, v.z) + h / 2;
      put(pillar, v, 0.021, h, 0.021, 0x789654);
      v.y += h / 2;
      for (let k = 0; k < 4; k++)
        put(leaf, v.clone().add(polar(k * 1.57, 0.048, 0.025)), 0.082, 0.14, 0.06, c, k * 1.57, 0, 0.86);
      put(light, v, 0.049, 0.065, 0.049, c);
    }
  }
  // Parallel-transport frames keep the bark ridges continuous through each bend.
  const wood: T.BufferGeometry[] = [];
  function bough(path: T.Vector3[], start: number, end: number, detail = 8, bark = 0x755437) {
    const curve = new T.CatmullRomCurve3(path);
    const count = (path.length - 1) * (detail > 10 ? 8 : 3);
    const frames = curve.computeFrenetFrames(count, false);
    const vertices: number[] = [],
      colors: number[] = [],
      indices: number[] = [];
    const phase = rand() * tau;
    for (let i = 0; i <= count; i++) {
      const t = i / count,
        center = curve.getPointAt(t),
        radius = end + (start - end) * (1 - t) ** 1.38;
      for (let j = 0; j < detail; j++) {
        const a = (tau * j) / detail;
        const swirl = a + t * 2.7 + phase;
        const ridge = sin(a * 7 + t * 4) + 0.6 * cos(a * 13 - t * 3);
        const r = radius * (1 + ridge * 0.089);
        center
          .clone()
          .addScaledVector(frames.normals[i], r * cos(swirl))
          .addScaledVector(frames.binormals[i], r * sin(swirl))
          .toArray(vertices, vertices.length);
        const c = new T.Color(bark).multiplyScalar(0.72 + 0.34 * ridge);
        if (detail >= 24 && j % 11 === 0) c.set(0xffdb65);
        c.toArray(colors, colors.length);
        if (i) {
          const u = i * detail + j,
            v = i * detail + ((j + 1) % detail);
          indices.push(u - detail, v - detail, u, u, v - detail, v);
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    wood.push(g);
    return curve;
  }
  const trunk = bough(
    [
      [0, 0.1, 0],
      [0.24, 0.91, -0.1],
      [0.06, 1.64, -0.13],
      [-0.45, 2.42, 0],
      [-0.31, 3.22, 0.22],
      [0.42, 4.19, 0],
      [0.57, 5, -0.21],
      [0.1, 5.9, 0],
      [0.35, 6.45, 0],
    ].map((p) => new V(...p)),
    0.76,
    0.04,
    56,
  );
  for (let i = 0; i < 21; i++) {
    const a = (tau * i) / 21,
      start = trunk.getPointAt(0.14 + rand() * 0.19);
    const path = [start];
    for (let j = 1; j <= 6; j++) {
      const v = polar(a + 0.19 * sin(j), 0.43 * j, 0);
      v.y = ground(v.x, v.z) + 0.04 + (start.y - 0.4) * (1 - j / 6) ** 4;
      path.push(v);
    }
    bough(path, 0.16 + rand() * 0.15, 0.007, 12);
  }
  // Distinct sprays of leaves follow the terminal twigs, with shaded undersides.
  function spray(v: T.Vector3, a: number, size: number) {
    for (let i = 0; i < 78; i++) {
      const p = polar(rand() * tau, Math.sqrt(rand()) * size, jitter(0.14));
      p.y -= 0.64 * p.lengthSq();
      if (Math.hypot(p.x + v.x, p.z + v.z, Math.max(0, p.y + v.y - 4.36) * 1.09) > 3.13) continue;
      const c =
        p.y < -0.12
          ? pick([0x8b4612, 0xc88712, 0xa8550c])
          : p.y < 0.015
            ? pick([0xe39c17, 0xffc336, 0xc88011])
            : pick(gold);
      put(
        leaf,
        v.clone().add(p),
        0.095 + rand() * 0.09,
        0.046,
        0.19,
        c,
        a + jitter(1.6),
        jitter(0.6),
        jitter(0.7),
      );
    }
  }
  for (let i = 0; i < 23; i++) {
    const a = i * 2.4,
      t = 0.34 + i * 0.026,
      origin = trunk.getPointAt(t);
    const height = 4.29 + i * 0.1 + jitter(0.22);
    const radius = 2.46 - Math.max(0, height - 4.66) ** 1.45 * 0.83;
    const tip = polar(a, radius, height);
    const bend = origin
      .clone()
      .lerp(tip, 0.47)
      .add(polar(a + PI / 2, jitter(0.44), -0.26));
    const main = bough(
      [origin, bend, tip.clone().add(polar(a, -0.38, -0.49)), tip],
      0.21 * (1 - t) + 0.04,
      0.012,
      12,
    );
    for (let k = 0; k < 6; k++) {
      const f = 0.38 + k * 0.11,
        p = main.getPointAt(f),
        side = a + (k % 2 ? 1 : -1) * 1.16;
      const end = p.clone().add(polar(side, rand() * 0.4 + 0.32, 0.25 + rand() * 0.49));
      if (Math.hypot(end.x, end.z, Math.max(0, end.y - 4.36) * 1.09) > 2.91 || end.y > 6.68) continue;
      if (end.y > 6.35) end.y = 6.35 + (end.y - 6.35) * 0.25;
      bough(
        [
          p,
          p
            .clone()
            .lerp(end, 0.6)
            .add(new V(0, -0.12, 0)),
          end,
        ],
        0.053,
        0.008,
      );
      if (k > 2 || cos(a) < 0.2) spray(end, side, 0.29 + rand() * 0.31);
    }
    spray(tip, a, 0.45);
  }
  // Pale roots spread from the charred centre of the Site of Grace.
  const grace = new V(-0.25, 0.406, 2.18);
  put(gem, grace.clone().add(new V(0, -0.19, 0)), 1.93, 0.37, 1.85, 0x434832);
  put(gem, grace.clone().add(new V(0, 0.014, 0)), 1.14, 0.36, 1.02, 0x675640);
  for (let i = 0; i < 64; i++) {
    const a = i * 2.4,
      length = 0.51 + rand() * 0.19;
    const point = (r: number, h: number) => grace.clone().add(polar(a + jitter(0.105), r, h));
    bough(
      [
        point(0.068, 0.259 + jitter(0.036)),
        point(0.178, 0.196),
        point(0.37, 0.092 + jitter(0.022)),
        point(length, 0.008),
        point(length + 0.07, -0.059),
      ],
      0.041 + rand() * 0.026,
      0.006,
      7,
      pick([0xffebba, 0xcdb893, 0xe8d1a7, 0x8a7759]),
    );
    if (i % 4 === 0)
      put(
        pillar,
        point(0.13 * rand(), 0.265),
        0.014,
        0.13 + rand() * 0.16,
        0.014,
        0x44362b,
        a,
        jitter(0.27),
      );
  }
  scene.add(
    new T.Mesh(
      mergeGeometries(wood),
      new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide, specular: 0x52321a }),
    ),
  );
  for (const g of wood) g.dispose();
  const sword = new V(-1.25, 0.26, 1.72);
  function blade(x: number, y: number, w: number, h: number, d: number, c: number, lean = 0) {
    put(cube, sword.clone().add(new V(x - y * 0.22, y, 0)), w, h, d, c, -0.18, 0.22 + lean);
  }
  blade(0, 0.85, 0.185, 1.74, 0.077, 0x98b0c2);
  put(light, sword.clone().add(new V(-0.13, 0.85, 0.043)), 0.064, 1.76, 0.042, 0xe3faff, -0.18, 0.22);
  blade(0, 1.73, 0.8, 0.065, 0.15, brass);
  for (const s of [-1, 1]) {
    blade(s * 0.37, 1.78, 0.21, 0.069, 0.16, edge, s * 0.6);
    blade(s * 0.15, 1.65, 0.33, 0.05, 0.16, brass, s * 0.55);
  }
  blade(0, 1.97, 0.093, 0.51, 0.1, 0x342418);
  for (let i = 0; i < 6; i++) blade(0, 1.83 + i * 0.067, 0.105, 0.021, 0.11, brass);
  blade(0, 2.26, 0.14, 0.14, 0.14, edge, 0.78);
  // Three broken streaks orbit the roots at ground level.
  const eddies = new T.Group();
  eddies.position.copy(grace);
  scene.add(eddies);
  for (let i = 0; i < 3; i++) {
    const points = Array.from({ length: 72 }, (_, j) => {
      const f = j / 71;
      return polar((i * tau) / 3 + f * 2.82, 0.724 + f * 0.167, 0.04 + 0.024 * sin(f * 7 + i));
    });
    const arc = new T.TubeGeometry(new T.CatmullRomCurve3(points), 72, 0.02, 6, false);
    const lightTrail = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying float t;void main(){t=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying float t;void main(){gl_FragColor=vec4(1.,.86,.42,smoothstep(0.,.87,t)*(1.-smoothstep(.9,1.,t)));}`,
    });
    eddies.add(new T.Mesh(arc, lightTrail));
  }
  // Keep the tapered spark clear of the mound. Its soft aureole faces the camera.
  const spark = new T.Group();
  scene.add(spark);
  const core = new T.LatheGeometry(
    [
      [0, -0.39],
      [0.023, -0.205],
      [0.06, -0.043],
      [0.066, 0.05],
      [0.035, 0.184],
      [0, 0.38],
    ].map(([x, y]) => new T.Vector2(x, y)),
    20,
  );
  spark.add(new T.Mesh(core, new T.MeshBasicMaterial({ color: 0xfffbd2 })));
  spark.add(
    new T.Mesh(
      new T.PlaneGeometry(1.25, 1.65),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `varying vec2 p;
      void main(){p=uv-.5;vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
        center.xy+=position.xy;gl_Position=projectionMatrix*center;}`,
        fragmentShader: `varying vec2 p;
      void main(){float glow=exp(-length(p)*10.)+.86*exp(-length(vec2(p.x*3.7,p.y))*11.);
      gl_FragColor=vec4(1.,.79,.29,glow);}`,
      }),
    ),
  );
  const wind = { value: 0 };
  for (const [geo, items] of batches) {
    const material =
      geo === light
        ? new T.MeshBasicMaterial()
        : new T.MeshLambertMaterial({
            flatShading: false,
            emissive: geo === leaf ? 0x281700 : 0x03060a,
          });
    if (geo === leaf)
      material.onBeforeCompile = (shader) => {
        shader.uniforms.wind = wind;
        shader.vertexShader =
          'uniform float wind;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        vec3 center=instanceMatrix[3].xyz;
        float sway=sin(wind*1.4+center.x*2.+center.z)*sin(wind*.63+center.y);
        transformed.y+=sway*.28;
        transformed.x+=sway*.18;
      `,
          );
      };
    const mesh = new T.InstancedMesh(geo, material, items.length);
    items.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    scene.add(mesh);
  }
  const frost = new T.PointLight(0x55caff, 6, 2.9);
  frost.position.set(1.85, 1.33, 1.28);
  scene.add(frost);
  const lamp = new T.PointLight(0xffde8c, 1, 2.4);

  scene.add(lamp);
  const motes = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
    470,
  );
  const seeds = Array.from({ length: motes.count }, (_, i) => {
    motes.setColorAt(i, new T.Color(pick(gold)));
    return [rand() * tau, rand() * 2.7, rand() * 9, 0.021 + rand() ** 3 * 0.069];
  });
  scene.add(motes);
  return (t: number) => {
    wind.value = t;
    eddies.rotation.y = t * 1.3;
    spark.position.copy(grace);
    spark.position.y += 0.926 + 0.042 * sin(t * 2.6);
    spark.rotation.z = 0.13 + 0.053 * sin(t * 2);
    spark.scale.set(1 + 0.09 * sin(t * 4), 1 + 0.065 * sin(t * 3), 1);
    lamp.position.copy(spark.position);
    lamp.position.z += 0.36;
    lamp.intensity = 0.83 + 0.13 * sin(t * 3.1) + 0.05 * sin(t * 8);
    seeds.forEach(([a, r, y, s], i) => {
      const h = ((y + 6 - ((t * (0.21 + s * 2)) % 6)) % 6) + 0.18;
      dummy.position.copy(polar(a + t * 0.055, r, h));
      dummy.position.x += 0.4 * sin(a + t + h);
      dummy.rotation.set(a + t * 0.7, t + a, h + t);
      dummy.scale.set(s, s * 0.61, s).multiplyScalar(Math.min(1, h * 3 - 0.5, 6.18 - h));
      dummy.updateMatrix();
      motes.setMatrixAt(i, dummy.matrix);
    });
    motes.instanceMatrix.needsUpdate = true;
  };
}
