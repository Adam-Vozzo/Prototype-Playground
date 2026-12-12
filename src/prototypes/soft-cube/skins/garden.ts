import * as THREE from 'three';
import { denseRoundedBox } from './soft';
import type { SkinContext, Skin } from './types';

const shared = /* glsl */`
uniform vec4 uDents[4];
uniform float uClock;
uniform vec3 uRoom;
varying vec3 vP, vN, vW;
varying float vPress;
float hash3(vec3 p){
 p=fract(p*vec3(.1031,.11369,.13787));
 p+=dot(p,p.yxz+19.19);
 return fract((p.x+p.y)*p.z);
}
float noise3(vec3 p){
 vec3 i=floor(p), f=fract(p);
 f=f*f*(3.-2.*f);
 vec3 s=vec3(0.,1.,0.);
 return mix(mix(mix(hash3(i),hash3(i+s.yxx),f.x),mix(hash3(i+s.xyx),hash3(i+s.yyx),f.x),f.y),
 mix(mix(hash3(i+s.xxy),hash3(i+s.yxy),f.x),mix(hash3(i+s.xyy),hash3(i+1.),f.x),f.y),f.z);
}
`;

const vertexShader = shared + /* glsl */`
void main(){
 vP=position;
 vPress=0.;
 for(int i=0;i<4;i++){
   vec3 q=position-uDents[i].xyz;
   vPress+=uDents[i].w*exp(-dot(q,q)*22.);
 }
 vPress=min(vPress,1.);
 float lift=-vPress*.048;
 #ifdef MOSS
   lift+=(noise3(position*9.)-.5)*.065+hash3(floor(position*173. + .5))*.029;
 #elif defined(SNOW)
   lift+=(noise3(position*8.)-.5)*.032+(hash3(floor(position*173. + .5))-.5)*.012;
 #else
   lift+=.012*sin(position.x*9.+uClock)*sin(position.y*8.+position.z*4.+uClock*.7);
 #endif
 vec3 world=(modelMatrix*vec4(position+lift*normal,1.)).xyz;
 vN=normalize(transpose(mat3(viewMatrix))*normalMatrix*normal);
 #ifdef HONEY
   world.y-=.032*(1.-abs(vN.y));
 #endif
 vW=clamp(world,-uRoom+.002,uRoom-.002);
 gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);
}`;

const fragment = shared + /* glsl */`
uniform mat3 normalMatrix;
void main(){
 vec3 V=normalize(cameraPosition-vW), L=normalize(vec3(-.36,1.,.38));
 vec3 N=normalize(vN);
 vec3 face=cross(dFdx(vW),dFdy(vW));
 if(dot(face,face)>1.e-16) N=normalize(mix(N,normalize(face),.34));
 float rim=1.-clamp(dot(V,N),0.,1.);
 float light=clamp(.47+.53*dot(L,N),0.,1.);
 float grain=noise3(vP*83.);
 vec3 col;
`;

type Kind = 'MOSS' | 'SNOW' | 'HONEY';

/** Local pressure follows the struck bit of material. Detached matter lives
 * in room space, so it can tumble, slide and settle independently. */
