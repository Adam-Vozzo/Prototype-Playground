/** Building pieces shared by the Sampler's stations: slabs, rulers, giant thread, seams, banners, cables. */
import * as T from 'three';
import type { Entity, Game, Spawn, V3 } from '../../game/types';
import type { Coat, Mason, P } from '../mason';
import { thing } from '../../game/registry';
import { prop, type PropOptions } from '../../sim/props';
import { bale, dreaming, slung } from './folds';
import { bannerUv, markUv, numeralUv, ruler as rulerSheet, wordUv, type Mark } from './cloth';

/** What every station builder gets. */
export interface Yard {
  game: Game;
  m: Mason;
  spawns: Record<string, Spawn>;
  /** Run every simulation step. */
  every: ((dt: number, game: Game) => void)[];
  /** Run once when the area closes. */
  off: (() => void)[];
  /** Small things that needn't be drawn from the far end of the yard. */
  small: Entity[];
}

export const hue = {
  slab: 0xaaa3b2,
  top: 0xdcd3d0,
  under: 0x4a4454,
  lip: 0xeee6da,
  bone: 0xe8dfce,
  ox: 0x8f3441,
  /** Oxblood for thread, whose texture is darker than paint. */
  dye: 0xc04a59,
  patina: 0x5d938a,
  timber: 0x94838a,
  iron: 0x5a5463,
  ink: 0x2c2734,
  pale: 0xd8d2dc,
};
export interface SlabOptions {
  /** Thickness, metres. */
  h?: number;
  tint?: number;
  top?: number;
  /** Lighting cell of the walls and floor. */
  cell?: number;
  /** Sides to leave without a lip where another slab carries on: 'n','s','e','w'. */
  open?: string;
  /** Leave the bottom face out when nobody can get under it. */
  blind?: boolean;
}
const lips: Record<string, (x: number, z: number, a: number, b: number) => [P, P]> = {
  s: (x, z, a, b) => [[x - a, 0, z + b], [x + a, 0, z + b]],
  n: (x, z, a, b) => [[x + a, 0, z - b], [x - a, 0, z - b]],
  e: (x, z, a, b) => [[x + a, 0, z + b], [x + a, 0, z - b]],
  w: (x, z, a, b) => [[x - a, 0, z - b], [x - a, 0, z + b]],
};
/** A calibration slab: board-marked sides, metre marks on top, a worn pale lip wherever you could land or fall. */
export function slab(m: Mason, x: number, top: number, z: number, w: number, d: number, o: SlabOptions = {}) {
  const h = o.h ?? 4;
  if (dreaming(m)) return bale(m, x, top, z, w, d, h, o.cell);
  const side: Coat = { tex: 'sm-wall', tint: o.tint ?? hue.slab, uv: 8, cell: o.cell ?? 5, foot: 0.5 };
  m.box(x, top - h, z, w, h, d, side, 'b', { tex: 'sm-top', tint: o.top ?? hue.top, uv: 5, cell: o.cell ?? 3 });
  if (!o.blind) m.box(x, top - h, z, w, 0.01, d, { tex: 'sm-wall', tint: hue.under, uv: 8, cell: 8, solid: false }, 'nsewt');
  for (const k of 'nsew') {
    if (o.open?.includes(k)) continue;
    const [a, b] = lips[k](x, z, w / 2, d / 2);
    lip(m, [a[0], top, a[2]], [b[0], top, b[2]]);
  }
}
/** Worn edge from a to b, left to right as you look at the wall below it. */
export function lip(m: Mason, a: P, b: P, tint = hue.lip, wide = 0.1) {
  const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(),
    out = new T.Vector3(-d.z, 0, d.x);
  const c: Coat = { tex: 'sm-top', tint, uv: 5, cell: 4, solid: false },
    e = 0.012;
  const q = (p: P, o: number, y: number): P => [p[0] + out.x * o, p[1] + y, p[2] + out.z * o];
  m.quad(q(a, e, -wide * 0.6), q(b, e, -wide * 0.6), q(b, e, e), q(a, e, e), c);
  m.quad(q(a, e, e), q(b, e, e), q(b, -wide, e), q(a, -wide, e), c);
}
/** Bone ruler lying on a floor from `a` along `dir` (unit, xz), `long` metres, counting from `start`. Reads from its right-hand side. */
export function floorRuler(m: Mason, a: P, dir: [number, number], long: number, start = 0) {
  const side: [number, number] = [-dir[1], dir[0]];
  strip(m, a, [dir[0], 0, dir[1]], [-side[0], 0, -side[1]], long, start);
}
/** Bone ruler up a wall, base at `a`; `right` is the way the wall runs seen from the front. */
export function wallRuler(m: Mason, a: P, right: [number, number], tall: number, start = 0) {
  strip(m, a, [0, 1, 0], [-right[0], 0, -right[1]], tall, start);
}
function strip(m: Mason, a: P, along: P, up: P, long: number, start: number) {
  if (dreaming(m)) return;
  const w = rulerSheet.wide;
  for (let s = 0; s < long - 1e-6; ) {
    const v = start + s,
      row = Math.floor(v / 5 + 1e-6),
      from = v - row * 5,
      len = Math.min(5 - from, long - s);
    const u0 = from / 5,
      u1 = (from + len) / 5,
      v1 = 1 - (row % rulerSheet.rows) / rulerSheet.rows,
      v0 = v1 - 1 / rulerSheet.rows;
    const p = (t: number, k: number): P => [a[0] + along[0] * t + up[0] * k * w, a[1] + along[1] * t + up[1] * k * w, a[2] + along[2] * t + up[2] * k * w];
    m.quad(p(s, 0), p(s + len, 0), p(s + len, 1), p(s, 1), { tex: 'sm-ruler', solid: false, cell: 5 }, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
    s += len;
  }
}
/** A word stencilled on a floor, readable when you face `yaw`. (x,z) is its middle, `h` the height of the letters. */
export function floorWord(m: Mason, text: string, x: number, y: number, z: number, h: number, yaw = Math.PI, tint = hue.ink) {
  if (dreaming(m)) return;
  const { uv, ratio } = wordUv(text),
    w = h * ratio;
  m.at(x, y + 0.016, z, yaw + Math.PI, () =>
    m.quad([-w / 2, 0, h / 2], [w / 2, 0, h / 2], [w / 2, 0, -h / 2], [-w / 2, 0, -h / 2], { tex: 'sm-words', tint, solid: false, cell: 6 }, uv),
  );
}
/** Chalk, scuffs and thread ends on a floor at height `y`: [which, x, z, yaw, size in metres (1.5)]. */
export function marked(m: Mason, y: number, list: [Mark, number, number, number, number?][]) {
  if (dreaming(m)) return;
  for (const [id, x, z, yaw, size = 1.5] of list)
    m.at(x, y + 0.014, z, yaw + Math.PI, () => {
      const s = size / 2;
      m.quad([-s, 0, s], [s, 0, s], [s, 0, -s], [-s, 0, -s], { tex: 'sm-marks', solid: false, cell: 6 }, markUv(id));
    });
}
/** The same on a wall that faces `yaw`; (x,y,z) is the bottom middle. */
export function wallWord(m: Mason, text: string, x: number, y: number, z: number, h: number, yaw: number, tint = hue.ink) {
  if (dreaming(m)) return;
  const { uv, ratio } = wordUv(text),
    w = h * ratio;
  m.at(x, y, z, yaw, () => m.quad([-w / 2, 0, 0.02], [w / 2, 0, 0.02], [w / 2, h, 0.02], [-w / 2, h, 0.02], { tex: 'sm-words', tint, solid: false, cell: 6 }, uv));
}

/** Thread of any thickness, a tram's included, through `pts`. */
export function thread(m: Mason, pts: V3[], r: number, coat: Coat, n = 6) {
  const round = Math.max(1, Math.round((Math.PI * 2 * r) / 2.6)),
    turn = (Math.PI * 2 * r) / round;
  const frames: { p: V3; s: V3; t: V3 }[] = [];
  const s = new T.Vector3();
  pts.forEach((p, i) => {
    const d = (pts[i + 1] ?? p).clone().sub(pts[i - 1] ?? p).normalize();
    // Carry the last frame along so the tube doesn't twist where it bends.
    if (!i) s.set(0, 1, 0).cross(d).lengthSq() < 0.01 ? s.set(1, 0, 0) : s.normalize();
    s.addScaledVector(d, -s.dot(d)).normalize();
    frames.push({ p, s: s.clone(), t: d.clone().cross(s) });
  });
  const at = (f: (typeof frames)[0], i: number): P => {
    const a = (i / n) * Math.PI * 2;
    return f.p.clone().addScaledVector(f.s, Math.cos(a) * r).addScaledVector(f.t, Math.sin(a) * r).toArray() as P;
  };
  let v = 0;
  for (let k = 1; k < frames.length; k++) {
    const a = frames[k - 1],
      b = frames[k],
      w = v + a.p.distanceTo(b.p) / turn;
    for (let i = 0; i < n; i++)
      m.quad(at(a, i), at(a, i + 1), at(b, i + 1), at(b, i), { tex: 'sm-twist', cell: 99, solid: false, ...coat }, [[(i / n) * round, v], [((i + 1) / n) * round, v], [((i + 1) / n) * round, w], [(i / n) * round, w]]);
    v = w;
  }
  const end = (f: (typeof frames)[0], back: boolean) =>
    m.poly(Array.from({ length: n }, (_, i) => at(f, back ? n - i : i)), { tex: 'sm-twist', cell: 99, solid: false, ...coat });
  end(frames[0], true);
  end(frames[frames.length - 1], false);
}
/** Smooth curve through a few points. */
export const curve = (pts: P[], n: number) => new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), false, 'centripetal').getPoints(n);

