import { Vector3 } from 'three';
import { models, type Car } from './chassis.ts';
import { runningGear, rackLock } from './cars/wheel-angles.ts';
import type { Control, Drive } from './drive.ts';
import { clamp, damp, smooth } from './route.ts';
import { spec } from './settings.ts';

// Axle loads and tyre forces are divided by vehicle mass. Distances in
// metres, speed in m/s, angles in radians. Positive steering turns right.
// yaw is the Three.js rotation relative to the road, positive to the left.
// Each chassis has its own static balance, centre of gravity and yaw inertia.
// rollShare splits lateral load transfer between the axles. The roll and
// pitch compliances are radians per m/s². Spring frequency is radians/s.
const layouts=[
  {front:.547,height:.50,inertia:1.41,frontRate:13.6,rearRate:23.5,
    rollShare:.596,roll:.0049,pitch:.0030,frequency:10.6,overrun:.51},
  {front:.434,height:.44,inertia:1.20,frontRate:14.3,rearRate:22.3,
    rollShare:.499,roll:.0039,pitch:.0024,frequency:12.8,overrun:.57},
  {front:.643,height:.47,inertia:1.14,frontRate:14.4,rearRate:23.9,
    rollShare:.677,roll:.0055,pitch:.0033,frequency:11.3,overrun:.65},
] as const;
const gravity=9.81;
const entry=new Vector3(),exit=new Vector3();

export function roadGrip(car:Car,tyres:number,wet:number){
  const water=clamp(wet);
  return spec['tyre.peak']*models[car].grip*(1+.061*tyres)*
    (1-spec['tyre.wet']*(.55*water+.45*water*water));
}

// An unloaded front wheel still turns while parked. A short key tap uses
// only the precise inner part of the rack, and opposite lock comes quickly.
// The rack always returns towards zero, never towards the road tangent.
export function steer(d:Drive,input:Control,dt:number){
  const key=clamp(input.steer,-1,1);
  const error=key-d.steer;
  const opposite=d.steer*key<0;
  const release=Math.abs(key)<Math.abs(d.steer);
  const response=clamp(input.response??1,.5,1.6);
  const fast=smooth((d.speed-18)/46);
  const turn=spec['wheel.rate']*response*(.67-.134*fast+(.68+.055*fast)*Math.sqrt(Math.abs(d.steer)));
  const rate=opposite?spec['wheel.return']*1.28:release?spec['wheel.return']:turn;
  // A short input first takes up rack inertia. Countersteering and letting
  // go both brake the moving wheel. Slow down before reaching its stop.
  const authority=(opposite?246:release?315+96*fast:93-17*fast)*response;
  const demand=Math.sign(error)*Math.min(rate,Math.sqrt(2*authority*Math.abs(error)));
  d.steerVelocity+=clamp(demand-d.steerVelocity,-authority*dt,authority*dt);
  const change=d.steerVelocity*dt;
  if(error===0||change*Math.sign(error)>=Math.abs(error)){
    d.steer=key;
    d.steerVelocity=0;
  }else{
    d.steer=clamp(d.steer+change,-1,1);
    if(Math.abs(d.steer)===1)d.steerVelocity=0;
  }
  return Math.atan(rackLock(d.rack,d.speed));
}

// Peak force grows a little less than proportionally with normal load.
// Sum the inner and outer wheel budgets on each axle. load is a fraction
// of the car's weight, transfer the difference between left and right.
function capacity(peak:number,load:number,rest:number,transfer:number){
  const split=Math.min(load,Math.abs(transfer))/rest;
  const ratio=load/rest;
  return peak*rest*.5*((ratio+split)**.91+Math.max(0,ratio-split)**.91);
}

// Rounded peak with a gentle fall in force after breakaway. Stiffness is
// measured per unit of normal load. Slip of zero produces exactly zero force.
function corner(slip:number,stiffness:number,mu:number){
  const q=Math.abs(slip)*stiffness/(2*mu);
  return Math.sign(slip)*(q<1?q*(2-q):1-.17*smooth((q-1)*.86));
}

