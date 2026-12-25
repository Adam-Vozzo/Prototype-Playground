import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Five rigid assemblies. The cylinder indexes one sixth of a turn after firing.
// The rails slide independently of the frame and expose more winding as they move.
function revolver() {
  const frame = new T.Group(),
    barrel = new T.Group(),
    drum = new T.Group();
  frame.add(barrel, drum);
  const steel = 0x505c59,
    black = 0x202524,
    copper = 0xbf6733,
    brass = 0xcfa66c,
    leather = 0x423634;
  const canvas = document.createElement('canvas');
  canvas.height = canvas.width = 256;
  const brush = canvas.getContext('2d')!;
  brush.fillStyle = '#e0e2db';
  brush.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8600; i++) {
    brush.fillStyle = i % 9 ? '#0a15183a' : i % 2 ? '#251915a0' : '#fff1b8af';
    brush.fillRect(Math.random() * 256, Math.random() * 256, i % 27 ? 1 : 7, Math.random() * 3);
  }
  const map = new T.CanvasTexture(canvas);
  const paint = new T.MeshPhongMaterial({
    map,
    vertexColors: true,
    specular: 0x62675f,
    shininess: 16,
    emissive: 0x0e100d,
  });
  const heat = new T.MeshBasicMaterial({ color: 0xc77931 });
  const tritium = new T.MeshBasicMaterial({ color: 0xc8ffc2 });
  let parts: T.BufferGeometry[] = [];
  function put(g: T.BufferGeometry, c: number, x: number, y: number, z: number) {
    const geo = g.index ? g.toNonIndexed() : g;
    geo.translate(x, y, z);
    const rgb = new T.Color(c);
    const colors = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    geo.setAttribute('color', new T.BufferAttribute(colors, 3));
    parts.push(geo);
  }
  function box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0,
    tilt = 0,
  ) {
    const g = r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d);
    put(g.rotateX(tilt), c, x, y, z);
  }
  function round(c: number, x: number, y: number, z: number, r: number, d: number, n = 12) {
    put(new T.CylinderGeometry(r, r, d, n).rotateX(Math.PI / 2), c, x, y, z);
  }
  function batch(parent: T.Group, material: T.Material = paint) {
    parent.add(new T.Mesh(mergeGeometries(parts), material));
    for (const g of parts) g.dispose();
    parts = [];
  }
  // Armoured cuff and segmented glove around a swept grip.
  round(black, 1, -11, 10, 5.5, 14);
  round(brass, 1, -11, 5, 5.72, 0.66);
  round(leather, 1, -11, 7, 5.61, 2);
  box(black, 0, -8, 0.2, 6.8, 11, 7, 1.3, 0.24);
  box(leather, 1, -8, 1.9, 7.7, 10, 7, 1.65, 0.16);
  box(black, -3.1, -6.3, 0.9, 3.8, 4.2, 8.3, 1.4, 0.43);
  box(steel, -4.81, -6.55, 0.97, 1, 2.2, 4, 0.4, 0.43);
  for (let i = 0; i < 4; i++) {
    box(black, -1.8, -5.4 - i * 1.88, -4 + i * 0.48, 5.2, 1.91, 4.6, 0.72);
    box(leather, -3.93, -5.4 - i * 1.88, -3.3 + i * 0.48, 1.38, 1.6, 2.4, 0.39);
  }
  box(black, 0, -3.25, -9, 7, 3, 28, 0.66);
  box(steel, 0, -2.3, -12, 7.1, 2, 21, 0.4);
  box(black, 0, 4.65, -4, 3.9, 1.65, 15, 0.32);
  box(steel, 0, 5.46, -3, 3.3, 0.3, 12);
  for (const s of [-1, 1]) {
    box(black, s * 1.55, 6.16, 1, 1.5, 1.4, 3);
    round(steel, s * 3, -1, -12, 0.67, 4);
  }
  round(black, 0, 0, 2.1, 1.6, 3.4);
  round(brass, 0, 0, 3.91, 0.76, 0.31, 6);
  batch(frame);
  for (const s of [-1, 1]) round(0xffffff, s * 1.5, 6.29, 2.56, 0.28, 0.24);
  box(0xffffff, 0, 6.15, -31, 0.48, 0.77, 0.5);
  batch(frame, tritium);
  // Raised chambers, oxidised cartridge rims and inset primers.
  round(black, 0, 0, -3, 4.27, 11);
  round(steel, 0, 0, -7.4, 4.89, 1.8);
  round(steel, 0, 0, 1.83, 4.95, 1.24);
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * i) / 3,
      x = Math.cos(a) * 3.42,
      y = Math.sin(a) * 3.42;
    round(steel, x, y, -2.55, 1.69, 8.22);
    round(black, x, y, -3, 1.74, 4.15);
    round(brass, x, y, -0.65, 1.74, 0.46);
    round(black, x, y, 2.52, 1.53, 0.47);
    round(copper, x, y, 2.76, 1.22, 0.39);
    round(brass, x, y, 2.99, 0.8, 0.25);
    round(black, x, y, 3.11, 0.36, 0.19, 6);
  }
  batch(drum);
  round(black, 0, 1, -21, 3, 24);
  round(steel, 0, 1, -30, 3.71, 5.6, 8);
  box(black, 0, 5, -31, 2, 2, 2);
  for (const s of [-1, 1]) {
    box(steel, s * 2.76, 3.5, -19, 1.41, 1.67, 20, 0.25);
    box(brass, s * 2.76, 4.34, -19, 0.53, 0.13, 17);
    box(black, s * 3.03, -0.91, -21, 1.5, 1.6, 21, 0.25);
  }
  box(black, 0, 4.17, -20, 2, 0.8, 20);
  for (let i = 0; i < 5; i++) round(black, 0, 1, -29 - i * 0.95, 3.88, 0.42, 8);
  for (let i = 0; i < 6; i++) round(black, 0, 1, -11.62 - i * 2.46, 3.72, 0.64);
  batch(barrel);
  for (let i = 0; i < 13; i++) round(copper, 0, 1, -11 - i * 1.23, 3.52, 0.82);
  batch(barrel, heat);
  const flash = new T.Mesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial({ color: 0xffdb81 }));
  flash.position.set(0, 1, -35);
  barrel.add(flash);
  return { frame, barrel, drum, heat, flash, map };
}

