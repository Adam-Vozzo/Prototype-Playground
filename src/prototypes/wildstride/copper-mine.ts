import { Batch, sigil, type Point } from './mesh';
import {
  brass,
  cord,
  ease,
  gilt,
  ink,
  iron,
  loft,
  pennant,
  sides,
  timber,
  wood,
  type Workshop,
} from './waycraft';

const { sin, cos, PI } = Math;
const shale = 0x594452,
  red = 0x994f39,
  ochre = 0xbf7051,
  ore = 0xde8448,
  char = 0x352b37,
  blue = 0x356968;
const axleX = -2.27,
  axleY = 5.43,
  axleZ = -1.83,
  bucketX = 2.65;

// Edge-on seams run through the shale. Recess the adit behind successively
// darker timber frames, narrowing the rails as they disappear into the hill.
function gallery(w: Workshop, lamps: Batch) {
  const { frame: b, rand } = w;
  for (let j = 0; j < 14; j++) {
    const x = (j - 6.5) * 0.594,
      h = 2.43 + rand() * 0.89 + 1.52 * cos(0.68 * x);
    for (let k = 0; k < 3; k++) {
      const level = h * (0.4 * k + 0.16);
      b.rock(
        x,
        level,
        -4.71,
        0.95 + rand() * 0.19,
        h * 0.39,
        1.09,
        k === 2 ? red : shale,
        rand() * 2.7,
        0.84,
        k === 1 ? red : ochre,
      );
    }
  }
  for (const d of sides) {
    for (let j = 0; j < 6; j++) {
      const x = d * (1.68 + 0.47 * j),
        z = -3.14 + 0.127 * j;
      const h = 1.55 + rand() * 0.92;
      b.rock(x, h * 0.35, z, 0.72, h * 0.93, 0.89, red, j * 2.36, 0.94, ochre);
      b.rock(x, h * 1.19, z - 0.35, 0.65, h * 0.42, 0.77, shale, j * 1.14, 0.8, red);
      b.rock(x, 0.51, z + 0.97, 0.79, 1.18 + rand() * 0.57, 0.77, shale, j * 3.76, 1, ochre);
    }
    b.rock(1.57 * d, 2.71, -2.57, 0.69, 1.3, 0.94, shale, d, 1, ochre);
    b.rock(0.61 * d, 3.59, -2.93, 1.28, 0.77, 0.95, red, d, 0.88, ochre);
  }
  b.box(0, 1.83, -3.44, 2.46, 2.87, 0.21, 0x14111c);
  for (let j = 0; j < 6; j++) {
    const u = 1.27 - j * 0.138,
      z = -1.38 - j * 0.342,
      y = 2 * u + 0.63,
      plank = [timber, 0x603933, 0x4e3330, 0x32262e, 0x251e28, 0x191720][j];
    for (const d of sides) {
      b.box(u * d, (y - 0.46) / 2, z, 0.19, y + 0.46, 0.21, plank);
      b.beam([u * d, y - 0.66, z + 0.1], [(u - 0.51) * d, y, z + 0.1], 0.111, 0.111, plank, 6);
      if (j < 3) {
        b.box(u * d, 1.3, z, 0.24, 0.18, 0.25, iron);
        lamps.box((u - 0.153) * d, 1.74, z, 0.092, 0.22 - j * 0.029, 0.108, 0xff952d);
      }
    }
    b.box(0, y, z, 2 * u + 0.41, 0.24, 0.31, plank);
    b.box(0, 0.21 + j * 0.092, z, 1.62 - j * 0.095, 0.18, 0.23, plank);
  }
  for (const d of sides) {
    b.beam([d * 0.55, 0.24, -0.67], [d * 0.159, 0.82, -3.37], 0.073, 0.045, 0xd7b58c, 5);
    b.beam([d * 1.29, 0.03, -1.18], [d * 1.29, 3.41, -1.18], 0.151, 0.123, timber, 8);
    b.box(d * 1.29, 2.75, -1.17, 0.35, 0.19, 0.36, iron);
    b.rock(1.29 * d, 2.77, -0.98, 0.068, 0.078, 0.048, brass);
  }
  b.box(0, 3.22, -1.17, 3.29, 0.31, 0.37, wood);
  b.box(0, 3.39, -1.17, 3.2, 0.073, 0.38, brass);
  b.box(0, 3.13, -0.97, 0.83, 0.84, 0.11, blue);
  sigil(b, 0, 3.1, -0.889, 0.66, gilt, 1);
}

