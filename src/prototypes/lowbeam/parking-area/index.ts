import { finishPlaza,plazaSurface } from './materials.ts';
import * as T from 'three';
import { allLinks } from '../freeway/layout/index.ts';
import { placeSites,type Roadside } from '../freeway/service-sites.ts';
import { districts, Yard } from '../freeway/waysides/joinery.ts';
import type { FreewayLayer } from '../freeway/view.ts';
import { parkingPrint } from './lettering.ts';
import { square } from './terrace.ts';
import { overpass } from './bridge.ts';
import { fragmentShader, vertexShader } from './night.ts';
import { models } from '../chassis.ts';
import type { Frame } from '../route.ts';

// Transform the finished plan once. Keep the local coordinates for tile
// joints, pool lighting and contact. Longitudinal offsets follow the road
// except for the single rigid pedestrian span seated on both banks.
function assemble(site:Roadside,span:boolean,fine:boolean){
  const road=allLinks[site.link],origin=road.frame(site.s);
  const kit=new Yard();
  kit.fine=fine;
  if(span)overpass(kit);
  else square(kit,site,districts.find(d=>d.name===site.name)!);
  const geometry=kit.buffers(kit.indices.length).make();
  const data=geometry.getAttribute('position');
  geometry.setAttribute('plan',data.clone());
  finishPlaza(geometry,span,site.link);
  const frames=new Map<number,Frame>();
  const q=new T.Vector3();
  for(let i=0;i<data.count;i++){
    const s=data.getX(i);
    let f=frames.get(s);
    if(!f)frames.set(s,f=span?origin:road.frame(site.s+s));
    q.copy(f.p).sub(origin.p).addScaledVector(f.r,data.getZ(i)).addScaledVector(f.u,data.getY(i));
    if(span)q.addScaledVector(f.f,s);
    data.setXYZ(i,q.x,q.y,q.z);
  }
  geometry.computeBoundingSphere();
  return {geometry,anchor:origin.p,span,fine,name:span?'Tern / pedestrian gallery':site.name+' / '+site.link};
}

const plazas=placeSites.filter(site=>site.kind==='rest');
type Asset=ReturnType<typeof assemble>;
let assets:Asset[]|undefined;
let pending:Promise<void>|undefined;
export function preparePlazas(){
  if(assets)return;
  return pending??=(async()=>{
    const list:Asset[]=[];
    for(const site of plazas)for(const fine of [false,true]){
      list.push(assemble(site,false,fine));
      if(site.link===17)list.push(assemble(site,true,fine));
      await new Promise<void>(done=>setTimeout(done));
    }
    assets=list;
    pending=undefined;
  })();
}

export function createPlazas(scene:T.Scene,grain:T.Texture):FreewayLayer{
  const sheet=parkingPrint(),surface=plazaSurface();
  const shared={
    surface:{value:surface},grain:{value:grain},sheet:{value:sheet},wet:{value:0},reach:{value:0},
    lampPos:{value:new T.Vector3()},lampDir:{value:new T.Vector3()},lampSide:{value:new T.Vector3()},high:{value:0},
  };
  const mats=[0,1].map(loft=>new T.ShaderMaterial({
    uniforms:{...shared,loft:{value:loft}},vertexShader,fragmentShader,side:T.DoubleSide,toneMapped:false,
  }));
  const hall=new T.Group();hall.name='Freeway / Parking areas';scene.add(hall);
  const buildings=assets??plazas.flatMap(p=>[false,true].flatMap(fine=>p.link===17?[assemble(p,false,fine),assemble(p,true,fine)]:[assemble(p,false,fine)]));
  assets=undefined;
  const meshes=buildings.map(({span,fine,name,geometry,anchor})=>{
    const mesh=new T.Mesh(geometry,mats[+span]);
    mesh.position.copy(anchor);mesh.name=name;mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    mesh.visible=false;hall.add(mesh);return {mesh,fine};
  });
  return {
    update(view,camera){
      const {drive,link,s,wet,quality}=view;
      shared.wet.value=wet;
      const reach=shared.reach.value=quality===0?414:quality===1?592:715;
      let seen=false;
      const close=quality===0?92:quality===1?142:186;
      for(const {mesh:m,fine} of meshes){
        const range=m.position.distanceToSquared(camera.position);
        m.visible=range<(reach+61)**2&&(range<close*close)===fine;
        if(m.visible)seen=true;
      }
      if(!seen)return;
      const f=link.frame(s);
      const dir=shared.lampDir.value.copy(f.f).applyAxisAngle(f.u,drive.yaw);
      shared.lampSide.value.crossVectors(dir,f.u);
      link.at(s,drive.x,.61,shared.lampPos.value).addScaledVector(dir,models[drive.car].nose-.35);
      shared.high.value=T.MathUtils.smoothstep(drive.speed,21,48);
    },
    dispose(){
      hall.removeFromParent();hall.clear();
      for(const {mesh} of meshes)mesh.geometry.dispose();
      surface.dispose();
      for(const m of mats)m.dispose();
      sheet.dispose();sheet.image.width=sheet.image.height=1;
    }
  };
}
