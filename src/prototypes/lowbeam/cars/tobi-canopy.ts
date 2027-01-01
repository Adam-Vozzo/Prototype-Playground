import { cowl, ends, shelf, abs, rubber, iron, doorEdge } from './tobi-panels'
import { lerp, mid, sides } from './loft'
import type { P, Surface } from './loft'
import type { Parts } from './finishes'
import type { DoorCuts } from './door-cut'
import type { RearPane } from './hatch'

function rearZ(x:number,y:number) {
  return 1.697-.969*(y-.842)-.15*x*x
}

export const rearPane:RearPane={x:.062,origin:.871,slope:.695,size:.765,steep:true,surface:rearZ}

export function roof(q:number,t:number):P {
  const crown=Math.sin(Math.PI*t)
  const x=q*(.578+.014*crown)
  const y=1.311+.044*crown**.58-.031*q*q-.014*q**8
  const z=lerp(-.249+.047*q*q,rearZ(x,y),t)
  return [x,y,z]
}

// The same curve closes the roof, C-pillars and steep tailgate glass.
// The wiper linkage also samples rearZ, keeping contact across its stroke.
export function screen(s:number,q:number,v:number,d=0):P {
  const a=shelf(q,s>0?ends[1]:cowl)
  const p=mid(a,roof(q,s>0?1:0),v)
  if(s>0)p[2]=rearZ(p[0],p[1])+d
  else p[2]-=.023*Math.sin(Math.PI*v)*(1-q*q)+d
  return p
}

export function windowPoint(s:number,u:number,v:number,d=0):P {
  const a=screen(-1,s,v),b=screen(1,s,v)
  const p=mid(a,b,u)
  const edge=shelf(s,lerp(cowl,ends[1],u)),head=roof(s,u)
  for(const i of [0,1])p[i]=lerp(edge[i],head[i],v)
  p[0]+=s*(.018*Math.sin(Math.PI*v)*Math.sin(Math.PI*u)+d)
  p[2]+=(head[2]-lerp(roof(s,0)[2],roof(s,1)[2],u))*v
  return p
}

// Set the glass inside a gasket. A narrow channel catches the light at the
// edge of each pane, with a wider black band on the quarter window.
function framed(parts:Parts,at:(u:number,v:number,d:number)=>P,a:number,b:number,c:number,d:number,n:number,kind:'side'|'front'|'rear'='side') {
  const {black,glass,trim}=parts
  const u0=a+.009,u1=b-.009,v0=c+.021,v1=d-.022
  glass.pane(n,7,(u,v)=>at(lerp(u0,u1,u),lerp(v0,v1,v),0),kind)
  for(const k of [0,1]) {
    const x=k?u1:u0,z=k?b:a,y=k?v1:v0,w=k?d:c
    black.skin(n,2,(u,v)=>at(lerp(a,b,u),lerp(y,w,v),.006*Math.sin(v*Math.PI)),rubber)
    black.skin(2,8,(u,v)=>at(lerp(x,z,u),lerp(c,d,v),.006*Math.sin(u*Math.PI)),rubber)
    trim.rail(n,t=>at(lerp(a,b,t),w,.004),.0028,iron)
  }
}