// A sheave and a winding wheel carry the same line. Rotate each by the
// length actually paid out, with spokes in a separate batch from the tower.
function wheel(w: Workshop, x: number, y: number, r: number) {
  const rim = new Batch(true);
  const at = (a: number, u: number, z = 0): Point => [u * cos(a), u * sin(a), z];
  for (let j = 0; j < 16; j++) {
    const a = (j * PI) / 8,
      b = a + PI / 8;
    for (const d of sides) {
      rim.beam(at(a, r, d * 0.13), at(b, r, d * 0.13), 0.098, 0.098, d === 1 ? ore : iron, 6);
    }
    rim.beam(at(a, r, 0), at(b, r, 0), 0.121, 0.121, char, 8);
    if (!(j % 2)) {
      rim.beam(at(a, 0), at(a, r), 0.096, 0.066, timber, 6);
      rim.beam(at(a, r, -0.17), at(a, r, 0.19), 0.052, 0.052, brass, 6);
    }
  }
  rim.beam([0, 0, -0.5], [0, 0, 0.24], 0.23, 0.23, iron, 10);
  rim.beam([0, 0, 0.23], [0, 0, 0.34], 0.183, 0.114, gilt, 10);
  return w.place(rim, [x, y, axleZ]);
}

function hoist(w: Workshop, lamps: Batch) {
  const { frame: b, rand } = w;
  // Two splayed trestles bridged behind the wheels. Riveted gussets keep
  // the red members legible against the orange cliff.
  for (const d of sides) {
    for (const k of sides) {
      const x = axleX + d * 1.41,
        z = -3.16 + k * 0.83;
      b.box(x, 0.91, z, 0.59, 2.54, 0.63, shale);
      b.beam([x, 1.17, z], [axleX + d * 0.63, 8.3, z], 0.242, 0.166, timber, 8);
      b.beam([x, 1.65, z], [axleX - d * 0.83, 5.41, z], 0.13, 0.1, wood, 6);
      for (const level of [2.22, 4.09, 6.72, 7.83]) {
        const u = x - d * 0.109 * (level - 1.17);
        b.box(u, level, z, 0.49, 0.19, 0.48, iron);
        b.box(u, level, z + 0.26, 0.092, 0.093, 0.074, brass);
      }
    }
    const z = -3.16 + d * 0.83;
    for (const y of [4.29, 5.42, 6.86, 8.08]) b.box(axleX, y, z, 2.77, 0.24, 0.29, timber);
    b.box(axleX + d * 0.87, 6.89, -3.13, 0.22, 0.23, 2.44, wood);
    b.beam([axleX + d * 0.94, 6.95, -2.25], [axleX, 9.08, -3.11], 0.14, 0.088, wood);
  }
  // Hood over the operators' platform with a narrow grille of firelight.
  b.box(axleX, 7.49, -3.18, 1.96, 1.24, 1.73, char);
  for (let j = 0; j < 4; j++) lamps.box(axleX + (j - 1.5) * 0.428, 7.54, -2.3, 0.28, 0.61, 0.082, 0xffb64d);
  for (const d of sides) {
    lamps.box(axleX + d * 0.984, 7.54, -3.11, 0.08, 0.65, 1.01, 0xffbc5b);
    b.tri([axleX - 1.16, 8.12, -3.16 + d], [axleX, 9.17, -3.16 + d], [axleX + 1.16, 8.12, -3.16 + d], red);
    for (let j = 0; j < 4; j++) {
      const p = (i: number, k: number): Point => [
        axleX + i * d * 0.37,
        9.23 - 0.33 * i + 0.0032 * i ** 3,
        -3.16 + k * 1.23,
      ];
      b.quad(p(j, -1), p(j, 1), p(j + 1, 1), p(j + 1, -1), j % 2 ? blue : 0x2e5960);
      for (const k of sides) b.beam(p(j, k), p(j + 1, k), 0.094, 0.094, k === 1 ? brass : blue, 6);
    }
  }
  b.beam([axleX, 9.25, -4.54], [axleX, 9.25, -1.74], 0.134, 0.134, iron);
  // Stepped lattice boom and the backstay over the ridge.
  const sheave = 0.51,
    headX = bucketX - sheave,
    headY = 7.28;
  for (const z of [-2.36, -3.04]) {
    const p = (u: number, h: number): Point => [-1.73 + u * 4.58, 5.34 + u * 1.88 + h, z];
    for (let j = 0; j < 6; j++) {
      b.beam(p(j / 6, -0.44), p((j + 1) / 6, 0.44), 0.069, 0.063, wood);
      b.beam(p(j / 6, 0.44), p((j + 1) / 6, -0.44), 0.069, 0.063, timber);
    }
    for (const d of sides) b.beam(p(0, d * 0.44), p(1, d * 0.44), 0.16, 0.115, iron, 6);
    b.beam([axleX, 8.16, z], [headX, 7.53, z], 0.055, 0.051, brass, 5);
    b.beam([axleX, 4.29, z], [0.93, 6.19, z], 0.151, 0.127, timber, 6);
  }
  for (const x of [headX, headX - 0.52]) b.box(x, headY, -2.73, 0.22, 0.66, 0.98, timber);
  const r = 1.22,
    main = wheel(w, axleX, axleY, r),
    end = wheel(w, headX, headY, sheave);
  const angle =
    Math.atan2(headY - axleY, headX - axleX) +
    Math.asin((sheave - r) / Math.hypot(headX - axleX, headY - axleY));
  b.beam(
    [axleX - r * sin(angle), axleY + r * cos(angle), axleZ],
    [headX - sheave * sin(angle), headY + sheave * cos(angle), axleZ],
    0.046,
    0.046,
    brass,
  );
  const strand = new Batch(true);
  strand.beam([0, 0, 0], [0, -1, 0], 0.051, 0.049, brass, 8);
  const cable = w.place(strand, [bucketX, headY, axleZ]);
  const skip = new Batch(true);
  loft(
    skip,
    [
      [0, 0.52, 0.52, iron],
      [0.16, 0.58, 0.58, wood],
      [0.78, 0.71, 0.71, char],
      [0.9, 0.78, 0.78, brass],
      [1, 0.74, 0.74, ink],
    ],
    12,
  );
  for (const d of sides) {
    cord(
      skip,
      [
        [0, 1.86, 0],
        [d * 0.73, 1.23, 0],
        [d * 0.65, 0.41, 0],
      ],
      0.053,
      iron,
    );
    skip.beam([0, 0.2, 0.59 * d], [0, 0.88, 0.75 * d], 0.064, 0.06, iron);
  }
  for (let j = 0; j < 9; j++) {
    const a = j * 2.4;
    skip.rock(0.41 * sin(a), 1, 0.42 * cos(a), 0.241, 0.22 + rand() * 0.29, 0.222, shale, j, 1, ore);
  }
  skip.rock(0, 1.12, 0, 0.34, 0.43, 0.34, red, 2, 1, ore);
  const load = w.place(skip, [bucketX, 1.32, axleZ]);
  // Idles on a slack drum. Once the wedge comes free the drum takes up
  // tension and runs a repeating, eased lift with a pause at each landing.
  w.cues.push((t, p, _dark, reduced) => {
    const drive = ease(p, 0.12, 0.93);
    const cycle = reduced ? 1 : ease(sin(t * 0.52), -0.89, 0.89);
    const travel = drive * (0.39 + 2.43 * cycle);
    const sway = reduced ? 0 : (0.014 + drive * 0.021) * sin(t * 1.85);
    const length = headY - 1.32 - 1.86 - travel;
    cable.scale.y = length;
    cable.rotation.z = sway;
    load.rotation.z = sway;
    load.position.set(bucketX + (length + 1.86) * sin(sway), headY - (length + 1.86) * cos(sway), axleZ);
    main.rotation.z = travel / r;
    end.rotation.z = travel / sheave;
  });
}

