import type { Motorist } from '../../drive.ts';
import type { Link } from '../layout/index.ts';
import { distance, lane, offset, projectAt, side, type DriverPosition } from './geometry.ts';

export type TrafficCar = Motorist & { link:Link; signal:number };
export type Driver = TrafficCar & {
  previous:number; preferred:number; change:number; hold:number;
  acceleration:number; deflection:number; visible:boolean;
};

const paints=[0xe4e1cc,0xacb7c2,0x34465a,0x493f45,0x853631,0x30574e,
  0x242632,0x7a858b,0xd7d6cd,0x293a61,0x694740,0x53606c];
const bodies=[0,0,0,1,1,1,2,3,3,4,4,5];
// The signal precedes steering. During that interval the target lane is
// reserved, but the car can still cancel the move without a lateral snap.
const changeTime=3.32;
const clamp=(x:number,limit:number)=>Math.min(limit,Math.max(-limit,x));
const opening=(link:Link,s:number)=>link.half(s)-lane;

export function motorist(id:number, link:Link, s:number, random:()=>number, first=0):Driver {
  const kind=first ? 4 : bodies[Math.floor(random()*bodies.length)];
  const cruise=first ? 24.5 : (kind===5 ? 18.6 : kind===4 ? 20.2 : kind===2 ? 25.5 : 22)+
    random()*(kind>=4 ? 4.1 : 6.7);
  const preferred=random()<(cruise-15)*.05 ? 1 : -1;
  const track=first || preferred;
  return {
    id,link,s,lane:track,x:track*opening(link,s),speed:cruise,cruise,kind,
    paint:kind===2 ? 0xe4b34b : paints[Math.floor(random()*paints.length)],
    wide:kind===5 ? 1.17 : kind===4 ? .97 : .88,
    long:kind===5 ? 3.7 : kind===4 ? 2.4 : 2.19,
    brake:0,touched:0,indicator:0,signal:0,plan:random()*.15,
    previous:link.prev[track<0 ? 0 : link.prev.length-1],preferred,change:0,
    hold:first ? 24 : 1+random()*3,acceleration:0,deflection:0,visible:false,
  };
}

// A fork is a lane choice, never a last-second random roll. At a merge both
// arms have their own receiving lane, even if their stations coincide.
function onward(v:Driver) {
  const exits=v.link.next;
  return exits[exits.length===2 && v.lane>0 ? 1 : 0];
}

function centre(v:Driver) {
  const t=Math.min(1,v.change/changeTime);
  return v.lane*opening(v.link,v.s)*(1-2*t*t*(3-2*t));
}

function cross(v:Driver,links:readonly Link[]) {
  const from=v.link, to=links[onward(v)];
  v.s-=from.length;
  v.previous=from.id;
  v.link=to;
  if (to.prev.length===2) v.lane=side(to.prev,from.id);
  else if (from.next.length===2) v.lane=v.preferred;
  v.hold=3.5;
  v.plan=0;
  return offset(from,to);
}

// A shove can carry on after the bumpers separate. Follow the same arm
// backwards whether it was the contact correction or the inertia that
// took us through the joint.
function backAcross(v:Driver,links:readonly Link[]) {
  const to=v.link,from=links[v.previous];
  v.s+=from.length;
  v.link=from;
  if(from.next.length===2)v.lane=side(from.next,to.id);
  v.previous=from.prev[v.lane<0?0:from.prev.length-1];
  v.plan=0;
  return -offset(from,to);
}

