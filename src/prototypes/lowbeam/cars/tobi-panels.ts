import { underfloor } from './underfloor'
import { foldedGap } from './shut-line'
import type { HoodCuts } from './hood-cut'
import { bell, lerp, mid, sides, spline, step } from './loft'
import type { Batch, P } from './loft'
import type { Parts } from './finishes'
import { doorPull } from './door-pull'
import type { DoorCuts, Cut } from './door-cut'
import { TOBI_BODY } from './tobi-spec'

export const rubber=0x151b21,abs=0x292f37,red=0xd52d20,iron=0x464d55
const {frontZ,rearZ}=TOBI_BODY
export const ends=[-1.642,1.612] as const
export const cowl=-.814
export const shoulder=spline([[-1.642,.668],[-1.27,.711],[-.814,.761],[.069,.799],[1.22,.836],[1.612,.849]])
const arch=spline([[0,.643],[.126,.633],[.208,.595],[.281,.539],[.327,.446],[.357,.363],[.369,.267],[.372,.139]])
export const archFloor=(z:number)=>arch(Math.min(Math.abs(z-frontZ),Math.abs(z-rearZ)))

// Shared extrusion section for the plastic bumpers and their side returns.
const section=[[-.083,-.009],[-.072,.035],[-.053,.057],[-.029,.059],[.033,.059],[.05,.041],[.067,-.015]]
const waist=(z:number)=>.419+.017*(z+.12)
const lateral=(depth:number)=>.396*depth

function width(y:number,z:number) {
  const wing=bell((z-frontZ)/.439)+bell((z-rearZ)/.428)
  const crown=shoulder(z)
  const nose=.043*step(1.451,1.663,Math.abs(z))
  return .779+.024*wing-.025*(1-step(.143,.39,y))-.013*step(.496,.683,y)
    -.038*step(crown-.036,crown,y)-nose
}
export function side(s:number,z:number,y:number,d=0):P {
  return [s*(width(y,z)+d),y,z]
}
export function shelf(q:number,z:number):P {
  const y=shoulder(z)
  return [width(y,z)*q,y+.026*(1-q*q)+.011*(1-q**8),z]
}

const apron=spline([[.12,.149],[.218,.143],[.289,.138],[.334,.132],[.488,.105],[.664,.068],[.707,.057]])
const valance=spline([[.12,.156],[.34,.145],[.485,.101],[.692,.105],[.808,.116],[.852,.082]])
export function face(s:number,x:number,y:number,d=0):P {
  const z=ends[s<0?0:1]
  const r=x/width(y,z)
  return [x,y,z+s*((s<0?apron:valance)(y)*(1-.161*r*r-.839*r**10)+d)]
}

export const threshold=.222
export function edgeZ(end:number,y:number) {
  const u=step(.594,end>0?.816:.763,y)
  const t=Math.max(0,Math.min(1,(y-threshold)/(shoulder(.691*end)-threshold)))
  return end*(.64+.051*step(0,.13,t)+.052*t-(end>0?.153:.04)*u)
}

export const doorEdge:Cut={inside:'leaf',
  planes:[(_,y)=>y-threshold,(_,y,z)=>z-edgeZ(-1,y),(_,y,z)=>edgeZ(1,y)-z]}

