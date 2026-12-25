import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import url from './hunter.glb?url';
export async function hunter() {
  const root = (await new GLTFLoader().loadAsync(url)).scene;
  const skin = root.getObjectByName('FlightSkin') as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
  const ids = skin.morphTargetDictionary!,
    weights = skin.morphTargetInfluences!;
  if (skin.material.map) {
    skin.material.emissiveMap = skin.material.map;
    skin.material.emissive.setScalar(0.34);
  }
  function pose(t: number, walk: number, mode: 'neutral' | 'idle' | 'ride' | 'aim' | 'dead') {
    weights.fill(0);
    if (mode === 'neutral') return;
    if (mode === 'ride') {
      weights[ids.Ride] = 1;
      return;
    }
    const step = Math.sin(t * 8.4) * 0.5 + 0.5;
    const breath = 0.5 - 0.5 * Math.cos(t * 2.22);
    weights[ids.Idle] = (1 - walk) * (1 - breath);
    weights[ids.Inhale] = (1 - walk) * breath;
    weights[ids.Left] = walk * step;
    weights[ids.Right] = walk * (1 - step);
  }
  pose(0, 0, 'idle');
  return { root, pose };
}
