import { CatmullRomCurve3, Vector3 } from 'three'
import { lerp, mid, plus, tau } from './loft'
import type { Batch, P, XY } from './loft'

export const rubber=0x181b20
export const hose=0x262c33
export const caseGrey=0x393d43
export const cast=0x85888a
export const steel=0xbac2c8
export const chrome=0xdedbd4
export const brass=0xb88851
export const capGold=0xf3ab2d
export const red=0xb62621
export const blue=0x2c4978
export type Axis=0|1|2

// Section through a turned part, with the shaft along X, Y or Z. Surface
// normals on the two columns at the join agree all the way down the stack.
export function turn(batch:Batch,origin:P,axis:Axis,section:readonly XY[],
  tint:number|((u:number,v:number)=>number),n=16){
  const last=section.length-1
  const slopes=section.map(([x,r],i)=>{
    const [x1,r1]=section[Math.min(i+1,last)]
    const [x0,r0]=section[Math.max(i-1,0)]
    const a=Math.hypot(x-x0,r-r0)||1,b=Math.hypot(x1-x,r1-r)||1
    return [(r0-r)/a+(r-r1)/b,(x-x0)/a+(x1-x)/b]
  })
  const polar=(x:number,r:number,t:number):P=>{
    const p=r*Math.cos(t*tau),q=r*Math.sin(t*tau)
    return axis===0?[x,p,q]:axis===1?[q,x,p]:[p,q,x]
  }
  batch.skin(n,last,(u,v)=>{
    const [x,r]=section[Math.round(last*v)]
    return plus(origin,polar(x,r,u))
  },tint,false,(_,u,v)=>{
    const [x,r]=slopes[Math.round(last*v)]
    return polar(x,r,u)
  })
}

export function bolt(batch:Batch,p:P,r=.008,tint=steel,h=.007){
  batch.skin(6,1,(u,v)=>plus(p,[r*Math.cos(tau*u),h*v,r*Math.sin(tau*u)]),tint)
  batch.skin(6,1,(u,v)=>plus(p,[r*v*Math.cos(tau*u),h+.001*(1-v),r*v*Math.sin(tau*u)]),tint)
}

export function stud(batch:Batch,p:P,r=.015,tint=cast,n=12){
  turn(batch,p,1,[[0,r],[.003,r],[.004,0]],tint,n)
  bolt(batch,plus(p,[0,.004,0]),.57*r,chrome,.005)
}

export function lid(batch:Batch,p:P,r:number,h:number,tint:number,n=16){
  turn(batch,p,1,[[0,.9*r],[.14*h,r],[.83*h,r],[h,.88*r],[h,0]],tint,n)
}

export function route(points:readonly P[]){
  const line=new CatmullRomCurve3(points.map(p=>new Vector3(...p)),false,'centripetal')
  const v=new Vector3()
  return (t:number):P=>{
    line.getPoint(Math.max(0,Math.min(1,t)),v)
    return [v.x,v.y,v.z]
  }
}

export function tube(batch:Batch,points:readonly P[],r:number,tint:number,n=12,sides=8){
  const line=route(points)
  batch.rail(n,line,r,tint,sides)
  return line
}

export type Centreline=(t:number)=>P

// Follow curvature even when a coupler crosses the bend. The metal
// crimp bands sit over both ends of the elastomer sleeve.
export function coupler(black:Batch,metal:Batch,line:Centreline,r:number,a:number,b:number,colour:number){
  black.rail(4,t=>line(lerp(a,b,t)),r+.003,colour,12)
  for(const v of [.136,.864]){
    const lo=line(lerp(a,b,v-.049)),hi=line(lerp(a,b,v+.049))
    metal.rod(lo,hi,r+.0046,steel,12)
    const d=new Vector3(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]).normalize()
    const dir=Math.abs(d.y)>.82?new Vector3(0,0,-1):new Vector3(0,1,0)
    dir.addScaledVector(d,-d.dot(dir)).normalize().multiplyScalar(r+.005)
    const p=plus(mid(lo,hi,.5),[dir.x,dir.y,dir.z])
    metal.box(p,[.018,.008,.009],0xa29682)
  }
}

export function ribbed(black:Batch,line:Centreline,r:number,a:number,b:number,n:number){
  for(let i=0;i<n;i++){
    const t=(i+.52)/n
    const lo=line(lerp(a,b,t-.203/n)),hi=line(lerp(a,b,t+.203/n))
    black.rod(lo,hi,r+.0026,caseGrey,9)
  }
}