// Give ABS and traction control part of the available tyre force to steer
// with. A locked rear axle loses most of this reserve. Whichever demand
// comes first, the sum of forward and lateral forces stays inside the circle.
function forward(want:number,capacity:number,bend:number,reserve:number){
  const room=capacity*Math.sqrt(Math.max(0,1-(bend*reserve)**2));
  return clamp(want,-room,room);
}
function sideways(want:number,capacity:number,pull:number){
  const room=Math.sqrt(Math.max(0,capacity*capacity-pull*pull));
  return clamp(want*capacity,-room,room);
}

// Integrate a two-axle (single-track) car. The road is a coordinate frame,
// never an input to the steering or tyre forces. Turning the road underneath
// a freely coasting car therefore cannot turn the car in world space.
export function advance(d:Drive,input:Control,dt:number){
  const {car,road}=d,body=models[car],layout=layouts[car];
  const {body:axle,halfTrack}=runningGear[car],base=axle.rearZ-axle.frontZ;
  const b=base*layout.front,a=base-b;
  const [power,tyres,cool]=d.profile.upgrades;
  const speed=d.speed,angle=steer(d,input,dt);
  const wet=input.wet??.79;
  const peak=roadGrip(car,tyres,wet);
  const frame=road.frame(d.s);
  const frontDrive=car===2;
  const direction=d.freeway?d.tyreDrift-d.yaw:speed>.01?Math.asin(clamp(d.lateral/speed,-.94,.94)):-d.yaw;
  const slip=direction+d.yaw;
  const sinSlip=Math.sin(slip),cosSlip=Math.cos(slip);
  const u=Math.max(3.8,speed*cosSlip),v=speed*sinSlip;
  const n=clamp(layout.front-d.acceleration*layout.height/(base*gravity),.23,.83);
  const transfer=d.roll/layout.roll*layout.height/gravity;
  const capF=capacity(peak,n,layout.front,transfer*layout.rollShare/halfTrack[0]);
  const capR=capacity(peak,1-n,1-layout.front,transfer*(1-layout.rollShare)/halfTrack[1]);
  const alphaF=angle-Math.atan2(v+a*d.yawRate,u);
  const alphaR=-Math.atan2(v-b*d.yawRate,u);
  // Rubber deflects over a short rolling distance. A patch takes longer to
  // settle at low speed. Fade the forces out entirely as the wheels stop.
  const rolling=smooth(speed/4);
  d.frontSlip=damp(d.frontSlip,alphaF*rolling,u/.36,dt);
  d.rearSlip=damp(d.rearSlip,alphaR*rolling,u/.42,dt);
  const stiffness=spec['tyre.stiffness'];
  const front=.95*corner(d.frontSlip,layout.frontRate*stiffness,capF/(gravity*n)*.95);
  const rear=corner(d.rearSlip,layout.rearRate*stiffness,capR/(gravity*(1-n)));

  // Model rolling lock and a static parking hold separately. A rear tyre
  // at rest can oppose gravity without generating slip or brake heat.
  const hand=input.hand&&speed>1;
  d.handbrake=damp(d.handbrake,hand?1:0,hand?18:8,dt);
  const lock=d.handbrake;
  const rearGrip=1-.84*lock;
  const atSpeed=frontDrive?clamp((speed-23)/40):0;
  const pull=body.drive*(1-.172*atSpeed);
  // Lower gears multiply the torque at the wheels. Each ratio is scaled
  // around its own torque peak so a shift and the redline have distinct
  // effects even with the throttle held flat.
  const gearSpeed=body.gears[d.gear]*.78;
  const ratio=1/(1+.014*gearSpeed+.00005*gearSpeed*gearSpeed);
  const revs=clamp((d.revs-930)/(body.redline-930));
  const torque=.86+.16*smooth((revs-.17)/.44)-.102*smooth((revs-.72)/.28);
  const motor=(spec['engine.pull']*pull+.65*power)*ratio*torque;
  const throttle=d.gas*(1-d.brake);
  const clutch=.22+.78*smooth((.093-d.shift)/.076);
  const coast=(1-d.gas)*(.12+revs*layout.overrun)*clamp(speed/6)*clutch;
  const limp=!!d.freeway&&d.damage>=1;
  const health=limp?.26:d.freeway?1-.32*d.damage:1;
  const basePull=throttle*motor*(d.hot?.65:1)*health+(limp?0:d.launch*2.2);
  // Only charge the accumulator for torque the driven wheels can put down.
  // At the traction limit extra boost would do nothing. A shift interrupts
  // torque transfer and braking vents any remaining boost pressure.
  const enabled=!limp&&input.boost&&d.fuel>0&&d.charge>0&&d.gas>.4&&speed>9&&speed<body.limit&&
    !d.hot&&input.brake<.05&&d.brake<.06&&!input.hand&&lock<.04&&d.shift<=.07;
  const available=frontDrive?forward(capF,capF,front,.71):forward(capR,capR,rear,.93*rearGrip);
  const extra=spec['engine.boost']*throttle*health;
  const drain=.24-.018*cool;
  const room=enabled?clamp((available-basePull+coast)/extra):0;
  const pressure=Math.min(room,damp(d.push,1,9,dt),d.charge/Math.max(1e-9,dt*drain));
  if(d.push<.08&&pressure>=.08)d.onCue('boost',.78,0);
  d.push=pressure;
  d.charge=clamp(d.charge+dt*(pressure>0?-pressure*drain:.08*d.inDraft));
  d.heat=clamp(d.heat+dt*(pressure*spec['engine.heat']*.01-(.069+.071*(1-d.gas)+cool*.017)));
  const engine=(basePull+pressure*extra)*clutch-coast;
  const braking=spec['engine.brake']*d.brake*body.brake;
  const bias=clamp(layout.front+.078+.77*(n-layout.front),.52,.89);
  const demandF=(frontDrive?engine:0)-braking*bias;
  const demandR=(frontDrive?0:engine)*(1-lock)-braking*(1-bias)-lock*capR;
  const driveF=forward(demandF,capF,front,demandF<0?.43:.71);
  const driveR=forward(demandR,capR,rear,(demandR<0?.96:.93)*rearGrip);
  const sideF=sideways(front,capF,driveF);
  const sideR=sideways(rear*rearGrip,capR,driveR);
  const sa=Math.sin(angle),ca=Math.cos(angle);
  const frontY=sideF*ca+driveF*sa;
  const forceX=driveF*ca-sideF*sa+driveR;
  const forceY=frontY+sideR;
  const axial=cosSlip*forceX+sinSlip*forceY;
  const lateral=cosSlip*forceY-sinSlip*forceX;

  // Near zero, slip angles become ill-conditioned. Blend to rolling
  // geometry below walking/jogging speed. Turning at rest adds no yaw.
  const dynamics=smooth((speed-3.8)/3.6);
  // At a crawl the rear tyres roll along the car's heading. The position
  // we move is the model origin, not the chassis centre of mass.
  const rearAxle=d.freeway?axle.rearZ:b;
  const lowSlip=Math.atan(rearAxle*Math.tan(angle)/base);
  // Differential braking opposes excess rotation once the rear starts to
  // slide. The reference comes exclusively from road-wheel angle and speed.
  // Pulling the handbrake deliberately overrides this intervention.
  const targetRate=clamp(speed*angle/(base+.0028*speed*speed),-peak/u,peak/u);
  const overshoot=d.yawRate-targetRate;
  const loose=smooth((Math.abs(slip)-.022)/.066);
  const brakeControl=d.brake*smooth((speed-6)/13);
  const stabilize=(1-lock)*Math.max(loose,brakeControl*.74)*clamp(overshoot*6.7-slip*5,-2.75,2.75);
  // Large slip angles dissipate spin, including during a sustained rear
  // lock. Use the velocity vector, so this cannot steer us around a bend.
  const spin=smooth((Math.abs(slip)-.24)/.37);
  const scrub=spin*clamp(6.5*d.yawRate-8.5*slip,-12,12);
  const drag=.26+body.drag*speed*speed+gravity*frame.f.y*(d.freeway?Math.cos(direction):1);
  const change=axial-drag-.58*Math.abs(stabilize)-.37*Math.abs(scrub);
  const parking=input.hand&&speed<=1&&input.gas<.1;
  const hold=parking?Math.min(change,-Math.max(1.8,.8*capR)):change;
  d.speed=clamp(speed+hold*dt,0,body.limit);
  // Integrate the same two endpoint speeds for yaw and for wheel travel.
  const lowYaw=(d.freeway?d.speed:speed)*Math.sin(lowSlip)/rearAxle;
  const moment=(frontY*a-sideR*b)/(layout.inertia*layout.inertia)-stabilize-scrub;
  const dynamicYaw=clamp(d.yawRate+moment*dt,-1.7,1.7);
  const yaw=lowYaw+(dynamicYaw-lowYaw)*dynamics;
  const turn=(d.yawRate+yaw)*.5*dt;
  const heading=-d.yaw+turn;
  const drift=direction+dt*lateral/Math.max(speed,3.8)-heading;
  const low=d.freeway?lowSlip:lowSlip*clamp(speed/1.8);
  const beta=low+(drift-low)*dynamics;
  d.yawRate=yaw;

  // Only ground forces transfer load through the tyre contact patches.
  // Gravity and aerodynamic drag act at the centre of the body. The
  // holding brake on a stationary car cannot keep compressing the nose.
  const supported=d.speed>0?axial:0;
  d.acceleration=damp(d.acceleration,supported,layout.frequency,dt);
  const travel=(speed+d.speed)*.5*dt;
  if(d.freeway)d.tyreDrift=d.speed?clamp(beta,-1.42,1.42):0;
  const course=d.freeway?heading+d.tyreDrift:clamp(heading+beta,-1.17,1.17);
  const middle=(direction+course)*.5;
  const scale=1/Math.max(.75,1-frame.curve*d.x);
  const ds=travel*Math.cos(middle)*scale;
  road.tangent(d.s,entry);road.tangent(d.s+ds,exit);
  const roadTurn=Math.atan2(entry.x*exit.z-entry.z*exit.x,entry.z*exit.z+entry.x*exit.x);
  d.x+=travel*Math.sin(middle-.5*roadTurn);
  d.s+=ds;
  d.lateral=d.speed*Math.sin(course-roadTurn);
  d.yaw=d.freeway?roadTurn-heading:clamp(roadTurn-heading,-.97,.97);
  if(!d.freeway&&Math.abs(d.yaw)===.97&&d.yaw*d.yawRate<0)d.yawRate=0;

  const cornerLoad=lowYaw*speed+(lateral-lowYaw*speed)*dynamics;
  // Damped suspension stores angular momentum through a shift or a quick
  // steering reversal. Limit travel so a wall impact cannot launch the body.
  const rollTarget=clamp(cornerLoad*layout.roll,-.055,.055);
  const pitchTarget=clamp(supported*layout.pitch,-.041,.027);
  const w=layout.frequency,p=w*1.16;
  d.rollRate+=dt*w*(w*(rollTarget-d.roll)-1.57*d.rollRate);
  d.pitchRate+=dt*p*(p*(pitchTarget-d.pitch)-1.51*d.pitchRate);
  d.roll=clamp(d.roll+dt*d.rollRate,-.061,.061);
  d.pitch=clamp(d.pitch+dt*d.pitchRate,-.045,.032);
  const noise=clamp(speed/8)*dynamics;
  const slipping=clamp((Math.max(Math.abs(d.frontSlip),Math.abs(d.rearSlip))-.058)*8);
  d.slide=damp(d.slide,noise*Math.max(lock,slipping),11,dt);
  d.grip=1-clamp(Math.max(lock,smooth((Math.max(Math.abs(front),Math.abs(rear))-.63)/.37)))*noise;
  d.angles.rearRolling=1-smooth((lock-.18)/.74);
  // WheelAngles takes the arc of the middle of the rear axle. At full
  // lock this is shorter than the arc travelled by the body origin.
  if(d.freeway)d.angles.advance(travel*Math.cos(d.tyreDrift)/axle.tyreRadius,Math.tan(angle),base,halfTrack);
  else d.angles.step(car,dt,d.speed,d.rack);
  const service=Math.min(braking,Math.max(0,-driveF)+Math.max(0,-driveR));
  d.rotors.step(car,dt,travel/dt,service,lock,wet);
  return ds;
}
