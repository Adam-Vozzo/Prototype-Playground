// The bellship is a second, voluntary workshop. Its deck runs only on screen.
// All the foundry's own production, purchases and flights remain independent.
export const courses = [
  {
    name:'Pearl Shoals', treasure:'a moon pearl', shade:'#83e9ee', lamps:4,
    orders:[[2,1],[1,2],[1,1]],
    description:'Carry twelve lights to the islands. Watch the glass and flame orders change as you go.',
  },
  {
    name:'Thunderhead', treasure:'storm wings', shade:'#c9b6ff', lamps:5,
    orders:[[1,2],[2,2],[3,1]],
    description:'Send both helpers to the marked station before lightning strikes for a free burst of speed.',
  },
  {
    name:'Star Orchard', treasure:'a flowering crown', shade:'#ffc185', lamps:6,
    orders:[[2,2],[1,3],[3,1]],
    description:'Help finish a job at each station. Three flowers bloom into a free lantern. Then start another set.',
  },
] as const;
export const jobNames = ['Glass','Rigging','Flame'] as const;
export const supplies = 6;
export const crossing = .72;
export const lampFlight=1.14, portChange=1.07;
export const duration = [4.1,6.8,3.8];
export const windTime=3.35, recharge=13.5, interval=7;
const fork=[2,0,1,0,2,1];
export type VoyageCue='glass'|'flame'|'fitted'|'light'|'bloom'|'gale'|'port'|'harbor'|'crew'|'bolt';
interface Parcel { side:0|2; time:number }
type Triple=[number,number,number];
const empty=():Triple=>[0,0,0];
const bounded=(n:unknown,cap:number,fallback=0)=>
  typeof n==='number' && Number.isFinite(n) && n>=0 && n<=cap ? n : fallback;
function three(list:unknown,cap:number,integer=false):Triple {
  return empty().map((_,i)=>{
    const n=Array.isArray(list)?bounded(list[i],cap):0;
    return integer?Math.floor(n):n;
  }) as Triple;
}

export class Voyage {
  readonly index:number;
  time=0;
  lit=0;
  focus=0;
  hands=[0,0];
  stock=empty();
  work=empty();
  fitting=false;
  parcels:Parcel[]=[];
  wind=0;
  cooldown=0;
  lastLight=-6;
  lastPort=-6;
  outgoing:{time:number,number:number,flower:boolean}[]=[];
  flowers=0;
  lightning=0;
  gifts=0;
  cue?:(key:VoyageCue,side:number,delay?:number)=>void;

  constructor(index:number) { this.index=index; }

  get course(){ return courses[this.index]; }
  get target(){ return this.course.lamps*3; }
  get done(){ return this.lit>=this.target; }
  get leg(){ return Math.min(2,Math.floor(this.lit/this.course.lamps)); }
  get order(){ return this.course.orders[this.leg]; }
  get nextBolt(){ return fork[Math.floor(this.time/interval)%fork.length]; }
  get lastBolt(){ return fork[(Math.floor(this.time/interval)+fork.length-1)%fork.length]; }
  get untilBolt(){ return interval-this.time%interval; }
  missing(side:0|2){ return Math.max(0,this.order[side===0?0:1]-this.stock[side]); }
  inTransit(side:number){
    let n=0;
    for(const p of this.parcels) if(p.side===side)n++;
    return n;
  }
  full(side:number){ return this.stock[side]+this.inTransit(side)>=supplies; }
  at(i:number){ return +(this.hands[0]===i)+ +(this.hands[1]===i); }
  // A blossom and a hand-made light can leave together. At a change
  // of port, hold the second one until the first light touches down.
  // The next island then slides into place during the flight.
  depart(lamp:{time:number,number:number}){
    const boundary=this.lit-(this.lit%this.course.lamps);
    return lamp.number>boundary?Math.max(lamp.time,this.lastPort+lampFlight):lamp.time;
  }
  get awaitingDelivery(){
    return !this.fitting&&(this.missing(0)>0||this.missing(2)>0)
      &&this.missing(0)<=this.inTransit(0)&&this.missing(2)<=this.inTransit(2);
  }
  get slowest() {
    if(!this.fitting && (this.missing(0)||this.missing(2))) {
      const glass=this.missing(0)-this.inTransit(0), flame=this.missing(2)-this.inTransit(2);
      return glass>=flame?0:2;
    }
    return 1;
  }

  send(job:number){
    if(this.done || !Number.isInteger(job) || job<0 || job>2 || this.focus===job)return false;
    this.focus=job;
    this.cue?.('crew',job);
    return true;
  }

  ring(){
    if(this.done || this.cooldown>0 || this.wind>0)return false;
    this.wind=windTime;
    this.cooldown=recharge;
    this.cue?.('gale',1);
    return true;
  }

  private light(bonus:boolean){
    if(this.done)return;
    this.lit++;
    this.lastLight=this.time;
    const lamp={time:this.time,number:this.lit,flower:bonus};
    this.outgoing.push(lamp);
    if(this.outgoing.length>4)this.outgoing.shift();
    const port=this.lit%this.course.lamps===0;
    if(port)this.lastPort=this.time;
    this.cue?.(this.done?'harbor':port?'port':bonus?'bloom':'light',1,this.depart(lamp)-this.time);
  }

