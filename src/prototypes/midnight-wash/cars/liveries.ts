import * as THREE from 'three';
import brushUrl from '../assets/livery-brush.woff2?url';
import boldUrl from '../assets/livery-bold.woff2?url';
import type { Rgb } from '../core/types';
import type { CarInfo } from './load';
import { ART } from './livery-art';
import { BOLD, BRUSH, Pen } from './pen';

/**
 * Graphics over a car's paint. Each is drawn once, in metres, for the very car that wears it, onto one sheet with five pieces: left side, right side, from above, tail, nose.
 * The cel shader (ART in paint/materials.ts) lays each bit of bodywork on the piece it faces most. Nothing is drawn again while driving, and cars without graphics pay nothing.
 */
export interface Fit {
  /** z of the nose, the tail, the front and rear axles, the foot of the windscreen, both ends of the roof, the foot of the back window. */ nose: number; end: number; zf: number; zr: number; screen: number; roof0: number; roof1: number; deck: number;
  /** Half the width; how high the roof, the bottom of the side windows and the bottom of the doors are; radius of the wheel arches. */ w: number; h: number; belt: number; sill: number; r: number; /** How high the tail's own paint goes. It stands in for `belt` in a design's `tail`. */ rear: number;
  /** The tail lamps: how near the middle and how far out they reach, bottom and top. */ lampIn: number; lampOut: number; lampLow: number; lampTop: number;
  /** The headlamp's middle. */ head: readonly number[]; /** A tall body with no bonnet or boot. */ van: boolean;
  /** Its paint, and whether that's a dark one. */ paint: string; dark: boolean;
}

/** Where everything is on a body, read off the body itself, so a new car needs no measuring. */
function measure(i: CarInfo, solid: THREE.BufferGeometry, glass: THREE.BufferGeometry, paint: Rgb): Fit {
  const P = solid.getAttribute('position').array, T = solid.getAttribute('aTint').array, N = solid.getAttribute('normal').array, h = i.size[1];
  let nose = 9, end = -9, roof0 = 9, roof1 = -9, top = 0, rear = 0, lampIn = 9, lampOut = 0, lampLow = 9, lampTop = 0, screen = 9, deck = -9, belt = 9;
  for (let v = 0, n = P.length / 3; v < n; v++) {
    const x = Math.abs(P[v * 3]!), y = P[v * 3 + 1]!, z = P[v * 3 + 2]!, part = T[v * 4 + 3]!;
    if (part === 0) { if (z < nose) nose = z; if (z > end) end = z; }
    else if (part === 4 && z > 0.5) { if (x < lampIn) lampIn = x; if (x > lampOut) lampOut = x; if (y < lampLow) lampLow = y; if (y > lampTop) lampTop = y; }
  }
  const G = glass.getAttribute('position').array, M = glass.getAttribute('normal').array;
  for (let v = 0, n = G.length / 3; v < n; v++) { const y = G[v * 3 + 1]!, z = G[v * 3 + 2]!; if (z < screen) screen = z; if (z > deck) deck = z; if (Math.abs(M[v * 4]!) > 75 && y < belt) belt = y; }
  // An open car has only a windscreen.
  if (screen > 8) screen = i.axles[0] + 0.5; if (deck < screen + 1) deck = Math.min(screen + 1.6, i.axles[1]); if (belt > 8 || belt < 0.5) belt = h * 0.7;
  // The roof is the highest paint over the front seats and what's level with it, this side of the back window: not a tall wing. The tail is as high as what faces backwards at the very end, whatever stands in front of it: a pickup's is its tailgate.
  const van = h > 1.6 && screen - nose < 0.7, seats = (screen + deck) / 2, last = van ? deck + 0.1 : deck - 0.2;
  for (const go of [0, 1]) for (let v = 0, n = P.length / 3; v < n; v++) {
    if (T[v * 4 + 3] !== 0) continue; const x = Math.abs(P[v * 3]!), y = P[v * 3 + 1]!, z = P[v * 3 + 2]!;
    if (!go) { if (x < 0.4 && z > screen && z < seats + 0.2 && y > top) top = y; if (x < 0.5 && z > end - 0.3 && N[v * 4 + 2]! > 70 && y > rear && y < belt + 0.1) rear = y; }
    else if (x < 0.4 && y > top - 0.14 && N[v * 4 + 1]! > 90 && z > screen && z < last) { if (z < roof0) roof0 = z; if (z > roof1) roof1 = z; }
  }
  if (rear) rear = Math.min(belt, Math.max(rear, lampTop + 0.04)); else rear = belt;
  // A truck's bed: its sides are no higher than its tailgate, and that's what there is to paint.
  if (end - deck > 1.2) belt = rear;
  if (roof1 - roof0 < 0.3) { roof0 = seats - 0.3; roof1 = roof0 + 0.6; } if (lampLow > 8) { lampLow = i.tail[1]! - 0.06; lampTop = i.tail[1]! + 0.06; }
  const light = paint.map((v) => Math.pow(Math.max(0, v), 1 / 2.2));
  return { nose, end, zf: i.axles[0], zr: i.axles[1], screen, roof0, roof1, deck, w: i.size[0] / 2, h, belt, rear, sill: 0.2, r: i.tyre + 0.05, lampIn: lampIn > 8 ? 0.4 : lampIn, lampOut: lampOut || 0.7, lampLow, lampTop, head: i.head, van,
    paint: `rgb(${light.map((v) => Math.round(Math.min(1, v) * 255)).join()})`, dark: light[0]! * 0.3 + light[1]! * 0.55 + light[2]! * 0.15 < 0.4 };
}

