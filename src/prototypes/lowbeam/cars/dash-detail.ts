import { lerp, mid, plus, sides, tau } from './loft'
import type { Batch, P, XY } from './loft'
import type { Parts } from './finishes'

const shadow=0x101217,seal=0x1c1e24,abs=0x30333a,metal=0x878b94
export type Mount=(x:number,y:number,z:number)=>P
export type Artwork=(u:number,v:number)=>XY

// Mounting planes are measured from the parked car, tilting up and slightly
// toward the driver. Positive local depth is the front of the instrument.
export function mount(centre:P,tilt=0,yaw=0):Mount {
  const c=Math.cos(tilt),s=Math.sin(tilt),u=Math.cos(yaw),v=Math.sin(yaw)
  return (x,y,z)=>{
    const d=z*c-y*s
    return [centre[0]+x*u+d*v,centre[1]+y*c+z*s,centre[2]+d*u-x*v]
  }
}

export function legend(ink:Batch,at:Mount,map:Artwork,x:number,y:number,z:number,w:number,h:number,tone=0xd4d3ce) {
  ink.skin(1,1,(u,v)=>at(x+(u-.5)*w,y+(v-.5)*h,z),tone,false,undefined,map)
}

export function block(batch:Batch,at:Mount,x:number,y:number,z:number,w:number,h:number,d:number,tone:number) {
  const layer=(b:number):P[]=>[at(x-w/2,y-h/2,b),at(x+w/2,y-h/2,b),at(x+w/2,y+h/2,b),at(x-w/2,y+h/2,b)]
  batch.section(layer(z-d),layer(z),tone)
}

export function bezel(batch:Batch,at:Mount,x:number,y:number,z:number,w:number,h:number,d:number,r:number,tone:number) {
  // Four rolled corners, a shallow front bevel and dark return.
  const p=(u:number,v:number):P=>{
    const i=Math.round(16*u)%16,s=i>>2,a=(s+(i%4)/3)*tau/4
    const rim=r-(v===1?.003:0)
    return at(x+(s===0||s===3?1:-1)*(w/2-r)+rim*Math.cos(a),
      y+(s<2?1:-1)*(h/2-r)+rim*Math.sin(a),z-(v===0?d:v===.5?.003:0))
  }
  batch.skin(16,2,p,tone)
  const centre=at(x,y,z)
  batch.skin(16,1,(u,v)=>mid(centre,p(u,1),v),tone)
}

export function dial(parts:Parts,ink:Batch,at:Mount,art:Artwork,r:number,a:number,ivory=false) {
  const {black,trim}=parts
  const n=r>.045?32:22
  const tube=(batch:Batch,ring:XY[],tone:number)=>{
    batch.skin(n,ring.length-1,(u,v)=>{
      const [d,z]=ring[Math.round(v*(ring.length-1))]
      return at(d*Math.cos(tau*u),d*Math.sin(tau*u),z)
    },tone)
  }
  tube(black,[[r+.006,-.01],[r+.006,.006],[r+.005,.009],[r,.009],[r-.001,-.001]],seal)
  tube(trim,[[r+.004,.009],[r+.003,.01],[r+.002,.01]],ivory?metal:0x494a50)
  ink.skin(n,1,(u,v)=>at(v*r*Math.cos(u*tau),v*r*Math.sin(u*tau),0),ivory?0xbcb8b1:0xffffff,
    false,undefined,(u,v)=>art(.5+.5*v*Math.cos(u*tau),.5+.5*v*Math.sin(u*tau)))
  const point=(k:number,b:number)=>at(Math.sin(a)*k+Math.cos(a)*b,Math.cos(a)*k-Math.sin(a)*b,.004)
  trim.quad(point(-.24*r,-.002),point(.91*r,-.001),point(.91*r,.001),point(-.24*r,.002),0xf74422)
  const h=Math.min(.008,r*.16)
  tube(black,[[h,.002],[h,.007],[h*.74,.008],[0,.008]],shadow)
}

export function vent(parts:Parts,at:Mount,w:number,h:number) {
  const {black,trim}=parts
  bezel(black,at,0,0,0,w,h,.014,.009,abs)
  block(black,at,0,0,.002,w-.009,h-.008,.005,shadow)
  for(let k=-2;k<=2;k++){
    const y=k*(h-.016)/5,q=w*.5-.008
    black.quad(at(-q,y,.007),at(q,y,.007),at(q,y+.005,.003),at(-q,y+.005,.003),0x42474f)
    trim.rod(at(-q,y,.006),at(q,y,.006),.0011,0x525460,4)
  }
  block(trim,at,.006,0,.01,.02,.008,.008,metal)
}

