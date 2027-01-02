import { lerp, mid, sides, spline, step } from './loft'
import type { P, Surface } from './loft'
import type { Parts } from './finishes'
import type { DoorCuts } from './door-cut'
import { deck } from './panels'
import { wingMirror } from './wing-mirror'
import { asterDash, roadCabin } from './road-cabin'

const seal=0x11151d
const cap=spline([[-.9,.754],[-.67,.906],[-.29,1.146],[-.148,1.218],[-.004,1.249],[.24,1.256],
  [.44,1.249],[.637,1.219],[.95,1.117],[1.49,.941],[1.746,.856]])
const base = (z:number) => deck(.897,z,-.007)
const canopyX=(z:number) => base(z)[0] - .415*(cap(z)-base(z)[1])
const bulge=(z:number) => .035+.023*step(-.9,-.15,z)*step(1.746,.55,z)

export function canopy(u:number,z:number,lift=0): P {
  const q = Math.abs(u)
  const width=canopyX(z)
  const y=cap(z)+bulge(z)*(1-.57*q*q-.43*q**6)
  return [width*u,y+lift,z]
}
export function hatchY(x:number,z:number) {
  const q=x/canopyX(z)
  return cap(z)+bulge(z)*(1-.57*q*q-.43*q**6)
}

export function flank(s:number,z:number,h:number,out=0): P {
  const b=base(z), drop=cap(z)-b[1]
  const x=b[0]+drop*(-.415*h+.055*Math.sin(Math.PI*h))
  return [s*(x+out),b[1]+drop*h,z]
}

function pane(parts:Parts,front:boolean) {
  const { black,paint,glass,trim }=parts
  const z1=front?-.9:.565
  const z2=front?-.148:1.746
  const sheet=(t:number,u:number,lift=0)=>canopy(u,lerp(z1,z2,t),lift)
  const q=front?.924:.901
  glass.pane(28,16,(u,v)=>sheet(v,(2*u-1)*q),front?'front':'rear')
  for(const s of sides) {
    paint.skin(3,16,(u,v)=>sheet(v,s*lerp(q,1,u)),0xf4f6f8)
    black.rail(16,t=>sheet(t,s*q,.002),.009,seal)
    black.rail(16,t=>sheet(t,s*(q-.014),.001),.005,0x20232b)
    const f=front?.055:.041
    black.skin(20,1,(u,v)=>sheet(s===-1?f*v:1-f*v,(2*u-1)*q,.001),seal)
    black.rail(24,t=>sheet(s===-1?f:1-f,(2*t-1)*q,.002),.003,0x393b3f)
  }
  if (!front) {
    // Copper heater wires sit on the inside of the hatch, below the reflection.
    for(let i=0;i<10;i++){
      const k=.105+i*.087
      trim.skin(18,1,(u,v)=>sheet(k+v*.0017,(2*u-1)*(q-.016),-.002),0x9d6c49)
    }
  } else {
    for (const s of sides) {
      const left=s<0?-.88:-.14
      black.rail(12,t=>sheet(.059+.042*t,left+.32*t,.015),.008,seal)
      black.rail(14,t=>sheet(.092+.047*(t-.5)**2,left+.762*t,.018),.008,0x20232a)
    }
  }
}

