/**
 * Runs the `shape` half of a room and turns it into arrays: scenery with its light painted in, solids with their search tree, lamps,
 * rules, handholds and marks. It knows the room, the plan and nothing else, so the result is always the same wherever it runs:
 * in the worker, on the main thread if there can be no worker, or in Node for tools/underloom/room.mjs.
 */
import { MeshBVH } from 'three-mesh-bvh';
import { Matrix4 } from 'three';
import { Mason, solidGeometry, type Baked, type Collider } from '../areas/mason';
import { makeChunk, Solids, type Bar, type Zone } from '../game/solids';
import { undyed } from '../areas/dream/linen';
import type { Palette } from '../game/types';
import { Light } from '../look/light';
import type { Atlas, PlacedRoom } from './atlas';
import { blank, Shaping, type Halo } from './kit';
import { frame } from './frame';
import type { P3, Shape } from './types';
import * as T from 'three';

/** Said of a room that is only dreamt of (areas/dream): the same walls in undyed cloth, and no lamp lit. */
export const DREAMT = '#dreamt';

export interface Shaped {
  id: string;
  meshes: Baked[];
  /** `index` is as the tree has sorted it. */
  solid: (Collider & { roots: ArrayBuffer[] }) | null;
  lamps: { at: P3; color: P3; radius: number; power: number; on: number }[];
  zones: (Omit<Zone, 'box'> & { min: P3; max: P3 })[];
  bars: { a: P3; b: P3; kind: Bar['kind']; rung?: Bar['rung'] }[];
  /** Room space. */
  marks: Shaping['marks'];
  halos: Halo[];
  waters: Shaping['waters'];
  mists: Shaping['mists'];
  /** One can see out of it. */
  far: boolean;
  /** The events its shape asked about, and the answers it got. Other answers, another room. */
  asked: Record<string, boolean>;
  tris: number;
  /** Milliseconds: the shape itself, the search tree, the light. */
  ms: { shape: number; tree: number; light: number };
  /** What went wrong. The room is then a blank one. */
  broken?: string;
  /** Nobody has built it yet. */
  bare?: boolean;
}

/** The parts of a world the light of a room depends on: is it open where that doorway leads? */
function plugs(atlas: Atlas, room: PlacedRoom): T.Box3[] {
  const out: T.Box3[] = [],
    [x, y, z] = room.plan.at!;
  for (const d of Object.values(atlas.doorways(room.id))) {
    // A yard seen through an arch lets its daylight in. A shutter is shut most of the time, whatever is behind it.
    if ((d.plan.kind === 'arch' || d.plan.kind === 'drop') && atlas.rooms.get(d.to)?.plan.open) continue;
    const box = new T.Box3(),
      level = d.face === 'up' || d.face === 'down',
      deep = level ? d.high / 2 : 0.05,
      side = level || d.face === 'n' || d.face === 's';
    for (const i of [-1, 1])
      box.expandByPoint(
        new T.Vector3(x + d.at[0] + (i * (side ? d.wide : 0.1)) / 2, y + d.at[1] + (level ? i * 0.05 : i > 0 ? d.high : 0), z + d.at[2] + (side ? i * deep : (i * d.wide) / 2)),
      );
    out.push(box);
  }
  return out;
}
const arr = (v: T.Vector3): P3 => [v.x, v.y, v.z];

