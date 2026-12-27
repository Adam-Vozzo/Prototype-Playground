/** The stopped shuttle itself: her deck and gunwale, the Eye, the ways on board, and the still heddle's eye she is moored to. */
import * as T from 'three';
import type { Coat, P } from '../mason';
import { oak, tint, trim, type Kit } from './kit';
import { lane } from './streets';

/** Half the width of the deck at each z, stern (+z) to bow. The same boat as world/vistas/town.ts draws from outside, a gunwale narrower. */
const beam: [number, number][] = [
  [47.3, 4.2],
  [43, 7.6],
  [38, 12.4],
  [32, 17],
  [25, 20.4],
  [16, 22.6],
  [0, 23.2],
  [-16, 22.6],
  [-25, 20.4],
  [-32, 17],
  [-38, 12.4],
  [-43, 7.6],
  [-47.3, 2.6],
];
export function half(z: number) {
  for (let i = 1; i < beam.length; i++) {
    const [z0, w0] = beam[i - 1],
      [z1, w1] = beam[i];
    if (z >= z1 || i === beam.length - 1) return w0 + ((z - z0) / (z1 - z0)) * (w1 - w0);
  }
  return 2;
}
/** Square hole in the deck where the weft used to run. */
export const eye = { x0: -12.4, x1: -8.6, z0: 17.6, z1: 21.4 };
/** Where the gunwale is left out: side (-1 west), from and to along z. The toll gate, the hatch. */
const ways: [number, number, number][] = [
  [-1, 5.8, 18.8],
  [1, -19.6, -15.8],
];
/** And where the goods quay joins her, on the west side of the bow. */
const QUAY = [-41.5, -32];
/** How high that quay is over her deck. It goes on over the whole of her bow. */
export const WHARF = 2;
export const boards: Coat = { tex: 'plank', tint: 0x9a8264, uv: 3, solid: 'wood', cell: 2.6 };

/** What of the deck lies under the terrace, and under the goods quay: from and to along z, and how far in. */
// (The quay's face runs aslant from (-5.2, -36.4) to (-1.5, -37.9), and everything in front of it is drawn.)
const COVERED: [number, number, number][] = [[1.6, -11, -9.4], [-11, -23.6, -2.9], [-36.6, -37.9, -5], [-37.9, -38.4, -1.8], [-38.4, -45, 5.2], [-45, -99, 3]];

export function hull(k: Kit) {
  const { m } = k,
    cuts = [...new Set([...beam.map((b) => b[0]), eye.z0, eye.z1, ...COVERED.flatMap(([z0, z1]) => (z1 < -90 ? [z0] : [z0, z1]))])].sort((a, b) => b - a),
    side: Coat = { tex: 'plank', tint: 0x6f5a44, solid: 'wood', cell: 3 };
  for (let i = 1; i < cuts.length; i++) {
    const s = cuts[i - 1],
      n = cuts[i];
    const strip = (a0: number, b0: number, a1: number, b1: number, coat = boards) => m.quad([a0, 0, s], [b0, 0, s], [b1, 0, n], [a1, 0, n], coat);
    if (s === eye.z1) {
      strip(-half(s), eye.x0, -half(n), eye.x0);
      strip(eye.x1, half(s), eye.x1, half(n));
    } else {
      // Under the terrace, the quay and the paving nobody ever comes: there it is one board, and that isn't drawn.
      const over = COVERED.find(([z0, z1]) => s <= z0 && n >= z1),
        street = lane(s, n),
        blind = { ...boards, cell: 99, unseen: true };
      let [a, b] = [-half(s), -half(n)];
      const upTo = (x: number) => {
        strip(a, x, b, x);
        a = b = x;
      };
      if (over) {
        strip(a, over[2], b, over[2], blind);
        a = b = over[2];
      }
      if (street && street[1] > a) {
        if (street[0] > a) upTo(street[0]);
        strip(a, street[1], b, street[1], blind);
        a = b = street[1];
      }
      strip(a, half(s), b, half(n));
    }
  }
  // Rail all round, a plank wide on top and worn, with a strap every few metres.
  for (const way of [-1, 1])
    for (let i = 1; i < beam.length; i++) {
      const [z0, w0] = beam[i - 1],
        [z1, w1] = beam[i],
        len = Math.hypot(w0 - w1, z0 - z1),
        n = Math.max(1, Math.round(len / 2.6)),
        at = (t: number): P => [way * (w0 + (w1 - w0) * t), 0, z0 + (z1 - z0) * t];
      const rises = Array.from({ length: n }, (_, j) => {
        const mid = at((j + 0.5) / n)[2];
        // The quay came later, and there was a gangway where the lace meets the rail. Everything after this is drawn by the same dice, so throw as before.
        if (way < 0 && mid > -30.4 && mid < -26.6) return 0.56;
        const high = ways.some(([w, a, b]) => w === way && mid > a && mid < b) ? 0 : k.pick(0.5, 0.62);
        return way < 0 && mid < QUAY[1] && mid > QUAY[0] ? 0 : high;
      });
      for (let j = 0; j < n; j++) {
        const rise = rises[j];
        if (!rise) continue;
        // Of two that meet, the lower one's end is inside the other.
        const ends = (j && rises[j - 1] >= rise ? 'w' : '') + (j + 1 < n && rises[j + 1] > rise ? 'e' : '');
        k.along(at(j / n), at((j + 1) / n), (l) => m.box(l / 2, 0, 0, l + 0.1, rise, 0.42, { ...side, cell: 9 }, 'b' + ends, { ...boards, tint: 0xb09a78, cell: 9 }));
        if (j % 2) m.box(...at(j / n), 0.5, rise + 0.04, 0.24, { tex: 'iron', tint: tint.brass, solid: false, cell: 9 }, 'b');
      }
    }
  well(k);
}

