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

export function assemble(id:number){
 const cut=cast[id]??cast[0];
 const pattern=new Pattern(),rig=new Rig(cut);
 portrait(pattern,rig);
 hairdo(pattern,rig);
 for(const arm of rig.arms)hand(pattern,rig,arm);
 jacket(pattern,rig);
 trousers(pattern,rig);
 for(const leg of rig.legs)trainers(pattern,rig,leg);
 gear(pattern,rig);
 const geometry=pattern.finish(),map=makeDye(cut),finish=makeFinish(map);
 const mesh=new T.SkinnedMesh(geometry,finish.material);
 pattern.distance.install(mesh,cut.scale);
 const root=new T.Group();
 root.name=cut.name;
 mesh.name=cut.name+' · street clothes';
 mesh.add(rig.bones[0]);
 const skeleton=new T.Skeleton(rig.bones);
 mesh.bind(skeleton);
 mesh.boundingSphere=new T.Sphere(v(0,900,60),1110);
 mesh.scale.setScalar(.001*cut.scale);
 root.add(mesh);
 const update=motion(root,mesh,rig);
 update(0,0,v(0,1.57,8),0,0);
 return {root,mesh,rig,update,dispose(){
  root.removeFromParent();
  geometry.dispose();skeleton.dispose();finish.dispose();map.dispose();
 }};
}
