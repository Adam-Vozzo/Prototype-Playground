import * as THREE from 'three';
import type { Skin, SkinContext } from './types';

// Each star has an inclined orbit. Evaluate past positions along a ribbon
// so the tail stays curved even when the display skips frames.
function swarm() {
  const geo = new THREE.InstancedBufferGeometry();
  const vertices: number[] = [], indices: number[] = [];
  for(let i=0; i<=12; i++) {
    vertices.push(i/12,-1,0, i/12,1,0);
    const a=i*2;
    if(i) indices.push(a-2,a-1,a,a-1,a+1,a);
  }
  // A separate camera-facing corona shares the exact ribbon head and seed.
  // A ribbon alone vanishes when a star travels almost straight at the camera.
  const head=vertices.length/3;
  vertices.push(2,-1,0,4,-1,0,2,1,0,4,1,0);
  indices.push(head,head+1,head+2,head+2,head+1,head+3);
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setIndex(indices);
  const seeds = new Float32Array(256*4);
  for(let i=0;i<seeds.length;i++) seeds[i]=Math.random();
  geo.setAttribute('seed',new THREE.InstancedBufferAttribute(seeds,4));
  return geo;
}

const vertexShader = /* glsl */ `
  attribute vec4 seed;
  uniform float elapsed, strength;
  uniform vec3 origin, nucleus, bounds, normalIn;
  varying vec2 uvTrail;
  varying float power;
  varying vec3 hue;
  vec3 path(float t) {
    float radius=(.56+.85*seed.x)*strength;
    float travel=(1.-exp(-t*(5.4+seed.z*3.)))*radius;
    float branch=step(.5,seed.w)*3.14159;
    float phase=branch+seed.x*3.7+seed.y*.78+(2.9+seed.y*2.4)*t;
    float tilt=(seed.z-.5)*1.7;
    vec3 orbit=vec3(cos(phase),sin(phase)*cos(tilt),sin(phase)*sin(tilt));
    orbit.y+=.24*orbit.x;
    float pull=smoothstep(.08,1.45,t);
    float fall=1.-smoothstep(1.03+seed.y*.54,2.+seed.y*.45,t);
    vec3 focus=mix(origin+normalIn*(1.-exp(-4.*t))*.66,nucleus,pull);
    // Lift the near arm through the glass while its counterpart dives behind.
    orbit.z+=.4*cos(phase+.85);
    vec3 w=focus+orbit*travel*fall;
    // Fold trajectories back into the box when the expanding arms reach glass.
    vec3 limit=bounds-.025;
    return clamp(w-2.*sign(w)*max(abs(w)-limit,vec3(0.)),-limit,limit);
  }
  void main(){
    float t=max(0.,elapsed-.135*seed.z);
    bool head=position.x>1.5;
    float u=head ? 0. : position.x;
    float past=max(0.,t-u*(.025+.16*seed.z*seed.z));
    vec3 w=path(past);
    vec3 dir=path(past+.003)-w;
    vec3 perp=cross(dir,cameraPosition-w);
    perp*=inversesqrt(max(dot(perp,perp),1.e-12));
    float size=.009+.022*pow(seed.y,4.);
    float breadth=size*(.4+.88*exp(-u*u*95.))*(1.-u);
    if(head){
      vec2 corner=position.xy-vec2(3.,0.);
      w+=transpose(mat3(viewMatrix))*vec3(corner*size*3.6,0.);
    }else{
      w+=perp*position.y*breadth;
      if(u<.01) w+=dir*inversesqrt(max(dot(dir,dir),1.e-10))*size;
    }
    hue=mix(vec3(.18,.54,1.),vec3(1.,.18,.62),seed.z);
    if(seed.x>.77) hue=vec3(1.,.57,.095);
    uvTrail=position.xy;
    power=smoothstep(0.,.06,t)*(1.-smoothstep(1.44+seed.y*.4,2.+seed.y*.45,t));
    gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
  }
`;
const fragmentShader = /* glsl */ `
  varying vec2 uvTrail;
  varying vec3 hue;
  varying float power;
  void main(){
    float u=uvTrail.x, v=abs(uvTrail.y);
    float core=(1.-smoothstep(.05,.63,v))*exp(-22.*u);
    vec3 col=mix(hue,vec3(1.,.95,.88),core);
    gl_FragColor=vec4(col,power*(1.-u)*(1.-smoothstep(.32,1.,v)));
    if(u>1.5){
      vec2 q=abs(uvTrail-vec2(3.,0.));
      float d=length(q);
      float glow=exp(-4.*d*d);
      float hot=1.-smoothstep(.08,.29,d);
      float spike=(1.-smoothstep(.005,.085,min(q.x,q.y)))*(1.-smoothstep(.14,.93,d));
      float mask=clamp(hot+.47*glow+.75*spike,0.,1.);
      gl_FragColor=vec4(mix(hue,vec3(1.,.97,.91),hot+.32*spike),mask*power);
    }
    #include <colorspace_fragment>
  }
`;

