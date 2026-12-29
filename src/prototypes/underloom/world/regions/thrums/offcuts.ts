/** The small routes through the deeper Thrums. Local measures in metres. */
import { c, type Coat, type Mason, type P, type ShapeKit } from './bits';

const gold: Coat = { tex: 'plain', tint: 0xffcf74, glow: 0.82, solid: false, cell: 99 };
const rope: Coat = { tex: 'twist', tint: 0xc79768, glow: 0.31, solid: false, cell: 99 };

/** The red patch on the sack has come away over the end of the roll.
 * The other half of its binding is still on the long tooth. */
export function tornPatch(m: Mason, r: ShapeKit) {
  const rag: Coat = { tex: 'rag', tint: 0xc64c33, solid: 'cloth', glow: 0.47, cell: 1 };
  const seam = { ...rope, tint: 0xffde9c, glow: 0.66 };
  for (const [a, b, s] of [[-13.38, -8.94, 1], [-3.94, -1.27, -1]]) {
    const edge = s > 0 ? b : a;
    m.box((a + b) / 2, 10.8, 9.4, b - a, 0.32, 1.96, rag, s > 0 ? 'w' : '');
    for (const side of [-1, 1]) {
      m.bar([a, 11.1, 9.4 + side * 0.92], [b, 11.1, 9.4 + side * 0.92], 0.064, seam, 5);
      if (s > 0) {
        const z = 9.4 + side * 0.93;
        m.bar([-13.44, 14.39, z - 0.24], [edge - 0.33, 10.9, z], 0.064, seam, 6);
        m.bar([-13.41, 7.19, z], [edge - 0.51, 10.89, z], 0.15, { ...rope, tex: 'wetwood' }, 6);
      }
    }
    for (let j = -4; j <= 4; j++) {
      const z = 9.4 + j * 0.19;
      m.bar([edge - 0.18 * s, 11.13, z], [edge + 0.022 * s, 11.03, z], 0.039, seam, 4);
      m.bar([edge + 0.022 * s, 11.03, z], [edge + 0.036 * s, 10.89 - 0.21 * (1 + Math.sin(j * 6.9)), z + 0.07], 0.035, seam, 4);
    }
  }
  m.lamp(-10, 12.8, 8.6, 0xffbd6c, 7, 3.2);
  // A pin can bite the cork lining where the two halves pulled apart.
  m.box(-8.95, 10.52, 9.4, 0.071, 0.48, 1.47, { tex: 'cork', tint: 0xe69954, glow: 0.56, solid: 'cork' }, 'w');
  m.lamp(-1.8, 12.1, 9.4, 0xffe0a0, 5.4, 2.4);
  // Reflected day at the broken tooth runs across the pale steps.
  m.lamp(-5, 8, -8.8, 0xffe9ae, 10, 4.8);
  m.lamp(-6.2, 5.7, -3.3, 0xffe7b1, 9, 2.6);
  m.lamp(2.2, 5.6, 3.6, 0x99c5ff, 7, 2.7);
  r.mark('spawn.th-1', -10.2, 0.08, 5.57, 2.27);
}

/** Fan of tied bones round the den. Each cord is wound on the rack at the
 * back. One knot has the brass temper caught in its loose end. */
export function cache(m: Mason, r: ShapeKit) {
  r.mark('spawn.th-12', -9.54, 0.18, 10.68, 2.65);
  const scarlet = { ...rope, tint: 0xcf4230, glow: 0.54 };
  const bone = { ...rope, tex: 'bone', tint: 0xffebb8, glow: 0.53 } as const;
  for (let i = -4; i <= 4; i++) {
    const angle = i * 0.29, l = 1.5 + 6.4 - Math.abs(i) * 0.55;
    const at = (u: number): P => [Math.sin(angle) * u, 0.7 + Math.cos(angle) * u, -26.84];
    for (const t of [-0.25, 0, 0.22]) m.bar(at(l - 0.66 + t), at(l - 0.52 + t), 0.29, scarlet, 8);
    m.bar(at(l - 0.59), [Math.sin(angle) * (l - 0.59), 0.7 + Math.cos(angle) * (l - 0.59), -27.43], 0.09, rope, 5);
  }
  for (const side of [-1, 1]) {
    // Broken half hoops of a cradle, still fastened to the wall.
    for (let j = 0; j < 3; j++) {
      const z = -27.3 + j * 1.39;
      const arc = (t: number): P => [side * (8.4 - 3.7 * t ** 2 - 0.43 * j), 0.1 + t * (10.5 - 0.72 * j), z + 0.36 * t];
      c.tube(m, Array.from({length: 12}, (_, k) => arc(k / 11)), (u) => 0.65 - 0.44 * u, bone, { n: 8 });
      for (const u of [0.48, 0.53, 0.58]) m.bar(arc(u), arc(u + 0.026), 0.7 - 0.44 * u, scarlet, 8);
      if (j < 2) m.bar(arc(0.93), [side * (8.4 - 3.7 * 0.93 ** 2 - 0.43 * (j + 1)), 0.1 + 0.93 * (9.78 - 0.72 * j), z + 1.72], 0.154, rope, 6);
    }
  }
  const thread: P[] = [[-6.78, 4.6, -24.38], [-5.8, 4, -24.7], [-5.6, 2.3, -25], [-5.6, 0.14, -25]];
  c.tube(m, c.spline(thread, 12), 0.061, scarlet, { n: 5 });
  c.tube(m, c.ring(-5.6, 2.3, -25, 0.32, { n: 14, up: true }), 0.062, gold, { n: 5, caps: false });
  m.lamp(-5.6, 1.96, -24, 0xffcd78, 7.6, 5.5);
  m.lamp(-7.1, 4, -7, 0xff9955, 13, 2.4);
  m.lamp(-8, 2, 9.8, 0xffcc97, 9, 2.6);
}


