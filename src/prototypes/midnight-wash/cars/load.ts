import * as THREE from 'three';
import main from './cars.bin?url';

/** The cars out of the mystery box: a file each, fetched when somebody wants one. Everything else, and everyone in it, is in cars.bin. */
const OWN = import.meta.glob<string>('./box/*.bin', { query: '?url', import: 'default', eager: true }), fileOf = (body: string): string | undefined => OWN[`./box/${body}.bin`];

/** One indexed mesh in cars.bin: [byte offset, vertices, indices, 1 = right half only]. Written by scripts/midnight-wash/cars/pack.py. */
type Group = [number, number, number, 0 | 1];
export interface CarInfo {
  /** z of the front and rear axle; half track; tyre radius; how much wider the wheels are than drawn, front and rear. */
  axles: [number, number]; track: [number, number]; tyre: number; wide: [number, number];
  /** Pop-up lamps: hinge y, hinge z, angle they swing through. */
  pop?: [number, number, number];
  /** Width, height, length. */
  size: [number, number, number];
  tail: number[]; head: number[]; exhaust: number[][];
  /** Where the driver sits, then the height and z of the steering wheel from there. */
  seat?: [number, number, number, number, number];
  /** Where things hang from the mirror. */
  charm?: [number, number, number]; /** Where the dice do: the back window. */ dice?: [number, number, number];
  /** Where the scarf leaves the driver's window, x, y, z, and the z where it's all flutter. */
  scarf?: number[];
  /** What the shop's lantern hangs from. */
  lantern?: [number, number, number];
  /** Where each rival's own lamp shines from (cars/signature.ts). */
  sign?: Record<string, [number, number, number][]>;
  /** Where the cat sits (scripts/midnight-wash/cars/extras.py, perch): [x, y, z, tilt] on the bonnet, [x, y, z, size, how high it can hop] behind the back window. */
  cat?: [number[], number[]];
  /** Where the rear bumper still holds when the other end lets go: x, y (scripts/midnight-wash/cars/damage.py). */
  hang?: [number, number];
  /** How much bigger the back tyres are drawn. */
  grow?: number;
  groups: Record<string, Group>;
}
interface Pack { slots: [string, number, number, number, number, number][]; cars: Record<string, CarInfo>; base: number; buf: ArrayBuffer }

