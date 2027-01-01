import * as T from 'three';
import { spec } from './settings.ts';
import { layerStar } from './sky.ts';
import { roadLighting } from './probes.ts';
import { route, clamp, mod } from './route.ts';
import { lampLevel } from './viaduct.ts';
import { tubeColour, tubePower } from './tubes.ts';
import type { Drive } from './drive.ts';

export function createLightRig(scene:T.Scene,renderer:T.WebGLRenderer,grain:T.Texture){
 const sky=layerStar(scene,grain);
 const {env,inside}=roadLighting(renderer);
 scene.environment=env.texture;
 scene.environmentIntensity=.62;
 const ambient=new T.HemisphereLight(0xb6cbff,0x39344b,.32);
 const shine=new T.DirectionalLight(0x95b7ff,.38);
 shine.position.set(-40,46,-58);
 const lamps=Array.from({length:2},()=>new T.PointLight(0xffbd6c,68,25,2));
 const reflect=new T.PointLight(0xff651a,3.8,5,2);
 const stop=new T.PointLight(0xff2511,3.6,5,2);
 scene.add(ambient,shine,...lamps,reflect,stop);
 let atRoof=false;
 function overlook(cam:T.Camera,time:number){
   sky.update(cam,time);atRoof=true;
   scene.environment=env.texture;scene.environmentRotation.y=1.42;
   scene.environmentIntensity=.72;
   (scene.fog as T.FogExp2).density=.0021;
   ambient.intensity=.39;
   shine.intensity=.52;shine.color.setHex(0xb9d4ff);
   shine.position.set(24,29,-17);
   // Local x points along the waterfront, positive z back to the city.
   lamps[0].position.set(1896.3,21.68,96.89);
   lamps[0].color.setHex(0xffb465);lamps[0].intensity=134;
   lamps[1].position.set(1895.84,21.74,108.9);
   lamps[1].color.setHex(0xb8e6ff);lamps[1].intensity=89;
   stop.position.set(1883.4,21.90,121.51);
   stop.color.setHex(0xb5dcff);stop.distance=16;stop.intensity=102;
   reflect.position.set(1897.46,19.2,84.7);
   reflect.color.setHex(0xf5e7c5);reflect.distance=28;reflect.intensity=96;
 }
 function update(d:Drive,cam:T.Camera){
   if(atRoof){
     shine.color.setHex(0x95b7ff);shine.position.set(-40,46,-58);
     stop.color.setHex(0xff2511);stop.distance=5;atRoof=false;
   }
   const s=d.s;
   const level=lampLevel(s);
   const tunnel=route.enclosure(s);
   const pitch=route.tunnel(s)?12:36;
   const marker=Math.floor((s-8)/pitch)*pitch+8;
   for(let i=0;i<2;i++){
     const t=marker+i*pitch;
     const lamp=lamps[i];
     const outside=route.tunnel(t)?false:!route.bridge(t);
     const side=mod(Math.round(t/pitch),2)===0?-1:1;
     const h=route.tunnel(t)?5.88:8.28;
     route.at(t,side*4.67,h,lamp.position);
     const covered=route.tunnel(t);
     const distance=Math.abs(t-s);
     const intensity=covered?82*tubePower(t,side)/(1+Math.max(0,distance-1.28)**2*.106):outside?126:83;
     lamp.color.setHex(covered?tubeColour(t):outside?0xffc684:0xcdedff);
     lamp.intensity=spec['key.power']*intensity*clamp((pitch-distance)*.19);
   }
   route.at(d.rivalS-2.5,d.rivalX,1.05,stop.position);
   stop.intensity=d.mode==='duel'?1.9+5*d.rivalBrake:0;
   const side=Math.sign(d.x)||1;
   if(route.tunnel(s)){
     const light=marker+Math.round((s-marker)/pitch)*pitch;
     const other=mod(Math.round(light/pitch),2)===0?1:-1;
     const edge=clamp((6-Math.abs(s-light))*.35);
     route.at(light,other*4.59,5.91,reflect.position);
     reflect.color.setHex(tubeColour(light));
     reflect.distance=16;
     reflect.intensity=(11+39*level)*edge*spec['key.power']*tubePower(light,other);
   }else{
     route.at(s+1.5,side*6.68,1.1,reflect.position);
     reflect.color.setHex(0xff651a);reflect.distance=5;
     reflect.intensity=1.9+level*6;
   }
   scene.environment=tunnel>.45?inside.texture:env.texture;
   ambient.intensity=(.29-.222*tunnel)*spec['key.ambient'];
   (scene.fog as T.FogExp2).density=.0025*spec['key.mist'];
   shine.intensity=.34*(1.-tunnel);
   // Dip as the probe changes on either side of the portal. The glancing
   // roof highlight remains visible in shadow, without a day-bright fill.
   const mixProbe=tunnel>.45?.35+.28*tunnel+.23*level:(.67+.18*level)*(1.-tunnel*1.37);
   scene.environmentIntensity=mixProbe*spec['key.reflection'];
   scene.environmentRotation.y=-route.frame(s).yaw;
   sky.update(cam,d.clock);
 }
 return {update,overlook,probes:{outside:env.texture,inside:inside.texture},dispose(){scene.remove(ambient,shine,reflect,stop,...lamps);sky.dispose();scene.environment=null;env.dispose();inside.dispose();}};
}
