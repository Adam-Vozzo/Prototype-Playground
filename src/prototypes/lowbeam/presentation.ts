import type { Drive } from './drive.ts';
import { Vector3 } from 'three';
import type { Link } from './freeway/layout/index.ts';
import { WheelAngles } from './cars/wheel-angles.ts';
import { clamp } from './route.ts';

// Rendering at 72 or 144 Hz against 120 Hz physics should never alternate
// between a stopped camera and a double jump. Keep one fixed tick of history.
// Discrete events (gears, doors, impacts, GPS) still belong to the live run.
const channels=['s','x','yaw','pitch','roll','steer','lateral','speed','clock',
  'revs','brake','gas','push','boostEnvelope','boostKick','rivalS','rivalX',
  'rivalSpeed','rivalSteer','rivalBrake','tyreDrift'] as const;
const lateralIndex=channels.indexOf('lateral'),speedIndex=channels.indexOf('speed');
const offset=Symbol('secondsBehind');
type Frame=Drive & {[offset]:number};
export const viewDelay=(d:Drive)=>(d as Frame)[offset]??0;

function phase(out:WheelAngles,a:WheelAngles,b:WheelAngles,t:number){
  out.rearRolling=b.rearRolling;
  for(let i=0;i<4;i++){
    const start=a.radians[i],arc=b.radians[i]-start;
    // Each tyre covers less than half a revolution in one simulation tick.
    out.radians[i]=start+t*(arc-2*Math.PI*Math.round(arc/(2*Math.PI)));
  }
}

export class Presentation {
  private from=new Float64Array(channels.length);
  private wheels=new WheelAngles();
  private opponent=new WheelAngles();
  private actual?:Drive;
  private frame?:Frame;
  private link?:Link;
  private station=0;
  private point=new Vector3();
  private trip?:Drive['freeway'];
  private reverse=false;
  private valid=false;
  clear(){this.valid=false;}
  before(d:Drive){
    if(this.actual!==d||this.trip!==d.freeway){
      this.actual=d;this.trip=d.freeway;
      // Inherit the active read-only state without cloning AI, the route,
      // tuning or replay data on every frame.
      const frame=this.frame=Object.create(d) as Frame;
      frame.angles=new WheelAngles();
      frame.rivalAngles=new WheelAngles();
      if(d.freeway)frame.freeway=Object.create(d.freeway);
    }
    this.link=d.freeway?.link;
    this.station=d.freeway?.s??0;
    this.reverse=d.reverse;
    this.valid=true;
    for(let i=0;i<channels.length;i++)this.from[i]=d[channels[i]];
    for(let i=0;i<4;i++){
      this.wheels.radians[i]=d.angles.radians[i];
      this.opponent.radians[i]=d.rivalAngles.radians[i];
    }
  }
  sample(d:Drive,fraction:number):Drive {
    const out=this.frame;
    if(!this.valid||!out||this.actual!==d||this.reverse!==d.reverse||
       this.trip!==d.freeway||Math.abs(d.s-this.from[0])>1.5||d.freeway?.servicing)return d;
    let x=this.from[1],turn=0;
    const trip=d.freeway;
    if(this.link&&trip&&this.link!==trip.link){
      // The odometer is continuous, the lateral coordinate is local to
      // each deck. Express the old pose in the new lane basis. Journey
      // already follows its history across the joint, including in R.
      const old=this.link,now=trip.link;
      const adjacent=old.next.includes(now.id)||old.prev.includes(now.id);
      const sibling=old.prev.some(id=>now.prev.includes(id))||old.next.some(id=>now.next.includes(id));
      if(!adjacent&&!sibling)return d;
      const f=old.frame(this.station).f;
      old.at(this.station,x,0,this.point);
      const g=trip.frame(this.from[0]);
      this.point.sub(trip.at(this.from[0]));
      if(Math.abs(this.point.dot(g.f))>.08||Math.abs(this.point.y)>.08)return d;
      x=this.point.dot(g.r);
      turn=Math.atan2(f.x*g.f.z-f.z*g.f.x,f.dot(g.f));
    }
    if(Math.abs(d.x-x)>.9)return d;
    const t=clamp(fraction);
    for(let i=0;i<channels.length;i++){
      const key=channels[i],a=this.from[i];
      out[key]=a+t*(d[key]-a);
    }
    out.x=x+t*(d.x-x);
    out.yaw+=turn*(1-t);
    if(turn){
      const angle=Math.asin(clamp(this.from[lateralIndex]/Math.max(.001,this.from[speedIndex]),-1,1));
      const oldLateral=this.from[speedIndex]*Math.sin(angle-(this.reverse?-turn:turn));
      out.lateral+=(oldLateral-this.from[lateralIndex])*(1-t);
    }
    out[offset]=Math.max(0,d.clock-out.clock);
    if(out.freeway&&d.freeway)out.freeway.s=d.freeway.s+(out.s-d.s);
    phase(out.angles,this.wheels,d.angles,t);
    phase(out.rivalAngles,this.opponent,d.rivalAngles,t);
    return out;
  }
}
