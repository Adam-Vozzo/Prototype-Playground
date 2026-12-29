/** An outside pocket. The flannel rolls back from its bottom seam when the last
 * stitch comes out. The prize and the undoing have separate lives in the save. */
import type { Mason, P } from '../../areas/mason';
import { thing } from '../../game/registry';
import type { Entity } from '../../game/types';
import type { Room, ShapeKit } from '../types';
import { deco, drape, shade, tube } from './common';

const cord = deco({ tint: 0xd8342c, glow: 0.95 });

/** A carrier's bag, lined and padded. The front, towards local +z, takes the pocket. */
export function bag(m: Mason, r: ShapeKit, mark: 'fare' | 'firebag' | 'patch', [x, y, z]: P, yaw: number, w: number, h: number, d: number, tint: number) {
  const reach = d / 2 + 0.034;
  r.mark(mark, x + Math.sin(yaw) * reach, y + h - 0.19, z + Math.cos(yaw) * reach, yaw);
  m.at(x, y, z, yaw, () => {
    const cloth = deco({ tex: 'cloth', tint, glow: mark === 'firebag' ? 0.95 : 0 }),
      tape = { ...cloth, tint: shade(tint, 0.58) },
      piping = { ...cloth, tint: 0xffdda1, glow: 0.24 };
    m.box(0, 0, 0, w, h, d, { ...cloth, solid: 'cloth' }, 'b');
    for (const side of [-1, 1]) {
      const x = side * w * 0.39;
      m.box(x, 0.012, 0, w * 0.092, h + 0.018, d + 0.05, tape, 'b');
      for (const y of [0.07, h * 0.89]) m.box(x, y, d / 2 + 0.029, w * 0.098, 0.056, 0.022, piping);
      if (mark !== 'fare') continue;
      const z = side * d * 0.31;
      tube(m, [[-w * 0.24, h, z], [-w * 0.18, h + 0.14, z * 0.6], [0, h + 0.19, z * 0.5],
        [w * 0.18, h + 0.14, z * 0.6], [w * 0.24, h, z]], 0.04, tape, { n: 6 });
    }
    if (mark === 'patch') {
      // Small rolls of the dyer's samples strapped across the top.
      for (const [z, colour] of [[-0.2, 0x703748], [0.2, 0xdd9255]]) {
        const roll = (t: number): P => [t * w, h + 0.18, z];
        tube(m, [roll(-0.52), roll(0.52)], 0.2, { ...cloth, tint: colour, solid: 'cloth' }, { n: 12 });
        for (const s of [-1, 1]) tube(m, [roll(s * 0.36), roll(s * 0.42)], 0.216, tape, { n: 12 });
        tube(m, [roll(-0.53), roll(0.53)], 0.09, piping, { n: 8 });
      }
    } else if (mark === 'firebag') {
      // The neck of the fire bag is drawn tight twice.
      for (const side of [-1, 1]) {
        const fold = (u: number, v: number): P => [
          w * (u - 0.5) * (1 - 0.51 * Math.sin(v * 2.2)), h + v * (0.56 + 0.06 * Math.sin(25 * u)),
          side * (1 - Math.sin(v * 2.2) * 0.83) * (d / 2 + v * 0.16 * Math.sin(32 * u))];
        drape(m, 24, 8, fold, cloth, { wide: w, high: 0.6 });
        for (const u of [0, 1]) drape(m, 2, 8, (t, v) => {
          const [x, y, z] = fold(u, v);
          return [x, y, z * t];
        }, cloth, { wide: d / 2, high: 0.6 });
      }
      for (const y of [0.3, 0.37]) m.box(0, h + y, 0, w * 0.58, 0.062, 0.26, piping);
    }
    for (const y of [0.035, h - 0.06]) m.box(0, y, 0, w + 0.024, 0.036, d + 0.024, piping, 'b');
  });
}

