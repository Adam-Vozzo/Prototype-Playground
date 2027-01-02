import {lookoutFloor,onSummit,telescope,toCrossing,type HarbourGlass} from '../mountain/lookout.ts';
import {OverlookWalk} from '../overlook/path.ts';
import {regulars,top} from '../overlook/layout.ts';
import {inPerson} from '../../regulars/presence.ts';
import {drivers} from '../../drive.ts';
import {Counter} from './counter.ts';
import {counters,plaza} from '../../parking-area/plan.ts';
import {Promenade,reflect} from '../../parking-area/walk.ts';
import type {Link} from '../layout/index.ts';
import {teaHouse} from '../spur.ts';
import {models,type Car} from '../../chassis.ts';
import {driverDoors} from '../../cars/door-spec.ts';
import type {Drive} from '../../drive.ts';
import {Walker} from '../../on-foot/path.ts';
import {clamp} from '../../route.ts';
import {body,place,relative,avoid,driverPoint,type Point,type Vehicle,type Fixture} from '../parking.ts';
import {placeSite,type Roadside} from '../service-sites.ts';
import {enclosed} from '../visit.ts';

export interface Reach extends Point {
  key:string;title:string;
  car?:Car;
  distance:number;
}
// Relative to the painted Nami Pass stop, between the two tapered ends.
const terrace={right:-6.3,front:-16,back:17};

// A parked car on the deck is safe to leave. The fast lane isn't a footpath.
// No hidden adjustment to vehicle heading, station, speed or steering.
export function walkSite(d:Drive){
  const j=d.freeway;
  if(!j||j.servicing||d.speed>.36||d.gas>.18)return;
  const site=placeSite(j.link.id);
  if(!site)return;
  if(site.id===teaHouse.id){
    const z=site.s-j.s;
    return d.x<terrace.right&&z>=terrace.front&&z<=terrace.back?site:undefined;
  }
  const offset=Math.abs(site.s-j.s);
  if(enclosed(site))return j.visit.inside&&offset<18.1?site:undefined;
  if(offset<(site.kind==='rest'?37:26)&&d.x< -6.46)return site;
}

