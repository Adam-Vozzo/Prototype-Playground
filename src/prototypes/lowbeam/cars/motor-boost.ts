import { lerp, plus, sides, tau } from './loft'
import { blue, brass, caseGrey, cast, chrome, coupler, hose, red, ribbed, rubber, steel, tube, turn } from './motor-tools'
import type { Parts } from './finishes'
import type { P } from './loft'

const casing=[0x787d81,0x9fa6ab,0xb69773,0xa7c2d2]
const sleeve=[rubber,0x384353,0xb73322,0x2b5284]

export function charge(parts:Parts,points:readonly P[],r0:number,level:number){
  const {black,metal}=parts
  const r=r0*(1+.057*level),s=sleeve[level]
  const n=Math.max(11,points.length*3)
  const line=tube(level?metal:black,points,r,level?casing[level]:hose,n,12)
  for(const edge of [0,.798])coupler(black,metal,line,r,edge+.017,edge+.186,s)
  if(!level)ribbed(black,line,r,.336,.674,8)
  if(level>=2){
    for(let i=0;i<level;i++){
      const k=.409+i*.039
      metal.rod(line(k-.008),line(k+.008),r+.0019,level===3?0x426793:0xb57d44,12)
    }
  }
  return line
}

export function filter(parts:Parts,p:P,r:number,length:number,axis:0|2,sign:number,level:number){
  const {metal,black,trim}=parts
  const colour=[0x585255,0x345872,0x8d2420,0xae402e][level]
  const aim=(d:number,a:number,k:number):P=>{
    const x=k*Math.cos(a),y=k*Math.sin(a)
    return plus(p,axis===0?[sign*d,y,x]:[x,y,sign*d])
  }
  const scale=.92+.047*level
  const radius=r*scale
  const start=radius*.77,end=radius
  const ring=(t:number)=>lerp(start,end,t)
  // A pleated cotton cone with its end cap facing the inspection angle.
  const count=level>1?32:23
  black.skin(count*2,1,(u,v)=>aim(v*length,tau*u,ring(v)-.006*(Math.round(count*2*u)%2)),
    (u)=>Math.round(count*2*u)%2?0x211d20:colour)
  for(const v of [0,1]){
    const x=sign*v*length,rad=ring(v)
    turn(level?metal:trim,p,axis,[[x-.006,rad+.002],[x+.005,rad+.002],[x+.006,rad-.004]],level?casing[level]:caseGrey,18)
  }
  const d=length+.006
  turn(trim,p,axis,[[sign*d,end],[sign*(d+.002),end*.763],[sign*(d+.004),0]],caseGrey,18)
  turn(metal,p,axis,[[sign*(d+.004),end*.419],[sign*(d+.005),0]],level===3?brass:cast,14)
  if(level>1){
    for(let i=0;i<4;i++){
      const t=tau*i/4
      metal.rod(aim(0,t,start),aim(length,t,end),.002,steel,4)
    }
  }
}

// Centre p is the compressor plane. sign points toward the cold inlet.
// A growing spiral meets the charge pipe at the crown of the casting.
export function turbo(parts:Parts,p:P,axis:0|2,sign:number,r:number,level:number){
  const {metal,trim,black}=parts
  const size=r*(1+.069*level)
  const polar=(t:number,rho:number,d:number):P=>{
    const x=Math.cos(t)*rho,y=Math.sin(t)*rho
    return plus(p,axis===0?[d*sign,y,x]:[x,y,d*sign])
  }
  const volute=(u:number,v:number):P=>{
    const a=lerp(1.283,tau+1.638,u),b=tau*v
    const chord=size*lerp(.24,.399,u)
    return polar(a,size*.62+chord*Math.cos(b),chord*Math.sin(b))
  }
  metal.skin(27,12,volute,casing[level])
  const bearing=(d:number)=>sign*size*d
  turn(metal,p,axis,[[bearing(-.65),size*.46],[bearing(.08),size*.483],
    [bearing(.17),size*.476],[bearing(.269),size*.41],[bearing(.569),size*.41]],cast,16)
  turn(trim,p,axis,[[bearing(.467),size*.415],[bearing(.533),size*.45],[bearing(.585),size*.43]],
    level===3?blue:level===2?red:caseGrey,16)
  // Hot side, centre bearing and a separate actuator can.
  turn(trim,p,axis,[[bearing(-1.087),size*.46],[bearing(-.958),size*.831],
    [bearing(-.69),size*.912],[bearing(-.494),size*.683],[bearing(-.463),size*.303]],
    level>1?0x8f7055:0x62554c,18)
  const can=polar(.943,size*.98,-size*.621)
  turn(metal,can,axis,[[-.027,.022],[.013,.026],[.036,.018],[.039,0]],level===3?0xda9856:steel,10)
  metal.rod(can,polar(.138,size*.804,-size*1.046),.003,brass,6)
  const wire=polar(.761,size*.799,-size*.151)
  tube(black,[can,plus(can,[0,.007,.028]),plus(wire,[0,.018,.021]),wire],.004,rubber,8,5)
  for(const s of sides){
    const c=polar(s*2.483,size*.915,0)
    metal.rod(c,polar(s*2.483,size*.946,size*.17),.006,chrome,6)
  }
}
