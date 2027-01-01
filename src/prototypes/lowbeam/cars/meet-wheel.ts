import { plus, tau } from './loft'
import type { Batch, P } from './loft'
import type { RivalBody } from './rival-form'

// Stationary hub and brake hardware shares the baked body draw. Give exposed
// metal its own finish before the coloured exterior wheel is merged into it.
export function showWheel(metal:Batch,style:RivalBody,s:number,close:boolean){
  const tint={notch:0xbc6334,hatch:0x4d93d4,estate:0xf5a424,targa:0xae2249,gt:0xed3223}[style]
  const polar=(x:number,r:number,t:number):P=>[x,r*Math.cos(t),r*Math.sin(t)]
  const ring=(x:number,r:number,w:number,colour:number,n=24)=>{
    metal.skin(n,1,(u,v)=>polar(x,r+w*v,tau*u),colour)
  }
  const t=s*(style==='gt'?.511:style==='notch'?.382:.811)
  const shoe=(u:number,v:number,d=0):P=>{
    const q=u*2-1
    return polar(.104-.006*q**4-.032*d,.117+.061*v+.012*(1-2*v)*q**6,t+.459*q)
  }
  if(!close){
    ring(.083,.046,.108,0x949497,12)
    ring(.125,.017,.032,0x525357,8)
    metal.skin(4,1,shoe,tint)
    return
  }
  // Concentric tool marks, floating bell and a coloured opposed caliper.
  metal.skin(24,3,(u,v)=>polar(.0825,.066+.088*v,tau*u),
    (_,v)=>v===0?0x53565e:v===1?0x8f9394:0xaba9a4)
  ring(.083,.106,.0024,0x767572)
  ring(.083,.14,.002,0x686962)
  metal.skin(6,2,shoe,tint)
  for(const k of [0,1]){
    metal.skin(6,1,(u,v)=>shoe(u,k,v),tint)
    metal.skin(1,1,(u,v)=>shoe(k,u,v),tint)
  }
  for(const j of [0,1]){
    metal.skin(2,1,(u,v)=>plus(shoe(.25+.5*u,.476+.102*j+.052*v),[.002,0,0]),0xf5e6c8)
  }
  // Polished flange and the valve seat.
  ring(.124,.232,.006,0xe9e8e2,36)
  const valve=polar(.127,.226,2.36)
  metal.rod(plus(valve,[-.013,0,0]),valve,.0045,0x21212a,6)
  // Machined cap, sunken sockets and hexagonal studs.
  ring(.126,0,.049,0x4c5057,16)
  ring(.127,0,.019,0x171d23,12)
  const count=style==='estate'||style==='notch'?4:5
  for(let i=0;i<count;i++){
    const p=polar(.127,.034,(i+.5)*tau/count)
    const bolt=(u:number,v:number,x:number):P=>plus(p,polar(x,v,u*tau))
    metal.skin(6,1,(u,v)=>bolt(u,.011*v,.001),0x17191f)
    metal.skin(6,2,(u,v)=>bolt(u,v===1?0:.0071,v===0?.001:.005),
      (_,v)=>v===0?0x757776:0xe6e3db)
  }
  metal.quad([.13,.005,-.014],[.13,-.001,0],[.13,-.01,0],[.13,.005,-.014],0xe6e9ee)
  metal.quad([.13,.005,.014],[.13,-.001,0],[.13,-.01,0],[.13,.005,.014],0xe6e9ee)
}
