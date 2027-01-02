import { preparePlazas,createPlazas } from '../parking-area/index.ts';
import { layover } from '../parking-area/motors.ts';
import { streetWalk } from './foot/index.ts';
import { refreshments } from './foot/in-hand.ts';
import { walkSite } from './foot/deck.ts';
import * as T from 'three';
import type { Drive, Profile } from '../drive.ts';
import type { Options } from '../preferences.ts';
import type { PhotoCamera } from '../photo-camera.ts';
import { clamp, smooth } from '../route.ts';
import { spec } from '../settings.ts';
import { visibility } from '../sight.ts';
import { createFleet, type FleetCar } from '../fleet/index.ts';
import { createWeather } from '../weather/index.ts';
import { layerStar } from '../sky.ts';
import { createSurface, prepareSurface } from './surface/index.ts';
import { createBridges, prepareBridges } from './bridges/index.ts';
import { createCity, prepareCity } from './city/index.ts';
import { createSigns, prepareSigns } from './signs/index.ts';
import { createGates, prepareGates } from './gates/index.ts';
import { createStations, prepareStations } from './stations/index.ts';
import {callRecovery} from './recovery.ts';
import {viewDelay} from '../presentation.ts';
import {prepareOverlook,createOverlook} from './overlook/index.ts';
import {prepareWorkshop,createWorkshop} from './workshop/index.ts';
import {prepareWaysides,createWaysides} from './waysides/index.ts';
import { openService } from './service.ts';
import { nightDensity, nightFog, type FreewayView } from './view.ts';
import type { Reflector } from '../ridge/glaze.ts';
import { spur } from './spur.ts';
import { cruiseLinks,pass } from './layout/pass.ts';
import { startLink, reverseId } from './layout/index.ts';
import type { TrafficCar } from './traffic/index.ts';
import { Journey } from './journey.ts';
import { openMap } from './map/index.ts';

export async function prepareFreeway(progress?:(fraction:number)=>void){
  const jobs=[prepareSurface(),prepareBridges(),prepareCity(),prepareSigns(),prepareGates(),
    prepareStations(),prepareWorkshop(),prepareOverlook(),prepareWaysides(),preparePlazas()];
  let complete=0;
  await Promise.all(jobs.map(async job=>{
    await job;
    progress?.(++complete/jobs.length);
  }));
}

