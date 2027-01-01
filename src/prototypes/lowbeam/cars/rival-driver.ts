import { bonnet } from './rival-form'
import { stations } from './rival-roof'
import { lerp, plus, sides, tau } from './loft'
import type { RivalBody } from './rival-form'
import type { RivalParts } from './rival'
import type { P } from './loft'

// Only the top of the racing cabin is exposed through the tinted glass.
// Keep the helmet, shoulder belts and steering rim as part of the trim
// and flash draws. The parked cars instead have their full empty cabins.
export function racer({trim,flash}:RivalParts,style:RivalBody){
  const [foot,a,,heel,h]=stations[style]
  const y=h-.146,z=a+.194
  const dark=0x141923
  const shell={notch:0xeee3c6,hatch:0xbed3e9,estate:0xd7c88e,targa:0xd1a8ab,gt:0x797e85}[style]
  trim.skin(6,6,(u,v)=>{
    const q=1.71*(u-.5)
    return plus(bonnet(q,lerp(foot+.042,heel-.047,v)),[0,.014,0])
  },0x10141b)
  // Instrument hood, top of the dash and a thin rear-view mirror.
  trim.skin(5,3,(u,v)=>{
    const q=2*u-1
    const arc=[[.19,.841],[.33,.904],[.526,.892],[.537,.848]][Math.round(3*v)]
    return [.654*q,arc[1]-.024*q*q,foot+arc[0]-.023*q*q]
  },0x212731)
  trim.pod([.332,.904,foot+.411],[.168,.059,.108],0x252d39,.497,7)
  trim.box([0,h-.096,a-.096],[.193,.048,.038],dark)
  trim.rod([0,h-.08,a-.096],[0,h-.028,a-.037],.012,dark,4)
  for(const s of sides){
    const seat:P=[s*.332,y-.129,z+.177]
    trim.pod(seat,[.209,.146,.073],dark,.52,7)
    trim.pod(plus(seat,[0,.146,0]),[.104,.071,.071],0x222833,.466,6)
    for(const k of sides){
      const band=(u:number,v:number):P=>[s*.332+k*(.094+.039*u-.031*v),y-.169+.108*v,z+.093+.038*v]
      flash.skin(1,1,band,0x997e70)
    }
  }
  // The dark visor wraps the helmet, with a thin polished top edge.
  const head:P=[.332,y,z]
  const helmet=(u:number,v:number,out=0):P=>{
    const t=(u-.5)*tau,rad=Math.cos(v)
    return plus(head,[(.109+out)*Math.sin(t)*rad,.126*Math.sin(v),-(.119+out)*Math.cos(t)*rad])
  }
  trim.skin(10,6,(u,v)=>helmet(u,(v-.5)*Math.PI),shell)
  trim.skin(6,2,(u,v)=>helmet(.2+.6*u,-.165+.56*v,.004),
    (_,v)=>v===.5?0x263444:0x090c13)
  flash.skin(6,1,(u,v)=>helmet(.2+.6*u,.319+.088*v,.006),0xdcddde)
  trim.pod([.332,y-.174,z+.022],[.194,.102,.124],0x282d35,.65,8)
  const ring=(t:number):P=>[.332+.126*Math.cos(t*tau),y-.133+.118*Math.sin(t*tau),z-.275+.023*Math.sin(t*tau)]
  trim.rail(11,ring,.017,0x151b24,4)
  const hub=plus(head,[0,-.133,-.275])
  trim.rod([.332,.862,foot+.407],hub,.044,dark,6,.036)
  trim.rod(hub,plus(hub,[0,0,.013]),.039,0x2d3034,6,.002)
  for(const s of sides){
    const elbow=plus(head,[s*.151,-.179,-.036])
    const hand=ring(s===1?.058:.442)
    trim.rod(elbow,hand,.041,0x262933,5,.032)
    trim.pod(hand,[.037,.046,.039],0x5f6068,.6,5)
    trim.quad(plus(hub,[0,.012,0]),plus(hub,[0,-.014,0]),
      plus(hand,[0,-.027,-.004]),plus(hand,[0,-.011,-.004]),0x252833)
  }
}
