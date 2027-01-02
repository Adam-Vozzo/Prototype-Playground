import * as T from 'three';
import {cast} from './cut.ts';
import {Pattern,makeFinish,v} from './pattern.ts';
import {Rig} from './rig.ts';
import {makeDye} from './dye.ts';
import {portrait} from './portrait.ts';
import {hairdo} from './hair.ts';
import {hand} from './hands.ts';
import {jacket} from './jacket.ts';
import {trousers} from './trousers.ts';
import {trainers} from './trainers.ts';
import {gear} from './gear.ts';
import {motion} from './motion.ts';
import {face} from './mako/head.ts';
import {hairdo as sweep} from './mako/hair.ts';
import {denim} from './mako/denim.ts';
import {pullover} from './mako/pullover.ts';
import {inks} from './mako/ink.ts';

// Keep the bind pose independent of DOM textures for rig and mesh checks.
export function tailor(id:number){
 const cut=cast[id]??cast[0];
 const pattern=new Pattern(),rig=new Rig(cut);
 if(id===0){face(pattern,rig);sweep(pattern,rig);}
 else{portrait(pattern,rig);hairdo(pattern,rig);}
 for(const arm of rig.arms)hand(pattern,rig,arm);
 if(id===0){pullover(pattern,rig);denim(pattern,rig);}
 else{
  jacket(pattern,rig);
  trousers(pattern,rig);
  for(const leg of rig.legs)trainers(pattern,rig,leg);
  gear(pattern,rig);
 }
 return {geometry:pattern.finish(),distance:pattern.distance,rig,cut};
}

export function assemble(id:number){
 const {geometry,distance,rig,cut}=tailor(id);
 const design=id===0?inks(rig):null;
 const map=design?null:makeDye(cut),finish=design??makeFinish(map!);
 const mesh=new T.SkinnedMesh(geometry,finish.material);
 distance.install(mesh,cut.scale);
 const root=new T.Group();
 root.name=cut.name;
 mesh.name=cut.name+' · street clothes';
 mesh.add(rig.bones[0]);
 const skeleton=new T.Skeleton(rig.bones);
 mesh.bind(skeleton);
 mesh.boundingSphere=new T.Sphere(v(0,900,60),1110);
 mesh.scale.setScalar(.001*cut.scale);
 root.add(mesh);
 if(design){
  const pen=new T.SkinnedMesh(geometry,design.outline);
  pen.name='Mako · pen';
  pen.bind(skeleton,mesh.bindMatrix);pen.scale.copy(mesh.scale);
  pen.boundingSphere=mesh.boundingSphere;
  pen.onBeforeRender=mesh.onBeforeRender;pen.onAfterRender=mesh.onAfterRender;
  root.add(pen);
 }
 const pose=motion(root,mesh,rig);
 function update(...args:Parameters<typeof pose>){pose(...args);design?.update();}
 update(0,0,v(0,1.57,8),0,0);
 return {root,mesh,rig,update,dispose(){
  root.removeFromParent();
  geometry.dispose();skeleton.dispose();finish.dispose();map?.dispose();
 }};
}
