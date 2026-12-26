/**
 * Every texture in the scenery, painted in code at load. No image files.
 *
 * Ringwyrm rules (docs/underloom/research-art.md): low saturation, visible texels up close, grime painted in, no
 * filters. Sheets are near-neutral so the Mason's tint gives the hue, and about 45 texels to the metre when laid at the
 * size in `metres`. The painting itself is in look/recipes/, on the easel in look/easel.ts.
 *
 * For signs, posters and other one-offs an area can still draw on a canvas: `recipe('shopsign', () => sheet(...))`.
 */
import * as T from 'three';
import { blind } from '../game/blind';
import { field, random } from './noise';
import { texels } from './pigments';
import * as cut from './recipes/cut';
import * as fitted from './recipes/fitted';
import * as matter from './recipes/matter';
import * as walls from './recipes/walls';
import { regional } from './recipes/regions';

export { field, random };
export type Ink = CanvasRenderingContext2D;
/** Draw a texture by hand on a canvas. */
export function sheet(w: number, h: number, draw: (c: Ink, r: () => number) => void, seed = 7) {
  // In the worker there is no page to make a canvas with.
  const el = typeof document === 'undefined' ? (new OffscreenCanvas(w, h) as unknown as HTMLCanvasElement) : document.createElement('canvas');
  el.width = blind ? 1 : w;
  el.height = blind ? 1 : h;
  if (!blind) draw(el.getContext('2d', { willReadFrequently: true })!, random(seed));
  const t = new T.CanvasTexture(el);
  t.colorSpace = T.SRGBColorSpace;
  t.magFilter = T.NearestFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
/** Blotches, stains and speckle over whatever is drawn. */
export function weather(c: Ink, amount: number, seed: number, streak = false) {
  const { width: w, height: h } = c.canvas,
    p = c.getImageData(0, 0, w, h),
    r = random(seed + 3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h;
      let k = field(u, v, 4, streak ? 2 : 4, seed) * 0.5 + field(u, v, streak ? 24 : 11, streak ? 3 : 10, seed + 1) * 0.32;
      k += r() * 0.18 - 0.5;
      const i = (y * w + x) * 4;
      p.data[i] += k * amount;
      p.data[i + 1] += k * amount * 0.97;
      p.data[i + 2] += k * amount * 0.88;
    }
  c.putImageData(p, 0, 0);
}

function plain() {
  const t = new T.DataTexture(new Uint8Array(4).fill(255), 1, 1);
  t.needsUpdate = true;
  return t;
}
const recipes: Record<string, () => T.Texture> = { plain, ...walls, ...matter, ...cut, ...fitted };
for (const [name, [, paint]] of Object.entries(regional)) recipes[name] = paint;
/** The size a sheet was painted for, metres per tile. Anything not listed is 3. Fitted sheets take corner UVs instead. */
export const metres: Record<string, number> = {
  brick: 2,
  slab: 4,
  concrete: 6,
  screed: 6,
  plaster: 4,
  timbered: 4,
  earth: 4,
  felt: 2,
  verdigris: 2,
  brass: 1.5,
  bone: 2,
  cork: 1.5,
  cloth: 1.5,
  awning: 2,
  quilt: 2,
  rope: 0.5,
  ruler: 1,
  grate: 1,
  lace: 2,
  net: 1.5,
};
for (const [name, [size]] of Object.entries(regional)) if (size) metres[name] = size;
/** What it is laid at: finer than it was painted, for a hero of 1.08 m. Boards and bricks are what one measures a room by. */
export const laid = (tex = '') => (metres[tex] ?? 3) * 0.8;
/** Sheets with holes in: drawn from both sides, and nothing to stand on unless the coat says so. */
export const cutouts = new Set<string>(['grate', 'lace', 'threads', 'fringe', 'net', 'web', 'grass', 'reed', 'leaf', 'stain', 'glasspane']);
for (const [name, [, , holes]] of Object.entries(regional)) if (holes) cutouts.add(name);

const cache = new Map<string, T.Texture>();
export type TextureName =
  | keyof typeof walls
  | keyof typeof matter
  | keyof typeof cut
  | keyof typeof fitted
  | 'plain'
  | (string & {});
export function texture(name: TextureName): T.Texture {
  let t = cache.get(name);
  if (!t) {
    const make = recipes[name];
    if (!make) console.warn('underloom: no texture called', name);
    t = (blind ? plain : (make ?? plain))();
    cache.set(name, t);
  }
  return t;
}
/** A finished sheet as plain numbers, bottom row first: how the worker hands one over. */
export interface Paint {
  name: string;
  w: number;
  h: number;
  data: Uint8Array;
}
export function pixels(name: string): Paint {
  const t = texture(name);
  // Painted once and given away, not kept.
  cache.delete(name);
  if (t instanceof T.DataTexture) {
    const { data, width, height } = t.image as { data: Uint8Array; width: number; height: number };
    return { name, w: width, h: height, data };
  }
  const el = t.image as OffscreenCanvas,
    { width: w, height: h } = el,
    from = (el.getContext('2d') as OffscreenCanvasRenderingContext2D).getImageData(0, 0, w, h).data,
    data = new Uint8Array(from.length);
  for (let y = 0; y < h; y++) data.set(from.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4);
  return { name, w, h, data };
}
/** Take over a sheet painted elsewhere. Returns it if it is new here, so that it can be sent to the card in a quiet moment. */
export function adopt(p: Paint): T.Texture | null {
  if (cache.has(p.name)) return null;
  const t = p.w === 1 ? plain() : texels(p.data, p.w, p.h, false);
  cache.set(p.name, t);
  return t;
}
export const painted = () => [...cache.keys()];
/** Add a texture from an area file: `recipe('shopsign', () => sheet(...))`. */
export function recipe(name: string, make: () => T.Texture) {
  recipes[name] = make;
}
/** Can it be painted here? Some areas bring recipes of their own, which only the page has loaded. */
export const known = (name: string) => name in recipes;
export const textureNames = () => Object.keys(recipes);
export function disposeTextures() {
  cache.forEach((t) => t.dispose());
  cache.clear();
}
