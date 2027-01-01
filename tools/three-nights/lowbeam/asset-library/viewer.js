// This bundle is loaded on demand. Every image and interactive view uses
// the same factories and cameras. There is no persistent animation loop.
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createFilm } from '../../../../src/prototypes/lowbeam/film.ts';
import { layerStar } from '../../../../src/prototypes/lowbeam/sky.ts';
import { pavementTexture } from '../../../../src/prototypes/lowbeam/road.ts';
import { defaults } from '../../../../src/prototypes/lowbeam/preferences.ts';
import { roadLighting, prepareLight } from '../../../../src/prototypes/lowbeam/probes.ts';
import { allLinks as links } from '../../../../src/prototypes/lowbeam/freeway/layout/index.ts';
import { createOverlook, prepareOverlook } from '../../../../src/prototypes/lowbeam/freeway/overlook/index.ts';
import { createWorkshop, prepareWorkshop } from '../../../../src/prototypes/lowbeam/freeway/workshop/index.ts';
import { createWaysides, prepareWaysides } from '../../../../src/prototypes/lowbeam/freeway/waysides/index.ts';
import { nightFog, nightDensity } from '../../../../src/prototypes/lowbeam/freeway/view.ts';
import { createCity, prepareCity } from '../../../../src/prototypes/lowbeam/freeway/city/index.ts';
import { createSurface, prepareSurface } from '../../../../src/prototypes/lowbeam/freeway/surface/index.ts';
import { createBridges, prepareBridges } from '../../../../src/prototypes/lowbeam/freeway/bridges/index.ts';
import { createStations, prepareStations } from '../../../../src/prototypes/lowbeam/freeway/stations/index.ts';
import { createGates, prepareGates } from '../../../../src/prototypes/lowbeam/freeway/gates/index.ts';
import { createSigns, prepareSigns } from '../../../../src/prototypes/lowbeam/freeway/signs/index.ts';
import { createFleet } from '../../../../src/prototypes/lowbeam/fleet/index.ts';
import { createCoupe } from '../../../../src/prototypes/lowbeam/cars/index.ts';
import { createIbis } from '../../../../src/prototypes/lowbeam/cars/ibis.ts';
import { createTobi } from '../../../../src/prototypes/lowbeam/cars/tobi.ts';
import { createRival } from '../../../../src/prototypes/lowbeam/cars/rival.ts';
import { createCockpit } from '../../../../src/prototypes/lowbeam/cockpit/index.ts';
import { createRegular } from '../../../../src/prototypes/lowbeam/regulars/index.ts';
import { drivers } from '../../../../src/prototypes/lowbeam/drive.ts';
import { models,finish } from '../../../../src/prototypes/lowbeam/chassis.ts';
import { mountain } from './pass.js';
import { harbour } from './harbour.js';
import { createQ6 } from '../../../../src/prototypes/lowbeam/identity/q6/index.ts';
export { survey } from './survey.js';

