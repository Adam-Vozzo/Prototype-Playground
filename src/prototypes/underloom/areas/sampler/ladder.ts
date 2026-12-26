/** Ladder Stitch: seven ways up, side by side, and one nest above them all. */
import * as T from 'three';
import type { Coat, P } from '../mason';
import { pickup } from '../../sim/props';
import { banner, curve, facing, floorWord, hang, hue, marked, seam, slab, thread, v3, wallRuler, wallWord, type Yard } from './kit';
import * as plan from './plan';

/** Top of the nest: the long cable starts here. */
export const nest = v3(-29.6, 26, -53.4);

export function ladder(y: Yard) {
  const { m, game } = y,
    l = plan.ladder,
    west = l.x - l.w / 2;
  slab(m, l.x, 0, l.z, l.w, l.d, { h: 5, cell: 4 });
  seam(m, [plan.dashes.x + 0.8, 0, plan.dashesEnd - 4.4], [plan.dashes.x + 0.8, 0, l.z + l.d / 2], 3);
  y.spawns.ladder = { pos: v3(-30.5, 0.1, -47), yaw: Math.PI };
  marked(m, 0, [
    ['arrow', -39.6, -49.2, Math.PI, 1.6], ['boots', -41.4, -50.4, 0.3, 1.6], ['rub', -29.9, -50.2, 0.2, 2.1],
    ['plan', -34.8, -48.2, Math.PI, 1.7], ['snips', -26, -47.4, 1], ['spot', -20.6, -50.6, 0, 0.9],
    ['heel', -21.6, -49.2, 2.8, 1.2], ['tail', -17.2, -48.4, 0.6, 1.3], ['tally', -23.8, -51.2, Math.PI, 1.2],
  ]);
  const wall: Coat = { tex: 'sm-wall', tint: 0xb0a9b7, uv: 8, cell: 3.5, foot: 0.4 };

  // The tower. Its south face has ledges, its west side is half a chimney, its east side is web and lattice.
  const t = { x: -40, z: -55.5, w: 7, d: 7, h: 14 };
  slab(m, t.x, t.h, t.z, t.w, t.d, { h: t.h, blind: true, cell: 3.5 });
  hang(m, [[t.x - 3, t.h, t.z - 3], [t.x + 3, t.h, t.z - 3]]);
  const south = t.z + t.d / 2;
  // 1: ledges, three metres apart. A jump alone doesn't reach; a jump and two hands does.
  for (const [i, dx] of [-1.9, 0.6, -1.4, 1.5].entries()) {
    slab(m, t.x + dx, 2.8 + i * 2.8, south + 0.55, 2.4, 1.1, { h: 0.5, cell: 3 });
    for (const s of [-0.9, 0.9]) m.box(t.x + dx + s, 2.8 + i * 2.8 - 1, south + 0.2, 0.18, 0.55, 0.4, { tex: 'iron', tint: 0x6d6676, uv: 2, solid: false }, 'b');
  }
  wallRuler(m, [t.x + t.w / 2 - 0.12, 0, south + 0.015], [1, 0], 14);
  wallWord(m, '14', t.x + 2, 12.3, south + 0.01, 1, 0);
  // 2: the chimney. Two walls three metres apart and nothing else.
  const cx = t.x - t.w / 2 - 3 - 0.6;
  m.box(cx, 0, t.z + 0.6, 1.2, 15.4, 4.6, wall);
  m.box(cx + 0.6, 15.4, t.z + 0.6, 2.6, 0.5, 5, { ...wall, tint: 0xcfc8d2 });
  wallRuler(m, [cx + 0.6 - 0.02, 0, t.z + 2.92], [1, 0], 14);
  hang(m, [[cx, 15.9, t.z + 2.4]]);
  // 5: web to climb, and a grate beside it.
  const ex = t.x + t.w / 2 + 0.02;
  for (let k = 0; k < 4; k++) {
    const [lo, hi] = [0.2 + k * 3.4, 3.6 + k * 3.4];
    m.quad([ex + 0.06, lo, t.z + 3.2], [ex + 0.06, lo, t.z], [ex + 0.06, hi, t.z], [ex + 0.06, hi, t.z + 3.2], { tex: 'web', tint: 0xf4ece4, solid: 'web', cell: 3 }, k % 2 ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[1, 1], [0, 1], [0, 0], [1, 0]]);
  }
  m.quad([ex + 0.1, 0.2, t.z - 0.3], [ex + 0.1, 0.2, t.z - 3.2], [ex + 0.1, 13.6, t.z - 3.2], [ex + 0.1, 13.6, t.z - 0.3], { tex: 'grate', tint: 0xa8a0b0, solid: 'grate', cell: 3, uv: 1 });

  rungs(y);
  // Fire pole down beside it.
  m.bar([-34.7, 0, -51.6], [-34.7, 15.6, -51.6], 0.08, { tex: 'brass', tint: 0xc0a878, uv: 1.5, cell: 6, solid: false }, 6);
  m.hold([-34.7, 0.4, -51.6], [-34.7, 15.4, -51.6]);
  m.box(-35.6, 15.4, -51.6, 2, 0.16, 0.16, { tex: 'iron', tint: 0x6d6676, uv: 2, solid: false });
  // Nest, round the ladder's head.
  slab(m, nest.x, nest.y, nest.z - 0.4, 5, 2.8, { h: 0.7, cell: 3 });
  hang(m, [[nest.x - 2.2, nest.y, nest.z - 1.5], [nest.x + 2.2, nest.y, nest.z - 1.5]]);
  pickup(game, 'lint', v3(nest.x + 1.6, nest.y + 0.1, nest.z - 0.6), 5);

  // 3: cork, with nothing on it at all. Bring pins.
  const c = { x: -20.6, z: -55.6, w: 5, h: 16 };
  m.box(c.x, 0, c.z, c.w, c.h, c.w, { tex: 'cork', tint: 0xb59a7e, uv: 1.5, cell: 3, solid: 'cork', foot: 0.4 }, 'tb');
  slab(m, c.x, c.h + 0.5, c.z, c.w + 0.7, c.w + 0.7, { h: 0.5, cell: 3 });
  for (const h of [4, 8, 12]) for (const s of [-1, 1]) m.box(c.x, h, c.z + s * (c.w / 2 + 0.03), c.w + 0.14, 0.16, 0.06, { tex: 'brass', tint: 0xb9a27a, uv: 1.5, solid: false, cell: 9 });
  wallRuler(m, [c.x + c.w / 2 - 0.05, 0, c.z + c.w / 2 + 0.05], [1, 0], 16);
  wallWord(m, 'PINS', c.x - 0.4, 2.4, c.z + c.w / 2 + 0.03, 0.8, 0, hue.bone);
  hang(m, [[c.x - 2.2, c.h + 0.5, c.z - 2.2], [c.x + 2.2, c.h + 0.5, c.z - 2.2]]);
  pickup(game, 'lint', v3(c.x, c.h + 0.6, c.z), 3);
  // From the cork's top a plank of cable to the tower... by way of the ladder.
  m.bar([-24.2, 16.4, -54.4], [-26.6, 16.4, -51.8], 0.05, { tint: hue.ink, solid: false }, 4);

  updraft(y, west + l.w + 4.4, l.z + 2);
  banner(m, 'ladder', -48.2, 6.5, -46.6, 6.6, facing(-48, -47, -6, 40), 6.5);
}

