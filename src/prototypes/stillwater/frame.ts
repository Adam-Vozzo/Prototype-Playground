import { surfaceMaps } from './scans';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Each tile owns its north and west rail and their shared fastener.
export function frame(scene: T.Scene) {
  const alloy = new T.MeshStandardMaterial({
    color: 0x9db5b6,
    roughness: 0.38,
    metalness: 0.76,
    envMapIntensity: 1.2,
  });
  const scans = surfaceMaps('metal');
  scans.apply(alloy);
  const gunmetal = new T.MeshStandardMaterial({ color: 0x577172, roughness: 0.36, metalness: 0.72 });
  const brass = new T.MeshStandardMaterial({ color: 0xaca88e, roughness: 0.29, metalness: 0.84 });
  const geometry = (parts: T.BufferGeometry[]) => {
    const merged = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)));
    parts.forEach((p) => p.dispose());
    return merged;
  };
  function rivet(radius: number, z: number) {
    const cylinder = new T.CylinderGeometry(radius, radius + 0.12, 0.6, 12);
    return cylinder.rotateX(Math.PI / 2).translate(0, 0, z);
  }
  function corners(radius: number, z: number) {
    return new T.CylinderGeometry(radius, radius + 0.3, 1, 8).rotateX(Math.PI / 2).translate(0, 0, z);
  }
  function rails(width: number, z: number) {
    return [
      new RoundedBoxGeometry(135, width, 1.1, 2, 0.46).translate(67.5, 0, z),
      new RoundedBoxGeometry(width, 122.4, 1.1, 2, 0.46).translate(0, -61.2, z),
    ];
  }
  // The narrow face stays flush with the walking surface. The recessed
  // web becomes visible at grazing angles through the thick panel edges.
  const web = new T.MeshStandardMaterial({ color: 0x638983, metalness: 0.6, roughness: 0.32 });
  const pieces = [
    new T.InstancedMesh(
      geometry([
        new T.BoxGeometry(135, 1.5, 12).translate(67.5, 0, -7),
        new T.BoxGeometry(1.5, 122.4, 12).translate(0, -61.2, -7),
        ...rails(3.2, -13),
      ]),
      web,
      160,
    ),
    new T.InstancedMesh(
      geometry([...rails(2.6, -0.92), corners(2.7, -0.15), rivet(0.72, 1.52)]),
      gunmetal,
      160,
    ),
    new T.InstancedMesh(geometry([...rails(1.8, -0.48), corners(2.1, 0.79), rivet(0.35, 2)]), alloy, 160),
    new T.InstancedMesh(geometry([rivet(1.2, 1.2)]), brass, 160),
  ];
  for (const p of pieces) {
    p.frustumCulled = false;
    p.material.transparent = true;
    p.material.opacity = p.material === web ? 0.32 : 0.58;
    p.renderOrder = 1;
    scene.add(p);
  }
  const m = new T.Matrix4();
  return {
    update(x: number, y: number, h: number, spas: { x: number; y: number }[]) {
      let i = 0;
      for (let u = Math.floor((x - 67.5 - 12) / 135); u * 135 + 67.5 < x + 612; u++) {
        for (let v = Math.floor((y - 12) / 122.4); v * 122.4 < y + h + 12; v++) {
          if (i >= 160) break;
          if (
            spas.some((s) => Math.abs(u * 135 + 135 - s.x) < 185 && Math.abs((v + 0.5) * 122.4 - s.y) < 145)
          )
            continue;
          m.makeTranslation(u * 135 + 67.5, -v * 122.4, 0);
          for (const p of pieces) p.setMatrixAt(i, m);
          i++;
        }
      }
      for (const p of pieces) {
        p.count = i;
        p.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      for (const p of pieces) {
        p.geometry.dispose();
        p.dispose();
      }
      scans.dispose();
      alloy.dispose();
      gunmetal.dispose();
      web.dispose();
      brass.dispose();
    },
  };
}
