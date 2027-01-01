import type { Group } from 'three'
import { rotorTrack } from './brakes'
import { runningGear } from './wheel-angles'
import { caliperAngle, wheelset } from './rolling'
import { sides, tau } from './loft'
import type { Batch, P, XY } from './loft'
import type { Finishes, Parts } from './finishes'
import { axles, wheelY } from './panels'

export const polar=(x:number,r:number,a:number):P => [x,Math.cos(a)*r,Math.sin(a)*r]

export const sidewall=(bead:number,span:number)=>(u:number,r:number):XY=>[.5-u,(r-bead)/span]

// A turned rim has a shadow inside the rolled lip. Smooth analytic normals
// keep the highlight continuous on both sides of the 360-degree UV seam.
export function turn(target:Batch,profile:XY[],tint:number|number[],n=48,coordinates?:(u:number,r:number)=>XY) {
  const row=(v:number)=>Math.round(v*(profile.length-1))
  const direction=profile.slice(1).map(([x,r],i)=>{
    const dx=x-profile[i][0],dr=r-profile[i][1]
    const k=1/Math.hypot(dx,dr)
    return [-dr*k,dx*k]
  })
  const normals=profile.map((_,i)=>{
    const a=direction[Math.max(0,i-1)],b=direction[Math.min(i,direction.length-1)]
    return [a[0]+b[0],a[1]+b[1]]
  })
  target.skin(n,profile.length-1,(u,v)=>{
    const [x,r]=profile[row(v)]
    return polar(x,r,tau*u)
  },typeof tint==='number'?tint:(_,v)=>tint[row(v)],false,(_,u,v)=>{
    const [x,r]=normals[row(v)]
    return polar(x,r,tau*u)
  },coordinates?(u,v)=>coordinates(u,profile[row(v)][1]):undefined)
}

function tyre(parts:Parts) {
  const {tyre,black}=parts
  const rubber=sidewall(.218,.108)
  turn(tyre,[[-.102,.218],[-.126,.245],[-.126,.286],[-.119,.306],[-.101,.319],[-.082,.325],
    [.084,.325],[.102,.321],[.117,.31],[.125,.288],[.126,.261],[.122,.234],[.112,.218]],0x454650,48,rubber)
  for(const x of [-.062,-.021,.021,.062]) {
    turn(black,[[x-.004,.3256],[x+.004,.3256]],0x06090d,40)
  }
  turn(tyre,[[.126,.255],[.128,.258],[.127,.26]],0x626168,48,rubber)
  turn(tyre,[[.125,.28],[.127,.282],[.126,.284]],0x5f5f66,48,rubber)
  for (let i=0;i<32;i++) {
    const angle=i*tau/32
    for(const s of sides) {
      black.quad(polar(s*.098,.323,angle),polar(s*.098,.323,angle+.011),
        polar(s*.054,.326,angle+.105),polar(s*.054,.326,angle+.091),0x090d11)
    }
  }
}

function spoke(parts:Parts,angle:number,split:boolean) {
  const {rim}=parts
  const edge=(x:number,r:number,t:number):P=>
    [x,r*Math.cos(angle)-t*Math.sin(angle),r*Math.sin(angle)+t*Math.cos(angle)]
  const facets=[0xa0a1a6,0xd4d5d8,0xffffff,0xffffff,0xc4c6cc,0x93949b]
  if(split) {
    // Each half of the casting grows from the same hub into a flared Y.
    // The inner chamfer starts precisely where the two branches separate.
    const rows=[
      [.08,.041,0,.022,0],
      [.093,.076,0,.021,0],
      [.105,.101,0,.019,0],
      [.112,.132,.004,.022,.003],
      [.115,.173,.015,.032,.0034],
      [.103,.212,.027,.051,.004],
    ]
    for(const s of sides) {
      rim.skin(5,rows.length-1,(u,v)=>{
        const [x,r,a,b,cut]=rows[Math.round(v*(rows.length-1))]
        const [depth,t]=[[-.017,a],[-cut,a],[0,a+cut],[0,b-.0035],[-.004,b],[-.017,b]][Math.round(u*5)]
        return edge(x+depth,r,s*t)
      },(u,v)=>v<=.4&&u<=.2?0xffffff:facets[Math.round(u*5)],s<0,undefined,(u,v)=>{
        const cut=v<=.4?Math.max(0,(u-.4)/.6):u
        return [angle/tau+s*cut/12,-rows[Math.round(v*5)][1]]
      },(col,row)=>row<2&&col<2)
    }
  }else{
    const rows=[[.078,.043,.029],[.096,.079,.026],[.115,.141,.019],[.114,.181,.022],[.103,.212,.028]]
    rim.skin(5,4,(u,v)=>{
      const [x,r,t]=rows[Math.round(v*4)]
      const [dx,dy]=[[-.018,-1],[-.004,-1],[0,-.8],[0,.72],[-.006,1],[-.018,1]][Math.round(u*5)]
      return edge(x+dx,r,t*dy)
    },u=>facets[Math.round(u*5)],false,undefined,(u,v)=>[angle/tau+(u-.5)/5,-rows[Math.round(v*4)][1]])
  }
}

