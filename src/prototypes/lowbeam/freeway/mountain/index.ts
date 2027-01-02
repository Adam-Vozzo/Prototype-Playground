import * as T from 'three';
import { createAir,type RidgeView } from '../../ridge/air.ts';
import { createPavement,frontage } from '../../ridge/asphalt.ts';
import { createForest,prepareForest,forestShade,forestShadeGLSL } from '../../ridge/forest/index.ts';
import { groundForest } from '../../ridge/forest/roots.ts';
import { plots,type Plots } from '../../ridge/forest/plots.ts';
import { survey as prepare } from '../../ridge/forest/prepare.ts';
import { createGlaze } from '../../ridge/glaze.ts';
import { createHamlet,prepareHamlet } from '../../ridge/hamlet/index.ts';
import { kite } from '../../ridge/kite.ts';
import { createLand,prepareLand } from '../../ridge/land/index.ts';
import { ridge,apron } from '../../ridge/route.ts';
import { survey } from '../../ridge/shade.ts';
import { createShoulder,prepareShoulder } from '../../ridge/shoulder.ts';
import { createSigns } from '../../ridge/signs.ts';
import { steel } from '../../ridge/steel.ts';
import { localPass,toCity,toPass } from '../layout/pass.ts';
import { nightDensity,nightFog,seaLevel,type FreewayView } from '../view.ts';
import { spur } from '../spur.ts';
import type { Emitter } from '../surface/plan.ts';
import { approach } from './approach.ts';
import { fishingPort } from './inlet.ts';

export async function prepareMountain(){
  const [slopes]=await Promise.all([prepareLand(true),prepareForest(),prepareShoulder(),prepareHamlet()]);
  const field=prepare(()=>groundForest(slopes,plots.get(),seaLevel-toCity.elements[13]));
  await field.prepare();
  return field.get();
}

// One world, including the rear-view mirrors. The pass's local map frame keeps
// small details precise. Only the CPU selectors need a second, local eye.
export function createMountain(scene:T.Scene,grain:T.Texture,stock:T.DataArrayTexture,field:Plots){
  const root=new T.Scene();
  root.matrixAutoUpdate=false;
  root.name='Nami / north of Tern Point';
  root.matrix.copy(toCity);
  const air=createAir(),u=air.u;
  u.rSurvey.value.copy(toPass);
  u.rEstuary.value=1;
  const forest=createForest(root,air,field);
  const land=createLand(root,air,{map:forestShade(),glsl:forestShadeGLSL});
  const houses=createHamlet(root,air);
  const shore=fishingPort(root);
  const surface=createPavement(root,air,grain,survey());
  const glaze=createGlaze(surface.mesh.geometry,grain,u.rWet,undefined,toCity);
  const paint=steel(air,grain,surface.lights);
  const span=kite(root,paint);
  const edge=createShoulder(root,paint,true);
  const signs=createSigns(root,air,surface.lights,paint,true);
  const ends=approach(scene,grain,stock);
  const fixtures:Emitter[]=frontage.map(([s,x,h,c])=>({
    position:ridge.at(s,x,h).applyMatrix4(toCity),color:new T.Color(c),power:h>6?110:42
  }));
  fixtures.push(...ends.lamps);
  const lights:Emitter[]=[];
  const eye=new T.PerspectiveCamera(),car=new T.Vector3();
  const state:RidgeView={s:-apron,seconds:0,wet:0,dawn:0,motion:1,quality:1};
  scene.add(root);
  root.visible=false;
  function update(view:FreewayView,camera:T.PerspectiveCamera){
    const current=view.link.id===spur.road;
    const s=state.s=current?Math.max(-apron,localPass(view.s)):-apron;
    ends.update(view,camera);
    lights.length=0;
    root.visible=current||camera.position.distanceToSquared(ends.origin)<1740**2;
    if(!root.visible)return;
    state.wet=view.wet;state.seconds=view.seconds;state.motion=view.motion;state.quality=view.quality;
    air.update(state);
    u.rSky.value.setRGB(.039,.052,.084);
    u.rKey.value.setRGB(.014,.019,.033);
    u.rHaze.value.setHex(nightFog).multiplyScalar(.58);
    u.rRose.value.setRGB(.009,.013,.022);
    u.rSun.value.set(-.56,.58,-.6).normalize();
    u.rFog.value=nightDensity+.00053*Math.exp(-(((s-3350)/434)**2));
    camera.updateMatrixWorld();
    eye.copy(camera,false);
    eye.matrixWorld.multiplyMatrices(toPass,camera.matrixWorld);
    eye.matrixWorld.decompose(eye.position,eye.quaternion,eye.scale);
    eye.updateMatrixWorld(true);
    forest.update(state,eye,camera);
    land.update(state,eye);
    houses.update(state,eye,camera);
    shore.update(eye.position,view.seconds*view.motion);
    edge.update(s);
    const at=current?localPass(view.s):-apron;
    surface.update(view.drive,ridge,at,current);
    view.link.at(view.s,view.drive.x,.8,car);
    for(const light of fixtures)if(light.position.distanceToSquared(car)<28**2)lights.push(light);
    lights.sort((a,b)=>a.position.distanceToSquared(car)-b.position.distanceToSquared(car));
  }
  return {update,glaze,lights,dispose(){
    shore.dispose();root.removeFromParent();
    ends.dispose();glaze.dispose();
    signs.dispose();edge.dispose();span.dispose();paint.dispose();
    surface.dispose();forest.dispose();land.dispose();houses.dispose();
  }};
}