/**
 * Two slabs sewn together: a narrow plate to walk on, laced over and under with thread. From a to b (both on the slabs' edges,
 * same height or not), `wide` across.
 */
export function seam(m: Mason, a: P, b: P, wide = 3, tint = hue.ox) {
  const A = new T.Vector3(...a),
    B = new T.Vector3(...b),
    d = B.clone().sub(A),
    long = Math.hypot(d.x, d.z),
    yaw = Math.atan2(d.x, d.z);
  m.at(a[0], a[1] + 0.02, a[2], yaw, () => {
    const h = d.y;
    // Bed of the bridge.
    const w = wide / 2,
      top: Coat = { tex: 'plank', tint: 0x9a8f9c, uv: 3, cell: 3, solid: 'wood' };
    m.quad([-w, 0, -0.3], [-w, h, long + 0.3], [w, h, long + 0.3], [w, 0, -0.3], top);
    m.quad([w, -0.25, -0.3], [w, h - 0.25, long + 0.3], [-w, h - 0.25, long + 0.3], [-w, -0.25, -0.3], { ...top, tint: 0x4a424e });
    m.quad([-w, -0.25, -0.3], [-w, h - 0.25, long + 0.3], [-w, h, long + 0.3], [-w, 0, -0.3], { ...top, tint: 0x776c78 });
    m.quad([w, -0.25, -0.3], [w, 0, -0.3], [w, h, long + 0.3], [w, h - 0.25, long + 0.3], { ...top, tint: 0x776c78 });
    for (const s of [-1, 1]) {
      const pts: V3[] = [],
        n = Math.max(3, Math.round(long / 0.9));
      for (let i = 0; i <= n * 2; i++) {
        const t = i / (n * 2);
        pts.push(new T.Vector3(s * (w + (i % 2 ? 0.12 : -0.18)), h * t + (i % 2 ? -0.32 : 0.05), -0.5 + (long + 1) * t));
      }
      thread(m, pts, 0.07, { tint }, 4);
    }
  });
}
/** Thin cables a slab hangs from. Decoration: they go up into the haze. */
export function hang(m: Mason, pts: P[], to = 95, r = 0.045) {
  if (dreaming(m)) return slung(m, pts, to);
  for (const [x, y, z] of pts) {
    m.box(x, y, z, 0.5, 0.35, 0.5, { tex: 'iron', tint: 0x8a8292, uv: 2, cell: 9 }, 'b');
    m.box(x, y + 0.35, z, 0.2, 0.5, 0.2, { tint: 0x4a4452, cell: 9, solid: false }, 'b');
    m.bar([x, y + 0.6, z], [x, to, z], r, { tint: 0x4d4758, cell: 40, solid: false }, 3);
  }
}
/** Hand rail: posts and one sagging thread. Keeps creatures and heels in; jump over it if you mean to. */
export function rail(m: Mason, pts: P[], h = 0.95, solid = true) {
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]],
      n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 3));
    const at = (t: number, y = 0): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + y, a[2] + (b[2] - a[2]) * t];
    for (let k = i === 1 ? 0 : 1; k <= n; k++) m.box(...at(k / n), 0.1, h, 0.1, { tex: 'iron', tint: 0x7a7284, solid: false, cell: 9 }, 'b');
    for (let k = 0; k < n; k++) {
      const p = [0, 0.5, 1].map((t) => new T.Vector3(...at((k + t) / n, h - 0.06 - (t === 0.5 ? 0.12 : 0))));
      thread(m, p, 0.035, { tint: hue.bone }, 3);
    }
    if (solid) {
      const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
      m.at((a[0] + b[0]) / 2, Math.min(a[1], b[1]), (a[2] + b[2]) / 2, Math.atan2(b[0] - a[0], b[2] - a[2]), () => m.clip(0, 0, 0, 0.08, h, len, 'metal'));
    }
  }
}
/**
 * A station's sampler, hung on a mast. (x,y,z) is the middle of the bottom hem; `w` its width in metres (height is 1.39 w).
 * With `mast`, a post stands on the ground `y - mast` below on each side. `lined` reads from behind as well.
 */
