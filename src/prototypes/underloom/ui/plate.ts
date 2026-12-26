/**
 * Small engravings, cut from what the player was really looking at: an animal at the moment it was first read, a place at first sight,
 * the bed last slept in. Four tones of ink, two bits a texel, so a whole logbook of them weighs less than one photograph.
 */
import * as T from 'three';
import type { Entity, Game } from '../game/types';
import { hereOf, knownOf } from './known';
import { pen } from './pix';

export const PLATE = { w: 88, h: 66 },
  VIEW = { w: 112, h: 63 };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** Cut a plate out of the picture on the canvas. Only just after a frame is drawn is there anything there. */
export function engrave(from: CanvasImageSource, x: number, y: number, w: number, h: number, size = PLATE): string {
  const { w: W, h: H } = size;
  // twice as fine as needed, so that thin things survive the shrinking
  const c = Object.assign(document.createElement('canvas'), { width: W * 2, height: H * 2 }).getContext('2d', { willReadFrequently: true })!;
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  c.drawImage(from, x, y, w, h, 0, 0, W * 2, H * 2);
  const px = c.getImageData(0, 0, W * 2, H * 2).data,
    lum = new Float32Array(W * H);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      let sum = 0;
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const k = ((j * 2 + b) * W * 2 + i * 2 + a) * 4;
        sum += px[k] * 0.35 + px[k + 1] * 0.5 + px[k + 2] * 0.15;
      }
      lum[j * W + i] = Math.sqrt(sum / 4 / 255);
    }
  // dark places and light ones come out equally legible
  const sorted = [...lum].sort((a, b) => a - b),
    lo = sorted[Math.floor(sorted.length * 0.05)],
    hi = Math.max(lo + 0.08, sorted[Math.floor(sorted.length * 0.95)]);
  const at = (i: number, j: number) => lum[Math.max(0, Math.min(H - 1, j)) * W + Math.max(0, Math.min(W - 1, i))];
  const bits = new Uint8Array(Math.ceil((W * H) / 4));
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      // a burin cuts edges harder than tones
      const near = (at(i - 1, j) + at(i + 1, j) + at(i, j - 1) + at(i, j + 1)) / 4,
        v = (at(i, j) - lo) / (hi - lo) + ((at(i, j) - near) / (hi - lo)) * 1.1,
        edge = Math.min(i, W - 1 - i, j, H - 1 - j),
        t = v * 3 + (BAYER[(j % 4) * 4 + (i % 4)] + 0.5) / 16 - 0.5 + (edge < 3 ? (3 - edge) * 0.35 : 0);
      const n = j * W + i;
      bits[n >> 2] |= Math.max(0, Math.min(3, Math.round(t))) << ((n & 3) * 2);
    }
  let s = '';
  for (const b of bits) s += String.fromCharCode(b);
  return `${W}.${H}.${btoa(s)}`;
}

export const inks = {
  bone: ['#2a2118', '#6b5a43', '#a8977a', '#d6cbad'],
  night: ['#0f0c09', '#3a3228', '#7d735c', '#c9bc97'],
};
/** The ink takes a little of `tint`, as if the plate had been wiped with it. */
export function print(plate: string, tint?: number, ink = inks.bone, canvas?: HTMLCanvasElement) {
  const [w, h, data] = plate.split('.'),
    W = +w,
    H = +h,
    p = pen(W, H, canvas),
    raw = atob(data);
  const mix = (hex: string, k: number) => {
    if (tint === undefined) return hex;
    const c = parseInt(hex.slice(1), 16);
    let out = 0;
    for (const s of [16, 8, 0]) out |= Math.round(((c >> s) & 255) * (1 - k) + ((tint >> s) & 255) * k) << s;
    return '#' + out.toString(16).padStart(6, '0');
  };
  const tones = [ink[0], mix(ink[1], 0.16), mix(ink[2], 0.2), ink[3]];
  for (let tone = 0; tone < 4; tone++) {
    p.c.fillStyle = tones[tone];
    for (let n = 0; n < W * H; n++) if (((raw.charCodeAt(n >> 2) >> ((n & 3) * 2)) & 3) === tone) p.c.fillRect(n % W, (n / W) | 0, 1, 1);
  }
  return p.canvas;
}