export function steering(parts:Parts,hub:P,r:number,tilt:number,accent:number,centreColor:number,
  style:'riveted'|'slot'|'split'='riveted') {
  const {black,trim,metal:alloy}=parts
  const at=mount(hub,tilt),split=style==='split',slot=style==='slot'
  const radial=(t:number,d:number,h=0)=>at(d*Math.sin(t),d*Math.cos(t),h)
  const rim=(a:number,b:number,d=0)=>{
    const x=Math.sin(a),y=Math.cos(a)
    const rest=Math.exp(-(((y-.29)*5.8)**2))
    const w=(slot?.0158:split?.0155:.014)+.004*rest
    const u=r-.004*rest+(w+d)*Math.cos(b)
    return at(x*u,y*u+(split?.171*Math.max(0,-y-.78)**2:0),
      (.0175+.002*rest+d)*Math.sin(b))
  }
  black.skin(68,10,(u,v)=>rim(u*tau,v*tau),u=>Math.abs(Math.cos(u*tau))<.56?0x27272d:0x34343a)
  trim.skin(4,10,(u,v)=>rim((u-.5)*(split?.14:slot?.084:.162),v*tau,.0007),accent)
  for(const k of sides) {
    for(const a of [1.041,2.208])black.rail(10,t=>rim(a*k,t*tau,.0001),.0012,seal,4)
    black.rail(26,t=>rim(k*(.106+2.94*t),2.48,.0004),.001,split?0xbf6e4d:slot?0x895e42:0xbf4129,4)
    if(split)trim.skin(2,10,(u,v)=>rim(k*(.035+.019*u),v*tau,.0011),0xe1c8a7)
  }
  black.rod(at(0,0,-.097),at(0,0,.008),.042,shadow,18,.044)
  if(split) {
    // The Ibis has a softly flattened rim and a two-piece lower spine.
    for(const s of sides){
      const arm=(u:number,v:number,d:number)=>
        at(s*(.032+.118*u),-.016-.022*u+(2*v-1)*(.013+.014*(1-u)**3+.012*u**5),d+.015-.013*u)
      black.skin(8,3,(u,v)=>arm(u,v,.004*Math.sin(v*Math.PI)),abs)
      for(const k of [0,1])black.skin(8,1,(u,v)=>arm(u,k,-.02*v),seal)
      trim.skin(7,2,(u,v)=>arm(.1+.8*u,.23+(.31+.16*u)*v,.005),centreColor)
      bezel(black,at,s*.093,-.026,.02,.046,.02,.009,.007,seal)
      for(const i of [-1,0,1])block(alloy,at,s*.093+i*.004,-.026,.021,.001,.006,.002,metal)
      const spoke=(t:number,d:number,z:number)=>at(s*(.024+.012*t)+d,-.04-.107*t,z-.006*t)
      black.skin(3,6,(u,v)=>spoke(u,.014*Math.cos(v*tau),.012*Math.sin(v*tau)),abs)
      trim.skin(1,1,(u,v)=>spoke(u,.016*(v-.5),.0128),centreColor)
      black.skin(1,1,(u,v)=>spoke(u,.005*(v-.5),.0133),shadow)
    }
    bezel(black,at,0,-.012,.022,.115,.093,.044,.03,seal)
    bezel(black,at,0,-.012,.029,.107,.083,.016,.032,abs)
    bezel(trim,at,0,0,.033,.044,.044,.008,.021,centreColor)
    bezel(black,at,0,0,.034,.038,.038,.005,.019,shadow)
  } else {
    // True through-slots and folded edges. The older hatch has steeper
    // arms, a shorter boss and a more compact cutout than the fastback.
    const list=slot?[1.68,-1.68,Math.PI]:[1.93,-1.93,Math.PI]
    const profile=slot?[[.028,.025,0],[.047,.017,0],[.051,.016,.003],[.058,.015,.004],
      [.129,.015,.004],[.134,.016,.003],[.137,.017,0],[.154,.021,0]]:
      [[.032,.019,0],[.062,.015,0],[.065,.014,.004],[.069,.014,.005],
        [.107,.013,.005],[.111,.013,.004],[.114,.014,0],[.142,.023,0]]
    const n=profile.length-1
    for(const a of list)for(const k of sides){
      const p=(t:number,v:number,h:number)=>{
        const [d,w,hole]=profile[Math.round(n*t)]
        const e=k*lerp(hole,w,v),z=slot?.024-.132*d:.012-.088*d
        return at(d*Math.sin(a)+e*Math.cos(a),d*Math.cos(a)-e*Math.sin(a),h+z)
      }
      trim.skin(n,1,(u,v)=>p(u,v,0),centreColor)
      black.skin(n,1,(u,v)=>p(u,v,-.006),seal)
      for(const v of [0,1])black.skin(n,1,(u,h)=>p(u,v,-.006*h),abs)
      alloy.rail(n,t=>p(t,1,.0005),.0008,metal,3)
    }
    const ring=(batch:Batch,shape:XY[],tone:number)=>{
      batch.skin(26,shape.length-1,(u,v)=>{
        const [width,h]=shape[Math.round(v*(shape.length-1))]
        return radial(u*tau,width,h)
      },tone)
    }
    const b=slot?.022:.011
    ring(trim,[[.048,-.006],[.048,b-.003],[.045,b],[0,b]],centreColor)
    ring(black,[[.032,b],[.032,b+.004],[.03,b+.006],[.023,b+.01],[0,b+.011]],shadow)
    trim.rail(24,t=>radial(t*tau,.028,b+.0076),.0012,accent,4)
    for(let i=0;i<6;i++){
      const a=(i+.5)*tau/6
      black.rod(radial(a,.038,b),radial(a,.038,b+.001),.0047,shadow,8)
      alloy.rod(radial(a,.038,b+.001),radial(a,.038,b+.002),.0036,0xd8d0c1,6)
      black.rod(radial(a,.038,b+.002),radial(a,.038,b+.0025),.0018,shadow,6)
    }
  }
  const z=split?.035:slot?.034:.023
  for(const k of sides){
    alloy.quad(at(0,-.007,z),at(k*.017,.008,z),at(k*.003,.005,z+.001),at(0,.005,z+.001),split?0xe8be75:0xe1daba)
    if(!slot)alloy.rod(at(0,-.011,z),at(k*.012,.002,z),.0009,0xe5ca9c,4,.0004)
  }
}

