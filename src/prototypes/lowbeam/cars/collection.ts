import type {Scene} from 'three';
import {finish, type Car, type Contents} from '../chassis.ts';
import {createCoupe,type Coupe} from './index.ts';
import {createIbis} from './ibis.ts';
import {createTobi} from './tobi.ts';
import type {Drive} from '../drive.ts';
import {placeSite} from '../freeway/service-sites.ts';

const rims=['silver','bronze','dark'] as const;
const wings=['clean','street','circuit','touring'] as const;
const stripes=['plain','pinstripe','works'] as const;
const factory=[createCoupe,createIbis,createTobi];

// The driver can inspect the exact build they will get into. Move the
// steering camera between cars. Nobody has to swap meshes to take the keys.
export function collection(){
  const cars=new Map<Car,Coupe>();
  const setups=new Map<Car,string>();
  function fit(id:Car,spec:Contents){
    let car=cars.get(id);
    if(!car){car=factory[id](spec.paint);cars.set(id,car);}
    const key=[spec.paint,spec.rims,spec.livery,spec.wing,spec.plate,...spec.upgrades].join('/');
    if(setups.get(id)!==key){
      car.setLivery(stripes[spec.livery]);car.setPaint(spec.paint);
      car.setRims(rims[spec.rims]);car.setSpoiler(wings[spec.wing]);
      car.setPlate(spec.plate);car.setBuild(spec.upgrades);
      setups.set(id,key);
    }
    car.root.userData.ownedCar=true;
    car.root.userData.modelId=id;
    return car;
  }
  function parked(d:Drive,scene:Scene){
    const j=d.freeway!,site=placeSite(j.link.id);
    const near=site?.kind==='garage'&&Math.abs(j.s-site.s)<120;
    for(const [id,model] of cars)if(id!==d.car)model.root.visible=false;
    if(!near)return;
    for(const spot of j.parking.stored){
      const {car:id,x,z,yaw}=spot;
      if(id===d.car)continue;
      const s=site.s-z;
      const current=fit(id,d.profile.parked[id]??finish(id));
      const model=current.root;
      if(model.parent!==scene)scene.add(model);
      j.link.at(s,x,.009,model.position);
      const frame=j.link.frame(s);
      const pitch=Math.asin(frame.f.y);
      model.rotation.set(pitch*Math.cos(yaw),frame.yaw+yaw,pitch*Math.sin(yaw),'YXZ');
      model.visible=true;
      const wear=d.profile.condition[id];
      current.setDriver(false);current.reverseLamps(false);current.setHeat(0,0);
      current.setDoor(0);current.setHood(0);current.setCanopy(j.link,s);
      current.setWear(wear.wearLeft,wear.wearRight,wear.wearNose);
      current.setWet(.12);current.update(0,0,0,0,0);
    }
  }
  function release(){
    for(const car of cars.values()){car.root.removeFromParent();car.dispose();}
    cars.clear();setups.clear();
  }
  return {fit,parked,release};
}
