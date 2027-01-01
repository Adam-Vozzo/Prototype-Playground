import { profileNormals } from './loft'
import type { Batch, P, XY } from './loft'

// The heat-tinted sleeve rolls over a bright crown and disappears into
// soot. Match the first and last radii to the two tubes at either side.
export function rolledTip(metal:Batch,n:number,at:(u:number,z:number,r:number)=>P,outer:number,bore:number) {
  const lip:XY[]=[[0,outer],[.0021,outer-.0014],[.0024,bore+.0022],[0,bore],[-.005,bore]]
  const tint=[0xaab7bf,0xf4f2e9,0xbebbb5,0x544845,0x100f12]
  const norm=profileNormals(lip),c=at(0,0,0),axis=at(0,1,0)
  metal.skin(n,4,(u,v)=>{
    const [z,r]=lip[Math.round(v*4)]
    return at(u,z,r)
  },(_,v)=>tint[Math.round(v*4)],false,(_,u,v)=>{
    // Correct for the small kick in the pipe centreline. Both ends of
    // the UV seam share the same normal, even directly under a lamp.
    const [z,r]=norm[Math.round(v*4)]
    const p=at(u,0,1),x=r*(p[0]-c[0]),y=r*(p[1]-c[1])
    return [x,y,z-x*(axis[0]-c[0])-y*(axis[1]-c[1])]
  })
}
