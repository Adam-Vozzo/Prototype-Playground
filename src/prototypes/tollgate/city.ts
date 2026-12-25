import * as T from 'three';

export function buildCity(scene: T.Scene) {
  let seed = 333;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const blocks: { x: number; z: number; w: number; d: number }[] = [];
  function wall(x: number, z: number, w: number, d: number) {
    blocks.push({ x, z, w, d });
  }
  scene.background = new T.Color(0x5c777f);
  scene.fog = new T.FogExp2(0x415f6b, 0.026);
  scene.add(new T.HemisphereLight(0xbbdeef, 0x756875, 1.55));
  const sun = new T.DirectionalLight(0xccf7ff, 1.4);
  sun.position.set(-4, 5, 2);
  scene.add(sun);
  const kiosk = new T.PointLight(0xff8935, 14, 7);
  kiosk.position.set(-3, 2.4, 2.2);
  scene.add(kiosk);

  const iron = 0x272931,
    tar = 0x14161a,
    oxide = 0x834131,
    yellow = 0xffac40,
    neon = 0xffe2a4;
  const pen = new T.Object3D();
  type Batch = [T.Matrix4, T.Color][];
  const mass: Batch = [],
    lit: Batch = [],
    rods: Batch = [],
    facades: Batch = [],
    pools: Batch = [];
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    b: Batch = mass,
    a = 0,
  ) {
    pen.position.set(x, y, z);
    pen.rotation.set(0, a, 0);
    pen.scale.set(w, h, d);
    pen.updateMatrix();
    b.push([pen.matrix.clone(), new T.Color(c)]);
  }
  function rod(x: number, y: number, z: number, X: number, Y: number, Z: number, r: number, c = iron) {
    const delta = new T.Vector3(X - x, Y - y, Z - z);
    pen.position.set((x + X) / 2, (y + Y) / 2, (z + Z) / 2);
    pen.scale.set(r, delta.length(), r);
    pen.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
    pen.updateMatrix();
    rods.push([pen.matrix.clone(), new T.Color(c)]);
  }
  function canvas(w: number, h: number) {
    const el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    return el.getContext('2d')!;
  }
  function tex(g: CanvasRenderingContext2D) {
    const t = new T.CanvasTexture(g.canvas);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  // A separate rain-stained concrete tile, sampled in metres on all six faces.
  const grime = canvas(512, 512);
  grime.fillStyle = '#d0ceca';
  grime.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 45000; i++) {
    grime.fillStyle = rand() < 0.5 ? '#211c1940' : '#ffffff52';
    const w = rand() * 3;
    grime.fillRect(rand() * 512, rand() * 512, w, i < 1100 ? rand() * 110 : rand() * 4);
  }
  grime.fillStyle = '#22191799';
  grime.fillRect(0, 0, 512, 2);
  grime.fillRect(0, 0, 2, 512);
  for (const u of [14, 498]) for (const v of [14, 498, 256]) grime.fillRect(u, v, 5, 5);
  const grain = tex(grime);
  const cement = new T.MeshLambertMaterial({ map: grain });
  cement.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
      vec3 n=abs(mat3(instanceMatrix)*normal);
      vMapUv=(n.y>.001 && n.y>max(n.x,n.z)?p.xz:vec2(n.x>n.z?p.z:p.x,p.y))/3.4;
    `,
    );
  };
  const g = canvas(512, 1024);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 8; j++) {
      const x = i * 128,
        y = j * 128;
      g.fillStyle = ['#555350', '#474544', '#5b5954', '#403f3f'][Math.floor(rand() * 4)];
      g.fillRect(x, y, 128, 128);
      g.drawImage(grime.canvas, x + 2, y + 2, 125, 125);
      g.fillStyle = ['#222424aa', '#342a26aa', '#121513bd'][Math.floor(rand() * 3)];
      g.fillRect(x + 2, y + 2, 126, 126);
      g.fillStyle = '#141617';
      g.fillRect(x + 14, y + 24, 98, 71);
      g.fillStyle = '#090d11';
      g.fillRect(x + 10, y + 95, 107, 6);
      g.fillStyle = '#85817c';
      g.fillRect(x + 10, y + 92, 107, 3);
      const color = rand() < 0.17 ? (rand() < 0.7 ? '#ffb771' : '#bbede6') : '#283338';
      for (let k = 0; k < 3; k++) {
        g.fillStyle = rand() < 0.2 ? '#151b20' : color;
        g.fillRect(x + 19 + k * 30, y + 30, 26, 58);
        g.fillStyle = '#090e1855';
        g.fillRect(x + 19 + k * 30, y + 30, 26, rand() * 47);
      }
      for (let k = 0; k < 16; k++) {
        g.fillStyle = '#110e0920';
        g.fillRect(x + 12 + rand() * 100, y + 101, rand() * 8, rand() * 40);
      }
    }
  const facadeMat = new T.MeshBasicMaterial({ map: tex(g) });
  facadeMat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      vec3 dims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vMapUv*=vec2(abs(normal.x)>.5?dims.z:dims.x,dims.y)/vec2(14.,25.);
    `,
    );
  };
  function sign(
    label: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    bg: string,
    fg: string,
    a = 0,
  ) {
    const ctx = canvas(512, 128);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.font = '900 100px sans-serif';
    ctx.fillText(label, 256, 100, 470);
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = '#0b122033';
      ctx.fillRect(rand() * 512, rand() * 128, 1 + rand() * 4, rand() * 6);
    }
    const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex(ctx) }));
    p.position.set(x, y, z);
    p.rotation.y = a;
    scene.add(p);
  }
  const shine = canvas(128, 128);
  const grad = shine.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, '#fff');
  grad.addColorStop(0.18, '#ffffff7a');
  grad.addColorStop(1, '#ffffff00');
  shine.fillStyle = grad;
  shine.fillRect(0, 0, 128, 128);
  const halo = tex(shine);
  const glowMat = new T.MeshBasicMaterial({
    map: halo,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const shadeMat = new T.MeshBasicMaterial({
    map: halo,
    transparent: true,
    color: 0x000000,
    depthWrite: false,
  });
  const shades: Batch = [];
  function shade(x: number, z: number, w: number, d: number) {
    pen.position.set(x, 0.018, z);
    pen.rotation.set(-Math.PI / 2, 0, 0);
    pen.scale.set(w, d, 1);
    pen.updateMatrix();
    shades.push([pen.matrix.clone(), new T.Color(0)]);
  }
  function glow(x: number, y: number, z: number, w: number, d: number, c: number) {
    pen.position.set(x, y, z);
    pen.rotation.set(-Math.PI / 2, 0, 0);
    pen.scale.set(w, d, 1);
    pen.updateMatrix();
    pools.push([pen.matrix.clone(), new T.Color(c)]);
  }
  function reflection(x: number, z: number, horizontal = false, c = 0xff8232) {
    glow(x, 0.024, z, 8, 8, new T.Color(c).multiplyScalar(0.37).getHex());
    for (let i = 0; i < 40; i++) {
      const r = rand() * 9 - 4.5;
      const len = 0.3 + rand() * 1.8;
      glow(
        x + (horizontal ? r : rand() - 0.5),
        0.026,
        z + (horizontal ? rand() - 0.5 : r),
        horizontal ? 0.08 : len,
        horizontal ? len : 0.08,
        c,
      );
    }
  }
  function bloom(x: number, y: number, z: number, size: number, c = 0xff8337) {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        color: c,
        opacity: 0.5,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    s.position.set(x, y, z);
    s.scale.setScalar(size);
    scene.add(s);
  }

  // Wet pavement with stepped glints interspersed with broad, dark dry patches.
  const asphalt = canvas(1024, 1024);
  asphalt.fillStyle = '#292e35';
  asphalt.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 30000; i++) {
    const x = rand() * 1024,
      y = rand() * 1024;
    const wet =
      Math.sin((x * 8 * Math.PI) / 1024) +
        Math.cos((y * 10 * Math.PI) / 1024) +
        Math.sin(((x * 10 + y * 6) * Math.PI) / 1024) +
        rand() >
      0.9;
    asphalt.fillStyle = wet ? (rand() < 0.5 ? '#9ac9dc55' : '#07091355') : '#06060966';
    const w = wet ? rand() * 19 : rand() * 7,
      h = 1 + rand() * 3;
    asphalt.fillRect(x, y, w, h);
    if (x + w > 1024) asphalt.fillRect(x - 1024, y, w, h);
    if (y + h > 1024) asphalt.fillRect(x, y - 1024, w, h);
  }
  const street = tex(asphalt);
  street.repeat.set(20, 20);
  street.anisotropy = 4;
  const road = new T.Mesh(
    new T.PlaneGeometry(300, 300),
    new T.MeshPhongMaterial({ map: street, specular: 0x355060, shininess: 14 }),
  );
  road.rotation.x = -Math.PI / 2;
  scene.add(road);
  for (let i = -38; i <= 38; i++) {
    for (const s of [-1, 1]) {
      box(i * 3, 0.005, s * 4, 2.94, 0.01, 0.13, 0xb7ab88);
      if (i < 0) box(s * 4, 0.005, i * 3, 0.13, 0.01, 2.94, 0xb7ab88);
    }
    if (Math.abs(i) > 2) box(i * 3, 0.005, 0, 1.35, 0.01, 0.1, 0xb6a062);
    if (i < -2) box(0, 0.005, i * 3, 0.1, 0.01, 1.35, 0xb6a062);
  }

  // District perimeter and continuous collision walls.
  wall(0, 24, 270, 14);
  wall(0, -124, 270, 14);
  for (const side of [-1, 1]) {
    wall(side * 124, -50, 14, 140);
    wall(side * 66, -67, 98, 100);
    wall(side * 50, 12.5, 64, 9);
    wall(side * 50, -12.5, 64, 9);
    wall(side * 12.5, -50, 9, 64);
  }
  function tower(x: number, z: number, w: number, d: number, base = 0) {
    const h = 12 + Math.floor(rand() * 12) * 3.125;
    const plinth = 5 + base;
    box(x, plinth / 2, z, w, plinth, d, 0x74706b);
    box(
      x,
      plinth + h / 2,
      z,
      w - 0.4,
      h,
      d - 0.4,
      [0xc0d3d3, 0xdfcbb4, 0x9dafa9, 0xdce7ef][Math.floor(rand() * 4)],
      facades,
    );
    for (const y of [plinth, plinth + h]) box(x, y, z, w + 0.4, 0.48, d + 0.4, iron);
    box(x, h + plinth + 1.2, z, w * 0.6, 2.4, d * 0.6, iron);
    rod(x, h + plinth, z, x, h + plinth + 6, z, 0.1);
    box(x, h + plinth + 6, z, 0.25, 0.3, 0.25, 0xff3614, lit);
    for (const s of [-1, 1]) {
      box(x + s * w * 0.42, plinth + h / 2, z, 0.8, h, d + 0.25, 0x716f6b);
      box(x, plinth + h / 2, z + s * d * 0.42, w + 0.26, h, 0.8, 0x706e68);
      box(x, 1.3, z + s * d * 0.5, 4, 2.6, 0.12, iron);
      box(x + s * w * 0.5, 1.3, z, 0.12, 2.6, 4, iron);
      for (let k = 0; k < 8; k++) {
        box(x, 0.3 + k * 0.31, z + s * (d * 0.5 + 0.1), 4, 0.05, 0.07, tar);
        box(x + s * (w * 0.5 + 0.1), 0.3 + k * 0.31, z, 0.07, 0.05, 4, tar);
      }
      box(x, 2.9, z + s * (d * 0.5 + 0.1), 1.2, 0.08, 0.1, 0x91c9cd, lit);
      box(x + s * (w * 0.5 + 0.1), 2.9, z, 0.1, 0.08, 1.2, 0x91c9cd, lit);
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      tower(s * 16, -26 - i * 16, 16, 16);
      for (const f of [-1, 1]) tower(s * (26 + i * 16), f * 16, 16, 16);
    }
    for (let i = -1; i <= 1; i++) {
      tower(s * 25, -100 + i * 14, 16, 14);
      tower(s * 125, i * 14, 16, 14);
      tower(s * 100 + i * 14, -25, 14, 16);
    }
    tower(s * 25, -25, 16, 16);
    tower(s * 9, 25, 18, 16);
    tower(s * 9, -125, 18, 16);
    for (let i = 0; i < 3; i++) tower(s * (89 + i * 14), 25, 14, 16);
  }
  // Shared service gantries. Work in local street coordinates.
  for (const f of [0, -1, 1]) {
    const pos = (u: number, y: number, v: number): [number, number, number] =>
      f ? [v * f, y, u] : [u, y, -v];
    for (let i = 0; i < 4; i++) {
      const v = 16 + i * 20;
      const s = i % 2 ? 1 : -1;
      for (let k = 0; k < 3; k++) {
        rod(...pos(-10, 5.7 + k * 0.8, v), ...pos(10, 5.7 + k * 0.8, v), 0.36, k === 1 ? oxide : iron);
        for (let j = -9; j <= 9; j += 2)
          rod(...pos(j, 5.7 + k * 0.8, v), ...pos(j + 0.12, 5.7 + k * 0.8, v), 0.42);
      }
      for (const a of [-1, 1]) {
        rod(...pos(a * 7, 0, v), ...pos(a * 7, 8, v), 0.28);
        const [x, , z] = pos(a * 7, 0, v);
        wall(x, z, 0.6, 0.6);
      }
      rod(...pos(s * 7, 5, v), ...pos(s * 4, 5, v), 0.1);
      box(...pos(s * 4, 4.9, v), f ? 0.35 : 1.4, 0.16, f ? 1.4 : 0.35, neon, lit);
      bloom(...pos(s * 4, 4.7, v), 3);
      const [x, , z] = pos(s * 4, 0, v);
      reflection(x, z, !!f);
      for (let k = 0; k < 4; k++) {
        const y = 8 + rand() * 7,
          sag = rand() * 4;
        const point = (j: number) => pos(j - 9, y - sag * Math.sin((j * Math.PI) / 18), v + k + j * 0.34);
        for (let j = 0; j < 18; j += 2) rod(...point(j), ...point(j + 2), 0.033, tar);
      }
    }
    const label = f === 0 ? 'POMPY' : f === 1 ? 'TURBINA' : 'BLOK 17';
    for (const v of [15.4, 77])
      sign(label, ...pos(!f && v < 20 ? 1 : 0, 6.6, v), 6, 1.9, '#10222b', '#b5e3e4', (-f * Math.PI) / 2);
    sign(label, ...pos(0, 8, 116.2), 15, 4, '#8d2e13', '#ffe5bc', (-f * Math.PI) / 2);
    sign('KASA', ...pos(0, 6.6, 16.6), 5, 1.65, '#241913', '#ffb358', Math.PI - (f * Math.PI) / 2);
    const [cx, , cz] = pos(0, 0, 100);
    for (const [u, v, w, d] of [
      [-8, 5, 5, 2],
      [7, -4, 3, 4],
      [-4, -10, 4, 2],
      [10, 10, 4, 2],
    ]) {
      const x = cx + u,
        z = cz + v;
      wall(x, z, w, d);
      box(x, 1.15, z, w, 2.3, d, f === -1 ? 0x5f756b : f === 1 ? oxide : 0x626575);
      for (const a of [-1, 1]) {
        box(x + a * (w * 0.5 - 0.25), 1.15, z, 0.18, 2.4, d + 0.1, iron);
        box(x, 1.6, z + a * d * 0.5, w - 0.8, 0.14, 0.06, 0xf2bf61);
      }
      box(x, 2.35, z, w + 0.1, 0.12, d + 0.1, iron);
      shade(x, z, w * 2.3, d * 2.3);
    }
    for (const s of [-1, 1]) {
      if (!f) {
        for (let i = 0; i < 3; i++) {
          rod(s * (8 + i * 2), 0, -115, s * (8 + i * 2), 16, -115, 0.93, 0x607475);
          for (let y = 1; y < 16; y += 3)
            rod(s * (8 + i * 2), y, -115, s * (8 + i * 2), y + 0.35, -115, 1.08, oxide);
        }
        wall(s * 10, -115, 6, 2);
      } else if (f === 1) {
        rod(114, 0, s * 11, 114, 39, s * 11, 2.2, 0x854532);
        for (let y = 5; y <= 38; y += 6) rod(114, y, s * 11, 114, y + 2, s * 11, 2.23, 0xcac1b0);
        wall(114, s * 11, 4.5, 4.5);
      } else {
        for (let y = 4; y < 24; y += 3) {
          box(-115, y, s * 11, 4, 0.3, 9, iron);
          for (let k = 0; k < 9; k++) rod(-113, y, s * 11 + k - 4, -113, y + 1, s * 11 + k - 4, 0.045);
          rod(-113, y + 1, s * 11 - 4, -113, y + 1, s * 11 + 4, 0.06);
        }
      }
      bloom(...pos(s * 5, 4, 116), 5);
      box(...pos(s * 5, 4, 116), 1.2, 0.2, 1.2, yellow, lit);
      const [x, , z] = pos(s * 5, 0, 114);
      reflection(x, z, !!f);
    }
  }

  // District heating pipes, street-level service cabinets and maintenance ladders.
  for (const axis of [0, -1, 1]) {
    for (const side of [-1, 1]) {
      const p = (off: number, y: number, v: number): [number, number, number] =>
        axis ? [axis * v, y, side * (8 - off)] : [side * (8 - off), y, -v];
      for (let j = 0; j < 3; j++) {
        const y = 3.6 + j * 0.4;
        rod(...p(0.28, y, 18), ...p(0.28, y, 82), 0.15, j === 1 ? oxide : iron);
        for (let v = 18; v < 82; v += 4) rod(...p(0.28, y, v), ...p(0.28, y, v + 0.16), 0.2, tar);
      }
      for (const v of [20, 36, 52, 68, 80]) {
        for (let j = 0; j < 3; j++) {
          const k = v + 0.5 * j;
          rod(...p(0.29, 0, k), ...p(0.29, 8 + j * 4, k), 0.16, j === 2 ? oxide : iron);
          for (let y = 1; y < 8; y += 3) rod(...p(0.29, y, k), ...p(0.29, y + 0.18, k), 0.22);
        }
        const [x, , z] = p(0.2, 0, v + 0.5);
        wall(x, z, axis ? 1.5 : 0.51, axis ? 0.51 : 1.5);
        shade(x, z, axis ? 6 : 3, axis ? 3 : 6);
      }
      for (const v of [30, 62]) {
        for (const u of [-0.5, 0.5]) rod(...p(0.4, 0, v + u), ...p(0.4, 19, v + u), 0.051);
        for (let y = 0.25; y < 19; y += 0.43) rod(...p(0.4, y, v - 0.5), ...p(0.4, y, v + 0.5), 0.042);
        for (let j = 0; j < 4; j++) {
          const k = v - 2 - j * 0.64;
          const [x, , z] = p(0.3, 0, k);
          box(x, 1.1, z, 0.57, 2.1, 0.57, j === 0 ? oxide : 0x47524e);
          box(
            ...p(0.61, 1.42, k),
            axis ? 0.32 : 0.04,
            0.18,
            axis ? 0.04 : 0.32,
            j === 0 ? yellow : 0xa4b899,
            lit,
          );
          box(...p(0.61, 0.66, k), axis ? 0.42 : 0.04, 0.22, axis ? 0.04 : 0.42, iron);
        }
        const [x, , z] = p(0.36, 0, v - 1.8);
        wall(x, z, axis ? 4.9 : 0.7, axis ? 0.7 : 4.9);
      }
    }
  }
  // The independent pharmacy operates after curfew.
  for (const i of [-1, 1]) {
    rod(8, 11 + i * 1.9, -19, 6, 11 + i * 1.9, -19, 0.09);
    box(6, 11 + i * 1.25, -19, 0.84, 1.65, 0.55, 0x401c18);
    box(6, 11 + i * 1.25, -18.69, 0.58, 1.65, 0.14, 0x70ffbf, lit);
  }
  box(6, 11, -19, 3, 0.9, 0.55, 0x401c18);
  box(6, 11, -18.69, 2.74, 0.63, 0.14, 0x70ffbf, lit);
  bloom(6, 11, -18.5, 9, 0x22ffab);
  reflection(6, -18, false, 0x22ffab);
  sign('APTEKA', 6, 8.97, -18.56, 3.7, 0.85, '#0b3828', '#8affd8');
  sign('KONTROLA GRANICZNA', 0, 4.1, 16.8, 13, 1.25, '#671e15', '#f9d9ac', Math.PI);
  sign('STREFA 09', -7, 7.2, 16.52, 8, 2.7, '#19252d', '#d0c7a9', Math.PI);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const x = s * (4 + j * 0.8);
      box(x, 0.73, 16.25, 0.67, 1.46, 0.83, 0x827d70);
      box(x, 0.93, 15.82, 0.66, 0.35, 0.035, j % 2 ? 0xef9a32 : 0x1c2021);
    }
    wall(s * 6.4, 16.25, 5.5, 0.9);
    shade(s * 6.4, 16.25, 10, 3);
    for (let j = 0; j < 9; j++) {
      const x = s * (0.3 + j * 1.85);
      rod(x, 3.12, 16.82, x, 3.12, 16.38, 0.053);
      box(x, 3, 16.38, 0.88, 0.1, 0.2, 0x9dcbd3, lit);
    }
  }
  // A ministry eye painted over the south checkpoint, facing the return trip.
  const poster = canvas(256, 512);
  poster.fillStyle = '#af3423';
  poster.fillRect(0, 0, 256, 512);
  poster.fillStyle = '#191820';
  for (let i = 0; i < 11; i++) {
    poster.beginPath();
    poster.moveTo(128, 200);
    poster.lineTo(50 * i - 160, 512);
    poster.lineTo(50 * i - 120, 512);
    poster.fill();
  }
  poster.fillStyle = '#f3d999';
  poster.beginPath();
  poster.moveTo(0, 190);
  poster.quadraticCurveTo(128, 60, 256, 190);
  poster.quadraticCurveTo(128, 320, 0, 190);
  poster.fill();
  for (const [r, color] of [
    [62, '#191820'],
    [44, '#91311b'],
    [23, '#191820'],
  ] as const) {
    poster.fillStyle = color;
    poster.beginPath();
    poster.arc(128, 190, r, 0, Math.PI * 2);
    poster.fill();
  }
  poster.fillStyle = '#f3d999';
  poster.textAlign = 'center';
  poster.font = '900 51px sans-serif';
  poster.fillText('CZUWAJ', 128, 76, 232);
  poster.fillText('STREFA 09', 128, 478, 232);
  for (let i = 0; i < 8000; i++) {
    poster.fillStyle = rand() < 0.5 ? '#ebdbb24a' : '#07081542';
    poster.fillRect(rand() * 256, rand() * 512, rand() * 3, rand() * 9);
  }
  const banner = new T.Mesh(new T.PlaneGeometry(7, 14), new T.MeshBasicMaterial({ map: tex(poster) }));
  banner.rotation.y = Math.PI;
  banner.position.set(6.8, 12, 16.46);
  scene.add(banner);
  for (const s of [-1, 1]) {
    const copy = banner.clone();
    copy.position.set(s * 17.41, 12, -10.7);
    copy.rotation.y = (-s * Math.PI) / 2;
    scene.add(copy);
  }
  // The last municipal pay window.
  wall(-3, 0, 4.2, 2.8);
  box(-3, 1.6, 0, 4.2, 3.2, 2.8, 0x53615d);
  box(-3, 0.62, 0, 4.25, 1.24, 2.84, 0x894330);
  box(-3, 0.23, 0, 4.32, 0.46, 2.92, iron);
  box(-3, 3.2, 0, 5, 0.26, 3.9, iron);
  box(-3, 3.05, 1.91, 4.95, 0.14, 0.07, neon, lit);
  box(-3, 3.55, 0, 3.65, 0.48, 2, 0x4a4a45);
  sign('K A S A', -3, 3.85, 1.73, 3.9, 0.96, '#ffad46', '#251a14');
  sign('WYDANIE PRZEPUSTEK', -3, 0.83, 1.446, 2.4, 0.37, '#151719', '#efd9ad');
  sign('09', -1.35, 2.3, 1.427, 0.62, 0.61, '#13292d', '#f1c987');
  box(-3, 1.36, 1.6, 3.1, 0.13, 0.6, iron);
  box(-3, 2.12, 1.42, 2.6, 1.32, 0.1, 0xab4b1b, lit);
  for (let j = 0; j < 12; j++) box(-4.28 + 0.23 * j, 2.12, 1.51, 0.037, 1.38, 0.06, iron);
  for (let j = 0; j < 4; j++) box(-3, 1.55 + 0.37 * j, 1.52, 2.64, 0.04, 0.06, iron);
  box(-2.9, 1.75, 1.66, 0.94, 0.7, 0.41, tar);
  box(-2.9, 1.75, 1.87, 0.76, 0.51, 0.03, 0x315542, lit);
  for (let j = 0; j < 7; j++)
    box(-3, 1.9 - 0.052 * j, 1.89, 0.25 + rand() * 0.27, 0.016, 0.02, 0xaaffbc, lit);
  for (let i = 0; i < 2; i++) {
    rod(-4.6 + i * 0.36, 3.28, 0, -4.6 + i * 0.36, 5.8 + i * 2, 0, 0.05);
    box(-4.6 + i * 0.36, 5.8 + i * 2, 0, 0.09, 0.2, 0.09, 0xff3b09, lit);
  }
  for (const x of [-4.89, -1.11]) {
    rod(x, 0, 1.5, x, 3, 1.5, 0.09);
    for (let i = 0; i < 5; i++) rod(x, 0.32 * i, 1.5, x, 0.32 * i + 0.15, 1.5, 0.1, 0xffac37);
  }
  shade(-3, 0, 10, 7);
  reflection(-3, 2.6);
  bloom(-3, 2.93, 1.98, 3.9);
  for (let k = 0; k < 3; k++) {
    const p = (i: number): [number, number, number] => [
      -4.6 - 0.77 * i,
      5.7 + k * 0.42 + 0.055 * i * i - 0.45 * i,
      -0.9 * i,
    ];
    for (let j = 0; j < 18; j++) rod(...p(j), ...p(j + 1), 0.026);
  }

  function batch(items: Batch, geo: T.BufferGeometry, mat: T.Material) {
    const inst = new T.InstancedMesh(geo, mat, items.length);
    items.forEach(([m, c], i) => {
      inst.setMatrixAt(i, m);
      inst.setColorAt(i, c);
    });
    scene.add(inst);
  }
  const cube = new T.BoxGeometry();
  batch(mass, cube, cement);
  batch(lit, cube, new T.MeshBasicMaterial());
  batch(facades, cube, facadeMat);
  batch(rods, new T.CylinderGeometry(1, 1, 1, 8), new T.MeshLambertMaterial());
  batch(shades, new T.PlaneGeometry(), shadeMat);
  batch(pools, new T.PlaneGeometry(), glowMat);
  const drops = new Float32Array(2200 * 6);
  for (let i = 0; i < drops.length; i += 6) {
    drops[i] = (rand() - 0.5) * 40;
    drops[i + 1] = rand() * 18;
    drops[i + 2] = (rand() - 0.5) * 40;
    drops[i + 3] = drops[i];
    drops[i + 4] = drops[i + 1] + rand() * 0.42;
    drops[i + 5] = drops[i + 2];
  }
  const rainGeo = new T.BufferGeometry();
  rainGeo.setAttribute('position', new T.BufferAttribute(drops, 3));
  const rainMat = new T.LineBasicMaterial({
    color: 0x9bbed2,
    transparent: true,
    opacity: 0.27,
    depthWrite: false,
  });
  rainMat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <begin_vertex>',
      `
      vec3 transformed=position;
      transformed.xz=mod(transformed.xz-cameraPosition.xz+20.,40.)-20.+cameraPosition.xz;
      transformed.x+=.052*float(gl_VertexID%2);
    `,
    );
  };
  const rain = new T.LineSegments(rainGeo, rainMat);
  rain.frustumCulled = false;
  scene.add(rain);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  rain.visible = !still;
  return {
    blocks,
    halo,
    update(dt: number, time: number) {
      if (still) return;
      for (let i = 0; i < drops.length; i += 6) {
        let step = -dt * 13;
        if (drops[i + 1] + step < 0) step += 18;
        drops[i + 1] += step;
        drops[i + 4] += step;
        drops[i] -= dt * 1.8;
        drops[i + 3] -= dt * 1.8;
      }
      rainGeo.attributes.position.needsUpdate = true;
      kiosk.intensity = 14 + Math.sin(time * 33) * 0.16;
    },
  };
}
