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
    shutLine(parts,12,(u,h,d)=>{
      const edge=axle+end*Math.sqrt((radius+.011)**2-(y-drop+h-hub)**2)
      return flank(s,lerp(z,edge,u),y+h-drop*u,d)
    })
  }
}
