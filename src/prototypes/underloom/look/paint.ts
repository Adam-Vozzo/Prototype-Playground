/**
 * Every texture in the scenery, painted on canvases at load. No image files.
 * Ringwyrm rules (docs/underloom/research-art.md): low saturation, visible texels up close,
 * grime painted in, no filters. Textures are near-neutral so the Mason's tint gives the hue.
 */
import * as T from 'three';

export function random(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    const t = Math.imul(s ^ (s >>> 13), 3266489917) >>> 0;
    return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
  };
}
export type Ink = CanvasRenderingContext2D;
export function sheet(w: number, h: number, draw: (c: Ink, r: () => number) => void, seed = 7) {
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  draw(el.getContext('2d', { willReadFrequently: true })!, random(seed));
  const t = new T.CanvasTexture(el);
  t.colorSpace = T.SRGBColorSpace;
  t.magFilter = T.NearestFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
/** Tileable value noise. */
export function field(u: number, v: number, sx: number, sy: number, seed = 0) {
  const x = u * sx,
    y = v * sy,
    i = Math.floor(x),
    j = Math.floor(y);
  const at = (a: number, b: number) => {
    let h = Math.imul(((a % sx) + sx) % sx, 374761393) ^ Math.imul(((b % sy) + sy) % sy, 668265263) ^ Math.imul(seed + 11, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const f = x - i,
    g = y - j,
    s = f * f * (3 - 2 * f),
    t = g * g * (3 - 2 * g);
  return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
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
const grey = (v: number, warm = 0) => `rgb(${(v + warm) | 0},${v | 0},${(v - warm) | 0})`;

const recipes: Record<string, () => T.CanvasTexture> = {
  /** Coursed blocks. */
  stone: () =>
    sheet(128, 128, (c, r) => {
      c.fillStyle = grey(96, 4);
      c.fillRect(0, 0, 128, 128);
      for (let j = 0; j < 8; j++) {
        let x = -r() * 20;
        while (x < 128) {
          const w = 18 + r() * 22,
            v = 158 + r() * 46;
          for (const o of [0, 128]) {
            c.fillStyle = grey(v, 6);
            c.fillRect((x + o) | 0, j * 16 + 1, (w - 1) | 0, 14);
            c.fillStyle = grey(v + 22, 8);
            c.fillRect((x + o) | 0, j * 16 + 1, (w - 1) | 0, 1);
            c.fillStyle = grey(v - 42, 4);
            c.fillRect((x + o) | 0, j * 16 + 14, (w - 1) | 0, 1);
          }
          x += w;
        }
      }
      weather(c, 64, 5);
    }),
  /** Poured concrete with shutter lines and drips: the Straftat megastructure. */
  concrete: () =>
    sheet(128, 128, (c, r) => {
      c.fillStyle = grey(186, 5);
      c.fillRect(0, 0, 128, 128);
      c.fillStyle = grey(140, 5);
      for (const y of [0, 64]) c.fillRect(0, y, 128, 1);
      for (const x of [0, 64]) c.fillRect(x, 0, 1, 128);
      c.fillStyle = grey(92, 4);
      for (const x of [8, 56, 72, 120]) for (const y of [8, 56, 72, 120]) c.fillRect(x, y, 2, 2);
      for (let i = 0; i < 26; i++) {
        c.fillStyle = r() < 0.6 ? 'rgba(60,54,44,.16)' : 'rgba(255,250,230,.1)';
        c.fillRect((r() * 128) | 0, (r() < 0.5 ? 0 : 64) + 1, 1 + ((r() * 3) | 0), 8 + r() * 50);
      }
      weather(c, 50, 21, true);
    }),
  plaster: () =>
    sheet(128, 128, (c, r) => {
      c.fillStyle = grey(206, 9);
      c.fillRect(0, 0, 128, 128);
      weather(c, 58, 9);
      for (let i = 0; i < 6; i++) {
        let x = r() * 128,
          y = r() * 90;
        c.fillStyle = 'rgba(70,54,44,.5)';
        for (let k = 0; k < 22; k++) {
          c.fillRect(x | 0, y | 0, 1, 1);
          x += r() * 3 - 1.5;
          y += r() * 2;
        }
      }
    }),
  plank: () =>
    sheet(128, 128, (c, r) => {
      for (let i = 0; i < 8; i++) {
        const v = 142 + r() * 48;
        c.fillStyle = grey(v, 12);
        c.fillRect(i * 16, 0, 16, 128);
        c.fillStyle = grey(66, 8);
        c.fillRect(i * 16, 0, 1, 128);
        c.fillRect(i * 16, (r() * 128) | 0, 16, 1);
        for (let k = 0; k < 24; k++) {
          c.fillStyle = r() < 0.6 ? 'rgba(52,34,26,.3)' : 'rgba(255,232,200,.18)';
          c.fillRect(i * 16 + 1 + ((r() * 14) | 0), (r() * 128) | 0, 1, 4 + r() * 26);
        }
      }
      weather(c, 40, 13, true);
    }),
  rust: () =>
    sheet(128, 128, (c, r) => {
      c.fillStyle = grey(150, 10);
      c.fillRect(0, 0, 128, 128);
      weather(c, 96, 31);
      c.fillStyle = grey(70, 10);
      for (const y of [0, 32, 64, 96]) c.fillRect(0, y, 128, 1);
      for (const x of [0, 64]) c.fillRect(x, 0, 1, 128);
      for (let y = 4; y < 128; y += 32)
        for (let x = 4; x < 128; x += 12) {
          c.fillStyle = grey(196, 12);
          c.fillRect(x, y, 2, 2);
          c.fillStyle = 'rgba(60,24,12,.35)';
          c.fillRect(x, y + 2, 1 + ((r() * 2) | 0), 5 + r() * 14);
        }
    }),
  /** Copper gone green, over dark. */
  verdigris: () =>
    sheet(64, 64, (c) => {
      c.fillStyle = '#9fb3a6';
      c.fillRect(0, 0, 64, 64);
      weather(c, 110, 47);
    }),
  brass: () =>
    sheet(64, 64, (c) => {
      c.fillStyle = '#cbb27e';
      c.fillRect(0, 0, 64, 64);
      weather(c, 90, 53);
    }),
  /** Woven cloth: warp and weft you can count. */
  cloth: () =>
    sheet(64, 64, (c, r) => {
      for (let y = 0; y < 64; y += 2)
        for (let x = 0; x < 64; x += 2) {
          const v = ((x + y) / 2) % 2 ? 196 : 166;
          c.fillStyle = grey(v + r() * 22, 5);
          c.fillRect(x, y, 2, 2);
        }
      weather(c, 46, 61);
    }),
  cork: () =>
    sheet(64, 64, (c, r) => {
      c.fillStyle = grey(168, 24);
      c.fillRect(0, 0, 64, 64);
      for (let i = 0; i < 260; i++) {
        c.fillStyle = r() < 0.6 ? 'rgba(74,44,26,.45)' : 'rgba(255,226,180,.35)';
        c.fillRect((r() * 64) | 0, (r() * 64) | 0, 1 + ((r() * 3) | 0), 1 + ((r() * 2) | 0));
      }
    }),
  tile: () =>
    sheet(64, 64, (c, r) => {
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++) {
          c.fillStyle = grey((i + j) % 2 ? 186 : 132 + r() * 14, 7);
          c.fillRect(i * 16, j * 16, 16, 16);
          c.fillStyle = grey(80, 4);
          c.fillRect(i * 16, j * 16, 16, 1);
          c.fillRect(i * 16, j * 16, 1, 16);
        }
      weather(c, 52, 71);
    }),
  shingle: () =>
    sheet(64, 64, (c, r) => {
      c.fillStyle = grey(60, 6);
      c.fillRect(0, 0, 64, 64);
      for (let j = 0; j < 8; j++)
        for (let i = -1; i < 8; i++) {
          c.fillStyle = grey(130 + r() * 50, 8);
          c.fillRect(i * 8 + (j % 2) * 4, j * 8, 7, 7);
        }
      weather(c, 40, 77);
    }),
  earth: () =>
    sheet(128, 128, (c, r) => {
      c.fillStyle = grey(150, 9);
      c.fillRect(0, 0, 128, 128);
      weather(c, 90, 83);
      for (let i = 0; i < 300; i++) {
        c.fillStyle = r() < 0.5 ? 'rgba(48,40,30,.35)' : 'rgba(255,246,220,.18)';
        c.fillRect((r() * 128) | 0, (r() * 128) | 0, 1 + r() * 3, 1 + r() * 2);
      }
    }),
  /** Metal lattice, cut out. */
  grate: () =>
    sheet(32, 32, (c) => {
      c.clearRect(0, 0, 32, 32);
      c.fillStyle = grey(150, 8);
      for (let i = 0; i < 32; i += 8) {
        c.fillRect(i, 0, 2, 32);
        c.fillRect(0, i, 32, 2);
      }
      c.fillStyle = grey(200, 8);
      for (let i = 0; i < 32; i += 8) c.fillRect(0, i, 32, 1);
    }),
  /** Hanging threads, cut out. */
  threads: () =>
    sheet(64, 128, (c, r) => {
      c.clearRect(0, 0, 64, 128);
      for (let x = 1; x < 64; x += 2 + ((r() * 4) | 0)) {
        c.fillStyle = grey(170 + r() * 60, 8);
        c.fillRect(x, 0, 1, 60 + r() * 68);
      }
    }),
  grass: () =>
    sheet(64, 64, (c, r) => {
      c.clearRect(0, 0, 64, 64);
      for (let i = 0; i < 70; i++) {
        let x = 4 + r() * 56,
          y = 63;
        const lean = (r() - 0.5) * 0.7,
          h = 18 + r() * 42;
        for (let k = 0; k < h; k++) {
          c.fillStyle = grey(90 + (k / h) * 120, 4);
          c.fillRect(x | 0, y | 0, k < h * 0.5 ? 2 : 1, 1);
          y--;
          x += lean * (k / h);
        }
      }
    }),
  /** A soft round glow is the one texture allowed to be smooth. */
  plain: () =>
    sheet(4, 4, (c) => {
      c.fillStyle = '#fff';
      c.fillRect(0, 0, 4, 4);
    }),
};
const cache = new Map<string, T.CanvasTexture>();
export type TextureName = keyof typeof recipes | (string & {});
export function texture(name: TextureName): T.CanvasTexture {
  let t = cache.get(name);
  if (!t) {
    const make = recipes[name];
    if (!make) console.warn('underloom: no texture called', name);
    t = (make ?? recipes.plain)();
    cache.set(name, t);
  }
  return t;
}
/** Add a texture from an area file: `recipe('shopsign', () => sheet(...))`. */
export function recipe(name: string, make: () => T.CanvasTexture) {
  recipes[name] = make;
}
export const cutouts = new Set<string>(['grate', 'threads', 'grass']);
export function disposeTextures() {
  cache.forEach((t) => t.dispose());
  cache.clear();
}