const WIDE = 1024, EDGE = 0.05;
const loaded = (name: string): boolean => [...document.fonts].some((f) => f.family.replace(/"/g, '') === name && f.status === 'loaded');
let fetching: Promise<unknown> | null = null;
/** The two typefaces the lettering is in. Asked for by the first car that wears any. */
const lettering = (): Promise<unknown> => (fetching ??= Promise.all(([[BRUSH, brushUrl], [BOLD, boldUrl]] as const).map(async ([name, url]) => { const f = new FontFace(name, `url("${url}")`); await f.load(); document.fonts.add(f); })).catch(() => { fetching = null; }));
/** Waits for the lettering, for a picture that is taken once (dev/portraits.ts). */
export const liveriesReady = lettering;

export class Livery {
  private canvas = document.createElement('canvas'); private map: THREE.CanvasTexture; private at: { k: number; x: number; y: number; w: number; h: number }[]; private fit: Fit; private gone = false;
  readonly uniforms: Record<string, THREE.IUniform>;
  constructor(private id: string, i: CarInfo, solid: THREE.BufferGeometry, glass: THREE.BufferGeometry, paint: Rgb) {
    const f = this.fit = measure(i, solid, glass, paint), long = f.end - f.nose + EDGE * 2, tall = f.h + EDGE * 2, wide = f.w * 2 + 0.16, k = WIDE / long, t = Math.min(360, k * 1.55), n = Math.min(t, WIDE / wide - t - 1);
    // Left, right, above, tail, nose. The tail is what you look at all night, so it gets the most dots for its size.
    const sideH = Math.ceil(tall * k), topH = Math.ceil(wide * k), tailW = Math.ceil(wide * t);
    this.at = [{ k, x: 0, y: 0, w: WIDE, h: sideH }, { k, x: 0, y: sideH, w: WIDE, h: sideH }, { k, x: 0, y: sideH * 2, w: WIDE, h: topH }, { k: t, x: 0, y: sideH * 2 + topH, w: tailW, h: Math.ceil(tall * t) }, { k: n, x: tailW, y: sideH * 2 + topH, w: WIDE - tailW, h: Math.ceil(tall * n) }];
    const H = sideH * 2 + topH + this.at[3]!.h; this.canvas.width = WIDE; this.canvas.height = H;
    // Thinned colours are kept as they come, and made light again in the shader: mixed any other way, every edge gets a dark line.
    this.map = new THREE.CanvasTexture(this.canvas); this.map.flipY = false; this.map.premultiplyAlpha = true; this.map.colorSpace = THREE.NoColorSpace; this.map.anisotropy = 4;
    const U = (r: number, a: number, b: number): THREE.Vector4 => { const q = this.at[r]!; return new THREE.Vector4(q.k / WIDE, q.k / H, (q.x + a * q.k) / WIDE, (q.y + b * q.k) / H); }, up = f.h + EDGE;
    this.uniforms = { uArt: { value: this.map }, uArtAt: { value: [U(0, EDGE - f.nose, up), U(1, f.end + EDGE, up), U(2, EDGE - f.nose, wide / 2), U(3, wide / 2, up), U(4, wide / 2, up)] }, uArtMore: { value: new THREE.Vector3(f.end - 0.42, ART[id]?.glow ?? 0, ART[id]?.lamps ? 0.985 : 0) } };
    this.draw();
    if (!loaded(BRUSH) || !loaded(BOLD)) void lettering().then(() => { if (!this.gone) this.draw(); });
  }
  private draw(): void {
    const c = this.canvas.getContext('2d')!, f = this.fit, art = ART[this.id]; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.canvas.width, this.canvas.height); if (!art) { console.warn('no such livery', this.id); return; }
    this.at.forEach((q, r) => {
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(q.x + 2, q.y + 2, q.w - 4, q.h - 4); c.clip(); const k = q.k, up = q.y + (f.h + EDGE) * k;
      // Sides are drawn as the left one: nose to the left, x is z, y is up. The right one is its mirror image, and Pen.text turns the words back.
      if (r === 0) c.setTransform(k, 0, 0, -k, q.x + (EDGE - f.nose) * k, up); else if (r === 1) c.setTransform(-k, 0, 0, -k, q.x + (f.end + EDGE) * k, up);
      // From above: as you'd see it from behind the car. x is right, y is towards the nose, so y = -z.
      else if (r === 2) c.setTransform(0, k, -k, 0, q.x + (EDGE - f.nose) * k, q.y + q.h / 2);
      else c.setTransform(k, 0, 0, -k, q.x + (r === 3 ? q.w : (f.w * 2 + 0.16) * k) / 2, up);
      const p = new Pen(c, this.id, r, r === 1); (r < 2 ? art.side : r === 2 ? art.top : r === 3 ? art.tail : art.nose)?.(p, r === 3 ? { ...f, belt: f.rear } : f); c.restore();
    });
    this.map.needsUpdate = true;
  }
  /** For looking at the sheet itself. */ get sheet(): HTMLCanvasElement { return this.canvas; }
  dispose(): void { this.gone = true; this.map.dispose(); this.canvas.width = this.canvas.height = 0; }
}
