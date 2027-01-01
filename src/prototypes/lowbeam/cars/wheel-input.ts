import type { Car } from '../chassis.ts'
import { rackLock } from './wheel-angles.ts'

// steer is Drive's normalized command. Both views use the road wheel
// angle, so a short motorway correction cannot demand a parking manoeuvre.
// A progressive rack keeps useful travel near centre and reaches each
// car's original end stop at full lock, even for a stationary photograph.
const parking=.33
const gain=2.3
export function wheelInput(steer:number,speed:number) {
  const delta=Math.atan(rackLock(steer*parking,speed))
  const x=Math.min(1,Math.max(-1,delta/parking))
  return gain*x/Math.sqrt(1+(gain*gain-1)*x*x)
}

// Positive radians turn the top of the wheel to the driver's right.
// The short Tobi wheel has a gentler end stop to clear its gauge strip.
export function handwheel(car:Car,steer:number,speed:number) {
  const input=wheelInput(steer,speed)
  return input*(car===0?1.92:car===1?1.81:1.73-.44*input*input)
}
