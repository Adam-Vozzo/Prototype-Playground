import * as T from 'three';
import {clamp,smooth} from '../route.ts';
import {summit} from './route.ts';

export type RidgeView={
 s:number;           // uphill coordinate, including on a descent
 seconds:number;     // deterministic film and environment clock
 dawn:number;        // 0 blue hour to 1 sunrise
 wet:number;
 quality:number;     // 0 fast / 1 high / 2 ultra
 motion:number;
};
export function createAir(){
 const u={
   // A rally runs at the local origin. Free roam embeds the same survey
   // inland from Tern Point, shared by the main camera and all mirrors.
   rSurvey:{value:new T.Matrix4()},rEstuary:{value:0},
   lampPos:{value:new T.Vector3(0,-10000,0)},lampDir:{value:new T.Vector3()},
   lampSide:{value:new T.Vector3()},high:{value:0},
   rSun:{value:new T.Vector3()},rKey:{value:new T.Color()},
   rSky:{value:new T.Color()},rHaze:{value:new T.Color()},rRose:{value:new T.Color()},
   rDawn:{value:0},rFog:{value:.0013},rClock:{value:0},rWet:{value:0},
 };
 function update(v:RidgeView){
   const t=clamp(v.dawn),z=smooth((t-.37)/.62);
   // The course finishes at bearing 77°. Keep the sun off the driver's
   // exact line at the summit. All HDR colours below are scene-linear.
   const theta=(86-3*t)*Math.PI/180,h=-.044+t*.136;
   u.rSun.value.set(Math.sin(theta)*Math.cos(h),Math.sin(h),-Math.cos(theta)*Math.cos(h));
   u.rKey.value.setRGB(.065+.83*z,.051+.388*z,.084+.149*z);
   u.rSky.value.setRGB(.13+.158*t,.194+.137*t,.32+.052*t);
   u.rHaze.value.setRGB(.052+.094*t,.058+.109*t,.135+.079*t);
   u.rRose.value.setRGB(.35+.77*t,.168+.292*t,.202+.051*t);
   u.rFog.value=.00136-.00037*t+.00059*Math.exp(-Math.pow((v.s-3440)/525,2));
   u.rDawn.value=t;u.rClock.value=v.seconds;u.rWet.value=v.wet;
 }
 update({s:0,seconds:0,dawn:0,wet:.6,quality:1,motion:1});
 return {u,update};
}
export type RidgeAir=ReturnType<typeof createAir>;
export const daybreak=(s:number)=>smooth(.05+.96*s/summit);
export const surveyGLSL=/* glsl */`
uniform mat4 rSurvey;
uniform float rEstuary;
vec3 ridgeEye(){return (rSurvey*vec4(cameraPosition,1.)).xyz;}
`;
export const airGLSL=surveyGLSL+/* glsl */`
uniform vec3 rSun,rKey,rSky,rHaze,rRose;
uniform float rDawn,rFog,rClock,rWet;
vec3 ridgeMist(vec3 direction){
  float scatter=clamp(dot(direction,rSun),0.,1.);
  return mix(rHaze,rRose,pow(scatter,6.)*(.169+.571*rDawn));
}
vec3 ridgeFog(vec3 rgb,vec3 p){
  vec3 delta=p-ridgeEye();
  float d=max(.01,length(delta));
  float k=rFog*d*mix(1.27,.86,smoothstep(-100.,120.,delta.y));
  return mix(rgb,ridgeMist(delta/d),1.-exp(-k*k));
}
`;
