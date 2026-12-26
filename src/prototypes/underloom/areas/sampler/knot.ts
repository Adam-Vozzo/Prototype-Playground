/** Knot Garden: beds laid out for the elements to meet in. One bell puts everything back. */
import * as T from 'three';
import type { Entity } from '../../game/types';
import type { Coat } from '../mason';
import { thing } from '../../game/registry';
import { prop, type PropKind, type PropOptions } from '../../sim/props';
import { applyElement, clean, puddle } from '../../sim/elements';
import { banner, bell, curve, facing, floorWord, hang, hue, rail, seam, slab, thread, v3, wallWord, type Yard } from './kit';
import * as plan from './plan';

export function knot(y: Yard) {
  const { m, game } = y,
    k = plan.knot,
    f = k.y;
  slab(m, k.x, f, k.z, k.w, k.d, { h: 5, cell: 4 });
  hang(m, [[k.x - 15.4, f, k.z + 10.4], [k.x + 15.4, f, k.z + 10.4], [k.x - 15.4, f, k.z - 10.4], [k.x + 15.4, f, k.z - 10.4]]);
  // Up from the pit's north side.
  slab(m, 0, 0, -17.3, 5, 9.6, { h: 3.4, open: 'n' });
  m.at(0, 0, -14, Math.PI, () => m.stairs(0, 0, 0, 4, 0.25, 0.5, 16, { tex: 'sm-wall', tint: 0xc4bdca, uv: 8, cell: 3 }));
  // And from the Ladder's yard.
  seam(m, [-17.4, 0, -45.7], [-12.6, f, -36], 3);
  y.spawns.knot = { pos: v3(0, f + 0.1, -23.4), yaw: Math.PI };

  tied(y);
  banner(m, 'knot', k.x - 13.8, f + 3.6, k.z + 9.6, 4.6, facing(-11, -23, 0, 44), 3.6);

  const [X, Z] = beds(y);
  for (const [text, x, z] of [['FIRE', X[0] + 4.7, Z[1] + 0.35], ['SPARK', X[2] + 4.7, Z[1] + 0.35], ['OIL', X[0] + 4.7, Z[2] - 0.35], ['METAL', k.x, Z[2] - 0.35], ['LAMPS', X[2] + 4.7, Z[2] - 0.35]] as const)
    floorWord(m, text, x, f, z + (z < k.z ? 0.9 : -0.9), 0.5, z < k.z ? Math.PI : 0);
  rail(m, [[k.x - 15.8, f, k.z - 10.8], [k.x + 9, f, k.z - 10.8]]);

  // Fixed furniture.
  const wood: Coat = { tex: 'plank', tint: hue.timber, uv: 2, cell: 3, solid: 'wood' },
    iron: Coat = { tex: 'iron', tint: 0x9a93a4, uv: 3, cell: 2, solid: 'metal' };
  const frame = (x: number, z: number, w: number, h: number) => {
    for (const s of [-1, 1]) m.box(x + (s * w) / 2, f, z, 0.2, h, 0.2, wood, 'b');
    m.box(x, f + h, z, w + 0.7, 0.2, 0.24, wood);
  };
  const bed = { fire: v3(X[0] + 4.7, f, k.z + 5.6), spark: v3(X[2] + 4.7, f, k.z + 5.6), oil: v3(X[0] + 4.7, f, k.z - 5.6), metal: v3(k.x, f, k.z - 5.6), lamps: v3(X[2] + 4.7, f, k.z - 5.6) };
  for (const dz of curtains) frame(bed.fire.x, bed.fire.z + dz, 3.4, 3.1);
  frame(bed.lamps.x, bed.lamps.z - 1.2, 7, 4.6);
  // The metal bed: an iron walk raised on feet, one end in the wet. What runs along it reaches whoever is standing on it.
  m.box(bed.metal.x, f + 0.5, bed.metal.z, 8, 0.12, 1.7, iron);
  for (const s of [-3.6, 0, 3.6]) m.box(bed.metal.x + s, f, bed.metal.z, 0.24, 0.5, 1.4, iron, 'b');
  walkway(y, bed.metal.x, f, bed.metal.z, 8, 1.7, 0.62);
  m.box(bed.spark.x + 3.2, f, bed.spark.z + 2.9, 1, 1.3, 1, { tex: 'sm-wall', tint: 0xcfc8d0, uv: 8, cell: 2 }, 'b');
  m.box(bed.spark.x + 3.2, f, bed.spark.z - 3.2, 1, 1.3, 1, { tex: 'sm-wall', tint: 0xcfc8d0, uv: 8, cell: 2 }, 'b');
  // Oil runs in a gutter, so a flame has somewhere to go.
  m.box(bed.oil.x, f, bed.oil.z, 7.6, 0.03, 1.3, { tex: 'iron', tint: 0x4f4856, uv: 3, cell: 2, solid: 'metal' }, 'b');

  let loose: Entity[] = [];
  const set = () => {
    for (const e of loose) e.gone = true;
    loose = [];
    const put = (kind: PropKind, at: T.Vector3, dx: number, dy: number, dz: number, opts: PropOptions = {}) => {
      const e = prop(game, kind, v3(at.x + dx, at.y + dy, at.z + dz), opts);
      loose.push(e);
      y.small.push(e);
    };
    const pool = (at: T.Vector3, dx: number, dz: number, r: number, liquid: 'water' | 'oil') => {
      const e = puddle(game, v3(at.x + dx, at.y + 0.05, at.z + dz), r, liquid, { lasting: true });
      if (!e) return;
      loose.push(e);
      y.small.push(e);
    };
    // Gauze in a row beside a brazier: knock the coals into the first and count. Close enough that each lights the next.
    for (const dz of curtains) put('gauze', bed.fire, 0, 3.08, dz, { drop: 2.6, size: 1.45 });
    put('brazier', bed.fire, 2.3, 0, curtains[0]);
    put('lint', bed.fire, -0.4, 0, -2.6);
    put('lint', bed.fire, 0.45, 0, -2.55);
    put('water', bed.fire, 3.1, 0, -2.4);
    put('target', bed.fire, -2.6, 0, -2.4, { size: 0.9, yaw: 0.6 });
    // A pool with two dummies standing in it. The bulbs wait far enough off that spending one doesn't spend the other.
    pool(bed.spark, -2, -0.4, 1.9, 'water');
    put('target', bed.spark, -2.8, 0, -0.9, { yaw: 0.6 });
    put('target', bed.spark, -1.2, 0, 0.2, { yaw: 0.9 });
    put('spark', bed.spark, 3.2, 1.3, 2.9);
    put('spark', bed.spark, 3.2, 1.3, -3.2);
    // Oil down the gutter, a fire past one end and two jars at the other: the near one goes up and takes the far one with it.
    for (let i = 0; i < 5; i++) pool(bed.oil, -3 + i * 1.5, 0, 0.8, 'oil');
    put('brazier', bed.oil, 4, 0, -3);
    put('oil', bed.oil, -3.6, 0, 1);
    put('oil', bed.oil, -3.3, 0, 2.5);
    // And one to start it with.
    put('oil', bed.oil, 2.6, 0, 2.9);
    put('crate', bed.oil, 0.4, 0, -1.4, { yaw: 0.3 });
    put('crate', bed.oil, 1.5, 0, -1.7, { yaw: -0.2 });
    // Iron walk: wet at this end, dummy at that one.
    pool(bed.metal, -4, 0.2, 1.4, 'water');
    put('spark', bed.metal, -4.4, 0, 2.2);
    put('target', bed.metal, 2.6, 0.62, 0, { yaw: Math.PI });
    put('water', bed.metal, 3.6, 0, 2.3);
    put('bobbin', bed.metal, -1.2, 0.62, 0.3);
    // Three lamps over things that would rather they stayed up.
    for (const dx of [-2.4, 0, 2.4]) put('lamp', bed.lamps, dx, 4.58, -1.2, { drop: 1.5 + Math.abs(dx) * 0.25 });
    pool(bed.lamps, 0, -1.2, 1, 'oil');
    put('crate', bed.lamps, 2.5, 0, -1.3, { yaw: 0.4 });
    put('crate', bed.lamps, 2.4, 0.71, -1.3, { yaw: 0.1 });
    put('lint', bed.lamps, -2.3, 0, -1.3);
    put('drum', bed.lamps, -2.6, 0, 2.2);
    put('drum', bed.lamps, 2.9, 0, 2.4, { size: 0.8 });
  };
  set();
  // In the open middle: the reset, on a post of its own.
  const [px, pz] = [k.x + 2.6, k.z + 5.4];
  m.box(px, f, pz, 1.1, 0.35, 1.1, { tex: 'sm-wall', tint: 0xcfc8d0, uv: 8, cell: 2 }, 'b');
  m.box(px, f + 0.35, pz, 0.24, 2.3, 0.24, wood, 'b');
  m.box(px - 0.42, f + 2.45, pz, 1, 0.14, 0.14, wood);
  m.box(px, f + 1.05, pz + 0.05, 1.3, 0.4, 0.2, { tex: 'bone', tint: 0xf0e6d6, uv: 2, solid: false });
  wallWord(m, 'PUT BACK', px, f + 1.16, pz + 0.16, 0.19, 0);
  bell(y, v3(px - 0.75, f + 2.42, pz), { id: 'garden-reset', size: 1, pitch: 0.7, drop: 0.08 }, () => {
    game.fx.burst('dust', v3(k.x, f + 1, k.z), { count: 20, speed: 5 });
    set();
    game.ui.toast('Everything goes back where it was, slightly cleaner.');
  });
}
/** The curtains of the fire bed, near to far. */
const curtains = [1.9, 0.5, -0.9, -2.3];

