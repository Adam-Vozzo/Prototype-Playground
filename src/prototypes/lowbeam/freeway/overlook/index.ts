import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createMeetRival } from '../../cars/meet.ts';
import { acquireMeetSheet } from '../../cars/meet-sheet.ts';
import { models } from '../../chassis.ts';
import { drivers } from '../../drive.ts';
import { allLinks,links } from '../layout/index.ts';
import { placeSites,type Roadside } from '../service-sites.ts';
import { Kit } from '../stations/stock.ts';
import type { FreewayLayer } from '../view.ts';
import { gathering } from './company.ts';
import { deck } from './deck.ts';
import { fragmentShader,vertexShader } from './finish.ts';
import { back,end,floods,front,inbound,mid,outward,top,type Stall } from './layout.ts';
import { artwork } from './print.ts';
import { stair } from './stair.ts';
import { terrace } from './terrace.ts';
import { fittings } from './window.ts';

function seat(site:Roadside,kit:ReturnType<Kit['buffers']>){
  const road=allLinks[site.link],s=site.s,{f,u,r}=road.frame(s);
  const base=road.at(s,mid),point=new T.Vector3();
  const rotation=new T.Matrix4().makeBasis(f,u,r);
  const inverse=rotation.clone().setPosition(base).invert();
  const geometry=kit.make();
  const station=geometry.getAttribute('position') as T.BufferAttribute;
  const position=station.clone();
  // Both stops are on the curve. A rigid 41 m building would miss the
  // prescribed ends by 34 cm. Keep the unbent chart for the light shader.
  for(let i=0;i<position.count;i++){
    road.at(s+station.getX(i),station.getZ(i),station.getY(i),point).applyMatrix4(inverse);
    position.setXYZ(i,point.x,point.y,point.z);
  }
  geometry.setAttribute('station',station);
  geometry.setAttribute('position',position);
  geometry.computeBoundingSphere();
  return {site,base,rotation,inverse,geometry};
}

type Deck=ReturnType<typeof seat>&{lineup:T.Group;pads:T.Vector4[]};
type Assets={stops:Deck[];sheet:T.CanvasTexture;far:number;release:()=>void};

// The actual meet's distant models already have camber, lights, wings,
// lowered skirts and registrations. Bake only their parked transforms.
// Each side keeps three draws, regardless of how many regulars are there.
function* cars(place:ReturnType<typeof seat>,stalls:Stall[]):Generator<void,Deck>{
  const {site,inverse}=place,road=allLinks[site.link];
  const batches=new Map<T.Material,T.BufferGeometry[]>();
  const parked=[];
  const pads=Array.from({length:3},()=>new T.Vector4(100,100,1,0));
  for(const [i,{driver,along,x,yaw}] of stalls.entries()){
    const car=createMeetRival(driver,drivers[driver].paint);
    parked.push(car);
    const s=site.s+along,{f,u,r}=road.frame(s);
    const pose=new T.Matrix4().makeBasis(f,u,r).setPosition(road.at(s,x,top+.003));
    pose.multiply(new T.Matrix4().makeRotationY(yaw)).premultiply(inverse);
    pads[i].set(along,x,Math.cos(yaw),Math.sin(yaw));
    car.root.updateMatrixWorld(true);
    car.root.traverseVisible(node=>{
      if(!(node instanceof T.Mesh))return;
      const material=node.material as T.Material;
      const all=batches.get(material)??[];
      const geometry=node.geometry as T.BufferGeometry;
      all.push(geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(pose,node.matrixWorld)));
      batches.set(material,all);
    });
    yield;
  }
  const lineup=new T.Group();
  lineup.name=stalls.map(o=>drivers[o.driver].name).join(' · ');
  for(const [material,parts] of batches){
    const unit=new T.Mesh(mergeGeometries(parts),material);
    unit.name='Overlook 07 / '+(material instanceof T.MeshPhysicalMaterial?'paint and wheels':
      material instanceof T.MeshBasicMaterial?'running lamps':'team graphics');
    lineup.add(unit);
  }
  for(const car of parked)car.dispose();
  return {...place,lineup,pads};
}

function* build():Generator<void,Assets>{
  const kit=new Kit();
  function structure(detail:boolean){
    deck(kit,detail);terrace(kit,detail);fittings(kit,detail);stair(kit,detail);
  }
  structure(false);
  const far=kit.indices.length;
  yield;
  structure(true);
  const buffers=kit.buffers(far);
  yield;
  const sheet=artwork();
  yield;
  // Keep the shared materials alive while the temporary car roots retire.
  const {release}=acquireMeetSheet();
  const stops=[];
  for(const site of placeSites){
    if(site.kind!=='meet')continue;
    const room=seat(site,buffers);
    yield;
    stops.push(yield* cars(room,site.link<links.length?outward:inbound));
  }
  return {stops,sheet,far,release};
}

let active:ReturnType<typeof build>|undefined,ready:Assets|undefined,pending:Promise<void>|undefined;

async function warm(){
  const scheduler=(globalThis as {scheduler?:{yield?:()=>Promise<void>}}).scheduler;
  const job=active=build();
  while(active===job){
    const step=job.next();
    if(step.done){ready=step.value;active=undefined;return;}
    if(scheduler?.yield)await scheduler.yield();
    else await new Promise<void>(resolve=>setTimeout(resolve,0));
  }
}

