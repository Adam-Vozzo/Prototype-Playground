import { Matrix4, Vector3 } from 'three';
import type { FleetCar } from '../fleet/index.ts';
import { allLinks } from '../freeway/layout/index.ts';
import { placeSites } from '../freeway/service-sites.ts';
import { parkedCars } from './plan.ts';

// Feed the existing fleet batches only after road traffic has registered
// its headlights and motion vectors. No exhaust, occupant or lit instruments.
export function layover(){
  const yaw=new Matrix4(),rotation=new Matrix4(),back=new Vector3();
  const parks=placeSites.filter(site=>site.kind==='rest').map(site=>{
    const link=allLinks[site.link],middle=link.at(site.s,-18);
    const row: FleetCar[]=parkedCars(site).map(spot=>{
      const s=site.s-spot.z;
      const f=link.frame(s);
      yaw.makeRotationY(spot.yaw);
      rotation.makeBasis(f.r,f.u,back.copy(f.f).negate()).multiply(yaw);
      const matrix=rotation.clone().setPosition(link.at(s,spot.x,.012));
      return {matrix,parked:true,id:-site.id*100-spot.slot,kind:spot.kind,
        light:spot.kind===4?.39:.61,brake:0,speed:0,paint:spot.paint};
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