/** The Eye: where the weft used to run. Something green breathes a long way under the grating. */
function well(k: Kit) {
  const { m } = k,
    x = (eye.x0 + eye.x1) / 2,
    z = (eye.z0 + eye.z1) / 2,
    w = eye.x1 - eye.x0,
    lining: Coat = { tex: 'iron', tint: 0x8f7a56, solid: 'metal', cell: 2.4, uv: 2 };
  for (let i = 0; i < 4; i++) m.at(x, -0.55, z, (i * Math.PI) / 2, () => m.quad([-w / 2, 0, -w / 2], [w / 2, 0, -w / 2], [w / 2, 0.55, -w / 2], [-w / 2, 0.55, -w / 2], lining));
  m.quad([eye.x0, -0.55, eye.z1], [eye.x1, -0.55, eye.z1], [eye.x1, -0.55, eye.z0], [eye.x0, -0.55, eye.z0], { tex: 'cloth', double: true, tint: 0x6f9a5c, glow: 0.35, solid: 'metal', cell: 9 });
for (let i = 0; i < 9; i++) m.box(eye.x0 + 0.22 + i * 0.42, -0.16, z, 0.07, 0.1, w, { tex: 'iron', tint: 0x6a6058, solid: false, cell: 9 }, 'bns');
  m.clip(x, -0.2, z, w, 0.14, w, 'grate');
  m.lamp(x, 0.3, z, 0x9fe08c, 6, 0.7);
  k.halo(x, 0.1, z, 0x7fae74, 5, 0.34, 0.02);
  // Coping you can sit on, open to the north where the boards are worn.
  const cope: Coat = { tex: 'slab', tint: tint.pale, cell: 2 };
  m.box(x, 0, eye.z1 + 0.22, w + 0.9, 0.5, 0.45, cope, 'b');
  m.box(eye.x0 - 0.22, 0, z, 0.45, 0.5, w, cope, 'b');
  m.box(eye.x1 + 0.22, 0, z, 0.45, 0.5, w, cope, 'b');
  for (const s of [-1, 1]) m.box(x + s * 1.75, 0, eye.z0 - 0.22, 1.25, 0.5, 0.45, cope, 'b');
  // Winch: a frame and a drum wound with rope. Its bucket went to the undercroft, where there is something to let it down into.
  for (const s of [-1, 1]) {
    k.beam([eye.x0 - 0.5, 0, z + s * 1.2], [eye.x0 - 0.1, 3.3, z + s * 0.25], 0.18, 0.18, oak);
    k.beam([eye.x0 - 1.5, 0, z + s * 0.9], [eye.x0 - 0.2, 3.0, z + s * 0.25], 0.14, 0.14, trim);
  }
  k.beam([eye.x0 - 0.3, 3.25, z], [x - 0.1, 3.6, z], 0.2, 0.24, oak);
  m.hold([eye.x0 - 0.1, 3.4, z], [x - 0.2, 3.72, z], 'rail');
  m.at(eye.x0 - 0.75, 1.15, z, 0, () => m.with(new T.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, -0.7), () => {
    m.lathe(
      0, 0, 0, [[0, 0.42], [0.1, 0.42], [0.12, 0.24], [1.28, 0.24], [1.3, 0.42], [1.4, 0.42]], 8,
      { tex: 'sv-wound', tint: tint.rope, uv: 1, solid: false }
    );
  }));
  m.bar([x - 0.3, 3.6, z], [x - 0.3, 1.1, z], 0.035, { tex: 'rope', tint: tint.rope, solid: false }, 4);
  k.lantern(x - 0.9, 3.4, z, { drop: 0.5, radius: 8, power: 1 });
}