  private finish(job:0|1|2) {
    this.work[job]=0;
    if(job===1) {
      this.fitting=false;
      this.light(false);
    } else {
      this.parcels.push({side:job,time:0});
      this.cue?.(job===0?'glass':'flame',job);
    }
    if(this.index===2 && this.at(job) && !this.done) {
      this.flowers|=1<<job;
      if(this.flowers===7){
        this.flowers=0;
        this.gifts++;
        this.light(true);
      }
    }
  }

  step(dt:number){
    if(this.done)return;
    const bolt=this.index===1 && Math.floor((this.time+dt)/interval)>Math.floor(this.time/interval);
    const side=bolt?this.nextBolt:-1;
    this.time+=dt;
    for(let i=0;i<2;i++) {
      const dx=this.focus-this.hands[i];
      const stride=dt*(i===0?2.2:1.84);
      this.hands[i]=Math.abs(dx)<=stride?this.focus:this.hands[i]+Math.sign(dx)*stride;
    }
    this.wind=Math.max(0,this.wind-dt);
    this.cooldown=Math.max(0,this.cooldown-dt);
    this.lightning=Math.max(0,this.lightning-dt);
    if(bolt) {
      this.lightning=.76;
      this.cue?.('bolt',side);
      if(this.at(side)===2) {
        this.gifts++;
        this.wind=Math.min(windTime*2,this.wind+windTime);
        this.cue?.('gale',side);
      }
    }
    // A part counts only after the little runner brings it across the deck.
    for(let i=this.parcels.length-1;i>=0;i--){
      const p=this.parcels[i];
      if((p.time+=dt)<crossing)continue;
      this.stock[p.side]++;
      this.parcels.splice(i,1);
    }
    if(!this.fitting && !this.missing(0) && !this.missing(2)){
      this.fitting=true;
      this.stock[0]-=this.order[0];
      this.stock[2]-=this.order[1];
      this.cue?.('fitted',1);
    }
    const pace=dt*(this.wind>0?2:1);
    for(const job of [0,2,1] as const){
      if(job===1?!this.fitting:this.full(job))continue;
      this.work[job]+=pace*(1+this.at(job))/duration[job];
      if(this.work[job]>=1)this.finish(job);
      if(this.done)break;
    }
  }

  restore(raw:Partial<Voyage>){
    this.time=bounded(raw.time,1e9);
    this.lit=Math.floor(bounded(raw.lit,this.target));
    this.focus=Math.floor(bounded(raw.focus,2));
    this.hands=three(raw.hands,2).slice(0,2);
    this.stock=three(raw.stock,supplies,true);
    this.stock[1]=0;
    this.work=three(raw.work,1);
    this.fitting=raw.fitting===true;
    if(!this.fitting)this.work[1]=0;
    if(Array.isArray(raw.parcels))for(const p of raw.parcels.slice(0,2*supplies)){
      if((p?.side===0||p?.side===2)&&!this.full(p.side))this.parcels.push({side:p.side,time:bounded(p.time,crossing)});
    }
    this.wind=bounded(raw.wind,windTime*2);
    this.cooldown=bounded(raw.cooldown,recharge);
    this.lastLight=bounded(raw.lastLight,this.time,-6);
    this.lastPort=bounded(raw.lastPort,this.time,-6);
    if(Array.isArray(raw.outgoing))for(const lamp of raw.outgoing.slice(-4)){
      if(!lamp || typeof lamp!=='object')continue;
      const number=Math.floor(bounded(lamp.number,this.lit));
      const time=bounded(lamp.time,this.time);
      if(number&&time)this.outgoing.push({time,number,flower:lamp.flower===true});
    }
    this.flowers=Math.floor(bounded(raw.flowers,6));
    this.lightning=bounded(raw.lightning,.76);
    this.gifts=Math.floor(bounded(raw.gifts,1e9));
  }
}

export class Atlas {
  best=empty();
  runs:(Voyage|undefined)[]=[];

  get count(){ return this.best.filter(v=>v>0).length; }
  available(i:number){ return Number.isInteger(i)&&i>=0&&i<courses.length&&(i===0||this.best[i-1]>0); }

  board(index:number) {
    if(!this.available(index))return;
    const current=this.runs[index];
    if(current&&!current.done)return current;
    return this.runs[index]=new Voyage(index);
  }

  finish(v:Voyage){
    if(this.runs[v.index]!==v || !v.done || !v.time)return false;
    const previous=this.best[v.index];
    if(previous && previous<=v.time)return false;
    this.best[v.index]=v.time;
    return true;
  }

  restore(raw:Partial<Atlas>|undefined) {
    if(!raw || typeof raw!=='object')return;
    this.best=three(raw.best,1e9);
    for(let i=0;i<courses.length;i++) {
      if(!this.available(i)){ this.best[i]=0; continue; }
      const previous=Array.isArray(raw.runs)?raw.runs[i]:undefined;
      if(!previous || typeof previous!=='object')continue;
      const v=this.runs[i]=new Voyage(i);
      v.restore(previous);
      if(v.done)this.finish(v);
    }
  }
}
