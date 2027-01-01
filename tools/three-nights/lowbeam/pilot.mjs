// Deterministic comparison driver for the port. Reads the same world as the
// gauges. No seed lookup, injected velocity, special grip or rewind.
import { idle } from '../../../src/prototypes/lowbeam/drive.ts';
import { roadGrip } from '../../../src/prototypes/lowbeam/handling.ts';
import { LANE, route, clamp, randomStream } from '../../../src/prototypes/lowbeam/route.ts';

export function pilot(style='tour',seed=0,period=0,radio=0) {
 const input=idle(),random=randomStream(seed);
 const late=style==='late',digital=style==='button'||late;
 const step=period||(late?30:digital?16:12);
 let lane=-1,frame=0;
 input.gas=1;
 return d=>{
   if(style==='straight'||frame++%step)return input;
   const v=d.speed;
   let score=-1e12,want=lane;
   const look=late?58:Math.max(style==='flow'?107:98,v*2.14);
   for(let l=-1;l<=1;l++){
     const x=l*LANE;
     let q=-Math.abs(x-d.x)*.41-(l===lane?0:2.3);
     for(const car of d.vehicles){
       const z=route.distance(car.s,d.s);
       if(z<-7||z>look)continue;
       const closing=v-car.speed;
       const arrival=clamp(z/Math.max(1,closing),0,2.2);
       const pos=car.x+clamp(car.lane*LANE-car.x,-arrival*1.48,arrival*1.48);
       if(Math.abs(pos-x)<car.wide+1.31)q-=(look-z)*.4;
       if(z<Math.max(14,closing*1.5+9)&&(car.x-d.x)*(car.x-x)<0)q-=48;
     }
     if(d.mode==='duel'&&Math.abs(d.rivalS-d.s)<18&&Math.abs(d.rivalX-x)<2.15)q-=27;
     if(radio&&d.relay?.next&&d.relay.next.lane===l){
       const gap=d.relay.next.at-d.distance;
       const metres=Math.max(90,v*3.35);
       q+=radio*clamp((metres+49-gap)/metres);
     }
     if(q>score){score=q;want=l;}
   }
   lane=want;
   const peak=roadGrip(d.car,d.profile.upgrades[1],input.wet??.79);
   const aim=lane*LANE;
   // Look through the bend and allow the car time to finish rotating.
   // Expect today's velocity to persist during the next key stroke.
   const v2=Math.max(100,v*v);
   const bend=d.road.frame(d.s+(late?.21:.42)*v).curve*v2;
   const side=bend+3.55*(aim-d.x)-3.22*d.lateral-.38*(d.yawRate*v-bend);
   const lock=side*(.10+7/v2);
   const command=lock-.39*d.steer;
   input.steer=digital?(Math.abs(command)>.23?Math.sign(command):0):clamp(lock,-1,1);
   if(late&&random()<.13)input.steer=0;

   // A bend is a speed limit we need to arrive at, not a brake trigger.
   // Walk the visible road and reserve grip for changing lanes and braking.
   const available=peak*(late?.84:digital?.71:style==='flow'?.74:.76);
   let speed=86;
   for(let ahead=0;ahead<=360;ahead+=6){
     if(ahead>d.remaining)break;
     const f=route.frame(d.s+ahead),radius=1/Math.max(.00001,Math.abs(f.curve));
     const stop=Math.max(0,ahead-v*(late?.06:.31));
     speed=Math.min(speed,Math.sqrt(available*radius+2*stop*(peak*.75+9.81*f.f.y)));
   }
   for(const car of d.vehicles){
     const z=route.distance(car.s,d.s)-car.long-2.3;
     if(z<0||z>Math.max(78,look)||Math.abs(car.x-d.x)>car.wide+1.04)continue;
     if(z>(v-car.speed)*1.36+6.2&&Math.abs(aim-car.x)>car.wide+1.13)continue;
     speed=Math.min(speed,Math.sqrt(car.speed**2+2*peak*.79*Math.max(0,z-6.6)));
   }
   if(digital){
     input.brake=Number(v>speed+(d.brake>.5?.35:.85));
     input.gas=Number(v<speed+(d.gas>.5?.1:-.59));
   }else{
     input.brake=clamp((v-speed-.23)*.84);
     input.gas=input.brake?0:clamp(.29+.44*(speed-v)+route.frame(d.s).f.y);
   }
   input.boost=(style==='boost'||style==='flow')&&v>35&&speed>v+6&&d.charge>.012&&Math.abs(bend)<4&&d.heat<.87;
   return input;
 };
}
