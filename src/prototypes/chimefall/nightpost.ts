import type {Delivery} from './ledger.ts';

// A voyage charts an island. A completed town can then trade its spare
// stone for post from those islands. A sealed bag never changes a payout.
export const passage=180;
export const passengerPeriod=15,bagX=339,bagY=156;
export const carAt=(age:number,post=true)=>Math.round(-40+(post?746:705)*(age%passengerPeriod)/passengerPeriod);
export const serviceSpan=(phase:number)=>Math.min(3.76,13.34-phase);
// The arm is 188 pixels behind the cab. The clerk can lower the pouch
// during the final 2.2 seconds. Only actual contact credits a collection.
export const catchPoint=(bagX+188+40)*passengerPeriod/746;
export const catchLead=2.2;
export const catchAfter=(age:number)=>catchPoint-age%passengerPeriod;
export const lamps=[1,4,12,36];
export const addresses=[
  {name:'Pearl', lamp:'Pearl lamps', for:'Sootlings, tern and freight', color:'#85f1e6'},
  {name:'Storm', lamp:'Storm lamps', for:'Moths, magnets and pipes', color:'#c8b9ff'},
  {name:'Orchard', lamp:'Orchard lamps', for:'Peals and hand sweeps', color:'#ffb487'},
] as const;
export const address:Record<Delivery,number>={porter:0,tern:0,rail:0,moth:1,magnet:1,auto:1,peal:2,sweep:2};
const blank=()=>[0,0,0];
const count=(n:unknown,cap=1e9)=>typeof n==='number'&&Number.isFinite(n)&&n>0?Math.min(Math.floor(n),cap):0;
const course=(i:unknown,n:number):i is number=>typeof i==='number'&&Number.isInteger(i)&&i>=0&&i<n;
const sum=(v:number[])=>v[0]+v[1]+v[2];

export class NightPost {
  known=0;
  letters=blank();
  opened=blank();
  paid=blank();
  change:Partial<Record<Delivery,number>>={};
  active=-1;
  order=-1;
  aboard=-1;
  last=-1;
  elapsed=0;
  trips=0;
  glow=0;
  catches=0;
  hookAt=-20;
  hooked=-1;
  get armed(){return this.hooked!==-1;}
  canCatch(age:number){
    const left=catchAfter(age);
    // A tick can land a few nanoseconds before contact. Use the same
    // tolerance as collect and keep a just-caught pouch off the hook.
    return !!this.known&&!this.armed&&left>1e-8&&left<=catchLead&&age+left>this.hookAt+.001;
  }
  catchBag(age:number){
    if(!this.canCatch(age))return false;
    this.hooked=this.aboard<0?this.next:this.aboard;
    this.hookAt=age+catchAfter(age);
    return true;
  }
  collect(age:number){
    if(!this.armed||age+1e-8<this.hookAt)return;
    this.catches++;
    if(this.catches%3===0)this.letters[this.hooked]++;
    this.hooked=-1;
  }

  get unread(){return sum(this.letters);}
  get read(){return sum(this.opened);}
  get next(){return this.order!==-1?this.order:this.known?(this.last+1)%this.known:-1;}
  get following(){return this.order!==-1?this.order:this.aboard!==-1?(this.aboard+1)%this.known:this.next;}
  get remaining(){return this.aboard===-1?0:Math.ceil(passage-this.elapsed);}
  rank(i=this.active,pending=false){
    if(i<0)return 0;
    const letters=this.opened[i]+(pending?this.letters[i]:0);
    let n=0;
    while(n<lamps.length&&letters>=lamps[n])n++;
    return n;
  }

