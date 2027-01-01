import * as T from 'three';
import type {RidgeAir,RidgeView} from '../air.ts';
import {finish,type TreeShade} from './finish.ts';
import {grain} from './grain.ts';
import {drawSheet} from './render.ts';
import {rocks} from './rocks.ts';
import {Skyline} from './surface.ts';
import {terrain} from './terrain.ts';

export {ground} from './height.ts';
export type {TreeShade} from './finish.ts';

function* build(){
  const sky=new Skyline();
  const land=yield* terrain(sky);
  const rock=yield* rocks(sky);
  const slopes=yield* land.finish(sky);
  const stone=yield* rock.finish(sky);
  const maps=yield* grain();
  return {slopes,stone,maps,mask:sky.mask};
}
type Built=ReturnType<typeof build> extends Generator<void,infer B>?B:never;
let prepared:Built|undefined,pending:Promise<void>|undefined;

async function load(){
  const scheduler=(globalThis as {scheduler?:{yield?:()=>Promise<void>}}).scheduler;
  const work=build();
  let start=performance.now();
  for(;;){
    const step=work.next();
    if(step.done){prepared=step.value;return;}
    if(performance.now()-start>6){
      if(scheduler?.yield)await scheduler.yield();
      else await new Promise<void>(resolve=>setTimeout(resolve,0));
      start=performance.now();
    }
  }
}
export function prepareLand():Promise<void>{
  return pending??=load().catch(error=>{pending=undefined;throw error;});
}
export function createLand(scene:T.Scene,air:RidgeAir,trees?:TreeShade){
  if(!prepared)throw Error('Await prepareLand() before creating Nami Pass');
  const {slopes,stone,maps,mask}=prepared;
  const surface=finish(air,maps,trees);
  const hills=drawSheet(scene,slopes,mask,surface.material,'Nami / folded headlands');
  const crags=drawSheet(scene,stone,mask,surface.material,'Nami / jointed basalt');
  const clip=new T.Frustum(),vp=new T.Matrix4();
  return {
    update(view:RidgeView,camera:T.PerspectiveCamera){
      camera.updateMatrixWorld();
      clip.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      surface.quality.value=view.quality;
      hills.select(camera.position,clip,view.quality);
      crags.select(camera.position,clip,view.quality);
    },
    dispose(){hills.dispose();crags.dispose();surface.dispose();},
  };
}
