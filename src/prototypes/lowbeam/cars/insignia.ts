import { sides } from './loft'
import type { P } from './loft'
import type { Parts } from './finishes'

type Panel=(end:number,x:number,y:number,d:number)=>P

export function badge({metal,black}:Parts,end:number,y:number,face:Panel,scale=1) {
  for(const s of sides) {
    const p=(x:number,t:number,d:number)=>face(end,x*s*scale,y+t*scale,d)
    black.quad(p(0,-.021,.013),p(.074,.025,.013),p(.038,.022,.013),p(0,.017,.013),0x0b1016)
    metal.quad(p(0,-.017,.026),p(.061,.02,.022),p(.037,.018,.022),p(0,.003,.03),0xc3c9d2)
  }
}
