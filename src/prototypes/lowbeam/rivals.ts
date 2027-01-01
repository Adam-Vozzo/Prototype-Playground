import type { Drive } from './drive.ts';
import { roadGrip } from './handling.ts';
import { clamp, damp, LANE, mod, route, smooth, STEP } from './route.ts';

// Each rival drives the same six-speed Orca. These are driver's choices and
// build settings, not racing lines or finish times. Power, available charge,
// gear changes, grip and the gaps they find govern how far they actually get.
const drivers=[
  //   pull  lane  reaction  look  switch bias  revs  coast  draft
  {pull:8.35,rate:6.4,think:.16,look:1.36,move:2.6,side: 1,rpm:6850,lift:8,tow:1.0},
  {pull:8.89,rate:7.1,think:.13,look:1.53,move:1.8,side: 0,rpm:7130,lift:7,tow:1.6},
  {pull:9.34,rate:8.9,think:.10,look:1.25,move: .8,side:-1,rpm:7380,lift:6,tow:1.4},
  {pull:9.99,rate:7.8,think:.11,look:1.62,move:1.6,side: 1,rpm:7640,lift:5,tow:3.6},
  {pull:10.66,rate:8.6,think:.09,look:1.74,move:1.1,side:0,rpm:7910,lift:3,tow:2.4}
];
const ratios=[0,16.1,26.7,39.8,54.5,71.1,94.6];

// Brake for the tightest part of the approaching bend. Work backwards
// from the lateral limit using v² = u² + 2as. A second lap propagates the
// braking zone through the harbour seam. These tables are immutable across
// retries and replays. All powers and grip budgets are per unit of mass.
const paceTables=new Map<number,Float32Array>();
const cornerShare=[.54,.58,.632,.657,.682];
const traction=[4.3,4.64,4.96,5.28,5.65];
function safePace(d:Drive,grip:number){
  const id=d.id,count=route.frames.length;
  const key=id+10*Math.round(grip*100);
  let table=paceTables.get(key);
  if(!table){
    if(paceTables.size>=20)paceTables.clear();
    const peak=Math.round(grip*100)*.01;
    const corner=peak*cornerShare[id];
    const brake=peak*(.60+.029*id);
    table=new Float32Array(count);
    let square=95*95;
    for(let i=2*count-1;i>=0;i--){
      const f=route.frames[i%count];
      square=Math.min(square+2*STEP*(brake+9.81*f.f.y),corner/Math.max(.0001,Math.abs(f.curve)));
      if(i<count)table[i]=Math.sqrt(square);
    }
    paceTables.set(key,table);
  }
  const i=mod(d.rivalS,route.length)/STEP;
  const j=Math.floor(i);
  return table[j]+(table[(j+1)%count]-table[j])*(i-j);
}

function laneChoice(d:Drive,gap:number){
  const style=drivers[d.id];
  let top=-Infinity,choice=d.rivalLane;
  for(let lane=-1;lane<=1;lane++){
    const x=lane*LANE;
    const steer=Math.abs(x-d.rivalX);
    let cost=steer*.57+(lane===d.rivalLane?0:style.move);
    for(const v of d.vehicles){
      const dz=route.distance(v.s,d.rivalS);
      const closing=Math.max(0,d.rivalSpeed-v.speed);
      const reach=36+closing*style.look;
      if(dz< -9||dz>reach)continue;
      const arrival=clamp(dz/Math.max(1,closing),0,style.look+.3);
      const aim=v.x+clamp(v.lane*LANE-v.x,-arrival*1.48,arrival*1.48);
      const same=Math.abs(aim-x)<v.wide+1.27;
      // Keep a lane change in progress when the slower car has already
      // slipped behind us. A parallel lorry can still block the path across.
      if(dz> -v.long-2.7 && same)cost+=Math.pow(1-dz/reach,2)*106;
      if(dz<8+closing*(steer/style.rate)*.61&&(v.x-d.rivalX)*(v.x-x)<0)cost+=118;
      if(dz>0&&dz<15+closing*.6&&Math.abs(d.rivalX-v.x)<2.1&&!same)cost-=5;
    }
    const dx=Math.abs(x-d.x);
    if(gap>-17&&gap<12&&dx<2.55)cost+=58;
    if(Math.abs(gap)<10&&(d.x-d.rivalX)*(d.x-x)<0)cost+=110;
    // Get into the tow on an open straight, then pull out before contact.
    if(gap< -20&&gap> -51&&dx<1.8&&d.speed>d.rivalSpeed-3)cost-=style.tow*1.6;
    const score=-cost-Math.abs(lane-style.side)*.74;
    if(score>top){top=score;choice=lane;}
  }
  return choice;
}

