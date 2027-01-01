import type { P, Surface } from './loft'
import type { Parts } from './finishes'
import { bell, lerp, mid, plus, sides, step, tau } from './loft'

type Seat={
  x:number,y:number,z:number,high:number,tilt:number
  half:number,length:number
  cloth:number,edge:number,piping:number
  insert?:(surface:Surface,rows:number)=>void
  integrated?:boolean
  harness?:{tone:number,y:number,z:number}
}

const rubber=0x171a20,black=0x0e1117,plastic=0x272b33

// The cushion, thigh supports and side cheeks share the same cross section.
// The centre of the cushion drops behind the knees and the shoulder wings
// widen above the lumbar pad. Closed returns join the sides to the rear shell.
export function bucket(parts:Parts,seat:Seat) {
  const {black:hide,trim,metal}=parts
  const {x,y,z,high,tilt,half,length,edge,piping,cloth,integrated}=seat
  const hand=Math.sign(x)
  for(const back of [false,true]){
    const at=(u:number,v:number,d=0):P=>{
      const q=2*u-1,k=Math.abs(q)
      const pad=Math.sin(v*Math.PI)
      const wing=bell((k-.819)/.142)
      const rib=1-.106*(bell((v-.34)/.031)+bell((v-.64)/.04))
      if(back){
        const top=integrated?1-.294*step(.691,.914,v):1-.147*v**4
        const w=half*top*(.941+.057*bell((v-.585)/.214))
        const lumbar=.024*bell((v-.253)/.182)
        const bolster=.026+.076*step(.062,.347,v)*step(.913,.634,v)
        return [x+q*w,lerp(y-.056,high,v)-.034*q**6*v**7,
          z+tilt*v-lumbar-.018*pad*rib-wing*bolster-.012*q*q+.005*k**14-d]
      }
      const w=half*(1-.064*v**4-.014*(1-v)**5)
      const fore=(1-v)**6
      return [x+w*q,y+.036*(1-v)-.012*pad*rib+.058*wing*(.54+.46*pad)+.015*q*q-.021*k**12-.018*fore+d,
        z-length+length*v+.029*fore*k**8]
    }
    const rear=(u:number,v:number):P=>{
      const p=at(u,v),q=2*u-1
      if(back)return [p[0]*.946+x*.054,p[1]-.019*v**8,z+tilt*v+.063-.026*q**4]
      return [lerp(x,p[0],.922),y-.072+.009*(1-v),p[2]+.041*(1-v)**7]
    }
    const n=back?9:7
    // Match the six bolster, eight insert and six bolster intervals on
    // both faces. The cap and cheek must also share their depth stations.
    const cross=(u:number)=>{
      const i=Math.round(20*u)
      return i<6?.212*i/6:i<14?.212+.576*(i-6)/8:.788+.212*(i-14)/6
    }
    const welt=(u:number,v:number,t:number)=>{
      const p=mid(at(u,v),rear(u,v),t)
      const q=2*u-1,roll=Math.sin(Math.PI*t)
      p[0]+=.006*q**9*roll
      p[back?1:2]+=(v-.5)*(back?.024:.035)*(1-q**8)*roll
      return p
    }
    const face:Surface=(u,v)=>at(.212+.576*u,v)
    if(seat.insert)seat.insert(face,n)
    else hide.skin(8,n,face,cloth)
    hide.skin(20,n,(u,v)=>rear(cross(u),v),edge)
    for(const k of [0,1]){
      const boundary=k?.788:.212
      hide.skin(6,n,(u,v)=>at(lerp(boundary,k,u),v),cloth)
      hide.rail(8,t=>at(boundary,t,.001),.0021,piping,4)
      hide.skin(3,n,(u,v)=>welt(k,v,u),u=>u<.44?cloth:edge)
      hide.skin(20,3,(u,v)=>welt(cross(u),k,v),(_,v)=>v<.44?cloth:edge)
    }
    // Both shoulders leave the rolled slot, drape over the contoured
    // lumbar pad and drop to a flat buckle tongue on the cushion.
    const harness=seat.harness
    if(back&&harness)for(const k of sides){
      const slot=1-.133/(high-y+.056)
      const strap=(t:number,w:number):P=>{
        const v=lerp(slot,.117,t)
        const shoulder=1-.294*step(.691,.914,v)
        const width=half*shoulder*(.941+.057*bell((v-.585)/.214))
        const centre=.068+.034*t+.011*Math.sin(Math.PI*t)
        const u=.5+.5*(k*centre+.022*w)/width
        return at(u,v,.009+.007*(1-t)**9+.003*(1-w*w)+.034*t**8)
      }
      const cushion=(t:number,w:number):P=>{
        const p=strap(1,w)
        return plus(p,[k*.019*t,-.029*Math.sin(Math.PI*.568*t),-.106*t-.012*t*t])
      }
      hide.skin(3,15,(u,v)=>strap(v,2*u-1),harness.tone)
      hide.skin(3,5,(u,v)=>cushion(v,2*u-1),harness.tone)
      const behind=(t:number,w:number):P=>[
        x+.068*k+.022*w,lerp(high-.133,harness.y,t)-.013*Math.sin(t*Math.PI),
        lerp(z+tilt*slot,harness.z,t),
      ]
      hide.skin(7,1,(u,v)=>behind(u,2*v-1),harness.tone)
      for(const side of sides){
        hide.rail(12,t=>strap(t,side),.0016,0x561e1e,3)
        hide.rail(6,t=>behind(t,side),.0018,0x561e1e,3)
      }
      trim.box(behind(1,0),[.059,.029,.053],rubber)
      metal.box(plus(behind(1,0),[0,.014,-.006]),[.028,.008,.032],0x666b74)
      const slide=strap(.489,0)
      trim.box(slide,[.057,.048,.014],rubber,.215)
      metal.box(plus(slide,[0,0,-.006]),[.052,.037,.009],0x888483,.215)
      hide.box(plus(slide,[0,0,-.012]),[.041,.024,.006],harness.tone,.215)
      trim.box(cushion(.896,0),[.054,.012,.037],rubber)
      metal.box(cushion(1,0),[.026,.006,.057],0x848583)
      trim.box(plus(cushion(1,0),[0,.003,-.018]),[.013,.002,.009],black)
    }
    if(!seat.insert)for(const h of [.296,.613]) {
      hide.rail(6,t=>at(.219+.562*t,h,.001),.0024,edge,3)
      trim.rail(5,t=>at(.222+.556*t,h+.009,.001),.001,0x5b5551,3)
    }
  }
  // Recliner pivot and inset webbing buckle.
  const dial:P=[x+hand*half,y-.042,z+.016]
  hide.rod(plus(dial,[-hand*.034,0,0]),plus(dial,[hand*.009,0,0]),.043,plastic,14)
  hide.skin(15,1,(u,v)=>plus(dial,[hand*.01,v*.043*Math.sin(u*tau),v*.043*Math.cos(u*tau)]),rubber)
  trim.box(plus(dial,[hand*.013,.007,.019]),[.008,.017,.055],0x50545c,.27)
  hide.box([x-hand*(half+.011),y+.026,z-.113],[.034,.122,.047],rubber,-.149)
  trim.box([x-hand*(half+.011),y+.089,z-.125],[.027,.008,.038],0xd73b25,-.149)
  if(integrated){
    for(const s of sides) {
      const slot:P=[x+s*.068,high-.133,z+tilt*.868-.043]
      hide.pod(slot,[.049,.024,.011],plastic,.47,8)
      trim.pod(plus(slot,[0,0,-.006]),[.04,.016,.009],black,.48,8)
    }
  }else{
    const h:P=[x,high+.106,z+tilt+.019]
    for(const s of sides) {
      const p=plus(h,[.072*s,0,0])
      metal.rod(plus(p,[0,-.136,0]),p,.006,0x9ea1a4,6)
      hide.rod(plus(p,[0,-.124,0]),plus(p,[0,-.087,0]),.011,rubber,7)
    }
    hide.pod(h,[.139,.086,.071],edge,.49,16)
    trim.pod(plus(h,[0,-.004,.069]),[.058,.013,.005],rubber,.42,8)
    for(let i=0;i<3;i++)hide.quad(plus(h,[-.031+.021*i,-.012,.075]),plus(h,[-.017+.021*i,-.012,.075]),
      plus(h,[-.009+.021*i,.006,.075]),plus(h,[-.023+.021*i,.006,.075]),i===0?piping:0xc6b89e)
  }
}