function flank(parts:Parts,s:number,cuts:DoorCuts) {
  const right=cuts.right(s)
  const {paint,black,trim}=parts
  const zs=[ends[0],-1.592,-1.535,-1.501,-.68,-.617,-.44,-.21,0,.24,.477,.635,.751,1.594,ends[1]]
  const arc=[.372,.369,.365,.357,.342,.327,.304,.281,.246,.208,.173,.126,.065,0]
  const offsets=[...arc.map(d=>-d),...arc.slice(0,-1).reverse()]
  for(const z of [frontZ,rearZ])for(const d of offsets)zs.push(z+d)
  zs.sort((a,b)=>a-b)
  const surface=(u:number,v:number)=>{
    const z=zs[Math.round(u*(zs.length-1))],y=shoulder(z)
    const i=Math.round(v*13)
    const h=i<9?lerp(archFloor(z),y-.054,i/9):y-[.054,.029,.015,.007,0][i-9]
    return side(s,z,h)
  }
  const normal=([,y,z]:P):P=>[s,(width(y-.001,z)-width(y+.001,z))*500,
    (width(y,z-.001)-width(y,z+.001))*500]
  right(doorEdge,()=>paint.skin(zs.length-1,13,surface,(_,v)=>v<.122?0xc6c4c6:0xffffff,s>0,normal))
  for(const z of [frontZ,rearZ]){
    // Three shallow facets at the crown, a rolled black edging and the
    // inner return darkening the tyre well behind it.
    const lip=(u:number,t:number,d:number):P=>{
      const a=offsets[Math.round(u*(offsets.length-1))]
      const y=arch(Math.abs(a))
      const q=Math.min(1,Math.abs(a)/.35)
      const zz=z+a+(a<0?-1:1)*t*q
      const h=Math.min(shoulder(zz)-.004,y+t*(1-q**3))
      return side(s,zz,h,d)
    }
    const n=offsets.length-1,inner=z===frontZ?.466:.531
    black.skin(n,5,(u,v)=>{
      const [t,d]=[[.041,-.005],[.037,.006],[.032,.015],[.008,.021],[0,.014],[0,-.046]][Math.round(v*5)]
      return lip(u,t,d)
    },(_,v)=>v<.24?0x303744:v>.9?0x0f1118:0x232933)
    black.skin(n,3,(u,v)=>mid(lip(u,0,-.039),[s*inner,arch(Math.abs(offsets[Math.round(u*n)])),z+offsets[Math.round(u*n)]],v),0x0e1118)
    black.skin(n,1,(u,v)=>{
      const d=offsets[Math.round(u*n)]
      return [s*inner,lerp(.142,arch(Math.abs(d)),v),z+d]
    },0x0c1015)
    for(const end of sides){
      const caps=(u:number,v:number):P=>{
        const h=lerp(.128,.475,v)
        return [s*lerp(.49,.742,u),h,z+end*(.368-.032*v**3)]
      }
      black.skin(3,4,caps,0x0a0e13)
    }
  }

  // The moulding and its keyed red ribbon wrap onto each bumper.
  for(const [a,b,n] of [[ends[0],frontZ-.351,6],[frontZ+.349,rearZ-.35,26],[rearZ+.35,ends[1],4]]){
    const strip=(u:number,h:number,d:number)=>{
      const z=lerp(a,b,u)
      return side(s,z,waist(z)+h,d)
    }
    const belt=a<0&&b>0
    const mould=belt?[[-.066,-.012],[-.059,.035],[-.047,.056],[-.03,.059],[.024,.059],[.041,.037],[.046,-.015]]:section
    right(belt?doorEdge:'frame',()=>{
      black.skin(n,6,(u,v)=>{
        const [h,d]=mould[Math.round(v*6)]
        return strip(u,h,lateral(d))
      },(_,v)=>v<.25?0x121821:abs)
      trim.skin(n,1,(u,v)=>strip(u,.007+.011*v,.025),red)
    })
    // The rubber rub strip and the thin red inlay are separate lengths
    // on the door. Continue the gap across both changes in depth.
    if(belt)for(const end of sides){
      black.skin(1,6,(u,v)=>{
        const [h,d]=mould[Math.round(v*6)]
        const y=waist(.711*end)+h
        const z=edgeZ(end,y)+.0052*(u-.5)
        return side(s,z,waist(z)+h,lateral(d)+.0023)
      },0x07090d)
    }
  }
  const profile=[[.208,-.009],[.19,.014],[.172,.035],[.123,.041],[.113,.036],[.122,-.059]]
  const rocker=(u:number,v:number):P=>{
    const [h,d]=profile[Math.round(v*5)]
    const kick=.013*(u**7+(1-u)**7)
    return side(s,lerp(-.749,.841,u),h+kick*(1-v),d+kick)
  }
  black.skin(18,5,rocker,(_,v)=>v<.5?0x373d45:abs)
  trim.skin(18,1,(u,v)=>mid(rocker(u,.4),rocker(u,.6),.38+.11*v),iron)
  for(const k of [0,1]){
    const lip=profile.map((_,j)=>rocker(k,j/5))
    black.section(lip,lip.map(([x,y,z])=>[x,y,z+(k?.011:-.011)]),abs)
  }

  const door=(emit:()=>void)=>right('leaf',emit)
  foldedGap(parts,14,(u,h,d)=>side(s,(2*u-1)*(.64-h),threshold+h,d),door)
  for(const end of sides){
    const top=shoulder(edgeZ(end,shoulder(end>0?.59:-.703)))
    // The last 36 mm fold into the glass. Follow the same stations as
    // the stamped shoulder so the door gap cannot cut through its crown.
    const bottom=archFloor(edgeZ(end,.52))
    const row=(i:number)=>lerp(bottom,top-.054,i/9)
    const stations=[threshold,.245,.282,row(3),row(4),row(5),row(6),row(7),row(8),
      top-.054,top-.038,top-.029,top-.015,top-.007,top]
    foldedGap(parts,14,(t,h,d)=>{
      const y=stations[Math.round(t*14)]
      return side(s,edgeZ(end,y)-end*h,y+h*(1-t)**14,d+.00068*Math.sin(t*Math.PI))
    },door)
  }
  door(()=>doorPull(parts,(z,y,d)=>side(s,.492+z,.67+y,d),2))
  for(let i=0;i<3;i++){
    const z=.763+.011*i,h=.737-.022*i
    const slot=(u:number,v:number,d:number)=>side(s,z+.132*u,h+.011*v,d)
    black.skin(5,1,(u,v)=>slot(u,v,.0035),0x0e1218)
    trim.skin(5,2,(u,v)=>slot(u,.68+.379*v,.008-.003*v),(_,v)=>v>.2?iron:rubber)
    for(const k of [0,1])black.skin(1,1,(u,v)=>slot(k,v,.0075*u),abs)
  }
  if(s<0) {
    black.rail(28,t=>{
      const a=Math.PI*2*t
      return side(s,1.391+.068*Math.cos(a),.728+.06*Math.sin(a),.002)
    },.003,0x2c2426)
  }
}