  // Old journeys have a flight time, but no record of repeat crossings.
  // Credit each proven route exactly once, including an old 3/3 atlas.
  chart(known:number){
    while(this.known<Math.min(3,known))this.letters[this.known++]++;
  }
  voyage(i:number,known:number){
    if(!course(i,known))return;
    if(i<this.known)this.letters[i]++;
    this.chart(known);
  }
  send(i:number){
    if(i===this.order||i!==-1&&!course(i,this.known))return false;
    this.order=i;
    return true;
  }
  // Light one row, open every waiting letter, and keep the others in
  // the postbook. Switching rows later never consumes a stamp.
  light(i:number){
    if(!course(i,this.known)||!this.rank(i,true))return false;
    if(!this.unread&&i===this.active)return false;
    this.active=i;
    for(let j=0;j<3;j++){
      this.opened[j]+=this.letters[j];
      this.letters[j]=0;
    }
    this.glow=1;
    return true;
  }

  accepts(how:Delivery){return this.active===address[how];}
  quote(how:Delivery,gold:number){
    if(!this.accepts(how))return gold;
    return gold+Math.floor((gold*this.rank()+(this.change[how]||0))/4);
  }
  pay(how:Delivery,gold:number){
    if(!this.accepts(how))return gold;
    const quarter=gold*this.rank()+(this.change[how]||0);
    const bonus=Math.floor(quarter/4);
    this.change[how]=quarter%4;
    this.paid[this.active]+=bonus;
    if(bonus)this.glow=1;
    return gold+bonus;
  }

  // Production enters continuously during a projected shift. Let the
  // ship wait for the actual crate before starting its three minute clock.
  // The away path needs at most 160 arrivals, not 1,728,000 game ticks.
  advance(seconds:number,stock:number,size:number,cap:number,rate=0){
    this.glow=Math.max(0,this.glow-seconds*3.3);
    if(!this.known)return Math.min(cap,stock+rate*seconds);
    while(seconds>1e-8){
      if(this.aboard===-1){
        if(stock+1e-7<size){
          if(!rate)return stock;
          const wait=Math.min(seconds,(size-stock)/rate);
          seconds-=wait;
          stock+=wait*rate;
          if(seconds<1e-8)break;
        }
        stock=Math.max(0,stock-size);
        this.aboard=this.next;
      }
      const dt=Math.min(seconds,passage-this.elapsed);
      stock=Math.min(cap,stock+rate*dt);
      this.elapsed+=dt;
      seconds-=dt;
      if(this.elapsed<passage-1e-7)break;
      this.last=this.aboard;
      this.letters[this.last]++;
      this.trips++;
      this.aboard=-1;
      this.elapsed=0;
    }
    return stock;
  }

  restore(raw:Partial<NightPost>|undefined,known:number,complete:boolean,age=0){
    this.chart(known);
    if(!raw||typeof raw!=='object')return;
    for(let i=0;i<this.known;i++){
      if(complete)this.opened[i]=count(raw.opened?.[i]);
      this.letters[i]=Math.max(this.opened[i]?0:1,count(raw.letters?.[i]));
      if(this.opened[i])this.paid[i]=count(raw.paid?.[i],1e25);
    }
    if(!complete||!known)return;
    for(const how of Object.keys(address) as Delivery[]){
      const quarters=count(raw.change?.[how],3);
      if(quarters&&this.opened[address[how]])this.change[how]=quarters;
    }
    if(course(raw.active,known)&&this.opened[raw.active])this.active=raw.active;
    if(course(raw.order,known))this.order=raw.order;
    if(course(raw.last,known))this.last=raw.last;
    if(course(raw.aboard,known)){
      this.aboard=raw.aboard;
      if(typeof raw.elapsed==='number'&&raw.elapsed>=0&&raw.elapsed<passage)this.elapsed=raw.elapsed;
    }
    this.trips=count(raw.trips,this.read+this.unread);
    this.catches=count(raw.catches);
    const at=raw.hookAt;
    if(typeof at==='number'&&at>=0&&at>=age-5&&at<=age+catchLead+.001
      &&Math.abs(catchAfter(at))<.001){
      this.hookAt=at;
      if(at>age&&course(raw.hooked,known))this.hooked=raw.hooked;
    }
  }
}