/** `shape` null: no one has built it yet. Yields now and then, so that it can also be done a little at a time. */
export function* shapeRoom(atlas: Atlas, id: string, shape: Shape | null, palette: Palette, flags: ReadonlySet<string>, blind = false): Generator<number, Shaped> {
  const room = atlas.rooms.get(id);
  if (!room) throw new Error(`There is no room ${id}`);
  if (!room.plan.at || !room.plan.size) throw new Error(`${id} has no place in the world yet: give it \`at\` and \`size\` in the plan`);
  let t = performance.now();
  const ms = { shape: 0, tree: 0, light: 0 },
    since = () => {
      const n = performance.now(),
        d = n - t;
      t = n;
      return d;
    };
  const build = (f: Shape | null, broken: boolean) => {
    const solids = new Solids(),
      light = new Light(solids),
      m = new Mason(solids, light),
      r = new Shaping(m, room, atlas.doorways(id), flags);
    light.set(palette);
    m.with(new Matrix4().makeTranslation(...room.plan.at!), () => {
      if (f) f(m, r);
      else blank(m, r, broken);
      try {
        frame(m, r);
      } catch (e) {
        // It passes through every room: its mistakes must not take them all down.
        console.error(`underloom room ${id}: world/frame.ts failed in it`, e);
      }
    });
    light.roofed = !room.plan.open && !r.sunny;
    light.plugs = plugs(atlas, room);
    return { solids, light, m, r };
  };
  let made: ReturnType<typeof build>,
    broken: string | undefined;
  try {
    made = build(shape, false);
    const col = made.m.collider();
    if (col.pos.some((v) => !Number.isFinite(v))) throw new Error('something in it has a coordinate that is not a number');
  } catch (e) {
    broken = e instanceof Error ? (e.stack ?? e.message) : String(e);
    made = build(null, true);
  }
  const { solids, light, m, r } = made;
  if (flags.has(DREAMT)) {
    m.dye(undyed);
    light.lamps.length = 0;
  }
  ms.shape = since();
  yield 0;
  const col = m.collider(),
    chunk = makeChunk(solidGeometry(col));
  let roots: ArrayBuffer[] = [];
  if (chunk) {
    solids.addChunk(chunk);
    roots = MeshBVH.serialize(chunk.bvh, { cloneBuffers: false }).roots as ArrayBuffer[];
  }
  ms.tree = since();
  // Keep the billboard (including its small step towards the eye) clear of the wall
  // behind the light, even when seen along the wall. Flush panes need only their bloom.
  const origin = new T.Vector3(...room.plan.at!);
  for (const h of r.halos) {
    const p = new T.Vector3(...h.at).add(origin);
    h.size = Math.min(h.size, solids.distance(p, h.size * 1.1) * 0.92);
  }
  const meshes = blind ? [] : yield* m.bake();
  ms.light = since();
  return {
    id,
    meshes,
    solid: chunk && { ...col, roots },
    lamps: light.lamps.map((l) => ({ at: arr(l.at), color: [l.color.r, l.color.g, l.color.b] as P3, radius: l.radius, power: l.power, on: l.on })),
    zones: solids.zones.map(({ box, ...z }) => ({ ...z, min: arr(box.min), max: arr(box.max) })),
    bars: [...solids.bars].map((b) => ({ a: arr(b.a), b: arr(b.b), kind: b.kind, rung: b.rung })),
    marks: r.marks,
    halos: r.halos.filter((h) => h.size > 0.04),
    waters: r.waters,
    mists: r.mists,
    far: !!room.plan.open || r.far,
    asked: r.asked,
    tris: meshes.reduce((n, b) => n + b.index.length / 3, 0),
    ms,
    ...(broken !== undefined && { broken }),
    ...(!shape && !broken && { bare: true }),
  };
}
/** Everything in it that can be handed over instead of copied. */
export function buffers(s: Shaped): ArrayBuffer[] {
  const out = new Set<ArrayBufferLike>();
  for (const b of s.meshes) for (const a of [b.pos, b.nor, b.uv, b.rgb, b.thin, b.index]) if (a) out.add(a.buffer);
  if (s.solid) for (const a of [s.solid.pos, s.solid.surf, s.solid.index]) out.add(a.buffer);
  for (const r of s.solid?.roots ?? []) out.add(r);
  return [...out] as ArrayBuffer[];
}
export const bytes = (s: Shaped) => buffers(s).reduce((n, b) => n + b.byteLength, 0);
