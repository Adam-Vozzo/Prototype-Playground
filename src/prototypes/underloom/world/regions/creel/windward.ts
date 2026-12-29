/** Woodwork around the two open views. */
import type { Mason, P } from '../../../areas/mason';
import { beam, deco, tube } from '../../kits/common';
import { post, strap } from './scaffold';

/** A net one can see through even at a grazing angle. The cords bear against
 * two rails. The missing length beside it stays missing. */
export function lookout(m: Mason, top: number) {
  const rope = deco({ tex: 'twist', uv: 0.5, tint: 0xba976a }),
    oak = { ...post, tint: 0x573848, solid: false as const };
  m.clip(-9.5, top - 0.1, 11.84, 7.8, 0.08, 2.92, 'cloth');
  for (let i = 0; i <= 16; i++) {
    const x = -13.4 + 7.8 * i / 16;
    tube(m, [[x, top - 0.06, 10.38], [x, top - 0.06, 13.3]], 0.035, rope, { n: 5 });
  }
  for (let j = 0; j <= 6; j++) {
    const z = 10.38 + 2.92 * j / 6;
    tube(m, [[-13.4, top - 0.03, z], [-5.6, top - 0.03, z]], 0.038, rope, { n: 5 });
  }
  // The shutter on the east still comes almost down to the seat. From there
  // its dark edge keeps the sunlit side of the Harness out of one's eyes.
  for (let j = 0; j < 6; j++) {
    const x = 2.46 + j * 0.55, foot = top + 2.96 - j * 0.37;
    m.box(x, foot, 13.56, 0.53, top + 9.85 - foot, 0.24, { ...oak, tint: j % 2 ? 0x5d4147 : 0x73534c });
  }
  for (const y of [3.52, 6.48]) m.box(4, top + y, 13.43, 3.7, 0.19, 0.17, oak);
  beam(m, [2.56, top + 3.56, 13.42], [5.5, top + 6.46, 13.42], 0.16, 0.14, oak);
  // The boards were prised off from within. A broken fan of laths and
  // the old uprights in the reveal, still strapped to the head.
  for (const [x, s] of [[-11.35, 1], [5.72, -1]]) {
    m.box(x, top, 12.96, 0.45, 10.51, 0.48, oak, 'b');
    beam(m, [x, top + 6.8, 12.72], [x + s * 3.65, top + 10.47, 12.72], 0.32, 0.45, oak);
    for (const v of [0.48, 4.8, 9.4]) m.box(x, top + v, 12.95, 0.53, 0.24, 0.56, { ...strap, solid: false });
    for (let i = 0; i < 6; i++) {
      const u = x + s * (i + 0.5) * 0.63,
        h = top + 5.6 + 0.6 * i + Math.sin(i * 2.9 + x);
      m.box(u, h, 13.18, 0.61, top + 10.35 - h, 0.21, { ...oak, tint: i % 2 ? 0x845746 : 0x97684e }, 't');
    }
  }
}

/** The canvas on the tower is laced to both spars. Every stripe has a
 * folded edge and two rings. Bind the deck above to the same mast. */
export function lash(m: Mason) {
  const cord = deco({ tex: 'twist', tint: 0xddbc84, uv: 0.5 }),
    rim = { ...post, solid: false as const, tint: 0x835840 };
  // The striped hem is turned over the rail, to keep the draught off the landing.
  for (let i = 0; i < 7; i++) {
    const z = -4.58 + i * 1.74;
    m.quad([-33.79, 22.05, z], [-33.79, 22.05, z + 1.73], [-33.79, 22.68, z + 1.73], [-33.79, 22.68, z],
      { tex: 'cloth', tint: i % 2 ? 0x796378 : 0x996c58, double: true, solid: false });
  }
  for (const x of [-33.37, -28.04]) {
    m.box(x, 26.13, 0.95, 0.21, 0.17, 11.3, rim);
    for (let i = 0; i <= 14; i++) {
      const z = -4.6 + i * 11.1 / 14;
      tube(m, [[x - 0.16, 26.2, z], [x, 26.36, z], [x + 0.16, 26.22, z], [x, 26.08, z], [x - 0.16, 26.2, z]], 0.034, cord, { n: 5, caps: false });
    }
  }
  for (const z of [-4.6, 6.5]) {
    const rimLine = Array.from({ length: 17 }, (_, i): P => [-33.3 + 5.2 * i / 16, 26.3 - 0.12 * Math.sin(Math.PI * i / 16), z]);
    tube(m, rimLine, 0.074, cord, { n: 7 });
  }
  for (const z of [-9, 7]) {
    beam(m, [-27.4, 27.15, z], [-27.4, 35.8, z], 0.62, 0.66, rim);
    for (const y of [27.16, 29, 35.65]) m.box(-27.4, y, z, 0.76, 0.25, 0.78, { ...strap, solid: false });
    beam(m, [-27.4, 33.3, z], [-21.4, 26.78, z], 0.26, 0.31, rim);
  }
}