// Return the length of a burst. A driver can only call for a burst when
// clear of the next bend and with charge from actual passes or drafting.
function pushLength(d:Drive,gap:number,curve:number){
  const s=d.rivalS,metersLeft=d.goal+d.start-s;
  if(d.rivalReserve<.14||d.rivalSpeed<24||curve>.0065||d.rivalFinish)return 0;
  switch(d.id){
    case 0: // Mako waits for the flat deck.
      return route.bridge(s)&&s<1975&&gap<12?1.75:0;
    case 1: // Tetsu winds it on through the tunnel exit.
      return (s>3290&&s<3850)||(gap< -34&&s>3900)?2.2:0;
    case 2: // Kei can snatch a short gap between vans.
      return (d.rivalReserve>.53||gap< -5)&&metersLeft>60?1.05:0;
    case 3: // Yuri follows a tow, then attacks down the side.
      return (gap<0&&gap> -30)||gap< -70||metersLeft<460?2.35:0;
    default: // Rei keeps charge in hand for the last straight.
      return metersLeft<870?3.6:d.rivalReserve>.66&&gap<16?1.8:0;
  }
}

export function runRival(d:Drive,dt:number){
  if(d.mode!=='duel')return;
  const style=drivers[d.id];
  d.rivalDelay-=dt;
  const gap=d.pair?d.rivalS-d.s:route.distance(d.rivalS,d.s);
  const bend=Math.max(Math.abs(route.frame(d.rivalS+28).curve),Math.abs(route.frame(d.rivalS+66).curve));
  if(d.rivalDelay<=0){
    d.rivalDelay=style.think;
    d.rivalLane=laneChoice(d,gap);
    if(d.rivalRest<=0){
      d.rivalBurst=d.pair?d.pair.follow&&!d.pair.handingBack&&gap< -8&&d.rivalReserve>.16?2:0:pushLength(d,gap,bend);
      if(d.rivalBurst)d.rivalRest=d.rivalBurst+(d.id===2?1.1:2.6);
    }
  }
  d.rivalBurst=Math.max(0,d.rivalBurst-dt);
  d.rivalRest=Math.max(0,d.rivalRest-dt);
  const drafting=gap< -5&&gap> -42&&Math.abs(d.rivalX-d.x)<2;
  const pull=drafting?style.tow:0;
  const on=d.rivalBurst>0&&d.rivalReserve>0&&!d.rivalFinish&&bend<.008;
  d.rivalReserve=clamp(d.rivalReserve+dt*(on?-.225:drafting?.075:0));
  d.rivalPush=damp(d.rivalPush,on?1:0,9,dt);
  // Protect a lead by lifting earlier for bends. Keep the throttle in
  // when chasing, without moving the car or changing its available power.
  const lead=smooth((gap-24)/99);
  const chase=smooth((-gap-3)/43);
  const grip=roadGrip(0,0,d.rivalWet);
  let target=d.challenge.pace+pull+Math.sin(d.rivalS/220)*2.4;
  target+=chase*(9.7-d.id*.84)-lead*style.lift+d.rivalPush*10;
  if(d.pair)target=d.pair.pace(d,target);
  target=Math.min(target,safePace(d,grip));
  if(d.rivalFinish)target=27;
  const move=clamp((d.rivalLane*LANE-d.rivalX)*4.1,-style.rate,style.rate);
  let x=d.rivalX+move*dt;
  if(Math.abs(gap)<4.6&&Math.abs(x-d.x)<1.83&&Math.abs(d.rivalX-d.x)>Math.abs(x-d.x))x=d.rivalX;
  let tailgated=false,headroom=Infinity;
  for(const v of d.vehicles){
    const dz=route.distance(v.s,d.rivalS);
    if(dz< -22||dz>55)continue;
    const extent=.88+v.wide,reach=v.long+2.19;
    if(Math.abs(dz)<reach+.4&&Math.abs(v.x-x)<extent+.06&&Math.abs(v.x-d.rivalX)>Math.abs(v.x-x))x=d.rivalX;
    const clearance=Math.abs(v.x-x)-extent;
    if(clearance>=.08){
      // Once per bumper crossing, even across the start/finish seam.
      if(dz>=-reach&&dz<-reach+(d.rivalSpeed-v.speed)*dt&&d.rivalSpeed>v.speed+4)
        d.rivalReserve=clamp(d.rivalReserve+(clearance<1.1?.22:.045));
      continue;
    }
    if(dz<0){
      // A yielding car must check its mirror. The staggered traffic planner
      // may be a few metres late when another car cuts back in at speed.
      if(dz> -reach-12)tailgated=true;
      if(dz> -reach-.04&&clearance<.02){
        v.s-=Math.max(0,dz+reach+.04);
        v.speed=Math.min(v.speed,d.rivalSpeed);
        v.brake=1;
      }
      continue;
    }
    headroom=Math.min(headroom,dz-reach);
    const closing=Math.max(0,d.rivalSpeed-v.speed);
    if(dz>0&&dz<reach+4+closing*.72)target=Math.min(target,Math.max(0,v.speed+(dz-reach-1)*1.16));
    if(dz>0&&dz<reach+.01+d.rivalSpeed*dt)d.rivalSpeed=Math.min(d.rivalSpeed,v.speed);
  }
  // If a slower vehicle is holding the door shut on the adjacent lane,
  // dropping behind it by a car length can free both lanes. No overtaking
  // through occupied space or changing the traffic seed on a retry.
  const boxed=!tailgated&&d.time>7&&d.rivalSpeed<34&&headroom<8&&!d.rivalFinish;
  if(boxed&&!d.rivalYield){
    d.rivalBlocked+=dt;
    if(d.rivalBlocked>1.2-d.id*.135){
      d.rivalYield=1.51;
      d.rivalBlocked=0;
    }
  }else d.rivalBlocked=0;
  if(d.rivalYield>0){
    d.rivalYield=Math.max(0,d.rivalYield-dt);
    if(!tailgated&&Math.abs(d.rivalLane*LANE-d.rivalX)<1.96&&headroom<17)
      target=Math.min(12,Math.max(8,target-11));
    else d.rivalYield=0;
  }
  d.rivalSteer=damp(d.rivalSteer,(x-d.rivalX)/(dt*style.rate),9,dt);
  d.rivalX=x;
  d.rivalBrake=target<d.rivalSpeed-.018?1:0;
  d.rivalShift=Math.max(0,d.rivalShift-dt);
  if(!d.rivalShift){
    const up=d.rivalSpeed>ratios[d.rivalGear]&&d.rivalGear<6;
    const down=d.rivalGear>1&&d.rivalSpeed<ratios[d.rivalGear-1]*.82;
    if(up||down){d.rivalGear+=up?1:-1;d.rivalShift=.13;}
  }
  d.rivalLoad=damp(d.rivalLoad,d.rivalShift>.05?0:clamp(.34+(target-d.rivalSpeed)*.26),20,dt);
  const rpm=Math.min(style.rpm+220,d.rivalSpeed*style.rpm/ratios[d.rivalGear]);
  d.rivalRevs=damp(d.rivalRevs,Math.max(940+(d.rivalSpeed<12?d.rivalLoad*1770:0),rpm),24,dt);
  const thrust=(style.pull+pull)/(1+.014*d.rivalSpeed);
  const drag=.26+d.rivalSpeed**2*.00059+Math.max(-.26,route.frame(d.rivalS).f.y*9.81);
  const torque=thrust*(d.rivalShift>.05?.24:1)+d.rivalPush*2.1;
  const accel=Math.min(torque,traction[d.id]*grip/9.39)-drag;
  d.rivalSpeed+=clamp(target-d.rivalSpeed,-grip*dt,dt*accel);
  d.rivalS+=d.rivalSpeed*dt;
  if(!d.rivalFinish&&d.rivalS>=d.start+d.goal){
    const over=d.rivalS-(d.start+d.goal);
    d.rivalFinish=d.time-Math.min(dt,over/Math.max(.01,d.rivalSpeed));
  }
}
