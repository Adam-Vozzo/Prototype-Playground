import { Vector3 } from 'three';
import type { Drive,Motorist,Profile } from '../drive.ts';
import {clamp} from '../route.ts';
import { models,tankLitres } from '../chassis.ts';
import { fuelWidth } from './service-sites.ts';
import { itinerary,places,type Fork,type Navigation,type Place } from './navigation.ts';
import type { Link } from './layout/index.ts';
import { Flow,type TrafficCar } from './traffic/index.ts';

const lane=2.4,apronLane=6.65;
const stations=places.filter(p=>p.kind==='fuel');
const pumps=new Map(stations.map(p=>[p.link,p]));
const consumption=[1,1.25,.81];
// The striped face stands 3.06 metres ahead of the rail terminals.
const terminal=60,nose=terminal-3.06,clearance=1.02;
type Leg={link:Link;base:number};
type Sprint={place:Place;start:number;at:number;dirty:boolean};
type Contact={source:TrafficCar;originalS:number;originalX:number;proxy:Motorist};

// Lateral coordinate change at the join. The same physical world position
// has two different lane offsets when a wide deck splits or two decks meet.
function offset(from:Link,to:Link){
  if(from.next.length>1)return from.next[0]===to.id?lane:-lane;
  if(to.prev.length>1)return to.prev[0]===from.id?-lane:lane;
  return 0;
}

