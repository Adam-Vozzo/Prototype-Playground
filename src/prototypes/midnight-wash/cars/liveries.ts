import * as THREE from 'three';
import type { Rgb } from '../core/types';
import type { CarInfo } from './load';
import { ART } from './livery-art';
import { layOut, lettered, lettering, paintSheet, WIDE, type Fit } from './sheet';

/**
 * Graphics over a car's paint. Each is drawn once, in metres, for the very car that wears it, onto one sheet with five pieces: left side, right side, from above, tail, nose. Then it's left to run and dry (soak.ts).
 * It can be painted here and now, or by a worker while you drive, for a car that turns up in the middle of it: then it arrives in its plain colour and its graphics follow.
 * The cel shader (ART in paint/materials.ts) lays each bit of bodywork on the piece it faces most. Nothing is drawn again while driving, and cars without graphics pay nothing.
 */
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
  // The shoulders: the highest paint that still faces sideways.
  let hood0 = 0, hood1 = 0, boot = 0, roofW = 0;
  for (let v = 0, n = P.length / 3; v < n; v++) {
    if (T[v * 4 + 3] !== 0) continue; const x = Math.abs(P[v * 3]!), y = P[v * 3 + 1]!, z = P[v * 3 + 2]!, nx = Math.abs(N[v * 4]!), ny = N[v * 4 + 1]!; if (y > top - 0.12 && ny > 80 && z > roof0 && z < roof1 && x > roofW) roofW = x;
    if (x < i.size[0] * 0.33 || nx < Math.abs(ny) || y > belt + 0.08) continue; if (z < i.axles[0] - 0.1) hood0 = Math.max(hood0, y); else if (z < screen + 0.1) hood1 = Math.max(hood1, y); else if (z > i.axles[1] && z < end - 0.05) boot = Math.max(boot, y);
  }
  hood1 ||= belt; hood0 ||= hood1; boot ||= rear; roofW ||= i.size[0] * 0.33;
  const light = paint.map((v) => Math.pow(Math.max(0, v), 1 / 2.2));
  return { nose, end, zf: i.axles[0], zr: i.axles[1], screen, roof0, roof1, deck, w: i.size[0] / 2, h, belt, rear, sill: 0.2, r: i.tyre + 0.05, lampIn: lampIn > 8 ? 0.4 : lampIn, lampOut: lampOut || 0.7, lampLow, lampTop, hood0, hood1, boot, roofW, head: i.head, van,
    paint: `rgb(${light.map((v) => Math.round(Math.min(1, v) * 255)).join()})`, dark: light[0]! * 0.3 + light[1]! * 0.55 + light[2]! * 0.15 < 0.4 };
}

/** Waits for the lettering, for a picture that is taken once (dev/portraits.ts). */
export const liveriesReady = lettering;
/** A sheet with nothing on it. */
const BLANK = new THREE.DataTexture(new Uint8Array(4), 1, 1);

/** What the shader wants to know, before there's anything to show. */
const nothing = (art: THREE.IUniform<THREE.Texture>, glow = 0, lamps = false): Record<string, THREE.IUniform> => ({ uArt: art, uArtAt: { value: Array.from({ length: 5 }, () => new THREE.Vector4()) }, uArtMore: { value: new THREE.Vector3(9, glow, lamps ? 0.985 : 0) } });
/** Nothing to look at: it only keeps the shader for cars in graphics at hand, so that a rival doesn't have to wait for it at speed (Painter.warm meets it with everything else). `m` is made ready and thrown away by whoever holds it. */
export function artSample(m: THREE.ShaderMaterial): THREE.Mesh { m.defines.ART = 1; Object.assign(m.uniforms, nothing({ value: BLANK })); const q = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('normal', new THREE.Int8BufferAttribute(4, 4, true)), m); /* whether there are normals is part of which shader it is */ q.visible = false; return q; }

export class Livery {
  private canvas: HTMLCanvasElement | null = null; private map: THREE.Texture | null = null; private hand: Worker | null = null; private gone = false; private wait = 0; private art: THREE.IUniform<THREE.Texture> = { value: BLANK };
  readonly uniforms: Record<string, THREE.IUniform>; /** The car's measurements, for looking at a sheet by itself. */ fit: Fit | null = null;
  /** `later`: don't hold anything up for it. Even the measuring waits, for a frame that hasn't a whole car to build. */
  constructor(id: string, i: CarInfo, solid: THREE.BufferGeometry, glass: THREE.BufferGeometry, paint: Rgb, later = false) {
    this.uniforms = nothing(this.art, ART[id]?.glow, ART[id]?.lamps); const begin = (): void => this.begin(id, i, solid, glass, paint, later); if (later) this.wait = window.setTimeout(begin, 120); else begin();
  }
  private begin(id: string, i: CarInfo, solid: THREE.BufferGeometry, glass: THREE.BufferGeometry, paint: Rgb, later: boolean): void {
    const f = this.fit = measure(i, solid, glass, paint), plan = layOut(f); this.uniforms.uArtAt!.value = plan.axes.map((a) => new THREE.Vector4(...a)); (this.uniforms.uArtMore!.value as THREE.Vector3).x = f.end - 0.42;
    const now = (): void => {
      const c = (this.canvas ??= document.createElement('canvas')); paintSheet(c, id, f, plan); if (this.map) { this.map.needsUpdate = true; return; }
      const t = new THREE.CanvasTexture(c); t.premultiplyAlpha = true; this.hang(t);
    }, here = (): void => { now(); if (!lettered()) void lettering().then(() => { if (!this.gone) now(); }); };
    if (!later || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') { here(); return; }
    const hand = this.hand = new Worker(new URL('./sheet.worker.ts', import.meta.url), { type: 'module' }), done = (): void => { hand.terminate(); this.hand = null; };
    hand.onmessage = (e: MessageEvent<Uint8Array<ArrayBuffer> | null>) => { done(); if (this.gone) return; if (e.data) { const t = new THREE.DataTexture(e.data, WIDE, plan.high); t.needsUpdate = true; this.hang(t); } else here(); };
    hand.onerror = () => { done(); if (!this.gone) here(); }; hand.postMessage({ id, f, plan });
  }
  /** Thinned colours are kept as they come, and made light again in the shader: mixed any other way, every edge gets a dark line. */
  private hang(t: THREE.Texture): void { t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; this.map = this.art.value = t; }
  dispose(): void { this.gone = true; clearTimeout(this.wait); this.hand?.terminate(); this.map?.dispose(); if (this.canvas) this.canvas.width = this.canvas.height = 0; }
}
