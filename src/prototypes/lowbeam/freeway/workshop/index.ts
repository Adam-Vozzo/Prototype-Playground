import * as T from 'three';
import { models } from '../../chassis.ts';
import { allLinks } from '../layout/index.ts';
import { placeSites, type Roadside } from '../service-sites.ts';
import { Shop } from './profiles.ts';
import { bake, fittings } from './light.ts';
import { wearMap } from './wear.ts';
import type { FreewayLayer } from '../view.ts';
import { workshop } from '../visit.ts';
import { hall } from './hall.ts';
import { closeWork, equipment } from './equipment.ts';
import { paint } from './print.ts';
import { curtains, middle, rig } from './shutter.ts';
import { fragmentShader, vertexShader } from './finish.ts';
import { apron, windowLight } from './spill.ts';

// X is station relative to the middle of the stop, +Z faces the road.
// Keep paint, indices and UVs common. Each deck has its own vertical curve
// and live door positions, so it needs an independent position attribute.
function install(site:Roadside,stock:ReturnType<Shop['buffers']>,joints:ReturnType<typeof curtains>,rest:Float32Array) {
  const road=allLinks[site.link],s=site.s,{f,u,r}=road.frame(s);
  const base=road.at(s,middle),p=new T.Vector3();
  const geometry=stock.make();
  const source=geometry.getAttribute('position') as T.BufferAttribute;
  const position=source.clone().setUsage(T.DynamicDrawUsage);
  for(let i=0;i<source.count;i++){
    road.at(s+source.getX(i),middle+source.getZ(i),source.getY(i),p).sub(base);
    position.setXYZ(i,p.dot(f),p.dot(u),p.dot(r));
  }
  geometry.setAttribute('position',position);
  geometry.setAttribute('survey',source);
  const wind=rig(joints,rest,position,road,s);
  wind(0);
  geometry.computeBoundingSphere();
  const rotation=new T.Matrix4().makeBasis(f,u,r);
  return {site,base,rotation,geometry,wind,receiver:apron(road,s)};
}

function* build(){
  const f=new Shop();
  const joints=curtains(f);
  const rest=new Float32Array(f.xyz);
  yield;
  hall(f,false);
  const far=f.indices.length;
  yield;
  hall(f,true);
  const start=f.indices.length;
  equipment(f);
  yield;
  const mid=f.indices.length;
  closeWork(f);
  yield;
  const relief=yield* bake(f,start);
  const wear=wearMap();
  yield;
  // The low-resolution wall strip needs the cases, not individual tools.
  const sheet=paint(f,far,mid);
  yield;
  const profile=f.profiles();
  const stock=f.buffers(far);
  const rooms:ReturnType<typeof install>[]=[];
  for(const site of placeSites){
    if(site.kind!=='garage')continue;
    const room=install(site,stock,joints,rest);
    room.geometry.setAttribute('section',profile);
    rooms.push(room);
    yield;
  }
  return {rooms,far,mid,sheet,relief,wear};
}

let active:ReturnType<typeof build>|undefined;
let ready:ReturnType<typeof take>|undefined;
let pending:Promise<void>|undefined;

function take():{rooms:ReturnType<typeof install>[];far:number;mid:number;sheet:T.CanvasTexture;wear:T.CanvasTexture;relief:T.DataTexture} {
  if(ready){const assets=ready;ready=undefined;return assets;}
  const job=active??build();
  active=undefined;
  let step=job.next();
  while(!step.done)step=job.next();
  return step.value;
}

async function prepare() {
  const scheduler=(globalThis as {scheduler?:{yield?:()=>Promise<void>}}).scheduler;
  const job=active=build();
  while(active===job) {
    const step=job.next();
    if(step.done){ready=step.value;active=undefined;return;}
    if(scheduler?.yield)await scheduler.yield();
    else await new Promise<void>(resolve=>setTimeout(resolve,0));
  }
}

export async function prepareWorkshop():Promise<void> {
  if(ready||typeof document==='undefined')return;
  return pending??=prepare().finally(()=>{pending=undefined;});
}

export function createWorkshop(scene:T.Scene,grain:T.Texture):FreewayLayer {
  const {rooms,sheet,far,mid,relief,wear}=take();
  const root=new T.Group();root.name='Freeway / Bay 06';scene.add(root);
  const common={
    grain:{value:grain},sheet:{value:sheet},texel:{value:new T.Vector2(1/sheet.image.width,-1/sheet.image.height)},
    relief:{value:relief},wear:{value:wear},fittings:{value:fittings},
    wet:{value:0},reach:{value:0},quality:{value:0},high:{value:0},selected:{value:0},
    lampPos:{value:new T.Vector3()},lampDir:{value:new T.Vector3()},lampSide:{value:new T.Vector3()},
  };
  const light=windowLight(grain,common.wet);
  const bays=rooms.map(({base,rotation,geometry,wind,site,receiver})=>{
    const raised={value:0};
    const material=new T.ShaderMaterial({vertexShader,fragmentShader,
      uniforms:{...common,raised},toneMapped:false,side:T.DoubleSide});
    const mesh=new T.Mesh(geometry,material);
    mesh.name=site.name+' / '+site.link;
    mesh.position.copy(base);mesh.quaternion.setFromRotationMatrix(rotation);
    mesh.visible=false;mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    const pool=new T.Mesh(receiver,light);
    pool.name=mesh.name+' / window light';pool.matrixAutoUpdate=false;
    mesh.add(pool);
    root.add(mesh);
    return {mesh,pool,wind,raised,site};
  });
  const up=new T.Vector3();
  return {
    update(view,camera){
      const {quality,link,drive,s}=view;
      const reach=quality===0?486:quality===1?634:760;
      const near=quality===0?86:quality===1?133:187;
      let visible=false;
      const trip=drive.freeway;
      const activeLink=trip?.link?.id??link.id;
      for(const {mesh,pool,wind,raised,site} of bays){
        const here=link.id===site.link&&activeLink===site.link;
        const shutter=here?trip?.visit?.shutter??0:0;
        raised.value=workshop.head*shutter;
        wind(shutter);
        const distance=camera.position.distanceToSquared(mesh.position);
        mesh.visible=distance<reach*reach;
        pool.visible=distance<Math.min(near,110)**2;
        if(!mesh.visible)continue;
        visible=true;
        mesh.geometry.setDrawRange(0,distance<(quality?55:39)**2?Infinity:distance<near*near?mid:far);
      }
      if(!visible)return;
      const f=link.tangent(s,common.lampDir.value);
      const r=common.lampSide.value.set(-f.z,0,f.x).normalize();
      up.crossVectors(r,f);
      f.applyAxisAngle(up,drive.yaw);r.crossVectors(f,up);
      link.at(s,drive.x,drive.car===2?.566:.64,common.lampPos.value).addScaledVector(f,models[drive.car].nose-.35);
      common.high.value=T.MathUtils.smoothstep(drive.speed,21,48);
      common.selected.value=drive.car;
      common.wet.value=view.wet;common.quality.value=quality;common.reach.value=reach;
    },
    dispose(){
      root.removeFromParent();root.clear();
      for(const {mesh,pool} of bays){mesh.geometry.dispose();mesh.material.dispose();pool.geometry.dispose();}
      light.dispose();
      bays.length=0;
      sheet.dispose();sheet.image.width=sheet.image.height=1;
      wear.dispose();wear.image.width=wear.image.height=1;
      relief.dispose();
    },
  };
}
