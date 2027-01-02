import { cloneBuild, finish, models, type Car, type Contents } from './chassis.ts';
import type { Journey } from './freeway/journey.ts';
import { trafficImpact } from './freeway/impact.ts';
import { direction, backUp } from './reverse.ts';
import { advance } from './handling.ts';
import { Rotors } from './rotors.ts';
import { advanceRivalWheels } from './cars/rival-gear.ts';
import { WheelAngles } from './cars/wheel-angles.ts';
import { broadcasts, Relay } from './relay.ts';
import { Rally, stages, emptyPass, type PassRecord } from './ridge/rally.ts';
import { Pair } from './meet/pair.ts';
import { runRival } from './rivals.ts';
import { clamp, damp, HALF, LANE, mod, randomStream, route, smooth } from './route.ts';

export type Mode = 'duel'|'time'|'cruise'|'relay'|'ridge';
export type Control = { steer:number; gas:number; brake:number; hand:boolean; boost:boolean; wet?:number; response?:number };
export const idle = (): Control => ({steer:0,gas:0,brake:0,hand:false,boost:false});
export type Cue = 'shift'|'pass'|'hit'|'scrape'|'start'|'finish'|'boost';
type CueFn = (event:Cue,strength:number,pan:number)=>void;
export interface Driver {
  name:string; title:string; start:number; distance:number; pace:number; paint:number;
  stake:number; line:string;
}
export const drivers: Driver[]=[
 {name:'Mako',title:'Last ferry',start:0,distance:2280,pace:58,paint:0xfc512b,stake:250,line:'Follow the deck lights. I’ll wait at the far pier.'},
 {name:'Tetsu',title:'Blind corner',start:2376,distance:2310,pace:62,paint:0x478fd5,stake:540,line:'You’ll hear me before you see me in the tunnel.'},
 {name:'Kei',title:'Paper route',start:4512,distance:2630,pace:68,paint:0xe6c149,stake:870,line:'Caught every green light on the way over. Your turn.'},
 {name:'Yuri',title:'Dead radio',start:2664,distance:4608,pace:74,paint:0x795486,stake:1450,line:'Keep your foot in through the sheds. If you dare.'},
 {name:'Rei',title:'Full circle',start:0,distance:route.length,pace:82,paint:0x222931,stake:2200,line:'A full lap. No excuses at the toll gate.'}
];
// Free-roam maintenance belongs to each car. A timed start uses a fresh
// vehicle and cannot write wear or fuel back to the motorway.
export type Condition={recoverySite?:number;fuel:number;wearLeft:number;wearRight:number;wearNose:number};
export const fullTank=():Condition=>({fuel:1,wearLeft:0,wearRight:0,wearNose:0});
export type Profile=Contents&{
  condition:Condition[];
  cash:number;beaten:number;records:number[];passes:number;travelled:number;bestChain:number;
  car:Car;loan?:Car;parked:Partial<Record<Car,Contents>>;
  rounds:number;carry:number;
  dinner:number;udon:number;pairs:number[];
  air:{time:number;score:number}[];
  runs:PassRecord[];
  book:{roads:boolean[];stamps:boolean[];times:number[]};
};
export function newProfile():Profile{
 return {condition:[fullTank(),fullTank(),fullTank()],book:{roads:[],stamps:[],times:[]},cash:950,beaten:0,rounds:0,carry:-1,dinner:0,udon:-1,pairs:[],records:[],...finish(0),car:0,parked:{},air:[],runs:[emptyPass(),emptyPass()],passes:0,travelled:0,bestChain:0};
}
export function presets(p:Profile){
 return [0,1,...(p.air[1]?[2]:[]),...(p.pairs.some(Boolean)?[3]:[]),...(p.runs.some(r=>r.seal)?[4]:[])];
}
export function hasCar(p:Profile,car:number){
 return car===0||car===1&&p.beaten>=drivers.length||car===2&&!!p.air[0]?.time;
}
export function chooseCar(p:Profile,car:Car,workshop=false){
 if(car===p.car||(!workshop&&!hasCar(p,car)))return false;
 // The garage has a set of trade plates. A road loan does not award the
 // championship, Touring aero or a radio unlock.
 if(!hasCar(p,car))p.loan=car;else delete p.loan;
 p.parked[p.car]=cloneBuild(p);
 Object.assign(p,p.parked[car]??finish(car));
 delete p.parked[car];
 p.car=car;
 return true;
}
export const upgrades = [
  {name:'Turbo',text:'Pull harder through the top of each gear',cost:[480,1150,2450]},
  {name:'Tyres',text:'Carry more speed through a bend',cost:[380,890,1700]},
  {name:'Intercooler',text:'Hold overboost longer and shed heat faster',cost:[380,770,1620]}
];
export type Motorist={
 id:number; s:number; x:number; lane:number; speed:number; cruise:number; kind:number;
 paint:number; brake:number; wide:number; long:number; touched:number; plan:number; indicator:number; kick?:number; shove?:number;
};
const fleetPaint=[0xdbdbce,0xb6bcc6,0x394454,0x3a393c,0x843833,0x344742,0x242632,0x7e8188,0xd7d4c4,0x294067];
export const FIXED=1/120;
export const sec = (s:number)=>{
  const cs=Math.max(0,Math.round(s*100));
  return Math.floor(cs/6000)+':'+((cs%6000)/100).toFixed(2).padStart(5,'0');
};
export class Drive {
  mode:Mode;
  relay?:Relay;
  rally?:Rally;
  freeway?:Journey;
  get road(){return this.freeway??this.rally?.road??route;}
  get width(){return this.freeway?.half??this.rally?.road.half??HALF;}
  // Rounded bumper corners. The flank presented to a barrier becomes
  // nearly a wheelbase wider when the driver swings across the lanes.
  get span(){
    if(!this.freeway)return 1.02;
    const {nose,half}=models[this.car];
    const broadside=Math.abs(Math.sin(this.yaw));
    const width=.28+(half-.23)*Math.abs(Math.cos(this.yaw))+(nose-.28)*broadside;
    // Keep the same rounded flank during a glancing scrape. Otherwise the
    // corner grows into the rail faster than the tyres can separate from it.
    return 1.02+Math.max(0,width-1.02)*smooth((broadside-.22)/.32);
  }
  get leftLimit(){return (this.freeway?.left??-this.width)+this.span;}
  get rightLimit(){return (this.freeway?.right??this.width)-this.span;}
  pair?:Pair;
  id:number;
  profile:Profile;
  car:Car;
  unlocked=false;
  challenge:Driver;
  start:number;
  goal:number;
  s:number;
  x=-LANE*.55;
  yawRate=0; acceleration=0; handbrake=0;
  steerVelocity=0; rollRate=0; pitchRate=0; frontSlip=0; rearSlip=0;
  reverse=false;selector=0;
  boostEnvelope=0;boostKick=0;boostLock=0;
  get signedSpeed(){return this.reverse?-this.speed:this.speed;}
  // Slip and heading are independent. asin(lateral / speed) loses the
  // sign of forward motion halfway around a hairpin or a three-point turn.
  tyreDrift=0;
  get roadSpeed(){return this.signedSpeed*Math.cos(this.tyreDrift-this.yaw);}
  get rack(){
    // More lock for parking and turning around. Same command drives the
    // contact patches, rolling phases, visible spindles and steering wheel.
    return this.steer*(.33+(this.freeway?.275*(1-smooth((this.speed-3)/7)):0));
  }
  // Keep the impulse in the car's frame. Reconstructing just the lateral
  // component loses the direction of travel at 90° and in reverse.
  deflect(drift:number){
    this.tyreDrift=this.speed?clamp(Math.atan2(Math.sin(drift),Math.cos(drift)),-1.4,1.4):0;
    this.lateral=this.signedSpeed*Math.sin(this.tyreDrift-this.yaw);
  }
  resetDynamics(){
    this.tyreDrift=this.selector=this.boostEnvelope=this.boostKick=this.boostLock=0;
    this.steerVelocity=this.rollRate=this.pitchRate=this.frontSlip=this.rearSlip=0;
  }
  speed=0; lateral=0; yaw=0; steer=0; grip=1; revs=920; gear=1;
  gas=0; brake=0; shift=0; roll=0; pitch=0; slide=0; push=0; heat=0; charge=.46; hot=false;
  waiting=false;
  launch=0; recovery=0; inDraft=0; streak=0; streakTime=0; passes=0; close=0; best=0; earned=0; impacts=0;
  clock=0; time=0; countdown=-1; finish=0; won=false; record=false; reward=0; fee:number;
  rotors=new Rotors();
  angles=new WheelAngles();
  rivalAngles=new WheelAngles();
  fuel=1;
  recoverySite?:number;
  wearLeft=0;wearRight=0;wearNose=0;
  get damage(){const total=.46*(this.wearLeft+this.wearRight)+this.wearNose*.82;return total>=.995?1:clamp(total);}
  saveCondition(){
    if(!this.freeway)return;
    const {fuel,wearLeft,wearRight,wearNose}=this;
    const condition:Condition={fuel,wearLeft,wearRight,wearNose};
    if(this.recoverySite!==undefined&&this.damage>=1)condition.recoverySite=this.recoverySite;
    this.profile.condition[this.car]=condition;
  }
  shake=0; flash=0; scrape=0; side=1; bump=0; hitTime=0; tag=''; tagTime=0;
  rivalS:number; rivalX=LANE*.55; rivalSpeed=0; rivalLane=1; rivalSteer=0;
  rivalWet=.79;
  rivalDelay=0; rivalBrake=0; rivalFinish=0;
  rivalGear=1; rivalShift=0; rivalRevs=930; rivalLoad=0;
  rivalReserve=.46; rivalBurst=0; rivalRest=0; rivalPush=0;
  rivalBlocked=0; rivalYield=0;
  vehicles:Motorist[]=[];
  onCue:CueFn=()=>{};
  constructor(profile:Profile,id=0,mode:Mode='duel',seed=121) {
    this.profile=profile;this.car=profile.car;this.mode=mode;this.id=clamp(id,0,(mode==='ridge'?stages:mode==='relay'?broadcasts:drivers).length-1);
    if(mode==='relay')this.relay=new Relay(this.id);
    if(mode==='ridge')this.rally=new Rally(this.id);
    this.challenge=drivers[this.id];
    this.start=this.rally?0:this.relay?.show.start??this.challenge.start;
    this.goal=this.rally?.road.length??(mode==='time'?route.length:mode==='cruise'?Infinity:this.relay?.show.distance??this.challenge.distance);
    this.s=this.start;this.rivalS=this.start;
    this.fee=mode==='duel'?Math.min(profile.cash,this.challenge.stake):0;
    if(!this.rally)this.populate(seed+this.id*301);
  }
  join(){
    if(this.mode!=='duel'||this.countdown>=0||this.pair)return;
    this.pair=new Pair(this.id);
    this.rivalS=this.start+15;
    this.fee=0;
  }
  // The garage may change every part of the current car while the results
  // screen is open. Replays and the other driver's run-out own their state.
  snapshot(){
    const copy:Drive=Object.assign(Object.create(Drive.prototype),this);
    const p=this.profile;
    copy.profile={...p,...cloneBuild(p),condition:p.condition.map(v=>({...v})),book:{roads:p.book.roads.slice(),stamps:p.book.stamps.slice(),times:p.book.times.slice()},
      parked:{},runs:p.runs.map(v=>({...v,splits:v.splits.slice()})),pairs:[...p.pairs],air:p.air.map(v=>({...v})),records:[...p.records]};
    for(const i of [0,1,2] as const)if(p.parked[i])copy.profile.parked[i]=cloneBuild(p.parked[i]!);
    copy.freeway=this.freeway?.copy();
    copy.relay=this.relay?.copy();
    copy.pair=this.pair?.copy();
    copy.rally=this.rally?.copy();
    copy.rotors=this.rotors.copy();
    copy.angles=this.angles.copy();
    copy.rivalAngles=this.rivalAngles.copy();
    copy.vehicles=this.vehicles.map(v=>({...v}));
    copy.onCue=()=>{};
    return copy;
  }
  // Complete the opponent's actual drive through the remaining traffic in
  // short slices, with the winning car off the racing line beyond the gate.
  *runOut(){
    if(this.pair||this.mode!=='duel'||!this.finish||!this.won||this.rivalFinish)return;
    const race=this.snapshot();
    race.x=HALF+6;race.speed=0;
    for(let slice=0;slice<600;slice++){
      for(let i=0;i<48;i++){
        race.time+=FIXED;
        race.traffic(FIXED);
        race.opponent(FIXED);
        if(race.rivalFinish){
          this.rivalFinish=race.rivalFinish;
          return;
        }
      }
      yield;
    }
  }
  get distance(){return this.freeway?.travelled??this.s-this.start;}
  get remaining(){return Math.max(0,this.goal-this.distance);}
  get kmh(){return Math.round(this.speed*3.6);}
  get retired(){return this.mode==='duel'&&this.finish>0&&this.remaining>0;}
  get racing(){return this.countdown===0 && !this.finish;}
  message(text:string,seconds=1.3){this.tag=text;this.tagTime=seconds;}
  populate(seed:number) {
    const r=randomStream(seed);
    this.vehicles=[];
    for(let i=0;i<69;i++){
      const s=this.start+128+i*97+r()*40;
      const lane=Math.floor(r()*3)-1;
      const kind=i===0?5:Math.floor(r()*6);
      const speed=15.5+r()*6+(lane+1)*3+(kind<4?2:0);
      this.vehicles.push({id:i,s,x:lane*LANE,lane,cruise:speed,speed,kind,wide:kind===5?1.17:kind===4?.97:.88,
        long:kind===5?3.7:kind===4?2.4:2.19,paint:kind===2?0xd6b359:fleetPaint[Math.floor(r()*fleetPaint.length)],
        brake:0,touched:0,plan:r()*.37,indicator:0});
    }
  }
  begin(retry=false) {
    if(this.countdown>=0||this.finish)return;
    this.waiting=this.mode==='time'||this.mode==='relay'||!!this.pair||!!this.rally;
    this.countdown=this.mode==='duel'?2.6:this.waiting?1.9:0;
    if(this.mode==='duel'&&!retry)this.profile.cash-=this.fee;
    if(!this.waiting)this.onCue('start',.7,0);
  }
  private traffic(dt:number) {
    // Predict closing speed before changing lanes. Each driver makes its own
    // decision at a staggered cadence, then follows the chosen line smoothly.
    for(const v of this.vehicles) {
      v.plan-=dt;
      v.touched=Math.max(0,v.touched-dt);
      if(v.plan<=0){
        v.plan=.21+mod(v.id*3.61,.14);
        let target=v.cruise;
        let blocked=false;
        const x=v.lane*LANE;
        for(const w of this.vehicles){
          if(v===w || Math.abs(w.x-x)>2.1)continue;
          const d=route.distance(w.s,v.s)-w.long-v.long;
          if(d>=-2 && d<22){
            target=Math.min(target,Math.max(0,w.speed+(d-9)*.6));
            if(target<v.cruise-2)blocked=true;
          }
        }
        if(blocked && v.kind<4 && Math.abs(x-v.x)<.15 && Math.abs(route.distance(v.s,this.s))>30){
          const lane=v.lane===1?0:v.lane+1;
          if(!this.vehicles.some(w=>w!==v && (Math.abs(w.x-lane*LANE)<2.1 || w.lane===lane) && Math.abs(route.distance(w.s,v.s))<23))v.lane=lane;
        }
        if(Math.abs(this.x-v.x)<2&&route.distance(this.s,v.s)>0&&route.distance(this.s,v.s)<17)target=Math.min(target,Math.max(0,this.signedSpeed-2));
        if(this.mode==='duel'&&Math.abs(this.rivalX-v.x)<2.10){
          const distance=route.distance(this.rivalS,v.s);
          if(distance>0&&distance<18)target=Math.min(target,Math.max(0,this.rivalSpeed+(distance-v.long-6)*.55));
        }
        v.brake=target<v.speed-.7?1:0;
        v.speed+=clamp(target-v.speed,-3.2,.62);
      }
      v.indicator=clamp((v.lane*LANE-v.x)*3,-1,1);
      let step=clamp(v.lane*LANE-v.x,-dt*1.48,dt*1.48);
      if(step){
        const blocked=(x:number,s:number)=>Math.abs(route.distance(v.s,s))<v.long+4&&Math.abs(v.x-x)<v.wide+1.11&&(x-v.x)*step>0;
        if(blocked(this.x,this.s)||(this.mode==='duel'&&blocked(this.rivalX,this.rivalS)))step=0;
      }
      v.x+=step;
      v.s+=v.speed*dt;
    }
  }
  private opponent(dt:number) {
    runRival(this,dt);
    // Store the phase in the same tick as the opponent's position. A paused
    // replay can now jump in either direction without advancing the spokes.
    if(this.mode==='duel')advanceRivalWheels(this.rivalAngles,this.id,dt,this.rivalSpeed,this.rivalSteer*.18);
  }
  // The two pieces of each car that can trade momentum are bumpers and
  // flanks. Resolve the contact in track space before moving to the next tick.
  // A velocity-only response lets the faster car tunnel through slow traffic.
  private contact(v:Motorist|null,dz:number,oppositeX?:number){
    if(this.freeway&&v){
      if(oppositeX===undefined&&dz>v.long+models[this.car].nose&&dz<33&&Math.abs(this.x-v.x)<1.7&&this.roadSpeed>23)
        this.inDraft=Math.max(this.inDraft,1-dz/42);
      const hit=trafficImpact(this,v,dz,oppositeX);
      if(!hit)return false;
      if(hit.closing>1.55)this.hit(clamp(.112+hit.closing*.025,.15,1),hit.side,hit.nose);
      return true;
    }
    const x=v?v.x:this.rivalX, speed=v?v.speed:this.rivalSpeed;
    const {half,nose}=models[this.car];
    const side=this.x-x, extent=half+(v?v.wide:.88), reach=nose+(v?v.long:2.17);
    const overlap=extent-Math.abs(side), depth=reach-Math.abs(dz);
    if(dz>reach&&dz<33&&Math.abs(side)<1.7&&this.speed>23)this.inDraft=Math.max(this.inDraft,1-dz/42);
    if(overlap<=0 || depth<=0)return false;
    const n=side>0?1:side<0?-1:x>0?-1:1;
    const rel=this.signedSpeed-speed;
    const lo=this.leftLimit,hi=this.rightLimit;
    const clearX=x+n*(extent+.003);
    const pinned=clearX<lo||clearX>hi;
    let outer=clamp(clearX,lo,hi);
    if(overlap>.0001){
      // Traffic owns its lane. Yield the contact to the rival when the
      // player's far flank is already up against another vehicle.
      for(const car of this.vehicles){
        if(car===v || (car.x-this.x)*n<0 || Math.abs(outer-car.x)>=half+car.wide || Math.abs(this.road.distance(car.s,this.s))>=car.long+nose)continue;
        outer=clamp(car.x-n*(half+car.wide+.004),lo,hi);
        break;
      }
    }
    // Use the side near a glancing corner. A gap narrower than a car is
    // closed unless we were already alongside a vehicle that just merged.
    // Bumper corners are rounded. Sliding past a shallow overlap trades a
    // little longitudinal speed for a sideways kick. A full rear-end hit
    // must still match the slower vehicle, even at the fastest closing rate.
    const corner=dz>0&&rel>2.2&&overlap<.23&&this.lateral*n> -2.75&&
      !pinned&&outer===clearX&&depth<.82;
    if(!corner&&(depth<=overlap || pinned || outer!==clearX)&&depth<.82){
      if(dz>0){
        this.s-=depth+.003;
        this.speed=Math.min(this.speed,Math.max(0,speed-Math.max(0,rel-1.5)*.095));
        if(rel>1.8){
          this.lateral=clamp(this.lateral*.49+n*(1.2+Math.min(rel,42)*.071),-7,7);
          this.hit(clamp(.18+rel*.021,.2,1),n,true);
        }
      }else{
        if(this.reverse){
          this.s+=depth+.003;
          if(rel< -2.2)this.hit(clamp(.13-rel*.032,.16,.63),n);
          this.speed=this.lateral=this.yawRate=0;
          if(v){v.speed=0;v.brake=1;}
          else{this.rivalSpeed=0;this.rivalBrake=1;}
          return true;
        }
        if(v){v.s-=depth+.003;v.speed=Math.min(speed,this.speed);v.brake=1;}
        else{this.rivalS-=depth+.003;this.rivalSpeed=Math.min(speed,this.speed);this.rivalBrake=1;}
        if(rel< -4&&this.speed>3)this.shake=Math.max(this.shake,.19);
      }
    }else{
      const lateralSpeed=Math.max(0,-this.lateral*n);
      this.x=outer;
      if(outer!==clearX){
        if(v)v.x=outer-n*(extent+.003);
        else this.rivalX=outer-n*(extent+.003);
      }
      this.lateral=n*Math.max(corner?1.6:.5,Math.abs(this.lateral)*.23);
      if(corner){
        this.speed*=1-clamp(rel*(.0011+.005*overlap),.018,.11);
        this.hit(.16+.54*overlap,n);
        this.onCue('scrape',clamp(rel/56,.26,.82),-n);
      }else if(lateralSpeed>1.05){
        this.speed*=1-clamp(lateralSpeed*.009,.02,.12);
        this.hit(clamp(.2+lateralSpeed*.05,.2,.82),n);
      }
    }
    return true;
  }
  private scuff(side:number,amount:number){
    if(this.freeway)amount*=.29;
    if(side<0)this.wearLeft=clamp(this.wearLeft+amount);
    else this.wearRight=clamp(this.wearRight+amount);
  }
  private hit(amount:number,side:number,nose=false){
    if(this.hitTime>0)return;
    // side is the rebound normal. Paint transfer belongs on the opposite
    // side. Store absolute amounts so a scrub backwards removes later wear.
    if(nose)this.wearNose=clamp(this.wearNose+amount*(this.freeway?.34:.83));
    else this.scuff(-side,.16+amount*.71);
    this.hitTime=.45;this.impacts++;this.streak=0;this.streakTime=0;
    this.flash=amount;this.shake=Math.max(this.shake,amount);this.side=side;this.bump=.38*amount;
    this.onCue('hit',amount,-side);
  }
  private pass(d:number,dx:number,v:Motorist) {
    if(this.reverse||v.touched || this.speed<v.speed+4 || d>=0)return;
    v.touched=1.8;
    const clearance=Math.abs(dx)-v.wide-models[this.car].half;
    const near=clearance<1.1;
    this.passes++;
    if(near){this.close++;this.streak++;this.streakTime=5;this.best=Math.max(this.best,this.streak);}
    const amount=near?28+Math.min(8,this.streak)*8:6;
    this.earned+=amount;
    this.charge=clamp(this.charge+(near?.25:.045));
    this.onCue('pass',near?1:.26,clamp(-dx/3,-1,1));
    if(near)this.message('CLOSE PASS  ×'+this.streak+'   +'+amount,.95);
  }
  // Keep the same odometer, navigation and traffic while changing cars.
  // Only the mechanical state of the car under the driver changes.
  board(car:Car){
    if(car===this.car||!this.freeway)return;
    this.saveCondition();
    chooseCar(this.profile,car,true);
    this.car=car;
    this.resetDynamics();
    this.angles=new WheelAngles();this.rotors=new Rotors();
    this.heat=0;this.hot=false;this.charge=.46;
    this.recoverySite=undefined;
    Object.assign(this,this.profile.condition[car]);
    this.reverse=false;this.gear=1;this.revs=920;
    this.pitch=this.roll=this.slide=this.steer=this.shift=this.push=0;
    this.bump=this.shake=this.flash=this.scrape=this.hitTime=0;
  }
  park(){
    if(!this.freeway||!this.racing)return;
    this.freeway.bank(this.profile);
    this.saveCondition();
    this.profile.cash+=this.earned;
    this.earned=0;
    this.speed=this.lateral=this.acceleration=this.yawRate=this.steer=this.gas=this.brake=0;
    this.resetDynamics();
  }
  private settle(){
    if(this.finish)return;
    this.finish=1;
    this.won=this.mode==='duel'?!this.retired&&(!this.rivalFinish||this.time<=this.rivalFinish):this.mode==='time';
    const p=this.profile;
    this.record=!this.rally&&!this.pair&&!this.relay&&!this.retired && this.mode!=='cruise' && (!p.records[this.mode==='time'?5:this.id] || this.time<p.records[this.mode==='time'?5:this.id]);
    if(this.record)p.records[this.mode==='time'?5:this.id]=this.time;
    if(!this.pair&&this.won&&this.mode==='duel'){
      this.unlocked=this.id===drivers.length-1&&p.beaten<drivers.length;
      p.beaten=Math.max(p.beaten,this.id+1);
    }
    let prize=this.mode==='time'?650:this.challenge.stake+this.fee;
    if(this.pair){
      this.won=!this.retired&&this.pair.ready;
      prize=this.pair.prize;
      if(this.won){
        const old=p.pairs[this.id];
        this.unlocked=!p.pairs.some(Boolean);
        this.record=!old||this.time<old;
        if(this.record)p.pairs[this.id]=this.time;
      }
    }
    if(this.relay){
      const r=this.relay,old=p.air[this.id];
      this.won=r.ready&&this.time<=r.show.seconds;
      prize=r.show.prize+(r.clear?180:0)+45*r.centres;
      if(this.won){
        this.unlocked=!old;
        this.record=!old||this.time<old.time;
        p.air[this.id]={time:Math.min(this.time,old?.time??Infinity),score:Math.max(r.hits,old?.score??0)};
      }
    }
    this.reward=this.rally?this.rally.finish(this):this.earned+(this.won?prize:0);
    this.freeway?.bank(p);
    this.saveCondition();
    p.cash+=this.reward;p.passes+=this.passes;p.bestChain=Math.max(p.bestChain,this.best);p.travelled+=Math.round(this.distance);
    this.onCue('finish',this.won?1:.5,0);
  }
  bank(){
    if(!this.pair&&this.racing&&(this.mode==='cruise'||this.rivalFinish>0))this.settle();
  }
  step(input:Control,dt=FIXED){
    if(this.freeway?.servicing)return;
    this.clock+=dt;
    if(this.finish) return;
    const throttle=this.freeway&&this.fuel===0?0:clamp(input.gas),brake=clamp(input.brake);
    // Stage the whole field. A delayed touch on Gas cannot change a trial's
    // first gap, cost time, or make the ghost pull away on the start line.
    if(this.waiting){
      if(throttle<.09)return;
      this.waiting=false;
      this.onCue('start',.7,0);
    }
    if(!this.freeway)this.traffic(dt);
    if(this.countdown<0)return;
    if(this.countdown>0){
      this.countdown=Math.max(0,this.countdown-dt);
      this.revs=damp(this.revs,950+throttle*4750,7,dt);
      if(this.mode==='duel'){
        const rpm=this.countdown<1.4?3350+this.id*180+470*Math.cos(this.countdown*13):1070;
        this.rivalRevs=damp(this.rivalRevs,rpm,10,dt);
        this.rivalLoad=clamp((this.rivalRevs-1000)/5700);
      }
      if(this.countdown===0){
        if(this.revs>3000&&this.revs<5650){this.launch=.72;this.message('CLEAN LAUNCH');}
        this.onCue('start',1,0);
      }
      return;
    }
    this.time+=dt;
    this.rivalWet=input.wet??.79;
    this.opponent(dt);
    this.shake=Math.max(0,this.shake-dt*3.2);this.flash=Math.max(0,this.flash-dt*4);
    this.hitTime=Math.max(0,this.hitTime-dt);
    this.bump=damp(this.bump,0,13,dt);
    this.scrape=Math.max(0,this.scrape-2.1*dt);
    this.streakTime=Math.max(0,this.streakTime-dt);
    if(this.streakTime===0)this.streak=0;
    this.tagTime=Math.max(0,this.tagTime-dt);
    this.shift=Math.max(0,this.shift-dt);this.launch=Math.max(0,this.launch-dt);
    this.recovery=Math.max(0,this.recovery-dt);
    const disabled=this.freeway&&this.damage>=1;
    direction(this,input,dt);
    const demand=this.reverse?brake:throttle;
    this.gas=damp(this.gas,(this.fuel?demand:0)*(1-clamp(this.recovery*3)),22,dt);
    this.brake=damp(this.brake,this.reverse?clamp(input.gas):brake,27,dt);
    if(this.heat>.995 && !this.hot){this.hot=true;this.message('HOT   /   LIFT TO COOL',2.2);}
    if(this.hot&&this.heat<.44)this.hot=false;
    const body=models[this.car],gearAt=body.gears;
    let want=this.gear;
    if(this.gear<gearAt.length-1 && this.speed>gearAt[this.gear]) want++;
    else if(this.gear>1 && this.speed<gearAt[this.gear-1]*.82)want--;
    if(want!==this.gear&&this.shift===0){
      this.onCue('shift',want>this.gear?.86:.46,0);
      this.gear=want;this.shift=.15;
    }
    const rpm=Math.max(930+(this.speed<14?this.gas*2200:0),Math.min(body.redline+330,this.speed/(this.reverse?14:gearAt[this.gear])*body.redline));
    this.revs=damp(this.revs,rpm,22,dt);
    const before=this.s;
    const lastSpeed=this.speed;
    const ds=this.reverse?backUp(this,input,dt):advance(this,input,dt);
    if(disabled&&!this.reverse){
      // A damaged engine enters limp mode. Shed the remaining momentum
      // progressively rather than snapping the car to 20 km/h on impact.
      const ceiling=Math.max(20/3.6,lastSpeed-5.6*dt);
      if(this.speed>ceiling){
        this.lateral*=ceiling/this.speed;
        this.speed=ceiling;
      }
    }
    // Integrate pressure at the fixed simulation rate, including the
    // shutter's release after an upshift. One impulse per deliberate pull.
    this.boostLock=Math.max(0,this.boostLock-dt);
    if(this.push>.06&&this.boostEnvelope<.04&&!this.boostLock){
      this.boostKick=1;this.boostLock=.8;
    }
    this.boostEnvelope=damp(this.boostEnvelope,Math.sqrt(this.push),this.push>this.boostEnvelope?14:5.9,dt);
    this.boostKick=damp(this.boostKick,0,5.2,dt);
    this.inDraft=0;
    this.freeway?.sync(this,dt);
    const low=this.leftLimit,high=this.rightLimit;
    if(this.x<low||this.x>high) {
      const n=this.x<low?-1:1;
      const tip=this.freeway?.impact(n)??0;
      const backwards=this.roadSpeed<0;
      const taper=n<0?this.freeway?.apronSlope(backwards)??0:0;
      const slope=tip+taper;
      const panel=this.freeway?Math.sign(n*Math.cos(this.yaw)+(backwards?-slope:slope)*Math.sin(this.yaw))||n:n;
      const nose=tip>0||!!this.freeway&&-n*Math.sin(this.yaw)>.72;
      const forward=Math.sqrt(Math.max(0,this.speed**2-this.lateral**2));
      const normal=Math.max(0,(n*this.lateral+forward*slope)/Math.sqrt(1+slope*slope));
      const scrape=this.scrape>0;
      const previous=this.side===-n && scrape;
      const pressing=input.steer*n*(backwards?-1:1)>.18;
      if(tip>0&&this.freeway?.openMedian){
        // Project back along the sloped guard's normal. Correcting only
        // across the road would add sideways travel on the impact tick.
        const setback=Math.min(Math.abs(this.s-before),(this.x-high)*tip/(1+tip*tip));
        this.s+=(backwards?1:-1)*setback;
        this.x=high;
        this.freeway.sync(this);
        this.x=this.rightLimit;
      }else this.x=n<0?low:high;
      // Resolve the normal impulse at the rail. A shallow kiss deflects the
      // nose, while a square hit sheds the velocity directed into the wall.
      // After separation there is no rail force and no steering override.
      const approach=this.speed;
      const abrasion=smooth(approach/5);
      if(normal>0){
        const along=Math.sqrt(Math.max(0,this.speed*this.speed-normal*normal));
        // Crumple and drivetrain interruption rise continuously with the
        // impact impulse. The sound threshold must not change the physics.
        const strike=smooth((normal-2.3)/10.5);
        this.speed=along*(1-.77*strike);
        this.recovery=Math.max(this.recovery,1.65*smooth((normal-2.3)/8.4));
        if(normal>4.5){
          this.hit(Math.min(.92,normal/15),-panel,nose);
          this.message('IMPACT   /   RECOVER',Math.max(.55,this.recovery));
        }
        if(!scrape){
          this.onCue('scrape',clamp(this.speed/40),n);
          if(!nose)this.scuff(panel,abrasion*(.047+.12*clamp(this.speed/61)));
          this.speed*=1-clamp(.006*normal,0,.18);
        }
        if(!nose)this.scuff(panel,abrasion*this.speed*dt*.028);
        this.scrape=.84;this.side=-n;
        // A continued grind expends longitudinal speed in proportion to
        // the impulse against the barrier. Rapid returns to the same
        // rail sustain the scrub even if a contact falls between ticks.
        const friction=previous?.13+.56*smooth(approach/21):.17;
        this.speed=Math.max(0,this.speed-Math.min(this.speed*.18,normal*friction));
        this.speed*=1-(pressing?.63:previous?.35:.095)*dt*smooth(approach/33);
      }
      const restitution=pressing?.08:previous?.19:.51;
      const bounce=Math.min(this.speed*.31,normal*restitution,4.2);
      // A narrowing edge has a forward tangent of its own. Separating
      // along it avoids dragging a straight car sideways down the taper.
      const heading=(backwards?-n:n)*(Math.atan(taper)+Math.asin(bounce/Math.max(.01,this.speed)))
        +(this.freeway&&this.reverse!==backwards?Math.PI:0);
      // The tyre velocity changes on contact. The body has angular
      // inertia. A frictional impulse through the leading axle starts
      // a rotation, it cannot instantly align the car with the rebound.
      const delta=this.freeway?Math.atan2(Math.sin(heading-this.yaw),Math.cos(heading-this.yaw)):heading-this.yaw;
      const leverage=1-smooth((approach-30)/25);
      const spin=Math.min(1.35,normal*(previous?5.4:.24+.12*leverage+taper*1.65),Math.abs(delta)*(previous?29:4.6+4.4*leverage));
      const rate=spin*Math.sign(delta);
      this.yaw+=rate*dt*.5;
      this.yawRate=clamp(this.yawRate*.24-rate,-1.5,1.5);
      if(this.freeway)this.deflect(this.yaw-heading);
      else this.lateral=-n*bounce;
    }
    this.freeway?.traffic(this,dt);
    for(const v of this.vehicles){
      const d=this.road.distance(v.s,this.s);
      if(Math.abs(d)>44)continue;
      if(this.contact(v,d))v.touched=1.6;
      // Pay out once both bumpers clear. Sideswiping a car cannot start a chain.
      const end=d+v.long+body.nose;
      if(end<0 && end+(this.roadSpeed-v.speed)*dt>=0)this.pass(end,this.x-v.x,v);
    }
    // A bumper can reach a wide oncoming vehicle before the centre of
    // the car changes roads. This is contact only, never a pass or draft.
    if(this.freeway&&this.x+this.span>this.width){
      const peer=this.freeway.oppositeLane(this.x);
      if(peer)for(const car of this.freeway.flow.nearby){
        if(car.link!==peer.link||Math.abs(car.s-peer.s)>car.long+body.nose+body.half)continue;
        const proxy={...car};
        if(!this.contact(proxy,car.s-peer.s,peer.x))continue;
        proxy.touched=1.6;
        this.freeway.flow.commit(car,proxy,car.s,car.x);
      }
    }
    if(this.mode==='duel')this.contact(null,route.distance(this.rivalS,this.s));
    this.freeway?.endStep(this,before,dt);
    if(this.freeway&&!disabled&&this.damage>=1)this.message('LIMP MODE   /   20 KM/H',2.8);
    this.pair?.step(this,dt,throttle);
    this.rally?.step(this,before,dt);
    const relay=this.relay;
    if(relay?.next&&this.distance>=relay.next.at){
      const crossing=clamp((this.start+relay.next.at-before)/Math.max(.0001,this.s-before));
      const result=relay.cross(this.distance,this.x-this.lateral*(1-crossing)*dt,this.speed,this.time-dt*(1-crossing));
      if(result==='centre'||result==='lock'){
        this.charge=clamp(this.charge+(result==='centre'?.25:.1));
        this.message(result==='centre'?'ON CENTRE   +25% BOOST':'ON AIR   +10% BOOST',1.3);
      }else this.message(result==='slow'?'TOO SLOW':'NO SIGNAL',1.35);
    }
    if(this.distance>=this.goal){
      this.time-=dt*clamp((this.distance-this.goal)/Math.max(1e-8,ds));
      this.settle();
    }
  }
}
