import { driverDoors } from '../cars/door-spec.ts';
import type { Car } from '../chassis.ts';
import type { BayCue } from '../bay-audio/index.ts';
import { clamp,smooth } from '../route.ts';
import type { Walker } from './path.ts';

const lerp=(x:number,y:number,k:number)=>x+(y-x)*k;
const arc=(x:number,y:number,k:number)=>x+Math.atan2(Math.sin(y-x),Math.cos(y-x))*k;
const frame=(x:number,a:number,b:number)=>smooth((x-a)/(b-a));
const pose=(p:Walker)=>({x:p.x,z:p.z,y:p.eye,yaw:p.yaw,pitch:p.pitch,fov:p.fov,roll:p.roll});
type Point={x:number;y:number;z:number};
const mix=(a:Point,b:Point,k:number)=>({x:lerp(a.x,b.x,k),y:lerp(a.y,b.y,k),z:lerp(a.z,b.z,k)});
export const canBoard=(car:Car)=>!!driverDoors[car];

// The right-hand drive cars have different sill heights and footwells.
// A moving eye passes through two cubic arcs joined on the weather seal.
// Keeping the hinge still during that move makes every pose reversible.
export class Boarding {
 readonly spec;
 private readonly start;
 readonly setup:number;
 readonly length:number;
 readonly driving:boolean;
 time=0;
 seated=false;
 private leaving=false;
 private jump=false;
 private lastLook?:ReturnType<typeof pose>;
 constructor(p:Walker,car:Car,driving:boolean){
   this.start=pose(p);this.spec=driverDoors[car];
   const mark=this.spec.approach;
   const travel=Math.hypot(mark.x-p.x,mark.z-p.z);
   this.setup=clamp(.285+travel*.289,.34,.89);
   this.length=this.setup+2.64;
   this.driving=driving;
   p.aboard=true;p.stop();
 }
 get reversing(){return this.leaving;}
 get shade(){return this.driving&&!this.leaving?frame(this.time,this.length-.18,this.length):0;}
 back(p:Walker){
   if(this.leaving)return;
   if(this.seated)this.lastLook=pose(p);
   this.seated=false;this.leaving=true;
 }
 skip(){this.jump=true;}
 sample(p:Walker,aspect:number,motion:number){
   const {approach,eye,entry,handle}=this.spec;
   const start=this.start;
   const narrow=clamp((1.37-aspect)/.96);
   const t=this.time-this.setup;
   const approachTime=frame(t,-this.setup,0);
   const swing=frame(t,.05,.565),seal=frame(t,1.87,2.31);
   const walk=frame(t,.674,1.846);
   const shoulder=frame(t,.017,.83),turn=frame(t,.86,1.896);
   const nod=Math.sin(Math.PI*walk);
   p.aboard=true;p.door=swing-seal;p.sealed=smooth((seal-.52)/.48);
   const outside=mix(start,approach,approachTime);
   outside.z+=.16*shoulder;
   outside.y-=.254*shoulder;
   let position=outside;
   if(walk>0){
     // De Casteljau on the approach. Clear the open door edge before
     // lowering the head past the A pillar and rolling onto the cushion.
     const near={x:1.58,y:entry.y+.143,z:entry.z+.24};
     const high={x:approach.x-.33,y:outside.y-.032,z:outside.z+.118};
     const q=Math.min(1,walk/.72);
     const a=mix(outside,high,q),b=mix(high,near,q),c=mix(near,entry,q);
     position=mix(mix(a,b,q),mix(b,c,q),q);
     if(walk>.72){
       const settle=(walk-.72)/.28;
       const knee={x:entry.x-.299,y:entry.y-.057,z:entry.z-.068};
       position=mix(mix(entry,knee,settle),mix(knee,eye,settle),settle);
     }
   }
   const atHandle=Math.atan2(handle.x-approach.x,approach.z-handle.z);
   const atSeat=Math.atan2(eye.x-approach.x,approach.z+.23-eye.z);
   const glance=frame(t,1.748,2.123)-frame(t,2.16,2.61);
   const home=frame(t,2.31,2.64);
   const angle=arc(start.yaw,atHandle,approachTime);
   p.x=position.x;p.z=position.z;p.eye=p.height=position.y;
   p.yaw=arc(arc(angle,atSeat,shoulder),-.043,turn)+glance*.594+home*.031;
   p.pitch=lerp(lerp(start.pitch,-.463,approachTime),-.237,turn)+.166*shoulder*(1-turn)-.041*glance;
   p.roll=motion*(start.roll*(1-approachTime)-nod*.083+.023*glance);
   p.fov=lerp(start.fov,58+17*narrow,approachTime)+walk*(10+6*narrow);
   if(this.leaving&&this.lastLook&&t>2.3){
     p.yaw=arc(p.yaw,this.lastLook.yaw,home);
     p.pitch=lerp(p.pitch,this.lastLook.pitch,home);
   }
   p.speed=0;
 }
 advance(p:Walker,dt:number,aspect:number,motion:number,cue:(kind:BayCue)=>void){
   if(this.seated)return '';
   const before=this.time-this.setup,skipped=this.jump||motion===0;
   this.time=skipped?(this.leaving?0:this.length):clamp(this.time+dt*(this.leaving?-1:1),0,this.length);
   const after=this.time-this.setup;
   this.sample(p,aspect,motion);
   if(!this.leaving){
     if(!skipped&&before<0&&after>=0)cue('handle');
     if(before<2.269&&after>=2.269)cue('door');
     if(this.time>=this.length){
       if(this.driving)return 'road';
       this.seated=true;this.jump=false;return 'seated';
     }
   }else{
     if(!skipped&&before>=2.32&&after<2.32)cue('handle');
     if(before>.109&&after<=.109)cue('door');
     if(this.time<=0){
       p.aboard=false;p.door=0;p.sealed=0;
       return 'back';
     }
   }
   return '';
 }
}
