import * as THREE from 'three';
import type { SkinContext, SkinFrame } from './types';

type Finish = 'MERCURY' | 'PRISM' | 'OPAL' | 'GOLD';
const axes = ['x', 'y', 'z'] as const;

// All four finishes start at the contact patch. A metal bead falls and
// recoalesces, flakes flutter, shards ricochet, and gold returns to its seam.
export function ejecta(ctx: SkinContext, finish: Finish) {
  const liquid = finish === 'MERCURY', gem = finish === 'PRISM', foil = finish === 'GOLD';
  const opal = finish === 'OPAL';
  const count = liquid ? 72 : 144;
  const geo = liquid ? new THREE.SphereGeometry(1, 14, 10)
    : gem ? new THREE.OctahedronGeometry(1) : new THREE.IcosahedronGeometry(1);
  const material = new THREE.MeshStandardMaterial({
    metalness: liquid ? .98 : foil ? .72 : .36,
    roughness: liquid ? .065 : .19,
    envMapIntensity: 1.3,
    color: liquid ? 0xc4d2ec : foil ? 0xffb736 : 0xffffff,
    emissive: foil ? 0xa44102 : liquid ? 0 : 0x180e30,
  });
  const mesh = new THREE.InstancedMesh(geo, material, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  ctx.scene.add(mesh);
  const pool = Array.from({ length: count }, () => ({
    p: new THREE.Vector3(), v: new THREE.Vector3(), local: new THREE.Vector3(),
    t: 10, radius: 0, duration: 0, phase: 0, color: new THREE.Color(),
  }));
  const o = new THREE.Object3D(), target = new THREE.Vector3(), up = new THREE.Vector3(0,1,0);
  const { half } = ctx;
  let slot = 0, cooldown = 0;
  function reset() {
    mesh.count = 0;
    for (const b of pool) b.t = 10;
    cooldown = 0;
  }
  return {
    reset,
    update({ body, dt, quality, reducedMotion }: SkinFrame) {
      if (reducedMotion) { reset(); return; }
      cooldown -= dt;
      for (const hit of body.hits) {
        if (cooldown > 0 || hit.speed < .78) continue;
        cooldown = .12;
        const power = Math.min(1, hit.speed / 4);
        ctx.shake(power * (gem ? .65 : .32));
        const n = Math.ceil((liquid ? 24 : gem ? 36 : 56) * (.4+.6*power) * (.6+quality*.2));
        for (let i = 0; i < n; i++) {
          const b = pool[slot++ % count];
          b.t = 0;
          b.phase = i * 2.4;
          b.radius = (.35+.8*Math.random()) * (liquid ? .057 : gem ? .041 : foil ? .045 : .032);
          b.duration = (liquid ? 1.65 : foil ? .94 : gem ? 2.6 : 2) * (.75+.5*Math.random());
          b.local.copy(hit.localPoint);
          b.p.copy(hit.point).addScaledVector(hit.normal,b.radius);
          b.v.randomDirection();
          b.v.addScaledVector(hit.normal,-b.v.dot(hit.normal)).normalize()
            .multiplyScalar((.85+Math.random()*2.6)*(opal ? .72+.79*power : foil ? .55+.6*power : power))
            .addScaledVector(hit.normal,(.34+Math.random()*1.8)*power)
            .addScaledVector(hit.tangent,.22);
          b.color.setHSL(gem ? .54+.28*Math.random() : Math.random(),opal ? .38 : .83,(opal ? .72 : .55)+.23*Math.random());
        }
      }
      let active = 0;
      for (const b of pool) {
        if (b.t >= b.duration) continue;
        b.t += dt;
        const life = b.t/b.duration;
        if (life >= 1) continue;
        const returning = (liquid || foil) && life > .48;
        if (returning) {
          body.localToWorld(b.local,target);
          if (liquid) target.lerp(body.pos,.65);
          else target.y += .27*Math.sin(life*Math.PI*2);
          const attract = 1-Math.exp(-dt*8/Math.max(.1,1-life));
          b.v.lerp(target.sub(b.p).multiplyScalar(5/(1-life)),attract);
          b.v.clampLength(0,9);
        } else {
          b.v.y -= dt*(liquid ? 6.4 : gem ? 5 : foil ? 1.5 : .85);
          if (!gem && !liquid) {
            b.v.x += dt*3*Math.sin(b.phase+b.t*9);
            b.v.multiplyScalar(Math.exp(-dt*1.45));
          }
        }
        b.p.addScaledVector(b.v,dt);
        const r = b.radius * (1-THREE.MathUtils.smoothstep(life,.76,1));
        for (const a of axes) {
          const bound = half[a]-r;
          if (Math.abs(b.p[a]) <= bound) continue;
          b.p[a] = Math.sign(b.p[a])*bound;
          b.v[a] *= gem ? -.61 : -.36;
          if (a === 'y') b.v.multiplyScalar(.87);
        }
        o.position.copy(b.p);
        if (liquid) {
          const stretch = 1+Math.min(1.4,b.v.length()*.17);
          o.scale.set(r/Math.sqrt(stretch),r*stretch,r/Math.sqrt(stretch));
          o.quaternion.setFromUnitVectors(up,target.copy(b.v).normalize());
        } else {
          o.rotation.set(b.phase+7*b.t, b.phase*2+4*b.t, b.t*9);
          o.scale.set(r, r*(gem ? 2.3 : 1.36), r*(gem ? .74 : .14));
          if (!foil) mesh.setColorAt(active,b.color);
        }
        o.updateMatrix();
        mesh.setMatrixAt(active++,o.matrix);
      }
      mesh.count = active;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    dispose() {
      ctx.scene.remove(mesh);
      mesh.dispose();
      geo.dispose();
      material.dispose();
    },
  };
}
