import { lerp, sides } from './loft'
import type { Batch, P } from './loft'

// Close the transverse edge of the rocker below the tub. The sheet-metal
// return and the charcoal splash guard are two to three millimetres apart.
// Keep both below the parking-lock envelope of the steering rack.
export function sillEnd(black:Batch,s:number,z:number,width:number,y:number,edge:number) {
  const inward=z<0?1:-1
  const at=(u:number,v:number):P=>[
    s*lerp(.638,width-.042*v*v,u),lerp(y,.189,v),z+inward*v*.001,
  ]
  black.skin(2,4,at,(_,v)=>v<.14?0x292f37:0x0b1119)
  black.skin(1,4,(u,v)=>{
    const [x,h,w]=at(1,v)
    return [x,h,lerp(w,edge,u)]
  },0x181d25)
  black.skin(2,1,(u,v)=>{
    const [x,h,w]=at(u,0)
    return [x,h+.004*v,w+inward*.021*v]
  },0x14171f)
}

// On the two coupes the suspension can tuck the top of a tyre behind
// the painted lip. Roll the liner upwards directly behind that lip, then
// return it to the inner wing. The front wall leaves room for steering.
export function wheelHouse(black:Batch,s:number,front:boolean,steps:number,
  lip:(u:number)=>P,flank:(end:number,v:number)=>P,tint:number) {
  const wall=s*(front?.523:.622)
  function ceiling(u:number,v:number):P {
    const [x,y,z]=lip(u)
    const a=Math.PI*(u-.5)
    const up=Math.cos(a),end=Math.sin(a)
    switch(Math.round(v*4)){
      case 0:return [x,y,z]
      case 1:return [x-s*.002,y+.022*up,z+.004*end]
      case 2:return [x-s*.023,y+.05*up,z+.011*end]
      case 3:return [s*.733,y+.05*up,z+.011*end]
      default:return [wall,y+.039*up,z+.011*end]
    }
  }
  black.skin(steps,4,ceiling,tint)
  black.skin(steps,1,(u,v)=>{
    const [x,y,z]=ceiling(u,1)
    return [x,lerp(.134,y,v),z]
  },tint)
  for(const end of sides){
    const side=end<0?0:1
    const top=flank(end,1)
    // Follow the rising bumper corner at each end. The first span
    // closes the return between the painted edge and the dark liner.
    black.skin(5,5,(u,v)=>{
      const edge=flank(end,v)
      if(!u)return edge
      const depth=(5*u-1)*.25
      const [x,y,z]=ceiling(side,depth)
      return [x+(edge[0]-top[0])*(1-depth),lerp(edge[1],lerp(.134,y,v),depth),z]
    },tint)
  }
}
