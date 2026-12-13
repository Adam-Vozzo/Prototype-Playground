import * as THREE from 'three';
import { snowSurface, powderWake } from './snowSurface';
import { denseRoundedBox } from './soft';
import type { SkinContext, Skin } from './types';

const shared = /* glsl */`
uniform vec4 uDents[4];
uniform float uClock;
uniform vec3 uRoom;
#ifdef HONEY
 uniform vec4 uAnchor;
 varying float vPull;
#endif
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
#ifdef SNOW
 attribute float wear;
#endif
void main(){
 vP=position;
 vPress=0.;
 #ifdef MOSS
   const float falloff=10.;
 #else
   const float falloff=22.;
 #endif
 for(int i=0;i<4;i++){
   vec3 q=position-uDents[i].xyz;
   vPress+=uDents[i].w*exp(-dot(q,q)*falloff);
 }
 vPress=min(vPress,1.);
 float lift=-vPress*.048;
 #ifdef MOSS
   lift-=.12*vPress;
   lift+=(noise3(position*9.)-.5)*.11+hash3(floor(position*173. + .5))*.044;
 #elif defined(SNOW)
   vPress=max(vPress,min(1.,wear*2.6));
   lift=(noise3(position*8.)-.5)*.062+(hash3(floor(position*173. + .5))-.5)*.023;
 #else
   lift-=.08*vPress;
   lift+=.012*sin(position.x*9.+uClock)*sin(position.y*8.+position.z*4.+uClock*.7);
 #endif
 vec3 world=(modelMatrix*vec4(position+lift*normal,1.)).xyz;
 vN=normalize(transpose(mat3(viewMatrix))*normalMatrix*normal);
 #ifdef HONEY
   vec3 pend=world-modelMatrix[3].xyz;
   float bottom=smoothstep(.08,.4,-pend.y);
   float bead=exp(-51.*dot(pend.xz-vec2(.23,.18),pend.xz-vec2(.23,.18)));
   float weight=.105+.042*sin(uClock*1.42);
   world.xz+=pend.xz*(bottom*.10-.048);
   world.y-=.036*(1.-abs(vN.y))+bottom*bead*weight;
   vN=normalize(vN+vec3(pend.x-.23,0.,pend.z-.18)*bottom*bead*weight*92.);
   // Draw the neck out of the existing surface. Map a cone of directions
   // onto a sagging taper, keeping its shoulder and reflections continuous.
   vec3 centre=modelMatrix[3].xyz;
   vec3 delta=uAnchor.xyz-centre;
   float len=max(.001,length(delta));
   vec3 axis=delta/len;
   vec3 rel=world-centre;
   float along=dot(rel,axis);
   vec3 radial=rel-axis*along;
   float angle=length(normalize(rel)-axis);
   float t=1.-smoothstep(.085,.76,angle);
   float pull=uAnchor.w*smoothstep(.34,.72,len);
   vPull=t*pull;
   float sag=4.*t*(1.-t);
   world+=axis*(len-along)*vPull;
   world-=radial*pull*(.66*sag+.25*t);
   world.y-=pull*sag*min(.19,.13*len);
   // The surface normal turns outwards along the stretched neck.
   vN=normalize(mix(vN,normalize(radial+.001*axis),pull*smoothstep(.0,.35,t)*(1.-smoothstep(.87,1.,t))));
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
 if(dot(face,face)>1.e-16) N=normalize(mix(N,normalize(face),.34+.45*vPress));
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
  const anchor = new THREE.Vector4(0,0,0,0);
  let releaseAge=1;
  const clock = { value:0 };
  const material = new THREE.ShaderMaterial({
    defines: { [kind]: 1 },
    uniforms: { uAnchor:{value:anchor}, uClock:clock, uRoom:{ value:ctx.half }, uDents:{ value:dents } },
    vertexShader, fragmentShader: fragment + shade + `
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const object = new THREE.Mesh(denseRoundedBox(ctx.size,ctx.radius,honey ? 56 : ctx.quality === 0 ? 30 : 46), material);
  const wake = snow ? powderWake(ctx.scene) : null;
  const crust = snow ? snowSurface(object.geometry) : null;
  const bits = Array.from({length:honey ? 64 : snow ? 620 : 224}, () => ({
    p:new THREE.Vector3(), v:new THREE.Vector3(), life:0, size:0, spin:0, grounded:false, base:0, age:0, bounce:0,
  }));
  const geo = honey ? new THREE.SphereGeometry(1,20,14) : new THREE.IcosahedronGeometry(1,ctx.quality>0 ? 1 : 0);
  if(snow) {
    // Uneven, softly lit clumps rather than identical planar facets.
    const attr=geo.attributes.position;
    for(let i=0;i<attr.count;i++) {
      const x=attr.getX(i), y=attr.getY(i), z=attr.getZ(i);
      const d=1+.16*Math.sin(x*7+z)*Math.cos(y*6-z*3);
      attr.setXYZ(i,x*d,y*d,z*d);
      geo.attributes.normal.setXYZ(i,x,y,z);
    }
  }
  if(kind==='MOSS') {
    // A torn clump carries dark soil underneath and a fringe of shoots.
    const attr=geo.attributes.position;
    const tones=new Float32Array(attr.count*3);
    const tone=new THREE.Color();
    for(let i=0;i<attr.count;i++) {
      const x=attr.getX(i), y=attr.getY(i), z=attr.getZ(i);
      const tuft=.5+.5*Math.sin(x*17+3*y)*Math.cos(z*19-y);
      const d=.77+.43*tuft;
      attr.setXYZ(i,x*d,y*d+Math.max(0,y)*tuft*.66,z*d);
      tone.setHex(y<-.2 ? 0x533c24 : tuft>.6 ? 0xb6ce4c : 0x538428).toArray(tones,i*3);
    }
    geo.setAttribute('color',new THREE.BufferAttribute(tones,3));
  }
  // Use the same absorption, rim and panel highlight on the falling syrup as on its source.
  const mat = honey ? new THREE.ShaderMaterial({
    vertexShader:`
      varying vec3 n, world;
      void main(){
        mat4 m=modelMatrix*instanceMatrix;
        n=normalize(transpose(inverse(mat3(m)))*normal);
        world=(m*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 n, world;
      void main(){
        vec3 N=normalize(n), V=normalize(cameraPosition-world);
        float edge=1.-clamp(dot(N,V),0.,1.);
        vec3 R=reflect(-V,N);
        vec3 col=mix(vec3(.8,.18,.004),vec3(1.,.52,.06),edge+.12*N.y);
        col+=vec3(1.,.76,.24)*pow(edge,3.)*.55;
        col+=vec3(1.6,1.38,.88)*smoothstep(.88,.99,R.y);
        col+=vec3(.51,.24,.03)*pow(max(0.,-R.y),6.);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }) : new THREE.MeshStandardMaterial({
    color: snow ? 0xaccbe6 : 0xffffff, vertexColors:!snow, roughness:.91,
  });
  const motes = new THREE.InstancedMesh(geo,mat,bits.length);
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
  const tintScale = new THREE.Color();
  let next=0, slot=0, shed=0, shedCredit=0;
  const shedPoint=new THREE.Vector3(), point=new THREE.Vector3(), normal=new THREE.Vector3();
  const lastPress = new Map<string,number>();
  // Height samples are rebuilt each frame from deposited grains. The pile
  // settles as the lower layers melt, and has no stale references after resize.
  const pile = new Float32Array(32*32);
  function spawn(size:number, life:number) {
    const b=bits[next++%bits.length];
    b.size=size; b.life=life;
    b.grounded=false; b.spin=Math.random()*6.28;
    b.age=b.bounce=b.base=0;
    return b;
  }
  const cooldown=new Map<string,number>();
  function clear(){
    for(const b of bits) b.life=0;
    motes.count=shadows.count=0;
    wake?.flush(1);
    anchor.w=0; releaseAge=1;
    cooldown.clear(); lastPress.clear(); shed=shedCredit=0;
  }
  return {
    object, color:new THREE.Color(tint), shadow:honey ? .58 : .96, caustic:honey ? .48 : 0,
    resize:clear,
    fixedUpdate({body}) { if(crust) body.shapeSupport=crust.support; },
    update({body,dt,time,quality,reducedMotion}){
      if(!reducedMotion) clock.value+=dt;
      if(honey) {
        const c=body.contactList.find(c=>c.attached&&!c.front);
        if(reducedMotion) {anchor.w=0;releaseAge=1;}
        else if(c){
          releaseAge=0;
          anchor.set(c.anchor.x,c.anchor.y,c.anchor.z,1);
        } else {
          releaseAge+=dt;
          anchor.w=1-THREE.MathUtils.smoothstep(releaseAge,.16,.65);
        }
      }
      for(const d of dents) d.w*=Math.exp(-dt*(snow ? .29 : honey ? 2.1 : .38));
      crust?.recover(dt);
      for(const h of body.hits){
        if(h.speed<.48 || time<(cooldown.get(h.surface)??0))continue;
        cooldown.set(h.surface,time+.19);
        const strength=Math.min(1,.36+h.speed*.205)*(reducedMotion ? .55 : 1);
        if(!reducedMotion) ctx.shake(strength*(snow ? .47 : .19));
        const removed=crust?.crush(h.localPoint,strength,false);
        if(removed) {
          shedPoint.copy(h.localPoint).multiplyScalar(1-.23*strength);
          shed=.9*Math.sqrt(removed);
        }
        lastPress.set(h.surface,time+.16);
        dents[slot++%4].set(h.localPoint.x,h.localPoint.y,h.localPoint.z,strength);
        const budget = snow ? 196*Math.sqrt(removed ?? 0)*(quality===0 ? .66 : 1) : honey ? 4 : 67;
        const n=Math.ceil(budget*strength*(reducedMotion ? .24 : .60+.2*quality));
        for(let i=0;i<n;i++){
          const r=snow ? (i%17===0 ? .045+.041*Math.random() : .008+.025*Math.random()**2) :
            (.32+.9*Math.random())*(honey ? .06 : .055);
          const b=spawn(r,(snow ? 5 : honey ? 5.5 : 3)+Math.random());
          if(removed && crust) body.localToWorld(crust.sample(point),b.p);
          else b.p.copy(h.point).addScaledVector(h.normal,b.size);
          b.v.randomDirection().multiplyScalar(strength*(.4+Math.random())*(honey ? .6 : 1.7));
          if(honey) {
            b.v.addScaledVector(h.normal,Math.abs(b.v.dot(h.normal))+.17);
            b.v.y+=Math.random()*1.55*strength;
            b.v.z+=Math.sin(i*2.4)*strength*1.52;
            if(i%2===0) {
              b.v.y-=1.45;
            }
          } else {
            // A compacting impact ejects a skirt of powder and torn tufts
            // along the wall. A normal-directed burst hides inside the cube.
            b.v.addScaledVector(h.normal,-b.v.dot(h.normal)).normalize();
            b.v.multiplyScalar((1.5+Math.random()*3.3)*strength);
            if(!snow) {
              // Cohesive moss clumps slide along the wall before curling away.
              b.v.multiplyScalar(1.32);
              b.v.y+=strength*.94;
            }
            if(snow && r>.048) b.v.multiplyScalar(.64);
            if(snow && h.normal.y>.5) b.v.y+=Math.random()*2.1*strength;
            b.v.addScaledVector(h.normal,.23+Math.random()*1.35);
          }
          b.v.addScaledVector(h.tangent,.17);

        }
      }
      // A held press keeps grinding material. A freshly fractured patch
      // also sheds from the rotating body for a short time after rebound.
      if (!reducedMotion) {
        for(const c of body.contactList) {
          if(c.front || !c.touching || c.duration<.12 || time<(lastPress.get(c.surface)??0)) continue;
          lastPress.set(c.surface,time+(honey ? .19 : .11));
          const ground = crust?.crush(c.localPoint,.64,true) ?? 1;
          if(!ground) continue;
          if(crust) { shedPoint.copy(c.localPoint); shed=Math.min(.42,Math.sqrt(ground)); }
          for(let i=0;i<(snow ? Math.min(9,Math.ceil(ground*104)) : honey ? 1 : 3);i++){
            const b=spawn(honey ? .045 : .011+.033*Math.random(),4);
            if(crust) body.localToWorld(crust.sample(point),b.p);
            else b.p.copy(c.point).addScaledVector(c.normal,b.size);
            b.v.randomDirection().multiplyScalar(honey ? .07 : .92);
            b.v.addScaledVector(c.normal,Math.abs(b.v.dot(c.normal)));
          }
        }
        if(shed>0) {
          shed=Math.max(0,shed-dt);
          shedCredit+=dt*shed*(62+quality*22);
          while(shedCredit>=1) {
            shedCredit--;
            const b=spawn(.009+.027*Math.random(),4);
            body.localToWorld(shedPoint,b.p);
            normal.subVectors(b.p,body.pos).normalize();
            b.v.randomDirection().multiplyScalar(.68).addScaledVector(normal,1.24).addScaledVector(body.vel,.28);
          }
        }
      }
      // At separation a portion of the thinning neck falls from the wall
      // end and takes the outgoing motion of the cube with it.
      if(honey && !reducedMotion) for(const c of body.contactList){
        if(!c.released || c.front || c.stretch<.09)continue;
        const b=spawn(.071,4);
        b.p.copy(c.anchor).addScaledVector(c.normal,b.size);
        b.v.copy(body.vel).multiplyScalar(.32).addScaledVector(c.normal,.08);

      }
      let count=0, shadowCount=0;
      pile.fill(0);
      for(const b of bits){
        if(b.life<=0)continue;
        b.life-=dt; b.age+=dt;
        if(b.life<=0)continue;
        if(!b.grounded){
          if(kind==='MOSS') b.v.x+=dt*1.8*Math.sin(time*8+b.spin);
          const powder=snow && b.size<.034;
          b.v.y-=dt*(honey ? 6 : snow ? (powder ? 3.3 : 7.2) : 2.5);
          b.v.multiplyScalar(Math.exp(-dt*(honey ? .4 : powder ? 2.2 : 1.15)));
          b.p.addScaledVector(b.v,dt);
          if(!honey) {
            if(Math.abs(b.p.x)>room.x-b.size && b.p.x*b.v.x>0) b.v.x*=-.34;
            if(Math.abs(b.p.z)>room.z-b.size && b.p.z*b.v.z>0) b.v.z*=-.34;
          }
          b.p.x=THREE.MathUtils.clamp(b.p.x,-room.x+b.size,room.x-b.size);
          b.p.z=THREE.MathUtils.clamp(b.p.z,-room.z+b.size,room.z-b.size);
          b.p.y=Math.min(room.y-b.size,b.p.y);
          if(b.p.y<=-room.y+b.size && b.v.y<0){
            b.p.y=-room.y+b.size;
            if(snow && b.size>.048 && b.bounce===0 && b.v.y<-.86){
              b.bounce++;
              b.v.multiplyScalar(.38);
              b.v.y*=-.65;
            }else {
              b.grounded=true; b.age=0;
              if(honey) {
                // Coalesce by volume with the nearest overlapping puddle.
                for(const pool of bits){
                  if(pool===b || !pool.grounded || pool.life<=0 || pool.size>.14)continue;
                  if(pool.p.distanceToSquared(b.p)>(1.92*(b.size+pool.size))**2) continue;
                  const total=pool.size**3+b.size**3;
                  pool.p.lerp(b.p,b.size**3/total);
                  pool.size=Math.cbrt(total);
                  pool.life=Math.max(pool.life,b.life);
                  pool.age=Math.min(.23,pool.age);
                  b.life=0;
                  break;
                }
                if(b.life<=0)continue;
              }
            }
          }
        }
        const r=b.size*THREE.MathUtils.smoothstep(b.life,0,.85);
        stamp.position.copy(b.p);
        if(b.grounded){
          const spread=honey ? 1+.87*THREE.MathUtils.smoothstep(b.age,0,.58) : 1;
          const height=r*(honey ? .85/(spread*spread) : snow ? .77 : .51);
          const cell=Math.floor(15.99*(1+b.p.x/room.x))+32*Math.floor(15.99*(1+b.p.z/room.z));
          if(snow) {
            b.base=Math.min(.16,pile[cell]);
            pile[cell]+=height*.8;
          }
          stamp.rotation.set(0,b.spin,0);
          stamp.position.y=-room.y+height+b.base;
          stamp.scale.set(r*(honey ? spread*1.16 : 1.29),height,r*spread);
        }else{
          stamp.rotation.set(kind==='MOSS' ? b.life*5 : 0,b.spin,honey ? 0 : b.life*4);
          stamp.scale.set(r,honey ? (1.02+.11*Math.abs(b.v.y))*r : snow ? r : (.55+.33*Math.sin(b.spin)**2)*r,kind==='MOSS' ? r*1.17 : r);
        }
        if(snow) {
          stamp.scale.x*=1+.29*Math.cos(b.spin*3);
          stamp.scale.z*=1+.24*Math.sin(b.spin);
          if(!reducedMotion && !b.grounded && b.size<.034 && b.spin<(quality===0 ? 1.05 : 2.09))
            wake?.add(b.p,b.age,b.spin);
        }
        stamp.updateMatrix();
        if(snow) {
          tintScale.setScalar(.64+.49*Math.sin(b.spin)**2);
          motes.setColorAt(count,tintScale);
        }
        if(kind==='MOSS') {
          tintScale.setRGB(.19+.77*Math.sin(b.spin)**2,.22+.67*Math.sin(b.spin)**2,.46);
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
      wake?.flush(ctx.renderer.domElement.height);
      shadows.count=shadowCount;
      shadows.instanceMatrix.needsUpdate=true;
      motes.count=count;
      motes.instanceMatrix.needsUpdate=true;
      if(motes.instanceColor) motes.instanceColor.needsUpdate=true;
    },
    dispose(){
      wake?.dispose();
      ctx.scene.remove(motes,shadows);
      shadows.dispose(); shadowGeo.dispose(); shadowMat.dispose();
      motes.dispose();
      geo.dispose(); mat.dispose();
      object.geometry.dispose(); material.dispose();
    },
  };
}
