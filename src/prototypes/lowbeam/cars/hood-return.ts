import { lerp, plus, sides } from './loft'
import { innerWings } from './motor-structure'
import { bolt, caseGrey, cast, hose, rubber, steel, stud } from './motor-tools'
import type { Parts } from './finishes'
import type { Lid } from './hood-cut'
import type { P } from './loft'
import type { MotorInk } from './motor-print'
import type { Car } from '../chassis'

export function sockets(lid:Lid,s:number){
  return {
    foot:plus(lid(s*.899,.754),[0,-.078,0]),
    tip:plus(lid(s*.887,.29),[0,-.039,0]),
    base:plus(lid(s*.68,.041),[0,-.093,0]),
    pin:plus(lid(s*.682,.129),[0,-.031,0]),
  }
}

function seam(frame:Parts,leaf:Parts,edge:(u:number,inset:number)=>P,n:number){
  // The latch and hinge edges meet the two longitudinal channels at
  // mitred corners. Both seals sit below the original sheet-metal crown.
  const cap=(u:number,inset:number,drop:number)=>plus(edge(u,inset),[0,-drop,0])
  const profile=[[0,.002],[.004,.016],[.032,.019],[.051,.034],[.086,.042]]
  frame.paint.skin(n,4,(u,v)=>{
    const [inset,drop]=profile[Math.round(v*4)]
    return cap(u,inset,drop)
  },(_,v)=>v<.5?0x928989:0x777676)
  frame.black.rail(n,t=>cap(t,.039,.021),.0071,rubber,5)
  frame.black.skin(n,2,(u,v)=>{
    const p=cap(u,.086+.088*v,.041)
    return [p[0],lerp(p[1],.268,v),p[2]]
  },(_,v)=>v===0?caseGrey:0x0a0e13)
  leaf.paint.skin(n,1,(u,v)=>cap(u,.001+.003*v,.001+.011*v),0x938c89)
  leaf.paint.skin(n,2,(u,v)=>cap(u,.004+.094*v,.012+.009*Math.sin(Math.PI*v)),0xa8a5a1)
  leaf.black.rail(n,t=>cap(t,.079,.015),.006,rubber,4)
}