// Deep counterbores leave the nut proud of the recess, inside the hub face.
export function nut(parts:Parts,angle:number) {
  const {black,metal}=parts
  const point=(x:number,r:number,u:number):P=>
    [x,.039*Math.cos(angle)+r*Math.cos(tau*u+angle),.039*Math.sin(angle)+r*Math.sin(tau*u+angle)]
  black.skin(8,1,(u,v)=>point(.0848,.006+.006*v,u),0x21232a)
  metal.skin(6,2,(u,v)=>point(v===0?.0844:v===1?.095:.0939,v===1?.0043:.0077,u),
    (_,v)=>v===0?0x645b54:0xdacdb8)
  black.skin(6,1,(u,v)=>point(.0951,.0046*v,u),0x292931)
}

function rim(parts:Parts,split:boolean) {
  const {rim,metal,black}=parts
  const track=rotorTrack(.091,.167)
  turn(black,[[-.11,.216],[-.11,.04],[.063,.04],[.063,.207],[.096,.207]],0x101218,32)
  turn(metal,[[.066,.042],[.066,.17],[.057,.171]],[0x282b30,0x79797b,0x272a32],32,track)
  turn(metal,[[.066,.081],[.0686,.098],[.069,.16],[.0682,.164]],[0x525154,0x737478,0x84878b,0x3b3c3e],36,track)
  // The deep shoulder pocket is visible even through the dark finish.
  turn(rim,[[.064,.204],[.092,.204],[.103,.206],[.106,.212],[.108,.221]],
    [0x393a40,0x575760,0x929398,0xe3e4e6,0xffffff])
  turn(metal,[[.105,.213],[.118,.215],[.123,.222],[.122,.229],[.111,.229]],
    [0x6c6972,0xc3bfc1,0xf8f3ed,0xe5e5e6,0x858892],48)
  turn(rim,[[.06,.019],[.083,.021],[.084,.052],[.079,.064],[.063,.064]],
    [0x666670,0xb6b8c0,0xd2d4d5,0x9c9ea3,0x6d7078],30)
  turn(metal,[[.085,.021],[.091,.022],[.093,.024],[.086,.026]],0xc6c8c8,22)
  turn(black,[[.093,0],[.093,.022]],0x25262e,22)
  for(const r of [.101,.159])turn(metal,[[.0694,r],[.0694,r+.0015]],0xa1a1a4,32,track)
  const range={dark:black.indexCount,bright:metal.indexCount}
  for(let i=0;i<14;i++) {
    const a=tau*i/14
    for(const r of [.111,.131,.151]) {
      const k=a+(r-.111)*4.72
      black.skin(2,1,(u,v)=>polar(.06946,r+.0055*(u-.5),
        k+(u===.5?.0057:.003)*(v-.5)/r),0x121215)
    }
  }
  const count=split?6:5
  for(let i=0;i<count;i++) {
    spoke(parts,i*tau/count,split)
    nut(parts,(i+.5)*tau/count)
  }
  for(const s of sides) {
    metal.quad([.094,-.006,0],[.094,.007,s*.016],[.094,.003,s*.006],[.094,.001,0],0xe7decc)
  }
  const valve=tau*.107
  black.rod(polar(.109,.198,valve),polar(.127,.193,valve),.004,0x24252c,6)
  metal.rod(polar(.122,.194,valve),polar(.13,.193,valve),.0047,0xbbbec2,6)
  return range
}

function caliper(batch:Batch){
  const cast=(u:number,v:number,lift=0):P=>{
    const t=2*u-1,a=caliperAngle+.407*t
    const r=.119+.014*t**6+v*(.064-.031*t**6)
    const x=.072+(.009+.005*v)*(1-t**6)*(1-(2*v-1)**6)
    return polar(x+lift,r,a)
  }
  batch.skin(10,6,cast,(_,v)=>v<.22||v>.88?0x9c241b:0xc53b26)
  for(const edge of [0,1]){
    batch.skin(10,1,(u,v)=>{
      const p=cast(u,edge)
      return [.072-v*.029,p[1],p[2]]
    },0x862419)
    batch.skin(1,3,(u,v)=>{
      const p=cast(edge,v)
      return [.072-u*.029,p[1],p[2]]
    },0x8e241c)
    batch.skin(5,1,(u,v)=>cast(.17+.66*u,.314+.364*edge+.043*v,.0019),0xe96639)
  }
  for(let i=0;i<3;i++){
    batch.skin(1,1,(u,v)=>cast(.377+i*.086+.051*u+.026*v,.437+.148*v,.0023),0xede1cc)
  }
}

export function wheels(root:Group,finishes:Finishes, sport?:readonly [number,number]) {
  const stock=finishes.batch(true)
  tyre(stock)
  const range=rim(stock,!!sport)
  const brake=finishes.batch().trim
  caliper(brake)
  return wheelset(root,sport??axles,wheelY,runningGear[sport?1:0].halfTrack,sport?.967:.944,
    [[stock.black,range.dark],[stock.metal,range.bright],stock.tyre,stock.rim],brake,sport?1.099:1)
}
