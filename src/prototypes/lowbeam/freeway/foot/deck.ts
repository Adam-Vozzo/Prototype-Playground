import {counters} from '../../parking-area/plan.ts';
import {Promenade,reflect} from '../../parking-area/walk.ts';
import {allLinks} from '../layout/index.ts';
import {models,type Car} from '../../chassis.ts';
import {driverDoors} from '../../cars/door-spec.ts';
import type {Drive} from '../../drive.ts';
import {Walker} from '../../on-foot/path.ts';
import {clamp} from '../../route.ts';
import {body,place,relative,avoid,type Point,type Vehicle,type Fixture} from '../parking.ts';
import {placeSite,type Roadside} from '../service-sites.ts';
import {enclosed} from '../visit.ts';

export interface Reach extends Point {
  key:string;title:string;
  car?:Car;
  distance:number;
}

// A parked car on the deck is safe to leave. The fast lane isn't a footpath.
// No hidden adjustment to vehicle heading, station, speed or steering.
export function walkSite(d:Drive){
  const j=d.freeway;
  if(!j||j.servicing||d.speed>.36||d.gas>.18)return;
  const site=placeSite(j.link.id);
  if(!site)return;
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
  site:Roadside;
  vehicles:Vehicle[];
  fixtures:Fixture[];
  plaza?:Promenade;
  constructor(d:Drive,site:Roadside){
    this.site=site;
    const lot=d.freeway!.parking;
    this.vehicles=[lot.here(d,site),...(site.kind==='garage'?lot.stored:[])];
    this.fixtures=this.vehicles.map(body);
    if(site.kind==='rest')this.plaza=new Promenade(site,this.fixtures);
  }
  ground(p:Point){
    const peer=p.x>5.7&&this.plaza?.peer;
    const {link,s}=peer||this.site;
    const q=peer?reflect(p):p;
    return {link:allLinks[link],at:s-q.z,x:q.x,height:this.plaza?.floor(p)??0,turn:peer?Math.PI:0};
  }
  resolve(p:Point){
    if(this.plaza)return this.plaza.resolve(p,this.fixtures);
    for(let k=0;k<5;k++){
      const x=p.x,z=p.z;
      if(enclosed(this.site)){
        p.x=clamp(x,-14.37,-7.04);
        p.z=clamp(z,-19.94,19.94);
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
    for(const side of [1,-1])for(const width of [outside.x,1.76,1.36]){
      const q=place({x:side*width,z:outside.z},v);
      const p={...q};
      if(this.resolve(p)&&Math.hypot(p.x-q.x,p.z-q.z)<.13)
        return {...p,yaw:-v.yaw-side*1.79,swing:side>0&&width===outside.x};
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
    let hit:Reach|undefined,best=-Infinity;
    const consider=(key:string,title:string,q:Point,range:number,car?:Car,extra=0)=>{
      const dx=q.x-p.x,dz=q.z-p.z,dist=Math.hypot(dx,dz);
      const alignment=(dx*p.facingX+dz*p.facingZ)/Math.max(.01,dist);
      if(dist>range||dist>1.05&&alignment<(wide?.34:.56))return;
      const score=alignment*.72-dist*.23+extra;
      if(score<=best)return;
      best=score;hit={key,title,x:q.x,z:q.z,car,distance:dist};
    };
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
    if(garage)for(const tool of tools)consider(tool.key,tool.title,tool,2.38);
    if(this.plaza&&!this.plaza.upper.has(p)){
      const q={x:-36.43,z:0};
      consider('break',counters[this.site.id%34][1],p.x>5.7?reflect(q):q,3.34);
    }
    return hit;
  }
  guide(p:Walker,id:Car){
    const v=this.vehicles.find(c=>c.car===id)??this.vehicles[0];
    const via=this.plaza?.route(p);
    const goal=via??this.exit(v)??place(driverDoors[id].handle,v);
    const dx=goal.x-p.x,dz=goal.z-p.z;
    const angle=Math.atan2(dx,-dz)-p.yaw;
    return {angle:Math.atan2(Math.sin(angle),Math.cos(angle)),metres:Math.hypot(dx,dz),name:via?.name??models[v.car].name};
  }
}
