import { Frame, pack } from '../workshop/model.ts'
import { dispenser, order, tray as servingTray } from './order.ts'
import { kitchen } from './kitchen.ts'
import { drinks } from './drinks.ts'
import { canopy } from './canopy.ts'
import { wall } from './wall.ts'
import { service } from './service.ts'

export function model(){
  const frame=new Frame().part('shell',15)
  const fixtures=new Frame().part('detail',29)
  const door=new Frame().part('detail',0)
  const tray=new Frame().part('detail',0)
  const bowl=new Frame().part('detail',0)
  const glass=new Frame().part('glass',0)
  wall(frame,glass)
  canopy(frame)
  kitchen(fixtures,glass)
  drinks(fixtures,glass)
  service(frame.part('shell',13))
  dispenser(fixtures,door.at(0,.034,-.03))
  servingTray(tray)
  order(bowl)
  // Broad blue sky, sodium on the canopy rim and a soft quay return.
  frame.lamp([-8.516,6.6,5.901],[1.37,0,0],[0,0,1.07],[.51,-.81,-.24],0xbcdcff,3.78)
  frame.lamp([12.211,6.3,3.13],[1.43,0,0],[0,0,1.02],[-.56,-.79,-.14],0xbadaff,4.72)
  frame.lamp([-2.542,7.1,15.728],[2.62,0,0],[0,0,1.91],[.119,-.64,-.76],0xffbd7b,3.24)
  frame.lamp([1.55,7,-1.41],[5,0,0],[0,0,4.42],[0,-1,0],0x91b9e5,.095)
  frame.lamp([-3.16,4.72,-5.34],[1.752,0,0],[0,0,1.25],[.37,-.52,.76],0xffb679,.641)
  const pieces={frame,fixtures,glass,door,tray,bowl}
  const faces=[...frame.model.faces,...fixtures.model.faces]
  const height=pack(faces)
  const lights=[...frame.model.lights,...fixtures.model.lights]
  return {pieces,faces,height,lights}
}
