import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import url from './hunter.glb?url';
export async function hunter() {
  const root = (await new GLTFLoader().loadAsync(url)).scene;
  const skin = root.getObjectByName('FlightSkin') as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial | T.MeshLambertMaterial>;
  const ids = skin.morphTargetDictionary!,
    weights = skin.morphTargetInfluences!;
  // One skinned, painted atlas. The lamps add diffuse colour but no white
  // specular lobe. A little unlit pigment holds detail in deep shadows.
  const original = skin.material;
  const { map } = original;
  const fabric = new T.MeshLambertMaterial({
    color: 0xd4d4d4,
    map,
    emissiveMap: map,
    emissive: new T.Color().setScalar(0.44),
  });
  skin.material = fabric;
  original.dispose();
  const gait = ['Left', 'PassingL', 'Right', 'PassingR'].map((name) => ids[name]);
  let bankLag = 0,
    pressure = 0,
    last = 0;
  function pose(
    t: number,
    walk: number,
    mode: 'neutral' | 'idle' | 'ride' | 'aim' | 'dead',
    bank = 0,
    speed = 0,
  ) {
    const dt = t - last;
    last = t;
    weights.fill(0);
    if (mode === 'neutral') return;
    if (mode === 'ride') {
      // The rider holds the bars and the cloth takes another beat to catch up.
      const wind = Math.min(1, speed) * 0.82 + 0.10;
      const target = T.MathUtils.clamp(bank * 2.2, -1, 1);
      bankLag = dt < 0 || dt > 0.5 ? target : T.MathUtils.damp(bankLag, target, 6.8, dt);
      pressure = dt < 0 || dt > 0.5 ? wind : T.MathUtils.damp(pressure, wind, 5, dt);
      const gust = pressure * (0.92 + 0.063 * Math.sin(t * 7.4) + 0.017 * Math.sin(t * 13.4));
      const lean = bankLag * 0.96 + 0.04 * Math.sin(4.9 * t);
      weights[ids.Ride] = 1 - gust;
      weights[ids.Rush] = gust * (1 - Math.abs(lean));
      weights[lean > 0 ? ids.BankR : ids.BankL] = gust * Math.abs(lean);
      return;
    }
    bankLag = pressure = 0;
    const breath = 0.5 - 0.5 * Math.cos(t * 2.22);
    weights[ids.Idle] = (1 - walk) * (1 - breath);
    weights[ids.Inhale] = (1 - walk) * breath;
    // Alternate footfalls with raised toes passing the planted heel.
    const phase = (t * 8) % 4;
    const frame = Math.floor(phase);
    const mix = phase - frame;
    weights[gait[frame]] = walk * (1 - mix);
    weights[gait[(frame + 1) % 4]] = walk * mix;
  }
  pose(0, 0, 'idle');
  return { root, pose };
}