function windscreens(parts:Parts,s:number) {
  const {black,paint,trim}=parts
  const rear=s>0
  const at=(u:number,v:number,d=0)=>screen(s,2*u-1,v,d)
  const a=rear?.085:.055,b=1-a,c=rear?.064:.056,d=rear?.902:.934
  framed(parts,at,a,b,c,d,22,rear?'rear':'front')
  for(const k of [0,1]) {
    const i=k?b:a,j=k?d:c
    paint.skin(5,10,(u,v)=>at(lerp(k,i,u),v),0xffffff)
    paint.skin(22,3,(u,v)=>at(lerp(a,b,u),lerp(k,j,v)))
    black.rail(10,t=>at(i,t,.004),.005,rubber)
    black.rail(12,t=>at(lerp(a,b,t),j,.002),.006,rubber)
  }
  if(rear) {
    paint.skin(28,3,(u,v)=>mid(shelf(2*u-1,ends[1]),at(u,0),v))
    for(let i=0;i<10;i++){
      black.rail(13,t=>at(.107+.786*t,.138+i*.073,-.002),.00092,0x805345,3)
    }
    for(const k of sides)trim.rail(9,t=>screen(1,k*.78,lerp(.126,.812,t),-.002),.0023,0xaa7a55)
    const lever=at(.539,.034,.008)
    black.pod(lever,[.041,.014,.029],abs,.7,9)
  }else{
    for(const k of [0,1]){
      black.rail(6,t=>at(.162+.38*k+.167*t,.044+.102*t,.014),.007,rubber)
      black.rail(12,t=>at(.084+.403*k+.316*t,.123+.047*t,.011),.009,rubber)
      trim.rail(10,t=>at(.144+.405*k+.223*t,.131+.032*t,.019),.0047,iron)
    }
  }
}

function windows(parts:Parts,s:number,cuts:DoorCuts) {
  const right=cuts.right(s)
  const {paint,black,trim,metal}=parts
  const at=(u:number,v:number,d=0)=>windowPoint(s,u,v,d)
  const span=(a:number,b:number,c:number,d:number,n:number):Surface=>(u,v)=>at(lerp(a,b,u),lerp(c,d,v),n)
  right('leaf',()=>framed(parts,at,.046,.577,.049,.915,16))
  framed(parts,at,.617,.902,.069,.914,10)
  black.skin(3,10,span(.575,.619,0,1,.003),rubber)
  paint.skin(4,10,span(0,.046,0,1,0))
  paint.skin(6,10,span(.901,1,0,1,0))
  black.skin(3,9,span(.897,.929,.047,.953,.003),abs)
  black.skin(8,2,span(.617,.911,0,.069,.001),rubber)
  right('leaf',()=>black.skin(20,2,span(.044,.577,0,.049,.003),rubber))
  paint.skin(28,4,span(.046,.902,.913,1,0))
  black.rail(19,t=>at(t,.944,.011),.007,abs)
  right(doorEdge,()=>trim.rail(28,t=>at(t,.028,.008),.005,iron))
  paint.rail(18,t=>at(.013+.971*t,.976,.006),.008,0xffffff)
  for(const u of [.592,.933])black.rail(9,v=>at(u,v,.007),.002,0x0c0e10)
  // Quarter-light latch, a small vent and a folding stalk mirror.
  const latch=at(.878,.34,.008)
  black.pod(latch,[.009,.016,.016],rubber,.73,7)
  metal.pod(at(.878,.34,.017),[.004,.008,.008],iron,.8,6)
  right('leaf',()=>{
    black.skin(7,4,(u,v)=>at(.044+.074*u,.05+.214*(1-u)*v,.008),rubber)
    const stem=at(.08,.104,.022)
    black.rod(stem,[s*.783,.858,-.566],.028,rubber,8,.024)
    black.pod([s*.829,.875,-.57],[.094,.058,.063],abs,.46,12)
    trim.pod([s*.83,.876,-.532],[.087,.052,.028],rubber,.68,12)
    metal.pod([s*.83,.879,-.513],[.078,.044,.013],0x93a1a3,.55,12)
  })
}

export function tobiCanopy(parts:Parts,cuts:DoorCuts) {
  parts.paint.skin(24,18,(u,v)=>roof(u*2-1,v))
  for(const s of sides) {
    windows(parts,s,cuts)
    windscreens(parts,s)
  }
  // Two growth lines stamped into the roof panel and a bent whip aerial.
  for(const s of sides)parts.paint.rail(23,t=>roof(s*.847,.029+.941*t),.005,0xf6f6f8)
  const foot=roof(-.849,.093)
  parts.black.pod(foot,[.018,.016,.038],rubber,.55,8)
  parts.trim.rail(6,t=>[foot[0]-.017*t,foot[1]+.221*t-.031*t*t,foot[2]+.41*t],.0036,abs)
}
