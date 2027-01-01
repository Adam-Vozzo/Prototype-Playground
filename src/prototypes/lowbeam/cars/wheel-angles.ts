import type { Car } from '../chassis.ts'
import { IBIS_BODY } from './ibis-spec.ts'
import { TOBI_BODY } from './tobi-spec.ts'

// A half-track is measured from the body centreline to one wheel centre.
// Geometry and replay simulation share the same wheelbase and tyre radius.
const aster={frontZ:-1.34,rearZ:1.24,tyreRadius:.325} as const
export const runningGear=[
  {body:aster,halfTrack:[.782,.799]},
  {body:IBIS_BODY,halfTrack:[.793,.808]},
  {body:TOBI_BODY,halfTrack:[.704,.709]},
] as const

// At parking speed the rack has considerably more lock than at full speed.
export function rackLock(steerRad:number,speedMps:number) {
  const v2=speedMps*speedMps
  const full=.33/(1+v2/104)+.043*v2/(v2+290)
  return Math.tan(steerRad*(full/.33))
}

const turn=2*Math.PI

/** The four phases correspond to the rear left, rear right, front left and
 * front right instances in rolling.ts. Only checkpoints need a new object. */
export class WheelAngles {
  readonly radians:[number,number,number,number]=[0,0,0,0]
  // Fraction of road speed at the rear tread. A locked pair retains
  // its exact angle, including during a slide or a replay seek.
  rearRolling=1

  step(car:Car,dt:number,speedMps:number,steerRad:number) {
    const {body,halfTrack}=runningGear[car]
    this.advance(speedMps*dt/body.tyreRadius,rackLock(steerRad,speedMps),body.rearZ-body.frontZ,halfTrack)
  }

  // The outer tyre travels farther. The front axle also sweeps across the
  // corner, with both front spindles aimed at the same turning centre.
  advance(angle:number,lock:number,base:number,track:readonly [number,number]) {
    if(!angle)return
    const front=track[0]*lock/base,rear=track[1]*lock/base
    const p=this.radians
    const rearStep=angle*this.rearRolling
    if(rearStep){
      p[0]=(p[0]+rearStep*(1+rear))%turn
      p[1]=(p[1]+rearStep*(1-rear))%turn
    }
    p[2]=(p[2]+angle*Math.sqrt((1+front)**2+lock*lock))%turn
    p[3]=(p[3]+angle*Math.sqrt((1-front)**2+lock*lock))%turn
  }

  copy() {
    const next=new WheelAngles()
    next.rearRolling=this.rearRolling
    for(let i=0;i<4;i++)next.radians[i]=this.radians[i]
    return next
  }
}
