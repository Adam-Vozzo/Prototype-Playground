import type {Drive} from '../drive.ts';
import {clamp} from '../route.ts';

// Each exchange consists of one tow and one lead. Both cars must actually
// cover the road. The gap refers to centre-to-centre separation,
// never the signed distance folded back through a previous lap.
export class Pair {
 readonly id:number;
 readonly need:number;
 readonly min:number;
 readonly max:number;
 readonly hold:number;
 time=0;
 hits=0;
 links=0;
 inside=false;
 best=0;
 stamp=-10;
 wave=-10;
 // One brief acknowledgement from the following car. Replay and camera
 // changes must see the same pulse at the same simulated instant.
 flash(now:number){
   const t=now-this.wave;
   if(t<0||t>=.475)return 0;
   const lobe=(x:number)=>clamp(x/.044)*clamp((.177-x)/.074);
   return lobe(t)+.78*lobe(t-.264);
 }
 lastContact=-10;
 private lastHits=0;
 private spill=0;
 private signal=0;
 get handingBack(){return this.follow&&this.hits>0&&this.signal<.26;}
 constructor(id:number){
   this.id=id;
   this.need=[2,3,3,4,6][id];
   this.min=[20,22,25,28,31][id];
   this.max=[42,39,37,35,33][id];
   this.hold=[1.52,1.52,1.62,1.68,1.76][id];
 }
 get follow(){return this.hits%2===0;}
 get sets(){return this.hits>>1;}
 get ready(){return this.sets>=this.need;}
 get progress(){return this.time/this.hold;}
 get prize(){return 190+this.id*85+clamp(this.sets-this.need,0,6)*65+35*this.best;}
 copy():Pair{return Object.assign(new Pair(this.id),this);}
 // Ask the other driver to ease off or catch us. Traffic, traction, engine
 // and gear changes can still override the request, exactly as in a wager.
 pace(d:Drive,limit:number){
   const gap=d.rivalS-d.s;
   const ideal=(this.follow&&!this.handingBack?1:-1)*(16.2+this.id*.84);
   const next=d.speed+clamp((ideal-gap)*.53,-13.7,16.4);
   const catching=gap<ideal-7;
   return Math.min(limit+(catching?5:0),Math.max(14.5,next));
 }
 step(d:Drive,dt:number,pedal=d.gas){
   const gap=(d.rivalS-d.s)*(this.follow?1:-1);
   if(d.impacts!==this.lastHits){
     this.lastHits=d.impacts;this.lastContact=d.time;
     this.links=0;this.time=0;
   }
   if(this.handingBack){
     // Easing off is a deliberate signal, separate from braking for traffic.
     // A held accelerator can never complete a second exchange.
     if(pedal<.32&&d.gas<.32&&d.speed>this.min*.68)this.signal+=dt;
     else this.signal=Math.max(0,this.signal-dt*.65);
     if(!this.handingBack)this.wave=d.time;
   }
   this.inside=!this.handingBack&&!d.rivalFinish&&gap>=5.5&&gap<=this.max&&
     d.speed>=this.min&&d.rivalSpeed>=this.min-3&&d.time-this.lastContact>.45;
   if(!this.inside){
     this.spill+=dt;
     if(this.spill>.45)this.time=Math.max(0,this.time-dt*1.44);
     return;
   }
   this.spill=0;this.time+=dt;
   if(this.time<this.hold)return;
   this.time=0;this.signal=0;this.inside=false;this.hits++;this.links++;
   this.best=Math.max(this.best,this.links);
   this.stamp=d.time;
   d.charge=clamp(d.charge+.19);
   d.onCue('pass',this.follow?1:.64,clamp((d.rivalX-d.x)*.23,-1,1));
 }
 instruction(d:Drive,imperial:boolean){
   const gap=(d.rivalS-d.s)*(this.follow?1:-1);
   if(d.rivalFinish)return 'FINISH THE RUN';
   if(d.time-this.lastContact<.65)return 'CONTACT  /  RESET';
   if(this.handingBack){
     if(this.ready)return d.remaining<160?'FINISH THE RUN':'LIFT FOR EXTRA PAIR';
     return d.speed<this.min*.68?'BUILD SPEED':'LIFT  /  WAVE THROUGH';
   }
   if(this.inside)return this.follow?'HOLD BEHIND':'HOLD THE LEAD';
   if(gap<5.5)return this.follow?'LIFT  /  LET THROUGH':'PASS  /  TAKE THE LEAD';
   if(gap>this.max)return this.follow?'CLOSE THE GAP':'LIFT  /  TOO FAR AHEAD';
   if(d.speed<this.min)return 'REACH '+Math.ceil(this.min*(imperial?2.23694:3.6))+(imperial?' MPH':' KM/H');
   return 'STAY CLOSE';
 }
}
