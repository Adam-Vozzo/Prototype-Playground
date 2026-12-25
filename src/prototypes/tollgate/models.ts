import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const coal = 0x171d22,
  steel = 0x475359,
  alloy = 0x90928b,
  ivory = 0xe6dfc4,
  red = 0xe13619,
  amber = 0xff7616;
type Part = T.Group;
function joint(parent: Part, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
// Cross sections in ascending height. A seam can be pushed toward the toe,
// chin or nose by varying the centre of each ring.
type Ring = [y: number, rx: number, rz: number, z?: number, x?: number];
function shell(rings: Ring[], n = 12) {
  const v: number[] = [],
    idx: number[] = [];
  rings.forEach(([y, rx, rz, z = 0, x = 0], i) => {
    for (let j = 0; j < n; j++) {
      const a = ((j + 0.5) * 2 * Math.PI) / n;
      v.push(x + rx * Math.sin(a), y, z + rz * Math.cos(a));
      const k = i * n + j,
        l = i * n + ((j + 1) % n);
      if (i) idx.push(k - n, l - n, l, l, k, k - n);
    }
  });
  const last = (rings.length - 1) * n;
  for (let j = 1; j < n - 1; j++) idx.push(0, j + 1, j, last, last + j, last + j + 1);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Batch the colour and illumination layers independently for every rigid bone.
function workshop() {
  const paint = new T.MeshPhongMaterial({ vertexColors: true, shininess: 16, specular: 0x272b30 });
  const lamp = new T.MeshBasicMaterial({ vertexColors: true });
  const parts = new Map<Part, T.BufferGeometry[][]>();
  function put(parent: Part, color: number, shape: T.BufferGeometry, x = 0, y = 0, z = 0, lit = false) {
    if (!parts.has(parent)) parts.set(parent, [[], []]);
    const g = shape.index ? shape.toNonIndexed() : shape;
    g.deleteAttribute('uv');
    g.translate(x, y, z);
    const rgb = new T.Color(color),
      arr = new Float32Array(g.getAttribute('position').count * 3);
    for (let i = 0; i < arr.length; i += 3) rgb.toArray(arr, i);
    g.setAttribute('color', new T.BufferAttribute(arr, 3));
    parts.get(parent)![+lit].push(g);
    return g;
  }
  function box(
    p: Part,
    c: number,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    r = 0.01,
    lit = false,
  ) {
    return put(
      p,
      c,
      r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d),
      x,
      y,
      z,
      lit,
    );
  }
  function finish() {
    for (const [p, groups] of parts)
      groups.forEach((gs, i) => {
        if (gs.length) p.add(new T.Mesh(mergeGeometries(gs), i ? lamp : paint));
      });
  }
  return { put, box, finish };
}

export function makePerson(kind: 'hunter' | 'guard' | 'mark' | 'civilian') {
  const rider = kind === 'hunter',
    guard = kind === 'guard',
    mark = kind === 'mark',
    civilian = kind === 'civilian';
  const cloth = rider ? 0x293339 : guard ? 0x40534c : mark ? 0xc6bca0 : 0xc38a36;
  const armor = rider ? ivory : guard ? 0x303635 : mark ? 0x9f2b1e : cloth;
  const eye = civilian ? 0x85feef : rider ? 0xffd759 : 0xff4127;
  const { put, box, finish } = workshop();
  const root = new T.Group(),
    hips = joint(root, 0, 0.96),
    body = joint(hips),
    head = joint(body, 0, 0.61);
  put(
    body,
    cloth,
    shell([
      [-0.1, 0.186, 0.126],
      [0.03, 0.2, 0.14],
      [0.11, 0.173, 0.12],
      [0.32, 0.218, 0.16, -0.01],
      [0.46, 0.246, 0.14],
      [0.52, 0.173, 0.12],
      [0.56, 0.082, 0.08],
    ]),
  );
  put(
    body,
    coal,
    shell([
      [0.03, 0.205, 0.149],
      [0.098, 0.203, 0.143],
    ]),
  );
  box(body, alloy, 0.107, 0.062, 0.04, 0, 0.064, -0.14);
  box(body, steel, 0.242, 0.355, 0.14, 0, 0.302, 0.183, 0.03);
  for (const y of [0.19, 0.4]) box(body, coal, 0.25, 0.06, 0.15, 0, y, 0.183);
  box(body, eye, 0.085, 0.017, 0.02, 0, 0.435, 0.25, 0, true);
  if (mark || civilian) {
    // A flared storm coat, short in front to clear the knees.
    put(
      body,
      cloth,
      shell([
        [-0.235, 0.27, 0.214, 0.014],
        [-0.089, 0.254, 0.197, 0.009],
        [-0.007, 0.242, 0.179],
        [0.054, 0.206, 0.144],
      ]),
    );
    put(
      body,
      mark ? red : ivory,
      shell([
        [-0.213, 0.272, 0.216, 0.014],
        [-0.192, 0.269, 0.214, 0.013],
      ]),
    );
    for (const s of [-1, 1]) box(body, steel, 0.108, 0.111, 0.044, s * 0.112, -0.076, -0.169, 0.016);
  }
  if (mark) {
    box(body, coal, 0.051, 0.432, 0.05, -0.107, 0.625, 0.204, 0);
    box(body, red, 0.034, 0.103, 0.036, -0.107, 0.89, 0.204, 0);
  }
  if (!civilian) {
    box(body, guard ? coal : steel, 0.328, 0.243, 0.094, 0, 0.331, -0.134, 0.034);
    for (let i = -1; i <= 1; i++) box(body, cloth, 0.083, 0.123, 0.06, i * 0.094, 0.264, -0.185);
    box(body, ivory, 0.126, 0.023, 0.02, 0, 0.4, -0.185);
  }
  put(
    body,
    rider ? red : cloth,
    shell([
      [0.486, 0.165, 0.167],
      [0.541, 0.2, 0.176],
      [0.613, 0.161, 0.157, 0.014],
      [0.642, 0.149, 0.133, 0.012],
    ]),
  );
  const scarf = joint(body, -0.072, 0.573, 0.128);
  if (rider) {
    put(
      scarf,
      red,
      shell([
        [0, 0.064, 0.026],
        [0.21, 0.068, 0.014, -0.042, -0.09],
        [0.44, 0.057, 0.012, 0.033, -0.133],
        [0.73, 0.044, 0.01, 0.078, -0.31],
        [0.8, 0.006, 0.01, 0.081, -0.355],
      ]),
    );
    put(
      scarf,
      0xb62110,
      shell([
        [0, 0.06, 0.018],
        [0.21, 0.056, 0.015, 0.045, -0.052],
        [0.45, 0.045, 0.013, 0.132, -0.058],
        [0.61, 0.011, 0.01, 0.125, -0.145],
      ]),
    );
    box(body, coal, 0.014, 0.435, 0.014, 0.1, 0.648, 0.209, 0);
  }
  put(
    head,
    coal,
    shell([
      [0, 0.076, 0.091, -0.029],
      [0.073, 0.111, 0.138, -0.007],
      [0.184, 0.13, 0.135],
      [0.214, 0.106, 0.1],
    ]),
  );
  put(
    head,
    armor,
    shell([
      [0.143, 0.137, 0.14, 0.012],
      [0.199, 0.142, 0.162],
      [0.253, 0.115, 0.129, 0.013],
      [0.28, 0.052, 0.07, 0.018],
    ]),
  );
  if (civilian)
    put(
      head,
      cloth,
      shell([
        [-0.02, 0.168, 0.117, 0.073],
        [0.081, 0.149, 0.122, 0.065],
        [0.2, 0.147, 0.141, 0.046],
        [0.257, 0.123, 0.139, 0.03],
        [0.281, 0.052, 0.067, 0.028],
      ]),
    );
  if (guard)
    put(
      head,
      armor,
      shell([
        [0.164, 0.169, 0.182],
        [0.179, 0.154, 0.173],
        [0.217, 0.134, 0.15],
      ]),
    );
  box(head, coal, 0.227, 0.077, 0.072, 0, 0.134, -0.104, 0.03);
  box(head, eye, 0.156, 0.018, 0.006, 0, 0.137, -0.14, 0, true);
  box(head, steel, 0.113, 0.087, 0.079, 0, 0.059, -0.129, 0.023);
  for (let i = -1; i <= 1; i++) box(head, coal, 0.009, 0.041, 0.006, i * 0.022, 0.062, -0.169, 0);

  const limbs = [-1, 1].map((s) => {
    box(head, steel, 0.05, 0.104, 0.093, s * 0.119, 0.109, 0, 0.024);
    if (guard) {
      box(body, coal, 0.105, 0.234, 0.185, s * 0.162, 0.007, 0, 0.018);
      box(body, armor, 0.087, 0.105, 0.19, s * 0.162, 0.067, 0, 0.018);
    }
    const arm = joint(body, s * 0.23, 0.48),
      fore = joint(arm, 0, -0.32);
    put(
      arm,
      cloth,
      shell([
        [-0.348, 0.064, 0.066],
        [-0.286, 0.078, 0.079],
        [-0.19, 0.084, 0.086],
        [-0.068, 0.099, 0.104],
        [0.036, 0.084, 0.085],
        [0.073, 0.045, 0.055],
      ]),
    );
    put(
      arm,
      armor,
      shell([
        [-0.129, 0.103, 0.112],
        [-0.032, 0.112, 0.121],
        [0.043, 0.094, 0.098],
        [0.087, 0.05, 0.071],
      ]),
    );
    if (guard)
      put(
        arm,
        steel,
        shell([
          [-0.138, 0.116, 0.132],
          [-0.007, 0.13, 0.141],
          [0.074, 0.111, 0.111],
          [0.105, 0.066, 0.078],
        ]),
      );
    put(
      arm,
      rider ? red : ivory,
      shell([
        [-0.186, 0.09, 0.094],
        [-0.15, 0.094, 0.099],
      ]),
    );
    put(
      fore,
      cloth,
      shell([
        [-0.266, 0.051, 0.056],
        [-0.125, 0.08, 0.078],
        [-0.06, 0.076, 0.077],
        [0.022, 0.061, 0.057],
      ]),
    );
    put(
      fore,
      coal,
      shell([
        [-0.276, 0.061, 0.062],
        [-0.208, 0.069, 0.071],
      ]),
    );
    const glove = joint(fore, 0, -0.27);
    put(
      glove,
      coal,
      shell([
        [-0.093, 0.036, 0.052],
        [-0.049, 0.038, 0.056],
        [0.016, 0.029, 0.04],
      ]),
    );
    const fingers = joint(glove, 0, -0.081);
    for (let i = 0; i < 4; i++) {
      const len = [0.067, 0.073, 0.068, 0.054][i];
      box(fingers, steel, 0.028, len, 0.023, s * 0.011, -len * 0.41, (i - 1.5) * 0.024, 0.01);
    }
    box(glove, coal, 0.036, 0.065, 0.038, -s * 0.025, -0.059, -0.041, 0.013);
    const gun = joint(glove, 0, -0.067);
    if (s < 0 && !civilian && !rider) {
      box(gun, coal, 0.064, 0.165, 0.055, 0, 0.012, 0);
      box(gun, steel, 0.08, 0.088, 0.317, 0, 0.107, -0.116);
      box(gun, coal, 0.054, 0.056, 0.117, 0, 0.11, -0.302);
      box(gun, amber, 0.056, 0.019, 0.052, 0, 0.158, -0.074);
    }
    const thigh = joint(hips, s * 0.11),
      calf = joint(thigh, 0, -0.43),
      boot = joint(calf, 0, -0.42);
    put(
      thigh,
      steel,
      shell([
        [-0.478, 0.066, 0.07],
        [-0.36, 0.081, 0.09],
        [-0.23, 0.097, 0.104],
        [-0.073, 0.094, 0.121],
        [0.04, 0.078, 0.102],
      ]),
    );
    if (!civilian && !mark) box(thigh, coal, 0.063, 0.173, 0.135, s * 0.087, -0.188, 0, 0.012);
    put(
      calf,
      coal,
      shell([
        [-0.436, 0.069, 0.075],
        [-0.33, 0.077, 0.081],
        [-0.16, 0.085, 0.101, 0.014],
        [-0.066, 0.076, 0.086],
        [0.046, 0.068, 0.064],
      ]),
    );
    for (const y of [-0.31, -0.238])
      put(
        calf,
        steel,
        shell([
          [y, 0.086, 0.099, 0.008],
          [y + 0.022, 0.086, 0.101, 0.008],
        ]),
      );
    box(calf, armor, 0.132, 0.17, 0.083, 0, -0.047, -0.067, 0.029);
    put(
      boot,
      coal,
      shell([
        [-0.11, 0.086, 0.159, -0.065],
        [-0.083, 0.091, 0.162, -0.065],
        [-0.036, 0.087, 0.146, -0.062],
        [0.016, 0.074, 0.093, -0.009],
        [0.081, 0.071, 0.078],
      ]),
    );
    return { s, arm, fore, glove, gun, fingers, thigh, calf, boot };
  });
  finish();
  function pose(t: number, walk: number, riding: boolean, aim: boolean, hurt: number, neutral = false) {
    const swing = Math.sin(t * 9) * walk;
    hips.position.y = riding ? 1.07 : 0.96 - 0.042 * Math.abs(swing);
    const lean = (body.rotation.x = riding
      ? -0.48
      : neutral
        ? 0
        : 0.012 * Math.sin(t * 3) - walk * 0.14 + hurt * 0.53);
    head.rotation.x = -lean * 0.74;
    scarf.rotation.x = (riding ? 1.96 : 1.47) + 0.089 * Math.sin(t * 8);
    scarf.rotation.z = 0.13 * Math.sin(t * 5);
    for (const { s, arm, fore, glove, gun, fingers, thigh, calf, boot } of limbs) {
      thigh.rotation.set(riding ? 1.28 : s * swing * 0.64, 0, riding ? s * 0.29 : 0);
      calf.rotation.x = riding ? -1.81 : -Math.max(0, -s * Math.cos(t * 9)) * walk * 0.69;
      boot.rotation.x = riding ? 0.32 : -(thigh.rotation.x + calf.rotation.x) * 0.78;
      const firing = aim && !civilian && s < 0;
      arm.rotation.set(
        riding ? 1.43 : firing ? 1.41 - lean : neutral ? 0 : -s * swing * 0.54 - 0.09,
        0,
        s * (neutral ? Math.PI / 2 : riding ? 0.14 : mark || civilian ? 0.151 : 0.097),
      );
      fore.rotation.x = riding ? 0.68 : firing ? 0.16 : neutral ? 0 : 0.23;
      glove.rotation.x = riding || firing ? -Math.PI / 2 : neutral ? 0 : -0.35;
      fingers.rotation.z = neutral ? 0 : -s * 1.12;
      gun.visible = !neutral;
      gun.rotation.x = firing ? 0 : -1.28;
    }
  }
  pose(0, 0, false, false, 0);
  return { root, pose };
}

export function makeBike(ridden = false) {
  const root = new T.Group(),
    { put, box, finish } = workshop();
  const along = (g: T.BufferGeometry) => g.rotateX(Math.PI / 2);
  const tube = (radius: number, length: number) =>
    along(new T.CylinderGeometry(radius, radius, length, 16));
  // Section lofted along the wheelbase, narrow enough to straddle at the seat.
  put(
    root,
    coal,
    along(
      shell(
        [
          [-1.63, 0.12, 0.131],
          [-1.33, 0.314, 0.31],
          [-0.78, 0.23, 0.332],
          [-0.37, 0.156, 0.22],
          [0.314, 0.16, 0.217],
          [0.79, 0.381, 0.312],
          [1.29, 0.285, 0.257],
        ],
        8,
      ),
    ),
    0,
    0.703,
    0,
  );
  put(
    root,
    ivory,
    along(
      shell(
        [
          [-1.87, 0.117, 0.081, 0.09],
          [-1.712, 0.222, 0.173, 0.066],
          [-1.29, 0.313, 0.249, 0.013],
          [-0.91, 0.274, 0.25],
          [-0.696, 0.199, 0.171],
        ],
        8,
      ),
    ),
    0,
    0.954,
    0,
  );
  box(root, coal, 0.31, 0.149, 0.77, 0, 0.892, 0.044, 0.071);
  box(root, steel, 0.102, 0.423, 0.12, 0, 1.131, -0.84);
  box(root, alloy, 0.76, 0.038, 0.049, 0, 1.319, -0.82);
  box(root, coal, 0.316, 0.206, 0.14, 0, 1.267, -0.913, 0.024);
  box(root, 0x83fbec, 0.259, 0.096, 0.01, 0, 1.29, -0.839, 0, true);
  box(root, 0xfff1b7, 0.254, 0.083, 0.036, 0, 0.881, -1.867, 0.018, true);
  box(root, amber, 0.224, 0.05, 0.278, 0, 1.177, -1.296);
  box(root, steel, 0.59, 0.05, 0.147, 0, 0.473, -0.183);
  box(root, ivory, 0.476, 0.232, 0.804, 0, 0.989, 0.763, 0.079);
  box(root, coal, 0.433, 0.133, 0.083, 0, 0.979, 1.151);
  box(root, 0xff1306, 0.381, 0.069, 0.02, 0, 0.973, 1.201, 0.009, true);
  box(root, coal, 0.313, 0.211, 0.037, 0, 0.663, 1.318);

  // Registration stencil painted onto a battered plate.
  const plate = document.createElement('canvas');
  plate.width = 256;
  plate.height = 128;
  const ctx = plate.getContext('2d')!;
  ctx.fillStyle = '#cdc6ad';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#181d23';
  ctx.font = 'bold 77px monospace';
  ctx.fillText('W 042', 10, 92);
  const tex = new T.CanvasTexture(plate);
  tex.colorSpace = T.SRGBColorSpace;
  const tag = new T.Mesh(new T.PlaneGeometry(0.291, 0.15), new T.MeshBasicMaterial({ map: tex }));
  tag.position.set(0, 0.667, 1.339);
  root.add(tag);

  for (const s of [-1, 1]) {
    box(root, coal, 0.184, 0.055, 0.06, s * 0.298, 1.322, -0.82);
    box(root, steel, 0.056, 0.128, 0.068, s * 0.387, 1.36, -0.879);
    box(root, ivory, 0.196, 0.097, 0.06, s * 0.411, 1.451, -0.921, 0.028);
    box(root, alloy, 0.17, 0.074, 0.013, s * 0.411, 1.451, -0.886);
    box(root, steel, 0.172, 0.144, 0.681, s * 0.303, 0.652, 0.692);
    box(root, amber, 0.131, 0.14, 0.428, s * 0.278, 0.899, -1.28, 0.031);
    for (let i = 0; i < 6; i++)
      box(root, coal, 0.073, 0.214, 0.041, s * 0.253, 0.696, -1.21 + i * 0.067, 0);
    const x = s * 0.462;
    put(root, coal, tube(0.235, 1.095), x, 0.755, 0.926);
    put(
      root,
      ivory,
      along(
        shell(
          [
            [-0.03, 0.119, 0.132, 0.051],
            [0.15, 0.244, 0.246, 0.036],
            [0.362, 0.299, 0.31],
            [1.023, 0.3, 0.303],
            [1.21, 0.254, 0.267],
          ],
          10,
        ),
      ),
      x,
      0.765,
      0,
    );
    for (const z of [0.585, 0.719]) {
      put(root, amber, tube(0.315, 0.095), x, 0.765, z);
    }
    put(root, coal, tube(0.313, 0.044), x, 0.765, 0.869);
    put(root, alloy, tube(0.279, 0.131), x, 0.746, 1.251);
    put(root, steel, tube(0.268, 0.117), x, 0.746, 1.368);
    put(root, coal, tube(0.252, 0.137), x, 0.746, 1.47);
    put(root, red, new T.TorusGeometry(0.196, 0.031, 6, 20), x, 0.746, 1.538, true);
    put(root, 0xffbaa3, new T.TorusGeometry(0.196, 0.008, 4, 20), x, 0.746, 1.571, true);
    put(root, 0xff3300, tube(0.117, 0.018), x, 0.746, 1.54, true);
    put(root, 0xffede0, tube(0.082, 0.02), x, 0.746, 1.546, true);
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6;
      put(
        root,
        steel,
        new T.BoxGeometry(0.055, 0.047, 0.241).rotateZ(angle),
        x - 0.252 * Math.sin(angle),
        0.746 + 0.252 * Math.cos(angle),
        1.421,
      );
    }
    box(root, steel, 0.161, 0.091, 0.398, x, 1.059, 0.406, 0.026);
    for (let i = 0; i < 5; i++) box(root, coal, 0.131, 0.021, 0.042, x, 1.106, 0.277 + i * 0.063, 0);
    box(root, coal, 0.072, 0.172, 0.462, s * 0.738, 0.751, 0.538);
    box(root, ivory, 0.022, 0.066, 0.335, s * 0.776, 0.776, 0.538);
    // Edge nicks and soot on the curved paintwork.
    for (let i = 0; i < 58; i++) {
      const a = (i * 2.4) % (2 * Math.PI),
        z = 0.371 + ((i * 0.0991) % 0.645);
      put(
        root,
        i % 3 ? steel : alloy,
        new T.BoxGeometry(0.011, 0.008, 0.01 + (i % 7) * 0.006).rotateZ(a),
        x - 0.297 * Math.sin(a),
        0.764 + 0.297 * Math.cos(a),
        z,
      );
    }
  }
  finish();
  if (ridden) {
    const rider = makePerson('hunter');
    rider.pose(0, 0, true, false, 0);
    root.add(rider.root);
    root.userData.animate = (time: number) => rider.pose(time, 0, true, false, 0);
  }
  return root;
}
