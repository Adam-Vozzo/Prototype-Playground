import * as THREE from 'three';
import outline from './harbour.json';
import { waterMaterial } from './shaders';

/** Sea level, in metres from the footpath outside number 200. */
export const SEA = -20.9;
/** Where the shore comes closest to the walk: x, z, how far out the water is painted as you stand there, and from the air. */
const SHORE = [[905, -170, 640, 190], [215, -262, 300, 96]] as const;

/** Sydney Harbour, off the ferry wharf and below the old factory. */
export class Harbour {
  private material = waterMaterial();
  readonly mesh: THREE.Mesh;

  constructor() {
    const pos: number[] = [], idx: number[] = [];
    for (const ring of outline as number[][]) {
      const from = pos.length / 3, p: THREE.Vector2[] = [];
      for (let i = 0; i < ring.length; i += 2) { p.push(new THREE.Vector2(ring[i], ring[i + 1])); pos.push(ring[i], SEA, ring[i + 1]); }
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(p, [])) idx.push(from + a, from + c, from + b);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    this.material.side = THREE.DoubleSide;
    this.mesh = new THREE.Mesh(g, this.material);
    this.mesh.frustumCulled = false;
  }

  /** `about` says how far in each shore's stretch of town is painted, and `air` how high up you are, both from 0 to 1. */
  update(about: [number, number], air: number) {
    SHORE.forEach(([x, z, wide, high], i) => this.material.uniforms.uShore.value[i].set(x, z, about[i] * (wide + (high - wide) * air)));
  }
}