/** By body, and the one everything else is in. */
const packs = new Map<string, Pack>(); let pack: Pack | null = null; const loading = new Map<string, Promise<void>>();
/** Milliseconds without a single byte before it's given up. */
const STALL = 20000;
/** The file, saying as it comes how much of it has. */
async function download(url: string, heard: (share: number) => void): Promise<ArrayBuffer> {
  const ac = new AbortController(); let late = 0; const wait = (): void => { clearTimeout(late); late = window.setTimeout(() => ac.abort(new Error('cars: stalled')), STALL); }; wait();
  try {
    const r = await fetch(url, { signal: ac.signal }); if (!r.ok) throw new Error(`cars: ${r.status}`);
    const all = Number(r.headers.get('content-length')) || 0, from = r.body?.getReader(); if (!from) return await r.arrayBuffer();
    const bits: Uint8Array<ArrayBuffer>[] = []; let n = 0; for (;;) { const { done, value } = await from.read(); if (done) break; wait(); bits.push(value); n += value.length; if (all) heard(Math.min(1, n / all)); }
    return await new Blob(bits).arrayBuffer();
  } finally { clearTimeout(late); }
}
async function open(url: string, on: (share: number) => void): Promise<Pack> {
  let buf = await download(url, on);
  // Packed with gzip, unless a server has already unpacked it on the way.
  if (new Uint8Array(buf, 0, 2)[0] === 0x1f && new Uint8Array(buf, 0, 2)[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Omit<Pack, 'base' | 'buf'>;
  return { ...head, base: 4 + n, buf };
}
/** After a failure it can be asked again. */
const once = (key: string, go: () => Promise<void>): Promise<void> => { let p = loading.get(key); if (!p) { p = go().catch((e: unknown) => { loading.delete(key); throw e; }); loading.set(key, p); } return p; };
let heard: (share: number) => void = () => {};
/** What everyone needs. `on` hears how much has come, 0 to 1. */
export function load(on?: (share: number) => void): Promise<void> { if (on) heard = on; return once('', async () => { pack = await open(main, (s) => heard(s)); }); }
/** One more body, if it has a file of its own and isn't here yet. */
export const need = (body: string): Promise<void> => { const url = fileOf(body); return !url || packs.has(body) ? Promise.resolve() : once(body, async () => { packs.set(body, await open(url, () => {})); }); };
const from = (id: string): Pack => packs.get(id) ?? pack!;
export const info = (id: string): CarInfo | undefined => from(id)?.cars[id];

/** Colours for named slots (see scripts/midnight-wash/cars/slots.py), e.g. { paint2: [0.02, 0.02, 0.03] }. A fourth number changes the part id too. */
export type Colours = Record<string, readonly [r: number, g: number, b: number, part?: number] | undefined>;

/** Some groups of one car or person, and which bone they hang on. `blend`: a second bone takes over between two values of z, or of y if `axis` is 1. */
export interface Piece { id: string; names: string[]; at?: readonly number[]; bone?: number; blend?: [bone: number, from: number, to: number, axis?: 1 | 2] }

/** Groups of one car as a geometry ready for celMaterial(). */
export const geometry = (id: string, names: string[], colours: Colours = {}): THREE.BufferGeometry => assemble([{ id, names }], colours, false);

/** Join pieces into one geometry, with aBone for celMaterial's LIMBS if asked. Right-hand halves are mirrored here. */
export function assemble(pieces: Piece[], colours: Colours, bones = true): THREE.BufferGeometry {
  const P = pack!, list = pieces.flatMap((p) => p.names.map((n) => from(p.id).cars[p.id]!.groups[n]).filter((g): g is Group => !!g).map((g) => [...g, p] as const));
  let nv = 0, ni = 0; for (const g of list) { const k = g[3] ? 2 : 1; nv += g[1] * k; ni += g[2] * k; }
  const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), tint = new Uint8Array(nv * 4), inf = new Uint8Array(nv * 4), bone = new Uint8Array(bones ? nv * 4 : 0), index = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const b8 = (v: number): number => Math.max(0, Math.min(255, Math.round(v * 255)));
  const look = P.slots.map(([name, part, r, g, b, glow]) => { const c = colours[name]; const p = c?.[3] ?? part; return { name, part: p, c: [b8(c ? c[0] : r), b8(c ? c[1] : g), b8(c ? c[2] : b)], glow: b8(glow) }; });
  const amber = P.slots.findIndex((s) => s[0] === 'amber');
  let v0 = 0, i0 = 0;
  for (const [at, n, m, sym, piece] of list) {
    const off = piece.at ?? [0, 0, 0], own = piece.bone ?? 0, mix = piece.blend;
    const { base, buf } = from(piece.id), o = base + at, p = new Int16Array(buf.slice(o, o + n * 6)), ix = new Uint16Array(buf.slice(o + n * 6, o + n * 6 + m * 2)), nn = new Int8Array(buf, o + n * 6 + m * 2, n * 3), s = new Uint8Array(buf, o + n * 9 + m * 2, n * 2);
    for (let side = 1; side >= (sym ? -1 : 1); side -= 2) {
      for (let k = 0; k < n; k++) {
        const v = v0 + k, l = look[s[k * 2]!]!;
        pos[v * 3] = (p[k * 3]! / 4000) * side; pos[v * 3 + 1] = p[k * 3 + 1]! / 4000; pos[v * 3 + 2] = p[k * 3 + 2]! / 4000;
        if (bones) {
          let w = 0; if (mix) { w = Math.max(0, Math.min(1, (pos[v * 3 + (mix[3] ?? 2)]! - mix[1]) / (mix[2] - mix[1]))); w = w * w * (3 - 2 * w); }
          bone[v * 4] = own; bone[v * 4 + 1] = mix?.[0] ?? own; bone[v * 4 + 2] = w * 255;
        }
        pos[v * 3]! += off[0]!; pos[v * 3 + 1]! += off[1]!; pos[v * 3 + 2]! += off[2]!;
        nor[v * 4] = nn[k * 3]! * side; nor[v * 4 + 1] = nn[k * 3 + 1]!; nor[v * 4 + 2] = nn[k * 3 + 2]!;
        tint[v * 4] = l.c[0]!; tint[v * 4 + 1] = l.c[1]!; tint[v * 4 + 2] = l.c[2]!; tint[v * 4 + 3] = s[k * 2] === amber && side > 0 ? 7 : l.part;
        const seed = s[k * 2 + 1]!; inf[v * 4] = l.glow; if (seed < 100) inf[v * 4 + 1] = (seed * 41) & 255; else inf[v * 4 + 2] = seed < 140 ? seed - 100 : seed - 12; // lettering, and the mark that takes its place far off (see swap() in traffic.py)
      }
      for (let k = 0; k < m; k += 3) { index[i0 + k] = ix[k]! + v0; index[i0 + k + 1] = ix[k + (side > 0 ? 1 : 2)]! + v0; index[i0 + k + 2] = ix[k + (side > 0 ? 2 : 1)]! + v0; }
      v0 += n; i0 += m;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
  g.setAttribute('aTint', new THREE.BufferAttribute(tint, 4, true)); g.setAttribute('aInfo', new THREE.BufferAttribute(inf, 4, true)); g.setIndex(new THREE.BufferAttribute(index, 1));
  if (bones) g.setAttribute('aBone', new THREE.BufferAttribute(bone, 4));
  g.computeBoundingSphere();
  return g;
}
