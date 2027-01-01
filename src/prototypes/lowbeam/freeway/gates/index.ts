import * as T from 'three';
import { models } from '../../chassis.ts';
import { allLinks as links } from '../layout/index.ts';
import { allPlaces as places } from '../navigation.ts';
import { lampStations, plan } from '../surface/plan.ts';
import type { FreewayLayer } from '../view.ts';
import { artwork } from './art.ts';
import { buildRig } from './rig.ts';
import { vertexShader, fragmentShader, spillGeometry, spillVertex, spillFragment } from './light.ts';

const events=places.filter(p=>p.kind==='sprint'||p.kind==='toll');

function survey() {
  const patterns=new Map<string,ReturnType<typeof buildRig>>();
  return events.map(place=>{
    const link=links[place.link],sprint=place.kind==='sprint';
    const lamps=lampStations(link);
    // The antenna centres stay exactly at the event. At Midnight Run a
    // pole shares that station, so hang the cameras from longer arms.
    const arm=lamps.some(s=>Math.abs(s-place.s-.62)<2.15)?2.69:.62;
    const s=place.s+arm,half=link.half(s);
    const key=place.kind+' '+half+' '+arm;
    let rig=patterns.get(key);
    if (!rig) patterns.set(key,rig=buildRig(sprint,half,arm));
    const pole=plan(link).lamps.reduce((a,b)=>Math.abs(a.s-s)<Math.abs(b.s-s)?a:b);
    return {place,link,sprint,s,rig,pole};
  });
}

// Give each scene sole ownership of its buffers and sheet. Split the two
// cold jobs so font rasterisation and the survey don't block one frame.
let staged:ReturnType<typeof survey>|undefined;
let plates:ReturnType<typeof artwork>|undefined;
let pending:Promise<void>|undefined;
async function warm() {
  const sites=staged=survey();
  const scheduler=(globalThis as {scheduler?:{yield?:()=>Promise<void>}}).scheduler;
  if (scheduler?.yield) await scheduler.yield();
  else await new Promise<void>(resolve=>setTimeout(resolve,0));
  if (staged===sites) plates=artwork(events);
}

export async function prepareGates():Promise<void> {
  if (plates||typeof document==='undefined') return;
  return pending??=warm().finally(()=>{ pending=undefined; });
}

export function createGates(scene:T.Scene,grain:T.Texture):FreewayLayer {
  const sites=staged??survey();
  const {map,offsets}=plates??artwork(events);
  staged=undefined;plates=undefined;
  const u={
    grain:{value:grain},sheet:{value:map},texel:{value:new T.Vector2(1/map.image.width,-1/map.image.height)},
    car:{value:new T.Vector3()},body:{value:new T.Vector2()},wet:{value:0},detail:{value:0},reach:{value:0},
    lampPos:{value:new T.Vector3()},lampDir:{value:new T.Vector3()},lampSide:{value:new T.Vector3()},
    high:{value:0},
  };
  const group=new T.Group();
  group.name='Freeway / gates';
  const pools=[0,1].map(sprint=>new T.ShaderMaterial({
    uniforms:{...u,sprint:{value:sprint}},vertexShader:spillVertex,fragmentShader:spillFragment,
    depthWrite:false,transparent:true,blending:T.AdditiveBlending,toneMapped:false,
  }));
  const gates=sites.map(({place,link,sprint,s,rig,pole},i)=>{
    const material=new T.ShaderMaterial({
      uniforms:{...u,nameOffset:{value:offsets[i]},sprint:{value:Number(sprint)},
        pole:{value:pole.position},power:{value:pole.color.clone().multiplyScalar(pole.power*.195)}},
      vertexShader,fragmentShader,side:T.DoubleSide,toneMapped:false,
    });
    const mesh=new T.Mesh(rig.geometry(),material);
    const {r,u:up,f}=link.frame(s);
    link.at(s,0,0,mesh.position);
    mesh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(r,up,f.negate()));
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    const spill=new T.Mesh(spillGeometry(link,s,sprint),pools[Number(sprint)]);
    spill.position.copy(mesh.position);spill.quaternion.copy(mesh.quaternion);
    spill.updateMatrix();spill.matrixAutoUpdate=false;
    mesh.name=place.name+(sprint?' / flying kilometre':' / contactless readers');
    spill.name=place.name+' / downlight';
    mesh.visible=spill.visible=false;
    group.add(mesh,spill);
    return {mesh,spill,centre:link.at(s,0,4),coarse:rig.coarse};
  });
  scene.add(group);
  const up=new T.Vector3();
  return {
    update(view,camera) {
      const {link,s,drive,quality}=view;
      const reach=u.reach.value=quality===0?468:quality===1?609:744;
      const detail=quality===0?56:quality===1?102:156;
      let visible=false;
      for (const {mesh,spill,centre,coarse} of gates) {
        const d=camera.position.distanceToSquared(centre);
        mesh.visible=d<reach*reach;
        spill.visible=d<100*100;
        if (!mesh.visible) continue;
        mesh.geometry.setDrawRange(0,d<detail*detail?Infinity:coarse);
        visible=true;
      }
      if (!visible) return;
      const body=models[drive.car];
      const car=link.at(s,drive.x,0,u.car.value);
      const dir=link.tangent(s,u.lampDir.value);
      const side=u.lampSide.value.set(-dir.z,0,dir.x).normalize();
      up.crossVectors(side,dir);
      dir.applyAxisAngle(up,drive.yaw);
      side.crossVectors(dir,up);
      u.lampPos.value.copy(car).addScaledVector(dir,body.nose-.35).addScaledVector(up,drive.car===2?.566:.64);
      u.body.value.set(body.half,body.nose);
      u.high.value=T.MathUtils.smoothstep(drive.speed,21,48);
      u.wet.value=view.wet;
      u.detail.value=quality;
    },
    dispose() {
      group.removeFromParent();group.clear();
      for (const {mesh,spill} of gates) {
        mesh.geometry.dispose();mesh.material.dispose();spill.geometry.dispose();
      }
      for (const pool of pools) pool.dispose();
      map.dispose();map.image.width=map.image.height=1;
      gates.length=pools.length=0;
    },
  };
}
