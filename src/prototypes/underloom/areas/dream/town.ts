/**
 * The town as one dreams of it before one has ever been there: Selvage's own walls (world/regions/selvage/town.ts), not coloured in. Only its
 * shape is asked for, once, from a worker of its own; nobody lives there, no lamp is lit and nothing is written on anything.
 */
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import type { Game } from '../../game/types';
import { makeChunk } from '../../game/solids';
import { texture } from '../../look/paint';
import { texels } from '../../look/pigments';
import { DREAMT, type Shaped } from '../../world/bake';
import { places } from '../../world/plan/places';
import { Works } from '../../world/works';
import { sceneryMesh, solidGeometry, type Mason } from '../mason';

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
    const v = Math.min(255, 240 + (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11 - mean) * 0.24);
    out[i] = out[i + 1] = out[i + 2] = v;
    out[i + 3] = data[i + 3];
  }
  for (const [x, y, wide, high] of words[name] ?? [])
    for (let r = y; r < y + high; r++)
      for (let c = x; c < x + wide; c++) out.fill(240, ((h - 1 - r) * w + c) * 4, ((h - 1 - r) * w + c) * 4 + 3);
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

/** Puts it up. `stand` adds what is solid of it, once the solids of the area itself are in. */
export function raise(game: Game, m: Mason, s: Shaped) {
  const maps = new Map<string, T.Texture>();
  for (const b of s.meshes) {
    const mesh = sceneryMesh(b),
      { uniforms } = mesh.material;
    if (b.tex !== 'plain') {
      if (!maps.has(b.tex)) maps.set(b.tex, faint(b.tex));
      uniforms.map.value = maps.get(b.tex);
      game.renderer.initTexture(uniforms.map.value);
    }
    uniforms.uWorn.value = 0;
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
    dispose() {
      for (const t of maps.values()) t.dispose();
    },
  };
}
