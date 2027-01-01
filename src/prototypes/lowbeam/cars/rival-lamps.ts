import { lerp, sides, tau } from './loft'
import { rivalFront } from './rival-front'
import { face, side } from './rival-form'
import type { RivalBody } from './rival-form'
import type { RivalParts } from './rival'
import type { P } from './loft'

// A paired incandescent pattern per driver. Solid red shapes carry the
// identity from a distance, while the inner ribs break them up on a pass.
function signature({trim,tails}:RivalParts,s:number,style:RivalBody) {
  const lens=(x:number,y:number,d=.021)=>face(1,s*x,y,d)
  const bar=(x:number,y:number,w:number,h:number,sweep=0,rise=0)=>{
    const at=(u:number,v:number,d:number)=>lens(x+w*u+sweep*v,y+h*v+rise*u,d)
    trim.skin(5,2,(u,v)=>at(u,v,.018),0x701421)
    tails.skin(6,4,(u,v)=>at(.028+.944*u,.042+.916*v,.024),
      (u,v)=>u===0||u===1||v===0||v===1?0x860c19:v===.5?0xff4933:0xf51619)
  }
  if(style==='notch') {
    for(let i=0;i<3;i++){
      const x=.267+i*.178
      bar(x,.604,.128,.183,.043)
      for(let j=1;j<4;j++) {
        const v=.247*j
        trim.skin(2,1,(u,t)=>lens(x+.009+.043*v+.11*u,.604+.183*v+.004*t,.027),0x8a1022)
      }
    }
    tails.skin(15,1,(u,v)=>lens(.282+.504*u,.804+.017*v),0xff2820)
  }else if(style==='hatch'){
    bar(.244,.735,.539,.084,.009,.011)
    bar(.267,.624,.513,.063,.011,.012)
    trim.skin(8,1,(u,v)=>lens(.282+.483*u,.693+.013*v+.011*u),0x868b99)
  }else if(style==='estate'){
    bar(.598,.586,.191,.261,-.022)
    bar(.433,.591,.103,.168,.007)
    trim.skin(6,2,(u,v)=>lens(.281+.102*u,.602+.079*v,.019),0xaab5bd)
    for(const y of [.69,.789])trim.skin(5,1,(u,v)=>lens(.579+.203*u,y+.012*v,.029),0x5a1120)
  }else if(style==='targa'){
    // Swept red borders closing around two black blades.
    for(const d of sides) {
      tails.skin(13,4,(u,v)=>{
        const x=lerp(.232+.097*v,.789,u)
        const y=.705+d*(.073+.041*u-.052*v)
        return lens(x,y)
      },(_,v)=>v===.5?0xff5441:v===1?0x9b0e22:0xf5101f)
    }
    tails.skin(4,4,(u,v)=>lens(.724+.065*u,.599+.211*v),
      (u,v)=>u===.5||v===.5?0xff4635:0xc40c17)
    trim.skin(9,1,(u,v)=>lens(.287+.378*u,.697+.018*v,.021),0x822038)
  }else{
    for(const x of [.383,.656]){
      const ring=(u:number,r:number,d:number):P=>lens(x+r*Math.cos(u*tau),.702+r*Math.sin(u*tau),d)
      trim.skin(20,1,(u,v)=>ring(u,.119-.014*v,.02+.003*v),0x5f0d1b)
      tails.skin(20,3,(u,v)=>ring(u,.109-.042*v,.024+.002*v),
        (_,v)=>v===0||v===1?0xc30a18:0xff3627)
      trim.skin(16,1,(u,v)=>ring(u,.065*v,.022),0x21141f)
      tails.skin(12,1,(u,v)=>ring(u,.025*v,.027),0x920718)
    }
  }
  const tall=style==='estate'
  const h=tall?.211:style==='notch'?.149:.059
  trim.skin(4,2,(u,v)=>side(s,2.06+.143*u,.612+.215*v,.005),0x261522)
  tails.skin(5,3,(u,v)=>side(s,2.084+.117*u,.717+h*(v-.5),.009),
    (_,v)=>v===0||v===1?0x720d19:0xc51b21)
}

export function rivalLights(parts:RivalParts,style:RivalBody,close:boolean) {
  for(const s of sides)signature(parts,s,style)
  return rivalFront(parts,style,close)
}
