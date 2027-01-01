import type { Car } from '../chassis'
import type { Parts } from './finishes'
import { lerp, sides, tau } from './loft'
import type { P } from './loft'
import { runningGear } from './wheel-angles'

const blackSteel=0x222930,bushing=0x11161c,alloy=0x454850,oldSteel=0x393638
const pan=[
  // Half width, half length, bottom and cabin floor.
  [.676,1.94,.113,.243],
  [.676,1.923,.1015,.2385],
  [.5435,1.6575,.128,.208],
] as const

function floorpan({black}:Parts,c:Car,z:number){
  const [x,end,y,top]=pan[c],n=c===2?.521:.629
  const front=runningGear[c].body.frontZ,inner=c===2?.463:.514
  const low=c===1?.124:c===2?.144:.13
  const skin=c===2?0x0d1117:0x131820
  // A kick behind the seats clears the axle. The floor narrows between
  // the wheel houses, then turns down towards the valance.
  const layers=[
    [-end,x,y,top],[front-.442,x,y,top],[front-.367,inner,y,top],
    [front+.367,inner,y,top],[front+.466,x,y,top],
    [z-.466,x,y,top],[z-.321,n,.183,.249],
    [z-.246,n,.228,.285],[z+.188,n,.229,.285],
    [z+.302,n,.18,.252],[end,x,low,.239],
  ]
  const edge=(i:number,j:number):P=>{
    const [s,w,h,t]=layers[i]
    return [[-w,h,s],[w,h,s],[w,t,s],[-w,t,s]][j&3] as P
  }
  for(let i=1;i<layers.length;i++)for(let j=0;j<4;j++){
    black.quad(edge(i-1,j),edge(i-1,j+1),edge(i,j+1),edge(i,j),j===0?skin:0x0c1015)
  }
  for(const i of [0,layers.length-1])black.quad(edge(i,0),edge(i,1),edge(i,2),edge(i,3),skin)
}

// Leave enough inboard clearance for the tyre at parking lock. The
// exposed pressed arms and their inner bushings meet the front cradle.
function frontLinks({black}:Parts,c:Car){
  const z=runningGear[c].body.frontZ,w=c===2?.513:.558
  const y=c===2?.167:.154
  for(const s of sides){
    for(const k of sides){
      const a:P=[s*(w-.222),y,z+.236*k]
      const b:P=[s*w,y+.031,z+.019*k]
      black.rod(a,b,.027,blackSteel,6,.021)
      black.rod([a[0]-.031,y,a[2]],[a[0]+.031,y,a[2]],.032,bushing,6)
    }
  }
}

function beamAxle({black}:Parts,z:number){
  // The small front-drive hatch has a folded trailing beam, with pressed
  // arms and rubber pivots inboard of the rear tyres.
  const channel=(s:number):P[]=>[
    [s*.524,.155,z-.054],[s*.524,.17,z-.096],[s*.524,.219,z-.087],
    [s*.524,.204,z+.012],[s*.524,.157,z+.014],
  ]
  black.section(channel(-1),channel(1),blackSteel)
  black.box([0,.165,z+.014],[1.027,.017,.026],alloy)
  for(const s of sides){
    black.rod([s*.425,.14,z-.393],[s*.532,.177,z+.07],.034,blackSteel,7,.047)
    black.rod([s*.446,.167,z+.071],[s*.595,.17,z+.066],.045,bushing,8)
    black.rod([s*.467,.17,z+.071],[s*.49,.17,z+.071],.048,alloy,8)
  }
}

function finalDrive({black}:Parts,z:number,mid:boolean) {
  // The rear-mounted transaxle has a wider casting. A finned, rounded
  // differential sits between the independent links on the front coupe.
  const width=mid?.215:.136
  const cover=(t:number,p:number):P=>{
    const a=tau*t,r=1-.087*p
    return [width*r*Math.cos(a),.211+.102*r*Math.sin(a),z+lerp(-.167,.166,p)]
  }
  black.skin(12,1,cover,blackSteel)
  for(const i of [0,1]){
    black.skin(12,1,(u,v)=>{
      const p=cover(u,i)
      return [p[0]*v,lerp(.211,p[1],v),p[2]]
    },0x262d36)
  }
  for(let i=-2;i<=2;i++){
    const t=i*.294,x=width*t
    const y=.104+.053*t*t
    black.box([x,y+.024,z+.026],[.014,.045,.306],alloy)
  }
  black.box([0,.197,z-.193],[1.058,.061,.078],blackSteel)
  for(const s of sides){
    // Small changes of section keep the bushing separate from the pressed
    // arm in the road reflection. The outer end vanishes into the upright.
    const hub:P=[s*.636,.168,z+.032]
    for(const k of sides){
      const start:P=[s*(k<0?.257:.342),.153,z+k*.199]
      black.rod(start,hub,k<0?.032:.021,k<0?blackSteel:0x363742,6,.027)
      const mount=(t:number):P=>[start[0]+s*t,start[1],start[2]]
      black.rod(mount(-.054),mount(.052),.04,bushing,7)
      black.rod(mount(.031),mount(.045),.041,alloy,7)
    }
    black.rod([s*.118,.226,z],[s*.622,.223,z+.01],.024,oldSteel,7)
  }
}

function silencer({black}:Parts,c:Car){
  if(c===1){
    // Transverse silencer feeding the two short centre outlets.
    black.pod([0,.164,1.804],[.305,.063,.136],0x413e3c,.61,12)
    for(const s of sides)black.box([s*.189,.115,1.811],[.017,.037,.198],0x5d5852)
    return
  }
  const compact=c===2,x=compact?-.474:-.506,y=compact?.168:.173
  const start=compact?1.531:1.668,end=compact?1.731:2.013
  const r=compact?.067:.084
  const wall=(u:number,z:number,radius:number):P=>[x+radius*Math.cos(u*tau),y+radius*Math.sin(u*tau),z]
  black.skin(14,1,(u,v)=>wall(u,lerp(start,end,v),r),0x44413f)
  for(const z of [start,end]){
    black.skin(14,1,(u,v)=>wall(u,z,r*v),oldSteel)
    black.skin(14,1,(u,v)=>wall(u,z+.012*v-.006,r+.003),0x69645d)
  }
}

export function underfloor(parts:Parts,c:Car){
  const z=runningGear[c].body.rearZ
  floorpan(parts,c,z)
  frontLinks(parts,c)
  if(c===2)beamAxle(parts,z)
  else finalDrive(parts,z,c===1)
  silencer(parts,c)
}
