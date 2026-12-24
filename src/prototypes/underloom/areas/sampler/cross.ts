/** Cross Stitch: the pit. Strike a bell on the rim, and what it is named for arrives. */
import type { Entity, Species } from '../../game/types';
import type { Coat, P } from '../mason';
import { spawn } from '../../fauna/fauna';
import { prop } from '../../sim/props';
import { lettersWide } from './cloth';
import { banner, bell, facing, floorWord, hang, hue, rail, slab, thread, v3, wallRuler, wallWord, type Yard } from './kit';
import * as plan from './plan';

const SIDES = 8;
const MOST = 6;

export function cross(y: Yard) {
  const { m, game } = y,
    c = plan.cross,
    p = (i: number, r: number, h: number): P => {
      const a = ((i + 0.5) / SIDES) * Math.PI * 2;
      return [c.x + Math.sin(a) * r, h, c.z + Math.cos(a) * r];
    };
  const k = 1 / Math.cos(Math.PI / SIDES), // corner radius for a given flat radius
    ri = c.inner * k,
    ro = c.outer * k,
    side: Coat = { tex: 'sm-wall', tint: hue.slab, uv: 8, cell: 3, foot: 0.5 },
    top: Coat = { tex: 'sm-top', tint: hue.top, uv: 5, cell: 3 };
  for (let i = 0; i < SIDES; i++) {
    m.quad(p(i, ri, 0), p(i, ro, 0), p(i + 1, ro, 0), p(i + 1, ri, 0), top);
    m.quad(p(i, ro, -9), p(i + 1, ro, -9), p(i + 1, ro, 0), p(i, ro, 0), { ...side, cell: 5 });
    m.quad(p(i + 1, ri, c.pit), p(i, ri, c.pit), p(i, ri, 0), p(i + 1, ri, 0), { ...side, tint: 0x9b93a4 });
    m.quad(p(i + 1, ro, -9), p(i, ro, -9), [c.x, -9, c.z], [c.x, -9, c.z], { tex: 'sm-wall', tint: hue.under, uv: 8, cell: 9, solid: false });
    // Pale lips, in and out.
    for (const [r, s] of [[ri, 1], [ro, -1]]) m.quad(p(i, r + s * 0.1 * k, 0.012), p(i, r, 0.012), p(i + 1, r, 0.012), p(i + 1, r + s * 0.1 * k, 0.012), { tint: hue.lip, solid: false, cell: 5, double: true });
  }
  // Floor: planks sprung on felt, dyed where it has been needed.
  m.poly(Array.from({ length: SIDES }, (_, i) => p(i, ri, c.pit)), { tex: 'plank', tint: 0xa8949a, uv: 3, cell: 3, solid: 'wood' });
  for (const s of [-1, 1])
    m.at(c.x, c.pit + 0.014, c.z, (s * Math.PI) / 4, () =>
      m.quad([-0.45, 0, 7.6], [0.45, 0, 7.6], [0.45, 0, -7.6], [-0.45, 0, -7.6], { tex: 'cloth', tint: s > 0 ? hue.ox : 0x5a5470, uv: 1.5, solid: false, cell: 3 }),
    );
  y.spawns.cross = { pos: v3(c.x + 2.4, 0.1, c.z + 13.4), yaw: Math.PI };

  // Stair down on the east, cut into the gallery's inner wall; a jumpable stack of blocks on the west.
  m.at(c.x + c.inner - 0.9, c.pit, c.z + 4.1, Math.PI, () => m.stairs(0, 0, 0, 1.8, 0.3438, 0.46, 16, { tex: 'sm-wall', tint: 0xc4bdca, uv: 8, cell: 3 }));
  slab(m, c.x - c.inner + 1.1, c.pit + 1.8, c.z + 1.4, 2.2, 2.6, { h: 1.8, blind: true });
  slab(m, c.x - c.inner + 1.1, c.pit + 3.6, c.z - 1.2, 2.2, 2.6, { h: 3.6, blind: true });
  wallRuler(m, [c.x - 2.2, c.pit, c.z - c.inner + 0.02], [1, 0], 5.5);
  // Cover to fight round.
  for (const [dx, dz, w, h, d, a] of [[-4.6, -4.2, 1.4, 2.2, 1.4, 0.4], [4.4, 4.6, 2.6, 1, 1, -0.5]]) m.at(c.x + dx, c.pit, c.z + dz, a, () => slab(m, 0, h, 0, w, d, { h, blind: true, cell: 2 }));

  // Rails round the gallery, open where people come and go and where they like to jump in.
  const open = (r: number, i: number, a: number, b: number) => {
    const [q, s] = [p(i, r, 0), p(i + 1, r, 0)],
      at = (t: number): P => [q[0] + (s[0] - q[0]) * t, 0, q[2] + (s[2] - q[2]) * t];
    rail(m, [at(a), at(b)]);
  };
  for (const i of [0, 2, 4, 6]) open(ri + 0.25, i, 0.06, 0.94);
  for (const i of [0, 2, 4, 6]) open(ro - 0.25, i, 0.04, 0.96);
  hang(m, [1, 3, 5, 7].map((i) => p(i, ro - 0.5, 0)));

  // The cross itself, sewn between two masts with thread as thick as a door.
  const mast: Coat = { tex: 'plank', tint: 0x9a868c, uv: 3, cell: 5, solid: 'wood' };
  const mz = c.z - c.outer - 0.6;
  for (const s of [-1, 1]) {
    m.bar([c.x + s * 11.5, -9, mz], [c.x + s * 11.5, 26, mz], 0.62, mast, 7, 0.42);
    m.lathe(c.x + s * 11.5, 25.8, mz, [[0, 0.42], [0.4, 0.95], [1.3, 0.95], [2, 0.1]], 8, { tex: 'brass', tint: 0xb9a27a, uv: 1.5 });
  }
  m.bar([c.x - 11.9, 23.4, mz], [c.x + 11.9, 23.4, mz], 0.34, mast, 6);
  const X = (s: number, front: number) => {
    // Three plies laid side by side.
    for (const o of [-0.95, 0, 0.95])
      thread(m, [v3(c.x - s * 11.2 + o * 0.5, 4.4 - Math.abs(o) * 0.2 + o * s * 0.7, mz + 0.1), v3(c.x - s * 6 + o * 0.5, 9.2 + o * s * 0.7, mz + front * 0.4), v3(c.x + o * 0.5, 14 + o * s * 0.7, mz + front), v3(c.x + s * 6 + o * 0.5, 18.8 + o * s * 0.7, mz + front * 0.4), v3(c.x + s * 11.2 + o * 0.5, 23.4 + o * s * 0.7, mz + 0.1)], 0.52, { tint: hue.dye, cell: 8 }, 6);
  };
  X(1, 0.55);
  X(-1, -0.55);
  banner(m, 'cross', c.x - 13.8, 3.4, c.z - 9, 4.8, facing(c.x - 14, c.z - 9, 0, 44), 3.4);

  // Dummies: one that stands, one that swings, one that has been hit less.
  for (const [dx, dz, s] of [[0, 0, 1], [-3.4, 3.2, 0.85], [3.6, -3.4, 1.15]]) y.small.push(prop(game, 'target', v3(c.x + dx, c.pit, c.z + dz), { size: s, yaw: facing(dx, dz, 0, 12) }));

  // The five bells of the rim, and the one that sends them home.
  let out: Entity[] = [];
  const names: Species[] = ['nib', 'snips', 'shuttlejaw', 'beadle', 'heddle'];
  names.forEach((who, i) => {
    const a = (i - 2) * 0.27,
      r = c.outer - 2.2,
      x = c.x + Math.sin(a) * r,
      z = c.z + Math.cos(a) * r,
      yaw = Math.atan2(Math.sin(a), Math.cos(a));
    stand(y, x, z, yaw, who);
    bell(y, v3(x - Math.sin(yaw) * 0.62, 2.1, z - Math.cos(yaw) * 0.62), { id: 'pit-' + who, size: 0.95, pitch: 0.95 - i * 0.18, yaw, drop: 0.08 }, () => {
      out = out.filter((e) => !e.gone && (e.hp ?? 1) > 0);
      if (out.length >= MOST) {
        game.ui.toast('The pit is full. Ring the cracked bell to send them home.');
        return;
      }
      const at = v3(c.x + (i - 2) * 1.6, c.pit + 0.1, c.z - 5.5);
      game.fx.burst('smoke', at.clone().setY(at.y + 0.6), { count: 16, size: 1.4 });
      void spawn(game, who, at, { mood: 'caged' }).then((e) => {
        if (game.signal.aborted) e.gone = true;
        else out.push(e);
      });
    });
  });
  const a = 3.3 * 0.27,
    r = c.outer - 2.2,
    [x, z] = [c.x + Math.sin(a) * r, c.z + Math.cos(a) * r];
  stand(y, x, z, a, 'home', hue.ox);
  bell(y, v3(x - Math.sin(a) * 0.62, 2.1, z - Math.cos(a) * 0.62), { id: 'pit-home', size: 0.95, pitch: 0.4, color: 0xa86a62, yaw: a, drop: 0.08 }, () => {
    for (const e of out) {
      if (e.gone) continue;
      game.fx.burst('thread', e.pos.clone().setY(e.pos.y + e.height / 2), { count: 14 });
      e.gone = true;
    }
    game.ui.toast(out.length ? 'Sent home.' : 'The pit is already empty.');
    out = [];
  });
  y.off.push(() => (out = []));
  floorWord(m, 'STRIKE ONE', c.x, 0, c.z + c.outer - 0.95, 0.5, Math.PI, hue.ox);
}
/** A post with an arm to hang a small bell from, and a bone tag that says whose it is. */
function stand(y: Yard, x: number, z: number, yaw: number, name: string, ink = hue.ink) {
  y.m.at(x, 0, z, yaw, () => {
    const wood: Coat = { tex: 'plank', tint: hue.timber, uv: 2, cell: 3, solid: 'wood' };
    y.m.box(0, 0, 0, 0.24, 2.25, 0.24, wood, 'b');
    y.m.box(0, 2.08, -0.42, 0.14, 0.14, 1.1, { ...wood, solid: false });
    const word = name.toUpperCase(),
      size = 0.2;
    y.m.box(0, 1.08, 0.13, (lettersWide(word) / 7) * size + 0.2, 0.36, 0.07, { tex: 'bone', tint: 0xf0e6d6, uv: 2, solid: false });
    wallWord(y.m, word, 0, 1.16, 0.17, size, 0, ink);
  });
}
