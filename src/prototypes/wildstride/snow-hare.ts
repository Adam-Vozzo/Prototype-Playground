import * as T from 'three';
import { Batch } from './mesh';
import { type Workshop, sides, loft, sin, cos, PI, ink, ease } from './waycraft';

// In summer the back is tawny and the belly pale. The fur changes colour
// gradually as the snow settles. Guard hairs on the ear tips stay dark.
export function hare(w: Workshop) {
  const coat = 0xaa7757,
    belly = 0xf3daba,
    shadow = 0x80543b;
  const body = new Batch(true);
  loft(
    body,
    [
      [-0.19, 0.119, 0.246, belly],
      [-0.12, 0.19, 0.302, belly],
      [-0.051, 0.216, 0.329, coat],
      [0.094, 0.223, 0.328, coat, 0, -0.021],
      [0.2, 0.155, 0.241, coat, 0, -0.061],
      [0.248, 0.07, 0.115, coat, 0, -0.076],
    ],
    10,
  );
  loft(body, [
    [-0.123, 0.098, 0.093, belly, 0, 0.167],
    [-0.033, 0.166, 0.151, coat, 0, 0.173],
    [0.109, 0.147, 0.174, coat, 0, 0.188],
    [0.209, 0.108, 0.115, coat, 0, 0.223],
  ]);
  body.rock(0, 0.066, -0.351, 0.094, 0.11, 0.092, 0xfff4dc);
  const back = w.place(body);
  const skull = new Batch(true);
  loft(
    skull,
    [
      [-0.127, 0.062, 0.089, belly, 0, 0.074],
      [-0.077, 0.13, 0.176, belly, 0, 0.029],
      [0.012, 0.151, 0.19, coat, 0, 0.004],
      [0.103, 0.121, 0.14, coat, 0, -0.021],
      [0.162, 0.076, 0.105, coat, 0, -0.041],
      [0.179, 0.043, 0.063, coat, 0, -0.05],
    ],
    10,
  );
  for (const d of sides) {
    skull.rock(0.047 * d, -0.052, 0.166, 0.074, 0.083, 0.078, 0xffedcf);
    skull.rock(0.132 * d, 0.055, 0.071, 0.032, 0.055, 0.039, ink);
    skull.rock(0.153 * d, 0.074, 0.086, 0.009, 0.011, 0.01, 0xfffaf4);
  }
  skull.rock(0, -0.025, 0.23, 0.036, 0.024, 0.023, 0x532f32);
  const head = w.place(skull, [0, 0.176, 0.257], back);
  const ears = sides.map((d) => {
    const g = new Batch(true);
    loft(g, [
      [0, 0.035, 0.035, shadow],
      [0.124, 0.058, 0.042, coat],
      [0.252, 0.059, 0.033, coat],
      [0.331, 0.037, 0.022, ink],
      [0.384, 0.01, 0.009, ink],
    ]);
    g.quad([0, 0.03, 0.04], [0.036, 0.177, 0.046], [0, 0.311, 0.03], [-0.036, 0.177, 0.046], 0xca816f);
    return w.place(g, [0.064 * d, 0.11, -0.055], head);
  });
  const legs = sides.map((d) => {
    const b = new Batch(true);
    loft(b, [
      [-0.126, 0.067, 0.097, shadow, 0, 0.002],
      [-0.061, 0.117, 0.145, coat, 0, 0.034],
      [0.055, 0.128, 0.183, coat, 0, 0.032],
      [0.182, 0.094, 0.127, coat, 0, -0.012],
      [0.217, 0.042, 0.066, coat, 0, -0.023],
    ]);
    b.beam([0, -0.052, 0.074], [0, -0.14, -0.107], 0.059, 0.043, shadow);
    b.beam([0, -0.14, -0.107], [0, -0.153, 0.118], 0.043, 0.036, belly);
    const rear = w.place(b, [d * 0.132, 0.185, -0.147]);
    const f = new Batch(true);
    f.beam([0, 0.012, 0], [0, -0.227, 0.024], 0.063, 0.04, coat);
    f.beam([0, -0.233, 0.019], [0, -0.24, 0.102], 0.043, 0.029, belly);
    return { rear, fore: w.place(f, [d * 0.086, 0.269, 0.207]) };
  });

  // Remap only fur, preserving the eyes, tips, and the inner ear.
  const fur: { colors: T.BufferAttribute; original: Float32Array }[] = [];
  w.root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const colors = o.geometry.getAttribute('color');
    fur.push({ colors, original: new Float32Array(colors.array) });
  });
  let winter = -1;
  return (
    t: number,
    graze: number,
    look: number,
    travel: number,
    stride: number,
    bolt: number,
    snow: number,
  ) => {
    const white = Math.round(snow * 32) / 32;
    if (white !== winter) {
      winter = white;
      for (const { colors, original } of fur) {
        for (let i = 0; i < original.length; i += 3) {
          const r = original[i];
          if (r < 0.13 || r > 0.55) continue;
          const strength = white * 0.91;
          colors.setXYZ(
            i / 3,
            r + (0.79 - r) * strength,
            original[i + 1] + (0.765 - original[i + 1]) * strength,
            original[i + 2] + (0.696 - original[i + 2]) * strength,
          );
        }
        colors.needsUpdate = true;
      }
    }
    const phase = (travel % 1) * 2 * PI,
      leap = (1 - cos(phase)) * 0.5 * stride,
      settle = 1 - stride,
      sniff = sin(t * 8.43) * 0.027;
    back.position.y = 0.278 + leap * (0.168 + 0.086 * bolt) + 0.009 * sniff - 0.021 * graze;
    back.rotation.x = -0.187 * settle + 0.53 * graze - 0.34 * sin(phase) * stride;
    head.rotation.set(0.088 + 0.37 * graze + sniff, 0.79 * look, 0.115 * sin(t * 1.41) * settle);
    for (let i = 0; i < 2; i++) {
      const d = sides[i],
        { fore, rear } = legs[i];
      const flick = ease(sin(t * 2.43 + i * 2), 0.765, 1);
      ears[i].rotation.set(
        -0.264 - 0.132 * sin(t * 1.54 + i) - 0.91 * stride - 0.38 * graze + 0.14 * d * look,
        look * 0.61,
        -d * (0.137 + 0.241 * flick),
      );
      rear.position.y = 0.185 + leap * (0.162 + 0.09 * bolt);
      rear.rotation.x = 0.554 * stride * sin(phase - 0.48) + leap * 0.53;
      fore.position.y = 0.269 + leap * (0.18 + 0.104 * bolt);
      fore.rotation.x = 0.46 * stride * sin(phase + 0.61) - 0.5 * leap;
    }
  };
}
