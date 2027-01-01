import { lerp, plus, sides } from './loft'
import { brass, caseGrey, cast, hose, rubber, steel } from './motor-tools'
import type { P } from './loft'
import type { Car } from '../chassis'
import type { Lid } from './hood-cut'
import type { Parts } from './finishes'

// A pressed inner wing ties each tower, hose clamp and strut shoe back to
// the frame. The return below its top lip hides the open wheel arch.
export function* innerWings({black,trim,paint,metal}:Parts,lid:Lid,id:Car){
  const rear=id===1
  for(const s of sides){
    const at=(t:number,q:number,h:number)=>plus(lid(s*q,t),[0,-h,0])
    const profile=[
      [.919,.046],[.906,.066],[.9,.097],[.857,.111],
      [.84,.135],[.78,.211],[.705,.228],[.67,.264],[.657,.506],
    ]
    const n=profile.length-1
    const colour=[0x888685,0x665f5c,0x847f7c,0xbeb9b0,0x615c59,0x7a7775,0x8a8483,0x454442,0x25272b]
    paint.skin(15,n,(u,v)=>{
      const [x,h]=profile[Math.round(v*n)]
      return at(lerp(.044,.967,u),x,h)
    },(_,v)=>colour[Math.round(v*n)])
    const rail=(t:number)=>at(.078+.847*t,.801,.147)
    black.rail(24,rail,.016,hose,8)
    const hard=(t:number)=>plus(rail(t),[-s*.008,-.029,0])
    metal.rail(16,hard,.0048,brass,6)
    for(const t of [.041,.184,.515,.698,.881]){
      const p=rail(t)
      trim.box(p,[.046,.044,.022],rubber)
      metal.rod(plus(p,[-s*.024,.016,0]),plus(hard(t),[-s*.012,0,0]),.005,cast,5)
      trim.box(plus(p,[s*.021,.008,0]),[.052,.046,.014],caseGrey)
    }
    for(const t of [.151,.286,.439,.61,.848]){
      const cap=at(t,.88,.089)
      metal.rod(plus(cap,[s*.021,0,0]),cap,.012,cast,10)
      metal.rod(cap,plus(cap,[-s*.006,0,0]),.007,steel,6)
      black.box(plus(cap,[.009*s,-.01,0]),[.011,.048,.027],hose)
    }
    // Welded box rails take the powertrain mounts and the battery tray.
    const chassis=(t:number,h:number):P=>{
      const [x,,z]=lid(s*(rear?.653:.575),.062+.882*t)
      return [x,.373+h,z]
    }
    for(const edge of sides){
      const side=(t:number,h:number)=>plus(chassis(t,h),[edge*.048,0,0])
      trim.skin(8,1,(u,v)=>side(u,-.125*v),0x303336)
      metal.rail(8,t=>side(t,0),.005,0x615e57,5)
    }
    paint.skin(8,1,(u,v)=>plus(chassis(u,0),[(v-.5)*.096,0,0]),0x6a6868)
    for(const t of [.153,.428,.826]){
      const p=chassis(t,.009)
      trim.box(p,[.114,.024,.139],0x35383a)
      black.box(plus(p,[-s*.046,.022,0]),[.102,.032,.091],rubber)
      metal.box(plus(p,[-s*.117,.033,0]),[.196,.011,.054],cast)
    }
    yield
  }
}
