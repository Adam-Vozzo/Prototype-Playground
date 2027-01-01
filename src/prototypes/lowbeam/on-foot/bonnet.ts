import {hoodSpecs} from '../cars/hood-spec.ts';
import type {Car} from '../chassis.ts';
import type {BayCue} from '../bay-audio/index.ts';
import type {Walker} from './path.ts';

const ease=(t:number)=>t*t*(3-2*t);
const lift=(t:number)=>.038*ease(Math.min(1,t/.12))+.962*ease(Math.max(0,(t-.116)/.884));
type Sound=(kind:BayCue)=>void;

// Travel is kept on the walker, so the same moving panel and struts
// appear through the photo lens without advancing the animation.
export class Bonnet {
 private target=false;
 private t=0;
 private trim=0;
 private start=1;
 private yaw=0;
 private pitch=0;
 private car:Car=0;
 get open(){return this.target;}
 get moving(){return this.target?this.t<1:this.t>0;}
 reset(p:Walker){
   p.hood=0;
   this.target=false;this.t=0;this.trim=0;
 }
 lift(p:Walker,car:Car,play:Sound){
   if(this.target)return;
   this.car=car;this.target=true;
   this.trim=.78;this.yaw=p.yaw;this.pitch=p.pitch;
   play('catch');
 }
 lower(){
   if(!this.target)return;
   this.start=lift(this.t);
   this.target=false;this.trim=0;this.t=Math.sqrt(this.start);
 }
 step(p:Walker,car:Car,dt:number,motion:number,play:Sound){
   if(this.car!==car||p.aboard){this.reset(p);return;}
   if(!this.moving)return;
   const spec=hoodSpecs[car];
   if(this.target){
     this.t=Math.min(1,this.t+dt/spec.duration);
     // The release spring first lifts the lip a few centimetres. The
     // gas struts then carry the panel through the rest of the stroke.
     p.hood=lift(this.t);
     if(this.t===1)play('brace');
   }else{
     this.t=Math.max(0,this.t-dt/(spec.duration*.67));
     p.hood=this.start*ease(this.t/Math.sqrt(this.start));
     if(this.t===0)play('latch');
   }
   if(this.trim<=0)return;
   // Only tilt the view for a stationary player. Any movement or look
   // input takes over immediately. No camera translation through the car.
   if(motion<=.2||p.speed>.22||p.yaw!==this.yaw||p.pitch!==this.pitch){this.trim=0;return;}
   this.trim-=dt;
   const dx=spec.aim.x-p.x,dz=spec.aim.z-p.z;
   const yaw=Math.atan2(dx,-dz)-p.yaw;
   const pitch=Math.atan2(spec.aim.y-p.eye,Math.hypot(dx,dz))-p.pitch;
   const factor=1-Math.exp(-6*dt);
   p.turn(Math.atan2(Math.sin(yaw),Math.cos(yaw))*factor,pitch*factor);
   this.yaw=p.yaw;this.pitch=p.pitch;
 }
}
