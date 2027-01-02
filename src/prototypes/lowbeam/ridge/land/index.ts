import * as T from 'three';
import type {RidgeAir,RidgeView} from '../air.ts';
import {finish,type TreeShade} from './finish.ts';
import {grain} from './grain.ts';
import {drawSheet} from './render.ts';
import {rocks} from './rocks.ts';
import {Skyline} from './surface.ts';
import {survey} from '../forest/prepare.ts';
import {terrain} from './terrain.ts';

export {ground} from './height.ts';
export type {TreeShade} from './finish.ts';

function* build(tidal:boolean){
  const sky=new Skyline();
  const land=yield* terrain(sky,tidal);
  const rock=yield* rocks(sky,tidal);
  const slopes=yield* land.finish(sky);
  const stone=yield* rock.finish(sky);
  return {slopes,stone,mask:sky.mask};
}

// The coastal and dawn surveys share textures. Geometry is prepared on
// demand and can coexist when returning to the port after a mountain run.
const textures=survey(grain),hill=survey(()=>build(false)),coast=survey(()=>build(true));
export async function prepareLand(tidal=false){
  const landscape=tidal?coast:hill;
  await Promise.all([landscape.prepare(),textures.prepare()]);
  return landscape.get().slopes;
}
export function createLand(scene:T.Scene,air:RidgeAir,trees?:TreeShade){
  const {slopes,stone,mask}=(air.u.rEstuary.value?coast:hill).get();
  const surface=finish(air,textures.get(),trees);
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
