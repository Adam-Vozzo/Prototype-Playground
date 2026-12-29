import * as T from 'three';
import { rng } from './geography';
import type { Weather } from './seasons';

// A single draw for wind-driven rain and snow. Wrap the volume around the
// focus, leaving the particles in world space as the camera pans and zooms.
export function squall(seed: number) {
  const random = rng(seed ^ 0x357db);
  const count = 3150;
  const g = new T.InstancedBufferGeometry();
  const shape = new T.PlaneGeometry(1, 1);
  g.setIndex(shape.index);
  g.setAttribute('position', shape.getAttribute('position'));
  g.setAttribute(
    'drop',
    new T.InstancedBufferAttribute(
      Float32Array.from({ length: 4 * count }, () => random()),
      4,
    ),
  );
  const uniforms = {
    centre: { value: new T.Vector3() },
    sky: { value: new T.Vector4() },
    clock: { value: 0 },
  };
  const m = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    transparent: true,
    vertexShader: `
      attribute vec4 drop;
      uniform vec3 centre;
      uniform vec4 sky;
      uniform float clock;
      varying vec4 pigment;
      void main(){
        float wet=step(sky.y,sky.x);
        float force=max(sky.x,sky.y);
        float life=smoothstep(0.,.10,force+.03-drop.w);
        if(life<=0.){
          gl_Position=vec4(2.,2.,2.,1.);
          return;
        }
        vec3 span=vec3(36.,16.,36.);
        float rate=1.+drop.x*.41;
        vec3 drift=mix(vec3(.88,-1.53,.34),vec3(1.93,-11.,.82),wet)*rate*clock;
        drift.x+=(1.-wet)*(.28+.63*sky.z)*sin(clock*1.27+drop.z*36.);
        drift.y+=(1.-wet)*.24*sin(clock*.67+drop.y*19.);
        vec3 local=mod(drop.xyz*span+drift-centre+.5*span,span)-.5*span;
        vec4 pos=viewMatrix*vec4(local+centre,1.);
        float reach=length(local.xz);
        life*=(1.-smoothstep(14.,18.,reach))*(1.-smoothstep(6.,8.,abs(local.y)));
        life*=smoothstep(.82,3.36,-pos.z)*(1.-smoothstep(17.,24.,-pos.z));
        vec2 dir=normalize((viewMatrix*vec4(1.93,-11.,.82,0.)).xy+vec2(.0001));
        vec2 ray=position.x*vec2(dir.y,-dir.x)*.027+position.y*dir*.37;
        vec2 speck=position.xy*min(.041+drop.z*.048,-pos.z*.017);
        pos.xy+=mix(speck,ray,wet);
        gl_Position=projectionMatrix*pos;
        pigment=vec4(mix(vec3(.89,.945,1.),vec3(.59,.72,.88),wet)*(1.-.6*sky.w),
                      life*mix(.86,.49,wet)*(.74+.26*drop.y));
      }`,
    fragmentShader: `
      varying vec4 pigment;
      void main(){
        gl_FragColor=pigment;
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.name = 'Squalls';
  function update(time: number, dark: number, reduced: boolean, focus: T.Vector3, c: Weather) {
    mesh.visible = !reduced && Math.max(c.flurry, c.rain) > 0.009;
    if (!mesh.visible) return;
    uniforms.clock.value = time;
    uniforms.centre.value.copy(focus);
    uniforms.sky.value.set(c.rain, c.flurry, c.wind, dark);
  }
  return { mesh, update };
}

// Let breath linger where the pair stopped, then blow away on the wind.
export function breath(scene: T.Scene, blur: T.Texture, pup = false) {
  const mist = new T.Sprite(
    new T.SpriteMaterial({ map: blur, color: 0xdfeaff, depthWrite: false, transparent: true }),
  );
  scene.add(mist);
  const offset = new T.Vector3();
  let previous = -1,
    released = false;
  return (time: number, subject: T.Group, cold: number, idle: boolean) => {
    const t = (time + (pup ? 1.47 : 0)) % (pup ? 1.93 : 3.5);
    if (t < previous) {
      released = idle;
      if (idle)
        offset
          .set(0, pup ? 0.57 : 1.58, pup ? -0.71 : -0.39)
          .applyQuaternion(subject.quaternion)
          .add(subject.position);
    }
    previous = t;
    mist.visible = released && cold > 0.09 && t < 1.16 && offset.distanceToSquared(subject.position) < 4;
    if (!mist.visible) return;
    mist.position.copy(offset);
    mist.position.x += 0.42 * t * t;
    mist.position.y += 0.25 * t;
    mist.scale.setScalar((pup ? 0.12 : 0.22) + 0.52 * t);
    mist.material.opacity =
      0.55 * cold * T.MathUtils.smoothstep(t, 0, 0.17) * (1 - T.MathUtils.smoothstep(t, 0.19, 1.16));
  };
}