export function createFreeway(grain:T.Texture,probes:{outside:T.Texture;inside:T.Texture}){
  const scene=new T.Scene();
  scene.background=new T.Color(0x111823);
  scene.fog=new T.FogExp2(nightFog,nightDensity);
  scene.environment=probes.outside;
  const sky=layerStar(scene,grain);
  const ambient=new T.HemisphereLight(0xb6cbff,0x39344b,.32);
  const moon=new T.DirectionalLight(0x95b7ff,.38);
  moon.position.set(-40,46,-58);
  // Keep the same lighting program as the cars in the original harbour.
  // The nearest three fixtures light the paint, the fourth is a low bounce.
  const lamps=Array.from({length:3},()=>new T.PointLight(0xffbd6c,0,26,2));
  const bounce=new T.PointLight(0xff7628,0,5,2);
  scene.add(ambient,moon,...lamps,bounce);
  const surface=createSurface(scene,grain);
  const overlook=createOverlook(scene,grain);
  const layers=[surface,createBridges(scene,grain),createCity(scene,grain),
    createSigns(scene,grain),createGates(scene,grain),createStations(scene,grain),
    createWorkshop(scene,grain),overlook,createWaysides(scene,grain),createPlazas(scene,grain)];
  const here=new T.Vector3(),tangent=new T.Vector3(),dummy=new T.Group();
  const weather=createWeather(scene,undefined,true);
  const cars=new WeakMap<TrafficCar,FleetCar>();
  const traffic=createFleet(scene,224);
  const addParked=layover();
  const drinks=refreshments(scene,grain);
  const visible:FleetCar[]=[];
  let shells:FleetCar[]=visible;
  const gate=pass.at(0);
  let mountain:ReturnType<typeof import('./mountain/index.ts').createMountain>|undefined;
  let loading:Promise<void>|undefined,disposed=false,onPass=false;
  function prepareMountain(){
    return loading??=(async()=>{
      const area=await import('./mountain/index.ts');
      if(disposed)return;
      const field=await area.prepareMountain();
      if(!disposed)mountain=area.createMountain(scene,grain,surface.stock,field);
    })();
  }
  const draw:Reflector=(...args)=>onPass&&mountain?mountain.glaze.draw(...args):surface.glaze.draw(...args);

  function lighting(d:Drive,camera:T.PerspectiveCamera){
    const road=d.road,inside=road.enclosure(d.s);
    if(overlook.lamps)here.copy(camera.position);
    else road.at(d.s,d.x,.8,here);
    let level=0;
    for(let i=0;i<lamps.length;i++){
      const light=lamps[i],fixture=overlook.lamps?.[i]??(d.freeway!.mountain?mountain?.lights[i]:surface.lights[i]);
      if(!fixture){light.intensity=0;continue;}
      const distance=fixture.position.distanceTo(here);
      const attenuation=1-smooth((distance-10)/14);
      level=Math.max(level,attenuation*fixture.power/(distance*distance+40));
      light.position.copy(fixture.position);
      light.color.copy(fixture.color);
      light.intensity=spec['key.power']*fixture.power*attenuation;
    }
    level=clamp(level);
    road.at(d.s+.9,(d.x<0?-1:1)*d.width,1.04,bounce.position);
    bounce.intensity=(1.3+level*4)*spec['key.power'];
    ambient.intensity=(.195-.118*inside)*spec['key.ambient'];
    moon.intensity=.21*(1-inside);
    scene.environment=inside>.45?probes.inside:probes.outside;
    scene.environmentRotation.y=-road.frame(d.s).yaw;
    scene.environmentIntensity=spec['key.reflection']*(.53+.24*level-.21*Math.sin(inside*Math.PI));
    sky.update(camera,d.clock);
    return level;
  }

  function update(d:Drive,camera:T.PerspectiveCamera,opt:Options,dt:number,
    rear:boolean,chaseX:number,chaseBack:number,orbit?:PhotoCamera,meet?:FreewayView['meet']){
    const trip=d.freeway!;
    const view:FreewayView={link:trip.link,s:trip.s,seconds:d.clock,drive:d,quality:opt.quality,wet:opt.wet,motion:opt.motion,meet};
    for(const layer of layers)layer.update(view,camera);
    // Build the ridge only on a trip heading into its district. Even at
    // 300 km/h there are 30 seconds before the first visible foothills.
    if(!loading&&(trip.mountain||camera.position.distanceToSquared(gate)<4250**2))
      void prepareMountain().catch(e=>console.error('Nami Pass',e));
    mountain?.update(view,camera);
    onPass=trip.mountain&&trip.s>=spur.lead-200;
    const level=lighting(d,camera);
    const delay=viewDelay(d);
    const player={link:trip.link,s:trip.s,speed:d.roadSpeed,x:d.x};
    visible.length=0;
    // Evaluate the actual deck for every vehicle, including unconnected
    // roads that pass high above us. Only adjacent traffic can occlude us.
    for(const v of trip.flow.nearby){
      const motion=v.speed+(v.shove??0);
      const station=Math.max(0,v.s-motion*delay);
      v.link.at(station,v.x,.009,dummy.position);
      const dist=dummy.position.distanceToSquared(camera.position);
      if(dist>745**2)continue;
      let opacity=1;
      if(dist<40**2){
        const near=trip.flow.sample(v,player);
        if(near){
          if(orbit?.occluded(d.s+near.dz,near.x,v.wide,v.long))continue;
          if(!orbit&&chaseBack)opacity=visibility(rear?-near.dz:near.dz,near.x,v.wide,v.long,d.x,chaseX,chaseBack);
        }
      }
      if(opacity<.003)continue;
      v.link.tangent(station,tangent);
      dummy.rotation.set(Math.asin(tangent.y),Math.atan2(-tangent.x,-tangent.z)-v.indicator*.052-(v.kick??0)*.033,(v.kick??0)*.013,'YXZ');
      dummy.updateMatrix();
      let item=cars.get(v);
      if(!item){
        item={matrix:new T.Matrix4(),kind:v.kind,paint:v.paint,light:0,brake:0,speed:0};
        cars.set(v,item);
      }
      item.visibility=opacity;
      item.light=.36+.42*v.link.enclosure(v.s);
      item.speed=motion;
      item.id=v.id;item.signal=v.signal;
      item.brake=v.brake;
      item.matrix.copy(dummy.matrix);
      visible.push(item);
    }
    surface.setFleet(visible);
    shells=addParked(visible,camera.position);
    traffic.update(shells,d.clock,camera.position,opt.wet);
    weather.update(d,dt,camera,opt,false);
    return level;
  }
  return {
    shadows(renderer:T.WebGLRenderer,view:T.PerspectiveCamera,d:Drive,quality:number,hero:T.Group){
      surface.shadows.draw(renderer,view,d,quality,surface.lights,hero,shells);
    },
    scene,update,visible,drinks,streetWalk,walkSite,glaze:{draw},prepareMountain,openMap,openService,callRecovery,
    createTrip:(p:Profile,returnSide=false)=>new Journey(cruiseLinks,returnSide?reverseId(startLink):startLink,p),
    dispose(){
      disposed=true;mountain?.dispose();
      for(const layer of layers)layer.dispose();
      drinks.dispose();traffic.dispose();weather.dispose();sky.dispose();
      scene.remove(ambient,moon,...lamps,bounce);
      scene.environment=null;
    }
  };
}
