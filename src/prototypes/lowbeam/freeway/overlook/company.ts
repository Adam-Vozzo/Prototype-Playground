import * as T from 'three';
import { inPerson } from '../../regulars/presence.ts';
import { createRegular } from '../../regulars/index.ts';
import { createMeetRival } from '../../cars/meet.ts';
import { drivers } from '../../drive.ts';
import { allLinks } from '../layout/index.ts';
import type { Roadside } from '../service-sites.ts';
import type { FreewayView } from '../view.ts';
import { guests,regulars,top } from './layout.ts';
import { paintDeck } from './contact.ts';

// Keep the motorway's three batched car materials. Only visiting the upper
// level needs Mako, near car interiors or the painted floor.
export function gathering(site:Roadside,inverse:T.Matrix4){
  const road=allLinks[site.link],group=new T.Group(),here=new T.Vector3();
  group.name='Night crew · '+site.link;
  function seat(obj:T.Group,place:{along:number;x:number;yaw:number}){
    const {along,x,yaw}=place,s=site.s+along,{f,u,r}=road.frame(s);
    const rigid=new T.Matrix4().makeBasis(f,u,r).setPosition(road.at(s,x,top+.001));
    rigid.multiply(new T.Matrix4().makeRotationY(yaw)).premultiply(inverse);
    rigid.decompose(obj.position,obj.quaternion,obj.scale);
    group.add(obj);
  }
  const stalls=guests(site.link);
  const soles:T.Matrix4[]=[];
  const hosts=stalls.map(stall=>{
    const id=stall.driver,spot=regulars[id];
    const driver=inPerson(id)?createRegular(id):undefined;
    if(driver){
      // Read the actual posed ankles in deck coordinates before bending
      // into the road frame. The contact map is in the unbent survey.
      driver.root.position.set(spot.along,0,spot.x);
      driver.root.rotation.y=spot.yaw;
      driver.root.updateMatrixWorld(true);
      for(const tag of ['shoe.L','shoe.R']){
        const shoe=driver.root.getObjectByName(tag);
        if(shoe)soles.push(shoe.matrixWorld.clone());
      }
      seat(driver.root,spot);
    }
    const car=createMeetRival(id,drivers[id].paint);
    seat(car.root,stall);
    const centre=road.at(site.s+stall.along,stall.x,top+.72);
    return {driver,car,id,centre};
  });
  const contact=paintDeck(stalls,soles);
  let last=-1;
  function update(view:FreewayView,eye:T.Vector3){
    const dt=last<0?0:T.MathUtils.clamp(view.seconds-last,0,.1);
    last=view.seconds;
    const walk=view.meet?.link===site.link?view.meet:undefined;
    for(const {car,driver,id,centre} of hosts){
      car.setDistance(centre.distanceTo(eye));
      if(!driver)continue;
      driver.root.getWorldPosition(here);
      const range=here.distanceTo(eye);
      const talking=walk?.talk===id;
      const attention=talking?1:.67*(1-T.MathUtils.smoothstep(range,2.8,6));
      driver.update(dt,view.seconds*view.motion+id*.87,eye,attention,talking?walk.gesture:0);
    }
  }
  function dispose(){
    for(const {car,driver} of hosts){driver?.dispose();car.dispose();}
    group.removeFromParent();
    contact.dispose();contact.image.width=contact.image.height=1;
  }
  return {group,update,dispose,contact};
}
