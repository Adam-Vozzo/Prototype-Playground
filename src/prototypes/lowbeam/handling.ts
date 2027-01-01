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
const layouts=[
  {front:.547,height:.50,inertia:1.37,frontRate:13.6,rearRate:23.5},
  {front:.434,height:.44,inertia:1.19,frontRate:14.3,rearRate:22.3},
  {front:.643,height:.47,inertia:1.13,frontRate:14.4,rearRate:23.9},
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
function steer(d:Drive,input:Control,dt:number){
  const key=clamp(input.steer,-1,1);
  const reverse=d.steer*key<0;
  const release=Math.abs(key)<Math.abs(d.steer);
  const response=clamp(input.response??1,.5,1.6);
  const turn=spec['wheel.rate']*response*(.62+.76*Math.sqrt(Math.abs(d.steer)));
  const speed=reverse?spec['wheel.return']*1.36:release?spec['wheel.return']:turn;
  d.steer+=clamp(key-d.steer,-speed*dt,speed*dt);
  return Math.atan(rackLock(d.steer*.33,d.speed));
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
  const axle=runningGear[car].body,base=axle.rearZ-axle.frontZ;
  const b=base*layout.front,a=base-b;
  const [power,tyres,cool]=d.profile.upgrades;
  const speed=d.speed,angle=steer(d,input,dt);
  const wet=input.wet??.79;
  const peak=roadGrip(car,tyres,wet),mu=peak/gravity;
  const frame=road.frame(d.s);
  const frontDrive=car===2;
  const direction=speed>.01?Math.asin(clamp(d.lateral/speed,-.94,.94)):-d.yaw;
  const slip=direction+d.yaw;
  const sinSlip=Math.sin(slip),cosSlip=Math.cos(slip);
  const u=Math.max(3.8,speed*cosSlip),v=speed*sinSlip;
  const n=clamp(layout.front-d.acceleration*layout.height/(base*gravity),.23,.83);
  const capF=n*peak,capR=(1-n)*peak;
  const alphaF=angle-Math.atan2(v+a*d.yawRate,u);
  const alphaR=-Math.atan2(v-b*d.yawRate,u);
  const stiffness=spec['tyre.stiffness'];
  // The outside front tyre takes the larger share of lateral weight
  // transfer. Give the front axle a progressive push at the limit.
  const front=.95*corner(alphaF,layout.frontRate*stiffness,mu*.95);
  const rear=corner(alphaR,layout.rearRate*stiffness,mu);

  const hand=input.hand&&speed>1;
  d.handbrake=damp(d.handbrake,hand?1:0,hand?18:8,dt);
  const lock=d.handbrake;
  const rearGrip=1-.84*lock;
  const atSpeed=frontDrive?clamp((speed-23)/40):0;
  const pull=body.drive*(1-.172*atSpeed);
  const motor=(spec['engine.pull']*pull+.65*power)/(1+.014*speed+.00005*speed*speed);
  const throttle=d.gas*(1-d.brake);
  const revs=clamp((d.revs-930)/(body.redline-930));
  const coast=(1-d.gas)*(.24+revs*.83)*clamp(speed/6);
  // Damaged cars lose engine output. The steering, brakes and tyre
  // direction still belong to the driver all the way back to the pumps.
  const health=d.freeway?1-.32*d.damage:1;
  const basePull=throttle*motor*(d.hot?.65:1)*health+d.launch*2.2;
  // Only charge the accumulator for torque the driven wheels can put down.
  // At the traction limit extra boost would do nothing. A shift interrupts
  // torque transfer and braking vents any remaining boost pressure.
  const enabled=input.boost&&d.fuel>0&&d.charge>0&&d.gas>.4&&speed>9&&speed<body.limit&&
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
  const engine=(basePull+pressure*extra)*(d.shift>.07?.22:1)-coast;
  const braking=spec['engine.brake']*d.brake*body.brake;
  const bias=clamp(n+.024,.52,.89);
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
  const lowSlip=Math.atan(b*Math.tan(angle)/base);
  const lowYaw=speed*Math.sin(lowSlip)/b;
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
  const moment=(frontY*a-sideR*b)/(layout.inertia*layout.inertia)-stabilize-scrub;
  const dynamicYaw=clamp(d.yawRate+moment*dt,-1.7,1.7);
  const yaw=lowYaw+(dynamicYaw-lowYaw)*dynamics;
  const turn=(d.yawRate+yaw)*.5*dt;
  const heading=-d.yaw+turn;
  const drift=direction+dt*lateral/Math.max(speed,3.8)-heading;
  const low=lowSlip*clamp(speed/1.8);
  const beta=low+(drift-low)*dynamics;
  d.yawRate=yaw;

  const drag=.26+body.drag*speed*speed+gravity*frame.f.y;
  const change=axial-drag-.58*Math.abs(stabilize)-.37*Math.abs(scrub);
  d.speed=clamp(speed+change*dt,0,body.limit);
  d.acceleration=damp(d.acceleration,axial,10,dt);
  const travel=(speed+d.speed)*.5*dt;
  const course=clamp(heading+beta,-1.17,1.17);
  const middle=(direction+course)*.5;
  const scale=1/Math.max(.75,1-frame.curve*d.x);
  const ds=travel*Math.cos(middle)*scale;
  road.tangent(d.s,entry);road.tangent(d.s+ds,exit);
  const roadTurn=Math.atan2(entry.x*exit.z-entry.z*exit.x,entry.z*exit.z+entry.x*exit.x);
  d.x+=travel*Math.sin(middle-.5*roadTurn);
  d.s+=ds;
  d.lateral=d.speed*Math.sin(course-roadTurn);
  d.yaw=clamp(roadTurn-heading,-.97,.97);
  if(Math.abs(d.yaw)===.97&&d.yaw*d.yawRate<0)d.yawRate=0;

  const cornerLoad=lowYaw*speed+(lateral-lowYaw*speed)*dynamics;
  d.roll=damp(d.roll,clamp(cornerLoad*.0036,-.052,.052),8,dt);
  d.pitch=damp(d.pitch,clamp((d.speed-speed)/dt*.00245,-.036,.02),10,dt);
  const noise=clamp(speed/8)*dynamics;
  const slipping=clamp((Math.max(Math.abs(alphaF),Math.abs(alphaR))-.058)*8);
  d.slide=damp(d.slide,noise*Math.max(lock,slipping),11,dt);
  d.grip=1-clamp(Math.max(lock,smooth((Math.max(Math.abs(front),Math.abs(rear))-.63)/.37)))*noise;
  d.angles.rearRolling=1-smooth((lock-.18)/.74);
  d.angles.step(car,dt,d.speed,d.steer*.33);
  const service=Math.min(braking,Math.max(0,-driveF)+Math.max(0,-driveR));
  d.rotors.step(car,dt,travel/dt,service,lock,wet);
  return ds;
}
