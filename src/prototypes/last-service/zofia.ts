import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import url from './zofia.glb?url';

export async function zofia() {
  const root = new T.Group();
  const model = (await new GLTFLoader().loadAsync(url)).scene;
  root.add(model);
  const mesh = (name: string) =>
    model.getObjectByName(name) as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
  model.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.material = o.material.clone();
      o.material.side = T.DoubleSide;
      o.material.emissiveMap = o.material.map;
      o.material.emissive.setScalar(o.name === 'Face' ? 0.68 : 0.29);
    }
  });
  const V = T.Vector3,
    yoke = mesh('Yoke').geometry,
    pos = yoke.attributes.position;
  const base = pos.clone();
  const pivot = (name: string, x: number, y: number, z: number) => {
    const o = mesh(name);
    o.geometry.translate(-x, -y, -z);
    o.position.set(x, y, z);
    return o;
  };
  const head = new T.Group();
  head.position.y = 1.52;
  model.add(head);
  for (const name of ['Waves', 'Face', 'Radio']) head.attach(mesh(name));
  const limbs = ([1, -1] as const).map((s) => {
    const side = s === 1 ? 'A' : 'B';
    return {
      s,
      arm: pivot('Sleeve' + side, s * 0.45, 1.39, 0),
      hand: pivot('Hand' + side, s * 0.71, 1.39, 0),
      leg: pivot('Leg' + side, s * 0.09, 0.93, 0),
      boot: pivot('Boot' + side, s * 0.09, 0.51, 0),
    };
  });
  let previous = '';
  function pose(t: number, walk: number, mode: 'idle' | 'neutral' | 'ride' | 'aim' | 'dead') {
    const rest = mode === 'neutral',
      breath = rest ? 0 : Math.sin(t * 2.1);
    model.rotation.x = mode === 'dead' ? -Math.PI / 2 : 0;
    model.position.y = mode === 'dead' ? 0.21 : 0;
    head.rotation.set(
      rest ? 0 : -0.07 + 0.017 * breath,
      rest ? 0 : 0.13 + 0.055 * Math.sin(t),
      rest ? 0 : -0.076,
    );
    for (const { s, arm, hand, leg, boot } of limbs) {
      const axis = new V(s, 0, 0),
        trans = s === 1;
      const shoulder = new V(0.16 * s, 1.39, 0);
      const elbow = rest ? axis.clone() : trans ? new V(0.917, -0.341, -0.19) : new V(-0.48, -0.86, 0.06);
      const rot = new T.Quaternion().setFromUnitVectors(axis, elbow.normalize());
      if (mode !== previous) {
        const v = new V();
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(base, i);
          if (v.x * s < 0) continue;
          const a = T.MathUtils.smoothstep(s * v.x, 0.095, 0.236);
          v.lerp(v.clone().sub(shoulder).applyQuaternion(rot).add(shoulder), a);
          pos.setXYZ(i, v.x, v.y, v.z);
        }
      }
      arm.position.copy(shoulder).addScaledVector(elbow, 0.29);
      const wrist = rest ? axis : trans ? new V(-0.7, 0.723, -0.081) : new V(0.41, -0.88, -0.25);
      if (!rest) wrist.x += 0.021 * breath;
      arm.quaternion.setFromUnitVectors(axis, wrist.normalize());
      hand.position.copy(arm.position).addScaledVector(wrist, 0.26);
      hand.quaternion.setFromUnitVectors(
        axis,
        rest
          ? axis
          : trans
            ? new V(-0.57, 0.82, 0.03).normalize()
            : new V(0.13, -0.96, -0.23).normalize(),
      );
      const phase = Math.sin(t * 7) * walk * s;
      leg.rotation.x = rest ? 0 : 0.27 * phase - 0.081 * s;
      boot.position.set(
        0.09 * s,
        0.93 - 0.42 * Math.cos(leg.rotation.x),
        -0.42 * Math.sin(leg.rotation.x),
      );
      boot.rotation.x = leg.rotation.x - 0.27 * Math.max(0, phase);
      boot.rotation.y = rest ? 0 : -s * 0.1;
    }
    if (previous !== mode) {
      pos.needsUpdate = true;
      yoke.computeVertexNormals();
      yoke.computeBoundingSphere();
      previous = mode;
    }
    mesh('Train').rotation.y = rest ? 0 : 0.02 * breath + 0.063 * walk * Math.sin(7 * t);
  }
  pose(0, 0, 'idle');
  return { root, pose };
}
