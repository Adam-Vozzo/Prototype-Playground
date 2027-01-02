import * as T from 'three';
import {hipY,kneeY,footY,eyeY} from './cut.ts';
import {abs,ease,lerp,max,min,PI,sat,sin,v,type Point} from './pattern.ts';
import {listeningHand} from './listen.ts';
import {poses} from './poses.ts';
import {lidTravel,type Rig,type Leg} from './rig.ts';

const down=v(0,-1),up=v(0,1);
const thighLength=hipY-kneeY,calfLength=kneeY-footY;
const span=thighLength+calfLength;
const clamp=(x:number,n:number)=>max(-n,min(n,x));
const beat=(t:number,start:number,crest:number,hold:number,end:number)=>
 ease(start,crest,t)*(1-ease(hold,end,t));

// Each ankle has a fixed position and toe direction. Solve the knee against
// its own pole so that weight can move without sliding or turning either foot.
function stance(r:Rig){
 const {support,id}=r.cut;
 // Half-stance, toe stagger and hip counter-rotation. Tetsu braces his
 // weight between the cars. Kei's free foot points down the ramp.
 const [loaded,free,back,front,open,rock,shift,tilt]=[
  [131,135,-13,48,.175,.053,16,.029],
  [178,214,-47,62,.32,.077,45,.049],
  [129,151,-61,164,.54,.21,67,.092],
  [153,144,-35,110,.41,.15,68,.098],
  [125,137,-24,35,.17,.055,31,.039]
 ][id];
 const hip=r.bones[r.hips];
 const feet=r.legs.map(leg=>{
  const on=leg.s===support;
  const yaw=leg.s*(on?open*.57:open);
  const anchor=v(leg.s*(on?loaded:free),footY,on?back:front);
  const axis=v(0,0,1).applyAxisAngle(up,yaw);
  return {leg,anchor,axis,yaw,base:v()};
 });
 const thigh=v(),calf=v(),ray=v(),pole=v();
 const upper=new T.Quaternion(),lower=new T.Quaternion(),turn=new T.Quaternion();
 function solve(leg:Leg,base:Point,anchor:Point,axis:Point,yaw:number){
  ray.copy(anchor).sub(base);
  const d=ray.length();
  ray.divideScalar(d);
  pole.copy(axis).addScaledVector(ray,-axis.dot(ray)).normalize();
  const mid=(thighLength**2-calfLength**2+d*d)/(2*d);
  const rise=Math.sqrt(max(0,thighLength**2-mid*mid));
  thigh.copy(ray).multiplyScalar(mid).addScaledVector(pole,rise);
  calf.copy(anchor).sub(base).sub(thigh);
  turn.setFromAxisAngle(up,yaw);
  upper.setFromUnitVectors(down,thigh.normalize()).multiply(turn);
  lower.setFromUnitVectors(down,calf.normalize()).multiply(turn);
  r.bones[leg.thigh].quaternion.copy(hip.quaternion).invert().multiply(upper);
  r.bones[leg.shin].quaternion.copy(upper).invert().multiply(lower);
  r.bones[leg.foot].quaternion.copy(lower).invert().multiply(turn);
 }
 return (sway:number,lean:number)=>{
  hip.rotation.set(.01,support*rock,support*(tilt+sway*.006),'YXZ');
  hip.position.set(support*(shift+sway*6),0,lean*7);
  let h=hipY;
  for(const {leg,anchor,base} of feet){
   base.copy(r.bones[leg.thigh].position).applyQuaternion(hip.quaternion).add(hip.position);
   const distance=(base.x-anchor.x)**2+(base.z-anchor.z)**2;
   h=min(h,footY-base.y+Math.sqrt((span-1.4)**2-distance));
  }
  hip.position.y=h-lean*4;
  for(const {leg,base,anchor,axis,yaw} of feet){
   base.y+=hip.position.y;
   solve(leg,base,anchor,axis,yaw);
  }
 };
}

