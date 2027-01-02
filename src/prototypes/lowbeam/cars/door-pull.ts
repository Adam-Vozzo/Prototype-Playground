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
  const corner=(t:number)=>Math.sign(t)*Math.abs(t)**.49
  const pocket=(u:number,border:number,d:number,r=1)=>
    at((half-border)*corner(Math.cos(u*tau))*r,(height-border)*corner(Math.sin(u*tau))*r,d)
  const lip=[[-.004,-.001],[-.001,.004],[.001,.0049],[.002,.0036]]
  const flange=car===2?trim:paint
  flange.skin(20,3,(u,v)=>{
    const [b,d]=lip[Math.round(v*3)]
    return pocket(u,b,d)
  },(_,v)=>car===2?0x262930:v===1?0x82848b:0xf0f1f2)
  // A shallow finger cup with a black return under the rolled edge.
  black.skin(20,3,(u,v)=>pocket(u,.002+v*.004,.0036+.002*Math.sin(v*Math.PI),v===1?0:1),
    (_,v)=>v===0?0x151a1f:v<.5?0x333840:0x0a0c10)
  const casting=car===0?paint:trim
  const profile=[[-.004,.004],[-.007,.01],[-.006,depth-.001],[-.004,depth],
    [.012,depth-.0008],[.015,depth-.0026],[.016,.007],[.015,.003]]
  const face=(u:number,i:number):P=>{
    const t=Math.sin((u-.5)*Math.PI),[y,d]=profile[i]
    return at((half-.008)*t,.005+(y-.005)*(1-.29*t**10),lerp(d,.0045,t**16))
  }
  const tone=car===0?[0x353942,0x464d58,0x82868b,0xe2e3e3,0xfafafa,0xfafafa,0xaaaeb1,0x76787d]:
    car===1?[0x111619,0x191b20,0x232931,0x373e45,0x424a53,0x323b43,0x282d33,0x161918]:
      [0x171a1e,0x191d22,0x21272b,0x353c44,0x33383e,0x454b54,0x272c34,0x21272c]
  casting.skin(12,7,(u,v)=>face(u,Math.round(v*7)),(_,v)=>tone[Math.round(v*7)])
  if(car===1){
    metal.skin(9,1,(u,v)=>at(.119*(u-.5),.009+.003*v,.022-.004*(2*u-1)**6),0xc1c1ba)
    return
  }
  const key=car===2?.131:.117
  const profileKey=[[.0128,.001],[.012,.005],[.011,.007],[.009,.007],[.008,.006],[0,.006]]
  metal.skin(16,5,(u,v)=>{
    const [r,d]=profileKey[Math.round(v*5)]
    return at(key+r*Math.cos(u*tau),-.007+r*Math.sin(u*tau),d)
  },(_,v)=>v<.3?0x242b32:v<.8?0xd3d6d2:0x85898b)
  black.skin(1,1,(u,v)=>at(key+.0028*(u-.5),-.007+.011*(v-.5),.0063),0x06090b)
}
