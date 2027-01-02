import * as T from 'three';
import {models} from '../../chassis.ts';
import type {FreewayView} from '../view.ts';
import type {Blocks} from '../city/blocks.ts';
import type {Parcels} from '../city/parcels.ts';
import {Yard,iron,nickel,steel,lit,milk,sides} from '../waysides/joinery.ts';
import {cuts,position,centre,type Cut} from './survey.ts';
import {portal,surveyPoint} from './portal.ts';
import {lettering,lowPoint} from './plates.ts';
import {banks,reserveBanks} from './earth.ts';
import {portalVertex,portalFragment,bankVertex,bankFragment} from './finish.ts';

function cast(c:Cut,dir:number){
  const kit=new Yard();
  portal(kit,c,dir);
  const far=kit.indices.length;
  kit.fine=true;
  portal(kit,c,dir);
  const geometry=kit.buffers(far).make();
  const p=geometry.getAttribute('position');
  geometry.setAttribute('origin',p.clone());
  for(let i=0;i<p.count;i++){
    const v=surveyPoint(c,dir,p.getX(i),p.getY(i),p.getZ(i));
    p.setXYZ(i,v.x,v.y,v.z);
  }
  geometry.computeBoundingSphere();geometry.computeVertexNormals();
  const at=position(c,dir>0?c.start:c.end,0,3.45);
  return {at,geometry,far,near:kit.indices.length-far};
}

function marker(c:Cut){
  const kit=new Yard();
  const site=1044;
  for(const k of sides){
    kit.set(k*centre,0,0,k<0?0:Math.PI,()=>{
      for(const i of sides){
        kit.pin(i*1.463,0,5.449,6.24,.032,nickel);
        kit.block(i*1.463,6.149,0,.189,.112,.213,iron,steel);
      }
      kit.block(0,5.155,0,3.618,.908,.212,nickel,steel);
      kit.panel(0,5.16,.122,3.54,.849,.018,lowPoint,.82,iron);
      kit.block(0,5.628,.059,3.78,.097,.412,iron,steel);
      kit.block(0,5.555,.184,3.21,.055,.111,milk,lit);
    });
  }
  const far=kit.indices.length;
  const geometry=kit.buffers(far).make();
  const p=geometry.getAttribute('position');
  geometry.setAttribute('origin',p.clone());
  for(let i=0;i<p.count;i++){
    const v=position(c,site-p.getZ(i),p.getX(i),p.getY(i));
    p.setXYZ(i,v.x,v.y,v.z);
  }
  geometry.computeBoundingSphere();geometry.computeVertexNormals();
  return {at:position(c,site,0,5.1),geometry,near:0,far};
}

export function* earthworks(city:Blocks,sites:Parcels){
  reserveBanks(sites);
  const works=[];
  for(const c of cuts){
    const ground=banks(c,city);
    yield;
    const doors=sides.map(dir=>cast(c,dir));
    if(c.kind==='bay')doors.push(marker(c));
    works.push({c,doors,ground});
    yield;
  }
  return {works,atlas:lettering()};
}

type Works=ReturnType<typeof earthworks> extends Generator<unknown,infer R>?R:never;
export function createCuts(root:T.Group,prepared:Works,grain:T.Texture){
  const sheet=prepared.atlas.clone();
  sheet.needsUpdate=true;
  const shared={grain:{value:grain},printSheet:{value:sheet},
    lampPos:{value:new T.Vector3()},lampDir:{value:new T.Vector3()},lampSide:{value:new T.Vector3()},
    high:{value:0},wet:{value:0}};
  const land=new T.ShaderMaterial({
    vertexShader:bankVertex,fragmentShader:bankFragment,uniforms:shared,side:T.DoubleSide,toneMapped:false
  });
  const tints=[0xffbd73,0x98bac7,0x92d4b9];
  const paints=tints.map(t=>new T.ShaderMaterial({
    vertexShader:portalVertex,fragmentShader:portalFragment,
    uniforms:{...shared,colour:{value:new T.Color(t)}},side:T.DoubleSide,toneMapped:false
  }));
  const list=prepared.works.map(({c,doors,ground})=>{
    const mass=new T.Mesh(ground.clone(),land);
    mass.name=c.title+' / earthworks';mass.renderOrder=77;
    const range=mass.geometry.boundingSphere!;
    const finish=c.kind==='forest'?paints[2]:c.kind==='quay'||c.kind==='bay'||c.kind==='park'?paints[1]:paints[0];
    root.add(mass);
    const portals=doors.map(({geometry,at,near,far})=>{
      const m=new T.Mesh(geometry.clone(),finish);
      m.name=c.title+(near?' / headwall':' / sump');
      root.add(m);
      return {at,m,near,far};
    });
    return {mass,range,portals,marine:c.kind==='bay'};
  });
  const up=new T.Vector3();
  return {
    update(view:FreewayView,camera:T.PerspectiveCamera){
      const p=camera.position;
      const {link,s,drive,wet,quality}=view;
      const f=link.frame(s);
      up.copy(f.u);
      const dir=shared.lampDir.value.copy(f.f).applyAxisAngle(up,drive.yaw);
      shared.lampSide.value.crossVectors(dir,up);
      link.at(s,drive.x,.62,shared.lampPos.value).addScaledVector(dir,models[drive.car].nose-.24);
      shared.high.value=Math.max(0,Math.min(1,(drive.speed-21)/27));
      shared.wet.value=wet;
      for(const {mass,range,portals,marine} of list){
        mass.visible=p.distanceToSquared(range.center)<(range.radius+(marine?1600:1190))**2;
        for(const {at,m,far,near} of portals){
          const dist=p.distanceToSquared(at);
          m.visible=dist<(near?marine?1570:948:262)**2;
          if(!m.visible)continue;
          const close=near&&dist<(marine?123+68*quality:68+32*quality)**2;
          m.geometry.setDrawRange(close?far:0,close?near:far);
        }
      }
    },
    dispose(){
      for(const {mass,portals} of list){
        mass.geometry.dispose();
        for(const {m} of portals)m.geometry.dispose();
      }
      for(const m of paints)m.dispose();
      land.dispose();sheet.dispose();
    }
  };
}
