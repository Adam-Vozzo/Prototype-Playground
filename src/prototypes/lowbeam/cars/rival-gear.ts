import { rackLock } from './wheel-angles.ts'
import type { WheelAngles } from './wheel-angles.ts'

// The road model and fixed-step replay share these dimensions in metres.
// Half-tracks and axial wheel scales are ordered front, rear. Only Rei's
// GT has the wider track and staggered tyres. The rolling radius is common.
export const axle=[-1.33,1.295] as const
export const hubY=.32
const street={halfTrack:[.775,.775],frontWidth:1,rearWidth:1} as const
const gt={halfTrack:[.814,.827],frontWidth:1.132,rearWidth:1.21} as const
export const rivalGear=(id:number)=>id===4?gt:street

export function advanceRivalWheels(angles:WheelAngles,id:number,dt:number,speedMps:number,steerRad:number) {
  angles.advance(speedMps*dt/hubY,rackLock(steerRad,speedMps),axle[1]-axle[0],rivalGear(id).halfTrack)
}