export function garden(ctx: SkinContext, kind: Kind, shade: string, tint: number): Skin {
  const snow = kind === 'SNOW', honey = kind === 'HONEY';
  const dents = Array.from({length:4}, () => new THREE.Vector4(0,0,0,0));
  const clock = { value:0 };
  const material = new THREE.ShaderMaterial({
    defines: { [kind]: 1 },
    uniforms: { uClock:clock, uRoom:{ value:ctx.half }, uDents:{ value:dents } },
    vertexShader, fragmentShader: fragment + shade + `
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const object = new THREE.Mesh(denseRoundedBox(ctx.size,ctx.radius,honey ? 32 : ctx.quality === 0 ? 30 : 46), material);
  const bits = Array.from({length:honey ? 32 : 128}, () => ({
    p:new THREE.Vector3(), v:new THREE.Vector3(), life:0, size:0, spin:0, grounded:false,
  }));
  const geo = honey ? new THREE.SphereGeometry(1,12,8) : new THREE.IcosahedronGeometry(1,0);
  const mat = new THREE.MeshStandardMaterial({
    color: honey ? 0xf88a0a : snow ? 0xb1d3f6 : 0x759e3d, roughness:honey ? .13 : .85,
  });
  const motes = new THREE.InstancedMesh(geo,mat,bits.length+(honey ? 100 : 0));
  motes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  motes.count=0;
  motes.frustumCulled=false;
  // Contact shadows fade in as each piece approaches the floor.
  const shadowGeo=new THREE.PlaneGeometry(2,2);
  shadowGeo.rotateX(-Math.PI/2);
  const shadowMat=new THREE.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader: `
      varying vec2 disc;
      void main(){
        disc=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 disc;
      void main(){
        float falloff=max(0.,1.-dot(disc,disc));
        gl_FragColor=vec4(.07,.06,.07,.38*falloff*falloff);
      }`,
  });
  const shadows=new THREE.InstancedMesh(shadowGeo,shadowMat,bits.length);
  shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shadows.count=0;
  shadows.frustumCulled=false;
  ctx.scene.add(motes,shadows);
  const stamp=new THREE.Object3D(), room=ctx.half;
  const tangent = new THREE.Vector3(), up = new THREE.Vector3(0,1,0);
  const tintScale = new THREE.Color();
  let next=0, slot=0;
  const cooldown=new Map<string,number>();
  function clear(){
    for(const b of bits) b.life=0;
    motes.count=shadows.count=0;
    cooldown.clear();
  }
  return {
    object, color:new THREE.Color(tint), shadow:honey ? .58 : .96, caustic:honey ? .48 : 0,
    resize:clear,
    update({body,dt,time,quality,reducedMotion}){
      if(!reducedMotion) clock.value+=dt;
      for(const d of dents) d.w*=Math.exp(-dt*(snow ? .29 : honey ? 3.4 : 1.15));
      for(const h of body.hits){
        if(h.speed<.65 || time<(cooldown.get(h.surface)??0))continue;
        cooldown.set(h.surface,time+.14);
        const strength=Math.min(1,.22+h.speed*.15);
        dents[slot++%4].set(h.localPoint.x,h.localPoint.y,h.localPoint.z,strength);
        const n=Math.ceil((honey ? 6 : snow ? 46 : 20)*strength*(reducedMotion ? .25 : .6+.2*quality));
        for(let i=0;i<n;i++){
          const b=bits[next++%bits.length];
          b.size=(.28+.88*Math.random())*(snow ? .031 : honey ? .042 : .04);
          b.p.copy(h.point).addScaledVector(h.normal,b.size);
          b.v.randomDirection().multiplyScalar(strength*(.4+Math.random())*(honey ? .6 : 1.7));
          if(honey) {
            b.v.addScaledVector(h.normal,Math.abs(b.v.dot(h.normal))+.17);
          } else {
            // A compacting impact ejects a skirt of powder and torn tufts
            // along the wall. A normal-directed burst hides inside the cube.
            b.v.addScaledVector(h.normal,-b.v.dot(h.normal)).normalize();
            b.v.multiplyScalar((.8+Math.random()*1.9)*strength);
            b.v.addScaledVector(h.normal,.12+Math.random()*.47);
          }
          b.v.addScaledVector(h.tangent,.17);
          b.life=(snow ? 5 : honey ? 3.5 : 3)+Math.random();
          b.grounded=false;
          b.spin=Math.random()*6;
        }
      }
      // At separation a portion of the thinning neck falls from its lowest
      // point and takes the outgoing motion of the cube with it.
      if(honey && !reducedMotion) for(const c of body.contactList){
        if(!c.released || c.front || c.stretch<.09)continue;
        const b=bits[next++%bits.length];
        b.size=.046;
        b.p.lerpVectors(c.anchor,c.attachPoint,.5);
        b.p.y-=.086*c.stretch;
        b.v.copy(body.vel).multiplyScalar(.32).addScaledVector(c.normal,.08);
        b.life=3.8;
        b.grounded=false;
        b.spin=Math.random()*6;
      }
      let count=0, shadowCount=0;
      for(const b of bits){
        if(b.life<=0)continue;
        b.life-=dt;
        if(b.life<=0)continue;
        if(!b.grounded){
          if(kind==='MOSS') b.v.x+=dt*1.8*Math.sin(time*8+b.spin);
          b.v.y-=dt*(honey ? 6 : snow ? 3.8 : 2.5);
          b.v.multiplyScalar(Math.exp(-dt*(honey ? .4 : 1.35)));
          b.p.addScaledVector(b.v,dt);
          b.p.x=THREE.MathUtils.clamp(b.p.x,-room.x+b.size,room.x-b.size);
          b.p.z=THREE.MathUtils.clamp(b.p.z,-room.z+b.size,room.z-b.size);
          b.p.y=Math.min(room.y-b.size,b.p.y);
          b.grounded=b.p.y<=-room.y+b.size;
        }
        const r=b.size*THREE.MathUtils.smoothstep(b.life,0,.85);
        stamp.position.copy(b.p);
        if(b.grounded){
          const height=r*(honey ? .27 : snow ? .64 : .18);
          stamp.rotation.set(0,b.spin,0);
          stamp.position.y=-room.y+height;
          stamp.scale.set(r*1.48,height,r);
        }else{
          stamp.rotation.set(kind==='MOSS' ? b.life*5 : 0,b.spin,honey ? 0 : b.life*4);
          stamp.scale.set(r,honey ? 1.55*r : snow ? r : .25*r,kind==='MOSS' ? r*1.55 : r);
        }
        stamp.updateMatrix();
        if(kind==='MOSS') {
          tintScale.setRGB(.45+.55*Math.sin(b.spin)**2,.5+.5*Math.sin(b.spin)**2,.64);
          motes.setColorAt(count,tintScale);
        }
        motes.setMatrixAt(count++,stamp.matrix);
        const fade=b.grounded ? 1 : 1-THREE.MathUtils.smoothstep(b.p.y+room.y-r,0,.14);
        if(fade>0){
          stamp.position.y=-room.y+.002;
          stamp.rotation.set(0,b.spin,0);
          stamp.scale.set(r*2.6*fade,1,r*1.95*fade);
          stamp.updateMatrix();
          shadows.setMatrixAt(shadowCount++,stamp.matrix);
        }
      }
      shadows.count=shadowCount;
      shadows.instanceMatrix.needsUpdate=true;
      // A tapering catenary neck pulls from the original adhesive patch.
      if(honey) for(const c of body.contactList){
        if(!c.attached||c.front||c.stretch<.02)continue;
        for(let i=0;i<20;i++){
          const t=i/19, arch=t*(1-t)*4;
          stamp.position.lerpVectors(c.anchor,c.attachPoint,t);
          stamp.position.y=Math.max(-room.y+.003,stamp.position.y-.086*c.stretch*arch);
          // Align overlapping ellipsoids with the sagging centreline. Even
          // elongated strands stay connected when the cube moves quickly.
          tangent.subVectors(c.attachPoint,c.anchor);
          tangent.y-=.344*c.stretch*(1-2*t);
          const r=.053-.035*c.stretchRatio+.082*(1-arch);
          stamp.scale.set(r,Math.max(r,tangent.length()*.12),r);
          stamp.quaternion.setFromUnitVectors(up,tangent.normalize());
          stamp.updateMatrix();
          motes.setMatrixAt(count++,stamp.matrix);
        }
      }
      motes.count=count;
      motes.instanceMatrix.needsUpdate=true;
      if(motes.instanceColor) motes.instanceColor.needsUpdate=true;
    },
    dispose(){
      ctx.scene.remove(motes,shadows);
      shadows.dispose(); shadowGeo.dispose(); shadowMat.dispose();
      motes.dispose();
      geo.dispose(); mat.dispose();
      object.geometry.dispose(); material.dispose();
    },
  };
}
