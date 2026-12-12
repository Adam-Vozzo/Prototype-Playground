/** The original: a matte, soft-touch foam cube. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { SkinDef } from './types';

/** A fine, tileable grain for the soft-touch surface. */
function grainTexture(): THREE.DataTexture {
  const n = 256;
  const data = new Uint8Array(n * n * 4);
  const noise = new Float32Array(n * n);
  let seed = 7;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < noise.length; i++) noise[i] = rnd();
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      // Blur a little so the grain reads as a surface, not as pixels.
      let v = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) v += noise[((y + dy + n) % n) * n + ((x + dx + n) % n)];
      }
      const g = Math.round((v / 9) * 255);
      data.set([g, g, g, 255], (y * n + x) * 4);
    }
  }
  const tex = new THREE.DataTexture(data, n, n);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 1.5);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export default {
  id: 'soft',
  label: 'Soft',
  order: 0,
  create({ size, radius }) {
    const color = new THREE.Color(0xe9765a);
    const grain = grainTexture();
    const geometry = new RoundedBoxGeometry(size, size, size, 10, radius);
    const material = new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.68,
      metalness: 0,
      sheen: 1,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color(0xffc9b0),
      bumpMap: grain,
      bumpScale: 1.0,
    });
    return {
      object: new THREE.Mesh(geometry, material),
      color,
      update() {},
      dispose() {
        geometry.dispose();
        material.dispose();
        grain.dispose();
      },
    };
  },
} satisfies SkinDef;
