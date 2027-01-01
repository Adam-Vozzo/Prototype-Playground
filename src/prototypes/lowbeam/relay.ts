import {LANE,route} from './route.ts';

// The receivers are physical lane positions on the closed port circuit.
// The distance on each line is measured from this particular start, so
// crossing the seam at North Quay never puts a gate behind the car.
export type Receiver={at:number;lane:-1|0|1};
export type Broadcast={
 title:string;time:string;message:string;onAir:string;reward:string;
 start:number;distance:number;seconds:number;prize:number;
 required:number;chain:number;floor:number;
 gates:Receiver[];
};
export const broadcasts:Broadcast[]=[
 {title:'Soundcheck',time:'02:20',start:4296,distance:2064,seconds:58,prize:460,
  message:'The last ferry can’t hear us past the market. Light up three aerials and the yellow hatch is yours.',
  reward:'Keys to the Tobi 16T',onAir:'They’re flashing the deck lights. You’re coming through.',
  required:3,chain:0,floor:0,
  gates:[{at:395,lane:0},{at:862,lane:-1},{at:1350,lane:1},{at:1840,lane:0}]},
 {title:'Dead air',time:'02:45',start:2190,distance:2688,seconds:67,prize:940,
  message:'The signal drops in the tunnel. Give me three in a row and we can keep the song alive.',
  reward:'Open Channel on the radio',onAir:'I can hear the chorus from the far side of Narrows.',
  required:4,chain:3,floor:0,
  gates:[{at:403,lane:-1},{at:810,lane:1},{at:1149,lane:0},{at:1490,lane:-1},{at:1914,lane:1},{at:2409,lane:0}]},
 {title:'Longwave',time:'03:10',start:0,distance:route.length,seconds:133,prize:2900,
  message:'All the way around the harbour. Keep the needle up as you pass each light. One last show before dawn.',
  reward:'Midnight paint set',onAir:'Your engine’s on every radio from the cranes to the lighthouse.',
  required:8,chain:0,floor:160/3.6,
  gates:[{at:570,lane:1},{at:1124,lane:-1},{at:1700,lane:0},{at:2286,lane:-1},
    {at:3060,lane:0},{at:3670,lane:1},{at:4490,lane:0},{at:5230,lane:1},
    {at:5688,lane:-1},{at:6614,lane:0}]},
];
export const radioLane=(lane:number)=>lane<0?'Left':lane>0?'Right':'Centre';
export const airLimit=(n:number,imperial:number)=>Math.round(n*(imperial?2.236936:3.6))+(imperial?' MPH':' KM/H');
export const halfBand=LANE*.5;
export type Reception='miss'|'slow'|'lock'|'centre';
export class Relay{
 readonly show:Broadcast;
 log:Reception[]=[];
 hits=0;
 chain=0;
 longest=0;
 centres=0;
 last=-1;
 stamp=-10;
 constructor(id:number){this.show=broadcasts[id];}
 get next(){return this.show.gates[this.log.length];}
 get ready(){return this.hits>=this.show.required&&this.longest>=this.show.chain;}
 get clear(){return this.hits===this.show.gates.length;}
 copy(){
   return Object.assign(Object.create(Relay.prototype),this,{log:[...this.log]}) as Relay;
 }
 // Centre crossing is measured on the same fixed simulation frame as a
 // pass. The clock can move forward, or be rebuilt from a replay checkpoint.
 cross(distance:number,x:number,speed:number,seconds:number){
   const next=this.next;
   if(!next||distance<next.at)return;
   const error=Math.abs(x-next.lane*LANE);
   const outcome:Reception=error>halfBand?'miss':speed<this.show.floor?'slow':error<.64?'centre':'lock';
   this.stamp=seconds;
   this.last=this.log.length;
   this.log.push(outcome);
   if(outcome==='centre')this.centres++;
   if(outcome==='lock'||outcome==='centre'){
     this.hits++;this.chain++;
     this.longest=Math.max(this.longest,this.chain);
   }else this.chain=0;
   return outcome;
 }
}
