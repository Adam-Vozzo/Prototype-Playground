import type { Drive, Motorist } from '../drive.ts';
import { models } from '../chassis.ts';
import { clamp, smooth } from '../route.ts';

// The traffic driver's frame is the road frame. Project both rectangles
// onto the two directions of each car, including a car across the lanes.
// Separating on the shallowest axis avoids magically aligning a T-bone.
export function trafficImpact(d:Drive,v:Motorist,dz:number,oppositeX?:number) {
  const {nose,half}=models[d.car];
  // While straddling an opening, solve in the other driver's frame.
  // Both axes reverse together, so the body-relative impulse is unchanged.
  const sign=oppositeX===undefined?1:-1;
  const dx=(oppositeX??d.x)-v.x;
  if(Math.abs(dz)>v.long+nose+half||Math.abs(dx)>v.wide+nose+half)return;
  const a=sign*Math.sin(d.yaw), b=sign*Math.cos(d.yaw);
  const sa=Math.abs(a),cb=Math.abs(b);
  let overlap=v.wide+half*cb+nose*sa-Math.abs(dx);
  if(overlap<=0)return;
  let nx=dx<0?-1:1,nz=0;
  const depth=v.long+nose*cb+half*sa-Math.abs(dz);
  if(depth<=0)return;
  if(depth<overlap){overlap=depth;nx=0;nz=dz<0?1:-1;}
  const side=dx*b-dz*a, tip=-dx*a-dz*b;
  const flank=half+v.wide*cb+v.long*sa-Math.abs(side);
  if(flank<=0)return;
  if(flank<overlap){overlap=flank;nx=side<0?-b:b;nz=side<0?-a:a;}
  const front=nose+v.wide*sa+v.long*cb-Math.abs(tip);
  if(front<=0)return;
  if(front<overlap){overlap=front;nx=tip<0?a:-a;nz=tip<0?-b:b;}

  // Proportional depenetration and inelastic momentum exchange. Tyres
  // resist side slip. A loaded truck is harder to displace than a kei car.
  const weight=[1.38,1.29,1.04][d.car];
  const share=weight/(weight+(v.kind===5?5.8:v.kind===4?2.05:v.kind===1?1.57:1.32));
  const sep=overlap+.002;
  const pushing=nx*nx>.01;
  const pushedX=clamp(v.x-nx*sep*share,-d.width+v.wide+.08,d.width-v.wide-.08);
  if(pushing){
    d.x=clamp(d.x+sign*(nx*sep+pushedX-v.x),d.leftLimit,d.rightLimit);
    v.x=pushedX;
  }
  d.s+=sign*nz*sep*(1-share);
  v.s-=nz*sep*share;
  const approach=sign*d.roadSpeed,across=sign*d.lateral;
  const closing=Math.max(0,(v.speed+(v.shove??0)-approach)*nz+((v.kick??0)-across)*nx);
  const impulse=closing*1.07;
  const normal=impulse*(1-share), transfer=impulse*share;
  const bodySide=nx*b+nz*a, end=-nx*a+nz*b;
  if(closing>0){
    const lateral=across+nx*normal;
    const along=approach+nz*normal;
    const gear=d.reverse?-1:1;
    // A square collision can stall both drivetrains. Residual momentum
    // moves the lighter vehicle for a short distance on locked tyres.
    const square=smooth((nz-.35)/.5);
    const crash=smooth(-approach)*smooth((closing-4)/8);
    // At walking pace a resting car absorbs a coasting nudge. Keep this
    // separate from a sustained push, where engine torque rolls both cars.
    const atRest=1-smooth((Math.abs(v.speed+(v.shove??0))-.02)/.25);
    const settle=atRest*(1-smooth((d.speed-1)/.52))*(1-smooth(d.gas/.1));
    const stall=square*Math.max(crash,settle);
    const forward=(along*b-lateral*a)*gear;
    const coasting=Math.max(0,forward);
    const deflected=clamp((lateral*b+along*a)*gear,-6,6);
    d.speed=(1-stall)*Math.min(Math.hypot(coasting,deflected),d.speed+4);
    d.deflect(Math.atan2(deflected,coasting));
    const transmitted=v.speed-transfer*nz;
    v.speed=(1-stall)*clamp(transmitted,0,Math.max(v.speed,v.cruise+12));
    v.shove=clamp((v.shove??0)+(1-settle*square)*Math.min(0,transmitted),-9,0);
    v.kick=clamp((v.kick??0)-nx*transfer,-7,7);
    v.brake=1;
    const arm=clamp((dz*b+dx*a)/nose,-1,1);
    d.yawRate=clamp(d.yawRate+bodySide*arm*normal*.092,-1.6,1.6);
    if(closing>5)d.recovery=Math.max(d.recovery,clamp((closing-7)/30)*.89);
  }
  return {closing, nose:end<-.55, side:Math.sign(bodySide)||Math.sign(side)||1};
}
