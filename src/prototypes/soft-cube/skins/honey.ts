import { garden } from './garden';
import * as THREE from 'three';
import type { SkinDef, Skin, SkinContext } from './types';

const shade = /* glsl */`
  // Light travels through a golden core, with layers of trapped gas at
  // different depths. Ray offsets separate the bubbles as the cube turns.
  vec3 dir=normalize(transpose(mat3(viewMatrix))*normalMatrix*normalize(vP+.0001));
  float depth=.26+.94*abs(dot(dir,V))+.15*noise3(vP*4.);
  vec3 beer=exp(-vec3(.47,2.31,10.)*depth);
  col=beer*(.74+.57*light)+vec3(.53,.19,.002)*rim;
  col+=vec3(.38,.14,.005)*pow(1.-light,2.);
  vec3 viewLocal=normalize(transpose(mat3(normalMatrix))*mat3(viewMatrix)*V);
  for(int i=0;i<3;i++){
    vec3 p=(vP-viewLocal*(.037+.067*float(i)))*6.;
    p.y-=uClock*.027;
    vec3 cell=floor(p);
    float seed=hash3(cell);
    vec3 jitter=vec3(hash3(cell+2.),hash3(cell+7.),hash3(cell+21.))-.5;
    vec3 q=fract(p)-.5-.42*jitter;
    float radius=.04+.125*pow(hash3(cell+3.),2.);
    float d=length(q-viewLocal*dot(q,viewLocal))/radius;
    float opacity=(1.-smoothstep(.19,.38,abs(dot(q,viewLocal))))*smoothstep(.49,.73,seed);
    col*=1.-.34*opacity*(1.-smoothstep(.72,1.12,d));
    col+=vec3(1.,.69,.15)*opacity*(1.-smoothstep(.08,.32,abs(d-.88)))*(.46+q.y*2.);
  }
  // Curved light bands under the meniscus and a warm, dense lower edge.
  float band=abs(dot(N,V)-.59+.09*noise3(vP*6.));
  col*=.68+.40*light;
  col+=vec3(.56,.25,.026)*exp(-band*band*220.)*(1.-light);
  vec3 R=reflect(-V,N);
  float panel=(1.-smoothstep(.29,.37,abs(R.x)))*(1.-smoothstep(.31,.36,abs(R.z)))*max(R.y,0.);
  col=mix(col,vec3(1.,.91,.56),.61*pow(rim,3.));
  col+=vec3(1.,.91,.7)*(1.8*panel+.85*pow(max(dot(N,normalize(V+L)),0.),67.));
`;
export default {
  id:'honey',label:'Honey',order:90,
  create(ctx){
    Object.assign(ctx.feel,{mass:1.25,adhesion:.58,adhesionStretch:1.32,adhesionDwell:.47,
      restitution:.1,sink:.32,jellyFreq:9,jellyDamp:.57,stretch:.089,posDamp:.39,posFreq:3.4});
    return peel(ctx,garden(ctx,'HONEY',shade,0xe58d13));
  },
} satisfies SkinDef;

// The wall end creeps down under gravity. The other end travels with the
// original contact patch. Two independently capped halves let the neck break
// cleanly and recoil after the mechanical adhesion has let go.
function peel({half,scene}:SkinContext, skin:Skin):Skin {
  const V=THREE.Vector3;
  const wall=new V(), local=new V(), end=new V(), direction=new V(), a=new V(), b=new V();
  const up=new V(0,1,0), right=new V(1,0,0), point=new V(), normal=new V();
  const material=new THREE.ShaderMaterial({
    side:THREE.DoubleSide,
    vertexShader:`
      varying vec3 n, p;
      void main(){
        n=normal;
        p=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 n,p;
      void main(){
        vec3 N=normalize(n),V=normalize(cameraPosition-p);
        float rim=1.-clamp(abs(dot(N,V)),0.,1.);
        vec3 R=reflect(-V,N);
        vec3 col=mix(vec3(.68,.105,.002),vec3(1.16,.58,.019),rim+.12*N.y);
        col+=vec3(1.63,1.24,.72)*smoothstep(.75,.98,R.y);
        col+=vec3(.54,.19,.01)*pow(max(0.,-R.y),5.);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const rings=18, sides=16, tube=new THREE.BufferGeometry();
  const pos=new THREE.BufferAttribute(new Float32Array((rings+1)*sides*6),3);
  pos.setUsage(THREE.DynamicDrawUsage);
  tube.setAttribute('position',pos);
  const idx:number[]=[];
  for(let j=0;j<2;j++) for(let i=0;i<rings;i++) for(let k=0;k<sides;k++){
    const row=(j*(rings+1)+i)*sides;
    const u=row+k, v=row+(k+1)%sides;
    idx.push(u,v,u+sides,v,v+sides,u+sides);
  }
  tube.setIndex(idx);
  const mesh=new THREE.Mesh(tube,material);
  mesh.visible=mesh.frustumCulled=false;
  scene.add(mesh);
  let free=10, age=0;
  return {
    ...skin,
    update(frame){
      skin.update(frame);
      const {dt,body,reducedMotion}=frame;
      const contact=body.contactList.find(c=>!c.front&&c.touching);
      if(reducedMotion){free=10;mesh.visible=false;return;}
      if(contact){
        if(free>.13 || !mesh.visible || normal.dot(contact.normal)<.99){
          wall.copy(contact.point);
          local.copy(contact.localPoint);
          normal.copy(contact.normal);
          age=0;
        }
        free=0;
      }else free+=dt;
      if(free>=1.18) {mesh.visible=false;return;}
      mesh.visible=true;
      age+=dt;
      // Carry the outlet down the wall so the seam stays visible below the cube.
      if(Math.abs(normal.y)<.5) wall.y=Math.max(-half.y+.09,wall.y-dt*.87*Math.exp(-age*.79));
      body.localToWorld(local,end);
      end.lerp(body.pos,.23);
      direction.subVectors(end,wall);
      const length=direction.length();
      if(length<.001){mesh.visible=false;return;}
      direction.normalize();
      a.crossVectors(direction,Math.abs(direction.y)>.91 ? right : up).normalize();
      b.crossVectors(direction,a);
      const pinch=THREE.MathUtils.smoothstep(free,.48,.91);
      const recoil=THREE.MathUtils.smoothstep(free,.91,1.18);
      for(let j=0;j<2;j++) for(let i=0;i<=rings;i++){
        const f=i/rings;
        const t=j===0 ? .5*f*(1-recoil) : 1-.5*(1-f)*(1-recoil);
        const mid=4*t*(1-t);
        const r=(.155-.082*mid+.055*Math.pow(1-mid,4))*
          (1-pinch*Math.pow(j===0?f:1-f,5))*(1-recoil);
        for(let k=0;k<sides;k++){
          const angle=k*2*Math.PI/sides;
          point.lerpVectors(wall,end,t).addScaledVector(a,r*Math.cos(angle)).addScaledVector(b,r*Math.sin(angle));
          point.y-=mid*(.095+.16*length);
          // Seal the foot into the wall plane even when the neck is oblique.
          if(j===0 && i===0) point.addScaledVector(normal,wall.dot(normal)-point.dot(normal)-.002);
          if(normal.y<.5) point.y=Math.max(-half.y+.003,point.y);
          pos.setXYZ((j*(rings+1)+i)*sides+k,point.x,point.y,point.z);
        }
      }
      pos.needsUpdate=true;
      tube.computeVertexNormals();
    },
    resize(room){skin.resize?.(room);free=10;mesh.visible=false;},
    dispose(){scene.remove(mesh);tube.dispose();material.dispose();skin.dispose();},
  };
}