export function* hoodReturn(frame:Parts,leaf:Parts,ink:MotorInk,id:Car,lid:Lid){
  const rear=id===1
  for(const s of sides){
    seam(frame,leaf,(u,k)=>lid(s*(1-k),lerp(.5*k,1-.5*k,u)),18)
    yield
    seam(frame,leaf,(u,k)=>lid((2*u-1)*(1-k),s>0?1-.5*k:.5*k),22)
    yield
  }
  yield* innerWings(frame,lid,id)
  const at=(q:number,t:number,d:number):P=>plus(lid(q,t),[0,-d,0])
  const lap=(u:number,v:number)=>at(.937*(2*u-1),.024+.946*v,.011)
  if(!rear){
    leaf.paint.skin(20,16,lap,0x99928c)
    const lining=(u:number,v:number,d=.013)=>{
      const q=2*u-1
      return at(q*(.873-.083*(2*v-1)**6),.061+.865*v+.026*q**6*(1-2*v),d)
    }
    leaf.black.skin(20,10,lining,0x333339)
    // Two deep-drawn ribs in the acoustic pad and a row of plastic clips.
    for(const s of sides){
      const rib=(u:number,v:number)=>at(s*(.071+.63*u+.046*v),
        .173+.563*u-.051*v,.013+.016*Math.sin(v*Math.PI))
      leaf.paint.skin(12,4,rib,0x928b83)
      leaf.paint.skin(12,3,(u,v)=>at(s*(.638+.049*v+.059*u),.129+.709*u,
        .014+.014*Math.sin(v*Math.PI)),0x87837c)
      for(const k of [.102,.35,.588,.871]){
        const p=at(.771*s,k,.016)
        leaf.black.pod(p,[.012,.007,.012],rubber,.77,6)
      }
    }
    yield
    if(id===2){
      // The Tobi's offset mouth feeds the top-mounted charge cooler.
      const duct=(u:number,v:number,d:number)=>at(.091+.429*u,.151+.48*v,d)
      leaf.black.skin(7,4,(u,v)=>duct(u,v,.035),0x090b10)
      for(const k of [0,1]){
        leaf.black.skin(5,1,(u,v)=>duct(k,u,.012+.026*v),rubber)
        leaf.black.skin(5,1,(u,v)=>duct(u,k,.012+.026*v),rubber)
      }
      for(let i=0;i<7;i++){
        leaf.trim.skin(4,1,(u,v)=>duct(.03+.94*u,.089+.134*i+.021*v,.037),0x444750)
      }
    }
  }else{
    // A real slotted grille. Its backing closes around the frame and a
    // central spine, leaving the charge ducts visible through the blades.
    for(const s of sides){
      // The last few centimetres of each slat are stationary. A separate
      // rail closes their sawn ends and supports the moving louvres.
      frame.trim.skin(23,3,(u,v)=>at(s*(1.004+.019*v),u,.015-.073*v),caseGrey)
      frame.black.rail(21,t=>at(s*1.02,t,-.058),.0055,rubber,5)
      leaf.black.skin(18,3,(u,v)=>at(s*(.992-.015*v),u,.008-.061*v),hose)
      leaf.metal.rail(17,t=>at(s*.983,t,-.052),.0042,cast,5)
      leaf.black.skin(5,17,(u,v)=>at(s*(.873+.126*u),v,.006),hose)
      leaf.trim.skin(3,14,(u,v)=>at(.068*s*u,v,.012),caseGrey)
    }
    for(const k of [.012,.878,.941]){
      leaf.trim.skin(14,2,(u,v)=>at(.944*(2*u-1),k+.042*v,.008+.011*Math.sin(v*Math.PI)),hose)
    }
  }
  yield
  const dir=rear?1:-1
  if(rear){
    ink.panel('plan',(u,v)=>at(-.649+.296*u,.881+.037*v,.023),5)
    ink.panel('heat',(u,v)=>at(.279+.164*u,.881+.037*v,.023),4)
  }else{
    ink.panel('plan',(u,v)=>at(-.113-.42*u,.777+.089*v,.017),7)
    ink.panel('heat',(u,v)=>at(.492-.24*u,.777+.089*v,.017),4)
  }
  frame.black.skin(5,3,(u,v)=>{
    const [x,,z]=lid((2*u-1)*.933,v)
    return [x,.268,z]
  },0x090d13)
  // The spring catch and captive pin move away from one another.
  const lock=at(0,.943,.023)
  leaf.trim.box(lock,[.113,.021,.06],caseGrey)
  const teeth=(s:number,k:number):P=>plus(lock,[s*.026,-.042*k,dir*.011])
  for(const s of sides)leaf.metal.rod(teeth(s,0),teeth(s,1),.005,steel,7)
  leaf.metal.rod(teeth(-1,1),teeth(1,1),.005,steel,7)
  frame.black.box(plus(lock,[0,-.06,0]),[.137,.044,.077],rubber)
  frame.metal.box(plus(lock,[0,-.036,0]),[.11,.008,.061],cast)
  frame.black.box(plus(lock,[0,-.031,.011*dir]),[.067,.007,.017],0x0e1117)
  for(const s of sides){
    bolt(frame.metal,plus(lock,[s*.047,-.032,0]),.006)
    const {foot,tip,base,pin}=sockets(lid,s)
    frame.trim.box(base,[.085,.069,.064],hose)
    frame.metal.rod(plus(base,[-.048,0,0]),plus(base,[.048,0,0]),.012,cast,8)
    frame.trim.rod(plus(lid(s*.68,.064),[0,-.047,0]),base,.023,caseGrey,6)
    leaf.trim.box(plus(pin,[0,.009,0]),[.048,.026,.108],hose)
    leaf.metal.rod(plus(pin,[-.03,0,0]),plus(pin,[.03,0,0]),.01,steel,8)
    // Stand the clevis proud of the apron so the ball joint has room to
    // swivel without vanishing into the folded sheet metal behind it.
    const footPlate=(v:number,d:number):P=>plus(foot,[s*(-.023+.027*v),-.037+.061*v,d])
    frame.trim.skin(1,1,(u,v)=>footPlate(v,.101*(u-.5)),caseGrey)
    frame.metal.skin(1,1,(u,v)=>plus(footPlate(.161+.724*v,.083*(u-.5)),[-s*.0018,0,0]),cast)
    for(const k of sides){
      const landing=footPlate(.29,k*.036)
      const boltHead=plus(landing,[-s*.009,.005,0])
      frame.metal.rod(landing,boltHead,.008,steel,6)
      frame.trim.rod(boltHead,plus(boltHead,[-.001*s,.0006,0]),.0046,rubber,6,.0001)
    }
    frame.metal.rod(foot,plus(foot,[-s*.018,0,0]),.011,cast,9)
    frame.metal.rod(plus(foot,[-s*.018,0,0]),plus(foot,[-s*.021,0,0]),.009,steel,7,.0001)
    for(const [p,batch,flip] of [[foot,frame,-1],[tip,leaf,1]] as const){
      const mount=plus(p,[s*.024,.013*flip,0])
      const landing=plus(p,[.017*s,.016*flip,0])
      batch.trim.box(mount,[.029,.032,.098],caseGrey)
      batch.metal.box(landing,[.012,.031,.081],cast)
      batch.metal.rod(plus(p,[.023*s,0,0]),plus(p,[-.008*s,0,0]),.009,steel,7)
      batch.trim.pod(p,[.014,.014,.014],rubber,.7,8)
      for(const k of sides){
        const nut=plus(landing,[-.011*s,0,k*.028])
        batch.metal.rod(plus(nut,[.006*s,0,0]),nut,.006,steel,6)
      }
    }
    for(const t of [.12,.371,.613,.863]){
      stud(frame.metal,at(s*.941,t,.034),.011)
    }
    yield
  }
}
