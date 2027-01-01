import { bell, lerp, spline, step } from './loft'
import type { P } from './loft'
import { hubY } from './rival-gear'
export { axle, hubY } from './rival-gear'

export type RivalBody='notch'|'hatch'|'estate'|'targa'|'gt'

export const arch = .35
export const half = 2.198
export const shadow = 0x10121a
export const smoke = 0x232833
export const bright = 0xc9cdd0
export const shoulder=spline([[-half,.683],[-1.6,.75],[-.9,.793],[.05,.819],[.88,.846],[1.525,.894],[half,.902]])

export function outside(z:number,y:number) {
  const d=Math.abs(z+.0175)-1.3125
  const f=bell((Math.hypot(d,Math.max(0,y-hubY))-.35)/.089)
  return .894-.058*(z/half)**8-.045*step(.485,.153,y)-.036*step(.58,shoulder(z),y)
    +.016*f-.014*bell((y-.272)/.062)+.014*bell((y-.483)/.053)
}
export function side(s:number,z:number,y:number,k=0):P { return [s*(outside(z,y)+k),y,z] }
function curve(q:number) { return .47*(1-q*q)+.53*Math.sqrt(Math.max(0,1-q**8)) }
export function face(s:number,x:number,y:number,k=0):P {
  const q=Math.min(1,Math.abs(x)/outside(half*s,y))
  const lift=.068+.046*bell((y-.447)/.084)-.023*step(.64,.901,y)-.035*step(.349,.129,y)
  return [x,y,s*(half+curve(q)*lift+k)]
}
export function bonnet(q:number,z:number):P {
  const y=shoulder(z)+.017*(1-q*q)+.021*(1-q**22)
  const x=q*outside(z,shoulder(z))
  const end=face(Math.sign(z),x,y)[2]
  return [x,y,lerp(z,end,step(1.96,half,Math.abs(z)))]
}
