import * as T from 'three';
import {bridgeLamp,createDeck} from './deck.ts';
import {apron} from './apron.ts';
import {createKiosk,prepareKiosk} from '../kiosk/index.ts';
import {createVan,prepareVan} from '../sound-van/index.ts';
import {inPerson} from '../regulars/presence.ts';
import {createRegular,prepareRegulars} from '../regulars/index.ts';
import {createMeetRival} from '../cars/meet.ts';
import {drivers} from '../drive.ts';
import {models} from '../chassis.ts';
import {route,mod} from '../route.ts';
import type {FleetCar} from '../fleet/index.ts';
import {friends,friendKinds,hosts,guest,kiosk,site,world,van,type Marker} from './layout.ts';

export interface CourtState {
  seconds:number;focus:number;gesture:number;serve:number;
  track?:{bass:number;mid:number;air:number;power:number};
}
export async function prepareCourt(){
 await Promise.all([prepareKiosk(),prepareRegulars(),prepareVan()]);
}
const fleet=[0x1d3759,0xf5ece1,0x637884,0xbe5443,0x22252c,0x72776a,0xbdb59b,0xefedef,0x8a9aab,0x305481,0xffae21];
const car=(kind:number,paint:number,speed=0):FleetCar=>({kind,paint,speed,light:.7,brake:0,matrix:new T.Matrix4()});
const place=(o:T.Object3D,m:Marker)=>{o.position.set(m.x,0,m.z);o.rotation.y=m.yaw;};
const v=new T.Vector3(),f=new T.Vector3(),q=new T.Vector3();
const unit=new T.Vector3(1,1,1);
const rotation=new T.Quaternion(),euler=new T.Euler();
function pose(a:FleetCar,position:T.Vector3,yaw:number,pitch=0){
 a.matrix.compose(position,rotation.setFromEuler(euler.set(pitch,yaw,0,'YXZ')),unit);
}