/**
 * Makes a metal walk carry a shock: a row of bodiless plates, each touching the next, that pass on what they get to
 * whatever stands on them. The scenery you see and walk on is built separately.
 */
function walkway({ game }: Yard, x: number, floor: number, z: number, long: number, wide: number, top: number) {
  const n = Math.round(long / 1.6),
    step = long / n;
  for (let i = 0; i < n; i++) {
    const e: Entity = {
      ...thing('walkway', new T.Object3D(), [], v3(x - long / 2 + (i + 0.5) * step, floor, z)),
      radius: step / 2,
      height: top,
      matter: clean(),
      traits: { conductive: true },
      hit(hit, g) {
        if (hit.kind !== 'shock') return 'none';
        for (const t of g.things.all) {
          if (t === e || t.gone || !t.matter || t.kind === 'walkway') continue;
          const on = Math.abs(t.pos.y - floor - top) < 0.25 && Math.abs(t.pos.x - e.pos.x) <= step / 2 + t.radius * 0.5 && Math.abs(t.pos.z - z) <= wide / 2 + t.radius * 0.5;
          if (on) applyElement(t, 'charge', Math.max(0.5, e.matter!.charge), g, hit.from);
        }
        return 'none';
      },
      update() {},
    };
    game.things.add(e);
  }
}
/** The knot itself, tied in something let down from a long way up. */
export function tied({ m }: Yard) {
  const K = { x: 17.6, y: 15.5, z: -22.6 };
  const tie = Array.from({ length: 27 }, (_, i) => {
    const t = (i / 26) * Math.PI * 1.86 + 0.24;
    const q = 2.5 + 1.25 * Math.cos(1.5 * t * 2);
    return [K.x + Math.sin(t * 2) * q, K.y + Math.cos(t * 2) * q, K.z + Math.sin(1.5 * t * 2) * 1.05] as [number, number, number];
  });
  const first = tie[0],
    last = tie[tie.length - 1];
  thread(m, curve([[K.x + 0.4, 95, K.z], [K.x + 0.4, 40, K.z], [K.x + 0.5, 24, K.z + 0.4], [first[0] + 0.6, first[1] + 2.4, first[2] + 0.3], ...tie, [last[0] - 0.6, last[1] - 2.6, last[2]], [K.x - 0.4, 6.4, K.z + 0.2], [K.x - 0.7, 3, K.z]], 96), 0.74, { tint: 0x6f9a92, cell: 40 }, 7);
  for (let i = 0; i < 7; i++) m.card(K.x - 0.7 + Math.sin(i * 2) * 0.3, -1.6, K.z + Math.cos(i * 2) * 0.3, 1.1, 4.8, i * 0.9, { tex: 'threads', tint: 0x6f9a92 });
}
/** Beds. Low hedges of felt, crossing over and under one another like a knot drawn in a book. Returns the lines they run on. */
export function beds({ m }: Yard): [number[], number[]] {
  const k = plan.knot,
    f = k.y;
  const felt: Coat = { tex: 'felt', tint: 0x6f8a74, uv: 1.4, cell: 2.5, solid: 'cloth', foot: 0.35 };
  const hedge = (x0: number, z0: number, x1: number, z1: number, over = false, h = 0.48) => {
    const w = 0.44,
      along = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    m.box((x0 + x1) / 2, f, (z0 + z1) / 2, along ? Math.abs(x1 - x0) : w, h + (over ? 0.1 : 0), along ? w : Math.abs(z1 - z0), { ...felt, tint: over ? 0x7f9a80 : 0x6a846f }, 'b');
  };
  const X = [k.x - 15, k.x - 5.6, k.x + 5.6, k.x + 15],
    Z = [k.z + 10, k.z + 1.1, k.z - 1.1, k.z - 10];
  // Each bed is framed with a gap to walk in by; the corners knot.
  for (const [i, j] of [[0, 0], [2, 0], [0, 2], [1, 2], [2, 2]]) {
    const [x0, x1, z0, z1] = [X[i] + 0.7, X[i + 1] - 0.7, Z[j] - 0.4, Z[j + 1] + 0.4],
      mid = (x0 + x1) / 2,
      gap = 1.5;
    const near = j === 0 ? z1 : z0,
      off = j === 0 ? z0 : z1;
    hedge(x0 - 0.4, off, x1 + 0.4, off, true);
    hedge(x0 - 0.4, near, mid - gap, near, true);
    hedge(mid + gap, near, x1 + 0.4, near, true);
    hedge(x0, z0 + 0.4, x0, z1 - 0.4);
    hedge(x1, z0 + 0.4, x1, z1 - 0.4);
  }
  return [X, Z];
}
