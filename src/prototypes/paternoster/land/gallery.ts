/** Lineup for judging props: #/paternoster?gallery=props&page=0 */
import * as THREE from 'three';
import { Shape } from '../look/mesh';
import type { Stage } from '../look/stage';
import { BREAKS } from './breaks';
import { GALLERY } from './live';
import { part, PARTS } from './parts';

export function propGallery(stage: Stage): { name: string; object: THREE.Object3D }[] {
  const make = (name: string, s: Shape) => {
    // wide things shrink to fit their square
    let r = 0;
    for (let i = 0; i < s.pos.length; i += 3) r = Math.max(r, Math.hypot(s.pos[i], s.pos[i + 2]));
    const object = new THREE.Group();
    object.add(stage.mesh(s, 'static'));
    object.scale.setScalar(Math.min(1, 1.5 / Math.max(0.1, r)));
    return { name, object };
  };
  return [
    ...Object.entries(BREAKS).map(([k, b]) => make(k, b.make())),
    ...Object.entries(GALLERY).map(([k, m]) => make(k, m())),
    ...Object.keys(PARTS).map((k) => make(k, part(k))),
  ];
}