export function banner(m: Mason, id: string, x: number, y: number, z: number, w: number, yaw: number, mast = 0, lined = true) {
  const h = w * (92 / 66);
  if (dreaming(m)) return h;
  m.at(x, y, z, yaw, () => {
    const n = 4;
    // Hung cloth: a slight belly, and the bottom hem swings out.
    const bulge = (t: number, s: number) => (Math.sin(t * Math.PI) * 0.035 + (1 - t) ** 2 * 0.03) * h * (0.7 + 0.3 * Math.cos(s * Math.PI));
    const uv = bannerUv(id),
      [u0, v0] = uv[0],
      [u1, v1] = uv[2];
    for (let j = 0; j < n; j++)
      for (const [s0, s1] of [[-0.5, 0], [0, 0.5]]) {
        const [t0, t1] = [j / n, (j + 1) / n];
        const p = (s: number, t: number): P => [s * w, t * h, bulge(t, s)];
        const q = (s: number, t: number): [number, number] => [u0 + (u1 - u0) * (s + 0.5), v0 + (v1 - v0) * t];
        m.quad(p(s0, t0), p(s1, t0), p(s1, t1), p(s0, t1), { tex: 'sm-banners', double: true, cell: 3, solid: false }, [q(s0, t0), q(s1, t0), q(s1, t1), q(s0, t1)]);
        if (!lined) continue;
        // A second cloth, back to back with the first.
        const b = (s: number, t: number): P => [s * w, t * h, bulge(t, s) - 0.06];
        m.quad(b(s1, t0), b(s0, t0), b(s0, t1), b(s1, t1), { tex: 'sm-banners', double: true, cell: 3, solid: false }, [q(-s1, t0), q(-s0, t0), q(-s0, t1), q(-s1, t1)]);
      }
    const wood: Coat = { tex: 'plank', tint: hue.timber, uv: 2, cell: 6, solid: mast ? 'wood' : false };
    m.bar([-w / 2 - 0.5, h + 0.08, 0], [w / 2 + 0.5, h + 0.08, 0], 0.16, wood, 6);
    m.bar([-w / 2 - 0.1, 0, 0.03 * h], [w / 2 + 0.1, 0, 0.03 * h], 0.1, wood, 5);
    for (const s of [-1, 1]) {
      if (mast) {
        m.bar([s * (w / 2 + 0.35), -mast, -0.1], [s * (w / 2 + 0.35), h + 0.7, -0.1], 0.22, wood, 6, 0.15);
        m.lathe(s * (w / 2 + 0.35), h + 0.6, -0.1, [[0, 0.12], [0.18, 0.34], [0.45, 0.34], [0.7, 0.05]], 6, { ...wood, tex: 'brass', tint: 0xb8a682, solid: false });
      }
    }
  });
  return h;
}
/** A numbered square of linen for one of the five French knots. */
export function numeral(m: Mason, n: number, x: number, y: number, z: number, size: number, yaw: number) {
  m.at(x, y, z, yaw, () => {
    m.quad([-size / 2, 0, 0.03], [size / 2, 0, 0.03], [size / 2, size, 0.03], [-size / 2, size, 0.03], { tex: 'sm-banners', cell: 9, double: true, solid: false }, numeralUv(n));
  });
}
/** Something to press "use" on, with no body of its own. */
export function use(y: Yard, at: V3, label: string, radius: number, run: (g: Game) => void, more: Partial<Entity> = {}): Entity {
  return y.game.things.add({
    ...thing('fixture', new T.Object3D(), ['interact'], at),
    interact: { label, radius, use: run },
    update() {},
    ...more,
  });
}
/** A bell that does something when it is struck. */
export function bell(y: Yard, at: V3, opts: PropOptions, ring: () => void): Entity {
  const e = prop(y.game, 'bell', at, opts);
  y.small.push(e);
  y.off.push(y.game.bus.on('bell', (b) => b.source === e && ring()));
  return e;
}
export const v3 = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
/** Yaw that looks from one place to another. */
export const facing = (x: number, z: number, tx: number, tz: number) => Math.atan2(tx - x, tz - z);
