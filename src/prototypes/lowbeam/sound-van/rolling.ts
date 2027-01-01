import { lerp, sides, tau } from '../cars/loft'
import type { Batch, P, XY } from '../cars/loft'
import { abs, axes, chrome, coal, seal, wheelY } from './finishes'
import type { Parts } from './finishes'

function wheel({trim,metal,ink}:Parts,s:number,z:number) {
  const q=(x:number,r:number,a:number):P=>[s*(.773+x),Math.max(0,wheelY+Math.cos(a)*r),z+Math.sin(a)*r]
  function turn(batch:Batch,profile:XY[],tones:number|number[],n=36) {
    const row=(v:number)=>Math.round(v*(profile.length-1))
    batch.skin(n,profile.length-1,(u,v)=>{
      const [x,r]=profile[row(v)]
      return q(x,r,u*tau)
    },typeof tones==='number'?tones:(_,v)=>tones[row(v)])
  }
  turn(trim,[[-.096,.197],[-.111,.245],[-.105,.291],[-.091,.31],[-.071,.32],
    [.071,.32],[.093,.311],[.106,.295],[.111,.274],[.111,.246],[.105,.204]],
    [coal,seal,seal,0x23272f,abs,abs,0x282e38,0x24262c,abs,abs,seal],42)
  ink.ink('tyre',40,4,(u,v)=>q([.11,.113,.113,.112,.109][4*v],.213+.077*v,u*tau),[0],0xd7d6de,(u,v)=>[s<0?u:1-u,v])
  for(const x of [-.049,0,.049])turn(trim,[[x-.004,.3205],[x+.004,.3205]],coal,36)
  for(const k of sides)for(let i=0;i<28;i++){
    const a=tau*i/28
    trim.quad(q(k*.054,.321,a),q(k*.054,.321,a+.017),q(k*.095,.311,a+.114),q(k*.095,.311,a+.088),seal)
  }
  turn(trim,[[-.084,.215],[-.088,.001],[.059,.001],[.059,.206]],coal,26)
  turn(metal,[[.06,.058],[.061,.144],[.063,.147],[.06,.153]],[0x42474b,0x786d60,0x9a938b,0x363740],28)
  turn(metal,[[.056,.193],[.078,.194],[.095,.197],[.112,.205],[.112,.213],[.104,.219]],
    [0x262c35,0x818280,0xaba49e,0xf8f1dc,0xd4d0cc,0x777471],42)
  turn(metal,[[.081,.003],[.087,.034],[.092,.061],[.084,.081],[.076,.091]],
    [0xe3d4b6,0xf9dfbb,0xb8a081,0x948574,0x776857],28)
  turn(trim,[[.094,.001],[.094,.036]],0x1c2734,20)
  turn(metal,[[.095,.032],[.096,.036]],0xcb693d,20)
  ink.ink('cap',1,1,(u,v)=>[s*.8695,wheelY+.054*(v-.5),z-s*(u-.5)*.054],[.024],0xd4c5b0)
  for(let i=0;i<8;i++){
    const a=i*tau/8
    // Eight shallow dished paddles. The edges turn down into the barrel.
    metal.skin(5,3,(u,v)=>{
      const [r,x,w]=[[.073,.086,.018],[.122,.102,.023],[.173,.1,.034],[.201,.081,.041]][3*v]
      const [k,d]=[[-1,-.016],[-1,-.005],[-.82,0],[.82,0],[1,-.005],[1,-.016]][Math.round(5*u)]
      return q(x+d,r,a+k*w/r+.053*v)
    },u=>[0x4b4545,0xb19475,0xe4c19b,0xccc1af,0x937e6b,0x625950][Math.round(u*5)])
  }
  for(let i=0;i<6;i++){
    const a=i*tau/6
    const p=(x:number,r:number,u:number):P=>{
      const pt=q(x,.052,a)
      return [pt[0],pt[1]+r*Math.cos(u*tau),pt[2]+r*Math.sin(u*tau)]
    }
    trim.skin(7,1,(u,v)=>p(.093,.014*v,u),seal)
    metal.skin(6,2,(u,v)=>p(v===0?.092:.107,v===1?.0001:.0085,u),(_,v)=>v<.1?0x6a635a:chrome)
  }
  trim.rod(q(.097,.18,.413),q(.117,.182,.413),.004,seal,5)
  metal.rod(q(.115,.182,.413),q(.122,.183,.413),.005,chrome,5)
}

function underside({trim,metal}:Parts) {
  trim.box([0,.239,.013],[1.139,.096,4.237],coal)
  trim.box([0,.353,0],[1.104,.196,4.19],seal)
  for(const s of sides) {
    trim.box([s*.499,.195,0],[.093,.069,3.741],0x171c21)
    trim.box([s*.714,.202,0],[.202,.067,1.766],seal)
    for(const e of sides){
      const corners=(h:number):P[]=>[[.559,1.694],[.825,1.694],[.825,1.951],[.736,2.057],[.559,2.093]]
        .map(([x,z])=>[s*x,h,e*z])
      trim.section(corners(.158),corners(.227),seal)
    }
  }
  for(const z of axes)trim.rod([-.717,.253,z],[.717,.253,z],.045,seal,9)
  trim.pod([0,.267,1.338],[.152,.101,.141],abs,.64,10)
  const pipe=(x:number,y:number,z:number):P=>[x,y,z]
  metal.rail(16,t=>pipe(.418+.158*Math.sin(t*2.6),.173+.054*Math.cos(t*Math.PI),lerp(-.826,2.118,t)),.026,0x696260,8)
  metal.pod([.526,.145,1.828],[.127,.075,.266],0x585451,.65,12)
  for(const [r0,r1,a,b,tint] of [[.048,.053,2.04,2.257,0x918477],[.053,.049,2.257,2.269,chrome],[.049,.044,2.269,2.265,0xcfc5b9],[.044,.043,2.265,2.124,0x322e2c]]){
    metal.rod([.512,.124,a],[.512,.124,b],r0,tint,18,r1)
  }
  trim.rod([.512,.124,2.123],[.512,.124,2.126],.044,coal,16,.0001)
}

export function runningGear(parts:Parts) {
  for(const s of sides)for(const z of axes)wheel(parts,s,z)
  underside(parts)
}
