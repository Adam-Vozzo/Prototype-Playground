import * as THREE from 'three';
import { clamp } from '../../core/rng';
import type { PlaceId } from '../../core/types';
import { napping, shared } from '../../paint/materials';
import type { Glows } from '../../paint/mesher';
import type { PlaceMix } from '../../paint/mood';

/** Room at the front for lights that move every frame (Oncoming). */
export const MOVING = 26 * 4;
/** Seconds a new stretch takes to bloom onto the paper, and an old one to sink into it. */
export const BLOOM = 1.5, FADE = 2.5;
interface Part { n: number; at: Float32Array; color: Float32Array; size: Float32Array; seed: Float32Array; origin: THREE.Vector3; place: PlaceId; born: number; gone: number; start: number; shown: number; /** 0–1: how much of the land it stands on is there (world/shore.ts). */ dry: number }

/** Every soft light of every stretch, in one draw call. Blooming in and sinking into the far air are done to their colours here. */
export class Lights {
  readonly mesh: THREE.Mesh;
  private geo = new THREE.InstancedBufferGeometry(); private room = 4096;
  private at!: THREE.InstancedBufferAttribute; private color!: THREE.InstancedBufferAttribute; private size!: THREE.InstancedBufferAttribute;
  private parts = new Map<string, Part>(); private stale = true; /** How far the town was asleep when the colours were last written. */ private late = 0;
  /** What the graphics card hasn't been sent yet: everything, or the colours up to here. Several frames may pass between draws. */
  private all = true; private high = MOVING;
  constructor(quad: THREE.BufferGeometry, material: THREE.Material) {
    this.geo.index = quad.index; this.geo.setAttribute('position', quad.getAttribute('position')); this.make();
    this.mesh = new THREE.Mesh(this.geo, material); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4.9;
    this.mesh.onAfterRender = () => { this.all = false; this.high = MOVING; };
  }
  private make(): void {
    const a = (n: number): THREE.InstancedBufferAttribute => new THREE.InstancedBufferAttribute(new Float32Array(this.room * n), n).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
    this.at = a(3); this.color = a(3); this.size = a(2); this.geo.setAttribute('aAt', this.at); this.geo.setAttribute('aColor', this.color); this.geo.setAttribute('aSize', this.size);
  }
  add(key: string, g: Glows, place: PlaceId, born: number): void {
    const n = g.size.length / 2; if (!n) return;
    this.parts.set(key, { n, at: new Float32Array(g.at), color: new Float32Array(g.color), size: new Float32Array(g.size), seed: new Float32Array(g.seed), origin: g.origin, place, born, gone: Infinity, start: 0, shown: -1, dry: 1 }); this.stale = true;
  }
  /** Put some of a stretch's lights out for good. */
  douse(key: string, first: number, n: number): void { const p = this.parts.get(key); if (p) { p.color.fill(0, first * 3, (first + n) * 3); p.shown = -1; } }
  remove(key: string): void { if (this.parts.delete(key)) this.stale = true; }
  /** Let these go out, from now. */
  fade(key: string, gone: number): void { const p = this.parts.get(key); if (p) p.gone = gone; }
  dim(key: string, dry: number): void { const p = this.parts.get(key); if (p) p.dry = dry; }
  /** Lay everything out again, measured from a point near by so nothing jitters far from the start of the night. */
  private pack(): void {
    let n = MOVING; for (const p of this.parts.values()) n += p.n;
    if (n > this.room) { this.geo.dispose(); while (n > this.room) this.room *= 2; this.make(); }
    const base = this.mesh.position, A = this.at.array as Float32Array; for (const p of this.parts.values()) { base.copy(p.origin); break; }
    n = MOVING;
    for (const p of this.parts.values()) {
      p.start = n; p.shown = -1; const x = p.origin.x - base.x, y = p.origin.y - base.y, z = p.origin.z - base.z;
      for (let i = 0, o = n * 3; i < p.n * 3; i += 3, o += 3) { A[o] = p.at[i]! + x; A[o + 1] = p.at[i + 1]! + y; A[o + 2] = p.at[i + 2]! + z; }
      (this.size.array as Float32Array).set(p.size, n * 2); n += p.n;
    }
    this.geo.instanceCount = n; this.mesh.updateMatrixWorld(true); this.stale = false; this.all = true;
  }
  /** Before drawing. `move` fills in the first MOVING lights (positions from `base`) and says how many it used. */
  frame(eye: THREE.Vector3, air: PlaceMix, move: (base: THREE.Vector3, at: Float32Array, color: Float32Array, size: Float32Array) => number): void {
    if (this.stale) this.pack();
    const C = this.color.array as Float32Array, now = shared.uTime.value, late = shared.uAsleep.value, turn = Math.abs(late - this.late) > 0.02 || (late !== this.late && (late === 0 || late === 1)); if (turn) this.late = late; const L = this.late;
    for (const p of this.parts.values()) {
      const far = 1 - air[p.place], d = far > 0.01 ? eye.distanceTo(p.origin) : 0, k = p.dry * clamp((now - p.born) / BLOOM, 0, 1) * (1 - clamp((now - p.gone) / FADE, 0, 1)) * Math.exp(-d * shared.uHazeDensity.value * 1.2 * far);
      if (!turn && Math.abs(k - p.shown) < 0.015 && (k < 1 || p.shown === 1)) continue;
      p.shown = k; for (let i = 0, o = p.start * 3; i < p.n; i++, o += 3) { const j = i * 3, q = napping(p.seed[i]!, L) ? 0 : k; C[o] = p.color[j]! * q; C[o + 1] = p.color[j + 1]! * q; C[o + 2] = p.color[j + 2]! * q; }
      this.high = Math.max(this.high, p.start + p.n);
    }
    const used = move(this.mesh.position, this.at.array as Float32Array, C, this.size.array as Float32Array), S = this.size.array as Float32Array;
    for (let i = used; i < MOVING; i++) { S[i * 2] = 0; S[i * 2 + 1] = 0; C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = 0; (this.at.array as Float32Array)[i * 3 + 1] = -1e5; }
    this.send(this.at, MOVING * 3); this.send(this.size, MOVING * 2); this.send(this.color, this.high * 3);
    this.at.needsUpdate = this.color.needsUpdate = this.size.needsUpdate = true;
  }
  private send(a: THREE.InstancedBufferAttribute, n: number): void { a.clearUpdateRanges(); if (!this.all) a.addUpdateRange(0, n); }
  clear(): void { this.parts.clear(); this.stale = true; }
  dispose(): void { this.geo.dispose(); }
}