export class Journey implements Navigation {
  readonly places=places;
  readonly links:readonly Link[];
  readonly length=Infinity;
  flow:Flow;
  private history:Leg[]=[];
  private base=0;
  private forkSide=0;
  private contacts:Contact[]=[];
  private cars=new WeakMap<TrafficCar,Contact>();
  private tipSlope=0;
  private point=new Vector3();
  private resolved:{link:Link;s:number;dx:number};
  private routeEnd=0;
  private departure=-1;
  private changedAt=-1;
  sprint?:Sprint;
  servicing?:Place;
  get forecourt(){
    const pump=pumps.get(this.link.id);
    if(pump&&pump.id!==this.departure&&this.s>=pump.s-310&&this.s<=pump.s+34)return pump;
  }
  get toPump(){return (this.forecourt?.s??Infinity)-this.s;}
  canStop(d:Drive){
    return !this.servicing&&(d.fuel===0||(this.toPump<=125&&d.x<0&&d.speed<=80/3.6));
  }
  nearestPump(){
    let nearest=stations[0],distance=Infinity;
    for(const p of stations){
      const trip=this.preview(p);
      if(trip.distance<distance){nearest=p;distance=trip.distance;}
    }
    return nearest;
  }
  // An explicit stop pulls into the left bay. A recovery truck is available
  // only on an empty tank. Neither awards mileage, checkpoints or overtakes.
  dock(d:Drive){
    if(!this.canStop(d))return;
    const local=this.toPump<=125;
    const station=local?this.forecourt!:this.nearestPump();
    this.servicing=station;
    this.sprint=undefined;
    this.link=this.links[station.link];
    this.s=station.s;
    this.base=d.s-this.s;
    this.history=[];
    this.departure=station.id;
    this.changedAt=-1;
    this.visited[station.link]=this.stamps[station.id]=true;
    if(this.target)this.select(this.target.id===station.id?null:this.target);
    d.x=-9.2;
    d.yaw=d.lateral=d.yawRate=d.steer=d.speed=d.acceleration=0;
    d.roll=d.pitch=d.gas=d.brake=d.handbrake=d.slide=d.shift=d.push=0;
    d.inDraft=d.launch=d.streak=d.streakTime=d.recovery=0;
    d.shake=d.hitTime=d.bump=d.scrape=d.flash=d.tagTime=0;
    d.grip=1;d.revs=930;d.gear=1;
    this.sync(d);
    if(!local)this.flow.spawn({link:this.link,s:this.s,x:d.x,speed:0});
    this.traffic(d,0);
    d.saveCondition();
    return station;
  }
  service(d:Drive,action:'fuel'|'repair'){
    if(!this.servicing)return;
    if(action==='fuel')d.fuel=1;
    else d.wearLeft=d.wearRight=d.wearNose=0;
    d.saveCondition();
  }
  leave(d:Drive){
    if(!this.servicing)return;
    this.servicing=undefined;
    // Let the driver correct an accidental exit or finish a second job.
    // A fully serviced car instead sees just the merge guidance.
    if(d.fuel<1||d.damage>0)this.departure=-1;
  }
  link:Link;
  s=0;
  left=-4.8;
  right=4.8;
  target:Place|null=null;
  path:number[]=[];
  visited:boolean[];
  stamps:boolean[];
  times:number[];
  get half(){return this.link.half(this.s);}
  get remaining(){return this.target?Math.max(0,this.routeEnd-this.s):0;}
  get arrival(){
    for(const place of places){
      if(place.link!==this.link.id||place.id===this.departure)continue;
      if(place.kind!=='garage'&&place.kind!=='meet'&&place.kind!=='vista')continue;
      if(this.s>place.s-140&&this.s<place.s+105)return place;
    }
  }
  constructor(links:readonly Link[],start:number,profile:Profile,seed=951){
    this.links=links;
    this.link=links[start];
    this.visited=links.map(l=>!!profile.book.roads[l.id]);
    this.stamps=places.map(p=>!!profile.book.stamps[p.id]);
    this.times=places.map(p=>profile.book.times[p.id]||0);
    this.visited[start]=true;
    this.flow=new Flow(links,seed);
    this.resolved={link:this.link,s:0,dx:0};
  }
  start(d:Drive,from?:Place){
    if(from){
      this.visited[this.link.id]=!!d.profile.book.roads[this.link.id];
      this.link=this.links[from.link];
      this.s=from.s+4;
      this.base=-this.s;
      this.visited[this.link.id]=true;
      this.stamps[from.id]=true;
      this.departure=from.id;
    }else this.departure=0;
    d.freeway=this;
    Object.assign(d,d.profile.condition[d.car]);
    d.vehicles=[];
    d.x=-Math.min(lane,this.half-1.15);
    this.bounds(d);
    this.flow.spawn({link:this.link,s:this.s,x:d.x,speed:d.speed});
    this.traffic(d,0);
  }
  copy():Journey{
    return Object.assign(Object.create(Journey.prototype),this,{
      visited:this.visited.slice(),stamps:this.stamps.slice(),times:this.times.slice(),
      history:this.history.slice(),path:this.path.slice(),flow:this.flow.copy(),contacts:[],cars:new WeakMap(),
      sprint:this.sprint&&{...this.sprint},point:new Vector3(),resolved:{...this.resolved}
    });
  }
  bank(p:Profile){
    p.book={roads:[...this.visited],stamps:[...this.stamps],times:[...this.times]};
  }
  preview(to:Place){return itinerary(this.links,this.link,this.s,to);}
  select(to:Place|null){
    this.target=to;
    if(to?.id===this.departure)this.departure=-1;
    const plan=to?this.preview(to):{path:[],distance:0};
    this.path=plan.path;
    this.routeEnd=this.s+plan.distance;
  }
  nextFork():Fork|null{
    let next=this.link,dist=next.length-this.s;
    if(this.target&&this.remaining<dist)return null;
    for(let i=0;i<this.links.length;i++){
      if(next.next.length>1)return {link:next,distance:dist,recommended:next.next.indexOf(this.path[i+1])};
      next=this.links[next.next[0]];
      dist+=next.length;
      if(this.target&&this.remaining<dist)break;
    }
    return null;
  }
  // A bounded path in both directions for chassis lookups, photo, mirrors,
  // road spray and the shutter. The forward projection follows the physical
  // lane, even if it contradicts the marked route on the navigator.
  private locate(odometer:number){
    const p=this.resolved;
    let a=this.link,local=odometer-this.base,dx=0;
    if(local<0){
      for(let i=this.history.length-1;local<0&&i>=0;i--){
        const b=this.history[i];
        dx-=offset(b.link,a);a=b.link;local=odometer-b.base;
      }
      if(local<0){
        const b=this.links[a.prev[0]];
        dx-=offset(b,a);a=b;local+=a.length;
      }
    }else{
      for(let i=0;local>a.length&&i<this.links.length;i++){
        const b=this.links[a.next[i===0&&a.next.length>1?this.forkSide:0]];
        dx+=offset(a,b);local-=a.length;a=b;
      }
    }
    p.link=a;p.s=local;p.dx=dx;
    return p;
  }
  frame(s:number){const p=this.locate(s);return p.link.frame(p.s);}
  at(s:number,x=0,h=0,target?:Vector3){const p=this.locate(s);return p.link.at(p.s,x+p.dx,h,target);}
  tangent(s:number,target?:Vector3){const p=this.locate(s);return p.link.tangent(p.s,target);}
  distance(a:number,b:number){return a-b;}
  enclosure(s:number){const p=this.locate(s);return p.link.enclosure(p.s);}
  bridge(s:number){const p=this.locate(s);return p.link.bridge(p.s);}
  tunnel(s:number){const p=this.locate(s);return p.link.tunnel(p.s);}
  district(s:number){const p=this.locate(s);return p.link.district;}
  // There is only paint between the two lanes until the impact cushion.
  // Use the old centre until the driver crosses the stripe, then transfer
  // position, heading and velocity to the sibling without snapping to a lane.
  private sibling(d:Drive){
    if(this.s>=nose-models[d.car].nose)return;
    const parent=this.links[this.link.prev[0]];
    if(parent.next.length<2)return;
    const side=parent.next[0]===this.link.id?1:-1;
    if(d.x*side<=lane)return;
    const b=this.links[parent.next[side>0?1:0]];
    const cur=this.link.frame(this.s);
    let other=b.frame(this.s);
    const v=this.point.subVectors(other.p,cur.p);
    // Compare squared distances in one world frame. Projecting each arm
    // onto its own right vector left a thin strip that belonged to neither,
    // so a car on the exact centre line changed roads on every tick.
    // Keep a 20 mm dead band for the two local station projections.
    if((d.x-side*.02)*v.dot(cur.r)<=.5*v.lengthSq())return;
    // The diverging arms are no longer exactly parallel. Project the
    // previous world point onto the new arm without advancing the odometer.
    v.negate().addScaledVector(cur.r,d.x);
    this.s+=v.dot(other.f);
    this.base=d.s-this.s;
    other=b.frame(this.s);
    v.subVectors(cur.p,other.p).addScaledVector(cur.r,d.x);
    const turn=Math.atan2(cur.f.x*other.f.z-cur.f.z*other.f.x,other.f.dot(cur.f));
    d.x=v.dot(other.r);
    d.yaw+=turn;
    const angle=Math.asin(clamp(d.lateral/Math.max(.001,d.speed),-1,1));
    d.lateral=d.speed*Math.sin(angle-turn);
    this.link=b;
    if(this.target)this.select(this.target);
  }
  // A car straddling the painted split strikes the crash cushion with
  // its front bumper. Expand that obstacle by the swept half width so it
  // deflects the car over the length of the nose, with no lane-width jump.
  private bounds(d:Drive){
    // The outside strip of the apron carries the pumps. Protect the
    // island, leaving a 6.65 m lane between it and through traffic.
    this.left=-this.half-Math.min(apronLane,fuelWidth(this.link.id,this.s));
    this.right=this.half;
    this.tipSlope=0;
    const atStart=this.s<terminal;
    const dist=atStart?this.s:this.link.length-this.s;
    if(dist>=terminal)return;
    const join=this.links[atStart?this.link.prev[0]:this.link.next[0]];
    const arms=atStart?join.next:join.prev;
    if(arms.length<2)return;
    const side=arms[0]===this.link.id?1:-1;
    const length=models[d.car].nose;
    const mate=this.links[arms[side>0?1:0]];
    const f=this.link.frame(this.s);
    const span=mate.at(atStart?dist:mate.length-dist,0,0,this.point).sub(f.p);
    const middle=.5*Math.abs(span.dot(f.r));
    let edge=this.half+2*middle;
    if(dist>nose-length){
      if(dist>=nose){
        const face=middle-.36;
        edge=face+(this.half-face)*(dist-nose)/(terminal-nose);
      }else{
        const t=(dist-nose+length)/length;
        edge=middle+clearance-t*(clearance+.36);
        if(atStart)this.tipSlope=side*(clearance+.36)/length;
      }
    }
    if(side>0)this.right=edge;
    else this.left=-edge;
  }
  // The barrier tapers back to the left lane after the pumps. Measure its
  // local slope at contact, in metres of sideways motion per metre forward.
  // The tyre centre cannot use the outer strip occupied by the islands.
  apronSlope(){
    if(this.left>=-this.half)return 0;
    const width=(s:number)=>Math.min(apronLane,fuelWidth(this.link.id,s));
    return Math.max(0,width(this.s-.5)-width(this.s+.5));
  }
  // Resolve a divider hit in the normal direction of its sloping face.
  impact(side:number){return Math.max(0,side*this.tipSlope);}
  sync(d:Drive){
    this.s=d.s-this.base;
    this.forkSide=d.x>0?1:0;
    if(this.s>=this.link.length){
      const old=this.link;
      this.departure=-1;
      this.history.push({link:old,base:this.base});
      if(this.history.length>4)this.history.shift();
      this.base+=old.length;
      this.s=d.s-this.base;
      this.link=this.links[old.next[old.next.length>1?this.forkSide:0]];
      d.x+=offset(old,this.link);
      this.changedAt=this.base;
      if(this.target)this.select(this.target);
    }
    this.sibling(d);
    this.bounds(d);
  }
  traffic(d:Drive,dt:number){
    const player={s:this.s,link:this.link,x:d.x,speed:d.speed};
    if(dt)this.flow.update(dt,player);
    let i=0;
    for(const car of this.flow.nearby){
      const sample=this.flow.sample(car,player);
      if(!sample)continue;
      let m=this.cars.get(car);
      if(!m){
        m={source:car,originalS:0,originalX:0,proxy:{} as Motorist};
        this.cars.set(car,m);
      }
      this.contacts[i]=m;
      const p=m.proxy;
      p.id=car.id;p.speed=car.speed;p.lane=car.lane;p.cruise=car.cruise;
      p.wide=car.wide;p.long=car.long;p.brake=car.brake;p.kind=car.kind;p.touched=car.touched;
      p.paint=car.paint;p.indicator=car.indicator;p.plan=car.plan;
      p.s=m.originalS=d.s+sample.dz;p.x=m.originalX=sample.x;
      d.vehicles[i++]=p;
    }
    d.vehicles.length=this.contacts.length=i;
  }
  endStep(d:Drive,before:number,dt:number){
    for(let i=0;i<d.vehicles.length;i++){
      const m=this.contacts[i];
      this.flow.commit(m.source,m.proxy,m.originalS,m.originalX);
    }
    // The contact solver can move a bumper back a few centimetres.
    d.s=Math.max(d.s,this.base);
    this.s=d.s-this.base;
    if(this.changedAt>=0&&d.s-this.changedAt>=nose){
      this.visited[this.link.id]=true;
      this.changedAt=-1;
    }
    // Litres per 100 km. Idle flow is timed separately so a stationary
    // driver can still run out. Consumption increases with drag and load.
    const oldFuel=d.fuel;
    const rate=(5+18.5*d.gas*d.gas+11*d.push+.0024*d.speed*d.speed+3.3*d.damage)*consumption[d.car];
    d.fuel=Math.max(0,oldFuel-(dt*.8/3600+Math.max(0,d.s-before)*rate/100000)/tankLitres[d.car]);
    if(oldFuel>.2&&d.fuel<=.2)d.message('LOW FUEL   /   NIGHT OWL ON MAP',3.4);
    if(oldFuel>0&&!d.fuel){d.gas=0;d.message('EMPTY   /   TOW AVAILABLE',3.4);}
    const crossing=(at:number)=>d.time-dt*clamp((d.s-at)/Math.max(1e-8,d.s-before));
    const sprint=this.sprint;
    if(sprint){
      if(d.scrape>.02||d.bump>.015)sprint.dirty=true;
      if(d.s>=sprint.at){
        const seconds=crossing(sprint.at)-sprint.start;
        const id=sprint.place.id;
        const best=this.times[id];
        const record=!sprint.dirty&&(!best||seconds<best);
        if(record)this.times[id]=seconds;
        const prize=sprint.dirty?0:record?250:110;
        this.sprint=undefined;
        d.earned+=prize;
        d.message((sprint.dirty?'CONTACT':record?'NEW BEST':'1 KM')+'   '+seconds.toFixed(2)+' S'+(prize?'   +¥'+prize:''),3.4);
        if(prize)d.onCue('pass',1,0);
      }
    }
    for(const p of this.places){
      const at=this.base+p.s;
      if(p.link!==this.link.id||before>=at||d.s<at)continue;
      const first=!this.stamps[p.id];
      const requested=this.target?.id===p.id;
      if(requested)this.select(null);
      this.stamps[p.id]=true;
      if(p.kind==='fuel')continue;
      if(p.kind==='sprint'&&!this.sprint){
        this.sprint={place:p,start:crossing(at),at:at+1000,dirty:d.scrape>.02};
        d.message('FLYING KILOMETRE   /   KEEP IT CLEAN',1.9);
        d.onCue('start',.56,0);
      }else if(p.kind==='toll'){
        const prize=d.scrape>.01||d.bump>.015?0:60;
        d.earned+=prize;
        d.message(p.name.toUpperCase()+(prize?'   +¥60':'   /   CONTACT'),2.1);
        if(prize)d.onCue('pass',.6,0);
      }else if(p.kind==='rest'){
        d.heat=0;d.hot=false;d.charge=1;
        d.message(p.name.toUpperCase()+'   /   BOOST FULL',2.3);
        d.onCue('pass',.75,0);
      }else if((first||requested)&&d.time>4){
        d.message(p.name.toUpperCase()+(requested?'   /   ARRIVED':'   /   DISCOVERED'),2.2);
      }
    }
  }
}
