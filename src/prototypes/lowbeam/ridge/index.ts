import * as T from 'three';
import type {Drive} from '../drive.ts';
import type {Options} from '../preferences.ts';
import {smooth,clamp} from '../route.ts';
import {createPassFinish} from '../cars/pass.ts';
import {createWeather} from '../weather/index.ts';
import {createAir,daybreak,type RidgeView} from './air.ts';
import {createShoulder,prepareShoulder} from './shoulder.ts';
import {createGlaze} from './glaze.ts';
import {createSigns} from './signs.ts';
import {kite} from './kite.ts';
import {steel} from './steel.ts';
import {ridge,descent} from './route.ts';
import {createPavement,frontage} from './asphalt.ts';
import {makeSun,survey} from './shade.ts';
import {createLand,prepareLand} from './land/index.ts';
import {createHorizon,prepareHorizon} from './horizon/index.ts';
import {createHamlet,prepareHamlet} from './hamlet/index.ts';
import {createForest,prepareForest,forestShade,forestShadeGLSL} from './forest/index.ts';

export function preparePass(){
 return Promise.all([prepareHorizon(),prepareHamlet(),prepareShoulder(),prepareLand(),prepareForest()]);
}
export function createPass(grain:T.Texture,reflection:T.Texture|null){
 const scene=new T.Scene();
 scene.name='Nami Pass';
 const fog=new T.FogExp2(0x596987,.0015);
 scene.fog=fog;
 scene.environment=reflection;
 const air=createAir(),u=air.u;
 const lights=makeSun(scene);
 const horizon=createHorizon(scene,air);
 const forest=createForest(scene,air);
 const finish=createPassFinish(air,forestShade(),horizon.sheet);
 const land=createLand(scene,air,{map:forestShade(),glsl:forestShadeGLSL});
 const hamlet=createHamlet(scene,air);
 const shade=survey();
 const surface=createPavement(scene,air,grain,shade);
 const glaze=createGlaze(surface.mesh.geometry,grain,air.u.rWet);
 const paint=steel(air,grain,surface.lights);
 const span=kite(scene,paint);
 const edge=createShoulder(scene,paint);
 const signs=createSigns(scene,air,surface.lights,paint);
 const ascentFX=createWeather(scene,ridge),returnFX=createWeather(scene,descent);
 const lamps=frontage.map(([s,x,h,color])=>({s,position:ridge.at(s,x,h),color}));
 let level=.4;
 const state:RidgeView={s:0,wet:0,seconds:0,dawn:0,motion:1,quality:1};
 function update(d:Drive,camera:T.PerspectiveCamera,opt:Options){
   const road=d.rally!.road;
   const s=road.world(d.s);
   // The first run climbs out of the blue hour. The return trip starts up
   // on the open ridge and plunges into the forest after the sun clears it.
   const rise=road.descending?.91+.09*(1-s/6000):daybreak(s);
   state.s=s;state.wet=opt.wet;state.seconds=d.clock;state.dawn=rise;state.quality=opt.quality;state.motion=opt.motion;
   air.update(state);
   horizon.update(state,camera);land.update(state,camera);hamlet.update(state,camera);forest.update(state,camera);
   surface.update(d);edge.update(s);
   const x=road.descending?-d.x:d.x;
   const [fill,top]=shade(s,x);
   const sunlit=smooth((u.rSun.value.y-top+.049)/.113);
   const warm=smooth((rise-.2)*1.25);
   lights.sun.color.copy(u.rKey.value).multiplyScalar(1.48);
   lights.sun.position.copy(u.rSun.value);lights.sun.intensity=sunlit*1.65;
   lights.dome.color.copy(u.rSky.value).multiplyScalar(2.);
   lights.dome.intensity=fill*(.64+warm*.52);
   fog.color.copy(u.rHaze.value);fog.density=u.rFog.value;
   scene.environmentIntensity=.28*fill+.067*sunlit;
   scene.environmentRotation.y=-road.frame(d.s).yaw;
   for(const point of lights.windows)point.intensity=0;
   level=clamp(.22+.32*fill+.4*warm*sunlit);
   let i=0;
   for(const lamp of lamps){
     const a=Math.abs(lamp.s-s);
     if(a>18)continue;
     const light=lights.windows[i++];
     light.position.copy(lamp.position);light.color.set(lamp.color);
     light.intensity=56*smooth((18-a)*.16);
     level+=.29*smooth((12-a)/10);
   }
   return Math.min(1,level);
 }
 function weather(d:Drive,dt:number,camera:T.PerspectiveCamera,opt:Options){
   const down=!!d.rally?.road.descending;
   (down?ascentFX:returnFX).hide();
   (down?returnFX:ascentFX).update(d,dt,camera,opt,false);
 }
 return {update,scene,air,weather,state,surface,finish,glaze,dispose(){
    glaze.dispose();
    finish.dispose();
    signs.dispose();edge.dispose();span.dispose();paint.dispose();
    surface.dispose();ascentFX.dispose();returnFX.dispose();
    forest.dispose();land.dispose();horizon.dispose();hamlet.dispose();
    scene.environment=null;scene.clear();
 }};
}