function cap(parts:Parts,s:number) {
  const {black,paint,trim}=parts
  const z=ends[s<0?0:1],top=shoulder(z)
  const at=(q:number,y:number,d=0)=>face(s,q*width(y,z),y,d)
  const across=(batch:Batch,lo:number,hi:number,n:number,tone:number,d=0)=>{
    batch.skin(32,n,(u,v)=>at(2*u-1,lerp(lo,hi,v),d),tone)
  }
  if(s<0) {
    // Real openings for the cooler and the upper grille.
    for(const k of sides) {
      for(const [y0,y1,w] of [[.158,.313,.352],[.484,.631,.323]]){
        paint.skin(12,4,(u,v)=>{
          const y=lerp(y0,y1,v)
          return face(s,k*lerp(w,width(y,z),u),y)
        })
      }
    }
    across(paint,.121,.158,2,0xc8c5c4)
    across(paint,.313,.484,4,0xffffff)
    across(paint,.631,top,2,0xffffff)
  }else{
    across(paint,.132,.319,4,0xe4e4e6)
    across(paint,.319,.805,10,0xffffff)
    across(paint,.805,top,4,0xffffff)
  }
  paint.skin(32,4,(u,v)=>{
    const q=2*u-1,p=at(q,top),a=shelf(q,z)
    const b=mid(p,a,v)
    b[1]+=.012*(1-q**8)*Math.sin(Math.PI*v)
    return b
  })
  const y0=waist(z)
  const band=(u:number,h:number,d:number):P=>{
    const q=2*u-1,y=y0+h,r=q**14
    const p=at(q,y,d*(1-r))
    p[0]+=q*r*lateral(d)
    return p
  }
  black.skin(36,6,(u,v)=>{
    const [h,d]=section[Math.round(v*6)]
    return band(u,h,d)
  },(_,v)=>v<.25?rubber:abs)
  trim.skin(36,1,(u,v)=>{
    const q=2*u-1,t=(.036+.011*v)/.062
    const p=mid(band(u,-.029,.059),band(u,.033,.059),t)
    return [p[0]+q*.0016,p[1],p[2]+s*.0019]
  },red)
  // The lower rubber extrusion continues round the corners to the arch
  // moulding, matching the waist strip above it.
  const lip=[[.153,-.013],[.143,.014],[.112,.019],[.101,.012],[.111,-.084]]
  const lipShade=(_:number,v:number)=>v<.3?abs:rubber
  black.skin(36,4,(u,v)=>{
    const q=2*u-1,k=q**12,[h,d]=lip[Math.round(v*4)]
    const p=at(q,h,d*(1-k))
    p[0]+=q*k*lateral(d)
    return p
  },lipShade)
  for(const k of sides){
    black.skin(6,4,(u,v)=>{
      const [h,d]=lip[Math.round(v*4)]
      const zz=lerp(z,s<0?frontZ-.376:rearZ+.376,u)
      return side(k,zz,h+.005*u**3,lateral(d))
    },lipShade)
  }
}

