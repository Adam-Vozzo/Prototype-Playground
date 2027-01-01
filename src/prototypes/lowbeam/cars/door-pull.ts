import type { Parts } from './finishes'
import type { P } from './loft'
import { lerp, tau } from './loft'
import type { Car } from '../chassis'

type Surface=(z:number,y:number,d:number)=>P

// Press the pull into a gasket on the door skin. Each surface follows the
// actual crown of the door rather than a box projecting from the panel.
export function doorPull({black,trim,paint,metal}:Parts,at:Surface,car:Car) {
  const half=car===2?.106:.094
  const depth=car===2?.034:car===1?.022:.019
  const height=car===2?.026:.024
  const recess=(u:number,v:number):P=>{
    const t=2*u-1,k=2*v-1
    return at(half*t,height*k*(1-.38*t**8),.004+.006*t**8+.002*k*k)
  }
  black.skin(12,4,recess,(u,v)=>v===0||v===1||u===0||u===1?0x20262f:0x080d13)
  const casting=car===0?paint:trim
  const profile=[[-.009,.009],[-.007,depth-.002],[-.002,depth],[.013,depth-.002],[.017,.009],[.017,.001]]
  const face=(u:number,i:number):P=>{
    const t=2*u-1,[y,d]=profile[i]
    return at((half-.008)*t,.005+(y-.005)*(1-.25*t**6),lerp(d,.005,t**8))
  }
  const tone=car===0?[0x71747a,0xbac0c5,0xe8e8e8,0xfbfbfa,0xd9dbd9,0xa2a3a2]:
    car===1?[0x111619,0x232931,0x373e45,0x424a53,0x282d33,0x161918]:
      [0x171a1e,0x21272b,0x353c44,0x33383e,0x454b54,0x21272c]
  casting.skin(12,5,(u,v)=>face(u,Math.round(v*5)),(_,v)=>tone[Math.round(v*5)])
  if(car===1){
    metal.skin(9,1,(u,v)=>at(.119*(u-.5),.009+.003*v,.022-.004*(2*u-1)**6),0xc1c1ba)
    return
  }
  const key=car===2?.131:.117
  const profileKey=[[.012,.001],[.012,.006],[.0095,.008],[.003,.008]]
  metal.skin(12,3,(u,v)=>{
    const [r,d]=profileKey[Math.round(v*3)]
    return at(key+r*Math.cos(u*tau),-.007+r*Math.sin(u*tau),d)
  },(_,v)=>v<.3?0x242b32:v<.8?0xbcbdb4:0x797d80)
  black.skin(1,1,(u,v)=>at(key+.013*(u-.5),-.0086+.0032*v,.0087),0x090b10)
}
