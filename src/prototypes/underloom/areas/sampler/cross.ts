/** Cross Stitch: the pit. Strike a bell on the rim, and what it is named for arrives. */
import * as T from 'three';
import type { Entity, Species } from '../../game/types';
import type { Coat, P } from '../mason';
import { spawn } from '../../fauna/fauna';
import { random } from '../../look/paint';
import { prop } from '../../sim/props';
import { lettersWide } from './cloth';
import { dreaming, pleats } from './folds';
import { banner, bell, facing, floorWord, hang, hue, rail, slab, thread, v3, wallRuler, wallWord, type Yard } from './kit';
import * as plan from './plan';

const SIDES = 8;
const MOST = 6;

/** Corner i of the eight, `r` out from the middle. */
const corner = (i: number, r: number, h: number): P => {
  const a = ((i + 0.5) / SIDES) * Math.PI * 2;
  return [plan.cross.x + Math.sin(a) * r, h, plan.cross.z + Math.cos(a) * r];
};

export function cross(y: Yard) {
  const { m, game } = y,
    c = plan.cross,
    p = corner;
  const { ri, ro } = pit(y);
  house(y, p, ri);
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

  sewn(y);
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
/**
 * The north side of the pit, which is what a fight is seen against: three stretched canvases, pale and empty; pennants
 * at the corners; and along the top a padded rail with a house that has already sat down.
 */
function house(y: Yard, p: (i: number, r: number, h: number) => P, ri: number) {
  const { m } = y,
    c = plan.cross,
    r = random(61),
    dyes = [hue.ox, 0xd9cdb8, 0x6d6688, 0x5d7f7a];
  const wood: Coat = { tex: 'plank', tint: hue.timber, uv: 2, cell: 3, solid: false };
  for (const i of [2, 3, 4]) {
    const [a, b] = [p(i + 1, ri, 0), p(i, ri, 0)],
      long = Math.hypot(b[0] - a[0], b[2] - a[2]),
      yaw = Math.atan2(c.x - (a[0] + b[0]) / 2, c.z - (a[2] + b[2]) / 2);
    // Local x runs along the wall, z out of it into the pit.
    m.at((a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2, yaw, () => {
      const [w, lo, hi] = [long - 2.1, c.pit + 0.35, -0.75];
      m.quad([-w / 2, lo, 0.07], [w / 2, lo, 0.07], [w / 2, hi, 0.07], [-w / 2, hi, 0.07], { tex: 'cloth', tint: 0xf3eadb, uv: 1.5, cell: 1.6, foot: 0.3, solid: false });
      for (const s of [-1, 1]) m.box((s * w) / 2, lo - 0.1, 0.07, 0.16, hi - lo + 0.2, 0.14, wood);
      m.box(0, lo - 0.12, 0.07, w + 0.3, 0.16, 0.16, wood);
      m.box(0, hi, 0.07, w + 0.3, 0.16, 0.16, wood);
      // Laced to its frame at the top, tight.
      const n = 26;
      thread(m, Array.from({ length: n + 1 }, (_, k) => v3((k / n - 0.5) * (w - 0.2), hi + (k % 2 ? 0.13 : -0.2), 0.17)), 0.028, { tint: hue.dye }, 3);
      // Footlights, shaded from the house.
      for (const s of [-1, 1]) m.lamp(s * w * 0.25, c.pit + 1.6, 2.3, 0xffe9cc, 6.5, 0.75);
      // A bolster to lean on, and a swag of flags under it. The middle is left open for whoever jumps in from there.
      const half = long / 2;
      for (const [q0, q1] of i === 3 ? [[-half + 0.2, -1.5], [1.5, half - 0.2]] : [[-half + 0.2, half - 0.2]]) {
        thread(m, [v3(q0, 0.62, -0.25), v3((q0 + q1) / 2, 0.58, -0.22), v3(q1, 0.62, -0.25)], 0.15, { tint: hue.dye, solid: false }, 6);
        const flags = Math.round((q1 - q0) / 0.62);
        for (let k = 0; k <= Math.round((q1 - q0) / 2.2); k++) m.box(q0 + 0.1 + ((q1 - q0 - 0.2) * k) / Math.round((q1 - q0) / 2.2), 0, -0.25, 0.12, 0.6, 0.12, wood, 'b');
        for (let k = 0; k < flags; k++) {
          const x = q0 + ((k + 0.5) * (q1 - q0)) / flags,
            d = 0.42 + 0.1 * Math.sin(k * 1.9 + i);
          m.tri([x - 0.24, -0.02, 0.05], [x, -0.02 - d, 0.1], [x + 0.24, -0.02, 0.05], { tex: 'cloth', tint: dyes[(k + i) % 4], uv: 1.5, cell: 2, solid: false, double: true });
        }
        for (let x = q0 + 0.55; x < q1 - 0.3; x += 0.85 + r() * 0.7) spectator(m, x, -0.62 - r() * 0.2, r);
      }
    });
  }
  // Pennants, hung where two walls meet.
  for (const i of [2, 3, 4, 5]) {
    const at = p(i, ri, 0),
      yaw = Math.atan2(c.x - at[0], c.z - at[2]);
    m.at(at[0], 0, at[2], yaw, () => {
      const [w, h, tint] = [0.62, 3.5, i % 3 === 2 ? hue.ox : 0x5f587c],
        bend = (t: number) => 0.5 + 0.12 * Math.sin(t * 5);
      for (let k = 0; k < 4; k++) {
        const [t0, t1] = [(k + 1) / 4, k / 4];
        m.quad([-w, -0.2 - h * t0, bend(t0)], [w, -0.2 - h * t0, bend(t0)], [w, -0.2 - h * t1, bend(t1)], [-w, -0.2 - h * t1, bend(t1)], { tex: 'cloth', tint, uv: 1.5, cell: 2, solid: false, double: true });
      }
      const y1 = -0.2 - h,
        z1 = bend(1);
      for (const [a, b, tip] of [[0, -w, -w * 0.8], [w, 0, w * 0.8]]) m.tri([a, y1, z1], [b, y1, z1], [tip, y1 - 0.75, z1], { tex: 'cloth', tint, uv: 1.5, cell: 2, solid: false, double: true });
      // One stitch on each: the cross again.
      for (const s of [-1, 1]) m.bar([-0.34 * s, -2.25, bend(0.66) + 0.09], [0.34 * s, -1.45, bend(0.4) + 0.09], 0.06, { tex: 'cloth', tint: hue.bone, uv: 1.5, solid: false }, 4);
      m.bar([-w - 0.15, -0.18, bend(0)], [w + 0.15, -0.18, bend(0)], 0.06, wood, 5);
      m.bar([0, -0.18, bend(0)], [0, 0.1, -0.05], 0.05, wood, 4);
    });
  }
}
/** Somebody stuffed, watching. They never miss a bout and have never been seen to arrive. */
function spectator(m: Yard['m'], x: number, z: number, r: () => number) {
  const tints = [0x8d6a66, 0xb7a98e, 0x6f6885, 0x5f7d76, 0x9c8f86, 0x7c4650],
    of = <A>(a: A[]) => a[Math.floor(r() * a.length)];
  const [tall, wide, body, head] = [0.5 + r() * 0.35, 0.2 + r() * 0.12, of(tints), of(tints)],
    soft: Coat = { tex: r() < 0.5 ? 'felt' : 'cloth', uv: 1.2, cell: 3, solid: false };
  m.with(new T.Matrix4().makeRotationFromEuler(new T.Euler(0.05 + r() * 0.2, (r() - 0.5) * 0.7, (r() - 0.5) * 0.3)).setPosition(x, 0, z), () => {
    m.lathe(0, 0, 0, [[0, wide * 0.9], [tall * 0.35, wide * 1.15], [tall * 0.8, wide * 0.75], [tall, wide * 0.3]], 6, { ...soft, tint: body }, false);
    const q = 0.15 + r() * 0.07;
    m.lathe(0, tall - 0.03, 0.03, [[0, q * 0.6], [q * 0.7, q], [q * 1.4, q * 0.85], [q * 1.9, q * 0.3]], 6, { ...soft, tint: head });
    for (const s of [-1, 1]) m.box(s * q * 0.42, tall + q * 0.62, q * 0.94, 0.06, 0.06, 0.05, { tint: 0x1d1924, solid: false, cell: 9 }, 'nb');
    // Hands on the rail.
    for (const s of [-1, 1]) m.bar([s * wide * 0.8, tall * 0.72, 0.05], [s * (wide * 0.7 + 0.06), 0.72, 0.4], 0.055, { ...soft, tint: body }, 4, 0.045);
    const hat = r();
    if (hat < 0.3) m.lathe(0, tall + q * 1.45, 0.03, [[0, q * 1.15], [q * 1.1, q * 0.75], [q * 1.3, q * 0.3]], 7, { tex: 'brass', tint: 0xa8946f, uv: 1, solid: false, cell: 3 });
    else if (hat < 0.5) m.lathe(0, tall + q * 1.6, 0.03, [[0, q * 1.7], [0.05, q * 1.7], [0.05, q * 0.8], [q * 1.1, q * 0.7]], 7, { ...soft, tint: of(tints) });
    else if (hat < 0.65) m.bar([0, tall + q, 0], [0.12, tall + q * 3.4, -0.06], 0.012, { tex: 'sm-steel', solid: false }, 4);
  });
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
/** The pit and the gallery round it, with nothing in them. */
export function pit({ m }: Yard) {
  const c = plan.cross,
    p = corner,
    soft = dreaming(m) ? 'cloth' : null;
  const k = 1 / Math.cos(Math.PI / SIDES), // corner radius for a given flat radius
    ri = c.inner * k,
    ro = c.outer * k,
    side: Coat = { tex: soft ?? 'sm-wall', tint: soft ? 0xf4e8d6 : hue.slab, uv: soft ? 1.5 : 8, cell: 3, foot: 0.5 },
    top: Coat = { tex: soft ?? 'sm-top', tint: soft ? 0xfff6e8 : hue.top, uv: soft ? 1.5 : 5, glow: soft ? 0.18 : 0, cell: 3 };
  for (let i = 0; i < SIDES; i++) {
    m.quad(p(i, ri, 0), p(i, ro, 0), p(i + 1, ro, 0), p(i + 1, ri, 0), top);
    m.quad(p(i, ro, -9), p(i + 1, ro, -9), p(i + 1, ro, 0), p(i, ro, 0), { ...side, cell: 5 });
    m.quad(p(i + 1, ri, c.pit), p(i, ri, c.pit), p(i, ri, 0), p(i + 1, ri, 0), { ...side, tint: soft ? 0xd0c4c4 : 0x9b93a4 });
    m.quad(p(i + 1, ro, -9), p(i, ro, -9), [c.x, -9, c.z], [c.x, -9, c.z], { tex: 'sm-wall', tint: hue.under, uv: 8, cell: 9, solid: false });
    // Pale lips, in and out.
    for (const [r, s] of [[ri, 1], [ro, -1]]) m.quad(p(i, r + s * 0.1 * k, 0.012), p(i, r, 0.012), p(i + 1, r, 0.012), p(i + 1, r + s * 0.1 * k, 0.012), { tex: 'cloth', tint: hue.lip, uv: 1.5, solid: false, cell: 5, double: true });
  }
  // Floor: planks sprung on felt, dyed where it has been needed.
  m.poly(Array.from({ length: SIDES }, (_, i) => p(i, ri, c.pit)), { tex: 'plank', tint: 0xb7a4a4, uv: 3, cell: 3, solid: 'wood' });
  for (const s of [-1, 1])
    m.at(c.x, c.pit + 0.014, c.z, (s * Math.PI) / 4, () =>
      m.quad([-0.45, 0, 7.6], [0.45, 0, 7.6], [0.45, 0, -7.6], [-0.45, 0, -7.6], { tex: 'cloth', tint: s > 0 ? hue.ox : 0x5a5470, uv: 1.5, solid: false, cell: 3 }),
    );
  if (soft)
    for (let i = 0; i < SIDES; i++) {
      pleats(m, p(i, ro, -9), p(i + 1, ro, -9), 9, 0.5, 70 + i);
      pleats(m, p(i + 1, ri, c.pit), p(i, ri, c.pit), -c.pit, 0.3, 90 + i);
    }
  return { ri, ro };
}
/** The cross itself, sewn between two masts with thread as thick as a door. */
export function sewn({ m }: Yard) {
  const c = plan.cross;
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
}