// Triangulate a chipped disk of wall. The outside faces start coplanar;
// the dark, violet-lit interior becomes exposed as they tumble free.
function rubble() {
  const vertices:number[]=[], offsets:number[]=[], colors:number[]=[];
  const rings=[ [new THREE.Vector3()] ];
  const count=12;
  for(let j=1;j<=3;j++) {
    const ring:THREE.Vector3[]=[];
    for(let i=0;i<count;i++){
      const a=(i+j*.42)*Math.PI*2/count;
      const r=.21*j+(j===3 ? 0 : .115*(Math.random()-.5));
      ring.push(new THREE.Vector3(Math.cos(a)*r,Math.sin(a)*r,0));
    }
    rings.push(ring);
  }
  const piece=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3)=>{
    const center=a.clone().add(b).add(c).multiplyScalar(1/3);
    const tip=center.clone();
    tip.z=-.04-.085*Math.random();
    const speed=Math.random();
    for(const [i,v] of [a,b,c,a,tip,b,b,tip,c,c,tip,a].entries()){
      vertices.push(v.x-center.x,v.y-center.y,v.z);
      offsets.push(center.x,center.y,speed);
      colors.push(...(i<3 ? [.86,.84,.94] : i<6 ? [.11,.058,.28] : i<9 ? [.38,.17,.75] : [.21,.13,.43]));
    }
  };
  for(let i=0;i<count;i++){
    const k=(i+1)%count;
    piece(rings[0][0],rings[1][i],rings[1][k]);
    for(let j=1;j<3;j++){
      piece(rings[j][i],rings[j+1][i],rings[j+1][k]);
      piece(rings[j][i],rings[j+1][k],rings[j][k]);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('centerSeed',new THREE.Float32BufferAttribute(offsets,3));
  geometry.setAttribute('tint',new THREE.Float32BufferAttribute(colors,3));
  return geometry;
}

const shardVertex=/* glsl */ `
  attribute vec3 centerSeed,tint;
  varying vec3 vColor;
  uniform float elapsed,strength;
  uniform vec3 bounds;
  mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  void main(){
    vec2 offset=centerSeed.xy;
    float s=centerSeed.z;
    float t=max(0.,elapsed-.28*length(offset));
    float lift=(1.-exp(-t*6.))*(1.-smoothstep(.56+s*.28,1.58,t));
    vec3 p=position;
    p.yz=spin(lift*(2.+s*7.))*p.yz;
    p.xy=spin(lift*5.*s)*p.xy;
    p*=1.-.49*lift;
    p.xy+=spin(lift*(s-.5)*1.75)*offset*(1.+lift*1.16);
    p.z+=lift*(.3+1.1*s);
    vec3 w=(modelMatrix*vec4(p*strength,1.)).xyz;
    w=clamp(w,-bounds+.001,bounds-.001);
    vColor=tint*(.14+.63*abs(cos(lift*(2.+s*7.))))*(1.-.95*smoothstep(1.12,1.66,elapsed));
    gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
  }
`;

export function supernova(ctx:SkinContext,core:Skin):Skin{
  const dust=swarm(), chips=rubble();
  const forward=new THREE.Vector3(0,0,1);
  const pool=Array.from({length:2},()=>{
    const uniforms={
      elapsed:{value:3}, strength:{value:0}, bounds:{value:ctx.half},
      origin:{value:new THREE.Vector3()}, normalIn:{value:new THREE.Vector3()},
      nucleus:{value:new THREE.Vector3()},
    };
    const stars=new THREE.Mesh(dust,new THREE.ShaderMaterial({
      uniforms,vertexShader,fragmentShader,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    }));
    stars.material.forceSinglePass=true;
    const pieces=new THREE.Mesh(chips,new THREE.ShaderMaterial({
      uniforms,vertexShader:shardVertex,side:THREE.DoubleSide,
      fragmentShader:`varying vec3 vColor;
        void main(){
          gl_FragColor=vec4(vColor,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    stars.frustumCulled=pieces.frustumCulled=false;
    stars.visible=pieces.visible=false;
    ctx.scene.add(stars,pieces);
    return {stars,pieces,uniforms};
  });
  let slot=0, cooldown=0;
  function clear(){
    for(const b of pool){
      b.stars.visible=b.pieces.visible=false;
      b.uniforms.elapsed.value=3;
    }
    cooldown=0;
  }
  return {
    ...core,
    update(frame){
      core.update(frame);
      if(frame.reducedMotion){clear();return;}
      const {body,dt,quality}=frame;
      cooldown-=dt;
      dust.instanceCount=quality===0?120:quality===1?190:256;
      for(const b of pool){
        const age=b.uniforms.elapsed.value+=dt;
        b.uniforms.nucleus.value.copy(body.pos);
        b.stars.visible=age<2.5;
        b.pieces.visible=age<1.77;
      }
      const strongest=body.hits.reduce<(typeof body.hits)[number]|undefined>(
        (best,h)=>!best || h.speed>best.speed ? h : best,undefined);
      if(strongest && strongest.speed>=.62 && cooldown<=0) {
        const hit=strongest;
        cooldown=.26;
        const {uniforms,stars,pieces}=pool[slot++%pool.length];
        uniforms.elapsed.value=0;
        uniforms.strength.value=Math.min(1.12,.57+.124*hit.speed);
        uniforms.normalIn.value.copy(hit.normal);
        // The first star and the material rupture share one impact point.
        body.localToWorld(hit.localPoint,uniforms.origin.value);
        uniforms.origin.value.lerp(hit.point,.72).addScaledVector(hit.normal,.022);
        pieces.position.copy(hit.point).addScaledVector(hit.normal,.006);
        pieces.quaternion.setFromUnitVectors(forward,hit.normal);
        stars.visible=pieces.visible=true;
        ctx.shake(.68*uniforms.strength.value);
      }
    },
    resize(room){clear();core.resize?.(room);},
    dispose(){
      for(const {stars,pieces} of pool){
        ctx.scene.remove(stars,pieces);
        stars.material.dispose();
        pieces.material.dispose();
      }
      chips.dispose();dust.dispose();core.dispose();
    },
  };
}
