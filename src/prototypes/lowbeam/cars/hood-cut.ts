import { DoorCuts } from './door-cut'
import { spline } from './loft'
import type { Cut } from './door-cut'
import type { Parts } from './finishes'
import type { P, XY } from './loft'

// q ranges over -1..1 from passenger to driver. t runs from the hinge
// to the latch. The same measured surface locates cut, seals and tooling.
export type Lid=(q:number,t:number)=>P
type Plane=(x:number,y:number,z:number)=>number

export class HoodCuts extends DoorCuts {
  private edges?:Plane[]
  constructor(parts:Parts,readonly lid:Lid){super(parts)}

  private boundaries(){
    if(this.edges)return this.edges
    const lip:XY[]=[],rail:XY[]=[]
    for(let i=0;i<=24;i++){
      const [x,,z]=this.lid(i/24,1)
      lip.push([x,z])
      const [w,,at]=this.lid(1,i/24)
      rail.push([at,w])
    }
    const start=rail[0][0]
    const sign=rail[1][0]>start?1:-1
    if(sign<0)rail.reverse()
    const latch=spline(lip),span=spline(rail)
    this.edges=[
      (_,__,z)=>sign*(z-start),
      (x,_,z)=>sign*(latch(Math.abs(x))-z),
      (x,_,z)=>span(z)+x,
      (x,_,z)=>span(z)-x,
    ]
    return this.edges
  }

  // Store only a predicate on the cold road path. Evaluating the curve
  // and clipping the triangles wait until this car is inspected in Bay 06.
  panel(inside:'leaf'|'omit',emit:()=>void){
    const test=(i:number):Plane=>(x,y,z)=>this.boundaries()[i](x,y,z)
    const cut:Cut={planes:[test(0),test(1),test(2),test(3)],inside}
    this.mark(cut,emit)
  }
}
