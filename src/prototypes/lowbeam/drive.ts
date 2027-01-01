import { cloneBuild, finish, models, type Car, type Contents } from './chassis.ts';
import { Rotors } from './rotors.ts';
import { WheelAngles } from './cars/wheel-angles.ts';
import { broadcasts, Relay } from './relay.ts';
import { Rally, stages, emptyPass, type PassRecord } from './ridge/rally.ts';
import { Pair } from './meet/pair.ts';
import { runRival } from './rivals.ts';
import { spec } from './settings.ts';
import { clamp, damp, HALF, LANE, mod, randomStream, route } from './route.ts';

export type Mode = 'duel'|'time'|'cruise'|'relay'|'ridge';
export type Control = { steer:number; gas:number; brake:number; hand:boolean; boost:boolean; wet?:number };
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
export type Profile=Contents&{
  cash:number;beaten:number;records:number[];passes:number;travelled:number;bestChain:number;
  car:Car;parked:Partial<Record<Car,Contents>>;
  rounds:number;carry:number;
  dinner:number;udon:number;pairs:number[];
  air:{time:number;score:number}[];
  runs:PassRecord[];
};
export function newProfile():Profile{
 return {cash:950,beaten:0,rounds:0,carry:-1,dinner:0,udon:-1,pairs:[],records:[],...finish(0),car:0,parked:{},air:[],runs:[emptyPass(),emptyPass()],passes:0,travelled:0,bestChain:0};
}
export function presets(p:Profile){
 return [0,1,...(p.air[1]?[2]:[]),...(p.pairs.some(Boolean)?[3]:[]),...(p.runs.some(r=>r.seal)?[4]:[])];
}
export function hasCar(p:Profile,car:number){
 return car===0||car===1&&p.beaten>=drivers.length||car===2&&!!p.air[0]?.time;
}
export function chooseCar(p:Profile,car:Car){
 if(car===p.car||!hasCar(p,car))return false;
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
 paint:number; brake:number; wide:number; long:number; touched:number; plan:number; indicator:number;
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
  get road(){return this.rally?.road??route;}
  get width(){return this.rally?.road.half??HALF;}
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
  speed=0; lateral=0; yaw=0; steer=0; grip=1; revs=920; gear=1;
  gas=0; brake=0; shift=0; roll=0; pitch=0; slide=0; push=0; heat=0; charge=.46; hot=false;
  waiting=false;
  launch=0; inDraft=0; streak=0; streakTime=0; passes=0; close=0; best=0; earned=0; impacts=0;
  clock=0; time=0; countdown=-1; finish=0; won=false; record=false; reward=0; fee:number;
  rotors=new Rotors();
  angles=new WheelAngles();
  wearLeft=0;wearRight=0;wearNose=0;
  shake=0; flash=0; scrape=0; side=1; bump=0; hitTime=0; tag=''; tagTime=0;
  rivalS:number; rivalX=LANE*.55; rivalSpeed=0; rivalLane=1; rivalSteer=0;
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
    copy.profile={...p,...cloneBuild(p),parked:{},runs:p.runs.map(v=>({...v,splits:v.splits.slice()})),pairs:[...p.pairs],air:p.air.map(v=>({...v})),records:[...p.records]};
    for(const i of [0,1,2] as const)if(p.parked[i])copy.profile.parked[i]=cloneBuild(p.parked[i]!);
    copy.relay=this.relay?.copy();
    copy.pair=this.pair?.copy();
    copy.rally=this.rally?.copy();
    copy.rotors=this.rotors.copy();
    copy.angles=this.angles.copy();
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
  get distance(){return this.s-this.start;}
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
        if(Math.abs(this.x-v.x)<2&&route.distance(this.s,v.s)>0&&route.distance(this.s,v.s)<17)target=Math.min(target,Math.max(0,this.speed-2));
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
  private opponent(dt:number) { runRival(this,dt); }
  // The two pieces of each car that can trade momentum are bumpers and
  // flanks. Resolve the contact in track space before moving to the next tick.
  // A velocity-only response lets the faster car tunnel through slow traffic.
  private contact(v:Motorist|null,dz:number){
    const x=v?v.x:this.rivalX, speed=v?v.speed:this.rivalSpeed;
    const {half,nose}=models[this.car];
    const side=this.x-x, extent=half+(v?v.wide:.88), reach=nose+(v?v.long:2.17);
    const overlap=extent-Math.abs(side), depth=reach-Math.abs(dz);
    if(dz>reach&&dz<33&&Math.abs(side)<1.7&&this.speed>23)this.inDraft=Math.max(this.inDraft,1-dz/42);
    if(overlap<=0 || depth<=0)return false;
    const n=side>0?1:side<0?-1:x>0?-1:1;
    const rel=this.speed-speed;
    const boundary=HALF-1.02;
    const clearX=x+n*(extent+.003);
    const pinned=Math.abs(clearX)>boundary;
    let outer=clamp(clearX,-boundary,boundary);
    if(overlap>.0001){
      // Traffic owns its lane. Yield the contact to the rival when the
      // player's far flank is already up against another vehicle.
      for(const car of this.vehicles){
        if(car===v || (car.x-this.x)*n<0 || Math.abs(outer-car.x)>=half+car.wide || Math.abs(route.distance(car.s,this.s))>=car.long+nose)continue;
        outer=clamp(car.x-n*(half+car.wide+.004),-boundary,boundary);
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
    if(side<0)this.wearLeft=clamp(this.wearLeft+amount);
    else this.wearRight=clamp(this.wearRight+amount);
  }
  private hit(amount:number,side:number,nose=false){
    if(this.hitTime>0)return;
    // side is the rebound normal. Paint transfer belongs on the opposite
    // side. Store absolute amounts so a scrub backwards removes later wear.
    if(nose)this.wearNose=clamp(this.wearNose+amount*.83);
    else this.scuff(-side,.16+amount*.71);
    this.hitTime=.45;this.impacts++;this.streak=0;this.streakTime=0;
    this.flash=amount;this.shake=Math.max(this.shake,amount);this.side=side;this.bump=.38*amount;
    this.onCue('hit',amount,-side);
  }
  private pass(d:number,dx:number,v:Motorist) {
    if(v.touched || this.speed<v.speed+4 || d>=0)return;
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
    p.cash+=this.reward;p.passes+=this.passes;p.bestChain=Math.max(p.bestChain,this.best);p.travelled+=Math.round(this.distance);
    this.onCue('finish',this.won?1:.5,0);
  }
  bank(){
    if(!this.pair&&this.racing&&(this.mode==='cruise'||this.rivalFinish>0))this.settle();
  }
  step(input:Control,dt=FIXED){
    this.clock+=dt;
    if(this.finish) return;
    const throttle=clamp(input.gas),brake=clamp(input.brake);
    // Stage the whole field. A delayed touch on Gas cannot change a trial's
    // first gap, cost time, or make the ghost pull away on the start line.
    if(this.waiting){
      if(throttle<.09)return;
      this.waiting=false;
      this.onCue('start',.7,0);
    }
    this.traffic(dt);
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
    this.opponent(dt);
    this.shake=Math.max(0,this.shake-dt*3.2);this.flash=Math.max(0,this.flash-dt*4);
    this.hitTime=Math.max(0,this.hitTime-dt);
    this.bump=damp(this.bump,0,13,dt);
    this.scrape=Math.max(0,this.scrape-2.1*dt);
    this.streakTime=Math.max(0,this.streakTime-dt);
    if(this.streakTime===0)this.streak=0;
    this.tagTime=Math.max(0,this.tagTime-dt);
    this.shift=Math.max(0,this.shift-dt);this.launch=Math.max(0,this.launch-dt);
    const [power,tyres,cool]=this.profile.upgrades;
    this.gas=damp(this.gas,throttle,22,dt);
    this.brake=damp(this.brake,brake,27,dt);
    if(this.heat>.995 && !this.hot){this.hot=true;this.message('HOT   /   LIFT TO COOL',2.2);}
    if(this.hot&&this.heat<.44)this.hot=false;
    const boost=input.boost&&this.charge>0&&this.gas>.4&&this.speed>9&&!this.hot;
    if(boost && this.push<.01)this.onCue('boost',.78,0);
    this.push=damp(this.push,boost?1:0,9,dt);
    this.charge=clamp(this.charge+dt*(boost?-.24+.018*cool:.08*this.inDraft));
    this.heat=clamp(this.heat+dt*(this.push*spec['engine.heat']*.01-(.069+.071*(1-this.gas)+cool*.017)));
    this.inDraft=0;
    const body=models[this.car],gearAt=body.gears;
    let want=this.gear;
    if(this.gear<gearAt.length-1 && this.speed>gearAt[this.gear]) want++;
    else if(this.gear>1 && this.speed<gearAt[this.gear-1]*.82)want--;
    if(want!==this.gear&&this.shift===0){
      this.onCue('shift',want>this.gear?.86:.46,0);
      this.gear=want;this.shift=.15;
    }
    const rpm=Math.max(930+(this.speed<14?this.gas*2200:0),Math.min(body.redline+330,this.speed/gearAt[this.gear]*body.redline));
    this.revs=damp(this.revs,rpm,22,dt);
    const targetSteer=clamp(input.steer,-1,1);
    this.steer=damp(this.steer,targetSteer,targetSteer===0?spec['wheel.release']:spec['wheel.turn'],dt);
    const f=this.road.frame(this.s),width=this.width;
    const speed=this.speed;
    const slide=input.hand&&speed>10;
    this.slide=damp(this.slide,slide?1:0,slide?5:3.8,dt);
    // Semi-assisted steering. Tyres fight outward drift until grip runs out.
    const curve=f.curve, g=(1+.082*tyres)*body.grip;
    const load=curve*speed*speed;
    const lift=this.car?(1-this.gas)*clamp((speed-32)/31)*clamp(Math.abs(this.steer)*2+.03*Math.abs(load)):0;
    // The pass rewards a late apex. A light steering assist on gentle bends
    // gives way to understeer above the tyres' useful cornering load.
    const outside=this.rally?load*.27+Math.sign(load)*(
      .83*Math.max(0,Math.abs(load)-spec['tyre.break']*g*1.22)
     +2.47*Math.max(0,Math.abs(load)-24*g)):
      load*.275+Math.sign(load)*Math.max(0,Math.abs(load)-spec['tyre.break']*g)*.66;
    const rate=(spec['tyre.grip']+tyres*.36)*body.turn*(1-.62*this.slide-.083*lift);
    // The short front-drive car reaches a gap early. Under a heavy right
    // foot its front tyres have less lateral authority. Lift and the nose
    // turns in. On boost this is an intentional choice between line and pace.
    const front=this.car===2;
    const effort=front?clamp(.8*this.gas+.42*this.push)*clamp((speed-13)/28)*clamp(.93*Math.abs(this.steer)+.035*Math.abs(load)):0;
    const desired=this.steer*Math.min(spec['wheel.speed'],speed*.71)*g*
     (1+.18*this.slide+(front?.214:.12)*lift-effort*.138);
    this.lateral+=(desired*rate-outside-this.lateral*rate)*dt;
    // When the wheel is released, guide the tyres off the rail for the
    // fraction of a second in which the chassis is still rebounding. Holding
    // a direction into the barrier intentionally keeps the full scrape cost.
    if(this.scrape>0&&Math.abs(this.x)>width-1.65&&targetSteer*Math.sign(this.x)<.18){
      const away=-Math.sign(this.x);
      this.lateral=away*Math.max(this.lateral*away,this.scrape*(.64+speed*.023));
    }
    this.lateral=clamp(this.lateral,-15,15);
    this.x+=this.lateral*dt;
    this.yaw=damp(this.yaw,-Math.atan2(this.lateral,Math.max(18,speed))*.72-this.steer*(.038+spec['tyre.slip']*Math.PI/180*this.slide+lift*.09)-curve*1.65,11,dt);
    this.roll=damp(this.roll,.0025*clamp(this.steer*15+load*.45,-21,21),8,dt);
    this.pitch=damp(this.pitch,.012*this.gas-.028*this.brake-.014*(this.shift>0?1:0),11,dt);
    this.grip=clamp(1-this.slide-Math.max(0,Math.abs(load)-spec['tyre.break']*g)/32);
    const atSpeed=front?clamp((speed-23)/40):0;
    const pull=body.drive*(1-.172*atSpeed);
    const accel=(spec['engine.pull']*pull+.87*power)/(1+.014*speed);
    const drag=.29+speed*speed*body.drag+Math.max(-.26,f.f.y*9.81);
    const braking=spec['engine.brake']*this.brake*body.brake;
    const force=this.gas*accel*(this.shift>.07?.22:1)*(this.hot?.65:1)+this.launch*6-drag-braking-this.slide*4.6+this.push*spec['engine.boost'];
    const scrub=this.rally?Math.min(10,Math.max(0,Math.abs(load)-22*g)*.26):0;
    this.speed=clamp(this.speed+(force-scrub)*dt,0,body.limit);
    this.angles.step(this.car,dt,this.speed,this.steer*.33);
    this.rotors.step(this.car,dt,(speed+this.speed)*.5,braking,this.slide,input.wet??0);
    if(Math.abs(this.x)>width-1.02) {
      const n=Math.sign(this.x);
      this.x=n*(width-1.02);
      if(Math.abs(this.lateral)>4.5&&this.speed>6){
        this.hit(Math.min(.86,Math.abs(this.lateral)/13),-n);
        if(!this.rally)this.speed*=.91;
      }
      const separating=targetSteer*n<.18&&this.speed>5;
      this.lateral=-n*Math.max(separating?1.68:0,this.lateral*n*.23);
      if(this.speed>5) {
        if(this.scrape===0){
          this.onCue('scrape',clamp(this.speed/40),n);
          this.scuff(n,.047+.12*clamp(this.speed/61));
          if(this.rally)this.speed*=1-clamp((Math.abs(this.lateral)+Math.abs(load)*.18)*.036,.08,.39);
          else if(separating)this.speed*=.975;
        }
        this.scuff(n,this.speed*dt*.017);
        this.scrape=.84;this.side=-n;
        this.speed*=1-(this.rally?.84:separating?.24:.44)*dt;
      }
    }
    const before=this.s;
    // The inside line is shorter. Avoid adding distance when parked.
    const distanceScale=this.rally?1/(1-curve*this.x):1;
    this.s+=this.speed*dt*distanceScale;
    for(const v of this.vehicles){
      const d=route.distance(v.s,this.s);
      if(Math.abs(d)>44)continue;
      if(this.contact(v,d))v.touched=1.6;
      // Pay out once both bumpers clear. Sideswiping a car cannot start a chain.
      const end=d+v.long+body.nose;
      if(end<0 && end+(this.speed-v.speed)*dt>=0)this.pass(end,this.x-v.x,v);
    }
    if(this.mode==='duel')this.contact(null,route.distance(this.rivalS,this.s));
    this.pair?.step(this,dt);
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
      this.time-=Math.min(dt,(this.distance-this.goal)/Math.max(.01,this.speed*distanceScale));
      this.settle();
    }
  }
}
