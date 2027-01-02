import * as T from 'three';
import type {RidgeAir,RidgeView} from '../air.ts';
import {batches} from './batches.ts';
import {plots,type Plots} from './plots.ts';
import {materials} from './leaves.ts';
import {forestShade,occlusion} from './shade.ts';
import {inventory} from './stands.ts';
import trees from './canopy.webp?url';
import rindUrl from './rind.webp?url';

export {forestShadows} from './stands.ts';
export {forestShade,forestShadeGLSL} from './shade.ts';

function read(url:string){
  const img=new Image();
  img.src=url;
  return {img,ready:img.decode()};
}
function load(){
  const leaves=read(trees);
  const bark=read(rindUrl);
  return {leaves,bark,ready:Promise.all([leaves.ready,bark.ready])};
}
let images:ReturnType<typeof load>|undefined;
let pending:Promise<void>|undefined;
let users=0;
async function preparePlants(){
  await inventory.prepare();
  await occlusion.prepare();
  await plots.prepare();
}
export function prepareForest():Promise<void>{
  const art=images??=load();
  return pending??=Promise.all([art.ready,preparePlants()]).then(()=>{}).catch(error=>{
    if(images===art){images=undefined;pending=undefined;}
    throw error;
  });
}
export function createForest(scene:T.Scene,air:RidgeAir,planted?:Plots){
  const art=images??=load();
  const {leaves,bark}=art;
  const atlas=new T.Texture(leaves.img),rind=new T.Texture(bark.img);
  atlas.name='Nami · foliage';atlas.premultiplyAlpha=true;
  rind.name='Nami · cedar bark';
  rind.wrapS=rind.wrapT=T.RepeatWrapping;
  let disposed=false;
  if(leaves.img.complete&&bark.img.complete){
    atlas.needsUpdate=rind.needsUpdate=true;
  }else{
    void art.ready.then(()=>{
      if(!disposed)atlas.needsUpdate=rind.needsUpdate=true;
    }).catch(error=>{if(!disposed)console.error('Nami forest textures',error);});
  }
  const group=new T.Group();
  group.name='Nami · cedar forest';
  const shaders=materials(air,atlas,rind);
  const field=batches(group,shaders.material,planted);
  const eye=new T.Vector3();
  scene.add(group);
  users++;
  function update(view:RidgeView,camera:T.PerspectiveCamera,primary=camera){
    const q=view.quality;
    shaders.setCamera(primary);
    shaders.reach.value=q===0?34:q===1?48:68;
    shaders.edge.value=q===0?39:q===1?62:87;
    shaders.wind.value=view.motion;
    shaders.samples.value=q>1?1:0;
    field.update(camera.getWorldPosition(eye),shaders.reach.value,shaders.edge.value,camera);
  }
  function dispose(){
    if(disposed)return;
    disposed=true;
    group.removeFromParent();field.dispose();
    shaders.dispose();atlas.dispose();rind.dispose();
    if(--users===0){
      forestShade().dispose();
      plots.reset();occlusion.reset();inventory.reset();
      images=undefined;pending=undefined;
    }
  }
  return {update,dispose};
}
