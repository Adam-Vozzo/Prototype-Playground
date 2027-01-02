import {Vector3} from 'three';
import type {Control,Drive} from './drive.ts';
import {clamp,damp} from './route.ts';
import {runningGear} from './cars/wheel-angles.ts';
import {steer,roadGrip} from './handling.ts';

const entry=new Vector3(),exit=new Vector3();
// A short dwell separates braking from changing direction. A tap, opposing
// pedals or the handbrake never changes the selected gear. Do not use the
// brake's smoothed value to select R after the driver has let go.
export function direction(d:Drive,input:Control,dt:number){
  const change=d.reverse?input.gas>.2&&input.brake<.1:input.brake>.28&&input.gas<.1;
  const ready=!input.hand&&change&&d.speed<.09&&d.recovery<=0&&d.fuel>0;
  d.selector=ready?d.selector+dt:0;
  if(d.selector<(d.reverse?.17:.39))return;
  d.reverse=!d.reverse;
  d.speed=d.lateral=d.yawRate=d.acceleration=d.gas=d.brake=d.push=0;
  d.gear=1;d.shift=.13;d.launch=0;
  d.frontSlip=d.rearSlip=d.selector=d.tyreDrift=0;
  d.onCue('shift',.48,0);
}

// At parking speeds use the instantaneous centre of the rolling rear axle.
// Negative travel reverses both the turn and the four signed wheel speeds.
// Keep d.speed a magnitude for the engine, cooling, brakes and speedometer.
export function backUp(d:Drive,input:Control,dt:number){
  const road=d.road,frame=road.frame(d.s),body=runningGear[d.car].body;
  const speed=d.speed,wet=input.wet??.79,lock=Math.tan(steer(d,input,dt));
  const base=body.rearZ-body.frontZ,limp=d.freeway&&d.damage>=1;
  const limit=limp?3.1:[11.8,12.6,10.3][d.car];
  d.handbrake=damp(d.handbrake,input.hand?1:0,input.hand?22:12,dt);
  const holding=Math.max(d.brake,d.handbrake);
  const service=roadGrip(d.car,d.profile.upgrades[1],wet)*holding;
  const drive=d.gas*(1-holding)*(limp?1.14:3.64)*(1-clamp(d.shift*8));
  const resistance=.26+speed*.064+(1-d.gas)*.84;
  const change=drive+9.81*frame.f.y*(d.freeway?Math.cos(d.yaw):1)-resistance-service;
  d.speed=clamp(speed+dt*change,0,limit);
  const travel=-(speed+d.speed)*dt*.5;
  const beta=Math.atan(body.rearZ*lock/base);
  const turn=travel*Math.cos(beta)*lock/base;
  const heading=-d.yaw+turn;
  const mid=heading-turn*.5+beta;
  let ds=travel*Math.cos(mid)/Math.max(.75,1-frame.curve*d.x);
  if(d.mode!=='cruise'&&d.s+ds<=d.start){
    ds=Math.min(0,d.start-d.s);
    d.speed=0;
  }
  road.tangent(d.s,entry);road.tangent(d.s+ds,exit);
  const bend=Math.atan2(entry.x*exit.z-entry.z*exit.x,entry.z*exit.z+entry.x*exit.x);
  if(ds){
    d.x+=travel*Math.sin(mid-.5*bend);
    d.s+=ds;
    d.yaw=d.freeway?bend-heading:clamp(bend-heading,-.97,.97);
  }
  d.yawRate=d.speed?-d.speed*Math.cos(beta)*lock/base:0;
  d.tyreDrift=d.speed?beta:0;
  d.lateral=-d.speed*Math.sin(beta-d.yaw);
  d.acceleration=damp(d.acceleration,(speed-d.speed)/dt,12,dt);
  d.rollRate=d.pitchRate=0;
  d.roll=damp(d.roll,-d.speed*d.yawRate*.0045,9,dt);
  d.pitch=damp(d.pitch,clamp(.003*d.acceleration,-.027,.032),9,dt);
  d.slide=d.push=0;d.grip=1;
  d.heat=Math.max(0,d.heat-dt*.115);
  d.angles.rearRolling=1-d.handbrake;
  if(d.freeway)d.angles.advance(travel*Math.cos(beta)/body.tyreRadius,lock,base,runningGear[d.car].halfTrack);
  else if(ds)d.angles.step(d.car,dt,travel/dt,d.rack);
  d.rotors.step(d.car,dt,-travel/dt,service,d.handbrake,wet);
  return ds;
}