export function shifter(parts:Parts,centre:P,width:number,height:number,accent:number,five=false) {
  const {black,trim,metal}=parts
  const at=(x:number,y:number,z:number):P=>plus(centre,[x,y,z])
  black.pod(centre,[width,.024,width*1.05],seal,.51,14)
  trim.pod(at(0,.017,0),[width*.82,.012,width*.879],0x494d57,.64,12)
  const pleat:XY[]=[[.76,.021],[.69,.036],[.53,.039],[.59,.044],[.46,.051],[.39,.057],[.24,.061]]
  black.skin(14,6,(u,v)=>{
    const [r,y]=pleat[Math.round(v*6)]
    return at(width*r*Math.cos(u*tau),y+.004*Math.sin(u*tau*3),width*r*Math.sin(u*tau))
  },abs)
  metal.rod(at(0,.042,0),at(0,height,-.016),.009,0xbcbdc0,9)
  trim.pod(at(0,height,-.016),[.031,.035,.03],seal,.76,12)
  trim.rail(14,t=>at(.024*Math.sin(t*tau),height-.022,.024*Math.cos(t*tau)-.016),.0016,accent)
  const h=(x:number,z:number)=>at(x,height+.0357,z-.016)
  for(const i of [-1,0,1])black.rod(h(.01*i,-.009),h(.01*i,.009),.001,0xe4dac8,4)
  black.rod(h(-.01,0),h(.01,0),.001,0xe4dac8,4)
  black.rod(h(.01,.009),h(.014,.009),.0013,five?0xda3427:0xd2cfc8,4)
}

export function floorControls(parts:Parts,x:number,y:number,z:number,accent:number) {
  const {black,trim,metal}=parts
  // Carpeted pad, bound edges and a reinforced heel patch under the brake.
  for(const side of sides){
    const cx=x*side
    black.box([cx,y+.004,z+.247],[.412,.009,.531],0x1c2026)
    for(const k of sides)black.rod([cx+.199*k,y+.009,z-.007],[cx+.199*k,y+.009,z+.496],.002,accent,4)
    black.rod([cx-.199,y+.009,z+.496],[cx+.199,y+.009,z+.496],.002,accent,4)
  }
  black.box([x+.043,y+.011,z+.185],[.206,.007,.154],0x10141b)
  for(let i=0;i<9;i++)black.box([x+.043,y+.015,z+.122+.015*i],[.194,.003,.005],0x252a31)
  for(const k of [-1,0,1]) {
    const gas=k===1,u=x+.115*k,v=y+(gas?.082:.106)
    const foot=mount([u,v,z+.055+.011*k],.373)
    const width=gas?.039:.069,height=gas?.123:.075
    black.rod([u,y+.294,z],foot(0,0,0),.009,seal,6)
    block(metal,foot,0,0,0,width,height,.012,0x78818a)
    for(let i=-2;i<=2;i++)block(trim,foot,0,i*height*.193,.002,width*.81,.006,.005,shadow)
  }
}

export function seatRails(parts:Parts,x:number,y:number,h:number,z:number) {
  const {black,metal}=parts
  for(const side of sides){
    const cx=x*side
    for(const k of sides){
      const u=cx+k*.166
      black.box([u,y+.021,z],[.037,.042,.483],seal)
      metal.box([u,y+.046,z-.023],[.024,.009,.453],0x606875)
    }
    black.box([cx,lerp(y+.048,h,.5),z],[.371,h-y-.048,.369],shadow)
  }
}
