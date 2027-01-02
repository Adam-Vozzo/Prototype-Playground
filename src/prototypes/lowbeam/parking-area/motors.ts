import { Matrix4, Vector3, Vector4 } from 'three';
import type { FleetCar, FleetLamp } from '../fleet/index.ts';
import { allLinks } from '../freeway/layout/index.ts';
import { placeSites } from '../freeway/service-sites.ts';
import { plan, type Emitter } from '../freeway/surface/plan.ts';
import { districts } from '../freeway/waysides/joinery.ts';
import { parkedCars, skyClub } from './plan.ts';

// The moving light rig follows the player's car. At a layover, choose the
// strongest real fitting on each side of the row once, in vehicle space.
// A walk along the aisle can't move or exchange these two highlights.
function rowLights(matrix:Matrix4,lamps:readonly Emitter[]){
  const inverse=matrix.clone().invert();
  const pair:FleetLamp[]=[];
  const power=[0,0];
  for(const lamp of lamps){
    const position=lamp.position.clone().applyMatrix4(inverse);
    const d2=position.lengthSq();
    if(d2>24*24)continue;
    const side=position.z<0?0:1;
    const flux=lamp.power/(d2+1);
    if(flux<=power[side])continue;
    power[side]=flux;
    pair[side]={position,color:lamp.color,power:lamp.power};
  }
  return {fixtures:pair,light:Math.min(.84,.11+.36*(power[0]+power[1]))};
}

// Feed the existing fleet batches only after road traffic has registered
// its headlights and motion vectors. No exhaust, occupant or lit instruments.
export function layover(){
  const yaw=new Matrix4(),rotation=new Matrix4(),back=new Vector3();
  const parks=placeSites.filter(site=>site.kind==='rest').map(site=>{
    const link=allLinks[site.link],middle=link.at(site.s,-18);
    const lamps=plan(link).canopy;
    const accent=districts.find(d=>d.name===site.name)!.accent;
    const row: FleetCar[]=parkedCars(site).map(spot=>{
      const s=site.s-spot.z;
      const f=link.frame(s);
      yaw.makeRotationY(spot.yaw);
      rotation.makeBasis(f.r,f.u,back.copy(f.f).negate()).multiply(yaw);
      // Sink the unloaded tyre radius by 5 mm at rest. The wheel shoulders
      // then meet the deck even on a slight change in the road gradient.
      const matrix=rotation.clone().setPosition(link.at(s,spot.x,-.005));
      // The fascia under the observation stairs steps back one bay.
      const bay=new Vector4(-spot.z,spot.x,spot.yaw,skyClub(site.link)?-accent:accent);
      return {matrix,parked:true,id:-site.id*100-spot.slot,kind:spot.kind,
        ...rowLights(matrix,lamps),bay,brake:0,speed:0,paint:spot.paint};
    });
    return {row,middle};
  });
  const together:FleetCar[]=[];
  return (passing:FleetCar[],eye:Vector3)=>{
    together.length=0;
    for(const park of parks){
      if(park.middle.distanceToSquared(eye)>361**2)continue;
      if(!together.length)together.push(...passing);
      together.push(...park.row);
    }
    return together.length?together:passing;
  };
}
