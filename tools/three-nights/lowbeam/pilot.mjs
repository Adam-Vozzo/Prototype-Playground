// Deterministic comparison driver for the physics and browser QA. It has no
// knowledge of the traffic seed and updates its inputs at most 10x a second.
import { idle } from '../../../src/prototypes/lowbeam/drive.ts';
import { LANE, route, clamp, randomStream } from '../../../src/prototypes/lowbeam/route.ts';

export function pilot(style='tour',seed=0,period=0,radio=0) {
 const input=idle(),random=randomStream(seed);
 input.gas=1;
 let lane=-1,frame=0;
 const step=period||(style==='late'?30:style==='button'?16:12);
 return d=>{
   if(style==='straight'||frame++%step)return input;
   let score=-1e12,want=lane;
   const look=style==='late'?58:style==='flow'?103:92;
   for(let l=-1;l<=1;l++){
     const x=l*LANE;
     let q=-Math.abs(x-d.x)*.37-(l===lane?0:1.4);
     for(const v of d.vehicles){
       const z=route.distance(v.s,d.s);
       if(z< -5||z>look)continue;
       if(Math.abs(v.x-x)<1.95)q-=(look-z)*.36;
       if(z<27 && (v.x-d.x)*(v.x-x)<0)q-=10;
     }
     if(d.mode==='duel' && Math.abs(d.rivalS-d.s)<15 && Math.abs(d.rivalX-x)<2.2)q-=25;
     // Follow the same announced lane the player sees. A cautious driver
     // abandons a call rather than diving into a queue in front of the sign.
     if(radio&&d.relay?.next&&d.relay.next.lane===l){
       const gap=d.relay.next.at-d.distance;
       const metres=Math.max(104,d.speed*3.35);
       q+=radio*clamp((metres+44-gap)/metres);
     }
     if(q>score){score=q;want=l;}
   }
   lane=want;
   const tyres=d.profile.upgrades[1];
   const k=route.frame(d.s+d.speed*.095).curve*d.speed*d.speed;
   const force=k*.275+Math.sign(k)*Math.max(0,Math.abs(k)-10*(1+tyres*.082))*.66;
   input.steer=clamp((lane*LANE-d.x)*.39-d.lateral*.036+force/(54*(1+tyres*.16)),-1,1);
   if(style==='button'||style==='late')input.steer=clamp(Math.round(input.steer*1.15),-1,1);
   if(style==='late' && random()<.13)input.steer=0;
   input.boost=(style==='boost'||style==='flow') && d.speed>38&&d.charge>.012&&Math.abs(k)<9;
   input.gas=1;
   input.brake=Math.abs(k)>39?.33:0;
   if(style==='flow'){
     for(const v of d.vehicles){
       const z=route.distance(v.s,d.s);
       const approach=d.speed-v.speed;
       if(Math.abs(v.x-d.x)>.9+v.wide || z<0 || z>v.long+3+approach*.6)continue;
       input.brake=clamp(approach/25);
       input.gas=1-input.brake;
       input.boost=false;
     }
   }
   return input;
 };
}