const opt=defaults();
async function freeway() {
  const scene=new T.Scene();
  scene.background=new T.Color(nightFog);
  scene.fog=new T.FogExp2(nightFog,nightDensity);
  const grain=pavementTexture();
  const sky=layerStar(scene,grain);
  const layers=[];
  for (const [name,prepare,create] of [
    ['surface',prepareSurface,createSurface],['bridges',prepareBridges,createBridges],
    ['city',prepareCity,createCity],['signs',prepareSigns,createSigns],
    ['gates',prepareGates,createGates],['stations',prepareStations,createStations],
    ['waysides',prepareWaysides,createWaysides],['workshop',prepareWorkshop,createWorkshop],
    ['overlook',prepareOverlook,createOverlook]
  ]) {
    await prepare();
    const first=scene.children.length;
    const model=create(scene,grain);
    layers.push({name,model,objects:scene.children.slice(first)});
  }
  const ground=layers[0].model;
  const road=scene.getObjectByName('Wearing course, thermoplastic and inlaid studs');
  return {
    scene,
    draw(camera,row,pose,isolated) {
      const link=links[pose.link??0],s=pose.s??40;
      const drive={road:link,s,x:pose.x??-2.4,car:0,yaw:0,brake:0,speed:0};
      if(pose.shutter!=null)drive.freeway={link,visit:{shutter:pose.shutter}};
      const view={link,s,drive,quality:2,wet:opt.wet,seconds:pose.seconds??0,motion:1};
      const subject=row.source.split('/')[1];
      sky.update(camera,view.seconds);
      for(const layer of layers){
        const visible=!isolated||layer.name===subject;
        for(const obj of layer.objects)obj.visible=visible;
        if(visible)layer.model.update(view,camera);
      }
      // The gallery has no player car. Hide its contact darkening after the
      // projector has selected the nearby lamps for this road station.
      if(road)road.material.uniforms.origin.value.y=500;
      return (!isolated||subject==='surface')?ground.glaze.draw:undefined;
    },
    dispose(){
      for(const {model} of layers)model.dispose();
      sky.dispose();grain.dispose();
    }
  };
}

async function studio(renderer) {
  await prepareLight();
  const probes=roadLighting(renderer);
  const scene=new T.Scene();
  scene.background=new T.Color(0x252e3b);
  scene.environment=probes.env.texture;
  scene.environmentIntensity=.73;
  const key=new T.DirectionalLight(0xfff1dc,2.34);
  key.position.set(2,3,-1);
  const edge=new T.DirectionalLight(0x9ec7ff,1.59);
  edge.position.set(-1,2,2);
  scene.add(key,edge,new T.HemisphereLight(0xe4efff,0x584a40,1.5));
  const fleet=createFleet(scene,1);
  let model,last;
  return {
    scene,
    draw(camera,row,pose) {
      if(row.id===last){
        if(row.scene==='phone')model.pose(pose.open);
        if(row.scene==='car'){
          if(pose.wing)model.setSpoiler(pose.wing);
          if(pose.livery)model.setLivery(pose.livery);
          if(pose.rim)model.setRims(pose.rim);
        }
        return;
      }
      model?.dispose();model=null;
      last=row.id;
      if(row.scene!=='fleet')fleet.update([],0);
      if(row.scene==='phone'){
        model=createQ6();model.pose(pose.open);scene.add(model.root);return;
      }
      if(row.scene==='regular'){
        model=createRegular(row.model);
        scene.add(model.root);
        for(let i=1;i<19;i++)model.update(1/30,i/30,camera.position,1,row.id==='RG-07'?1:0);
        return;
      }
      if(row.scene==='cockpit'){
        model=createCockpit(models[row.model].code);
        scene.add(model.root);
        model.update(.025,{rpm:4220,speed:23,throttle:.53,brake:0,gear:3,steer:.06,boost:.45,
          light:.97,tunnel:0,shake:0,aspect:16/9,paint:finish(row.model).paint});
        return;
      }
      if(row.scene==='fleet'){
        const paint=[0xc95832,0x90acbd,0xf5ad29,0xa4b3b1,0x80a1be,0xdab987][row.model];
        fleet.update([{matrix:new T.Matrix4(),kind:row.model,paint,light:.86,brake:0,speed:0}],0);
        return;
      }
      if(row.scene==='rival')model=createRival(drivers[row.model].paint);
      else{
        const stock=finish(row.model);
        model=[createCoupe,createIbis,createTobi][row.model](stock.paint);
        model.setPlate(stock.plate);
        model.setDriver(!!row.driver);
        model.setRims(pose.rim??['silver','bronze','dark'][stock.rims]);
        model.setSpoiler(pose.wing??['clean','street','circuit','touring'][stock.wing]);
        model.setLivery(pose.livery??['plain','pinstripe','works'][stock.livery]);
        model.setBuild(stock.upgrades);
        model.setWear(...(row.wear?[.68,.56,.55]:[0,0,0]));
        if(row.hood)model.setHood(1);
        if(row.door)model.setDoor(1);
      }
      scene.add(model.root);
      model.update(0,0,0,0,0);
    },
    dispose(){
      model?.dispose();fleet.dispose();probes.env.dispose();probes.inside.dispose();
      scene.environment=null;
    }
  };
}

