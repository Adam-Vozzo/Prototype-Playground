import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import url from './clerk.glb?url';

export async function clerk() {
  const root = (await new GLTFLoader().loadAsync(url)).scene;
  const head = root.getObjectByName('Wiktor')!;
  root.traverse((o) => {
    if (o instanceof T.Mesh) {
      const m = o.material as T.MeshStandardMaterial;
      m.emissiveMap = m.map;
      m.emissive.setScalar(0.32);
      m.roughness = 0.77;
    }
  });
  return {
    root,
    pose(t: number, _walk: number, mode: 'idle' | 'ride' | 'aim' | 'neutral' | 'dead') {
      const phase = mode === 'idle' ? t * 1.5 : 0;
      head.rotation.set(Math.sin(phase) * 0.034, Math.sin(phase * 0.5) * 0.085, Math.sin(phase) * 0.023);
    },
  };
}