const v = new T.Vector3();
/** The part of the canvas with this thing in it, with some room round it, or null if it isn't well enough in view. */
export function frameOf(e: Entity, camera: T.PerspectiveCamera, W: number, H: number) {
  v.copy(e.pos).y += e.height * 0.5;
  const far = v.distanceTo(camera.position);
  v.project(camera);
  if (v.z > 1 || Math.abs(v.x) > 0.95 || Math.abs(v.y) > 0.95) return null;
  const px = H / (2 * Math.tan((camera.fov * Math.PI) / 360) * far),
    h = Math.min(H * 0.98, Math.max(H * 0.12, Math.max(e.height * 1.7, e.radius * 2.6) * px)),
    w = Math.min(W, (h * PLATE.w) / PLATE.h);
  const x = Math.max(0, Math.min(W - w, (v.x * 0.5 + 0.5) * W - w / 2)),
    y = Math.max(0, Math.min(H - h, (0.5 - v.y * 0.5) * H - h / 2));
  return { x, y, w, h };
}

const small = (canvas: HTMLCanvasElement, x: number, y: number, w: number, h: number, size: typeof PLATE) =>
  createImageBitmap(canvas, x, y, w, h, { resizeWidth: size.w * 2, resizeHeight: size.h * 2, resizeQuality: 'high' });

/** Waits for the right moment to cut each plate the book has no picture for yet. `take` right after the frame is drawn. */
export function makePress(game: Game) {
  let want: { key: string; e?: Entity; wait: number; left: number }[] = [];
  /** Taken, and not yet engraved. */
  const busy = new Set<string>();
  let gone = false;
  const plates = () => (knownOf(game).plates ??= {});
  const ask = (key: string, wait: number, e?: Entity) => {
    if (busy.has(key)) return;
    want = want.filter((w) => w.key !== key);
    want.push({ key, e, wait, left: e ? 4 : 30 });
  };
  const offs = [
    game.bus.on('scan', ({ card, target }) => {
      const key = target.tags.has('creature') ? 'animal:' + target.kind : target.tags.has('npc') ? card.id : '';
      if (key && !plates()[key]) ask(key, 0, target);
    }),
    game.bus.on('sleep', () => ask('bed', 1.2)),
    game.bus.on('area', () => (want = want.filter((w) => !w.e))),
  ];
  /** Kept small on the card now, cut a little later: reading the picture back at once holds up the game until all of it is drawn, 20 ms. */
  const cut = (key: string, canvas: HTMLCanvasElement, x: number, y: number, w: number, h: number, size = PLATE) => {
    busy.add(key);
    small(canvas, x, y, w, h, size)
      .then(async (still) => {
        await new Promise((r) => setTimeout(r, 120));
        try {
          if (!gone) plates()[key] = engrave(still, 0, 0, still.width, still.height, size);
        } finally {
          still.close();
        }
      })
      .catch(() => {})
      .finally(() => busy.delete(key));
  };
  return {
    take(canvas: HTMLCanvasElement, dt: number) {
      const region = hereOf(game)?.split('.')[0];
      if (region && !plates()['place:' + region] && !busy.has('place:' + region) && !want.some((w) => w.key === 'place:' + region)) ask('place:' + region, 2.5);
      const w = want[0];
      if (!w) return;
      w.left -= dt;
      if ((w.wait -= dt) > 0) return;
      const { width: W, height: H } = canvas;
      if (w.e) {
        const f = w.e.gone ? null : frameOf(w.e, game.camera, W, H);
        if (f) cut(w.key, canvas, f.x, f.y, f.w, f.h);
        else if (w.left > 0) return;
      } else if (game.player.hp > 0) {
        const wide = Math.min(W, (H * VIEW.w) / VIEW.h),
          tall = (wide * VIEW.h) / VIEW.w;
        cut(w.key, canvas, (W - wide) / 2, (H - tall) / 2, wide, tall, VIEW);
      }
      want.shift();
    },
    /** Shrinks a picture and stretches one, and throws them away, behind the loading screen: a browser builds what it needs for each the first time, 60 ms. */
    warm(canvas: HTMLCanvasElement) {
      for (const [w, h] of [[canvas.width, canvas.height], [PLATE.w, PLATE.h]])
        small(canvas, 0, 0, w, h, PLATE)
          .then((still) => still.close())
          .catch(() => {});
    },
    dispose() {
      gone = true;
      offs.forEach((f) => f());
    },
  };
}
