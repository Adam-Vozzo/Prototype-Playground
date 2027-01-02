import { parkedCars,refuges,supports } from '../parking-area/plan.ts';
import { models,type Car } from '../chassis.ts';
import type { Drive } from '../drive.ts';
import { clamp } from '../route.ts';
import { placeSite,type Roadside } from './service-sites.ts';

// Coordinates on a parking deck. Its forward direction is -Z, as on the
// chassis. The road survey follows the centre of the building even on a grade.
export type Point={x:number;z:number};
export type Pose=Point & {yaw:number};
export type Vehicle=Pose & {car:Car};
export type Fixture=Pose & {wide:number;long:number};
export function relative(p:Point,frame:Pose){
  const c=Math.cos(frame.yaw),s=Math.sin(frame.yaw),x=p.x-frame.x,z=p.z-frame.z;
  return {x:x*c-z*s,z:z*c+x*s};
}
export function place(p:Point,frame:Pose){
  const c=Math.cos(frame.yaw),s=Math.sin(frame.yaw);
  return {x:frame.x+p.x*c+p.z*s,z:frame.z+p.z*c-p.x*s};
}
// Project a conversation onto the near door, bonnet or boot of a parked
// Orca. Keep the target inside the body so it stays in front of a walker
// who is right up against it. For sightlines, stop just shy of the panels.
export function driverPoint(p:Point,car:Pose,outside=false){
  const {x,z}=relative(p,car);
  const half=outside?1.17:.48,end=outside?2.57:1.48;
  return place({x:clamp(x,-half,half),z:clamp(z,-end,end)},car);
}
export function body(v:Vehicle):Fixture{
  const m=models[v.car];
  return {...v,wide:m.half+.068,long:m.nose+.08};
}
export function avoid(p:Point,f:Fixture,r:number){
  const q=relative(p,f);
  const x=clamp(q.x,-f.wide,f.wide),z=clamp(q.z,-f.long,f.long);
  const dx=q.x-x,dz=q.z-z,m=Math.hypot(dx,dz);
  if(m>=r)return;
  if(m>1e-8){q.x=x+dx*r/m;q.z=z+dz*r/m;}
  else if(f.wide-Math.abs(x)<f.long-Math.abs(z))q.x=(x<0?-1:1)*(f.wide+r);
  else q.z=(z<0?-1:1)*(f.long+r);
  Object.assign(p,place(q,f));
}

// Four separating axes. Keep yaw independent of contact velocity. A wing
// brushing a parked car should still allow the driver to crawl past it.
export function penetration(a:Fixture,b:Fixture){
  const dx=a.x-b.x,dz=a.z-b.z;
  if(dx*dx+dz*dz>(a.wide+a.long+b.wide+b.long)**2)return;
  const ca=Math.cos(a.yaw),sa=Math.sin(a.yaw),cb=Math.cos(b.yaw),sb=Math.sin(b.yaw);
  let gap=Infinity,x=0,z=0;
  for(const [i,j] of [[ca,-sa],[sa,ca],[cb,-sb],[sb,cb]]){
    const center=dx*i+dz*j;
    const reach=a.wide*Math.abs(i*ca-j*sa)+a.long*Math.abs(i*sa+j*ca)
      +b.wide*Math.abs(i*cb-j*sb)+b.long*Math.abs(i*sb+j*cb);
    const edge=reach-Math.abs(center);
    if(edge<=0)return;
    if(edge<gap){gap=edge;x=i*Math.sign(center||1);z=j*Math.sign(center||1);}
  }
  return {x,z,gap};
}
export function parkedImpact(d:Drive,p:Fixture,b:Fixture){
  const hit=penetration(p,b);
  if(!hit)return;
  const {x,z,gap}=hit;
  const speed=d.roadSpeed,closing=z*speed-x*d.lateral;
  d.x=p.x+=x*(gap+.0002);
  d.s-=z*(gap+.0002);p.z+=z*(gap+.0002);
  if(closing<=0)return;
  if(closing>2.3&&d.bump<=0){
    d.onCue('hit',clamp(closing/14),-x);
    const hit=clamp(closing*.009,0,.37);
    if(Math.abs(z*Math.cos(d.yaw)+x*Math.sin(d.yaw))>.62)d.wearNose=clamp(d.wearNose+hit);
    else if(x>0)d.wearLeft=clamp(d.wearLeft+hit);
    else d.wearRight=clamp(d.wearRight+hit);
    d.flash=d.shake=clamp(closing/22);d.bump=.25;d.impacts++;
  }
  const f=speed-z*closing;
  d.lateral+=x*closing;d.speed=Math.hypot(d.lateral,f);
  const drift=d.yaw+Math.atan2(d.lateral,f)-(d.reverse?Math.PI:0);
  d.tyreDrift=clamp(Math.atan2(Math.sin(drift),Math.cos(drift)),-1.4,1.4);
  if(d.speed<.29){d.speed=d.lateral=d.tyreDrift=0;}
  return true;
}

export class Parking {
  stored:Vehicle[];
  constructor(active:Car){
    this.stored=([0,1,2] as const).filter(i=>i!==active)
      .map((car,i)=>({car,x:-13.26,z:i===0?-11.72:11.72,yaw:0}));
  }
  copy(){
    const out=Object.create(Parking.prototype) as Parking;
    out.stored=this.stored.map(p=>({...p}));
    return out;
  }
  here(d:Drive,site:Roadside):Vehicle{
    return {x:d.x,z:site.s-d.freeway!.s,yaw:d.yaw,car:d.car};
  }
  exchange(d:Drive,site:Roadside,id:Car){
    if(d.car===id||site.kind!=='garage')return false;
    const j=d.freeway!;
    const i=this.stored.findIndex(v=>v.car===id);
    if(i<0||!j.visit.inside||j.link.id!==site.link||d.speed>.07)return false;
    const next=this.stored[i];
    this.stored[i]=this.here(d,site);
    d.board(id);
    d.x=next.x;d.yaw=next.yaw;
    d.s+=site.s-next.z-j.s;
    j.s=site.s-next.z;
    j.visit.pending=undefined;j.visit.stopped=false;j.visit.dwell=0;
    if(j.target)j.select(j.target);
    j.sync(d);
    j.traffic(d,0);
    return true;
  }
  resolve(d:Drive){
    const j=d.freeway!;
    const site=placeSite(j.link.id);
    if(site?.kind==='rest'&&d.x< -13&&d.x> -24&&Math.abs(site.s-j.s)<37){
      const vehicle=body(this.here(d,site));
      for(const v of parkedCars(site))parkedImpact(d,vehicle,v);
      for(const v of refuges)parkedImpact(d,vehicle,v);
      if(Math.abs(vehicle.z)<4)for(const v of supports(site))parkedImpact(d,vehicle,v);
      j.s=site.s-vehicle.z;
      return;
    }
    if(!j.visit.inside)return;
    if(site?.kind!=='garage')return;
    const vehicle=body(this.here(d,site));
    for(const v of this.stored)parkedImpact(d,vehicle,body(v));
    j.s=site.s-vehicle.z;
  }
}
