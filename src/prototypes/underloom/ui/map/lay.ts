/**
 * Where every room stands on the map. Rooms the plan has placed stand where they are; the rest are given a likely spot from the doors
 * between them, the same one every time, so the map can be drawn while the world is still being built. No game code here: Node runs it too.
 */
import type { Atlas, PlacedRoom } from '../../world/atlas';
import type { DoorPlan, P3 } from '../../world/types';

export interface Spot {
  id: string;
  /** Middle of the bottom of the box, as in the plan. */
  at: P3;
  size: P3;
  /** Nobody has placed it yet: this is only a guess. */
  guess: boolean;
}
export interface Laid {
  spots: Map<string, Spot>;
  /** A door's sill on each side. The same point twice where two rooms share a wall. */
  ends: Map<string, [P3, P3]>;
}

const seeded = (id: string) => {
  let n = 2166136261;
  for (const c of id) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return () => {
    n = Math.imul(n ^ (n >>> 15), 2246822519) ^ Math.imul(n ^ (n >>> 13), 3266489917);
    return ((n ^= n >>> 16) >>> 0) / 4294967296;
  };
};
/** About how big a room like this turns out. */
function guessSize({ id, plan }: PlacedRoom): P3 {
  const r = seeded(id),
    long = Math.min(34, 9 + (plan.secs ?? 12) * 0.95),
    wide = long * (0.45 + r() * 0.4),
    tall = plan.role === 'shaft' ? 44 : plan.role === 'hub' ? 22 : plan.role === 'vista' ? 18 : plan.role === 'boss' || plan.role === 'fight' ? 14 : 7 + r() * 4;
  const slim = plan.role === 'shaft' ? 0.5 : 1;
  return r() < 0.5 ? [long * slim, tall, wide * slim] : [wide * slim, tall, long * slim];
}

export function lay(atlas: Atlas): Laid {
  const spots = new Map<string, Spot>();
  const loose: Spot[] = [];
  for (const room of atlas.rooms.values()) {
    const { at, size } = room.plan;
    const s: Spot = { id: room.id, at: at ? [...at] : [0, 0, 0], size: size ? [...size] : guessSize(room), guess: !at };
    spots.set(room.id, s);
    if (at) continue;
    // Start scattered about the middle of the region's own box, in the order the plan lists them.
    const { min, max } = room.region.box,
      r = seeded(room.id + '@'),
      ids = Object.keys(room.region.rooms),
      k = ids.indexOf(room.id.slice(room.region.id.length + 1)) / ids.length,
      a = k * 11;
    s.at = [
      (min[0] + max[0]) / 2 + Math.cos(a) * (max[0] - min[0]) * 0.3 * (0.5 + r() * 0.5),
      min[1] + (max[1] - min[1]) * (0.15 + 0.7 * r()),
      (min[2] + max[2]) / 2 + Math.sin(a) * (max[2] - min[2]) * 0.3 * (0.5 + r() * 0.5),
    ];
    loose.push(s);
  }
  if (loose.length) settle(atlas, spots, loose);

  const ends = new Map<string, [P3, P3]>();
  for (const d of atlas.doors.values()) {
    const a = spots.get(d.a),
      b = spots.get(d.b);
    if (!a || !b) continue;
    if (d.at && !a.guess && !b.guess) ends.set(d.id, [d.at, d.kind === 'lift' ? (d.atB ?? d.at) : d.at]);
    else ends.set(d.id, [toward(a, b, d), toward(b, a, d)]);
  }
  return { spots, ends };
}

/** The point on a's walls, at floor height or thereabouts, nearest to b. */
function toward(a: Spot, b: Spot, d: DoorPlan): P3 {
  const out: P3 = [0, 0, 0];
  if (d.kind === 'drop') return [a.at[0], a.at[1] > b.at[1] ? a.at[1] : a.at[1] + a.size[1], a.at[2]];
  const dx = b.at[0] - a.at[0],
    dz = b.at[2] - a.at[2],
    side = Math.abs(dx) / a.size[0] > Math.abs(dz) / a.size[2] ? 0 : 2;
  for (const k of [0, 2] as const) {
    const h = a.size[k] / 2,
      v = b.at[k] - a.at[k];
    out[k] = a.at[k] + (k === side ? Math.sign(v || 1) * h : Math.max(-h * 0.8, Math.min(h * 0.8, v)));
  }
  out[1] = Math.max(a.at[1], Math.min(a.at[1] + a.size[1] - 3, b.at[1]));
  return out;
}

/** Doors pull rooms together until they nearly touch, boxes push each other apart, and the region's own box keeps them in. */
function settle(atlas: Atlas, spots: Map<string, Spot>, loose: Spot[]) {
  const all = [...spots.values()],
    free = new Set(loose);
  const STEPS = 260;
  for (let n = 0; n < STEPS; n++) {
    const cool = 1 - n / STEPS;
    for (const d of atlas.doors.values()) {
      const a = spots.get(d.a),
        b = spots.get(d.b);
      if (!a || !b || (!free.has(a) && !free.has(b))) continue;
      const far = d.kind === 'lift' ? 3 : 1,
        near = atlas.rooms.get(d.a)!.region === atlas.rooms.get(d.b)!.region;
      for (const k of [0, 1, 2] as const) {
        const v = b.at[k] + (k === 1 ? b.size[1] / 2 : 0) - a.at[k] - (k === 1 ? a.size[1] / 2 : 0),
          reach = ((a.size[k] + b.size[k]) / 2) * far + (d.kind === 'drop' && k === 1 ? 8 : 2),
          over = Math.abs(v) - reach;
        if (over <= 0) continue;
        const pull = (Math.sign(v) * over * (k === 1 ? 0.16 : 0.12)) / (near ? 1 : 3);
        if (free.has(a)) a.at[k] += pull;
        if (free.has(b)) b.at[k] -= pull;
      }
    }
    for (const a of loose)
      for (const b of all) {
        if (a === b || (free.has(b) && a.id > b.id)) continue;
        // how deep they are in each other, with a little air between
        const gap = 3;
        const depth = ([0, 1, 2] as const).map((k) => {
          const ca = a.at[k] + (k === 1 ? a.size[1] / 2 : 0),
            cb = b.at[k] + (k === 1 ? b.size[1] / 2 : 0);
          return [(a.size[k] + b.size[k]) / 2 + gap - Math.abs(ca - cb), Math.sign(ca - cb) || 1];
        });
        if (depth.some(([v]) => v <= 0)) continue;
        // out by the shortest way, sideways if it's close: a stack is harder to read than a street
        const k = depth[0][0] < depth[2][0] ? (depth[0][0] < depth[1][0] * 2.2 ? 0 : 1) : depth[2][0] < depth[1][0] * 2.2 ? 2 : 1;
        const move = depth[k][0] * depth[k][1] * (0.35 + 0.25 * (1 - cool));
        if (free.has(b)) {
          a.at[k] += move / 2;
          b.at[k] -= move / 2;
        } else a.at[k] += move;
      }
    for (const s of loose) {
      const { min, max } = atlas.rooms.get(s.id)!.region.box;
      for (const k of [0, 1, 2] as const) {
        const lo = min[k] + (k === 1 ? 0 : s.size[k] / 2),
          hi = max[k] - (k === 1 ? s.size[1] : s.size[k] / 2);
        s.at[k] = lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, s.at[k]));
      }
    }
  }
  for (const s of loose) for (const k of [0, 1, 2] as const) s.at[k] = Math.round(s.at[k] * 2) / 2;
}