function crown(q:number,z:number,h=0):P{
  const p=shelf(q,z)
  p[1]+=.013*bell((Math.abs(q)-.694)/.08)*step(ends[0],ends[0]+.206,z)+h
  return p
}
export function tobiLid(q:number,t:number):P{
  return crown(.836*q,lerp(cowl,ends[0]+.011,t))
}

function bonnet(parts:Parts,hood:HoodCuts) {
  const a=ends[0],b=cowl,point=crown
  const {paint}=parts
  hood.panel('leaf',()=>paint.skin(32,18,(u,v)=>point(u*2-1,lerp(a,b,v))))
  const lid=(emit:()=>void)=>hood.mark('leaf',emit)
  for(const s of sides)foldedGap(parts,18,(t,h,d)=>point((.836-h/.72)*s,lerp(a+.011+h,b,t),d),lid)
  foldedGap(parts,20,(t,h,d)=>point((.836-h/.72)*(2*t-1),a+.011+h,d),lid)
  lid(()=>intake(parts))
}

function intake({paint,black,trim}:Parts){
  const point=crown
  // An offset inlet with a rolled leading edge and two vanes inside.
  const mouth=(u:number,v:number,d:number):P=>{
    const q=2*u-1
    const p=point(.258+(.212-.029*v)*q,lerp(-1.439,-.941,v)+.021*q**6)
    p[1]+=d*(1-.056*q*q-.917*q**12)*step(1,.056,v)
    return p
  }
  paint.skin(24,11,(u,v)=>mouth(u,v,.052))
  // The duct darkens towards the back. Its folded sides kiss the bonnet.
  for(const s of [0,1])paint.skin(1,9,(u,v)=>mouth(s,v,.052*u),0xd4cfcf)
  const opening=(u:number,v:number,k:number)=>mouth(.045+.91*u,k,.004+.042*v)
  black.skin(16,2,(u,v)=>opening(u,v,.123),0x090e14)
  for(const v of [0,1])black.skin(16,2,(u,t)=>opening(u,v,.123*t),abs)
  for(const u of [.276,.505,.737])black.rod(opening(u,0,.031),opening(u,1,.031),.004,0x545761,5)
  trim.rail(15,t=>opening(t,1,0),.003,iron)
  for(const s of sides){
    const washer=point(s*.501,-.867,.004)
    black.pod(washer,[.011,.009,.016],abs,.65,7)
    for(let i=0;i<9;i++){
      const q=s*(.097+.036*i)
      black.skin(1,2,(u,v)=>point(q+.013*u,lerp(-.861,-.832,v),.0035),rubber)
    }
  }
}

export function tobiPanels(parts:Parts,cuts:DoorCuts,hood:HoodCuts) {
  for(const s of sides) {flank(parts,s,cuts);cap(parts,s)}
  bonnet(parts,hood)
  underfloor(parts,2)
  cuts.mark('omit',()=>{
    for(const s of sides)parts.black.box([s*.446,.397,.038],[.04,.418,3.203],0x0a0e13)
    parts.black.box([0,.328,0],[1.27,.125,1.531],0x0f1319)
  })
}
