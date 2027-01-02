import { Parking } from './parking.ts';
import { Vector3 } from 'three';
import type { Drive,Motorist,Profile } from '../drive.ts';
import {clamp} from '../route.ts';
import { models,tankLitres } from '../chassis.ts';
import { inParkingBox,parkingBox } from './parking-box.ts';
import { Visit,driveWidth,workshop,stand } from './visit.ts';
import { placeSite } from './service-sites.ts';
import { directions } from './directions.ts';
import type { Segment } from './navigation.ts';
import { centreLine, medianEdge, shared } from './layout/returns.ts';
import { spur,teaHouse } from './spur.ts';
import { passDistrict } from './layout/pass.ts';
import { allLinks, links as outward, reverseId, backStation } from './layout/index.ts';
import { itinerary,places,returnPlaces,allPlaces,type Fork,type Navigation,type Place } from './navigation.ts';
import type { Link } from './layout/index.ts';
import { Flow,type TrafficCar } from './traffic/index.ts';

const uphill=[...places,teaHouse],downhill=[...returnPlaces,teaHouse];
const directory=[...allPlaces,teaHouse];
const lane=2.4;
const stations=allPlaces.filter(p=>p.kind==='fuel');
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
  get inbound(){return this.link.id>=outward.length&&this.link.id<spur.road;}
  get nearGate(){return this.link.id===spur.from&&Math.abs(this.s-spur.station)<spur.half;}
  get mountain(){return this.link.id===spur.road;}
  get places(){
    if(this.links[spur.road])return this.inbound?downhill:uphill;
    return this.inbound?returnPlaces:places;
  }
  private localGoal(to:Place){return to.id===teaHouse.id?teaHouse:this.places[to.id%places.length];}
  visit=new Visit();
  parking:Parking;
  travelled=0;
  towPaid=0;
  fares=0;
  private crossings=new Map<number,number>();
  private reversed=0;
  readonly links:readonly Link[];
  readonly length=Infinity;
  flow:Flow;
  private history:Leg[]=[];
  private base=0;
  private forkSide=0;
  private contacts:Contact[]=[];
  private cars=new WeakMap<TrafficCar,Contact>();
  private tipSlope=0;
  get openMedian(){return this.links.length>outward.length?shared(this.link.id,this.s):undefined;}
  oppositeLane(x:number){
    if(this.openMedian)return {link:this.links[reverseId(this.link.id)],s:backStation(this.link,this.s),x:2*centreLine-x};
  }
  private point=new Vector3();
  private resolved:{link:Link;s:number;dx:number};
  private routeEnd=0;
  private departure=-1;
  private changedAt=NaN;
  sprint?:Sprint;
  servicing?:Place;
  get forecourt(){
    const pump=pumps.get(this.link.id);
    if(pump&&pump.id!==this.departure&&this.s>=pump.s-310&&this.s<=pump.s+34)return pump;
  }
  get toPump(){return (this.forecourt?.s??Infinity)-this.s;}
  get nearby(){
    const p=placeSite(this.link.id);
    if(p&&Math.abs(p.s-this.s)<154)return p;
    return this.forecourt;
  }
  atDispenser(d:Drive){
    const p=pumps.get(this.link.id);
    return !!p&&inParkingBox(false,d.x,p.s-this.s)&&d.speed<parkingBox.stopSpeed;
  }
  canTow(d:Drive){
    return !this.servicing&&!this.atDispenser(d)&&(d.fuel===0||d.damage>=1);
  }
  canStop(d:Drive){
    // Dismiss a completed stop until the car leaves the bay. Unfinished
    // jobs clear departure in leave() and can be opened again immediately.
    const local=this.atDispenser(d);
    return !this.servicing&&(local?(this.departure!==pumps.get(this.link.id)?.id||d.damage>=1||!d.fuel):this.canTow(d));
  }
  nearestPump(){
    let nearest:Place|undefined,distance=Infinity;
    for(const p of this.places){
      if(p.kind!=='fuel')continue;
      const trip=this.preview(p);
      if(trip.distance<distance){
        const end=trip.steps?.at(-1);
        nearest=end?pumps.get(end.link):p;
        distance=trip.distance;
      }
    }
    return nearest!;
  }
  quote(d:Drive){
    // Empty-tank assistance is covered. A wreck pays from its wallet,
    // with roadside relief for a driver who cannot cover the full fare.
    return d.damage>=1?Math.min(180,Math.max(0,d.profile.cash)):0;
  }
  dock(d:Drive,acceptedFare?:number){
    if(!this.canStop(d))return;
    const local=this.atDispenser(d);
    const paid=local?0:this.quote(d);
    if(!local&&d.damage>=1&&acceptedFare!==paid)return;
    const station=local?pumps.get(this.link.id)!:this.nearestPump();
    d.profile.cash-=paid;
    this.towPaid=paid;
    this.fares+=paid;
    // Persist delivery together with the debit. Closing the game before
    // using the wrench must leave this car at the paid-for dispenser.
    if(!local&&d.damage>=1)d.recoverySite=station.id;
    this.servicing=station;
    this.visit=new Visit();
    this.sprint=undefined;
    // Only the recovery truck relocates the car. A local stop preserves
    // the exact tyres' position while the camera moves to the dispenser.
    if(!local){
      this.link=this.links[station.link];
      this.s=station.s;
      this.base=d.s-this.s;
      this.history=[];
      d.x=stand.centre;d.yaw=0;
    }
    this.departure=station.id;
    this.changedAt=NaN;
    this.visited[station.link]=this.stamps[station.id]=true;
    if(this.target){
      const goal=this.localGoal(this.target);
      this.select(goal.id===station.id?null:goal);
    }
    d.reverse=false;d.resetDynamics();
    d.lateral=d.yawRate=d.steer=d.speed=d.acceleration=0;
    d.roll=d.pitch=d.gas=d.brake=d.handbrake=d.slide=d.shift=d.push=0;
    d.inDraft=d.launch=d.streak=d.streakTime=d.recovery=0;
    d.shake=d.hitTime=d.bump=d.scrape=d.flash=d.tagTime=0;
    d.grip=1;d.revs=930;d.gear=1;
    this.sync(d);
    this.visit.stopped=true;
    if(!local)this.flow.spawn({link:this.link,s:this.s,x:d.x,speed:0});
    this.traffic(d,0);
    d.saveCondition();
    return station;
  }
  service(d:Drive,action:'fuel'|'repair'){
    if(!this.servicing)return;
    if(action==='fuel')d.fuel=1;
    else{
      d.wearLeft=d.wearRight=d.wearNose=0;
      d.recoverySite=undefined;
    }
    d.saveCondition();
  }
  leave(d:Drive){
    if(!this.servicing)return;
    this.servicing=undefined;
    this.towPaid=0;this.visit.stopped=true;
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
  steps?:readonly Segment[];
  private atlas?:ReturnType<typeof directions>;
  visited:boolean[];
  stamps:boolean[];
  times:number[];
  get half(){return this.link.half(this.s);}
  get remaining(){
    if(!this.target)return 0;
    if(this.mountain)return this.target.id===teaHouse.id?Math.abs(this.s-this.target.s):this.routeEnd+this.s;
    return Math.max(0,this.routeEnd-this.s);
  }
  get arrival(){return this.visit.pending;}
  constructor(links:readonly Link[],start:number,profile:Profile,seed=951){
    this.links=links;
    this.link=links[start];
    this.visited=links.map(l=>!!profile.book.roads[l.id]);
    const sites=links[spur.road]?directory:links.length>outward.length?allPlaces:places;
    this.stamps=sites.map(p=>!!profile.book.stamps[p.id]);
    this.times=sites.map(p=>profile.book.times[p.id]||0);
    this.visited[start]=true;
    this.flow=new Flow(links[spur.road]?allLinks:links,seed);
    this.parking=new Parking(profile.car);
    this.resolved={link:this.link,s:0,dx:0};
  }
  start(d:Drive,from?:Place){
    d.freeway=this;
    Object.assign(d,d.profile.condition[d.car]);
    const paid=d.recoverySite===undefined?undefined:allPlaces[d.recoverySite];
    const resume=d.damage>=1&&paid?.kind==='fuel'&&this.links[paid.link]?paid:undefined;
    if(resume)from=resume;
    if(from){
      this.visited[this.link.id]=!!d.profile.book.roads[this.link.id];
      this.link=this.links[from.link];
      this.s=from.s+(from.kind==='garage'||from.kind==='meet'?4:0);
      this.base=d.s-this.s;
      this.visited[this.link.id]=true;
      this.stamps[from.id]=true;
      if(!resume)this.departure=from.id;
    }
    d.vehicles=[];
    d.x=from?.kind==='fuel'?stand.centre:from&&(from.kind==='garage'||from.kind==='meet')?workshop.centre:-Math.min(lane,this.half-1.15);
    if(d.x===workshop.centre){
      this.visit.edge(d,this.link.id,this.s,0);
      this.visit.shutter=1;this.visit.inside=this.visit.alongside=this.visit.stopped=true;
    }
    this.bounds(d);
    this.flow.spawn({link:this.link,s:this.s,x:d.x,speed:d.roadSpeed});
    this.traffic(d,0);
  }
  unlock(d:Drive){
    const site=this.places.find(p=>p.kind==='garage')!;
    this.start(d,site);
    if(this.link.id!==site.link||d.recoverySite!==undefined)return;
    this.s=site.s;this.base=d.s-this.s;
    this.visit.shutter=0;
    this.sync(d);
    this.traffic(d,0);
  }
  copy():Journey{
    return Object.assign(Object.create(Journey.prototype),this,{
      atlas:undefined,parking:this.parking.copy(),visit:this.visit.copy(),crossings:new Map(this.crossings),visited:this.visited.slice(),stamps:this.stamps.slice(),times:this.times.slice(),
      history:this.history.slice(),path:this.path.slice(),flow:this.flow.copy(),contacts:[],cars:new WeakMap(),
      sprint:this.sprint&&{...this.sprint},point:new Vector3(),resolved:{...this.resolved}
    });
  }
  bank(p:Profile){
    p.book={roads:[...this.visited],stamps:[...this.stamps],times:[...this.times]};
  }
  preview(to:Place){
    if(this.links.length===outward.length)return itinerary(this.links,this.link,this.s,to);
    if(this.atlas?.road!==this.link||this.atlas.s!==this.s)this.atlas=directions(this.link,this.s);
    const opposite=to.id<places.length?returnPlaces:places;
    return this.atlas.preview(to,to.id===teaHouse.id?undefined:opposite[to.id%places.length]);
  }
  select(to:Place|null){
    this.target=to;
    if(to?.id===this.departure)this.departure=-1;
    const plan=to?this.preview(to):{path:[],distance:0};
    this.path=plan.path;
    this.steps=plan.steps;
    this.routeEnd=(this.mountain?-this.s:this.s)+plan.distance;
  }
  nextFork():Fork|null{
    if(this.mountain||this.steps?.[0].turn||this.steps?.[1]?.link===spur.road)return null;
    let next=this.link,dist=next.length-this.s;
    if(this.target&&this.remaining<dist)return null;
    for(let i=0;i<this.links.length;i++){
      if(this.steps?.[i].turn)return null;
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
    if(this.mountain){p.link=a;p.s=local;p.dx=0;return p;}
    if(local<0){
      for(let i=this.history.length-1;local<0&&i>=0;i--){
        const b=this.history[i];
        dx-=offset(b.link,a);a=b.link;local=odometer-b.base;
      }
      if(local<0){
        const b=this.links[a.prev[a.prev.length>1&&a===this.link?this.reversed:0]];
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
  district(s:number){const p=this.locate(s);return p.link.id===spur.road?passDistrict(p.s):p.link.district;}
  // There is only paint between the two lanes until the impact cushion.
  // Use the old centre until the driver crosses the stripe, then transfer
  // position, heading and velocity to the sibling without snapping to a lane.
  private sibling(d:Drive){
    const back=this.s>this.link.length-(nose-models[d.car].nose);
    if(!back&&this.s>=nose-models[d.car].nose)return;
    const parent=this.links[back?this.link.next[0]:this.link.prev[0]];
    const arms=back?parent.prev:parent.next;
    if(arms.length<2)return;
    const side=arms[0]===this.link.id?1:-1;
    if(d.x*side<=lane)return;
    const b=this.links[arms[side>0?1:0]];
    const cur=this.link.frame(this.s);
    const opposite=back?b.length-this.link.length+this.s:this.s;
    let other=b.frame(opposite);
    const v=this.point.subVectors(other.p,cur.p);
    // Compare squared distances in one world frame. Projecting each arm
    // onto its own right vector left a thin strip that belonged to neither,
    // so a car on the exact centre line changed roads on every tick.
    // Keep a 20 mm dead band for the two local station projections.
    if((d.x-side*.02)*v.dot(cur.r)<=.5*v.lengthSq())return;
    // The diverging arms are no longer exactly parallel. Project the
    // previous world point onto the new arm without advancing the odometer.
    v.negate().addScaledVector(cur.r,d.x);
    this.s=opposite+v.dot(other.f);
    this.base=d.s-this.s;
    other=b.frame(this.s);
    v.subVectors(cur.p,other.p).addScaledVector(cur.r,d.x);
    const turn=Math.atan2(cur.f.x*other.f.z-cur.f.z*other.f.x,other.f.dot(cur.f));
    d.x=v.dot(other.r);
    d.yaw+=turn;
    d.lateral=d.signedSpeed*Math.sin(d.tyreDrift-d.yaw);
    this.link=b;
    // A driver can back up past the divider and take the other arm.
    // Discover that arm once the car actually clears the impact cushion.
    if(!back)this.changedAt=this.base;
    if(this.target)this.select(this.target);
  }
  // A car straddling the painted split strikes the crash cushion with
  // its front bumper. Expand that obstacle by the swept half width so it
  // deflects the car over the length of the nose, with no lane-width jump.
  private bounds(d:Drive){
    // The outside strip of the apron carries the pumps. Protect the
    // island, leaving a 6.65 m lane between it and through traffic.
    this.left=-this.half-driveWidth(this.link.id,this.s);
    if(this.link.id===spur.from&&this.links[spur.road]){
      // Clearance of the nose from both ends of the guardrail, including
      // full-lock approaches. Inside this window the deck continues.
      const {nose,half}=models[d.car];
      const overhang=.28+(half-.23)*Math.abs(Math.sin(d.yaw))+(nose-.28)*Math.abs(Math.cos(d.yaw));
      if(Math.abs(this.s-spur.station)+Math.max(1.02,overhang)<spur.half)this.left=spur.edge-3.4;
    }
    const median=this.openMedian;
    this.right=median?medianEdge(median,this.s):this.half;
    if(this.visit.alongside){
      if(this.visit.inside){this.right=-6.7;this.left=-14.7;}
      else this.left=workshop.front+.23;
    }
    this.tipSlope=0;
    if(this.mountain)return;
    if(median&&this.right>this.half&&this.right<8.8){
      const nearStart=this.s-median.start<median.end-this.s;
      if(nearStart===(d.roadSpeed<0))this.tipSlope=.83;
    }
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
        if(atStart!==(d.roadSpeed<0))this.tipSlope=side*(clearance+.36)/length;
      }
    }
    if(side>0)this.right=edge;
    else this.left=-edge;
  }
  // The barrier tapers back to the left lane after the pumps. Measure its
  // local slope at contact, in metres of sideways motion per metre forward.
  // The tyre centre cannot use the outer strip occupied by the islands.
  apronSlope(reverse=false){
    if(this.left>=-this.half)return 0;
    const width=(s:number)=>driveWidth(this.link.id,s);
    return Math.max(0,(reverse?-1:1)*(width(this.s-.5)-width(this.s+.5)));
  }
  // Resolve a divider hit in the normal direction of its sloping face.
  impact(side:number){return Math.max(0,side*this.tipSlope);}
  // The two roads share the same piece of asphalt here. Re-express the
  // car in the opposite survey without changing its world position, wheel
  // travel, heading, selected gear or the population around it.
  private crossMedian(d:Drive){
    if(d.x<centreLine+.025||this.links.length<=outward.length)return;
    const cut=shared(this.link.id,this.s,2.35);
    if(!cut||medianEdge(cut,this.s)-d.span<centreLine)return;
    const old=this.link,peer=this.links[reverseId(old.id)];
    const original=old.frame(this.s);
    original.p.addScaledVector(original.r,d.x);
    const at=backStation(old,this.s);
    const line=peer.frame(at);
    this.s=at+this.point.subVectors(original.p,line.p).dot(line.f);
    const current=peer.frame(this.s);
    this.base=d.s-this.s;
    d.x=this.point.subVectors(original.p,current.p).dot(current.r);
    const yaw=d.yaw+original.yaw-current.yaw;
    d.yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));
    d.lateral=d.signedSpeed*Math.sin(d.tyreDrift-d.yaw);
    this.enterRoad(peer,d);
  }
  private enterRoad(peer:Link,d:Drive){
    this.history=[];
    this.link=peer;
    this.visited[peer.id]=true;
    this.changedAt=NaN;
    this.departure=-1;
    this.sprint=undefined;
    this.forkSide=this.reversed=d.x>0?1:0;
    // Both banks have a separate entrance to places with the same name.
    if(this.target)this.select(this.localGoal(this.target));
  }
  // On the side road the uphill axis points to the left of the highway.
  // Rotate the survey by a quarter turn under the tyres without touching
  // distance travelled, momentum, or the shutters on the main road.
  private junction(d:Drive,toPass:boolean){
    const old=this.link.frame(this.s);
    const peer=this.links[toPass?spur.road:spur.from];
    const x=d.x;
    d.x=toPass?this.s-spur.station:spur.edge-this.s;
    this.s=toPass?spur.edge-x:spur.station+x;
    const turn=d.yaw+old.yaw-peer.frame(this.s).yaw;
    d.yaw=Math.atan2(Math.sin(turn),Math.cos(turn));
    d.lateral=d.signedSpeed*Math.sin(d.tyreDrift-d.yaw);
    this.base=d.s-this.s;
    this.enterRoad(peer,d);
  }
  sync(d:Drive,dt=0){
    this.s=d.s-this.base;
    this.forkSide=d.x>0?1:0;
    this.reversed=this.forkSide;
    if(this.mountain){
      if(this.s<-.015)this.junction(d,false);
    }else if(this.link.id===spur.from&&this.links[spur.road]&&d.x<spur.edge-.015&&Math.abs(this.s-spur.station)<spur.half){
      this.junction(d,true);
    }else if(this.s<0){
      const old=this.link;
      const prior=this.links[old.prev[old.prev.length>1?this.reversed:0]];
      d.x-=offset(prior,old);
      this.base-=prior.length;
      this.s=d.s-this.base;
      this.link=prior;
      if(this.history.at(-1)?.link===prior)this.history.pop();
      else this.history=[];
      this.forkSide=prior.next.indexOf(old.id);
      this.changedAt=NaN;this.departure=-1;
      if(this.target)this.select(this.target);
    }else if(this.s>=this.link.length){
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
    if(!this.mountain){
      this.sibling(d);
      this.crossMedian(d);
    }
    const cap=this.mountain?spur.cap-1.22-(models[d.car].nose-1)*Math.abs(Math.cos(d.yaw)):Infinity;
    const stop=this.visit.edge(d,this.link.id,this.s,dt)+Math.min(0,cap-this.s);
    if(stop){
      d.s+=stop;this.s+=stop;
      if(d.speed>2.5){
        d.wearNose=clamp(d.wearNose+Math.min(.32,d.speed*.006));
        d.flash=d.shake=clamp(d.speed/38);
        d.impacts++;d.onCue('hit',d.flash,0);
      }
      d.speed=d.lateral=d.yawRate=d.acceleration=0;
      if(!d.tagTime)d.message(this.mountain?'END OF ROAD    /    TURN BACK':d.x<-7.2?'DOOR OPENING':'CLEAR THE POST   /   REVERSE',1.5);
    }
    this.parking.resolve(d);
    this.bounds(d);
  }
  traffic(d:Drive,dt:number){
    const player={s:this.s,link:this.link,x:d.x,speed:d.roadSpeed};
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
      p.kick=car.kick;p.shove=car.shove;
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
    // A signed odometer can cross zero or a merge in either direction.
    if(this.s!==d.s-this.base)this.sync(d);
    if(d.s-this.changedAt>=nose){
      this.visited[this.link.id]=true;
      this.changedAt=NaN;
    }
    const run=Math.hypot(d.s-before,d.lateral*dt);
    this.travelled+=run;
    // Litres per 100 km. Idle flow is timed separately so a stationary
    // driver can still run out. Consumption increases with drag and load.
    const oldFuel=d.fuel;
    const rate=(5+18.5*d.gas*d.gas+11*d.push+.0024*d.speed*d.speed+3.3*d.damage)*consumption[d.car];
    // An interrupted tow resumes at the pump with the engine off. Waiting
    // for its controls must not undo the last completed fuel transaction.
    if(d.recoverySite===undefined||!this.atDispenser(d))
      d.fuel=Math.max(0,oldFuel-(dt*.8/3600+run*rate/100000)/tankLitres[d.car]);
    if(oldFuel>.2&&d.fuel<=.2)d.message('LOW FUEL   /   NIGHT OWL ON MAP',3.4);
    if(oldFuel>0&&!d.fuel){d.gas=0;d.message('EMPTY   /   TOW AVAILABLE',3.4);}
    const crossing=(at:number)=>d.time-dt*clamp((d.s-at)/Math.max(1e-8,d.s-before));
    const sprint=this.sprint;
    if(sprint){
      if(d.scrape>.02||d.bump>.015||d.reverse||d.roadSpeed<0)sprint.dirty=true;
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
    const site=placeSite(this.link.id);
    const near=site&&Math.abs(this.s-site.s)<(site.kind==='rest'?38:25)?site:pumps.get(this.link.id);
    const offset=near?this.s-near.s:Infinity;
    const clear=!near||!inParkingBox(near.kind==='garage'||near.kind==='meet',d.x,offset);
    if(clear){
      this.departure=-1;
      d.recoverySite=undefined;
    }
    const prior=this.visit.pending;
    if(!near||near.id!==this.departure)this.visit.update(d,near,offset,dt);
    const parked=this.visit.pending;
    if(parked&&!prior){
      this.stamps[parked.id]=true;
      if(this.target?.id===parked.id)this.select(null);
      if(parked.kind==='rest'){
        d.heat=0;d.hot=false;d.charge=1;
        d.message(parked.name.toUpperCase()+'   /   BOOST FULL',2.3);
        d.onCue('pass',.75,0);
        this.visit.pending=undefined;
      }
    }
    if(this.target&&this.steps?.length&&this.s>this.steps[0].to+12&&
      (this.steps[0].turn||this.steps[1]?.link===spur.road))this.select(this.target);
    if(this.target&&!this.mountain&&this.target.link===this.link.id&&
       (this.s>this.target.s+16&&this.path.length===1||d.reverse&&
       this.s<=this.target.s&&this.s+before-d.s>this.target.s))this.select(this.target);
    for(const p of this.places){
      const at=this.base+p.s;
      if(p.link!==this.link.id||before>=at||d.s<at||d.reverse)continue;
      if(p.kind!=='sprint'&&p.kind!=='toll')continue;
      if(this.target?.id===p.id)this.select(null);
      this.stamps[p.id]=true;
      // Another timing line cannot reset this gate's reverse protection.
      if(at-(this.crossings.get(p.id)??-Infinity)<1000)continue;
      this.crossings.set(p.id,at);
      if(p.kind==='sprint'&&!this.sprint){
        this.sprint={place:p,start:crossing(at),at:at+1000,dirty:d.scrape>.02};
        d.message('FLYING KILOMETRE   /   KEEP IT CLEAN',1.9);
        d.onCue('start',.56,0);
      }else if(p.kind==='toll'){
        const prize=d.scrape>.01||d.bump>.015?0:60;
        d.earned+=prize;
        d.message(p.name.toUpperCase()+(prize?'   +¥60':'   /   CONTACT'),2.1);
        if(prize)d.onCue('pass',.6,0);
      }
    }
  }
}
