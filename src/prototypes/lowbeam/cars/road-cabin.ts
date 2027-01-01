import { mid, sides, step, tau } from './loft'
import type { P } from './loft'
import type { Parts } from './finishes'

// Both versions of each cabin follow one dashboard section. The road
// model samples the same cowl and glovebox at a coarser horizontal pitch.
const asterRows=[[.751,-.909],[.769,-.846],[.795,-.788],[.814,-.705],[.816,-.631],
  [.806,-.562],[.774,-.511],[.737,-.49],[.71,-.495],[.651,-.512],[.566,-.55],[.53,-.621],[.518,-.729]]
const asterTop=(x:number,i:number):P=>{
  const [y,z]=asterRows[i],q=x/.727
  const relief=step(.219,.148,Math.abs(x-.337))*step(.621,.743,y)
  return [x,y-.041*q**4-.051*relief,z+.034*q*q-.058*step(.239,.132,Math.abs(x))-.044*relief]
}

const ibisRows=[[.691,-1.157],[.728,-1.114],[.751,-1.074],[.762,-.986],[.766,-.935],
  [.758,-.884],[.731,-.849],[.691,-.827],[.643,-.833],[.584,-.856],[.519,-.898],[.489,-.966]]
const ibisTop=(x:number,i:number):P=>{
  const [y,z]=ibisRows[i],q=x/.721,a=Math.abs(x)
  const recess=step(.236,.166,Math.abs(x-.335))*step(.566,.712,y)
  const curve=step(.132,.558,a)
  const cowl=step(-.961,-1.15,z)*.317*q*q
  const stack=step(.189,.102,a)*step(-1.027,-.917,z)
  const glove=step(-.11,-.184,x)*step(.751,.635,y)
  return [x,y-.051*q*q-.101*recess,z+.054*curve-.094*recess+cowl-.109*stack-.072*glove]
}

export const asterDash={point:asterTop,last:asterRows.length-1}
export const ibisDash={point:ibisTop,last:ibisRows.length-1}

const carpet=0x101318,hide=0x212731,shadow=0x0f1319

// A raised tach rim and the marks on the face remain legible through
// the opposite window. Keep these in the existing trim and rubber batches.
function instruments({black,trim}:Parts,midship:boolean,x:number,y:number,z:number) {
  const at=(a:number,b:number,d=0):P=>[x+a,y+b,z+.018-.087*b+d]
  function gauge(cx:number,r:number) {
    const face=(a:number,k:number,d:number)=>at(cx+r*Math.sin(a)*k,r*Math.cos(a)*k,d)
    black.skin(16,1,(u,v)=>face(tau*u,v,.001),0x141b20)
    trim.skin(16,1,(u,v)=>face(tau*u,1+.077*v,.001-.003*v),0x656763)
    for(let j=0;j<13;j++) {
      const a=(j/12-.5)*4.74,l=j%2?.817:.75
      trim.quad(face(a-.029,l,.002),face(a-.029,.922,.002),
        face(a+.029,.922,.002),face(a+.029,l,.002),j>10?0xcf5533:0x9abcae)
    }
    trim.quad(at(cx-.004,-.001,.003),at(cx-.043,-.026,.003),
      at(cx-.042,-.029,.003),at(cx+.006,-.002,.003),0xff6439)
  }
  gauge(midship?-.047:-.071,midship?.063:.058)
  if(!midship){gauge(.071,.058);return}
  const marking=(left:number,top:number,w:number,h:number,d:number,tint:number)=>{
    trim.quad(at(left,top,d),at(left+w,top,d),at(left+w,top-h,d),at(left,top-h,d),tint)
  }
  marking(.024,.038,.109,.078,0,0x122825)
  marking(.033,.027,.087,.004,.001,0x588f80)
  for(let i=0;i<8;i++)marking(.033+.007*i,-.026,.005,.006,.001,0x82cdac)
}

