/** Reads cat.bin, baked by tools/cat/bake.py. Lengths are centimetres, Y up, the cat faces +Z. */
export interface PoseSource {
  pos: number[];
  rot: number[];
  jaw: number;
  spine: Record<string, number[]>;
  tail: number[][];
  legs: Record<string, Record<'ball' | 'foot' | 'toe' | 'pole' | 'scap', number[]>>;
}

interface Header {
  count: number;
  bones: { name: string; parent: number; at: [number, number, number] }[];
  ajar: number;
  eye: { r: number; frames: number[][][] };
  head: number[];
  uvAspect: number;
  poses: Record<string, PoseSource>;
  arrays: Record<string, { type: string; offset: number; length: number; scale?: number }>;
}

export interface CatData extends Header {
  position: Float32Array;
  bone: Uint8Array;
  weight: Uint8Array;
  flow: Float32Array;
  lenShort: Uint8Array;
  lenLong: Uint8Array;
  /** Per vertex: bare skin, mouth lining, lid rim, inside of the ear. */
  kind: Uint8Array;
  morph: Record<string, Float32Array>;
  ao: Record<string, Uint8Array>;
  /** The rim of skin where each ear joins the head: ear vertex, then the three head vertices it lies on. */
  foot: Uint16Array;
  /** How far each takes on the head's shading, then the weight of each of the three. */
  footWeights: Uint8Array;
  uv: Uint16Array;
  /** Texture-seam copies share one skinned vertex; weld maps each copy to it. */
  weld: Uint16Array;
  index: Uint16Array;
}

export async function loadCat(url: string, signal: AbortSignal): Promise<CatData> {
  const res = await fetch(url, { signal });
  if (!res.ok || !res.body) throw new Error(`Couldn't load the cat (${res.status})`);
  const raw = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const size = new Uint32Array(raw, 0, 1)[0];
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, size))) as Header;
  const base = 4 + size;
  const types = { uint8: Uint8Array, int8: Int8Array, uint16: Uint16Array, int16: Int16Array } as const;
  const get = (name: string) => {
    const a = head.arrays[name];
    return new types[a.type as keyof typeof types](raw, base + a.offset, a.length);
  };
  const real = (name: string, scale = head.arrays[name].scale ?? 1) => Float32Array.from(get(name), (v) => v * scale);
  const named = <T>(prefix: string, read: (name: string) => T) =>
    Object.fromEntries(
      Object.keys(head.arrays)
        .filter((k) => k.startsWith(prefix))
        .map((k) => [k.slice(prefix.length), read(k)]),
    );
  return {
    ...head,
    position: real('position'),
    bone: get('bones') as Uint8Array,
    weight: get('weights') as Uint8Array,
    flow: real('flow', 1 / 127),
    lenShort: get('lenShort') as Uint8Array,
    lenLong: get('lenLong') as Uint8Array,
    kind: get('kind') as Uint8Array,
    morph: named('morph_', real),
    ao: named('ao_', (k) => get(k) as Uint8Array),
    foot: get('foot') as Uint16Array,
    footWeights: get('footWeights') as Uint8Array,
    uv: get('uv') as Uint16Array,
    weld: get('weld') as Uint16Array,
    index: get('index') as Uint16Array,
  };
}