export function motion(root:T.Group,mesh:T.SkinnedMesh,r:Rig){
 const c=r.cut,b=r.bones,stand=stance(r);
 const rain=c.id===1,carry=c.id===2,radio=c.id===3,race=c.id===4;
 const listen=radio?listeningHand(r):undefined;
 const keys=poses[c.id];
 const [speed,phase,rate,twistRest,incline,cock,scan]=[
  [1,0,3,.043,.018,-.045,.27],
  [.966,1.21,3,-.079,.043,.021,.21],
  [1.076,2.83,4,.129,.079,-.081,.36],
  [1.045,4.24,4,-.143,.013,.096,.29],
  [.968,5.57,2,.032,.028,-.021,.144]
 ][c.id];
 const euler=new T.Euler(),upper=new T.Quaternion(),lower=new T.Quaternion(),palm=new T.Quaternion();
 const identity=new T.Quaternion(),twist=new T.Quaternion(),here=v();
 const armAngle=(out:T.Quaternion,s:number,spread:number,forward:number,roll:number)=>{
  out.setFromEuler(euler.set(-forward,0,s*(spread-PI/2),'XYZ'));
  return out.multiply(twist.setFromEuler(euler.set(roll,0,0)));
 };
 const uv=mesh.geometry.getAttribute('uv') as T.BufferAttribute;
 uv.setUsage(T.DynamicDrawUsage);
 const eyeLine=b[r.blink].position.clone();
 const first=r.pupils[0]?.index??0;
 let gx=0,gy=0,lookX=0,lookY=0,interest=0;
 let last=0,action=0,age=9,waveAge=9,greet=0,offer=0,respect=0,busy=0;
 let fromWave=0,fromOffer=0,fromRespect=0,nod=0,attention=0;
 const natural=[.38,.31,.25,.16];
 const raised=[.1,.07,.095,.06];
 const curled=[1.26,1.35,1.39,1.33];
 const blend=(rest:number,w:number,o:number,g:number)=>rest*(1-busy)+w*greet+o*offer+g*respect;
 const poseJoint=(out:T.Quaternion,i:number,spread:number,swing:number,flick:number)=>{
  const base=keys.rest[i],wave=keys.greet[i],reach=keys.offer[i],finish=keys.respect[i];
  armAngle(out,-1,
   blend(base[0]+spread,wave[0]+flick,reach[0],finish[0]),
   blend(base[1]+swing,wave[1],reach[1],finish[1]),
   blend(base[2],wave[2],reach[2],finish[2]));
 };

 function update(dt:number,clock:number,eye:Point,focus:number,gesture:number){
  const delta=max(0,dt);
  const approach=1-Math.exp(-delta*10);
  const easeHand=1-Math.exp(-delta*19);
  if(gesture!==last&&gesture>=1&&gesture<=3){
   fromWave=greet;fromOffer=offer;fromRespect=respect;
   age=0;action=gesture;
   if(action===1)waveAge=0;
  }
  last=gesture;
  age+=delta*speed;
  waveAge+=delta*speed;
  interest=lerp(interest,sat(focus),approach);
  const wave=action===1?beat(age,.01,.39,.91,1.39):0;
  const reach=action===2?beat(age,.04,.42,.84,1.34):0;
  const good=action===3?beat(age,.03,.43,1.03,1.47):0;
  // Preserve the previous posture when the player selects a wager during
  // the greeting. The wrist moves directly into the new pose.
  const fade=1-ease(0,.37,age);
  greet=lerp(greet,wave+fromWave*fade,easeHand);
  offer=lerp(offer,reach+fromOffer*fade,easeHand);
  respect=lerp(respect,good+fromRespect*fade,easeHand);
  busy=greet+offer+respect;
  nod=lerp(nod,action===2?beat(age,.06,.27,.31,.55)-.21*beat(age,.43,.59,.61,.8)
   :action===3?beat(age,.24,.49,.55,.81):0,easeHand);
  const tempo=clock*2*PI/13.6+phase,breath=sin(tempo*rate);
  const sway=sin(tempo),beat2=sin(tempo*2),pulse=radio?sin(tempo*18):0;
  const lean=offer*(race?1:.75)+respect*.22;
  stand(sway,lean);

  here.copy(eye);
  root.worldToLocal(here).multiplyScalar(1000/c.scale);
  here.y-=eyeY-10;here.x-=c.support*35;
  const distance=Math.hypot(here.x,here.z);
  const angle=Math.atan2(here.x,here.z);
  const notice=(1-ease(2300,5700,distance))*(1-ease(1.26,2.05,abs(angle)));
  // A listener can keep focus as the player circles around behind them.
  // Let the eyes return toward the cars before atan2 crosses the rear axis.
  const target=max(interest*(1-ease(1.78,2.92,abs(angle))),notice*.84);
  const yaw=clamp(angle,1.26)*target;
  const pitch=clamp(Math.atan2(-here.y,max(100,distance)),.59)*target;
  lookX+=clamp((yaw-lookX)*approach,delta*4.65);
  lookY=lerp(lookY,pitch,approach);
  attention=lerp(attention,target,approach);
  const idle=1-max(attention,busy);
  const turn=twistRest+lookX*(radio?.34:.22)-.13*offer-.08*greet;
  const chest=b[r.chest];
  chest.quaternion.copy(b[r.hips].quaternion).invert().multiply(
   upper.setFromEuler(euler.set(incline-.014*breath+.12*lean,turn+.021*beat2,
    -c.support*(race?.018:.035)-.03*greet+.018*sway+.013*pulse,'YXZ')));
  const headYaw=(radio?.57:.73)*lookX-twistRest*.895+idle*scan*sin(tempo*2);
  const headPitch=lookY*.87+.026*breath+(race?.36:rain?.31:.25)*nod-.055*greet-.045*respect-.07*lean+
   idle*.026*pulse+.027-incline;
  b[r.neck].rotation.set(headPitch*.25,headYaw*.27,0,'YXZ');
  b[r.head].rotation.set(headPitch*.75,headYaw*.73,cock+.02*beat2+(rain?.04:.12)*greet-.09*respect,'YXZ');
  b[r.hair].rotation.set(.02*breath-.12*nod,-.03*beat2,-.04*greet);
  if(carry)b[r.tab].rotation.set(.009*breath-.032*lean,0,.014*sway+.017*busy);
  else b[r.tab].rotation.set(.03*breath-.13*lean,0,.047*sway+.055*busy);
  b[r.smile].position.y=-3+1.45*greet+2.2*respect+interest*.4;
  const blinkTime=(clock+phase*.595)%13.6;
  const blink=max(beat(blinkTime,2.87,2.94,2.96,3.07),beat(blinkTime,6.9,6.965,7,7.1),
   beat(blinkTime,11.71,11.78,11.79,11.89));
  b[r.blink].position.set(0,eyeLine.y-blink*lidTravel,eyeLine.z+1.48*blink);
  b[r.lowerLid].position.set(0,eyeLine.y+blink*lidTravel,eyeLine.z+1.48*blink);
  const dx=clamp((yaw-lookX)*11+lookX*.91+idle*sin(tempo*4)*1.73,3.65);
  const dy=clamp((lookY-pitch)*11-lookY*1.4+nod*.92+.21*breath,1.7);
  if(abs(dx-gx)+abs(dy-gy)>.052){
   gx=dx;gy=dy;
   r.gaze.set(gx,gy);
   if(r.pupils.length){
    for(const p of r.pupils)uv.setXY(p.index,p.u-gx/256,p.v-gy/256);
    uv.clearUpdateRanges();
    uv.addUpdateRange(first*2,(r.pupils.at(-1)!.index-first+1)*2);
    uv.needsUpdate=true;
   }
  }
  for(const a of r.arms){
   const {s}=a;
   const active=s===-1;
   const lift=active?.115*greet+.055*offer+.06*respect:0;
   b[a.shoulder].rotation.set(0,-s*.05*lift,s*lift);
   // The forearm angles are absolute within the shoulder. Converting to
   // local quaternions only after posing keeps the offered palm upright.
   if(active){
    // Carry the wave's phase into an interrupted movement. Resetting
    // it on a wager would snap the fingers back to the start of a wave.
    const flick=waveAge<1.55?sin((waveAge-.41)*(carry?18:rain?10:13))*greet:0;
    const clearLoop=c.id===0?.038*max(0,-lookX):0;
    poseJoint(upper,0,(c.id===0?.006:.014)*sway+clearLoop,race?0:.018*breath,0);
    poseJoint(lower,1,0,0,flick*.045);
    poseJoint(palm,2,0,0,flick*(rain?.13:.22));
   }else if(rain){
    armAngle(upper,s,.35+.015*beat2,-.23,.03);
    armAngle(lower,s,.027+.019*max(0,lookX),.36+.025*sway,.09);
    armAngle(palm,s,-.04,.24,.24);
   }else if(carry){
    armAngle(upper,s,.45,.566,.04);
    armAngle(lower,s,-1.18,2.29,-.94);
    armAngle(palm,s,-1.11,3.25,-1.51);
   }else if(listen){
    listen(upper,lower,palm);
   }else if(race){
    const free=sat(busy*1.44);
    const arc=sin(free*PI);
    armAngle(upper,s,.27+.109*arc+.071*free,lerp(.27,-.11,ease(.21,1,free)),0);
    armAngle(lower,s,lerp(-.86,-.02,ease(0,.92,free)),lerp(.64,.31,free)+.14*arc,.22);
    armAngle(palm,s,lerp(-1.08,-.04,ease(0,.93,free)),lerp(.29,.24,free),lerp(1.06,.11,free));
   }else{
    // The hem moves with the hips while the watch follows the ribs.
    const release=.035*max(0,-lookX)+.071*busy;
    armAngle(upper,s,.27+.009*beat2+release,-.081+.017*sway,.02);
    armAngle(lower,s,.02,.388,.072);
    armAngle(palm,s,.046,.208,.158);
   }
   b[a.arm].quaternion.copy(upper);
   b[a.elbow].quaternion.copy(upper).invert().multiply(lower);
   b[a.bend].quaternion.slerpQuaternions(identity,b[a.elbow].quaternion,.5);
   b[a.wrist].quaternion.copy(lower).invert().multiply(palm);
   for(let i=0;i<4;i++){
    const [base,mid,end]=a.digits[i];
    const relax=natural[i]+.026*sin(tempo*3+i);
    const victory=radio&&i>1;
    const wave=carry&&i<2?curled[i]*.83:raised[i];
    const fist=rain?curled[i]*.9:.14+.02*(3-i);
    const bend=active?blend(relax*(race?.67:rain?1.47:1),wave,fist,victory?raised[i]:curled[i]):
     carry?.39-.022*i:radio?.17-.027*i:rain?relax:relax*.56;
    const fan=(i-1.5)*(active?.062*greet+(victory?.116:-.049)*respect:radio?.012:-.01);
    b[base].rotation.set(0,-s*fan,-s*bend);
    b[mid].rotation.z=-s*bend*1.18;
    b[end].rotation.z=-s*bend*.72;
   }
   const [thumb,tip]=a.digits[4];
   const raisedThumb=carry||radio?.06:.76;
   b[thumb].rotation.set(active?.17+.12*respect:.055,s*(active?.12-.28*greet-raisedThumb*respect:carry?.39:.03),-s*.09);
   b[tip].rotation.y=s*(active?.14-.12*respect:.09);
  }
 }
 return update;
}
