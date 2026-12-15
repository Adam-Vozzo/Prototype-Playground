import * as THREE from 'three';

// One batch for the ballistic spray and the slower foam caught in its wake.
// Seed and age travel with each parcel so its glints and folds survive pool compaction.
const capacity = 1600;
const budget = [350, 680, 1050];
const vertexShader = /* glsl */ `
attribute vec4 aHead;
attribute vec4 aVelocity;
attribute vec2 aPhase;
varying vec2 vUv;
varying float vAlpha, vMist, vPhase;
void main(){
  vec3 p=(viewMatrix*vec4(aHead.xyz,1.)).xyz;
  vec2 flow=(mat3(viewMatrix)*aVelocity.xyz).xy;
  float speed=length(flow);
  vec2 dir=speed>.001 ? flow/speed : vec2(0.,1.);
  float tail=1.-uv.y;
  vMist=1.-smoothstep(.0022,.0048,aHead.w);
  vPhase=aPhase.x+5.*aPhase.y;
  float curl=sin(vPhase);
  float len=aHead.w*2.2+min(.085,speed*(.0025+.46*aHead.w))*(.85+.33*curl);
  float loft=smoothstep(0.,.32,aPhase.y);
  float cloud=.028+.018*curl+.025*loft;
  len=mix(len,cloud*2.+.015*speed,vMist);
  float width=mix(aHead.w,cloud,vMist);
  p.xy+=dir*len*(.31-tail)+vec2(-dir.y,dir.x)*position.x*width;
  vUv=uv;
  vAlpha=aVelocity.w;
  gl_Position=projectionMatrix*vec4(p,1.);
}
`;
const fragmentShader = /* glsl */ `
varying vec2 vUv;
varying float vAlpha, vMist, vPhase;
void main(){
  float t=vUv.y;
  float x=vUv.x*2.-1.;
  float bend=sin(vPhase+4.*t);
  x+=bend*.27*(1.-t);
  float width=sqrt(max(0.,4.*t*(1.-t)))*(.36+.71*t);
  float mask=1.-smoothstep(.40*width,width+.01,abs(x));
  // A shaded underside keeps individual flashes legible against the white room.
  float glint=exp(-24.*(x+.20)*(x+.20))*smoothstep(.43,.87,t);
  vec3 c=mix(vec3(.26,.31,.32),vec3(1.5,1.58,1.61),smoothstep(.3,.85,t));
  c+=vec3(1.75)*glint;
  float froth=sin(11.*x+vPhase+2.*bend)*sin(17.*t-2.*vPhase+3.*x);
  float haze=max(0.,1.-x*x-4.*(t-.5)*(t-.5));
  float foam=haze*haze*(.23+.12*froth+.06*bend);
  c=mix(c,vec3(1.64,1.70,1.73),vMist);
  gl_FragColor=vec4(c,vAlpha*mix(mask*(.44+.52*t),foam,vMist));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function waterSpray(scene: THREE.Group, half: THREE.Vector3) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0, 1,0,0, -1,1,0, 1,1,0],3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0, 1,0, 0,1, 1,1],2));
  geo.setIndex([0,2,1,2,3,1]);
  const buffer = () => new THREE.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(THREE.DynamicDrawUsage);
  const heads=buffer(), velocities=buffer();
  const phases=new THREE.InstancedBufferAttribute(new Float32Array(capacity*2),2).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aPhase',phases);
  geo.setAttribute('aHead',heads);
  geo.setAttribute('aVelocity',velocities);
  geo.instanceCount=0;
  const material=new THREE.ShaderMaterial({vertexShader,fragmentShader,transparent:true,depthWrite:false});
  const mesh=new THREE.Mesh(geo,material);
  mesh.frustumCulled=false;
  mesh.renderOrder=4;
  scene.add(mesh);
  const pool=Array.from({length:capacity},()=>({
    p:new THREE.Vector3(), v:new THREE.Vector3(), age:0, life:0, radius:0, drag:0, seed:0, wet:false
  }));
  let cursor=0, active=false;
  const radial=new THREE.Vector3(), tangent=new THREE.Vector3();
  const rand=Math.random;
  return {
    burst(point:THREE.Vector3, n:THREE.Vector3, slide:THREE.Vector3, speed:number, tier:number){
      active=true;
      const power=Math.min(1,speed/5);
      const jets=Math.ceil(9+power*23);
      const count=Math.ceil(budget[tier]*power/jets);
      const rotation=rand()*Math.PI*2;
      for(let j=0;j<jets;j++){
        const angle=rotation+6.283*(j+rand()*.6)/jets;
        // A rolling crest sweeps around the impact patch. Its heavier front
        // shoots into the room while the back curls around the wall normal.
        const crest=.5+.5*Math.sin(3*angle+rotation);
        radial.set(n.y,n.z,n.x);
        tangent.crossVectors(n,radial);
        radial.multiplyScalar(Math.cos(angle)).addScaledVector(tangent,Math.sin(angle));
        tangent.crossVectors(n,radial);
        const reach=.18+rand()*.32;
        const across=(.65+rand()*3.2)*power;
        const kick=(.65+rand()*4.1+crest*2.55)*power;
        const lag=.05*(1-crest)+.025*rand();
        for(let k=0;k<count;k++){
          const b=pool[cursor];
          cursor=(cursor+1)%capacity;
          const f=k/count, jitter=.04+.39*f;
          b.seed=rand()*Math.PI*2;
          b.age=-lag-.105*f;
          b.life=.58+rand()*.86;
          b.radius=(.0024+.012*(1-f)**2.7)*(.60+rand()*.83);
          b.drag=.36+f*f*2.4;
          b.wet=false;
          b.p.copy(point).addScaledVector(n,.045+rand()*.21)
            .addScaledVector(radial,reach+rand()*.12).addScaledVector(tangent,jitter*(rand()-.5));
          b.v.copy(n).multiplyScalar(kick*(1.12-.32*f)+jitter*rand())
            .addScaledVector(radial,across*(1.16-.45*f)+jitter*rand())
            .addScaledVector(tangent,power*(.5+crest*1.4-2.7*f)+jitter*4*(rand()-.5)).addScaledVector(slide,.14);
          b.v.y+=power*(1-Math.abs(n.y))*(.4+rand()*1.6);
        }
      }
    },
    update(dt:number){
      if(!active)return;
      let count=0;
      active=false;
      for(const b of pool){
        if(!b.life)continue;
        b.age+=dt;
        if(b.age>=b.life){b.life=0;continue;}
        active=true;
        if(b.age<0)continue;
        const h=Math.min(dt,b.age), {p,v}=b;
        // Small eddies carry the slower mist across the ballistic jets.
        const drift=Math.min(1,b.drag*.53)*h;
        if(!b.wet){
          v.x+=drift*3.8*Math.sin(p.z*6.+p.y*3.-b.age*7.);
          v.z+=drift*3.8*Math.cos(p.x*5.-p.y*4.+b.age*6.);
        }
        // Fine spray hangs in the air and rolls with the passing crest.
        const mist=1-THREE.MathUtils.smoothstep(b.radius,.0022,.0048);
        v.y-=h*(7.5-(b.wet ? 0 : mist*4.6));
        v.multiplyScalar(Math.exp(-h*b.drag));
        p.addScaledVector(v,h);
        // Redirect momentum along the struck surface, letting the wash
        // run down walls and fan out along the floor without leaving stamps.
        for(const axis of axes){
          const bound=half[axis]-.009;
          if(Math.abs(p[axis])<=bound)continue;
          const sign=Math.sign(p[axis]);
          p[axis]=sign*bound;
          if(v[axis]*sign<=0)continue;
          if(axis==='z' && sign>0){v.z*=-.33;continue;}
          // Some of the leading spray kicks up once on landing.
          let rebound=0;
          if(axis==='y' && sign<0 && !b.wet){
            const spread=-v.y*.52, a=rand()*6.283;
            if (spread>.9 && rand()<.38) rebound=spread*(.36+rand()*.58);
            v.x+=spread*Math.cos(a);
            v.z+=spread*Math.sin(a);
          }
          b.wet=true;
          v[axis]=rebound;
          b.drag=2.15;
        }
        const fade=1-THREE.MathUtils.smoothstep(b.age/b.life,.30,1);
        const strength=b.wet ? .62*Math.min(1,v.length()*1.7) : 1;
        heads.setXYZW(count,p.x,p.y,p.z,b.radius*(b.wet?1.48:1));
        velocities.setXYZW(count,v.x,v.y,v.z,fade*strength);
        phases.setXY(count,b.seed,b.age);
        count++;
      }
      geo.instanceCount=count;
      if(count)heads.needsUpdate=velocities.needsUpdate=phases.needsUpdate=true;
    },
    clear(){
      if(!active)return;
      for(const b of pool)b.life=0;
      geo.instanceCount=0;
      active=false;
    },
    dispose(){scene.remove(mesh);geo.dispose();material.dispose();},
  };
}
const axes=['x','y','z'] as const;