export function createInspector({capture=false,width=1440}={}) {
  const renderer=new T.WebGLRenderer({antialias:true,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
  const gl=renderer.getContext(), ext=gl.getExtension('WEBGL_debug_renderer_info');
  const gpu=ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
  if(capture&&!/D3D11|Direct3D11/i.test(gpu))throw Error('Capture requires hardware D3D11, got '+gpu);
  const canvas=renderer.domElement;
  const film=createFilm(renderer);
  renderer.setSize(width,Math.round(width*9/16),false);
  film.resize(width,Math.round(width*9/16),2);
  const camera=new T.PerspectiveCamera(54,16/9,.08,1800);
  const controls=new OrbitControls(camera,canvas);
  controls.enableDamping=false;
  controls.zoomSpeed=1.1;
  const worlds=new Map();
  let world,row,pose,frame=0,isolated=false,boost=false;
  function draw(){
    if(!world)return;
    const distance=camera.position.distanceTo(controls.target);
    camera.near=row.scene==='phone'?8:world!==worlds.get('studio')?Math.min(.18,Math.max(.015,distance/65)):.012;
    camera.far=row.scene==='pass'?2600:1800;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const pavement=world.draw(camera,row,pose,isolated);
    // The phone's display and enamel use display-referred colours in the
    // game. Avoid feeding those pixels through the highway's bloom pass.
    if(row.scene==='phone'&&!boost){renderer.setRenderTarget(null);renderer.render(world.scene,camera);return;}
    film.draw(world.scene,camera,{rush:0,impact:0,boost:0,grainTime:0,exposure:opt.exposure*(pose.exposure??1)*(boost?1.8:1),
      bloom:opt.bloom,retro:0,cockpit:false,focusX:.5,focusY:.5,pavement});
  }
  function request(){
    if(!capture&&!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});
  }
  function reset(){
    camera.fov=pose.fov;
    camera.position.fromArray(pose.eye);
    controls.target.fromArray(pose.target);
    const distance=camera.position.distanceTo(controls.target);
    controls.minDistance=Math.max(row.scene==='phone'?18:.03,distance/200);
    controls.maxDistance=Math.max(10,distance*5);
    controls.update();
    draw();
  }
  async function show(subject,index=0){
    const worldsByType={
      freeway,pass:mountain,harbour:()=>harbour(renderer,opt,film.hdr),studio:()=>studio(renderer)
    };
    const type=Object.hasOwn(worldsByType,subject.scene)?subject.scene:'studio';
    if(!worlds.has(type))worlds.set(type,await worldsByType[type]());
    world=worlds.get(type);
    row=subject;
    pose=subject.views[index];
    isolated=boost=false;
    reset();
  }
  function move(factor){
    const d=T.MathUtils.clamp(controls.getDistance()*factor,controls.minDistance,controls.maxDistance);
    camera.position.sub(controls.target).setLength(d).add(controls.target);
    controls.update();
  }
  controls.addEventListener('change',request);
  return {canvas,gpu,show,reset,move,
    layer(value){isolated=value;request();},
    light(value){boost=value;request();},
    coordinates(){
      const rounded=v=>v.toArray().map(n=>+n.toFixed(4));
      return {eye:rounded(camera.position),target:rounded(controls.target),fov:camera.fov,isolated,boost};
    },
    jpeg(){
      if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error while capturing '+row.id);
      return canvas.toDataURL('image/jpeg',.94).split(',')[1];
    },
    dispose(){
      cancelAnimationFrame(frame);
      controls.dispose();
      for(const instance of worlds.values())instance.dispose();
      worlds.clear();film.dispose();renderer.dispose();renderer.forceContextLoss();
    }
  };
}
