/**
 * The town as one dreams of it before one has ever been there: Selvage's own walls (world/regions/selvage/town.ts), not coloured in. Only its
 * shape is asked for, once, from a worker of its own; nobody lives there, no lamp is lit and nothing is written on anything.
 */
import * as T from 'three';
import { CENTER, MeshBVH } from 'three-mesh-bvh';
import type { Game } from '../../game/types';
import { makeChunk } from '../../game/solids';
import { air } from '../../look/air';
import { texture } from '../../look/paint';
import { texels } from '../../look/pigments';
import { DREAMT, type Shaped } from '../../world/bake';
import { places } from '../../world/plan/places';
import { Works } from '../../world/works';
import { sceneryMesh, solidGeometry, type Mason } from '../mason';
import { palettes } from '../palettes';

const TOWN = 'selvage.town';
/** Where the town's deck is, in the world: x, y, z of its middle. */
export const deck = new T.Vector3(...places.rooms[TOWN].at);

/** Its shape, or null if there is none to be had: then one flies through white, and wakes in the same place. */
export async function townShape(signal: AbortSignal): Promise<Shaped | null> {
  const works = new Works(() => [DREAMT], 1);
  works.want([TOWN]);
  let s: Shaped | null = null;
  while (!signal.aborted && !(s = works.get(TOWN))) {
    await new Promise((r) => setTimeout(r, 15));
    works.mind();
  }
  works.dispose();
  return s && !s.broken ? s : null;
}

/** What is written on the town's sheets, in pixels from the top left: x, y, width, height. */
const words: Record<string, [number, number, number, number][]> = {
  'sv-town': [[146, 162, 356, 124], [422, 56, 90, 88]],
};
/** A sheet with the colour gone out of it and nearly all of the drawing. The town's own is left as it is, for whoever gets there. */
function faint(name: string): T.Texture {
  const { data, width: w, height: h } = plain(texture(name)),
    out = new Uint8Array(data.length);
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) sum += data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11;
  const mean = sum / (data.length / 4);
  for (let i = 0; i < data.length; i += 4) {
    // What is a good deal darker than the rest is a line, and is drawn; the rest is hardly there.
    const by = data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11 - mean,
      v = Math.min(255, 248 + by * 0.1 - Math.max(0, -by - 22) * 0.9);
    out[i] = out[i + 1] = out[i + 2] = v;
    out[i + 3] = data[i + 3];
  }
  for (const [x, y, wide, high] of words[name] ?? [])
    for (let r = y; r < y + high; r++)
      for (let c = x; c < x + wide; c++) out.fill(248, ((h - 1 - r) * w + c) * 4, ((h - 1 - r) * w + c) * 4 + 3);
  return texels(out, w, h, false);
}
/** Its pixels, bottom row first, however it was painted. */
function plain(t: T.Texture): { data: Uint8Array | Uint8ClampedArray; width: number; height: number } {
  if (t instanceof T.DataTexture) return t.image as { data: Uint8Array; width: number; height: number };
  const el = t.image as HTMLCanvasElement,
    { width, height } = el,
    from = el.getContext('2d')!.getImageData(0, 0, width, height).data,
    data = new Uint8Array(from.length);
  for (let y = 0; y < height; y++) data.set(from.subarray(y * width * 4, (y + 1) * width * 4), (height - 1 - y) * width * 4);
  return { data, width, height };
}

/** Order the triangles by how far they are from a place, near ones first, two metres at a time. */
function inward(index: Uint16Array | Uint32Array, pos: Float32Array, at: T.Vector3) {
  const n = index.length / 3,
    far = new Uint8Array(n),
    first = new Uint32Array(257),
    was = index.slice();
  for (let t = 0; t < n; t++) {
    const i = was[t * 3] * 3;
    far[t] = Math.min(255, Math.hypot(pos[i] - at.x, pos[i + 1] - at.y, pos[i + 2] - at.z) / 2);
    first[far[t] + 1]++;
  }
  for (let i = 1; i < 257; i++) first[i] += first[i - 1];
  for (let t = 0; t < n; t++) index.set(was.subarray(t * 3, t * 3 + 3), first[far[t]]++ * 3);
}

/** Puts it up. `stand` adds what is solid of it, once the solids of the area itself are in. `last`: where it is left standing longest when it comes undone. */
export function raise(game: Game, m: Mason, s: Shaped, last: T.Vector3) {
  const maps = new Map<string, T.Texture>(),
    drawn: { g: T.BufferGeometry; n: number }[] = [],
    seen: MeshBVH[] = [],
    ray = new T.Ray();
  for (const b of s.meshes) {
    const mesh = sceneryMesh(b),
      { uniforms } = mesh.material;
    if (b.tex !== 'plain') {
      if (!maps.has(b.tex)) maps.set(b.tex, faint(b.tex));
      uniforms.map.value = maps.get(b.tex);
      game.renderer.initTexture(uniforms.map.value);
    }
    uniforms.uWorn.value = 0;
    inward(b.index, b.pos, last);
    drawn.push({ g: mesh.geometry, n: b.index.length });
    // `indirect`: the order of its faces is the order they come undone in.
    seen.push(new MeshBVH(mesh.geometry, { indirect: true, targetLeafSize: 20, strategy: CENTER }));
    m.group.add(mesh);
  }
  return {
    stand() {
      if (!s.solid) return;
      const g = solidGeometry(s.solid),
        { roots, index } = s.solid,
        chunk = makeChunk(g, MeshBVH.deserialize({ version: 1, roots, index, indirectBuffer: null } as unknown as Parameters<typeof MeshBVH.deserialize>[0], g));
      if (chunk) game.solids.addChunk(chunk);
    },
    /** Is anything drawn between two places, ropes and washing too? */
    crossed(a: T.Vector3, b: T.Vector3) {
      ray.origin.copy(a);
      ray.direction.subVectors(b, a).normalize();
      return seen.some((o) => o.raycastFirst(ray, T.DoubleSide, 0, a.distanceTo(b)));
    },
    /** 0 whole, 1 gone: the lines come out from the far end, and the mist closes in over the gaps. */
    undo(k: number) {
      for (const { g, n } of drawn) g.setDrawRange(0, Math.round((n / 3) * (1 - k) ** 1.5) * 3);
      air.uFogRange.value.set(palettes.dream.fogNear * (1 - k) + 4 * k, palettes.dream.fogFar * (1 - k) ** 2 + 16);
    },
    dispose() {
      for (const t of maps.values()) t.dispose();
    },
  };
}
