import * as T from 'three';
import type {Car} from './chassis.ts';
import type {Drive} from './drive.ts';
import type {Lens} from './optics.ts';
import {clamp, route} from './route.ts';

export const views=['Road','Tail','Nose','Wheel','Side'] as const;
export type View=typeof views[number]|'Eye';
export type Tripod={aboard?:boolean;hood?:number;x:number;z:number;yaw:number;pitch:number;eye:number;fov:number};
export class PhotoCamera {
  readonly camera=new T.PerspectiveCamera();
  private course:Drive['road']=route;
  tripod?:Tripod;
  view:View='Tail';
  yaw=0;
  pitch=0;
  range=7;
  focal=45;
  aperture=2;
  manual=0;
  resolved=6;
  ev=0;
  roll=0;
  panX=0;
  panY=0;
  subjectX=0;
  subjectY=.76;
  subjectZ=0;
  side=1;
  shutter=0;
  grain=.4;
  aspect=1.78;
  measuring=0;
  opponent=false;
  readonly target=new T.Vector3();
  readonly eye=new T.Vector3();
  readonly vehicle:Car;
  constructor(d:Drive,aspect:number,view:View,vehicle:Car=d.car){
    this.vehicle=vehicle;
    this.aspect=aspect;
    this.camera.userData.fullCar=true;
    this.set(view,d);
  }
  set(view:View,d:Drive){
    this.view=view;
    this.side=(this.opponent?d.rivalX:d.x)>0?-1:1;
    this.roll=this.panX=this.panY=this.manual=0;
    const sign=this.side,scale=clamp(this.aspect,.45,1);
    const tobi=!this.opponent&&this.vehicle===2;
    this.subjectX=0;this.subjectY=.71;this.subjectZ=0;
    if(view==='Eye'&&this.tripod){
      const {yaw,pitch,fov}=this.tripod;
      this.yaw=yaw;this.pitch=pitch;
      this.focal=Math.max(10,Math.round(18/Math.max(1,this.aspect)/Math.tan(Math.PI*fov/360)));
      this.aperture=0;this.range=Math.max(1,Math.hypot(this.tripod.x,this.tripod.z));
    }else if(view==='Wheel'){
      this.yaw=sign*2.05;this.pitch=.12;this.range=3.06;
      this.subjectX=sign*(tobi?.805:.84);this.subjectY=tobi?.381:.41;this.subjectZ=tobi?-1.115:-1.26;
      this.focal=Math.round((tobi?61:56)*scale);this.aperture=2;
    }else if(view==='Nose'){
      this.yaw=sign*2.46;this.pitch=.03;this.range=6.6;
      this.subjectZ=-.47;this.subjectY=.59;
      this.focal=Math.round(43*scale);this.aperture=2.4;
    }else if(view==='Side'){
      this.yaw=sign*Math.PI/2;this.pitch=.068;this.range=6.8;
      this.focal=Math.max(17,Math.round((tobi?41:36)*scale));this.aperture=4;
    }else{
      this.yaw=sign*.58;this.pitch=.12;this.range=7.08;
      this.subjectZ=.26;
      this.focal=Math.round((tobi?49:46)*scale);this.aperture=view==='Road'?0:2.2;
    }
  }
  get movingCamera(){return this.view==='Road';}
  get exposure(){return 2**this.ev;}
  compose(d:Drive,width:number,height:number,bay:boolean):T.PerspectiveCamera {
    const cam=this.camera;
    cam.aspect=this.aspect=width/height;
    const range=bay?Math.min(this.range,7.7):this.range;
    const side=this.subjectX+Math.sin(this.yaw)*range*Math.cos(this.pitch);
    const rear=this.subjectZ+Math.cos(this.yaw)*range*Math.cos(this.pitch);
    const lift=this.subjectY+range*Math.sin(this.pitch);
    if(bay&&this.view==='Eye'&&this.tripod){
      const {x,z,eye}=this.tripod;
      this.eye.set(x,eye,z);
      const span=this.range*Math.cos(this.pitch);
      this.target.set(x+Math.sin(this.yaw)*span,eye+Math.sin(this.pitch)*this.range,z-Math.cos(this.yaw)*span);
    }else if(bay){
      this.target.set(this.subjectX,this.subjectY,this.subjectZ);
      this.eye.set(side,clamp(lift,.115,3.37),rear);
    }else{
      const route=this.course=d.road;
      const s=this.opponent?d.rivalS:d.s;
      const x=this.opponent?d.rivalX:d.x;
      const yaw=this.opponent?-d.rivalSteer*.11:d.yaw;
      const c=Math.cos(yaw),sn=Math.sin(yaw);
      const tx=x+c*this.subjectX+sn*this.subjectZ,tz=s-c*this.subjectZ+sn*this.subjectX;
      route.at(tz,tx,this.subjectY,this.target);
      // Stay inside the actual local cross section, including on a bend. If
      // the car is against the rail, lift the camera over its roof to cross.
      const ox=clamp(x+c*side+sn*rear,d.leftLimit-.29,d.rightLimit+.29);
      const oz=s-c*rear+sn*side;
      const over=1-clamp((Math.hypot((ox-x)*1.77,oz-s)-1.62)/1.07);
      const cap=route.tunnel(oz)?4.28:5.45;
      const h=clamp(Math.max(lift,over*3.08),.108,cap);
      route.at(oz,ox,h,this.eye);
    }
    cam.position.copy(this.eye);
    cam.near=this.view==='Eye'?.031:.055;cam.far=bay?190:1800;
    cam.filmGauge=36;
    cam.setFocalLength(this.focal);
    cam.setViewOffset(width,height,width*this.panX,height*this.panY,width,height);
    cam.up.set(0,1,0);cam.lookAt(this.target);cam.rotateZ(this.roll*Math.PI/180);
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    this.measuring=cam.position.distanceTo(this.target);
    return cam;
  }
  lens(camera:T.PerspectiveCamera,drive:Drive,cam:number):Lens{
    const scene=this.movingCamera;
    this.resolved=this.manual||(scene?(cam===2?23:cam===3?17:camera.position.distanceTo(drive.road.at(drive.s,drive.x,.75))):this.measuring);
    const focal=scene?camera.getFocalLength():this.focal;
    return {distance:this.resolved,focal,gate:camera.getFilmWidth(),fStop:this.aperture};
  }
  // The photo viewpoint can be occupied by another vehicle. Only suppress
  // the foreground body between the lens and subject, never simulated traffic.
  occluded(s:number,x:number,wide:number,long:number) {
    if(this.movingCamera)return false;
    const route=this.course;
    const p=route.at(s,x,.85);
    const v=new T.Vector3().subVectors(this.target,this.eye);
    const t=clamp(new T.Vector3().subVectors(p,this.eye).dot(v)/v.lengthSq(),0,.93);
    const offset=v.multiplyScalar(t).add(this.eye).sub(p);
    const frame=route.frame(s);
    return Math.abs(offset.dot(frame.f))<long+.18&&Math.abs(offset.dot(frame.r))<wide+.11&&
     offset.y> -1.18&&offset.y<(long>3?.95:0)+1.04;
  }
}