export function applyContact(v:Driver,links:readonly Link[],proxy:Motorist,ds:number,dx:number) {
  v.touched=proxy.touched;
  v.brake=proxy.brake;
  if (v.speed===proxy.speed && !ds && !dx && v.kick===proxy.kick && v.shove===proxy.shove) return;
  v.kick=proxy.kick;v.shove=proxy.shove;
  if(v.kick||v.shove)v.hold=Math.max(v.hold,1.6);
  // A reversing player can push a bumper back across a seam. The driver
  // absorbs the shove without adopting the player's reverse gear.
  v.speed=Math.max(0,proxy.speed);
  v.plan=0;
  v.s+=ds;
  v.x+=dx;
  if(v.s<0)v.x-=backAcross(v,links);
  else if(v.s>=v.link.length)v.x-=cross(v,links);
  v.x=clamp(v.x,v.link.half(v.s)-v.wide-.08);
  v.deflection=v.x-centre(v);
}

export function advance(v:Driver,dt:number,links:readonly Link[]) {
  v.plan-=dt;
  v.hold=Math.max(0,v.hold-dt);
  v.touched=Math.max(0,v.touched-dt);
  // Steering needs wheel travel. A queue can stop halfway through a move.
  v.change=Math.max(0,v.change-dt*Math.min(1,v.speed/15));
  if (!v.change) v.signal=0;
  const before=v.x, speed=v.speed;
  v.speed=Math.max(0,speed+v.acceleration*dt);
  v.s+=(speed+v.speed)*.5*dt;
  if(v.shove){
    v.s+=v.shove*dt;
    // While the bumpers are together a slow push can roll the other car
    // backwards. Once clear, its driver brakes the last of that motion.
    v.shove=Math.min(0,v.shove+dt*(v.touched>1.5?1.3:10));
  }
  if(v.kick){
    v.deflection+=v.kick*dt;
    v.kick=Math.sign(v.kick)*Math.max(0,Math.abs(v.kick)-dt*6.2);
  }
  const shift=v.s<0?backAcross(v,links):v.s>=v.link.length?cross(v,links):0;
  const braking=v.acceleration<-.55 || v.speed<.5;
  v.brake+=((braking ? 1 : 0)-v.brake)*Math.min(1,(braking ? 16 : 7)*dt);
  v.x=centre(v);
  if (v.deflection) {
    v.deflection*=Math.max(0,1-dt*(v.kick?.24:1.35)*Math.min(1,speed/7));
    if (Math.abs(v.deflection)<.0001) v.deflection=0;
    const unclamped=v.x+v.deflection;
    v.x=clamp(unclamped,v.link.half(v.s)-v.wide-.08);
    if(v.x!==unclamped){
      v.deflection+=v.x-unclamped;
      if(v.kick)v.kick*=-.14;
    }
  }
  v.indicator=clamp((v.x+shift-before)/(dt*1.5),1);
}

// Check where both bumpers will be at the end of the move. Reserve both
// lanes while crossing the paint. Leave a longer clear run behind for a
// player who can close much faster than another commuter.
function clearToMove(v:Driver,cars:Driver[],player:DriverPosition,destination:number) {
  const dz=distance(v,player);
  if (dz<=0) {
    if (-dz<110+Math.max(0,player.speed-v.speed)*5) return false;
  } else if (dz<44+Math.max(0,v.speed-player.speed)*5 && Math.abs(player.x-destination*lane)<2.55) return false;
  for (const w of cars) {
    if (w===v || w.link!==v.link || (w.lane!==destination && !w.change)) continue;
    const gap=w.s-v.s;
    if (gap<0 ? -gap<39+Math.max(0,w.speed-v.speed)*5 :
      gap<48+Math.max(0,v.speed-w.speed)*5) return false;
  }
  return true;
}

// Match speed well before running out of braking distance. At rest keep a
// standstill gap. This lets a stationary player hold a queue in a slip road.
function follow(speed:number,gap:number,lead:number,headway:number) {
  const room=Math.max(0,gap-5);
  // Allow 0.8 s of response time at the closing speed before braking.
  const brake=2.8, response=brake*.8;
  const braking=Math.sqrt((lead+response)**2+2*brake*room)-response;
  return Math.min(braking,Math.max(0,lead+(room-speed*headway)*.48));
}

