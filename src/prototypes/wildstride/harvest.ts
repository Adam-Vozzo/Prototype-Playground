import { Batch, type Point } from './mesh';
import { type Workshop, timber, wood, brass, ink, wool, sides, red, gilt, cord } from './waycraft';

const { sin, cos } = Math;
// Small natural finds use the local stone and foliage palette. Collectable
// material lives on a second mesh so a worked site stays visibly picked over.
export function harvest(kind: string, w: Workshop) {
  const { frame: b, stone, region, rand } = w;
  const stock = new Batch(),
    leaf = region > 5 ? 0x718682 : region === 0 ? 0x9c852d : 0x526835;
  const frost = region > 5 ? 0xe0eef1 : leaf;
  const sprig = (x: number, z: number, scale: number) => {
    for (let i = 0; i < 6; i++) {
      const a = i * 2.39,
        u = sin(a) * scale,
        v = cos(a) * scale;
      b.tri(
        [x, z * 0.01, z],
        [x + 0.21 * u, 0.2 * scale, z + 0.26 * v],
        [x + 0.68 * u, (0.33 + rand() * 0.7) * scale, z + 0.62 * v],
        leaf,
        1 + rand() * 0.5,
      );
    }
  };
  for (let j = 0; j < 11; j++) {
    const x = sin(j * 2.4) * (1.1 + rand() * 0.65),
      z = cos(j * 2.4) * (1 + rand() * 0.38);
    if (j % 3) sprig(x, z, 0.35 + rand() * 0.43);
    else b.rock(x, 0.04, z, 0.14 + rand() * 0.23, 0.12, 0.27, stone, j, 0.78, frost);
  }
  if (kind === 'bramble') {
    for (let j = 0; j < 19; j++) {
      const x = sin(j * 2.4) * rand() * 1.35,
        z = cos(j * 2.4) * rand() * 0.62,
        h = 0.44 + rand() * 0.8;
      b.beam([x * 0.78, 0, z * 0.7], [x, h, z], 0.042, 0.018, timber);
      b.rock(x, h, z, 0.41, 0.31, 0.42, j % 2 ? leaf : 0x586b32, j, 0.8 + rand() * 0.4);
      for (let k = 0; k < 4; k++) {
        stock.rock(
          x + 0.21 * sin(k + j),
          h + 0.07 + 0.12 * cos(k + j * 0.2),
          z + 0.3 + 0.063 * k,
          0.067,
          0.098,
          0.069,
          k === 0 ? 0xff9c50 : 0xd42d26,
          j,
        );
      }
    }
  } else if (kind === 'fallen' || kind === 'hive') {
    const bee = kind === 'hive';
    b.beam([-0.65, -0.24, 0], [-0.7, bee ? 2.76 : 0.89, 0], 0.45, 0.32, 0x59382c, 9);
    b.beam([-0.7, bee ? 2.76 : 0.89, 0], [-0.7, bee ? 2.8 : 0.94, 0], 0.26, 0.26, 0xe3ad6b, 9);
    for (let j = 0; j < 5; j++) {
      const x = sin(j * 1.24) * 0.86,
        z = cos(j * 1.24) * 0.86;
      b.beam([-0.65, 0.41, 0], [-0.65 + x, 0.03, z], 0.19, 0.054, timber);
    }
    if (bee) {
      b.beam([-0.7, 1.94, 0], [0.42, 2.46, 0], 0.21, 0.091, timber);
      b.beam([0.42, 2.46, 0], [1.18, 2.28, 0], 0.091, 0.04, timber);
      for (let j = 0; j < 9; j++)
        b.rock(
          0.26 + sin(j * 4.37) * 0.85,
          2.52 + rand() * 0.74,
          cos(j * 2.1) * 0.47,
          0.66,
          0.46,
          0.49,
          leaf,
          j,
          1.2,
        );
      for (let i = 0; i < 6; i++) {
        const a = 0.19 + 0.23 * sin(i * 0.63);
        b.beam([0.43, 2.36 - i * 0.144, 0], [0.43, 2.22 - i * 0.144, 0], a * 0.9, a, i % 2 ? brass : 0xd9a353, 9);
      }
      b.rock(0.43, 1.91, 0.39, 0.092, 0.105, 0.04, ink);
      for (let i = 0; i < 13; i++)
        stock.rock(
          0.6 + sin(i * 3.4) * 0.64,
          1.84 + cos(i * 1.29) * 0.5,
          0.5 + sin(1.7 * i) * 0.42,
          0.044,
          0.042,
          0.062,
          gilt,
        );
    } else {
      const a: Point = [1.18, 0.43, 0.73],
        c: Point = [-0.12, 0.4, -1.5];
      stock.beam(c, a, 0.32, 0.41, 0x60402c, 10);
      for (let i = 0; i < 4; i++) {
        const offset = 0.013 * (i + 1);
        stock.beam(
          a,
          [a[0] + offset * 0.58, 0.43, a[2] + offset],
          0.365 - i * 0.09,
          0.365 - i * 0.09,
          [0xdfb778, 0xb27648, 0xf8ce88, 0xa76643][i],
          10,
        );
      }
      for (let i = 0; i < 5; i++) {
        const x = 0.18 + 0.16 * i;
        stock.beam(
          [x, 0.55, -0.9 + i * 0.31],
          [x - (0.44 * i) / 4, 0.95 + rand() * 0.38, -0.98 + i * 0.36],
          0.114,
          0.04,
          timber,
        );
      }
    }
  } else if (kind === 'mushroom') {
    b.rock(-0.3, 0.22, 0, 1.11, 0.53, 0.9, stone, 1, 1, leaf);
    for (let j = 0; j < 16; j++) {
      const x = sin(j * 2.39) * 1.15,
        z = cos(j * 2.39) * 0.88,
        h = 0.29 + rand() * 0.7;
      stock.beam([x, 0, z], [x + 0.04, h, z], 0.075, 0.046, wool);
      const cap = region === 2 ? 0x61cdce : j % 3 === 1 ? 0xe18b36 : 0xbc4235;
      stock.beam([x + 0.04, h - 0.02, z], [x + 0.04, h + 0.08, z], h * 0.33, h * 0.26, cap, 8);
      stock.beam([x + 0.04, h + 0.08, z], [x + 0.04, h * 1.24, z], h * 0.26, h * 0.11, cap, 8);
      stock.rock(x + 0.07, h + 0.1, z + h * 0.24, 0.027, 0.028, 0.027, wool);
    }
  } else if (kind === 'ore') {
    for (let i = 0; i < 11; i++) {
      const x = sin(i * 2.4) * 1.06,
        z = cos(i * 2.4) * 0.88,
        h = 0.42 + rand() * 1.41;
      b.rock(x, h * 0.24, z, 0.58, h, 0.62, stone, i, 0.67 + rand() * 0.29, region > 5 ? frost : stone);
      stock.beam(
        [x, h * 0.78, z + 0.3],
        [x + 0.26, h * 1.16, z + 0.52],
        0.146,
        0.03,
        region > 5 ? 0x8eefef : 0xeab375,
        5,
      );
    }
  } else {
    const stream = kind === 'spring';
    b.rock(0, -0.04, 0, 1.65, 0.12, 1.24, 0x477077, 0, 1, 0x68a5a5);
    for (let i = 0; i < 11; i++) {
      b.rock(
        1.35 * sin(i * 0.571),
        0.1,
        1.1 * cos(i * 0.571),
        0.37,
        0.29,
        0.33,
        stone,
        i,
        1,
        i % 3 === 0 ? frost : stone,
      );
      b.box(rand() * 1.7 - 0.85, 0.097, rand() * 1.22 - 0.55, 0.26, 0.015, 0.043, 0xb8dbd3, i * 0.17);
    }
    if (stream) {
      b.rock(0, 0.45, -0.81, 1.05, 1.19, 0.58, stone, 1, 1, frost);
      b.beam([-0.27, 0.85, -0.64], [-0.27, 0.69, 0.02], 0.145, 0.161, wood);
      stock.beam([-0.27, 0.71, 0.01], [-0.27, 0.084, 0.32], 0.08, 0.12, 0xc9f8ef);
      stock.rock(-0.27, 0.101, 0.36, 0.27, 0.065, 0.18, 0xeef9f1);
    } else {
      for (const side of sides) b.beam([side * 1.13, 0, -0.72], [side * 1.31, 1.81, -0.75], 0.075, 0.054, wood);
      for (let n = 0; n < 12; n++) {
        const x = -1.09 + n * 0.2,
          curve = x * x * 0.23;
        b.beam([x, 1.39 + curve, -0.74], [x * 0.72, 0.28 + curve, -0.64], 0.013, 0.014, wool, 4);
        if (n % 3 === 1) stock.rock(x, 0.76 + curve, -0.58, 0.099, 0.245, 0.074, 0xb3d0ca, n);
      }
      for (let j = 0; j < 8; j++)
        cord(
          b,
          Array.from({ length: 8 }, (_, k) => {
            const x = (k - 3.5) * 0.33;
            return [x * (1 - j * 0.034), 1.39 + x * x * 0.23 - j * 0.147, -0.74 + 0.011 * j] as Point;
          }),
          0.016,
          j === 0 ? red : timber,
        );
    }
  }
  const gathered = w.place(stock);
  w.cues.push((t, progress, _dark, reduced) => {
    if (kind === 'hive' && !reduced) {
      gathered.position.y = sin(t * 4) * 0.13;
      gathered.position.z = sin(t * 2) * 0.16;
    }
    gathered.visible = kind === 'spring' || kind === 'hive' || progress < 0.92;
  });
}
