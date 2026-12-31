import * as THREE from 'three';
import url from './cars.bin?url';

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
  groups: Record<string, Group>;
}
interface Pack { slots: [string, number, number, number, number, number][]; cars: Record<string, CarInfo>; base: number; buf: ArrayBuffer }

let pack: Pack | null = null, loading: Promise<void> | null = null;
export function load(): Promise<void> {
  return (loading ??= (async () => {
    const r = await fetch(url); if (!r.ok) { loading = null; throw new Error(`cars.bin: ${r.status}`); }
    let buf = await r.arrayBuffer();
    // Packed with gzip, unless a server has already unpacked it on the way.
    if (new Uint8Array(buf, 0, 2)[0] === 0x1f && new Uint8Array(buf, 0, 2)[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Omit<Pack, 'base' | 'buf'>;
    pack = { ...head, base: 4 + n, buf };
  })());
}
export const info = (id: string): CarInfo | undefined => pack?.cars[id];

/** Colours for named slots (see scripts/midnight-wash/cars/slots.py), e.g. { paint2: [0.02, 0.02, 0.03] }. A fourth number changes the part id too. */
export type Colours = Record<string, readonly [r: number, g: number, b: number, part?: number] | undefined>;

/** Join groups of one car into a geometry ready for celMaterial(). Right-hand halves are mirrored here. */
export function geometry(id: string, names: string[], colours: Colours = {}): THREE.BufferGeometry {
  const P = pack!, car = P.cars[id]!, list = names.map((n) => car.groups[n]).filter((g): g is Group => !!g);
  let nv = 0, ni = 0; for (const g of list) { const k = g[3] ? 2 : 1; nv += g[1] * k; ni += g[2] * k; }
  const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), tint = new Uint8Array(nv * 4), inf = new Uint8Array(nv * 4), index = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const b8 = (v: number): number => Math.max(0, Math.min(255, Math.round(v * 255)));
  const look = P.slots.map(([name, part, r, g, b, glow]) => { const c = colours[name]; const p = c?.[3] ?? part; return { name, part: p, c: [b8(c ? c[0] : r), b8(c ? c[1] : g), b8(c ? c[2] : b)], glow: b8(glow) }; });
  const amber = P.slots.findIndex((s) => s[0] === 'amber');
  let v0 = 0, i0 = 0;
  for (const [at, n, m, sym] of list) {
    const o = P.base + at, p = new Int16Array(P.buf.slice(o, o + n * 6)), ix = new Uint16Array(P.buf.slice(o + n * 6, o + n * 6 + m * 2)), nn = new Int8Array(P.buf, o + n * 6 + m * 2, n * 3), s = new Uint8Array(P.buf, o + n * 9 + m * 2, n * 2);
    for (let side = 1; side >= (sym ? -1 : 1); side -= 2) {
      for (let k = 0; k < n; k++) {
        const v = v0 + k, l = look[s[k * 2]!]!;
        pos[v * 3] = (p[k * 3]! / 4000) * side; pos[v * 3 + 1] = p[k * 3 + 1]! / 4000; pos[v * 3 + 2] = p[k * 3 + 2]! / 4000;
        nor[v * 4] = nn[k * 3]! * side; nor[v * 4 + 1] = nn[k * 3 + 1]!; nor[v * 4 + 2] = nn[k * 3 + 2]!;
        tint[v * 4] = l.c[0]!; tint[v * 4 + 1] = l.c[1]!; tint[v * 4 + 2] = l.c[2]!; tint[v * 4 + 3] = s[k * 2] === amber && side > 0 ? 7 : l.part;
        inf[v * 4] = l.glow; inf[v * 4 + 1] = (s[k * 2 + 1]! * 41) & 255;
      }
      for (let k = 0; k < m; k += 3) { index[i0 + k] = ix[k]! + v0; index[i0 + k + 1] = ix[k + (side > 0 ? 1 : 2)]! + v0; index[i0 + k + 2] = ix[k + (side > 0 ? 2 : 1)]! + v0; }
      v0 += n; i0 += m;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
  g.setAttribute('aTint', new THREE.BufferAttribute(tint, 4, true)); g.setAttribute('aInfo', new THREE.BufferAttribute(inf, 4, true)); g.setIndex(new THREE.BufferAttribute(index, 1));
  g.computeBoundingSphere();
  return g;
}
