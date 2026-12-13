import * as THREE from 'three';
import type { Skin, SkinContext } from './skins/types';

// Pool one instanced burst per active material. Impulses start in the
// contact plane and fragments then move independently in room space.
export function scatter(ctx:SkinContext, skin:Skin, family:number, variant:number, light:THREE.Color, dark:THREE.Color):Skin {
  const {scene,half}=ctx;
  const stone=family===0, living=family===1, energy=family===2, paper=family===3;
  const geometry=stone?new THREE.OctahedronGeometry(1):
    living?new THREE.IcosahedronGeometry(1,1):
    energy?new THREE.TetrahedronGeometry(1):
    paper?new THREE.BoxGeometry():new THREE.SphereGeometry(1,10,7);
  const material=new THREE.MeshStandardMaterial({
    roughness:stone ? .52 : paper ? .34 : .17,metalness:stone ? .24 : 0,
    emissive:light,emissiveIntensity:energy?1.45:.025,
  });
  const pool=Array.from({length:180},()=>({
    p:new THREE.Vector3(),v:new THREE.Vector3(),size:0,age:0,life:0,seed:0,color:new THREE.Color(),
  }));
  const mesh=new THREE.InstancedMesh(geometry,material,pool.length);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled=false;
  mesh.count=0;
  scene.add(mesh);
  const stamp=new THREE.Object3D(), up=new THREE.Vector3(0,1,0),dir=new THREE.Vector3();
  let cursor=0,cool=0;
  const reset=()=>{
    for(const bit of pool)bit.life=0;
    mesh.count=cool=0;
  };
  return {
    ...skin,
    update(frame){
      skin.update(frame);
      const {body,dt,quality,reducedMotion}=frame;
      if(reducedMotion){reset();return;}
      cool-=dt;
      for(const hit of body.hits){
        if(hit.speed<.72||cool>0)continue;
        cool=.115;
        const power=Math.min(1,hit.speed/4);
        const count=Math.ceil([41,54,86,64,38][family]*power*(.58+quality*.21));
        for(let i=0;i<count;i++){
          const b=pool[cursor++%pool.length];
          b.seed=Math.random()*6.28;
          b.life=(.72+.58*Math.random())*[1.72,1.5,.66,1.84,1.1][family];
          b.age=0;
          b.size=(.45+Math.random())*[.041,.035,.015,.066,.05][family];
          b.color.copy(dark).lerp(light,.23+.77*Math.random());
          if(paper&&variant===4)b.color.setHSL(Math.random(),.9,.62);
          b.p.copy(hit.point).addScaledVector(hit.normal,b.size);
          b.v.randomDirection();
          b.v.addScaledVector(hit.normal,-b.v.dot(hit.normal)).normalize()
            .multiplyScalar(.9+Math.random()*2.7).addScaledVector(hit.normal,.5+2.2*Math.random())
            .multiplyScalar(power*(energy?1.65:1)).addScaledVector(hit.tangent,.14);
        }
      }
      let live=0;
      for(const b of pool){
        if(!b.life)continue;
        b.age+=dt;
        const f=b.age/b.life;
        if(f>=1){b.life=0;continue;}
        if(energy||family===4){
          // Light spirals back. Dream materials rise like bubbles.
          if(energy&&f>.36){
            dir.subVectors(body.pos,b.p);
            b.v.addScaledVector(dir,dt*34).multiplyScalar(Math.exp(-dt*3));
            b.v.x+=dir.y*dt*9;b.v.y-=dir.x*dt*9;
          }else b.v.y+=dt*(energy?-.8:1.4);
        }else{
          b.v.y-=dt*(stone?8:paper?2.7:3.8);
          if(!stone)b.v.x+=dt*4*Math.cos(b.seed+b.age*8);
        }
        b.v.multiplyScalar(Math.exp(-dt*(stone ? .45 : 1.15)));
        b.p.addScaledVector(b.v,dt);
        const r=b.size*(1-THREE.MathUtils.smoothstep(f,.63,1));
        for(const a of axes){
          const limit=half[a]-r;
          if(Math.abs(b.p[a])>limit){
            b.p[a]=Math.sign(b.p[a])*limit;
            b.v[a]*=stone?-.33:-.62;
          }
        }
        stamp.position.copy(b.p);
        if(energy){
          stamp.scale.set(r,r*(2+b.v.length()),r);
          stamp.quaternion.setFromUnitVectors(up,dir.copy(b.v).normalize());
        }else{
          const roll=b.seed+b.age*(3+variant);
          stamp.rotation.set(roll,b.seed+f*6,roll*1.7);
          stamp.scale.set(r,r*(living?1.75:paper?1.6:1.08),r*(paper ? .09 : living ? .24 : stone ? .57 : 1));
        }
        stamp.updateMatrix();
        mesh.setMatrixAt(live,stamp.matrix);
        mesh.setColorAt(live++,b.color);
      }
      mesh.count=live;
      if(live){
        mesh.instanceMatrix.needsUpdate=true;
        if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
      }
    },
    resize(room){reset();skin.resize?.(room);},
    dispose(){scene.remove(mesh);mesh.dispose();geometry.dispose();material.dispose();skin.dispose();},
  };
}
const axes=['x','y','z'] as const;
