import type { Delivery } from './ledger.ts';
import type { Branch } from './places.ts';
import {NightPost} from './nightpost.ts';

// Bricks come from foundry slag. A standing order only starts after the
// player chooses a street. No sale, launch or recast spends valley gold here.
export const districts = [
  {id:'inlet', name:'Tide Quay', color:'#83ead3', bonus:'Walking crews and the tern', gift:'Echo chamber at Spindle', jobs:['Net shed','Fish market','Boathouse','Sail loft','Harbor bell']},
  {id:'cinder', name:'Kiln Row', color:'#ffad75', bonus:'Peals and blast pipes', gift:'Flare at Spindle', jobs:['Brick kiln','Bakery','Bathhouse','Fire station','Ember bell']},
  {id:'ice', name:'Rime Hill', color:'#bbccff', bonus:'Moths, magnets and sweeps', gift:'Toll stamps at Hollow Crown', jobs:['Icehouse','Glassworks','Greenhouse','Windmill','Glass bell']},
  {id:'city', name:'Clock End', color:'#ffdb72', bonus:'Freight trains', gift:'Sky tax at Hollow Crown', jobs:['Post room','Bookshop','Print house','Observatory','Clock bell']},
] as const;
export const districtId=(branch:Branch)=>districts.findIndex(q=>q.id===branch);
const bonusRoute:Record<Delivery,number>={porter:0,tern:0,peal:1,auto:1,moth:2,magnet:2,sweep:2,rail:3};
export const milestones=[12,38,92,198,360];
export const towerCost=milestones[milestones.length-1];
export const crateSize=240;
export const stockLimit=512;
export const tripTime=6.4;
export const signalStart=.38,signalEnd=.7;
const cap=stockLimit*crateSize;
const whole=(n:unknown,limit:number) => typeof n==='number'&&Number.isFinite(n)&&n>0 ? Math.min(limit,Math.floor(n)) : 0;
const valid=(n:unknown):n is number => typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<4;
const blank=()=>[0,0,0,0];

export class Town {
  post=new NightPost();
  visits=blank();
  built=blank();
  stock=0;
  priority=-1;
  bound=-1;
  crates=0;
  shift=0;
  doubled=false;
  trips=0;
  signals=0;
  age=0;

  get store(){ return Math.floor(this.stock/crateSize); }
  get started(){ return this.priority!==-1; }
  get bells(){ return Number(this.built[0]>=towerCost)+Number(this.built[1]>=towerCost)+Number(this.built[2]>=towerCost)+Number(this.built[3]>=towerCost); }
  get complete(){return this.bells===4;}
  get hasMail(){return this.complete&&this.post.known>0;}
  get phase(){return this.shift/tripTime;}
  get canRing(){return this.crates>0&&!this.doubled&&this.phase>=signalStart&&this.phase<signalEnd;}
  get units(){return this.crates*(this.doubled?2:1);}
  get next(){
    if(!this.started)return -1;
    for(let j=0;j<4;j++){
      const i=(this.priority+j)%4;
      if(this.available(i))return i;
    }
    return -1;
  }
  level(i:number){
    const k=milestones.findIndex(n=>this.built[i]<n);
    return k<0?milestones.length:k;
  }
  capacity(i:number,crew?:Branch){
    if(!valid(i)||!this.visits[i])return 0;
    return 3+this.visits[i]+this.bells+Number(crew===districts[i].id);
  }
  available(i:number){
    return valid(i)&&this.visits[i]>0&&this.built[i]<towerCost;
  }
  visit(id:Branch){
    const i=districtId(id);
    this.visits[i]=Math.min(3,this.visits[i]+1);
  }
  send(i:number){
    if(!this.available(i))return false;
    this.priority=i;
    return true;
  }
  ring(){
    if(!this.canRing)return false;
    this.doubled=true;
    this.signals++;
    return true;
  }
  receive(n:number,route:Delivery){
    if(this.stock>=cap)return;
    this.stock=Math.min(cap,this.stock+n*(this.next===bonusRoute[route]?2:1));
  }

  private leave(crew?:Branch){
    if(this.stock<crateSize)return false;
    const i=this.next;
    if(i<0)return false;
    this.bound=i;
    this.crates=Math.min(this.store,this.capacity(i,crew),towerCost-this.built[i]);
    this.stock-=this.crates*crateSize;
    return true;
  }
  private arrive(){
    const i=this.bound;
    this.built[i]=Math.min(towerCost,this.built[i]+this.units);
    this.bound=-1;
    this.crates=this.shift=0;
    this.doubled=false;
    this.trips++;
  }
  step(dt:number,crew?:Branch){
    this.age+=dt;
    if(this.post.armed)this.post.collect(this.age);
    while(dt>1e-9){
      if(this.complete){
        this.stock=this.post.advance(dt,this.stock,crateSize,cap);
        break;
      }
      if(!this.crates&&!this.leave(crew))break;
      const t=Math.min(dt,tripTime-this.shift);
      this.shift+=t;
      dt-=t;
      if(this.shift>=tripTime-1e-8)this.arrive();
    }
  }

  // Sampled train periods can be many hours long. Feed each street its
  // proportion as the clock advances. Only one order can be on the line.
  away(seconds:number,loads:Map<Delivery,number>,ratio:number,crew?:Branch){
    const byRoute=blank();
    let total=0;
    for(const [how,n] of loads){
      byRoute[bonusRoute[how]]+=n*ratio;
      total+=n*ratio;
    }
    const duration=seconds;
    while(seconds>1e-8){
      if(this.complete){
        this.stock=this.post.advance(seconds,this.stock,crateSize,cap,total/duration);
        if(this.post.armed)this.post.collect(this.age+seconds);
        this.age+=seconds;
        break;
      }
      const i=this.next;
      if(!this.crates&&(i<0||!total&&this.stock<crateSize)){
        this.stock=Math.min(cap,this.stock+total*seconds/duration);
        this.age+=seconds;
        break;
      }
      const dt=Math.min(seconds,.4);
      this.stock=Math.min(cap,this.stock+(total+(byRoute[i]||0))*dt/duration);
      this.step(dt,crew);
      seconds-=dt;
    }
    this.stock=Math.floor(this.stock+1e-6);
  }

  restore(raw:Partial<Town>|undefined,seen:Branch[],enabled:boolean,charted=0){
    const validData=raw&&typeof raw==='object'?raw:{};
    for(let i=0;i<4;i++){
      if(!seen.includes(districts[i].id))continue;
      this.visits[i]=Math.max(1,whole(validData.visits?.[i],3));
      if(enabled)this.built[i]=whole(validData.built?.[i],towerCost);
    }
    if(!enabled)return;
    this.stock=whole(validData.stock,cap);
    this.age=typeof validData.age==='number'&&Number.isFinite(validData.age)?Math.max(0,Math.min(validData.age,1e10)):0;
    this.trips=whole(validData.trips,4*towerCost);
    const pick=validData.priority;
    if(valid(pick)&&this.visits[pick])this.priority=pick;
    const to=validData.bound;
    if(this.started&&valid(to)&&this.available(to)&&whole(validData.crates,10)>0){
      this.bound=to;
      this.crates=whole(validData.crates,Math.min(this.capacity(to,districts[to].id),towerCost-this.built[to]));
      this.shift=typeof validData.shift==='number'&&validData.shift>=0&&validData.shift<tripTime?validData.shift:0;
      this.doubled=validData.doubled===true && this.phase>=signalStart;
    }
    this.signals=whole(validData.signals,this.trips+Number(this.doubled));
    this.post.restore(validData.post,charted,this.complete,this.age);
  }
}
