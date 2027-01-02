import * as T from 'three';
import { viewDelay } from './presentation.ts';
import { pumpLens } from './freeway/pump-view.ts';
import type { PhotoCamera } from './photo-camera.ts';
import { createDrinks } from './on-foot/drinks.ts';
import type { Walker } from './on-foot/path.ts';
import { guest } from './meet/layout.ts';
import type { CourtState } from './meet/index.ts';
import type { Lens } from './optics.ts';
import { spec } from './settings.ts';
import { visibility } from './sight.ts';
import { clamp, damp, route, smooth } from './route.ts';
import { createTransmitters } from './transmitter.ts';
import { createRoad, pavementTexture } from './road.ts';
import { createHarbour } from './harbour/index.ts';
import { createFleet, type FleetCar } from './fleet/index.ts';
import { createCockpit } from './cockpit/index.ts';
import { createViaduct, lampLevel } from './viaduct.ts';
import type { Lap } from './tape.ts';
import { createGhost } from './ghost.ts';
import { createWeather } from './weather/index.ts';
import { createLightRig } from './lights.ts';
import { createFilm } from './film.ts';
import { createRival, rivalHead } from './cars/rival.ts';
import { HEAD } from './cars/front.ts';
import { IBIS_HEAD } from './cars/ibis-spec.ts';
import { TOBI_HEAD } from './cars/tobi-spec.ts';
import {models} from './chassis.ts';
import {ChaseArm} from './chase.ts';
import {seatView} from './mount.ts';
import { collection } from './cars/collection.ts';
import { travelScale } from './cars/index.ts';
import type { Drive, Profile } from './drive.ts';

import type { Options } from './preferences.ts';
export { defaults, type Options } from './preferences.ts';

