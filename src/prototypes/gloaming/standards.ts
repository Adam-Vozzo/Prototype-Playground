import * as T from 'three';
import { Forms, type P } from './forms';
import { grain, paint, turn } from './paint';
import { worn } from './patina';

// The town's three guilds. Each design uses half a stencil, folded at
// the spine. Transparent notches and stitching keep the hems readable.
function cloth(guild: number) {
  return paint(64, 128, (c) => {
    const [dye, ink, braid] = [
      ['#872f39', '#ffce83', '#cf773b'],
      ['#1e4e53', '#e7c575', '#81a793'],
      ['#b98a3b', '#3a2536', '#fbdc8d'],
    ][guild];
    c.fillStyle = dye;
    c.fillRect(0, 0, 64, 128);
    for (let side of [-1, 1]) {
      c.save();
      c.translate(32, 0);
      c.scale(side, 1);
      c.fillStyle = ink;
      c.fillRect(28, 0, 2, 112);
      c.fillRect(25, 1, 1, 91);
      c.fillRect(-1, 13, 30, 1);
      c.fillRect(-1, 18, 30, 2);
      c.fillRect(-1, 90, 30, 2);
      c.fillRect(-1, 96, 30, 1);
      for (let j = 0; j < 6; j++) c.fillRect(2 + j * 4, 15, 2, 2);
      for (let j = 0; j < 10; j++) c.fillRect(26, 22 + 7 * j, 2, 2);
      function star(x: number, y: number, n: number) {
        for (let i = -n; i <= n; i++) c.fillRect(x - (n - Math.abs(i)), y + i, 1 + 2 * (n - Math.abs(i)), 1);
      }
      c.fillStyle = braid;
      for (let i = 0; i < 5; i++) c.fillRect(i * 5, 99 + i * 2, 5, 6);
      c.fillStyle = ink;
      star(0, 27, 4);
      star(17, 36, 2);
      if (guild === 0) {
        // moth with an envelope for a thorax
        for (let i = 0; i < 10; i++) {
          c.fillRect(1 + i * 2, 48 - i, 3, 6 + i);
          c.fillRect(2 + i, 62 + i, 2, 5 + i);
          c.fillRect(12 + i, 61 - i * 0.5, 2, 2);
        }
        c.fillStyle = dye;
        star(14, 48, 3);
        c.fillStyle = ink;
        c.fillRect(-1, 54, 12, 10);
        c.fillStyle = dye;
        for (let j = 0; j < 6; j++) c.fillRect(2 * j, 59 - j, 2, 2);
        c.fillStyle = ink;
        c.fillRect(0, 64, 2, 16);
        star(0, 81, 2);
      } else if (guild === 1) {
        // pierced astrolabe
        for (let i = 0; i < 51; i++) {
          const a = (turn * i) / 51;
          c.fillRect(Math.round(Math.sin(a) * 16), Math.round(Math.cos(a) * 16 + 56), 3, 3);
        }
        c.fillRect(0, 34, 2, 48);
        c.fillRect(0, 55, 23, 3);
        star(1, 56, 10);
        c.fillStyle = dye;
        star(0, 56, 5);
        c.fillStyle = ink;
        star(1, 56, 2);
        star(0, 82, 3);
      } else {
        // beacon in waves
        c.fillRect(0, 42, 10, 2);
        c.fillRect(0, 56, 9, 3);
        c.fillRect(1, 45, 6, 10);
        star(0, 36, 4);
        for (let i = 0; i < 4; i++) {
          c.fillRect(2 + i, 60 + i * 3, 4, 4);
          c.fillRect(10 + 3 * i, 53 - i * 2, 3, 2);
          c.fillRect(10 + 3 * i, 45 - i * 2, 3, 2);
        }
        for (let i = 0; i < 21; i++)
          for (let j = 0; j < 2; j++) c.fillRect(i, 74 + j * 6 + Math.round(2 * Math.sin(i / 2.4)), 1, 3);
      }
      for (let i = 0; i < 32; i++) {
        const length = guild === 2 ? 127 - i : guild === 0 ? 103 + Math.floor(i * 0.66) : 116 - (i % 4);
        c.clearRect(i, length, 1, 128 - length);
        c.fillRect(i, length - 4, 1, 2);
        if (i % 8 < 3) c.clearRect(i, 0, 1, 7);
      }
      c.restore();
    }
    worn(c, 93, 43 + guild);
    grain(c, 45);
  });
}