export function createCourt(renderer:T.WebGLRenderer,hdr:boolean,scene:T.Scene,grain:T.Texture){
 const root=new T.Group();root.name='North Quay · Overlook 07';
 root.rotation.y=site.turn;root.position.set(site.x,site.y,site.z);root.updateMatrix();
 const sound=createVan();place(sound.root,van);root.add(sound.root);
 const kioskShop=createKiosk();
 place(kioskShop.root,kiosk);root.add(kioskShop.root);
 const soles:T.Matrix4[]=[];
 const driversHere=hosts.map(({car,person},id)=>{
   const m=createMeetRival(id,drivers[id].paint);
   place(m.root,car);root.add(m.root);
   if(!inPerson(id))return {m,driver:undefined};
   const driver=createRegular(id);
   // Both ankles stay planted through the gestures. Read the posed bones
   // in deck metres once, before the parent adds the harbour transform.
   place(driver.root,person);driver.root.updateMatrixWorld(true);
   for(const name of ['shoe.L','shoe.R']){
     const shoe=driver.root.getObjectByName(name);
     if(shoe)soles.push(shoe.matrixWorld.clone());
   }
   root.add(driver.root);
   return {m,driver};
 });
 const ground=apron(renderer,grain,hdr,soles);
 const steel=createDeck(grain,ground.field);
 root.add(ground.mesh,steel.root);
 const guests=friends.map((where,i)=>{
   const parked=car(friendKinds[i],fleet[(i+1)%fleet.length]);
   parked.parked=true;
   const {x,y,z}=world(where.x,0,where.z);
   pose(parked,v.set(x,y,z),where.yaw+site.turn);
   return parked;
 });
 const upper=Array.from({length:15},(_,i)=>car([1,3,0,5,1,4,0][i%7],fleet[i%fleet.length],[17.6,21.84][i%2]));
 const main=Array.from({length:11},(_,i)=>car([4,1,5,3,0,1][i%6],fleet[(i+4)%fleet.length],[25,32,27][i%3]));
 const path=steel.spline,total=path.getLength();
 const localCamera=new T.PerspectiveCamera(59,1.6,.037,1640);
 const camera=new T.PerspectiveCamera(59,1.6,.037,1640);
 // Include both sightlines when uploading instances. The pitch of a
 // low crouched camera can hide a vehicle but show its entire reflection.
 const frustum=new T.Frustum(),projection=new T.Matrix4(),bounds=new T.Sphere();
 function visible(a:FleetCar){
   if(localCamera.userData.fullCourt)return true;
   bounds.center.setFromMatrixPosition(a.matrix);
   bounds.center.y+=a.kind===5?1.54:.94;
   // Includes the contact patch and its feathered .48 m margin.
   bounds.radius=a.kind===5?5.2:a.kind===4?3.69:3.38;
   if(frustum.intersectsSphere(bounds))return true;
   bounds.center.y=2*site.y-bounds.center.y;
   return frustum.intersectsSphere(bounds);
 }
 const parked=world(guest.x,0,guest.z);
 let shown:T.Group|undefined;
 root.visible=false;scene.add(root);
 function setup(cam:T.PerspectiveCamera,hero:T.Group){
   root.visible=true;
   if(shown!==hero){
     shown=hero;
     ground.fit(Math.max(0,models.findIndex(m=>hero.name.endsWith(m.name))));
   }
   hero.position.copy(parked);
   hero.rotation.set(0,site.turn+guest.yaw,0);
   hero.visible=true;
   localCamera.copy(cam,false);
   camera.copy(cam,false);
   camera.position.applyMatrix4(root.matrix);
   camera.quaternion.premultiply(root.quaternion);
   camera.updateMatrixWorld(true);
   root.updateMatrixWorld(true);
   return camera;
 }
 function update(dt:number,s:CourtState,cars:FleetCar[]){
   const t=s.seconds;
   sound.update(dt,t,s.track?.bass??0,s.track?.mid??0,s.track?.air??0,s.track?.power??1);
   kioskShop.update(dt,t,s.serve);
   for(let i=0;i<driversHere.length;i++){
     const {driver,m}=driversHere[i];
     m.setDistance(localCamera.position.distanceTo(m.root.position));
     driver?.update(dt,t+i*.87,camera.position,s.focus===i?1:0,s.focus===i?s.gesture:0);
   }
   frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   for(const a of guests)if(visible(a))cars.push(a);
   // The upper carriageways run in opposite directions. A real flyover
   // tangent sets tyre attitude through the long climbing bend.
   for(let i=0;i<upper.length;i++){
     const a=upper[i],dir=i%2===0?1:-1;
     const u=mod(i/upper.length+dir*t*a.speed/total,1);
     path.getPointAt(u,v);path.getTangentAt(u,f);
     v.x+=f.z*dir*2.073;v.z-=f.x*dir*2.073;
     v.y+=.015;
     v.applyMatrix4(root.matrix);
     pose(a,v,site.turn+Math.atan2(-f.x*dir,-f.z*dir),Math.asin(f.y*dir));
     a.light=.43+.46*Math.pow(bridgeLamp(u,dir),4);
     if(visible(a))cars.push(a);
   }
   for(let i=0;i<main.length;i++){
     const a=main[i],x=3.62*(i%3-1);
     const along=site.s-268+mod(55*i+t*a.speed,552);
     route.at(along,x,.01,v);route.tangent(along,q);
     pose(a,v,Math.atan2(-q.x,-q.z),Math.asin(q.y));
     if(visible(a))cars.push(a);
   }
 }
 return {root,localCamera,camera,setup,update,
   reflect(wet:number,quality:number){ground.reflect(scene,camera,wet,quality);},
   dispose(){
     root.removeFromParent();sound.dispose();kioskShop.dispose();steel.dispose();ground.dispose();
     for(const {m,driver} of driversHere){driver?.dispose();m.dispose();}
   }};
}