function doorGlass(parts: Parts,s:number,cuts:DoorCuts) {
  const right=cuts.right(s)
  const {black,trim,paint,glass}=parts
  const bridge=(a:number,b:number,lo:number,hi:number):Surface=>(u,v)=>flank(s,lerp(a,b,u),lerp(lo,hi,v))
  // A and C pillars connect the roof rail to the shoulder over the wheels.
  paint.skin(4,10,bridge(-.9,-.758,0,1))
  paint.skin(8,7,bridge(1.47,1.746,0,1))
  const sections: [number,number][]=[[-.758,.588],[.676,1.47]]
  for(const [a,b] of sections){
    const count=b-a>1?23:14
    right(a<0?'leaf':'frame',()=>{
      paint.skin(count,2,bridge(a,b,0,.04),0xf4f6f8)
      glass.pane(count,7,bridge(a,b,.04,.929),'side')
      black.rail(count,t=>flank(s,lerp(a,b,t),.044,.001),.009,seal)
    })
    paint.skin(count,3,bridge(a,b,.929,1),0xf4f6f7)
    black.rail(count,t=>flank(s,lerp(a,b,t),.918,.001),.009,seal)
    for(const z of [a,b]) {
      black.rail(9,t=>flank(s,z,lerp(.045,.93,t),.001),.007,seal)
    }
  }
  trim.skin(3,10,bridge(.588,.676,0,1),0x222733)
  // Padded quarter trim continues the parcel shelf up to the seal.
  // Otherwise the painted wing is visible through the vent glass.
  black.skin(18,4,(u,v)=>{
    const z=lerp(.609,1.54,u)
    const p=deck(s*.892*(1-v),z,.006)
    p[1]+=step(0,.5,v)*.023
    return p
  },(_,v)=>v>.4?0x191c23:0x242831)
  black.rail(6,t=>flank(s,.612,t,.001),.004,seal)
  right({inside:'leaf',planes:[(_,__,z)=>.618-z]},()=>{
    black.rail(25,t=>flank(s,lerp(-.825,1.615,t),.018,.001),.006,seal)
  })
  // Pedestal is fixed to the inner door rail, with separate rubber gasket and lens.
  right('leaf',()=>{
    const arm=flank(s,-.619,.194,.004)
    black.pod(arm,[.031,.048,.067],seal,.58,10)
    black.rod(arm,[s*.916,.873,-.557],.037,0x22242a,9,.026)
    wingMirror(parts,[s*.935,.898,-.559],[.112,.06,.071],0)
  })
}

function interior(parts: Parts,cuts:DoorCuts) {
  const { black, trim, metal }=parts
  cuts.mark('omit',()=>roadCabin(parts,false))
  // The demister rail hides the painted cowl join in both cabin views.
  black.skin(22,2,(u,v)=>{
    const q=2*u-1,x=.686*q
    if(v===0)return [x,deck(.82*q,-.851)[1]+.004,-.851]
    if(v===.5)return [x,.802-.016*q*q,-.816]
    return asterDash.point(x,3)
  },seal)
  black.pod([0,.866,1.197],[.724,.051,.441],0x171920,.38)
  for (const s of sides) {
    // High-back buckets with harness slots and contrasting piping.
    cuts.mark('omit',()=>{
      const x=s*.357
      black.box([x,.945,.392],[.361,.34,.104],0x282a2e,.16)
      black.pod([x,1.086,.432],[.146,.114,.057],0x191b21,.45,10)
      for(const side of sides) {
        black.pod([x+side*.153,.934,.319],[.053,.127,.104],0x282a2e,.68,10)
        trim.box([x+side*.068,1.067,.492],[.072,.022,.012],0x090c10)
        trim.rod([x+side*.068,1.067,.494],[x+side*.06,.864,.855],.016,0x722c25,7)
      }
    })
    metal.rod([s*.583,.82,.66],[s*.514,1.169,.63],.02,0x686d71)
    metal.rod([s*.514,1.169,.63],[s*.607,.819,1.499],.018,0x666a73)
    metal.rod([s*.51,1.158,.63],[-s*.543,.822,.749],.017,0x696e75)
  }
  metal.rod([-.526,1.165,.63],[.526,1.165,.63],.021,0x626973)
  cuts.mark('omit',()=>{
    black.pod([0,1.163,-.256],[.125,.036,.021],seal)
    black.rod([0,1.163,-.256],[0,1.25,-.129],.012,seal)
  })
}

export function cabin(parts:Parts,cuts:DoorCuts) {
  pane(parts,true)
  pane(parts,false)
  const { paint,black }=parts
  paint.skin(26,12,(u,v)=>canopy(2*u-1,lerp(-.148,.565,v)))
  for(const s of sides) {
    doorGlass(parts,s,cuts)
    black.rail(18,t=>canopy(s*.947,lerp(-.157,.553,t),.001),.004,seal)
    black.rail(16,t=>mid(canopy(s*.93,-.148,.001),canopy(s*.97,-.131,.001),t),.003,seal)
  }
  interior(parts,cuts)
}
