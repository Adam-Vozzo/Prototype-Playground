import type { Group } from 'three'
import type { Finishes } from './finishes'
import { rotorTrack } from './brakes'
import { polar, nut, turn, sidewall } from './wheels'
import { runningGear } from './wheel-angles'
import { caliperAngle, wheelset } from './rolling'
import { TOBI_BODY } from './tobi-spec'
import { lerp, sides, tau } from './loft'
import type { P } from './loft'

// Small 15-inch centrifugal wheels. The blades have an open throat, a
// folded trailing edge and a machined face. Four deep studs surround the cap.
export function turbines(root:Group,finishes:Finishes) {
  const stock=finishes.batch(true)
  const rubber=sidewall(.186,.108)
  const {tyre,black,rim,metal}=stock
  turn(tyre,[[-.088,.188],[-.097,.223],[-.094,.258],[-.088,.28],[-.066,.294],
    [.064,.294],[.082,.288],[.094,.274],[.1,.249],[.102,.221],[.099,.204],[.091,.187]],
    0x424550,48,rubber)
  turn(tyre,[[.1,.225],[.103,.227],[.102,.229]],0x64656b,48,rubber)
  for(const x of [-.05,-.019,.019,.05])turn(black,[[x-.003,.2946],[x+.003,.2946]],0x090c12,36)
  for(let i=0;i<32;i++) {
    const k=i*tau/32
    for(const s of sides)black.quad(polar(.079*s,.29,k),polar(.079*s,.29,k+.014),
      polar(.042*s,.2949,k+.077),polar(.042*s,.2949,k+.058),0x080b0e)
  }
  turn(black,[[-.087,.181],[-.086,.034],[.032,.034],[.032,.176],[.086,.177]],0x171c25,32)
  turn(metal,[[.035,.076],[.037,.134],[.035,.138]],0x67676a,32,rotorTrack(.089,.136))
  turn(metal,[[.087,.173],[.094,.18],[.098,.187],[.095,.194],[.089,.197]],
    [0x6e757e,0xf8f3ed,0xf3ede4,0xc3c6ca,0x9ea2a7],48)
  turn(rim,[[.06,.163],[.084,.17],[.086,.173],[.096,.176]],
    [0x595f68,0x757982,0xbcbfc2,0xfafafa],42)
  turn(rim,[[.055,.012],[.082,.019],[.083,.055],[.086,.059],[.094,.064],[.094,.09],[.098,.096],[.097,.103],[.088,.106]],
    [0x515760,0x8d8985,0x9a9a9e,0x737781,0xc7c6c5,0xececef,0xfafafa,0xfcfafa,0x989a9d],42)
  turn(metal,[[.0943,.069],[.0943,.071]],0xdfddd7,42)
  for(let k=0;k<14;k++) {
    const a=tau*k/14
    const rows=[[.097,.097,.013],[.108,.097,.011],[.149,.095,.012],[.173,.086,.015]]
    const blade=(u:number,v:number):P=>{
      const [r,x,t]=rows[Math.round(v*3)]
      const [d,w]=[[-.024,-1],[-.004,-1],[0,-.73],[-.002,.82],[-.012,1],[-.027,1]][Math.round(u*5)]
      return polar(x+d,r,a+t*w/r+.162*v)
    }
    rim.skin(5,3,blade,(u)=>[0x676e76,0xe5e5e7,0xffffff,0xffffff,0xbabdc2,0x595e68][Math.round(u*5)],false,
      undefined,(u,v)=>[(k+u-.5)/14,-rows[Math.round(v*3)][0]])
  }
  turn(metal,[[.083,.019],[.089,.022],[.089,.024],[.085,.025]],0xcacccc,20)
  turn(black,[[.089,0],[.089,.021]],0x101824,20)
  const dark=black.indexCount,bright=metal.indexCount
  for(let k=0;k<14;k++){
    const a=tau*k/14
    metal.skin(3,1,(u,v)=>polar(.0982,.094+v*.002,lerp(a,a+.192,u)),0x949aa0)
    const groove=(u:number,v:number)=>polar(.0945,.076+.011*v,a+.19+.077*u+.053*v)
    black.skin(1,1,groove,0x272831)
  }
  for(let i=0;i<4;i++)nut(stock,tau*(i+.5)/4)
  for(const s of sides)metal.quad([.09,-.006,0],[.09,.007,s*.016],[.09,.003,s*.006],[.09,.001,0],0xf7d889)
  metal.rod(polar(.084,.163,.19),polar(.099,.161,.19),.004,0x94979e,6)
  const caliper=finishes.batch().trim
  caliper.skin(9,4,(u,v)=>polar(.05+.009*Math.sin(Math.PI*v),.087+.052*v,
    caliperAngle+(u-.5)*.725),0xa63222)
  return wheelset(root,[TOBI_BODY.frontZ,TOBI_BODY.rearZ],TOBI_BODY.tyreRadius,runningGear[2].halfTrack,1,
    [[black,dark],[metal,bright],tyre,rim],caliper,1,.065)
}
