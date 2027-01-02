import * as THREE from 'three';
import SHEETS from './art/sheets.json';

/**
 * Graphics over a car's paint. Each is painted ahead of time, for the very car that wears it, on one sheet with five pieces: left side, right side, from above, tail, nose (dev/art/, by scripts/midnight-wash/liveries.mjs).
 * Here one is only fetched and hung up. The cel shader (ART in paint/materials.ts) lays each bit of bodywork on the piece it faces most. Cars without graphics pay nothing.
 */
export interface Sheet { /** For each piece, how its metres become a place on the sheet, x × [0] + [2], y × [1] + [3]. */ at: number[][]; /** Behind this z the black plastic is painted too. */ back: number; /** How much of its colour shines by itself. */ glow?: number; /** Only its very brightest colours do: little lamps, neon. */ lamps?: boolean }
const sheets = SHEETS as Record<string, Sheet>, files = import.meta.glob<string>('./art/*.webp', { query: '?url', import: 'default', eager: true });

/** The last few pictures, unpacked: yours, a rival's, the next ones'. They're big, so no more than that. Each is cut in strips, since sending one whole takes longer than a frame has. */
const KEEP = 4, STRIPS = 6, here = new Map<string, ImageBitmap[]>(), coming = new Map<string, Promise<boolean>>();
const nameOf = (car: string, livery: string): string => `${car}-${livery}`;
async function unpack(url: string): Promise<ImageBitmap[]> {
  const r = await fetch(url, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(`graphics: ${r.status}`);
  const how = { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' } as const, all = await createImageBitmap(await r.blob(), how), h = Math.ceil(all.height / STRIPS), out: ImageBitmap[] = [];
  for (let y = 0; y < all.height; y += h) out.push(await createImageBitmap(all, 0, y, all.width, Math.min(h, all.height - y), how)); all.close(); return out;
}
export const artHere = (car: string, livery?: string): boolean => !livery || here.has(nameOf(car, livery)) || !sheets[nameOf(car, livery)];
/** Gets a picture ready to hang. False if it couldn't be had: it can be asked for again. */
export function fetchArt(car: string, livery?: string): Promise<boolean> {
  if (!livery || artHere(car, livery)) return Promise.resolve(true); const q = nameOf(car, livery), url = files[`./art/${q}.webp`]; if (!url) return Promise.resolve(false); let p = coming.get(q);
  if (!p) { p = unpack(url).then((b) => { here.set(q, b); for (const k of here.keys()) { if (here.size <= KEEP) break; here.delete(k); } return true; }, () => false).finally(() => coming.delete(q)); coming.set(q, p); } return p;
}

/** A sheet with nothing on it. */
const BLANK = new THREE.DataTexture(new Uint8Array(4), 1, 1);
/** What the shader wants to know. */
const wants = (art: THREE.IUniform<THREE.Texture>, s?: Sheet): Record<string, THREE.IUniform> => ({ uArt: art, uArtAt: { value: Array.from({ length: 5 }, (_, i) => new THREE.Vector4(...(s?.at[i] ?? []) as [])) }, uArtMore: { value: new THREE.Vector3(s?.back ?? 9, s?.glow ?? 0, s?.lamps ? 0.985 : 0) } });
/** Nothing to look at: it only gets a shader made that no car has needed yet, so that a rival doesn't have to wait for it at speed (Painter.warm meets it with everything else). `m` is made ready and thrown away by whoever holds it. */
export function artSample(m: THREE.ShaderMaterial, art: boolean): THREE.Mesh { if (art) { m.defines.ART = 1; Object.assign(m.uniforms, wants({ value: BLANK })); } const q = new THREE.Mesh(new THREE.PlaneGeometry(0, 0), m); q.visible = false; return q; }

/** Pictures that are here but not on the graphics card yet. */
const waiting = new Set<Livery>();
/** Before each picture: sends them, whole, or a strip a frame for a car nobody can see yet. */
export function sendArt(r: THREE.WebGLRenderer): void { let one = false; for (const l of waiting) if (!l.slowly || !one) { one ||= l.slowly; l.send(r); } }

/** One car's graphics. If its picture isn't here yet, the car's in its plain colour until it is. */
export class Livery {
  private gone = false; private wait = 0; private art: THREE.IUniform<THREE.Texture> = { value: BLANK }; readonly uniforms: Record<string, THREE.IUniform>;
  constructor(car: string, livery: string) {
    const q = nameOf(car, livery), now = (): void => { const b = here.get(q); if (!b) return; here.delete(q); here.set(q, b); this.hang(b); };
    this.uniforms = wants(this.art, sheets[q]); if (!sheets[q]) { console.warn('no such graphics', q); return; } const ask = (left: number): void => { void fetchArt(car, livery).then((ok) => { if (this.gone) return; if (ok) now(); else if (left) this.wait = window.setTimeout(ask, 4000, left - 1); }); }; if (here.has(q)) now(); else ask(3);
  }
  /** Thinned colours are kept as they come, and made light again in the shader: mixed any other way, every edge gets a dark line. */
  private hang(b: ImageBitmap[]): void {
    const t = (this.sheet = new THREE.Texture({ width: b[0]!.width, height: b.reduce((h, q) => h + q.height, 0) } as HTMLImageElement)); t.source.dataReady = false; // room for it; what goes there comes strip by strip
    t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; this.strips = [...b]; this.y = 0; waiting.add(this);
  }
  private sheet: THREE.Texture | null = null; private strips: ImageBitmap[] = []; private y = 0;
  /** Nobody's looking: take your time over it. */
  slowly = false;
  send(r: THREE.WebGLRenderer): void {
    const t = this.sheet; if (!t) return;
    do { const b = this.strips.shift(); if (!b) break; if (!this.y) r.initTexture(t); t.mipmapsAutoUpdate = !this.strips.length; r.copyTextureToTexture(new THREE.Texture(b), t, null, AT.set(0, this.y)); this.y += b.height; } while (!this.slowly);
    if (!this.strips.length) { waiting.delete(this); this.art.value = t; }
  }
  get sent(): boolean { return !waiting.has(this); }
  dispose(): void { this.gone = true; clearTimeout(this.wait); waiting.delete(this); this.sheet?.dispose(); }
}
const AT = new THREE.Vector2();