/* ---------- the still heddle ---------- */
/** The eye she is moored by: a link the size of a house, hung on the still heddle. Middle of it, and its height. */
export const wire: [number, number] = [-16.4, -43.4];
export const EYE = 33;
export const heddleYaw = 0.42;
export function heddle(k: Kit) {
  const { m } = k,
    [x, z] = wire,
    a = 5,
    b = 10,
    n = 20,
    sides = 6,
    thick = 0.9,
    coat: Coat = { tex: 'sv-wash', tint: 0xbcae96, solid: 'metal', cell: 3, uv: 9 };
  m.at(x, 0, z, heddleYaw, () => {
    // One bent tube. Neighbouring lengths share the ring of corners between them, so there is no joint to see into.
    const ring = Array.from({ length: n }, (_, q) => {
      const t = (q / n) * 2 * Math.PI,
        go = Math.hypot(Math.cos(t) * a, Math.sin(t) * b),
        [nx, ny] = [(Math.sin(t) * b) / go, (-Math.cos(t) * a) / go];
      return Array.from({ length: sides }, (_, j): P => {
        const f = (j / sides) * 2 * Math.PI,
          out = Math.cos(f) * thick;
        return [Math.sin(t) * a + nx * out, EYE - Math.cos(t) * b + ny * out, Math.sin(f) * thick];
      });
    });
    for (let q = 0; q < n; q++)
      for (let j = 0; j < sides; j++) {
        const here = ring[q],
          next = ring[(q + 1) % n],
          up = (j + 1) % sides;
        m.quad(here[j], next[j], next[up], here[up], coat);
      }
    // Two strands twisted into one, going up out of sight.
    for (const s of [-1, 1]) k.beam([s * 0.5, EYE + b, s * 0.25], [-s * 0.4, 47.9, -s * 0.2], 0.9 - s * 0.04, 0.7 + s * 0.03, coat, 'tb');
    m.lathe(0, EYE + b + 0.4, 0, [[0, 1.1], [0.5, 1.5], [1.1, 1.5], [1.6, 1.1]], 8, coat);
    m.lathe(0, EYE - b - 2.4, 0, [[0, 0.7], [0.5, 1.2], [1.1, 1.4], [1.6, 1.1]], 8, coat);
  });
  m.at(x, 0, z, heddleYaw, () => k.drip([-1, EYE + 9.2, 0.6], [1.4, EYE + 8.9, 0.6], 5, 'strands', 0xe8dcc0));
  // Four lines from the bow to its foot. They have never been anything but tight.
  for (const [q, r] of [[-7.4, -42.4], [-11.6, -38.4], [-3.2, -46], [-14.6, -35.4]] as const) {
    m.bar([q, WHARF + 0.4, r], [x, EYE - b - 2, z], 0.09, { tex: 'rope', tint: tint.rope, solid: false, cell: 9 }, 5);
    k.stood(q, WHARF, r, [[0, 0.3], [0.3, 0.22], [0.7, 0.2], [0.75, 0.34], [0.9, 0.34]], 8, { tex: 'iron', tint: tint.iron, solid: 'metal', cell: 9 });
  }
}
