import * as THREE from 'three';
import type { Leg } from '../core/leg';
import { Rng } from '../core/rng';
import { glowMaterial, shared, worldMaterial } from '../paint/materials';
import { Glows, Mesher } from '../paint/mesher';
import { CHUNK, type ChunkCtx } from './chunk';
import { PLACES } from './places';
import { dressRoad } from './road';
import { makeSky } from './sky';

const AHEAD = 1200, BEHIND = 120;
interface Built { key: string; root: THREE.Group; leg: Leg; from: number; dispose(): void }

/** Keeps the road ahead built and the road behind thrown away, a chunk at a time. */
export class World {
  readonly root = new THREE.Group();
  private built = new Map<string, Built>();
  private paint = worldMaterial();
  private glow = glowMaterial();
  private sky = makeSky();
  private quad = new THREE.PlaneGeometry(2, 2);
  constructor() { this.root.add(this.sky.root); }

  /** Build what's missing around (leg, s). `budget` chunks at most; Infinity when loading. */
  update(leg: Leg, s: number, previous: Leg | null, budget = 1): void {
    const want: [Leg, number, -1 | 0 | 1][] = [];
    const add = (l: Leg, a: number, b: number, twin: -1 | 0 | 1): void => { for (let f = Math.max(0, Math.floor(a / CHUNK) * CHUNK); f < Math.min(l.length, b); f += CHUNK) want.push([l, f, twin]); };
    if (previous && s < BEHIND) for (const n of previous.next) if (n !== leg) add(n, 0, 300, n.offset < 0 ? 1 : -1);
    add(leg, s - BEHIND, s + AHEAD, leg.offset ? (leg.offset < 0 ? 1 : -1) : 0);
    if (previous && s < BEHIND) add(previous, previous.length + s - BEHIND, previous.length, 0);
    const over = s + AHEAD - leg.length;
    if (over > 0) for (const n of leg.next) add(n, 0, over, n.offset ? (n.offset < 0 ? 1 : -1) : 0);
    const keep = new Set(want.map(([l, f]) => `${l.spec.id}:${f}`));
    for (const [k, b] of this.built) if (!keep.has(k)) { this.root.remove(b.root); b.dispose(); this.built.delete(k); }
    for (const [l, f, twin] of want) {
      const key = `${l.spec.id}:${f}`;
      if (this.built.has(key)) continue;
      if (budget-- <= 0) break;
      this.built.set(key, this.build(key, l, f, twin));
    }
  }

  private build(key: string, leg: Leg, from: number, twin: -1 | 0 | 1): Built {
    const to = Math.min(leg.length, from + CHUNK), at = leg.at((from + to) / 2), origin = new THREE.Vector3(at.x, at.y, at.z);
    const ctx: ChunkCtx = { leg, from, to, twin, rng: new Rng(leg.spec.seed).fork(`chunk${from}`), solid: new Mesher(origin), glows: new Glows(origin) };
    dressRoad(ctx); PLACES[leg.spec.place](ctx);
    const root = new THREE.Group(), geo = ctx.solid.build();
    root.position.copy(origin); root.add(new THREE.Mesh(geo, this.paint));
    const g = new THREE.InstancedBufferGeometry(); g.index = this.quad.index; g.setAttribute('position', this.quad.getAttribute('position'));
    g.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(ctx.glows.at), 3)); g.setAttribute('aColor', new THREE.InstancedBufferAttribute(new Float32Array(ctx.glows.color), 3)); g.setAttribute('aSize', new THREE.InstancedBufferAttribute(new Float32Array(ctx.glows.size), 2));
    g.instanceCount = ctx.glows.size.length / 2; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), CHUNK * 1.5);
    const lights = new THREE.Mesh(g, this.glow); lights.renderOrder = 5; root.add(lights);
    this.root.add(root); root.updateMatrixWorld(true);
    return { key, root, leg, from, dispose: () => { geo.dispose(); g.dispose(); } };
  }

  /** Per frame, before drawing. */
  frame(leg: Leg, s: number): void { shared.uHalf.value = leg.at(s).half; }
  /** Forget everything, for a new night. */
  clear(): void { for (const b of this.built.values()) { this.root.remove(b.root); b.dispose(); } this.built.clear(); }
  dispose(): void { this.clear(); this.sky.dispose(); this.quad.dispose(); }
}