export function copperMine(w: Workshop) {
  const { frame: b, rand } = w;
  const lamps = new Batch(),
    copper = new Batch(true);
  gallery(w, lamps);
  hoist(w, lamps);
  pennant(w, -3.46, -3.13, 9.54, -1, 0xc54426);
  for (const d of sides) {
    for (let j = 0; j < 13; j++) {
      const x = d * (0.95 + rand() * 3.24),
        z = -0.68 - rand() * 0.54;
      b.rock(
        x,
        0.13 + Math.max(0, x) * 0.135,
        z,
        0.39,
        0.58 + rand() * 0.58,
        0.38,
        shale,
        j,
        1,
        j % 3 ? red : ore,
      );
    }
  }
  // Split out the ore face right under the pick, leaving a cracked base.
  b.rock(0, -0.44, -0.17, 0.87, 0.75, 0.56, shale, 2, 1, red);
  copper.rock(-0.14, 0.04, -0.17, 0.66, 0.42, 0.48, shale, 1, 1, ore);
  for (let j = 0; j < 6; j++) {
    const x = 0.52 * sin(j * 1.34),
      h = 0.21 + rand() * 0.32;
    copper.beam([x * 0.77, 0.01, -0.16], [x, h, -0.16 + 0.32 * cos(j * 1.34)], 0.17, 0.076, ore, 5);
  }
  const outcrop = w.place(copper);
  const light = w.shine(lamps, 0xff8839, [0, 1.72, -1.77], 3.43);
  w.cues.push((t, p, dark) => {
    outcrop.scale.y = 1 - ease(p, 0.46, 0.92) * 0.79;
    light(0.037 + ease(p, 0.14, 0.82) * (0.94 + 0.071 * sin(t * 2.64)), dark);
  });
}