// The point of interest is a piece of the actual freeway building.
// Bay 06 / equipment.ts defines the drawer banks, lift, cabinets and bench.
const tools=[
  {key:'work',x:-7.05,z:-2.52,title:'Parts drawers'},
  {key:'work',x:-14.32,z:-7.49,title:'Power bench'},
  {key:'paint',x:-14.29,z:-12.49,title:'Paint and trim'},
  {key:'tyres',x:-14.23,z:12.52,title:'Tyre rack'},
  {key:'keys',x:-7.04,z:2.53,title:'Key locker'}
];
export class Deck {
  private readonly links:readonly Link[];
  site:Roadside;
  vehicles:Vehicle[];
  fixtures:Fixture[];
  plaza?:Promenade;
  counter?:Counter;
  viewer?:HarbourGlass;
  meet?:OverlookWalk;
  constructor(d:Drive,site:Roadside){
    this.site=site;
    if(site.kind==='rest'||site.id===teaHouse.id)this.counter=new Counter(site);
    this.links=d.freeway!.links;
    const lot=d.freeway!.parking;
    this.vehicles=[lot.here(d,site),...(site.kind==='garage'?lot.stored:[])];
    this.fixtures=this.vehicles.map(body);
    if(site.kind==='meet')this.meet=new OverlookWalk(site.link,this.fixtures);
    if(site.kind==='rest')this.plaza=new Promenade(site,this.fixtures);
  }
  ground(p:Point){
    const peer=p.x>plaza.median&&this.plaza?.peer;
    const {link,s}=peer||this.site;
    const q=peer?reflect(p):p;
    const height=this.site.id===teaHouse.id?lookoutFloor(p.x):this.plaza?.floor(p)??this.meet?.floor(p)??0;
    return {link:this.links[link],at:s-q.z,x:q.x,height,turn:peer?Math.PI:0};
  }
  resolve(p:Point){
    if(this.meet)return this.meet.resolve(p);
    if(this.plaza)return this.plaza.resolve(p,this.fixtures);
    for(let k=0;k<5;k++){
      const x=p.x,z=p.z;
      if(enclosed(this.site)){
        p.x=clamp(x,-14.37,-7.04);
        p.z=clamp(z,-19.94,19.94);
      }else if(this.site.id===teaHouse.id){
        onSummit(p);
      }else{
        p.x=clamp(x,-11.1,-5.66);p.z=clamp(z,-30,30);
      }
      for(const b of this.fixtures)avoid(p,b,.261);
      if((p.x-x)**2+(p.z-z)**2<1e-12)return true;
    }
    return false;
  }
  // Provide a way back in, even if the driver parked with a door hard
  // against the wall. Only animate a full door swing when the aisle is free.
  exit(v:Vehicle){
    const outside=driverDoors[v.car].approach;
    for(const z of [outside.z,-.74])for(const side of [1,-1])for(const width of [outside.x,1.76,1.36]){
      const q=place({x:side*width,z},v);
      const p={...q};
      if(this.resolve(p)&&(!this.plaza||p.x>=plaza.kerb)&&Math.hypot(p.x-q.x,p.z-q.z)<.13){
        const yaw=z===outside.z?1.79:Math.atan2(width-models[v.car].half,z-driverDoors[v.car].handle.z);
        return {...p,yaw:-v.yaw-side*yaw,swing:z===outside.z&&side>0&&width===outside.x};
      }
    }
    for(const z of [2.95,-2.95]){
      const p=place({x:0,z},v);
      if(this.resolve(p))return {...p,yaw:-v.yaw+(z<0?Math.PI:0),swing:false};
    }
  }
  spawn(boot=false){
    const p=new Walker(),v=this.vehicles[0];
    const exit=this.exit(v);
    if(boot){
      p.x=-7.61;p.z=5.65;p.yaw=-.493;p.pitch=-.148;
    }else if(exit){
      p.x=exit.x;p.z=exit.z;p.yaw=exit.yaw;p.pitch=-.245;
    }else{
      p.x=v.x;p.z=v.z+2.86;p.yaw=-v.yaw;
    }
    this.resolve(p);return p;
  }
  closest(p:Walker,wide=true){
    // The footbridge crosses directly above the short-stay bays.
    if(this.plaza&&this.plaza.floor(p)>.4)return;
    let hit:Reach|undefined,best=-Infinity;
    const consider=(key:string,title:string,q:Point,range:number,car?:Car,extra=0)=>{
      const dx=q.x-p.x,dz=q.z-p.z,dist=Math.hypot(dx,dz);
      const alignment=(dx*p.facingX+dz*p.facingZ)/Math.max(.01,dist);
      if(dist>range||dist>1.05&&alignment<(wide?.34:.56))return;
      const score=alignment*.72-dist*.23+extra;
      if(score<=best)return;
      best=score;hit={key,title,x:q.x,z:q.z,car,distance:dist};
    };
    if(this.meet&&this.meet.floor(p)>.001){
      if(this.meet.floor(p)<top-.01||p.x< -14.57)return;
      for(const {driver,x,along,yaw} of this.meet.stalls){
        const key='host'+driver,title='Talk to '+drivers[driver].name;
        const car={x,z:-along,yaw:yaw+Math.PI/2};
        consider(key,title,driverPoint(p,car),3.1);
        if(inPerson(driver)){
          const q=regulars[driver];
          consider(key,title,{x:q.x,z:-q.along},2.64,undefined,.18);
        }
      }
      consider('broadcast','Quay Radio',{x:-11.62,z:.73},2.31);
      return hit;
    }
    const garage=this.site.kind==='garage';
    for(const v of this.vehicles){
      const {car}=v,model=models[car],local=relative(p,v);
      const door=place(driverDoors[car].handle,v);
      if(local.x>.45)consider('drive','Drive '+model.name,door,3.25,car,.12);
      else if(!this.exit(v)?.swing)consider('drive','Drive '+model.name,place({x:-model.half,z:.25},v),2.49,car);
      if(garage){
        const front=car===1?1:-1;
        if(local.z*front>1.15&&local.x<.86)consider('engine','Inspect '+model.name,place({x:0,z:front*(model.nose-.17)},v),1.99,car);
      }
    }
    if(garage)for(const tool of tools){
      // At an angled parking spot the driver may be standing inside the
      // reach marker of a toolbox, facing away from the actual cabinet.
      if((tool.x< -10?-1:1)*p.facingX>-.3)consider(tool.key,tool.title,tool,2.38);
    }
    if(this.site.id===teaHouse.id){
      consider('break','A cup of roasted tea',{x:-19.52,z:0},3.15);
      consider('scope','Look across the harbour',telescope,2.19);
    }
    if(this.plaza){
      const q={x:-36.43,z:0};
      consider('break',counters[this.site.id%34][1],p.x>plaza.median?reflect(q):q,3.34);
    }
    return hit;
  }
  guide(p:Walker,id:Car){
    const v=this.vehicles.find(c=>c.car===id)??this.vehicles[0];
    const outside=this.exit(v)??place(driverDoors[v.car].handle,v);
    const via=this.site.id===teaHouse.id?toCrossing(p,outside):this.plaza?.route(p,outside)??this.meet?.route(p,outside);
    const goal=via??outside;
    const dx=goal.x-p.x,dz=goal.z-p.z;
    const angle=Math.atan2(dx,-dz)-p.yaw;
    return {angle:Math.atan2(Math.sin(angle),Math.cos(angle)),metres:Math.hypot(dx,dz)+(via?.remaining??0),name:via?.name??models[v.car].name,via:!!via};
  }
}
