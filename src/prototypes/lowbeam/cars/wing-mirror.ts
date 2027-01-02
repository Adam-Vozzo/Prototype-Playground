import type { Car } from '../chassis'
import type { Parts } from './finishes'
import { tau } from './loft'
import type { P } from './loft'

// One continuous shell behind a rubber rebate and a slightly convex
// silvered plate. Its rim follows the glass, including the inboard tilt.
export function wingMirror({paint,black,metal,trim}:Parts,[x,y,z]:P,[w,h,l]:P,car:Car) {
  const s=Math.sign(x),n=20,compact=car===2
  const curve=(a:number)=>Math.sign(a)*Math.abs(a)**(compact?.49:.62)
  function face(t:number,r:number,border:number,depth:number):P {
    const a=curve(Math.cos(t*tau)),b=curve(Math.sin(t*tau))
    const dx=(w-border)*a*r*(1-.037*b)
    const dy=(h-border)*b*r*(1-.081*a*s)
    return [x+dx,y+dy+.0019*s*a*r,z+depth+.082*s*dx-.069*dy]
  }
  const shell=compact?black:paint
  const bowl=[0,.45,.776,.953,1,.99,.969]
  const rake=[-1,-.94,-.734,-.423,.005,.482,.61]
  shell.skin(n,6,(u,v)=>{
    const i=Math.round(v*6)
    return face(u,bowl[i],0,l*rake[i])
  },compact?0x232831:0xfafbfc)
  const lip=[.61,.854,.979,1,.933,.777]
  const edge=[.03*h,.003,.005,.008,.01,.011]
  trim.skin(n,5,(u,v)=>{
    const i=Math.round(v*5)
    return face(u,i===0?.969:1,i===0?0:edge[i],l*lip[i])
  },(_,v)=>v>.61?0x101419:0x262c33)
  metal.skin(n,3,(u,v)=>{
    const r=v===0?1:v<.5?.974:v<1?.531:0
    const p=face(u,r,.011,l*.871-(v===0?.0018:0))
    p[2]-=((p[0]-x)**2+(p[1]-y)**2)/2.42
    return p
  },(_,v)=>v===0?0x58626b:compact?0xabb8bb:0xc7d7dd)
}