/** 7: warm air. Hoops to float up through, one every six metres. */
function updraft(y: Yard, x: number, z: number) {
  const { m, game } = y;
  slab(m, x, -1.2, z, 7, 7, { h: 2, cell: 3.5 });
  seam(m, [x - 4.4, 0, z], [x - 3.2, -1.2, z], 3);
  const iron: Coat = { tex: 'iron', tint: 0x7f788a, uv: 2, cell: 3, solid: 'metal' };
  const ring = (h: number, r: number, w: number, coat: Coat) => {
    const n = 12,
      p = (i: number, q: number, k: number): P => [x + Math.sin((i / n) * Math.PI * 2) * q, h + k, z + Math.cos((i / n) * Math.PI * 2) * q];
    for (let i = 0; i < n; i++) {
      m.quad(p(i, r, 0), p(i + 1, r, 0), p(i + 1, r, w), p(i, r, w), coat);
      m.quad(p(i + 1, r - w, 0), p(i, r - w, 0), p(i, r - w, w), p(i + 1, r - w, w), coat);
      m.quad(p(i, r, w), p(i + 1, r, w), p(i + 1, r - w, w), p(i, r - w, w), coat);
      m.quad(p(i + 1, r, 0), p(i, r, 0), p(i, r - w, 0), p(i + 1, r - w, 0), coat);
    }
  };
  ring(-1.2, 2.5, 0.4, iron);
  m.box(x, -1.18, z, 4.2, 0.02, 4.2, { tint: 0x1d1924, cell: 9 }, 'b');
  // Fan under a lattice.
  const fan = m.place(
    m.part(() => {
      for (let k = 0; k < 5; k++)
        m.with(new T.Matrix4().makeRotationY((k / 5) * Math.PI * 2), () =>
          m.quad([0.2, 0.05, -0.35], [0.2, 0.25, 0.35], [2, 0.25, 0.5], [2, 0.02, -0.5], { tex: 'verdigris', tint: 0x86a69c, uv: 2, solid: false, double: true }),
        );
      m.lathe(0, 0, 0, [[0, 0.4], [0.3, 0.3], [0.4, 0.05]], 8, { tex: 'brass', tint: 0xb9a27a, solid: false });
    }),
    x,
    -1.14,
    z,
  );
  y.every.push((dt) => {
    fan.node.rotation.y += dt * 5.5;
  });
  m.quad([x - 2.2, -0.8, z + 2.2], [x + 2.2, -0.8, z + 2.2], [x + 2.2, -0.8, z - 2.2], [x - 2.2, -0.8, z - 2.2], { tex: 'grate', tint: 0x8d8696, uv: 1, solid: 'metal', cell: 3 });
  for (const h of [5, 11, 17]) {
    ring(h, 2.6, 0.22, { tex: 'plank', tint: 0xa8957f, uv: 2, solid: 'wood', cell: 3 });
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + h;
      m.bar([x + Math.sin(a) * 2.5, h + 0.2, z + Math.cos(a) * 2.5], [x + Math.sin(a) * 2.5, h + 6.2, z + Math.cos(a) * 2.5], 0.03, { tint: 0x4d4758, solid: false, cell: 9 }, 3);
    }
  }
  m.zone('updraft', x, -0.8, z, 4.4, 22.8, 4.4, { force: 46 });
  // Where it lets you off.
  slab(m, x + 5.4, 20, z - 1, 5, 5, { h: 1.6, cell: 3 });
  hang(m, [[x + 7.4, 20, z - 3], [x + 7.4, 20, z + 1]]);
  floorWord(m, '20', x + 5.4, 20, z - 0.4, 0.9);
  pickup(game, 'lint', v3(x + 5.6, 20.1, z - 2.4), 3);
  // Loose thread rising in it says which way the air goes.
  for (let k = 0; k < 4; k++) {
    const a = k * 1.57 + 0.6;
    thread(m, curve([[x + Math.sin(a) * 1.7, -0.6, z + Math.cos(a) * 1.7], [x + Math.sin(a + 0.5) * 1.6, 5, z + Math.cos(a + 0.5) * 1.6], [x + Math.sin(a + 0.8) * 1.75, 10, z + Math.cos(a + 0.8) * 1.75]], 6), 0.025, { tint: hue.bone, cell: 30 }, 3);
  }
}
/** 4: the ladder itself, for somebody forty metres tall. Rungs are a jump apart. */
export function rungs({ m }: Yard) {
  const L = { x: -29.6, z: -51.6, w: 5.4 },
    rail: Coat = { tex: 'plank', tint: 0x8f7672, uv: 3, cell: 5, solid: 'wood' };
  for (const s of [-1, 1]) {
    m.bar([L.x + (s * L.w) / 2, 0, L.z], [L.x + (s * L.w) / 2, 34, L.z], 0.3, rail, 6);
    m.lathe(L.x + (s * L.w) / 2, 33.9, L.z, [[0, 0.3], [0.3, 0.62], [0.9, 0.62], [1.3, 0.1]], 8, { ...rail, tex: 'brass', tint: 0xb9a27a });
    m.box(L.x + (s * L.w) / 2, 0, L.z, 1.2, 0.5, 1.2, { tex: 'plank', tint: 0x7d6a6a, uv: 2, cell: 3, solid: 'wood' }, 'b');
  }
  for (let i = 0; i < 13; i++) {
    const h = 2.3 + i * 2.35;
    // One has snapped, as one always has. What is left of it still takes a hand.
    const end = i === 8 ? L.x - L.w / 2 + 1.7 : L.x + L.w / 2 + 0.4;
    m.bar([L.x - L.w / 2 - 0.4, h, L.z], [end, h - (i === 8 ? 0.12 : 0), L.z], 0.09, { ...rail, tint: 0xc0a894, solid: false }, 6);
    m.hold([L.x - L.w / 2 + 0.2, h, L.z], [end - (i === 8 ? 0.1 : 0.6), h - (i === 8 ? 0.1 : 0), L.z]);
    if (i === 8) m.bar([L.x + L.w / 2 - 0.5, h, L.z], [L.x + L.w / 2 + 0.4, h, L.z], 0.09, { ...rail, tint: 0xc0a894, solid: false }, 6);
    for (const s of [-1, 1]) {
      const p = Array.from({ length: 6 }, (_, k) => v3(L.x + (s * L.w) / 2 + Math.sin(k * 2.2) * 0.4, h - 0.25 + k * 0.1, L.z + Math.cos(k * 2.2) * 0.4));
      thread(m, p, 0.07, { tint: hue.dye }, 4);
    }
  }
}