const lenses=[HEAD,IBIS_HEAD,TOBI_HEAD];
export function createWorld(canvas:HTMLCanvasElement,profile:Profile,opt:Options) {
 // One-time startup measurements. Keep them out of the per-frame path.
 const setup:Record<string,number>={};
 let before=performance.now();
 const lap=(key:string)=>{const t=performance.now();setup[key]=Math.round(t-before);before=t;};
 const renderer=new T.WebGLRenderer({canvas,alpha:false,powerPreference:'high-performance',antialias:false,stencil:false});
 renderer.info.autoReset=false;
 const scene=new T.Scene();
 scene.background=new T.Color(0x111823);
 scene.fog=new T.FogExp2(0x17202b,.0025);
 const camera=new T.PerspectiveCamera(54,1.6,.028,1800);
 scene.add(camera);
 const film=createFilm(renderer);
 lap('renderer');
 const grain=pavementTexture();
 // Free roam and the harbour use different scenery and traffic. The harbour
 // can wait until the first visit to the circuit or the rooftop meet.
 let harbourSet:ReturnType<typeof buildHarbour>|undefined;
 let mirrorWidth=1,mirrorHeight=1;
 function buildHarbour(){
   const road=createRoad(scene,grain);
   road.resize(mirrorWidth,mirrorHeight);
   const viaduct=createViaduct(scene,grain,road);
   const transmitters=createTransmitters(scene);
   const harbour=createHarbour(scene,route);
   const traffic=createFleet(scene,42);
   return {road,viaduct,transmitters,harbour,traffic};
 }
 const port=()=>harbourSet??=buildHarbour();
 lap('asphalt');
 let cockpit=createCockpit(models[profile.car].code);
 camera.add(cockpit.root);
 const pool:FleetCar[]=Array.from({length:69},()=>({matrix:new T.Matrix4(),kind:0,paint:0xffffff,light:0,brake:0,speed:0}));
 const visible:FleetCar[]=[];
 const dummy=new T.Group();
 lap('cabin');
 const light=createLightRig(scene,renderer,grain);
 lap('light');
 const weather=createWeather(scene);
 const roomScene=new T.Scene();
 // The paint, windows, tyres and lamps have already compiled on the road.
 // Keep the light counts and fog model stable when moving that vehicle
 // indoors. Leave the two moving lights and the moon at zero intensity.
 roomScene.fog=new T.FogExp2(0x17202b,0);
 roomScene.add(new T.DirectionalLight(0xffffff,0),
   new T.PointLight(0xffffff,0,3),new T.PointLight(0xffffff,0,3));
 const orbitCamera=new T.PerspectiveCamera(41,1.6,.042,190);
 const walkCamera=new T.PerspectiveCamera(59,1.6,.031,190);
 walkCamera.userData.fullCar=true;
 let bay:ReturnType<typeof import('./workshop/index.ts').createWorkshop>|undefined;
 let drinks:ReturnType<typeof createDrinks>|undefined;
 let cancelled=false;
 let preparing:Promise<void>|undefined;
 function prepareBay(){
   if(!preparing)preparing=(async()=>{
     const optical=film.prepareRoom();
     const {createWorkshop,prepareWorkshop}=await import('./workshop/index.ts');
     await prepareWorkshop();
     if(cancelled)return;
     bay=createWorkshop(renderer,roomScene);
     drinks=createDrinks(roomScene);drinks.hide();
     await Promise.all([optical,film.prepareRoom(roomScene,orbitCamera)]);
   })().catch(error=>{preparing=undefined;throw error;});
   return preparing;
 }
 let court:ReturnType<typeof import('./meet/index.ts').createCourt>|undefined;
 let courtJob:Promise<void>|undefined;
 function prepareRoof(){
   return courtJob??=(async()=>{
     const {createCourt,prepareCourt}=await import('./meet/index.ts');
     await prepareCourt();
     if(cancelled)return;
     court=createCourt(renderer,film.hdr,scene,grain);
     // compileObjects restores the target before awaiting the GPU.
     await film.compileObjects(court.root,court.camera,scene);
   })().catch(error=>{if(!cancelled)court?.dispose();court=undefined;courtJob=undefined;throw error;});
 }
 let active=profile.car;
 const garageCars=collection();
 let hero=garageCars.fit(active,profile);
 let look=profile;
 lap('hero');
 const rival=createRival(0xeb4728);
 scene.add(hero.root,rival.root);

 let pass:ReturnType<typeof import('./ridge/index.ts').createPass>|undefined;
 let passJob:Promise<void>|undefined;
 function preparePass(){
   return passJob??=(async()=>{
     const range=await import('./ridge/index.ts');
     await range.preparePass();
     if(cancelled)return;
     pass=range.createPass(grain,scene.environment);
     await film.prepareRoom(pass.scene,camera);
   })().catch(error=>{
     if(!cancelled)pass?.dispose();
     pass=undefined;passJob=undefined;throw error;
   });
 }
 let network:ReturnType<typeof import('./freeway/index.ts').createFreeway>|undefined;
 let networkJob:Promise<void>|undefined;
 function prepareNetwork(progress?:(fraction:number)=>void){
   return networkJob??=(async()=>{
     const begin=performance.now();
     const district=await import('./freeway/index.ts');
     setup.freewayImport=Math.round(performance.now()-begin);
     const assets=performance.now();
     await district.prepareFreeway(progress);
     if(cancelled)return;
     setup.freewayAssets=Math.round(performance.now()-assets);
     const assemble=performance.now();
     network=district.createFreeway(grain,light.probes);
     setup.freewayScene=Math.round(performance.now()-assemble);
   })().catch(error=>{
     if(!cancelled)network?.dispose();
     network=undefined;networkJob=undefined;throw error;
   });
 }
 const ghost=createGhost(scene,poseCar);
 let lastId=-1;
 function tune(p=profile){
  pass?.finish.bind(null);
  ghost.refresh();
  if(active!==p.car){
    hero.root.visible=false;active=p.car;
    cockpit.root.removeFromParent();cockpit.dispose();
    cockpit=createCockpit(models[active].code);camera.add(cockpit.root);
  }
  look=p;
  hero=garageCars.fit(active,p);
 }
 tune();
 lap('rival');
 let width=0,height=0,quality=-1,printSize=false,displayScale=0;
 let phoneX:number|undefined,phoneY:number|undefined;
 function menuRoom(x:number,y:number){
   phoneX=clamp(x,0,.68);phoneY=clamp(y,0,.79);
 }
 function resize(still=false){
  const w=canvas.clientWidth||800,h=canvas.clientHeight||450;
  if(width===w&&height===h&&quality===opt.quality&&still===printSize&&devicePixelRatio===displayScale)return;
  width=w;height=h;quality=opt.quality;printSize=still;
  camera.aspect=w/h;
  displayScale=devicePixelRatio;
  // Fast is the explicit fallback. Preserve the display's physical pixels
  // through 1440p at High and 4K at Ultra, including fractional DPI.
  const budget=[.98,4.15,8.31][quality]*1e6;
  // Resolve the wet paint, fine trim and wires when the car is still. Never
  // allocate these larger targets for live driving on a small desktop window.
  const density=still?Math.max(devicePixelRatio,Math.min(2,1920/Math.max(w,h))):devicePixelRatio;
  const dpr=Math.min(density,Math.sqrt(budget/(w*h)),renderer.capabilities.maxTextureSize/Math.max(w,h));
  const W=Math.max(2,Math.round(w*dpr)),H=Math.max(2,Math.round(h*dpr));
  renderer.setSize(W,H,false);film.resize(W,H,quality);
  const mirrorScale=quality>1?.63:.46;
  mirrorWidth=Math.floor(W*mirrorScale);mirrorHeight=Math.floor(H*mirrorScale);
  harbourSet?.road.resize(mirrorWidth,mirrorHeight);
 }
 const target=new T.Vector3(),tmp=new T.Vector3(),viewTemp=new T.Vector3();
 const arm=new ChaseArm(),priorCar=new T.Vector3();
 let clearance=0,chaseX=0,chaseBack=0,lastDrive:Drive|undefined, angle=0;
 const yAxis=new T.Vector3(0,1,0);
 let course:Drive['road']=route;
 function follow(d:Drive,dt:number,park:boolean,rear:boolean){
   const route=course;
   const left=d.freeway?.nearGate?-53:d.leftLimit-.04;
   // The chase arm can cross the paint before the rear tyres do.
   const right=d.freeway?.openMedian?15.3:d.rightLimit+.04;
   const s=d.s,x=d.x,t=d.clock,aspect=camera.aspect;
   const speed=clamp(d.speed/80,0,1.2);
   const fast=smooth((d.speed-39)/41);
   const pressure=d.boostEnvelope;
   const pulse=d.boostKick*pressure;
   const shake=opt.motion*d.shake*d.shake;
   const wide=clamp((1.53-aspect)/.96);
   // Camera orientation follows the chassis. Road curvature is useful for
   // positioning the chase camera, but it must never turn the driver's head.
   const rotation=hero.root.rotation;
   const courseYaw=Math.asin(clamp((d.reverse?-1:1)*d.lateral/Math.max(.1,d.speed),-.92,.92));
   const facing=d.freeway?d.yaw-.26*smooth(d.speed/4)*d.tyreDrift:d.yaw*.74-courseYaw*.26;
   const ground=route.frame(s);
   const pose=opt.cam;
   chaseBack=0;
   const j=d.freeway;
   // Keep the chase lens inside the shutter and below the rolled curtain
   // when leaving a car stored near either end of the workshop.
   const bay=j?.visit.inside?j.nearby:undefined;
   const shelter=bay&&bay.kind==='garage'&&j?
     smooth((Math.abs(j.s-bay.s)-7)/4)*(1-smooth((Math.abs(j.s-bay.s)-13)/7)):0;
   // Keep precision on distant road markings and gantry panels. Only the
   // near dashboard comes within 18 cm of the camera.
   camera.near=pose===2&&!park&&!rear?.028:.18;
   if(park){
     const tall=phoneY??(aspect<.98?.59:0);
     const across=phoneX??(tall?0:.448);
     camera.setViewOffset(width,height,-width*(across*.5+.026*(tall?0:1)),height*(tall?tall*.5+.021:0),width,height);
   }
   else if(camera.view?.enabled)camera.clearViewOffset();
   const jump=lastDrive!==d||priorCar.distanceToSquared(hero.root.position)>(3+Math.max(0,dt)*d.speed*1.7)**2;
   if(jump)clearance=0;
   priorCar.copy(hero.root.position);
   lastDrive=d;
   const baseYaw=rotation.y-d.yaw;
   const lag=arm.turn(baseYaw+facing,dt,d.speed,spec['cam.follow'],opt.motion,
     jump||park||rear||pose>=2||!!d.freeway?.servicing);
   const bodyFollow=facing+lag*(1-shelter);
   if(d.freeway?.servicing){
     // Face the physical centre dispenser. Follow its local up axis even
     // on a grade so each interactive label stays on its mounting plate.
     const lens=pumpLens(width,height);
     const pump=s+(d.freeway.servicing.s-d.freeway.s);
     const frame=route.frame(pump);
     route.at(pump,lens.eye,lens.level,camera.position);
     target.copy(camera.position).sub(frame.r);
     camera.up.copy(frame.u);
     camera.lookAt(target);
     camera.fov=lens.fov;
     camera.updateProjectionMatrix();camera.updateMatrixWorld();
     return;
   }else if(park){
     const compact=width/height>=1&&height<=555&&width<=670;
     const away=7.47+wide*1.86+(compact?.66:0);
     // Clamp the final orbit, including idle drift, inside the parapets.
     const bound=Math.asin((d.rally?d.width-.98:5.52)/away);
     const a=clamp(angle+.51+Math.sin(t*.12)*.078*opt.motion,-bound,bound);
     route.at(s-away*Math.cos(a),x+Math.sin(a)*away,1.13+.1*Math.sin(t*.42)*opt.motion,camera.position);
     route.at(s+.12,x+.18,1.05,target);
     camera.fov=34+wide*28+(compact?4:0);
     if(phoneY)camera.fov=Math.max(camera.fov,2*Math.atan(.203/(1-phoneY))*180/Math.PI);
     else if(phoneX)camera.fov=Math.max(camera.fov,2*Math.atan(.357/(aspect*(1-phoneX)))*180/Math.PI);
   }else if(rear){
     // A physical nose-on chase view, independent of the saved driving
     // camera. Keep the player's roof below a car following at tow range.
     chaseBack=5.96+wide*2.14+opt.motion*speed*.43;
     chaseBack-=shelter*Math.max(0,chaseBack-6.5);
     chaseX=clamp(x-Math.sin(bodyFollow)*chaseBack-ground.curve*chaseBack*chaseBack*.5,left,right);
     route.at(s+chaseBack*Math.cos(bodyFollow),chaseX,2.19+wide*.74,camera.position);
     // Look along the rear axle's heading, including when backing across a lane.
     const level=route.at(s-13.2*Math.cos(bodyFollow),x,-.72,tmp).y;
     target.set(0,0,13.2).applyAxisAngle(yAxis,rotation.y-d.yaw+bodyFollow).add(hero.root.position);
     target.y=level;
     camera.fov=56+wide*21+speed*spec['cam.surge']*.68*opt.motion;
   }else if(pose===2||pose===3){
     seatView(d,pose===3,rotation,hero.root.position,camera.position,target);
     camera.fov=(pose===2?65+wide*22:68+wide*21);
   }else{
     const near=pose===1;
     let distance=(near?4.98:spec['cam.distance'])+wide*2.45+opt.motion*(.38*speed+.32*fast+.47*pressure+.37*pulse)-d.brake*.28;
     distance-=shelter*Math.max(0,distance-6.5);
     let rise=0;
     if(near){
       for(const v of d.vehicles){
         const z=route.distance(v.s,s);
         if(z<1||z>58)continue;
         const closing=clamp((d.speed-v.speed)/26);
         const nearLane=clamp((5-Math.abs(v.x-x))/3);
         rise=Math.max(rise,nearLane*(.45+.55*closing)*clamp((58-z)/32));
       }
     }
     clearance=damp(clearance,rise,rise>clearance?5:2.4,dt);
     const elev=(near?1.46+.13*Math.min(2,look.wing)+.39*clearance:spec['cam.height'])+wide*.64;
     chaseBack=distance*Math.cos(bodyFollow);
     chaseX=clamp(x+distance*Math.sin(bodyFollow)-ground.curve*chaseBack*chaseBack*.5,left,right);
     route.at(s-chaseBack,chaseX,elev+d.pitch*1.4-opt.motion*(.115*fast+.07*pressure),camera.position);
     const sight=near?14:15.8;
     // Aim a little ahead of the trailing arm. Where a rail restricts
     // travel, compensate for that actual arm angle to keep the car in frame.
     const up=route.at(s+sight*Math.cos(facing),x,near?.52:.18,tmp).y;
     const offset=camera.position,car=hero.root.position;
     const bearing=Math.atan2(offset.x-car.x,offset.z-car.z);
     const diff=bearing-(baseYaw+facing);
     const aim=baseYaw+facing+.635*Math.atan2(Math.sin(diff),Math.cos(diff));
     target.set(0,0,-sight).applyAxisAngle(yAxis,aim).add(car);
     target.y=up;
     camera.fov=(near?58:spec['cam.fov'])+wide*20+(speed*spec['cam.surge']+fast*3.9+pressure*5.4+2.8*pulse)*opt.motion;
   }
   // Impact displacement belongs to the trailing camera only. A fixed
   // lens sees the suspension settle, never a free-running vibration.
   const mounted=!rear&&!park&&pose>=2;
   if(!mounted&&shake){
     camera.position.addScaledVector(ground.r,d.side*shake*.096);
     camera.position.y+=shake*.051;
   }
   camera.up.copy(yAxis);
   camera.lookAt(target);
   camera.rotateZ(park?-.022:opt.motion*spec['cam.roll']*clamp(d.roll*(pose===2?.58:.4),-.045,.045)+d.side*shake*(mounted?.003:.018));
   camera.updateProjectionMatrix();camera.updateMatrixWorld();
 }
 function poseCar(obj:T.Group,s:number,x:number,yaw:number,roll:number,pitch:number){
   course.at(s,x,.009,obj.position);
   const k=travelScale(roll,pitch);
   course.tangent(s,tmp);
    const slope=Math.asin(tmp.y);
    obj.rotation.set(slope*Math.cos(yaw)+pitch*k,Math.atan2(-tmp.x,-tmp.z)+yaw,slope*Math.sin(yaw)+roll*k,'YXZ');
 }
 let elevation=.165,zoom=7.45,install=-1,installTime=0;
 const stops=[
   [[-.545,.18,2.30,-.36],[.90,.325,-1.34,1.73],[.265,.26,-2.15,2.99]],
   [[0,.224,2.136,.27],[.915,.325,-1.29,1.73],[.80,.49,.52,1.38]],
   [[-.478,.167,1.853,-.38],[.815,.294,-1.115,1.73],[.13,.236,-1.777,3]]
 ];
 function showPart(part:number){
   install=opt.motion>.2?part:-1;
   installTime=0;
 }
 function garageView(dt:number,d:Drive,photo?:PhotoCamera,walk?:Walker){
   if(!bay)return;
   hero.setCanopy();
   if(hero.root.parent!==roomScene)roomScene.add(hero.root);
   hero.root.position.set(0,0,0);
   hero.root.rotation.set(0,0,0);
   hero.root.visible=true;
   hero.setDriver(false);
   hero.setDoor(walk?.door??0,!!(walk?.aboard||photo?.view==='Eye'&&photo.tripod?.aboard),opt.station);
   hero.setHood(walk?.hood??photo?.tripod?.hood??0);
   hero.setWear(0,0,0);hero.setHeat(0,0);
   hero.update(dt,0,0,0,0,0);
   hero.setWet(opt.wet*.5);
   if(walk||photo?.view==='Eye')drinks??=createDrinks(roomScene);
   else drinks?.hide();
   if(walk){
     walkCamera.fov=walk.fov;walkCamera.aspect=width/height;
     walkCamera.position.set(walk.x,walk.eye,walk.z);
     walkCamera.rotation.set(walk.pitch,-walk.yaw,walk.roll,'YXZ');
     walkCamera.updateProjectionMatrix();walkCamera.updateMatrixWorld();
     drinks!.update(dt,walkCamera,profile,walk.aboard?undefined:walk,opt.motion);
     bay.update(dt,walkCamera,true);
     film.draw(roomScene,walkCamera,{rush:0,impact:0,boost:0,grainTime:Math.floor(walk.odometer*9),
       exposure:opt.exposure,bloom:opt.bloom*.67,retro:opt.retro*.56,cockpit:false,focusX:.5,focusY:.5});
     if(!walk.aboard){hero.primeDoor();hero.primeHood();}
     return;
   }
   const landscape=width/height>1.02;
   const fraction=phoneX??(landscape?Math.min(464,width*.53)/width:0);
   const vertical=phoneY??(landscape?0:.56);
   let a=.674+angle;
   const roomWidth=width*(1-fraction),roomHeight=height*(1-vertical);
   let distance=zoom/7.45*Math.max(6.9,7.56/(roomWidth/roomHeight));
   target.set(0,.76,0);
   let pitch=elevation;
   if(install>=0){
     const [x,y,z,yaw]=stops[active][install];
     installTime+=dt;
     const move=smooth(installTime/.76)*smooth((3.38-installTime)/.92);
     const detail=smooth((installTime-.125)/.79)*smooth((3.24-installTime)/.91);
     a+=Math.atan2(Math.sin(yaw-a),Math.cos(yaw-a))*move;
     target.set(x*detail,.76+(y+.107-.76)*detail,z*detail);
     pitch+=(.134-pitch)*detail;
     distance+=(Math.max(1.92,2.48/(roomWidth/roomHeight))-distance)*detail;
     if(installTime>=3.38)install=-1;
   }
   const scale=distance*Math.cos(pitch);
   orbitCamera.position.set(target.x+scale*Math.sin(a),target.y-.02+distance*Math.sin(pitch),target.z+scale*Math.cos(a));
   orbitCamera.lookAt(target);
   orbitCamera.fov=Math.atan(Math.tan(19.5*Math.PI/180)/(1-vertical))*360/Math.PI;
   orbitCamera.setViewOffset(width,height,-width*fraction*.5,height*vertical*.5,width,height);
   orbitCamera.updateProjectionMatrix();orbitCamera.updateMatrixWorld();
   const eye=photo?photo.compose(d,width,height,true):orbitCamera;
   if(photo?.view==='Eye')drinks!.update(0,eye,profile);
   bay.update(dt,eye,photo?.view==='Eye');
   film.draw(roomScene,eye,{rush:0,impact:0,boost:0,grainTime:0,exposure:opt.exposure*(photo?.exposure??1),
     bloom:opt.bloom*.64,retro:photo?.grain??opt.retro*.55,cockpit:false,focusX:.5,focusY:.5,lens:photo?.lens(eye,d,opt.cam)});
 }
 function roof(d:Drive,dt:number,eye:T.PerspectiveCamera,state:CourtState,lens?:Lens,photo?:PhotoCamera){
   if(!court)return;
   resize(!!lens);renderer.info.reset();
   if(hero.root.parent!==scene)scene.add(hero.root);
   pass?.finish.bind(null);
   hero.setCanopy();
   const {road,viaduct,transmitters,harbour,traffic}=port();
   const cam=court.setup(eye,hero.root);
   hero.reverseLamps(false);
   hero.setDriver(false);hero.setDoor(0,false,opt.station);hero.setHeat(0,0);
   hero.setWear(0,0,0);hero.setWet(opt.wet);hero.update(dt,0,0,0,0,0);
   rival.root.visible=false;cockpit.root.visible=false;ghost.hide();
   light.overlook(cam,state.seconds);
   harbour.update(d.s,state.seconds,cam);
   visible.length=0;
   court.update(dt,state,visible);traffic.update(visible,state.seconds,cam.position,opt.wet);
   road.update(d,dt,opt.wet,true);viaduct.update(d.s);
   road.uniforms.mirrored.value=0;
   transmitters.update(d,true,opt.motion);weather.update(d,dt,cam,opt,true);
   court.reflect(opt.wet,opt.quality);
   film.draw(scene,cam,{rush:0,impact:0,boost:0,grainTime:Math.floor(state.seconds*18),
     exposure:opt.exposure*(photo?.exposure??1),bloom:opt.bloom*.84,retro:photo?.grain??opt.retro*.69,cockpit:false,focusX:.5,focusY:.5,lens});
 }
 function roofPhoto(d:Drive,state:CourtState,photo:PhotoCamera){
   resize(true);
   const eye=photo.compose(d,width,height,true);
   // On foot the tripod already stands on the rooftop. Inspection views
   // are authored in vehicle space, so rotate and translate with bay 07.
   if(photo.view!=='Eye'){
     const rotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),guest.yaw);
     eye.position.applyQuaternion(rotation).add(new T.Vector3(guest.x,.009,guest.z));
     eye.quaternion.premultiply(rotation);
   }
   eye.far=1640;eye.updateProjectionMatrix();eye.updateMatrixWorld(true);
   roof(d,0,eye,state,photo.lens(eye,d,opt.cam),photo);
 }
 function render(d:Drive,dt:number,park=false,inBay=false,best?:Lap,showcase=false,photo?:PhotoCamera,preload=false,rear=false,feet?:{s:number;player:Walker;deck?:import('./freeway/foot/deck.ts').Deck}){
   if(court)court.root.visible=false;
   resize(!!photo);renderer.info.reset();
   // Playback can outlive a garage change. Restore what was actually driven.
   const wanted=inBay||park?profile:d.profile;
   if(active!==wanted.car||look!==wanted&&(look.paint!==wanted.paint||look.wing!==wanted.wing||look.rims!==wanted.rims||look.livery!==wanted.livery||look.plate!==wanted.plate||look.upgrades.some((v,i)=>v!==wanted.upgrades[i])))tune(wanted);
   pass?.finish.bind(d.rally&&!inBay?hero.root:null,opt.quality);
   hero.reverseLamps(!inBay&&!park&&d.reverse);
   if(inBay&&bay){garageView(dt,d,photo);return;}
   const slope=d.rally?pass:undefined;
   const motorway=d.freeway?network:undefined;
   hero.setCanopy(motorway?d.freeway?.link:undefined,d.freeway?.s);
   course=motorway||slope?d.road:route;
   const arena=motorway?.scene??slope?.scene??scene;
   if(camera.parent!==arena)arena.add(camera);
   if(hero.root.parent!==arena)arena.add(hero.root);
   const s=d.s;
   if(d.id!==lastId){rival.setPaint(d.challenge.paint);lastId=d.id;}
   poseCar(hero.root,s,d.x,d.yaw,d.roll,d.pitch);
   const orbit=photo&&!photo.movingCamera?photo:undefined;
   hero.root.visible=!showcase&&!d.freeway?.servicing&&(!!feet||!!orbit||park||rear||opt.cam<2);
   hero.setDriver(!park&&!feet);
   if(feet){
     hero.setDoor(feet.player.door,feet.player.aboard,opt.station);
     hero.setHood(feet.player.hood);
   }
   if(motorway)garageCars.parked(d,arena);
   hero.setWear(park?0:d.wearLeft,park?0:d.wearRight,park?0:d.wearNose);
   hero.setHeat(park?0:d.rotors.front.glow,park?0:d.rotors.rear.glow);
   hero.setWet(opt.wet,!park&&opt.motion>.2?d.clock:0,course.tunnel(s));
   // Positive to the driver's right. Look through a turn even when the
   // hands are applying opposite lock or the rear steps out.
   course.tangent(s+clamp(d.speed*.36,10,18)*Math.cos(d.yaw),tmp);
   const heading=hero.root.rotation.y+Math.atan2(tmp.x,-tmp.z)+(Math.cos(d.yaw)<0?Math.PI:0);
   const lookRad=clamp(Math.atan2(Math.sin(heading),Math.cos(heading)),-.55,.55);
   hero.update(dt,d.speed,d.rack,d.brake,d.gas,d.pitch*travelScale(d.roll,d.pitch),
     park?0:photo?.shutter??(dt>0?opt.motion:0),park?undefined:d.angles,park?undefined:lookRad);
   rival.root.visible=showcase||(!park&&d.mode==='duel'&&Math.abs(d.rivalS-s)<450);
   if(showcase)poseCar(rival.root,s,d.x,0,0,0);
   else if(rival.root.visible)poseCar(rival.root,d.rivalS,d.rivalX,-d.rivalSteer*.11,d.rivalSteer*.025,0);
   const wink=!park&&d.pair&&opt.motion>.2?d.pair.flash(d.time):0;
   rival.signals(wink);
   rival.update(dt,d.rivalSpeed,d.rivalSteer*.18,d.rivalBrake,park?0:d.rivalLoad,
     park?0:photo?.shutter??(dt>0?opt.motion:0),park?undefined:d.rivalAngles);
   let view=camera;
   if(feet&&d.freeway){
     const p=feet.deck?.viewer??feet.player;
     const {link,at,x,height:rise,turn}=feet.deck?.ground(p)??{link:d.freeway.link,at:feet.s-p.z,x:p.x,height:0,turn:0};
     const f=link.frame(at),yaw=p.yaw+turn;
     link.at(at,x,p.eye+rise,walkCamera.position);
     walkCamera.rotation.set(p.pitch+f.slope*Math.cos(yaw),f.yaw-yaw,p.roll-f.slope*Math.sin(yaw),'YXZ');
     walkCamera.aspect=width/height;walkCamera.fov=p.fov;walkCamera.far=3400;
     walkCamera.updateProjectionMatrix();walkCamera.updateMatrixWorld();
     view=walkCamera;chaseBack=0;lastDrive=undefined;
   }else{
     follow(d,dt,park,rear);
     if(orbit)view=orbit.compose(d,width,height,false);
   }
   if(orbit){
     if(orbit.opponent&&orbit.occluded(d.s,d.x,models[d.car].half+.06,models[d.car].nose+.02))hero.root.visible=false;
     if(!orbit.opponent&&rival.root.visible&&orbit.occluded(d.rivalS,d.rivalX,.91,2.18))rival.root.visible=false;
   }else if(chaseBack&&rival.root.visible&&visibility(rear?s-d.rivalS:d.rivalS-s,d.rivalX,.912,2.18,d.x,chaseX,chaseBack)<.48)rival.root.visible=false;
   cockpit.root.visible=false;
   ghost.hide();
   let dashboard=0;
   if(motorway){
     dashboard=motorway.update(d,view,opt,dt,rear,chaseX,chaseBack,orbit,feet?.deck?.meet);
     motorway.drinks.update(view,feet,d.clock,opt.motion);
     // Submit the visible program set together, while the loading image
     // is still compositing. No focus, shadow atlas or gameplay tick yet.
     if(preload)return film.prepare(arena,view);
     motorway.shadows(renderer,view,d,quality,hero.root);
   }else if(slope){
     dashboard=slope.update(d,view,opt);
     slope.weather(d,dt,view,opt);
   }else{
   const {road,viaduct,transmitters,harbour,traffic}=port();
   harbour.update(s,d.clock,view);
   visible.length=0;
   for(const v of d.vehicles){
     const ahead=route.distance(v.s,s);
     const offset=rear?-ahead:ahead;
     if(offset< -68||offset>530||(park&&Math.abs(ahead)<42))continue;
     if(orbit&&orbit.occluded(v.s,v.x,v.wide,v.long))continue;
     const opacity=!orbit&&chaseBack?visibility(offset,v.x,v.wide,v.long,d.x,chaseX,chaseBack):1;
     if(opacity<.003)continue;
     const c=pool[v.id];c.visibility=opacity;c.kind=v.kind;c.paint=v.paint;c.light=lampLevel(v.s);c.brake=v.brake;c.speed=v.speed;
     poseCar(dummy,v.s-v.speed*viewDelay(d),v.x,-v.indicator*.052,0,0);dummy.updateMatrix();c.matrix.copy(dummy.matrix);
     visible.push(c);
   }
   traffic.update(visible,d.clock,view.position,opt.wet);
   light.update(d,view);road.update(d,dt,opt.wet,park);viaduct.update(s);
   if(!park&&opt.wet>.05)road.heads(view,hero.root,lenses[active],rival.root,rivalHead(d.id),wink);
   transmitters.update(d,park,opt.motion);
   if(preload)return film.prepare(scene,view);
   road.reflect(renderer,view,quality>0&&film.hdr?1:0);
   weather.update(d,dt,view,opt,park);
   dashboard=lampLevel(s);
   }
   cockpit.root.visible=!feet&&!d.freeway?.servicing&&!orbit&&!park&&!rear&&opt.cam===2;
   const windshield=cockpit.root.visible&&!photo&&opt.wet>.85;
   if(cockpit.root.visible){
     cockpit.update(dt,{movingWipers:windshield,paint:look.paint,units:opt.units,hot:d.hot,rpm:d.revs,speed:d.speed,throttle:d.gas,brake:d.brake,gear:d.reverse?0:d.gear,steer:d.steer,
    station:opt.station,music:opt.music,pass:!!d.rally?.broadcast,
   boost:d.push,light:dashboard,tunnel:course.enclosure(s),shake:d.shake*opt.motion*.14,aspect:camera.aspect});
     cockpit.reflect(renderer,arena,camera,d,dt,quality);
   }
   if(!park&&!photo&&!motorway)ghost.update(d,best,hero.root);
   course.at(s+(rear?-43:43),d.x*.5,1.2,viewTemp).project(view);
   const motion=feet||park||d.freeway?.servicing?0:photo?photo.shutter:opt.motion;
   const pressure=photo?0:d.boostEnvelope*motion;
   film.draw(arena,view,{
    rush:motion*clamp((d.speed-7)/72),boost:pressure,impulse:pressure*d.boostKick,
    impact:photo?0:d.flash*motion,
    grainTime:Math.floor(d.clock*30),exposure:opt.exposure*(photo?.exposure??1),bloom:opt.bloom*(d.freeway?.servicing ? .64 : 1),retro:d.freeway?.servicing?0:photo?.grain??opt.retro,
    cockpit:cockpit.root.visible,focusX:orbit?.5:.5+viewTemp.x*.5,focusY:orbit?.5:.5+viewTemp.y*.5,
    travel:feet||park||photo||d.freeway?.servicing?undefined:{drive:d,pose:rear?0:opt.cam,motion,fleet:motorway?.visible},
    pavement:motorway?.glaze.draw??slope?.glaze.draw,
    keepGlass:rear&&opt.cam===2&&opt.wet>.85,
    glass:windshield?{
      wet:opt.wet,rain:slope||motorway?smooth((opt.wet-.85)/.15)*(1-course.enclosure(s)):weather.rainAt(s,opt.wet),clock:d.clock,speed:d.speed,car:active,motion:opt.motion,
      quality,near:camera.near,far:camera.far,frame:cockpit.root.children[0].matrix
    }:undefined,
    lens:photo?.lens(view,d,opt.cam)
   });
   if(feet&&!feet.player.aboard){hero.primeDoor();hero.primeHood();}
 }
 function explore(d:Drive,dt:number,walk:Walker){
   resize();renderer.info.reset();garageView(dt,d,undefined,walk);
 }
 return {menuRoom,prepareNetwork,get network(){return network;},preparePass,get pass(){return pass;},prepareRoof,roof,roofPhoto,get court(){return court;},explore,walkCamera,orbitCamera,get floor(){return bay?.path;},setup,async prepare(drive:Drive){await render(drive,0,true,false,undefined,false,undefined,true);},render,resize,tune,camera,renderer,scene,get road(){return port().road;},film,rainAt:weather.rainAt,get hero(){return hero;},prepareBay,showPart,orbit:(radians:number)=>{angle=radians;install=-1;},
  tilt:(amount:number)=>{elevation=clamp(elevation+amount,.009,.383);},
  zoom:(amount:number)=>{install=-1;zoom=clamp(zoom+amount,5.74,8.3);},
  get active(){return active;},
  dispose(){
   if(cancelled)return;
   cancelled=true;network?.dispose();pass?.dispose();court?.dispose();drinks?.dispose();bay?.dispose();
   if(harbourSet){
     const {road,viaduct,transmitters,harbour,traffic}=harbourSet;
     transmitters.dispose();traffic.dispose();harbour.dispose();road.dispose();viaduct.dispose();
   }
   ghost.dispose();weather.dispose();cockpit.dispose();grain.dispose();light.dispose();garageCars.release();rival.dispose();
   film.dispose();renderer.dispose();
  }};
}