/** The mark lies at the mouth, facing out. Keep the loose end on the near
 * side of the cloth. Three ordinary pulls at half a second apiece. */
export function stitched(r: Room, id: string, mark: string, width: number, tint: number, hem: 'point' | 'stripe' | 'binding' = 'binding') {
  const { m, game } = r, { at: mouth, yaw } = r.mark(mark), key = 'unsewn:' + id,
    open = !!r.get(key) || !!game.save.taken[id],
    here = mouth.clone().sub(r.p(0, 0, 0)),
    forward = (x: number, y: number, z: number) => mouth.clone().set(
      mouth.x + x * Math.cos(yaw) + z * Math.sin(yaw), mouth.y + y, mouth.z - x * Math.sin(yaw) + z * Math.cos(yaw)),
    w = width / 2, h = Math.min(0.48, width * 0.53),
    felt = deco({ tex: 'cloth', tint, double: true, glow: mark === 'firebag' ? 0.87 : 0.23 }),
    rim = { ...felt, tint: 0xf2d399, glow: 0.25 },
    inner = { ...felt, tint: 0x301c2c },
    prize = () => r.item(id, forward(0, -Math.min(0.5, h + 0.05), 0.29)),
    back = m.part(() => {
      m.box(0, -h - 0.044, 0, width + 0.05, h + 0.13, 0.094, inner);
      m.box(0, 0.047, 0.054, width + 0.052, 0.045, 0.046, rim);
      for (const s of [-1, 1]) m.box(s * w, -h, 0.052, 0.045, h + 0.04, 0.05, felt);
    }),
    flap = m.part(() => {
      // A bulge in the middle and a little puckering along the seam.
      const face = (u: number, v: number): P => {
        const belly = Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
        return [w * (u * 2 - 1), v * h, 0.014 + 0.11 * belly + 0.018 * Math.sin(u * 27) * v];
      };
      for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) {
        const a = i / 8, b = (i + 1) / 8, c = j / 5, d = (j + 1) / 5;
        const border = hem === 'point' ? j === Math.floor(Math.abs(i - 3.5)) + 1 : hem === 'stripe' ? j === 1 : j === 4;
        m.quad(face(a, c), face(b, c), face(b, d), face(a, d), border ? rim : felt,
          [[a, c], [b, c], [b, d], [a, d]]);
      }
    });
  m.place(back, here.x, here.y, here.z, yaw);
  m.place(flap, here.x + Math.sin(yaw) * 0.086, here.y - h, here.z + Math.cos(yaw) * 0.086, yaw);
  flap.node.rotation.order = 'YXZ';
  const fall = 2.2;
  if (open) {
    flap.node.rotation.x = fall;
    prize();
    return;
  }
  // The loose end hangs in a curl. The player draws the crossing stitches
  // along the line and takes them out in order, exactly as on a door.
  const tail = m.part(() => {
    tube(m, [[-w, 0, 0.14], [-w - 0.1, 0.05, 0.19], [-w - 0.16, -0.04, 0.22],
      [-w - 0.04, -0.24, 0.26], [-w - 0.12, -0.38, 0.26], [-w - 0.19, -0.36, 0.23]], 0.034, cord, { n: 6 });
  });
  m.place(tail, here.x, here.y, here.z, yaw);
  const line = Array.from({ length: 9 }, (_, i) => forward(w * (i / 4 - 1), 0.012, 0.152));
  let angle = 0;
  const pocket: Entity = {
    ...thing('pocket', back.node, [], mouth),
    seam: {
      line: () => line, pulls: 3,
      pulled(k, n) {
        tail.node.visible = false;
        angle = k === n ? fall : 0.065 * k;
      },
      undone() {
        pocket.seam = null;
        r.set(key);
        prize();
        game.persist();
      },
    },
    update(dt) {
      const rotation = flap.node.rotation;
      rotation.x = Math.min(angle, rotation.x + dt * 12);
    },
  };
  r.add(pocket);
}
