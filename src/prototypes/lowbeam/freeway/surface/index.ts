import {lampShadows} from './occlusion.ts';
import {placeSite} from '../service-sites.ts';
import * as T from 'three';
import type { FleetCar } from '../../fleet/index.ts';
import { models } from '../../chassis.ts';
import { createGlaze, type Reflector } from '../../ridge/glaze.ts';
import { smooth } from '../../route.ts';
import { allLinks, links } from '../layout/index.ts';
import type { FreewayLayer } from '../view.ts';
import { lightField, plan, type Emitter } from './plan.ts';
import { buildDeck } from './deck.ts';
import { moistureGLSL } from './moisture.ts';
import { createFinishes } from './shade.ts';

export { lampStations } from './plan.ts';
export type Surface = FreewayLayer & {
  glaze:{draw:Reflector};
  lights:readonly Emitter[];
  stock:T.DataArrayTexture;
  shadows:ReturnType<typeof lampShadows>;
  setFleet(fleet:readonly FleetCar[]):void;
};

export async function prepareSurface():Promise<void> {
  for (const link of allLinks) plan(link);
}

export function createSurface(scene:T.Scene, grain:T.Texture):Surface {
  const field=lightField();
  const finishes=createFinishes(grain);
  const deck=buildDeck(scene,field,finishes);
  const u=finishes.uniforms;
  const shadows=lampShadows(scene,finishes.asphalt);
  const glaze=createGlaze(deck.road,grain,u.wet,moistureGLSL);
  const lights:Emitter[]=[];
  const axis=new T.Vector3();
  const draw:Reflector=(renderer,input,camera,quality)=>{
    const count=deck.road.drawRange.count;
    deck.road.setDrawRange(0,deck.nearCount);
    try { return glaze.draw(renderer,input,camera,quality); }
    finally { deck.road.setDrawRange(0,count); }
  };
  return {
    glaze:{draw},shadows,lights,stock:u.chippings.value,setFleet:finishes.setFleet,
    update(view,camera) {
      deck.update(camera,view.quality,view.link.id);
      const d=view.drive, car=models[d.car], road=d.road;
      const at=road.at(d.s,d.x,0,u.origin.value);
      const forward=road.tangent(d.s,u.lampDir.value);
      const up=axis.copy(road.frame(d.s).u);
      forward.applyAxisAngle(up,d.yaw);
      u.lampSide.value.crossVectors(forward,up).normalize();
      u.lampPos.value.copy(at).addScaledVector(forward,car.nose-.35).addScaledVector(up,d.car===2 ? .566 : .64);
      u.body.value.set(car.half,car.nose,d.brake,d.reverse?1:0);
      const garage=placeSite(view.link.id);
      u.stored.value[0].w=0;
      if(garage?.kind==='garage'&&Math.abs(view.s-garage.s)<120){
        d.freeway?.parking?.stored.forEach((v,i)=>{
          const station=garage.s-v.z;
          const point=view.link.at(station,v.x);
          const angle=view.link.frame(station).yaw+v.yaw;
          const spec=models[v.car];
          u.stored.value[i].set(point.x,point.y,point.z,spec.half);
          u.storedDir.value[i].set(-Math.sin(angle),spec.nose,-Math.cos(angle));
        });
      }
      u.high.value=smooth((d.speed-21)/27);
      u.wet.value=view.wet;
      u.detail.value=view.quality;

      lights.length=0;
      const reverse=view.link.id>=links.length, inside=road.tunnel(d.s);
      for (const lamp of field.local(at)) {
        if (lamp.reverse!==reverse && (inside||lamp.indoor||lamp.canopy)) continue;
        if (Math.abs(lamp.deck-at.y)>3.6||lamp.position.distanceToSquared(at)>46*46) continue;
        lights.push(lamp);
      }
      lights.sort((a,b)=>a.position.distanceToSquared(at)-b.position.distanceToSquared(at));
      finishes.reflections(camera,field,reverse,inside);
    },
    dispose() {
      lights.length=0;
      shadows.dispose();
      glaze.dispose();
      deck.dispose();
      finishes.dispose();
    }
  };
}