function playerAhead(v:Driver,p:DriverPosition,closing:boolean) {
  const margin=v.wide+1.18, end=p.link.length-p.s;
  if (p.link===v.link) {
    // Both lanes are accessible just before a merge. The player can steer
    // into the other stream while their station still belongs to this arm.
    if (closing && end<60) return Math.abs(p.x)<margin ? p.s-v.s : Infinity;
    if ((closing && end<192+Math.abs(p.speed)*4) || Math.abs(p.x-v.x)<margin ||
        Math.abs(p.x-v.lane*opening(p.link,p.s))<margin) return p.s-v.s;
  } else if (onward(v)===p.link.id) {
    if (p.link.prev.length===1 || Math.abs(p.x+offset(v.link,p.link))<margin)
      return v.link.length-v.s+p.s;
  } else if (end<60 && Math.abs(p.x)>lane && v.link.next[0]===p.link.next[0]) {
    const ahead=projectAt(p,v,v.link.length-end);
    if (Math.abs(ahead.x)<margin) return ahead.dz;
  }
  return Infinity;
}

export function decide(v:Driver,cars:Driver[],player:DriverPosition,limit:number) {
  if (v.change>changeTime && !clearToMove(v,cars,player,v.lane)) {
    v.lane=-v.lane;
    v.signal=v.change=0;
    v.hold=2;
  }
  const road=v.link, left=road.length-v.s;
  const headway=(v.kind===5 ? 1.47 : 1.07)+(v.id%9)*.047;
  const narrows=road.half(road.length)===lane;
  const closing=narrows && left<370;
  const merging=road.prev.length===2;
  let target=Math.min(v.cruise,limit), decel=3.5;
  let blocked=false;
  // Enter the taper in longitudinal order. Begin opening a gap while cars
  // still have separate lanes, before the deck starts to lose width.
  for (const w of cars) {
    if (w===v) continue;
    let dz=w.s-v.s, parallel=false;
    if (road===w.link) {
      if (dz<0 || dz>205 || (dz===0 && v.id<w.id)) continue;
      parallel=v.lane!==w.lane && !v.change && !w.change && Math.abs(w.x-v.x)>2.6;
      if (parallel && !closing) continue;
    } else {
      if (left>205 || w.link.id!==onward(v)) continue;
      dz=left+w.s;
      if (dz>205 || (w.link.prev.length===2 && !w.change &&
        w.lane!==side(w.link.prev,road.id))) continue;
    }
    const gap=dz-v.long-w.long;
    target=Math.min(target,follow(v.speed,gap,w.speed,headway));
    if (!parallel && v.speed>w.speed && gap<8+(v.speed*v.speed-w.speed*w.speed)/7) decel=7.5;
    if (gap<104 && w.speed<v.cruise-2.8) blocked=true;
  }
  const dz=playerAhead(v,player,closing);
  if (dz>0 && dz<220) {
    // While backing up the player is closing on the following driver.
    // Reserve their travel during our reaction and braking interval.
    const lead=Math.max(0,player.speed);
    const gap=dz-v.long-2.2+Math.min(0,player.speed)*(.8+v.speed/3.5);
    target=Math.min(target,follow(v.speed,gap,lead,headway));
    if (gap<8+(v.speed*v.speed-lead*lead)/7) decel=8;
    if (gap<130 && player.speed<v.cruise-3) blocked=true;
  }
  const settle=merging ? 105 : 200;
  if (!v.hold && !v.change && v.speed>=12 && v.kind!==5 &&
      v.s>settle && left>(narrows ? 540 : 290) &&
      (blocked || v.lane!==v.preferred) && clearToMove(v,cars,player,-v.lane)) {
    v.lane*=-1;
    v.signal=v.lane;
    v.change=changeTime+.61+(v.id%3)*.076;
    v.hold=10+(v.id%6);
  }
  v.acceleration=Math.max(-decel,Math.min(v.kind>=4 ? 1.25 : 1.9,(target-v.speed)*1.5));
  v.plan=.14+(v.id%7)*.012;
}
