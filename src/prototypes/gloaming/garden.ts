import * as T from 'three';
import { Forms, type P } from './forms';
import { paint, random, grain, turn, lamps, halo } from './paint';
import { brass, cream, iron, stone, type Light } from './quay';
import { nursery } from './nursery';

export function garden(f: Forms, scene: T.Scene, light: Light) {
  const r = random(573);
  const trees: T.Group[] = [];
  const posts: T.Group[] = [];
  const shade = halo('#171720', 'dd', true);
  const { grove, spray } = nursery();
  for (const [x, z, k, col] of [
    [12, -2.25, 1.15, 0],
    [19, -6.68, 1.05, 1],
    [21, 1.08, 1.45, 3],
    [21.73, -1.75, 0.87, 2],
    [23.6, -4.79, 1.68, 3],
    [22, 4.7, 1.08, 3],
    [9.11, -8, 0.85, 2],
    [15.5, -8.75, 1.19, 3],
    [-13.34, 6.6, 1.26, 0],
    [-14, -4, 1.16, 3],
    [-16, 2, 1.13, 1],
    [5.1, 9.35, 1.15, 1],
    [20, 9.65, 1.18, 0],
    [15.21, 9.5, 1.22, 3],
  ]) {
    const batch = new Forms(),
      crown = new T.Group();
    crown.userData.root = new T.Vector3(x, 0, z);
    trees.push(crown);
    scene.add(crown);
    batch.floor(x, 0.035, z, 5.9 * k, 5.9 * k, 0xffffff, shade);
    grove(batch, x, z, k, col, (x, y, z, k) => {
      const lamp = light(x, y, z, k);
      crown.add(lamp);
      return lamp;
    });
    batch.finish(crown);
    for (let j = 0; j < 17; j++) {
      const a = j * 2.4,
        d = 0.45 + r() * 0.76;
      spray(
        f,
        x + Math.cos(a) * d,
        0.004,
        z + Math.sin(a) * d,
        0.4 + 0.43 * r(),
        0.25 + 0.31 * r(),
        j % 7 === 0 ? 2 : 0,
      );
    }
  }
  // Longitudinal grain on the individual weathered laths.
  const cedar = paint(128, 16, (c) => {
    c.fillStyle = '#824830';
    c.fillRect(0, 0, 128, 16);
    for (let i = 0; i < 83; i++) {
      c.fillStyle = i % 4 ? '#230d163a' : '#ffc58958';
      c.fillRect(r() * 169 - 41, r() * 16, r() * 53, 1);
    }
    c.fillStyle = '#c98251';
    c.fillRect(0, 0, 128, 1);
    c.fillStyle = '#2e1f21';
    c.fillRect(0, 15, 128, 1);
    for (const x of [10, 116]) {
      c.fillStyle = '#321f21';
      c.fillRect(x, 6, 3, 4);
      c.fillStyle = '#be9061';
      c.fillRect(x, 6, 2, 2);
    }
    grain(c, 27);
  });
  function bench(x: number, z: number) {
    f.floor(x, 0.027, z, 4.1, 1.84, 0xffffff, shade);
    for (const i of [-1, 1]) {
      const u = x + i * 1.23;
      for (const s of [-1, 1]) {
        const foot = z + s * 0.41;
        f.box(u, 0, foot, 0.177, 0.068, 0.184, iron);
        f.bar([u, 0.03, foot], [u, 0.53, z + s * 0.19], 0.064, iron, 0.103);
        f.bar([u, 0.29, z + s * 0.279], [u, 0.5, z], 0.032, 0x7e5944);
      }
      f.bar([u, 0.51, z + 0.43], [u, 0.51, z - 0.46], 0.09, iron);
      f.bar([u, 0.47, z - 0.24], [u, 1.58, z - 0.59], 0.089, iron, 0.054);
      f.bar([u, 1.48, z - 0.55], [u, 1.63, z - 0.6], 0.09, brass, 0.006);
      // Curls forged back into each armrest.
      let start: P = [u, 0.94, z - 0.38];
      for (let j = 0; j <= 10; j++) {
        const a = (turn * j) / 11;
        const radius = 0.162 - j * 0.009;
        const end: P = [u, 0.81 + radius * Math.cos(a), z + 0.24 + radius * Math.sin(a)];
        f.bar(start, end, j ? 0.039 : 0.059, j ? iron : 0xb08153, 0.041, 4);
        start = end;
      }
      f.bar([u, 0.49, z + 0.135], [u, 0.94, z + 0.045], 0.046, iron, 0.036);
    }
    for (let j = 0; j < 4; j++) {
      const v = z - 0.26 + 0.199 * j;
      f.box(x, 0.516, v, 2.96, 0.078, 0.178, 0x603321);
      f.floor(x, 0.598, v, 2.96, 0.181, 0xffffff, cedar);
    }
    for (let j = 0; j < 3; j++) {
      const v = z - 0.359 - j * 0.072,
        h = 0.833 + j * 0.22;
      f.box(x, h, v, 2.96, 0.202, 0.083, 0x603021);
      for (const s of [-1, 1]) f.wall(x, h, v + 0.043 * s, 2.958, 0.2, 0xffffff, cedar);
    }
    // Bronze memorial, brass taper pins.
    f.box(x, 1.295, z - 0.446, 0.64, 0.155, 0.061, 0xc59a61);
    for (const s of [-1, 1]) f.box(x + s * 0.271, 1.358, z - 0.405, 0.022, 0.027, 0.019, iron);
    for (const h of [1.34, 1.39]) f.box(x, h, z - 0.409, 0.386, 0.016, 0.01, 0x604335);
    if (x === 12 && z > 0) {
      // An envelope someone has left behind, held down by a wax seal.
      f.box(x - 0.72, 0.609, z, 0.448, 0.022, 0.293, cream, '', -0.18);
      for (const s of [-1, 1])
        f.bar([x - 0.72 + s * 0.215, 0.64, z + 0.14], [x - 0.72, 0.64, z - 0.031], 0.007, 0x744336, 0.007, 4);
      f.lathe(
        x - 0.72,
        0.64,
        z - 0.026,
        [
          [0, 0.05],
          [0.022, 0.046],
        ],
        0x9e2830,
        8,
      );
    }
  }
  bench(12, 0.37);
  bench(12, -7.76);
  bench(-12.7, -6.2);
  bench(18, 8.98);
  // Dry-laid border around the memorial grove. Leave the path to the bench clear.
  for (let i = 0; i < 38; i++) {
    const a = (i * turn) / 38;
    if (Math.cos(a) > 0.788) continue;
    const x = 12 + 3.51 * Math.sin(a),
      z = -1.7 + 3.17 * Math.cos(a);
    f.box(x, 0.012, z, 0.549, 0.131 + r() * 0.032, 0.26, 0xba9d79, 'stone', a);
  }
  for (let i = 0; i < 126; i++) {
    const a = i * 2.39996,
      d = 0.65 + r() * 0.298;
    const x = 12 + Math.sin(a) * 3.52 * d,
      z = -1.7 + Math.cos(a) * 3.21 * d;
    if (z > -0.32 && Math.abs(x - 12) < 1.69) continue;
    spray(f, x, 0.01, z, 0.76 + r() * 0.54, 0.43 + r() * 0.79, i % 6 === 0 ? 0 : Math.sin(5 * a) > 0.3 ? 2 : 1);
  }
  for (let i = 0; i < 208; i++) {
    const x = 5.6 + r() * 14,
      z = (i % 2 === 1 ? 1 : -1) * (7.93 + r() * 1.06);
    if ((z < 0 && Math.abs(x - 12) < 1.71) || (z > 0 && Math.abs(x - 18) < 1.7)) continue;
    spray(f, x, 0.01, z, 1.01 + r() * 0.56, 0.48 + r() * 0.65, i % 4 === 1 ? 0 : Math.sin(x * 2) > 0 ? 2 : 1);
  }
  for (let i = 0; i < 123; i++) {
    const x = 19.49 + r() * 5.6,
      z = -8 + r() * 18;
    spray(f, x, 0.01, z, 0.8 + r() * 0.86, 0.35 + r() * 0.88, i % 8 ? 0 : 1);
  }
  for (const [x, z] of [
    [-8.3, -6.31],
    [-1.15, -6.61],
    [5.25, -6.47],
    [-9, 2.69],
    [4, 8.7],
    [16, 1.4],
  ]) {
    f.floor(x, 0.026, z, 1.9, 1.9, 0xffffff, shade);
    f.lathe(
      x,
      0,
      z,
      [
        [0, 0.34],
        [0.104, 0.35],
        [0.18, 0.26],
        [0.224, 0.32, brass],
        [0.26, 0.32],
        [0.6, 0.49],
        [0.7, 0.47],
        [0.724, 0.53, brass],
        [0.83, 0.55],
        [0.856, 0.423, iron],
      ],
      0x457071,
      10,
      'wash',
    );
    for (let j = 0; j < 10; j++) {
      const a = (turn * j) / 10;
      f.bar(
        [x + 0.32 * Math.sin(a), 0.292, z + 0.32 * Math.cos(a)],
        [x + 0.476 * Math.sin(a), 0.62, z + 0.476 * Math.cos(a)],
        0.029,
        0x926846,
        0.019,
        4,
      );
    }
    for (let j = 0; j < 7; j++) {
      const a = (j * turn) / 7;
      spray(f, x + Math.sin(a) * 0.25, 0.78, z + Math.cos(a) * 0.25, 0.697, 0.45 + 0.47 * r(), j % 3 ? 1 : 2);
    }
  }
  // Harbour railing with gilded finials.
  const lattice = paint(132, 60, (c) => {
    // A continuous pointed arcade under the cap rail, with a fleur at each cusp.
    for (let i = 0; i < 4; i++) {
      const u = 33 * i;
      c.strokeStyle = '#271e23';
      c.lineWidth = 2.7;
      c.beginPath();
      c.moveTo(u, 51);
      c.quadraticCurveTo(u + 2, 28, u + 16.5, 10);
      c.quadraticCurveTo(u + 31, 28, u + 33, 51);
      c.stroke();
      c.fillStyle = '#96714c';
      c.fillRect(u + 13, 10, 7, 3);
      for (const x of [u, u + 16.5]) {
        c.strokeStyle = '#31232a';
        c.lineWidth = 2.7;
        c.beginPath();
        c.arc(x, 35, 5.8, 0, turn);
        c.stroke();
      }
      c.strokeStyle = '#ab754e';
      c.lineWidth = 1.85;
      c.beginPath();
      c.moveTo(u + 11, 2);
      c.lineTo(u + 16.5, 9);
      c.lineTo(u + 22, 2);
      c.stroke();
    }
    grain(c, 22);
  });
  for (const [x, z, n] of [
    [-17, 10.55, 17],
    [6.5, -8.53, 7],
  ]) {
    f.box(x + n * 1.15, 0, z, n * 2.3, 0.29, 0.46, stone, 'stone');
    for (let j = 0; j <= n; j++) {
      const u = x + j * 2.3;
      f.lathe(
        u,
        0.24,
        z,
        [
          [0, 0.132],
          [0.19, 0.13],
          [0.26, 0.063],
          [1.16, 0.063],
          [1.26, 0.11, brass],
          [1.37, 0.018, brass],
        ],
        iron,
        6,
      );
      if (j < n) {
        f.wall(u + 1.15, 0.292, z, 2.3, 0.91, 0xffffff, lattice);
        for (let k = 1; k < 8; k += 2) f.box(u + k * 0.2875, 0.23, z, 0.045, 0.94, 0.045, iron);
        for (const h of [0.44, 1.18]) f.box(u + 1.15, h, z, 2.3, 0.08, 0.09, iron);
      }
    }
  }
  // Amber panes with dark leading and an etched star. The glass
  // wraps the octagonal housing so it also reads from the back.
  const pane = paint(48, 96, (c) => {
    const glint = c.createRadialGradient(24, 51, 1, 24, 50, 52);
    glint.addColorStop(0, '#fffacf');
    glint.addColorStop(0.48, '#ffdf7f');
    glint.addColorStop(0.79, '#ff9e44');
    glint.addColorStop(1, '#9a4e28');
    c.fillStyle = glint;
    c.fillRect(0, 0, 48, 96);
    c.strokeStyle = '#572d22';
    c.lineWidth = 5;
    c.strokeRect(0, 0, 48, 96);
    for (const y of [3, 93]) {
      const sign = y === 3 ? 1 : -1;
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(24, y + sign * 21);
      c.lineTo(48, y);
      c.lineWidth = 3;
      c.stroke();
      c.fillStyle = '#a45425';
      c.fillRect(18, y + sign * 9 - 5, 12, 10);
    }
    c.beginPath();
    c.moveTo(24, 35);
    c.lineTo(32, 49);
    c.lineTo(24, 61);
    c.lineTo(16, 49);
    c.closePath();
    c.fillStyle = '#ffad38';
    c.fill();
    grain(c, 26);
  });
  for (const [x, z] of lamps) {
    const post = new Forms(),
      base = new T.Group();
    post.floor(x, 0.031, z, 1.45, 1.45, 0xffffff, shade);
    post.lathe(
      x,
      0,
      z,
      [
        [0, 0.31],
        [0.073, 0.367],
        [0.11, 0.34, brass],
        [0.17, 0.31],
        [0.23, 0.21],
        [0.79, 0.17],
        [0.87, 0.24, brass],
        [0.98, 0.18],
        [1.04, 0.105],
        [1.1, 0.13, brass],
        [1.19, 0.092],
        [1.247, 0.097, brass],
        [1.3, 0.089],
        [2.71, 0.082],
        [2.76, 0.12, brass],
        [2.82, 0.107],
        [3.2, 0.07],
        [3.28, 0.15, brass],
        [3.51, 0.21],
        [3.6, 0.29],
        [4.28, 0.346, 0x412b2b],
        [4.3, 0.445, brass],
        [4.33, 0.5],
        [4.39, 0.47],
        [4.42, 0.39, brass],
        [4.61, 0.145, 0x4b5753],
        [4.67, 0.147],
        [4.82, 0.028, brass],
      ],
      iron,
      8,
    );
    for (let j = 0; j < 8; j++) {
      const corner = (a: number, h: number, d: number): P => [
        x + Math.cos((turn * a) / 8) * d,
        h,
        z + Math.sin((turn * a) / 8) * d,
      ];
      post.face(
        [
          corner(j, 3.595, 0.302),
          corner(j + 1, 3.595, 0.302),
          corner(j + 1, 4.287, 0.412),
          corner(j, 4.287, 0.412),
        ],
        0xffffff,
        pane,
        1.24,
      );
      post.bar(corner(j, 3.56, 0.303), corner(j, 4.3, 0.415), 0.021, iron, 0.023, 4);
      post.bar(corner(j, 0.242, 0.218), corner(j, 0.79, 0.183), 0.022, 0x855f42, 0.021, 4);
      if (j % 2) continue;
      // Scrolled diagonal braces and gold-tipped spearheads.
      let p = corner(j, 2.77, 0.06);
      for (let i = 1; i <= 7; i++) {
        const a = i / 7;
        const q = corner(j, 2.78 + 0.81 * a, 0.068 + 0.24 * a + 0.108 * Math.sin(a * 3.14));
        post.bar(p, q, 0.024, iron, 0.024, 4);
        p = q;
      }
      post.bar(corner(j, 3.38, 0.304), corner(j, 3.63, 0.315), 0.054, brass, 0.005, 4);
    }
    post.finish(base);
    base.userData.root = new T.Vector3(x, 0, z);
    posts.push(base);
    const bulb = light(x, 3.93, z, 2.95);
    base.add(bulb);
    scene.add(base);
  }
  function garland(a: P, b: P, depth: number, n: number) {
    let p = a;
    for (let j = 1; j <= n; j++) {
      const u = j / n,
        q: P = [
          a[0] + u * (b[0] - a[0]),
          a[1] + u * (b[1] - a[1]) - 4 * depth * u * (1 - u),
          a[2] + u * (b[2] - a[2]),
        ];
      f.bar(p, q, 0.017, iron, 0.017, 4);
      if (j !== n) {
        f.lathe(
          q[0],
          q[1] - 0.27,
          q[2],
          [
            [0, 0.026],
            [0.096, 0.09],
            [0.18, 0.063],
            [0.27, 0.032, iron],
          ],
          j % 3 === 0 ? 0xff925a : 0xffea90,
          5,
        );
        light(q[0], q[1] - 0.15, q[2], 0.75);
      }
      p = q;
    }
  }
  // The overhead light wires hang from braced brackets beyond the eaves.
  for (const [x, y, z] of [
    [-8.3, 6.4, -6.71],
    [2.8, 6.48, -6.5],
  ]) {
    f.bar([x, y, -9.21], [x, y, z + 0.1], 0.045, iron);
    f.bar([x, y - 0.79, -9.21], [x, y, z - 0.23], 0.037, iron);
    f.lathe(
      x,
      y - 0.091,
      z,
      [
        [0, 0.031],
        [0.076, 0.087],
        [0.18, 0.023],
      ],
      brass,
      6,
    );
  }
  garland([-14, 6.7, -5], [-8.3, 6.4, -6.71], 0.64, 10);
  garland([-8.3, 6.4, -6.71], [2.8, 6.48, -6.5], 1.23, 21);
  garland([2.8, 6.48, -6.5], [8.2, 4.58, -6.7], 0.92, 10);
  garland([8.2, 4.58, -6.7], [12, 5, -2.2], 0.91, 11);
  garland([12, 5, -2.2], [16.6, 4.55, 1.3], 0.73, 10);
  const leaves = new T.BufferGeometry(),
    pos = new Float32Array(3 * 164);
  leaves.setAttribute('position', new T.BufferAttribute(pos, 3));
  const breeze = new T.Points(
    leaves,
    new T.PointsMaterial({ color: 0xffc673, size: 0.075, opacity: 0.83, transparent: true, depthWrite: false }),
  );
  breeze.frustumCulled = false;
  scene.add(breeze);
  return (t: number, camera: T.Camera, focus: T.Vector3, visit?: import('./responses').Visit) => {
    const dir = camera.position.clone().sub(focus).setY(0).normalize();
    for (const post of posts) {
      const v = post.userData.root.clone().sub(focus).setY(0);
      const depth = v.dot(dir);
      const side = Math.abs(v.x * dir.z - v.z * dir.x);
      post.visible =
        (visit?.kind === 'lamp' && post.userData.root.x === visit.x && post.userData.root.z === visit.z) ||
        depth < 0.48 ||
        side > 1.26 + Math.max(0, depth - 3) * 0.17;
    }
    for (const tree of trees) {
      const v = tree.userData.root.clone().sub(focus).setY(0);
      const depth = v.dot(dir);
      tree.visible = depth < (visit ? 1.34 : 2.6) || Math.abs(v.x * dir.z - v.z * dir.x) > 7.28;
    }
    for (let i = 0; i < pos.length; i += 3) {
      const age = (t * 0.073 + i * 0.81993) % 1;
      pos[i] = ((i * 1.87) % 34) - 14 + Math.sin(i + t * 0.72) * 0.57 + age * 3.7;
      pos[i + 1] = (1 - age) * (5.8 + 0.83 * Math.sin(i));
      pos[i + 2] = ((i * 1.2587) % 16) - 7 + Math.cos(i + t * 0.83) * 0.73;
    }
    leaves.attributes.position.needsUpdate = true;
  };
}