/** One broken length above the ramp. The pale ends show through the dark
 * rows of weights. The unladen end of the lift rope has been put aside. */
export function brokenBeam(m: Mason, r: ShapeKit) {
  const wood = { ...rope, tex: 'wetwood', tint: 0x6c4145 } as const;
  const end = { ...gold, tint: 0xffdf91, glow: 0.78 };
  for (const [x, y, s] of [[-2.4, 7.4, 1], [-10.55, 9.35, -1]]) {
    for (const dz of [-1.16, 1.16]) {
      const z = -14.1 + dz;
      for (const j of [0, 1, 2]) {
        const start = x + s * (0.27 + j * 0.14);
        m.bar([start, y - 0.56, z], [start, y + 0.03, z], 0.057, rope, 6);
        m.bar([start, y + 0.04, z], [start, y + 0.04, z - Math.sign(dz) * 0.55], 0.041, end, 6);
      }
      m.box(x + s * 0.045, y - 0.53, z - Math.sign(dz) * 0.32, 0.12, 0.52, 0.88, end);
    }
    m.lamp(x, y + 1.2, -13.6, 0xffb14f, 6.8, 3.8);
  }
  m.lamp(-7.6, 13.8, -15.1, 0xffefbe, 7.4, 4);
  r.halo(-7.6, 12.78, -16.18, 0xffecaa, 2.2, 0.4);
  for (const z of [-15, -8, 7, 15]) for (const s of [-1, 1]) {
    const span = z * s > 0 ? 1.8 : 2.76;
    c.beam(m, [12, 6.7, z], [12, 9.45, z + s * span], 0.24, 0.35, wood);
    m.bar([11.63, 7.16, z + s * 0.15], [12.4, 7.16, z + s * 0.15], 0.092, gold, 6);
  }
  m.box(14.32, 9.03, 0.55, 6, 0.33, 0.42, wood);
  // A shallow coil at the lip of the low east door, clear of the opening.
  const x = 15.74, z = 5.09;
  for (let j = 0; j < 5; j++) c.tube(m, c.ring(x, 0.12 + j * 0.16, z, 0.91 + 0.08 * Math.sin(j), { n: 17 }), 0.097, rope, { n: 6, caps: false });
  c.tube(m, c.spline([[x + 0.88, 0.75, z], [16.8, 0.86, 4.6], [17, 2.43, 4.5], [16.9, 7.6, 4.48], [15.9, 9.42, 4.4]], 18), 0.09, rope, { n: 6 });
  m.lamp(15.8, 1.72, 4.29, 0xffb369, 6.6, 3);
  r.mark('spawn.th-8', 14.36, 10.07, 0.34, -1.89);
  r.mark('spawn.th-20', 14.51, 0.09, 2.28, -1.15);
}


/** A rolled lip with a cork behind it. Looking through the split in the
 * thimble one can put a pin right in that cork. */
export function soundingJar(m: Mason, r: ShapeKit) {
  const bronze = { ...gold, tint: 0xb85e39, glow: 0.38 };
  const dark = { ...gold, tint: 0x502341, glow: 0.31 };
  const x = r.doors['th-19'].at[0];
  m.bar([x, 7.18, -8.4], [x, 5.46, -8.4], 0.13, rope, 8);
  c.turned(m, x, 4.23, -8.4, [[0, 1.02], [0.12, 1.04], [0.24, 0.76], [0.85, 0.59], [1.14, 0.48], [1.3, 0.16]], 18, { ...bronze, double: true }, { caps: false });
  c.tube(m, c.ring(x, 4.28, -8.4, 1.04, { n: 20 }), 0.075, gold, { n: 5, caps: false });
  c.turned(m, x, 3.9, -8.4, [[0, 0.07], [0.16, 0.23], [0.45, 0.12], [1.35, 0.08]], 9, gold, { caps: false });

  const p = (i: number, y: number, rad: number): P => [Math.sin(i * Math.PI / 12) * rad, y, 5 - Math.cos(i * Math.PI / 12) * rad];
  for (let i = 0; i < 24; i++) {
    if (i % 12 < 2 || i % 12 >= 10) continue;
    m.quad(p(i, 0.06, 1.21), p(i, 1.98, 0.95), p(i + 1, 1.98, 0.95), p(i + 1, 0.06, 1.21), { ...bronze, double: true });
    m.bar(p(i, 0.09, 1.21), p(i, 1.95, 0.95), 0.033, gold, 5);
    for (const [y, rad] of [[0.14, 1.22], [1.95, 0.97]])
      m.bar(p(i, y, rad), p(i + 1, y, rad), 0.074, gold, 5);
  }
  const mouth = (z: number, rad: number) => Array.from({ length: 25 }, (_, i): P =>
    [Math.cos(i * Math.PI / 12) * rad, 1.23 + Math.sin(i * Math.PI / 12) * rad, z]);
  for (const [z, rad, coat] of [[8.87, 1.15, dark], [8.6, 1.04, bronze], [8.22, 0.86, gold], [8.09, 0.74, dark]] as const)
    c.tube(m, mouth(z, rad), 0.13, coat, { n: 7, caps: false });
  m.poly(mouth(8.98, 1.13).slice(0, -1), { tex: 'plank', tint: 0xe1975c, solid: 'wood', cell: 99, double: true, glow: 0.46 });
  m.lamp(0, 2.6, 5.8, 0xffbf68, 5, 3.4);
}