// Keep the wheel and both wrists clear down to the footwell. The short
// forward cabin has a high central tunnel and a transverse rear firewall.
export function roadCabin(parts:Parts,midship:boolean){
  const {black,trim,metal}=parts
  const {point,last}=midship?ibisDash:asterDash
  const half=midship?.721:.727,cloth=midship?0x503831:0x323640
  const floor=midship?.238:.273,front=midship?-.922:-.726,rear=midship?.19:.59
  const height=midship?.729:.787
  black.skin(18,last,(u,v)=>point((2*u-1)*half,Math.round(last*v)),(_,v)=>v>.66?cloth:0x252c34)
  const x=midship?.335:.337,y=midship?.741:.816,z=midship?-.88:-.517
  // The instrument hood fits the recess, leaving room for the top of
  // the column on the driver's side.
  const binnacle=(q:number,k:number):P=>{
    const cap=Math.sqrt(1-q**4)
    return [x+q*.196,y-.027*q*q+.087*cap*(1-.65*k*k),z-.13*k+.028*q*q]
  }
  black.skin(12,2,(u,v)=>binnacle(2*u-1,v),hide)
  black.skin(12,1,(u,v)=>mid(binnacle(2*u-1,0),[x+.196*(2*u-1),y-.071,z+.011],v),shadow)
  black.skin(12,1,(u,v)=>mid(binnacle(2*u-1,1),[x+.196*(2*u-1),y-.086,z-.13],v),hide)
  for(const s of sides){
    black.quad(binnacle(s,0),binnacle(s,1),[x+.196*s,y-.086,z-.13],[x+.196*s,y-.071,z+.011],hide)
  }
  instruments(parts,midship,x,y,z)
  black.box([0,floor-.018,(front+rear)/2],[1.338,.036,rear-front+.042],carpet)
  for(const at of [front,rear]){
    const top=at===front?height-.122:height
    black.box([0,(top+floor)/2,at],[1.383,top-floor,.038],carpet)
  }
  for(const s of sides){
    const seat=midship?.333:.357,base=midship?.363:.423
    const back=midship?-.052:.303
    const high=midship?.734:.812
    const shoulder=midship?.673:.704
    black.box([s*shoulder,(height+floor)/2,(front+rear)*.5],[.048,height-floor,rear-front],hide)
    black.skin(1,last,(u,v)=>mid(point(s*half,Math.round(last*v)),[s*shoulder,height-.14,front+.086],u),hide)
    black.box([seat*s,.5*(base+high),back+.033],[.351,high-base,.083],cloth,.164)
    black.pod([seat*s,base-.016,back-.209],[.208,.068,.241],cloth,.43,10)
    for(const k of sides) {
      const a:P=[seat*s+.153*k,base+.026,back-.384]
      const b:P=[a[0],base+.073,back]
      black.rod(a,b,.042,hide,6,.053)
      black.rod(b,[a[0],high,back+.014],.049,hide,6)
    }
  }
  const tunnel=midship?.53:.448,gate=midship?-.573:-.197,offset=midship?.008:0
  const knob:P=[offset,tunnel+(midship?.145:.151),gate+.009]
  black.box([offset,(tunnel+floor)/2,gate+.035],[.204,tunnel-floor,.639],hide)
  black.box([offset,tunnel+.004,gate],[.17,.011,.198],shadow)
  black.rod([offset,tunnel,gate],[offset,tunnel+.06,gate],.077,carpet,8,.018)
  metal.rod([offset,tunnel+.055,gate],knob,.011,0x7c818a,6)
  trim.pod(knob,[.032,.036,.032],midship?0xc18c57:0x434951,.81,8)
  black.pod([offset,tunnel+.036,gate+.314],[.102,.046,.143],cloth,.49,8)
  black.rod([offset+.083,tunnel,gate+.235],[offset+.1,tunnel+.095,gate+.08],.013,shadow,6)
}
