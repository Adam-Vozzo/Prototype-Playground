import { plaza } from '../../parking-area/plan.ts';
import * as T from 'three';
import { models } from '../../chassis.ts';
import { allLinks } from '../layout/index.ts';
import { placeSites } from '../service-sites.ts';
import type { FreewayLayer } from '../view.ts';
import { districts, Yard, type District } from './joinery.ts';
import { makeSigns, printGround } from './lettering.ts';
import { profileNormals } from './fitout.ts';
import { blockers } from './occlusion.ts';
import { terrace } from './terrace.ts';
import { ramen } from './ramen.ts';
import { panes } from './glass.ts';
import { steam } from './steam.ts';
import { market } from './market.ts';
import { landing } from './landing.ts';
import { tackle } from './tackle.ts';
import { vending } from './vending.ts';
import { lookout as vista } from './lookout.ts';
import { fragmentShader, vertexShader } from './light.ts';

function assemble(d:District,sheet:T.CanvasTexture<HTMLCanvasElement>){
  const f=new Yard();
  const site=placeSites.find(p=>p.id===d.id)!;
  const lookout=site.kind==='vista';
  const make=()=>{
    terrace(f,d,lookout);
    if(lookout)vista(f,d);
    else if(d.id===3)ramen(f,d);
    else if(d.id===6)market(f,d);
    else if(d.id===10)vending(f,d);
    else if(d.id===14)landing(f,d);
    else if(d.id===20)tackle(f,d);
  };
  make();
  const far=f.indices.length;
  f.fine=true;
  make();
  // Keep the driveable apron free at the tightest section of a side bay.
  for(let i=0;i<f.xyz.length;i+=3){
    if(!(Math.abs(f.xyz[i])<10&&Math.abs(f.xyz[i+2])<=1.72&&Number.isFinite(f.xyz[i+1]))){
      throw Error(d.name+' fitting outside platform '+f.xyz.slice(i,i+3).join(', '));
    }
  }
  const ground=printGround(sheet.image,d,f);
  const shade=lookout?undefined:blockers(f,d.id===14?2.056:2.185);
  const kit=f.buffers(far);
  return {d,lookout,ground,shade,normal:profileNormals(f),kit};
}

type Assets={models:ReturnType<typeof assemble>[];sheet:T.CanvasTexture<HTMLCanvasElement>};
function* construction():Generator<void,Assets>{
  const models:Assets['models']=[],sheet=makeSigns();
  yield;
  for(const d of districts){
    models.push(assemble(d,sheet));
    yield;
  }
  return {models,sheet};
}
let ready:Assets|undefined,pending:Promise<void>|undefined;
let building:ReturnType<typeof construction>|undefined;
async function warm(){
  const scheduler=(globalThis as {scheduler?:{yield?:()=>Promise<void>}}).scheduler;
  const jobs=building=construction();
  while(building===jobs){
    const next=jobs.next();
    if(next.done){ready=next.value;building=undefined;return;}
    if(scheduler?.yield)await scheduler.yield();
    else await new Promise<void>(done=>setTimeout(done,0));
  }
}
export async function prepareWaysides():Promise<void>{
  if(ready||typeof document==='undefined')return;
  return pending??=warm().finally(()=>{pending=undefined;});
}

function take(){
  if(ready){const a=ready;ready=undefined;return a;}
  const jobs=building??construction();building=undefined;
  let next=jobs.next();
  while(!next.done)next=jobs.next();
  return next.value;
}

export function createWaysides(scene:T.Scene,grain:T.Texture):FreewayLayer{
  const {models:buildings,sheet}=take();
  const root=new T.Group();root.name='Freeway / Waysides';scene.add(root);
  const u={
    grain:{value:grain},sheet:{value:sheet},texel:{value:new T.Vector2(1/sheet.image.width,-1/sheet.image.height)},
    lampPos:{value:new T.Vector3()},lampDir:{value:new T.Vector3()},lampSide:{value:new T.Vector3()},
    wet:{value:0},reach:{value:0},high:{value:0},
  };
  const steamPlume=steam(grain),windows=panes(grain),office=panes(grain,true);
  const materials:T.ShaderMaterial[]=[];
  const sites=buildings.flatMap(({d,kit,lookout,ground,shade,normal})=>{
    const material=new T.ShaderMaterial({
      uniforms:{...u,district:{value:d.id},shade:{value:shade??grain},clock:steamPlume.clock,accent:{value:new T.Color(d.accent)},lookout:{value:+lookout},ground:{value:ground}},
      vertexShader,fragmentShader,side:T.DoubleSide,toneMapped:false,
    });
    materials.push(material);
    return placeSites.filter(p=>p.name===d.name).map(place=>{
      const road=allLinks[place.link];
      const mesh=new T.Mesh(kit.make().setAttribute('normal',normal),material);
      const {f,r,u}=road.frame(place.s);
      road.at(place.s,lookout?-13.635:plaza.booth,lookout?.16:.203,mesh.position);
      mesh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(f,u,r));
      mesh.name=d.name+' / '+place.id;mesh.visible=false;
      mesh.updateMatrix();mesh.matrixAutoUpdate=false;
      const vapour=d.id===3?steamPlume.mount():undefined;
      const glass=d.id===10?windows.mount():d.id===14?office.mount():undefined;
      if(vapour)mesh.add(vapour);
      if(glass)mesh.add(glass);
      root.add(mesh);return {mesh,far:kit.far,vapour,glass};
    });
  });
  const up=new T.Vector3();
  return {
    update(view,camera){
      const {link,s,drive,quality}=view;
      const reach=quality===0?366:quality===1?502:633;
      const close=quality===0?61:quality===1?92:134;
      let visible=false;
      for(const {mesh,far,vapour,glass} of sites){
        const d=camera.position.distanceToSquared(mesh.position);
        mesh.visible=d<reach*reach;
        if(!mesh.visible)continue;
        visible=true;
        mesh.geometry.setDrawRange(0,d<close*close?Infinity:far);
        if(vapour)vapour.visible=d<42*42;
        if(glass)glass.visible=d<39*39;
      }
      if(!visible)return;
      steamPlume.clock.value=view.seconds*view.motion;
      const f=link.tangent(s,u.lampDir.value);
      const r=u.lampSide.value.set(-f.z,0,f.x).normalize();
      up.crossVectors(r,f);f.applyAxisAngle(up,drive.yaw);r.crossVectors(f,up);
      link.at(s,drive.x,drive.car===2?.566:.64,u.lampPos.value).addScaledVector(f,models[drive.car].nose-.35);
      u.high.value=T.MathUtils.smoothstep(drive.speed,21,48);
      u.wet.value=view.wet;u.reach.value=reach;
    },
    dispose(){
      root.removeFromParent();root.clear();
      for(const {mesh} of sites)mesh.geometry.dispose();
      for(const material of materials)material.dispose();
      sites.length=0;materials.length=0;
      for(const {shade} of buildings)shade?.dispose();
      steamPlume.dispose();windows.dispose();office.dispose();
      sheet.dispose();sheet.image.width=sheet.image.height=1;
    },
  };
}