export function standards(scene: T.Scene) {
  const mats = [0, 1, 2].map(
    (i) => new T.MeshBasicMaterial({ map: cloth(i), alphaTest: 0.45, side: T.DoubleSide, vertexColors: true }),
  );
  const line = new Forms();
  const flags: { flag: T.Mesh<T.PlaneGeometry>; seed: number }[] = [];
  function mast(x: number, y: number, z: number) {
    line.lathe(
      x,
      0,
      z,
      [
        [0, 0.34],
        [0.29, 0.34],
        [0.45, 0.23],
        [1, 0.21],
        [1.18, 0.14],
        [y - 0.34, 0.092],
        [y - 0.24, 0.19, 0xbf915a],
        [y + 0.14, 0.113],
        [y + 0.22, 0.17, 0xe1b374],
        [y + 0.75, 0.008, 0xe1b374],
      ],
      0x312631,
      8,
    );
  }
  function length(a: P, b: P, count: number, sag: number, size: number) {
    const dx = b[0] - a[0],
      dz = b[2] - a[2];
    const point = (v: number): P => [
      a[0] + dx * v,
      a[1] + (b[1] - a[1]) * v - 4 * sag * v * (1 - v),
      a[2] + dz * v,
    ];
    for (let i = 0; i < 24; i++) line.bar(point(i / 24), point((i + 1) / 24), 0.026, 0x332329, 0.026, 4);
    for (let i = 0; i < count; i++) {
      const u = (i + 1) / (count + 1),
        [x, y, z] = point(u);
      const scale = size * (i % 2 ? 0.78 : 1),
        g = new T.PlaneGeometry(scale, scale * 2, 5, 9);
      const rgb = [];
      for (let j = 0; j < 10; j++)
        for (let k = 0; k < 6; k++) {
          const v = (0.94 - 0.019 * j) * [0.68, 1.06, 0.78, 0.93, 0.64, 0.99][k];
          rgb.push(v, v, v);
        }
      g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
      g.translate(0, -scale, 0);
      const flag = new T.Mesh(g, mats[(i + count) % 3]);
      flag.position.set(x, y, z);
      flag.rotation.order = 'YXZ';
      flag.rotation.y = -Math.atan2(dz, dx);
      flag.rotation.z = Math.atan2(b[1] - a[1] - 4 * sag * (1 - 2 * u), Math.hypot(dx, dz));
      flags.push({ flag, seed: i * 1.98 + x });
      scene.add(flag);
    }
  }
  const left: P = [-15.3, 8.26, -5.47],
    right: P = [6.8, 8.13, -6.86],
    east: P = [22.9, 7.8, -6.1],
    west: P = [-14.13, 8.6, 8.46];
  for (const p of [left, right, east, west]) mast(...p);
  length(left, right, 9, 1.38, 1.02);
  length(right, east, 6, 0.87, 0.95);
  length(left, west, 5, 1.67, 1.16);
  line.finish(scene);
  return (t: number, camera: T.Camera) => {
    for (const { flag, seed } of flags) {
      const pos = flag.geometry.getAttribute('position');
      flag.visible = camera.position.distanceToSquared(flag.position) > 29;
      if (!flag.visible) continue;
      for (let j = 0; j < pos.count; j++) {
        const x = j % 6,
          q = Math.floor(j / 6) / 9;
        pos.setZ(
          j,
          q *
            (0.12 * Math.sin(1.4 * x + q * 3.7 - 2.8 * t + seed) + 0.24 * Math.sin(2 * t + seed - q * 2.9) + 0.18),
        );
      }
      pos.needsUpdate = true;
    }
  };
}