export function weapon(scene: T.Scene, camera: T.PerspectiveCamera) {
  const { frame, barrel, drum, heat, flash, map } = revolver();
  camera.add(frame);
  frame.scale.setScalar(0.004);
  const cold = new T.Color(0xaa5029),
    hot = new T.Color(0xffeb7c);
  let kick = 0,
    age = 1,
    index = 0,
    gait = 0;
  const pool = Array.from({ length: 112 }, () => ({
    pos: new T.Vector3(),
    v: new T.Vector3(),
    t: 0,
    life: 0,
    width: 0,
    length: 0,
    color: new T.Color(),
  }));
  let next = 0;
  const origin = new T.Vector3(),
    target = new T.Vector3(),
    dummy = new T.Object3D();
  const sparks = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ fog: false }),
    pool.length,
  );
  const scars = new T.InstancedMesh(
    new T.IcosahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0x120e0b }),
    28,
  );
  sparks.count = scars.count = 0;
  sparks.frustumCulled = scars.frustumCulled = false;
  scene.add(sparks, scars);
  let mark = 0;
  function spawn(p: T.Vector3, life: number, width: number, length: number, color: number) {
    const part = pool[next++ % pool.length];
    part.pos.copy(p);
    part.life = life;
    part.width = width;
    part.length = length;
    part.t = 0;
    part.color.setHex(color);
    return part;
  }
  return {
    shot(from: T.Vector3, to: T.Vector3, enemy: boolean, hit: boolean, power: number, juice: number) {
      const force = 0.45 + 0.55 * power;
      if (enemy) origin.copy(from);
      else {
        flash.getWorldPosition(origin);
        age = 0;
        kick = force * juice;
        index += Math.PI / 3;
      }
      // Don't run a hostile beam all the way through the camera.
      target.copy(to);
      if (enemy) target.lerp(origin, 0.09);
      const tracer = spawn(
        origin,
        0.09,
        (enemy ? 0.022 : 0.009) * force,
        target.distanceTo(origin),
        enemy ? 0xff6231 : 0xffea9b,
      );
      tracer.v.subVectors(target, origin).normalize();
      tracer.pos.lerp(target, 0.5);
      if (enemy || !juice) return;
      for (let j = 0; j < juice * force * (hit ? 17 : 9); j++) {
        const p = spawn(
          to,
          0.16 + Math.random() * 0.19,
          0.026 * force,
          0.14 + Math.random() * 0.14,
          j % 3 ? 0xff9d40 : 0xffefac,
        );
        p.v
          .randomDirection()
          .addScaledVector(tracer.v, -0.68)
          .multiplyScalar((3 + Math.random() * 5) * force);
        p.v.y += 1.6;
      }
      if (!hit && to.distanceTo(from) < 65) {
        dummy.position.copy(to);
        dummy.scale.setScalar(0.049 * force);
        dummy.updateMatrix();
        scars.setMatrixAt(mark++ % 28, dummy.matrix);
        scars.count = Math.min(mark, 28);
        scars.instanceMatrix.needsUpdate = true;
      }
    },
    update(dt: number, t: number, speed: number, charge: number, juice: number, visible: boolean) {
      frame.visible = visible;
      dt = Math.min(dt, 0.06);
      if (visible) {
        gait += dt * speed * 1.92;
        const stride = juice * Math.min(1, speed / 5);
        const aspect = Math.min(camera.aspect, 1);
        const rise = juice * charge,
          recoil = kick * Math.exp(-age / 0.086);
        frame.position.set(
          0.004 * ((19 - 3 * rise) * aspect + Math.sin(gait) * stride),
          0.004 * (-17 + 2 * rise + Math.cos(gait * 2) * stride * 0.76 + Math.sin(t * 2) * juice * 0.27),
          0.004 * (-41 + recoil * 3),
        );
        frame.rotation.set(0.05 + 0.165 * recoil, 0.142 * aspect, -0.136 + 0.13 * rise + 0.048 * recoil);
        barrel.position.z = 3.9 * kick * Math.exp(-age / 0.052);
        drum.rotation.z = juice ? T.MathUtils.damp(drum.rotation.z, index, 19, dt) : index;
        heat.color.copy(cold).lerp(hot, charge);
        flash.visible = age < 0.049 && kick > 0;
        flash.scale.set(7 * recoil, 7 * recoil, 13 * recoil);
      }
      age += dt;
      sparks.count = 0;
      for (const p of pool) {
        if (p.t >= p.life) continue;
        const width = p.width * (1 - p.t / p.life);
        dummy.position.copy(p.pos);
        dummy.lookAt(target.copy(p.pos).add(p.v));
        dummy.scale.set(width, width, p.length);
        dummy.updateMatrix();
        sparks.setMatrixAt(sparks.count, dummy.matrix);
        sparks.setColorAt(sparks.count++, p.color);
        if (p.life > 0.1) {
          p.v.y -= dt * 21;
          p.pos.addScaledVector(p.v, dt);
        }
        p.t += dt;
      }
      if (sparks.count) {
        sparks.instanceMatrix.needsUpdate = true;
        if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;
      }
    },
    dispose() {
      frame.removeFromParent();
      map.dispose();
      frame.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.material.dispose();
          o.geometry.dispose();
        }
      });
      for (const mesh of [sparks, scars]) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
        mesh.material.dispose();
        mesh.dispose();
      }
    },
  };
}
