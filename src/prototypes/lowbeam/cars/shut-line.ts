import { lerp, sides, step } from './loft'
import type { P } from './loft'
import type { Parts } from './finishes'

type Section=(u:number,h:number,out:number,inset:number)=>P
type Panel=(s:number,a:number,y:number,d:number)=>P
type Joint={
  z:number,y:number,drop:number,axle:number,hub:number,radius:number
  face:Panel,flank:Panel
}
type Rear={
  columns:number,rows:number,floor:number
  deck:(q:number,z:number)=>P
  tint:(v:number)=>number
}
const gap=.0032,lip=.005

// An opening panel has two small radii, not the raised black bead of
// a window gasket. The 4.6 mm shadow stops just below the tangent of
// the folds. Only the inner fold is fixed to the door or bonnet.
type Attach=(build:()=>void)=>void
export function foldedGap({paint,black}:Parts,n:number,at:(u:number,h:number,d:number)=>P,move?:Attach) {
  const half=.0023
  black.skin(n,1,(u,v)=>at(u,(2*v-1)*half,.00174),0x0a0e13)
  for(const s of sides){
    const fold=()=>paint.skin(n,2,(u,v)=>at(u,s*(v===0?half:v===.5?.00334:.0056),
      v===0?.00174:v===.5?.00258:-.00024),
    (_,v)=>v===0?0x585a60:v===.5?0xdedfe2:0xf4f5f7)
    if(s>0&&move)move(fold)
    else fold()
  }
}

// Recessed rubber between two rolled paint edges. Four rows replace a
// four-sided tube with the same triangle count and a real specular break.
export function shutLine({paint,black}:Parts,n:number,at:Section) {
  black.skin(n,2,(u,v)=>at(u,gap*(2*v-1),v===.5?.0031:.0038,v===.5?.004:.0012),0x10141b)
  for(const s of sides){
    paint.skin(n,1,(u,v)=>at(u,s*lerp(gap,lip,v),.0038*(1-v),.0012*(1-v)),
      (_,v)=>v===0?0x858a92:0xd9dce1)
  }
}

// Split the pressed rear panel at the joint. The open row and both folds
// share the exact same stations, even over the steep bumper roll.
export function bumperJoint(parts:Parts,joint:Joint,rear?:Rear) {
  const {z,y,drop,axle,hub,radius,face,flank}=joint
  const end=Math.sign(z)
  const across=(u:number)=>Math.sin((u-.5)*Math.PI)
  const panel=(q:number,height:number,d=0)=>face(end,q*flank(1,z,height,0)[0],height,d)
  if(rear){
    const {columns,rows,floor,deck,tint}=rear
    const split=Math.round(rows*(y-floor)/(deck(0,z)[1]-floor))
    parts.paint.skin(columns,rows+1,(u,v)=>{
      const q=across(u),high=deck(q,z),i=Math.round(v*(rows+1))
      const h=i<=split?lerp(floor,y-lip,i/split):lerp(y+lip,high[1],(i-split-1)/(rows-split))
      const p=panel(q,h),k=step(.945,1,v)
      return [lerp(p[0],high[0],k),h,lerp(p[2],high[2],k)]
    },(_,v)=>tint(v),false,undefined,undefined,(_,row)=>row===split)
  }
  // The front and wings retain the continuous skins around their openings.
  // Turn the folded edge outwards at the corner to meet those surfaces.
  shutLine(parts,rear?.columns??48,(u,h,d,inset)=>{
    const q=across(u)
    const p=panel(q,y+h,(rear?-inset:d)*(1-q**8))
    p[0]+=q**9*d
    return p
  })
  for(const s of sides){
    foldedGap(parts,12,(u,h,d)=>{
      const edge=axle+end*Math.sqrt((radius+.011)**2-(y-drop+h-hub)**2)
      return flank(s,lerp(z,edge,u),y+h-drop*u,d*.86)
    })
  }
}
