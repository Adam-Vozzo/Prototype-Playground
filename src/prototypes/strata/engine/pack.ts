// A recipe as a short string, for autosave and links. Links come from strangers, so reading one trusts nothing.
import { blank } from './compose.ts';
import { PIECE } from './pieces.ts';
import { PLANT } from './plants.ts';
import { BIOMES, GROW, MATERIALS, WEATHERS, WH, WW, type Placed, type Recipe, type Strung } from './world.ts';

export const STRUNG = ['wire', 'bundle', 'hose', 'chain', 'cloth', 'cord', 'vine'] as const;
const LIMIT = 600; // most owned things a link may carry

const num = (v: unknown, lo: number, hi: number, or = lo) => {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : or;
  return Math.max(lo, Math.min(hi, n));
};
const int = (v: unknown, lo: number, hi: number, or = lo) => Math.round(num(v, lo, hi, or));

/** Runs of equal values, as value and length pairs in 7-bit groups. The grids are mostly empty, so this does a lot. */
function squeeze(grids: ArrayLike<number>[]): number[] {
  const out: number[] = [];
  const put = (n: number) => {
    while (n > 127) {
      out.push((n & 127) | 128);
      n >>>= 7;
    }
    out.push(n);
  };
  for (const g of grids)
    for (let i = 0; i < g.length; ) {
      let k = i + 1;
      while (k < g.length && g[k] === g[i]) k++;
      put(g[i] < 0 ? -g[i] * 2 - 1 : g[i] * 2);
      put(k - i);
      i = k;
    }
  return out;
}
function unsqueeze(bytes: Uint8Array, at: number, grids: { [i: number]: number; length: number }[], fix: ((v: number) => number)[]): void {
  const get = () => {
    let n = 0;
    for (let s = 0; s < 35; s += 7) {
      const b = bytes[at++] ?? 0;
      n |= (b & 127) << s;
      if (b < 128) break;
    }
    return n >>> 0;
  };
  grids.forEach((g, q) => {
    for (let i = 0; i < g.length; ) {
      if (at >= bytes.length) return;
      const z = get();
      const v = fix[q](z & 1 ? -((z + 1) / 2) : z / 2);
      const n = Math.max(1, get());
      for (let k = 0; k < n && i < g.length; k++) g[i++] = v;
    }
  });
}

const b64 = (b: Uint8Array) => {
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const un64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function through(bytes: Uint8Array, s: CompressionStream | DecompressionStream, max = Infinity): Promise<Uint8Array> {
  const w = s.writable.getWriter();
  w.write(bytes as BufferSource).catch(() => {});
  w.close().catch(() => {});
  const r = s.readable.getReader();
  const parts: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await r.read();
    if (done) break;
    n += value.length;
    if (n > max) throw new Error('too big');
    parts.push(value);
  }
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

const gridsOf = (r: Recipe) => [...r.mass, ...r.reroll, ...r.cut, ...r.grow];

export async function pack(r: Recipe): Promise<string> {
  const m = r.mood;
  const round = (n: number) => Math.round(n * 1000) / 1000;
  const head = JSON.stringify([
    1, r.biome, r.seed, r.dress, r.next,
    [m.overgrown, m.ruined, m.wet, m.foggy, m.sunX, m.sunY, m.time, m.water, WEATHERS.indexOf(m.weather)].map(round),
    r.pieces.map((p) => [p.id, p.kind, p.band, round(p.x), round(p.y), round(p.w), round(p.h), p.v, p.grown ? 1 : 0]),
    r.strung.map((s) => [s.id, s.kind, round(s.x0), round(s.y0), s.z0, round(s.x1), round(s.y1), s.z1, round(s.sag), s.v]),
    r.gone,
  ]);
  const h = new TextEncoder().encode(head);
  const g = squeeze(gridsOf(r));
  const all = new Uint8Array(4 + h.length + g.length);
  new DataView(all.buffer).setUint32(0, h.length);
  all.set(h, 4);
  all.set(g, 4 + h.length);
  if (typeof CompressionStream === 'undefined') return 'r' + b64(all);
  return 'd' + b64(await through(all, new CompressionStream('deflate-raw')));
}

/** Returns null for anything that isn't a scene. */
export async function unpack(s: string): Promise<Recipe | null> {
  try {
    if (s.length > 400_000) return null;
    let bytes = un64(s.slice(1));
    if (s[0] === 'd') bytes = (await through(bytes, new DecompressionStream('deflate-raw'), 2_000_000)) as typeof bytes;
    else if (s[0] !== 'r') return null;
    const n = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0);
    const [ver, biome, seed, dress, next, mood, pieces, strung, gone] = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + n)));
    if (ver !== 1 || !BIOMES.includes(biome)) return null;
    const r = blank(biome, String(seed).slice(0, 60));
    r.dress = int(dress, 0, 1e9);
    const q = (Array.isArray(mood) ? mood : []) as unknown[];
    r.mood = {
      overgrown: num(q[0], 0, 1, 0.4), ruined: num(q[1], 0, 1, 0.4), wet: num(q[2], 0, 1, 0.3), foggy: num(q[3], 0, 1, 0.4),
      sunX: num(q[4], -1, 1, 0), sunY: num(q[5], 0, 1, 0.7), time: num(q[6], 0, 4, 1), water: num(q[7], 0, WH, 0),
      weather: WEATHERS[int(q[8], 0, WEATHERS.length - 1)],
    };
    const used = new Set<number>();
    const id = (v: unknown) => {
      const i = int(v, 1, 1e9);
      if (used.has(i)) throw new Error('two things share an id');
      used.add(i);
      return i;
    };
    const list = (v: unknown) => (Array.isArray(v) ? v.slice(0, LIMIT) : []) as unknown[][];
    for (const p of list(pieces)) {
      const kind = String(p[1]);
      const plant = PLANT.has(kind);
      if (!plant && !PIECE.has(kind)) continue;
      const most = plant ? 90 : 40;
      r.pieces.push({ id: id(p[0]), kind, band: int(p[2], 0, 2), x: num(p[3], -WW, WW), y: num(p[4], -WH, WH * 2), w: num(p[5], 1, most), h: num(p[6], 1, most), v: int(p[7], 0, 4294967295), ...(p[8] === 1 && { grown: true }) } satisfies Placed);
    }
    for (const t of list(strung)) {
      const kind = String(t[1]);
      if (!(STRUNG as readonly string[]).includes(kind)) continue;
      r.strung.push({ id: id(t[0]), kind, x0: num(t[2], 0, WW), y0: num(t[3], -99, WH), z0: int(t[4], 0, 29), x1: num(t[5], 0, WW), y1: num(t[6], -99, WH), z1: int(t[7], 0, 29), sag: num(t[8], -1, 400), v: int(t[9], 0, 4294967295) } satisfies Strung);
    }
    r.gone = (Array.isArray(gone) ? gone : []).slice(0, 4000).map((g) => int(g, -4294967295, 4294967295));
    r.next = Math.min(60000, Math.max(int(next, 1000, 60000), ...[...used].map((i) => i + 1)));
    const same = (v: number) => v;
    const mat = (v: number) => (v > 0 && v <= MATERIALS.length ? v : 0);
    const byte = (v: number) => v & 255;
    const dense = (v: number) => Math.max(-15, Math.min(15, v));
    unsqueeze(bytes, 4 + n, gridsOf(r), [mat, mat, mat, byte, byte, byte, same, same, same, ...Array.from({ length: GROW.length * 3 }, () => dense)]);
    return r;
  } catch {
    return null;
  }
}

