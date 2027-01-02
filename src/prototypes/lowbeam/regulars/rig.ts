import * as T from 'three';
import {hipY,kneeY,footY,chestY,shoulderY,neckY,eyeY,upper,lower,makoBlock,type Cut} from './cut.ts';
import {v,sides,type Side,type Point} from './pattern.ts';

export type Leg = {s:Side; thigh:number; shin:number; foot:number};
export const lidTravel=8;
export type Arm = {
 s:Side; shoulder:number; arm:number; elbow:number; bend:number; wrist:number;
 digits:number[][];
};
export class Rig {
 bones:T.Bone[]=[];
 rest:Point[]=[];
 hips=this.hinge('pelvis',v(0,hipY,0));
 chest=this.hinge('ribs',v(0,chestY,0),this.hips);
 neck=this.hinge('neck',v(0,neckY,0),this.chest);
 head=this.hinge('head',v(0,eyeY-40,3),this.neck);
 blink=this.hinge('lids',v(0,eyeY,100),this.head);
 lowerLid=this.hinge('lower lids',v(0,eyeY,100),this.head);
 gaze=new T.Vector2();
 pupils:{index:number;u:number;v:number}[]=[];
 smile=this.hinge('smile',v(0,eyeY-43,95),this.head);
 hair=this.hinge('tips',v(0,eyeY+82,-65),this.head);
 tab=this.hinge('lanyard',v(-175,899,63),this.hips);
 arms:Arm[]=[];
 legs:Leg[]=[];
 cut:Cut;
 constructor(cut:Cut){
  this.cut=cut;
  if(cut.id===0){
   this.rest[this.tab].set(-79,968,115);
   this.bones[this.tab].position.copy(this.rest[this.tab]).sub(this.rest[this.hips]);
  }
  const armhole=cut.id===0?makoBlock:{shoulderY,upper,lower};
  for(const s of sides){
   const side=s>0?'L':'R';
   const thigh=this.hinge('femur.'+side,v(s*cut.hip,hipY),this.hips);
   const shin=this.hinge('shin.'+side,v(s*cut.hip,kneeY),thigh);
   const foot=this.hinge('shoe.'+side,v(s*cut.hip,footY),shin);
   this.legs.push({s,thigh,shin,foot});
   const shoulder=this.hinge('clavicle.'+side,v(42*s,armhole.shoulderY,0),this.chest);
   const arm=this.hinge('upper.'+side,v(cut.shoulder*s,armhole.shoulderY),shoulder);
   const e=v((cut.shoulder+armhole.upper)*s,armhole.shoulderY);
   const elbow=this.hinge('forearm.'+side,e,arm);
   const bend=this.hinge('gusset.'+side,e,arm);
   const wrist=this.hinge('wrist.'+side,v((cut.shoulder+armhole.upper+armhole.lower)*s,armhole.shoulderY),elbow);
   this.arms.push({s,shoulder,arm,elbow,bend,wrist,digits:[]});
  }
 }
 hinge(name:string,where:Point,parent?:number){
  const joint=new T.Bone();
  joint.name=name;
  joint.position.copy(where);
  if(parent!==undefined){
   this.bones[parent].add(joint);
   joint.position.sub(this.rest[parent]);
  }
  this.rest.push(where);
  return this.bones.push(joint)-1;
 }
}
