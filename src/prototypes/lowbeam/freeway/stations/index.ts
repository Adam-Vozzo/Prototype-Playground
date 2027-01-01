import * as T from 'three';
import { models } from '../../chassis.ts';
import { allLinks as links } from '../layout/index.ts';
import { allFuelSites } from '../service-sites.ts';
import type { FreewayLayer } from '../view.ts';
import { Kit } from './stock.ts';
import { artwork } from './print.ts';
import { canopy, totem } from './canopy.ts';
import { booth } from './booth.ts';
import { pump } from './pump.ts';
import { vertexShader, fragmentShader } from './finish.ts';

function structure() {
  const f=new Kit();
  function parts(detail:boolean) {
    canopy(f,detail);
    booth(f,detail);
    for (let i=0;i<3;i++) f.set((i-1)*7.34,0,0,0,()=>pump(f,i,detail));
  }
  parts(false);
  const far=f.indices.length;
  parts(true);
  return f.buffers(far);
}

function blade() {
  const f=new Kit();
  f.set(-34,0,-1.58,0,()=>totem(f,false));
  const far=f.indices.length;
  f.set(-34,0,-1.58,0,()=>totem(f,true));
  return f.buffers(far);
}

type Assets=ReturnType<typeof artwork>&{main:ReturnType<typeof structure>;sign:ReturnType<typeof blade>};
function* build():Generator<void,Assets> {
  const sign=blade();yield;
  const main=structure();yield;
  return {sign,main,...artwork()};
}

let ready:Assets|undefined,pending:Promise<void>|undefined;
let building:ReturnType<typeof build>|undefined;
async function warm() {
  const scheduler=(globalThis as {scheduler?:{yield?:()=>Promise<void>}}).scheduler;
  const jobs=building=build();
  while (building===jobs) {
    const next=jobs.next();
    if (next.done) {ready=next.value;building=undefined;return;}
    if (scheduler?.yield) await scheduler.yield();
    else await new Promise<void>(resolve=>setTimeout(resolve,0));
  }
}
export async function prepareStations():Promise<void> {
  if (ready||typeof document==='undefined') return;
  return pending??=warm().finally(()=>{pending=undefined;});
}

function take() {
  if (ready) {const data=ready;ready=undefined;return data;}
  // A direct scene creation may arrive in either yield. Finish the same
  // kit synchronously and let the suspended warmer retire on resume.
  const jobs=building??build();
  building=undefined;
  let next=jobs.next();
  while (!next.done) next=jobs.next();
  return next.value;
}

export function createStations(scene:T.Scene,grain:T.Texture):FreewayLayer {
  const {map,offsets,main,sign}=take();
  const u={
    grain:{value:grain},sheet:{value:map},texel:{value:new T.Vector2(1/map.image.width,-1/map.image.height)},
    lampPos:{value:new T.Vector3()},lampDir:{value:new T.Vector3()},lampSide:{value:new T.Vector3()},
    wet:{value:0},reach:{value:0},high:{value:0},quality:{value:0},
  };
  const root=new T.Group();root.name='Freeway / NIGHT OWL';scene.add(root);
  const stations=allFuelSites.map((place,i)=>{
    const road=links[place.link];
    const indicators=new T.Vector2();
    // Local parts supplier, trim and shelf order. The paired service road
    // has the same name but a different delivery, on the same two meshes.
    const depot=(i%offsets.length+Math.floor(i/offsets.length))%3;
    const material=new T.ShaderMaterial({
      uniforms:{...u,indicators:{value:indicators},nameShift:{value:offsets[i%offsets.length]},depot:{value:depot}},
      vertexShader,fragmentShader,side:T.DoubleSide,toneMapped:false,
    });
    function mount(offset:number,kit:typeof main,label:string) {
      const mesh=new T.Mesh(kit.make(),material);
      const s=place.s+offset,{r,u,f}=road.frame(s);
      road.at(s,-12,0,mesh.position).addScaledVector(f,-offset);
      mesh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(f,u,r));
      mesh.updateMatrix();mesh.matrixAutoUpdate=false;
      mesh.name=place.name+' / '+label;mesh.visible=false;
      root.add(mesh);
      return mesh;
    }
    const roof=mount(0,main,'NIGHT OWL'),blade=mount(-34,sign,'NIGHT OWL totem');
    return {roof,blade,material,place,indicators,centre:road.at(place.s-10,-12,2.5)};
  });
  const up=new T.Vector3();
  return {
    update(view,camera) {
      const {link,s,drive,quality}=view;
      const reach=quality===0?486:quality===1?634:760;
      const close=quality===0?74:quality===1?121:184;
      let visible=false;
      const selected=drive.freeway?.servicing;
      for (const {roof,blade,centre,place,indicators} of stations) {
        const d=camera.position.distanceToSquared(centre);
        roof.visible=blade.visible=d<reach*reach;
        const active=selected?.link===place.link&&selected.s===place.s;
        indicators.set(active&&drive.fuel>=1?1:0,active&&drive.damage===0?1:0);
        if (!roof.visible) continue;
        visible=true;
        roof.geometry.setDrawRange(0,d<close*close?Infinity:main.far);
        blade.geometry.setDrawRange(0,d<close*close?Infinity:sign.far);
      }
      if (!visible) return;
      const f=link.tangent(s,u.lampDir.value);
      const r=u.lampSide.value.set(-f.z,0,f.x).normalize();
      up.crossVectors(r,f);
      f.applyAxisAngle(up,drive.yaw);r.crossVectors(f,up);
      link.at(s,drive.x,drive.car===2?.566:.64,u.lampPos.value).addScaledVector(f,models[drive.car].nose-.35);
      u.high.value=T.MathUtils.smoothstep(drive.speed,21,48);
      u.wet.value=view.wet;u.quality.value=quality;u.reach.value=reach;
    },
    dispose() {
      root.removeFromParent();root.clear();
      for (const {roof,blade,material} of stations) {
        roof.geometry.dispose();blade.geometry.dispose();material.dispose();
      }
      stations.length=0;
      map.dispose();map.image.width=map.image.height=1;
    },
  };
}