export async function prepareOverlook():Promise<void>{
  if(ready||typeof document==='undefined')return;
  return pending??=warm().finally(()=>{pending=undefined;});
}

function take(){
  if(ready){const assets=ready;ready=undefined;return assets;}
  const job=active??build();active=undefined;
  let step=job.next();
  while(!step.done)step=job.next();
  return step.value;
}

export function createOverlook(scene:T.Scene,grain:T.Texture):FreewayLayer&{readonly lamps?:import('../surface/plan.ts').Emitter[]}{
  const {sheet,stops,far,release}=take();
  const root=new T.Group();root.name='Freeway / Overlook 07';scene.add(root);
  const shared={
    grain:{value:grain},sheet:{value:sheet},texel:{value:new T.Vector2(1/sheet.image.width,-1/sheet.image.height)},
    lampPos:{value:new T.Vector3()},lampDir:{value:new T.Vector3()},lampSide:{value:new T.Vector3()},
    wet:{value:0},limit:{value:0},high:{value:0},quality:{value:0},seconds:{value:0},motion:{value:0},
  };
  let lamps:import('../surface/plan.ts').Emitter[]|undefined;
  const decks=stops.map(({geometry,site,base,rotation,inverse,pads,lineup})=>{
    const group=new T.Group();group.name=site.name+' / Q1 '+site.link;
    group.position.copy(base);group.quaternion.setFromRotationMatrix(rotation);
    group.updateMatrix();group.matrixAutoUpdate=false;group.visible=false;
    const material=new T.ShaderMaterial({vertexShader,fragmentShader,
      uniforms:{...shared,cars:{value:pads},contact:{value:grain},visit:{value:0}},side:T.DoubleSide,toneMapped:false});
    const shell=new T.Mesh(geometry,material);
    shell.name='Overlook 07 / arcade and night window';
    group.add(shell,lineup);root.add(group);
    const floodsHere=floods.map(([d,y,x,tint],i)=>({
      position:allLinks[site.link].at(site.s+d,x,y),color:new T.Color(tint),power:i===1?58:53
    }));
    return {site,group,material,inverse,lineup,geometry,floodsHere,crew:undefined as ReturnType<typeof gathering>|undefined};
  });
  const eye=new T.Vector3(),up=new T.Vector3();
  let disposed=false;
  return {
    get lamps(){return lamps;},
    update(view,camera){
      lamps=undefined;
      const {link,s,drive,quality}=view;
      const reach=quality===0?486:quality===1?634:760;
      const close=quality===0?78:quality===1?126:182;
      const parking=quality===0?159:quality===1?235:302;
      let visible=false;
      for(const deck of decks){
        const {site,group,geometry,inverse,lineup,material}=deck;
        const d=camera.position.distanceToSquared(group.position);
        group.visible=d<reach*reach;
        if(!group.visible)continue;
        visible=true;
        geometry.setDrawRange(0,d<close*close?Infinity:far);
        // All sightlines from an eye inside the aisle to a car upstairs
        // pass through the slab. Keep a margin at the curved outer edges.
        eye.copy(camera.position).applyMatrix4(inverse);
        const under=eye.y<top-.32&&Math.abs(eye.x)<end-.79&&Math.abs(eye.z)<(front-back)/2-.52;
        const upper=!under&&Math.abs(eye.z)<9&&Math.abs(eye.x)<27&&eye.y>top-.64&&eye.y<top+5;
        if(upper&&!deck.crew){
          deck.crew=gathering(site,inverse);
          group.add(deck.crew.group);
          material.uniforms.contact.value=deck.crew.contact;
        }
        if(deck.crew){
          deck.crew.group.visible=upper;
          if(upper){
            lamps=deck.floodsHere;
            deck.crew.update(view,camera.position);
          }
        }
        material.uniforms.visit.value=upper?1:0;
        lineup.visible=!under&&!upper&&d<parking*parking;
      }
      if(!visible)return;
      const f=link.tangent(s,shared.lampDir.value);
      const r=shared.lampSide.value.set(-f.z,0,f.x).normalize();
      up.crossVectors(r,f);
      f.applyAxisAngle(up,drive.yaw);r.crossVectors(f,up);
      link.at(s,drive.x,drive.car===2?.566:.64,shared.lampPos.value).addScaledVector(f,models[drive.car].nose-.35);
      shared.high.value=T.MathUtils.smoothstep(drive.speed,21,48);
      shared.wet.value=view.wet;shared.limit.value=reach;shared.quality.value=quality;
      shared.seconds.value=view.seconds;shared.motion.value=view.motion;
    },
    dispose(){
      if(disposed)return;
      disposed=true;
      root.removeFromParent();root.clear();
      for(const {material,lineup,geometry,crew} of decks){
        crew?.dispose();
        material.dispose();geometry.dispose();
        for(const piece of lineup.children)if(piece instanceof T.Mesh)piece.geometry.dispose();
        lineup.clear();
      }
      decks.length=0;
      release();sheet.dispose();sheet.image.width=sheet.image.height=1;
    },
  };
}
