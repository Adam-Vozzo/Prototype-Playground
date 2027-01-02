import * as T from 'three'
import type { Course } from '../districts'
import { Block } from '../geometry'
import { dye, YARD, type RGB, type V } from '../surfaces'
import { arc, sodium, type Lamps } from '../water'

const stone: RGB=[.031,.042,.053], steel: RGB=[.011,.019,.025]
const alloy: RGB=[.123,.146,.151], web: RGB=[.012,.021,.026]

const start=5340, end=6168, offset=-22, step=6
const height=(s:number)=>4.25+(s-5520)*.008
export const timetable={coaches:8,pitch:18.25,spacing:550,speed:21.5,phase:470}

export function workLights(route: Course) {
  const row=[]
  for(let s=start+84; s<6108; s+=42){
    row.push({s,x:route.at(s,offset).x,colour:Math.floor(s/42)%3 ? arc : sodium})
  }
  return row
}

// Along the left of Salt Market. The expressway winds underneath two
// overpasses. A constant railway grade fits between their piers 11 and
// 52 m from the centreline and clears both rows of transverse girders.
function section(route: Course, s: number) {
  const p=route.at(s,offset), r=route.at(s,offset+1).sub(p)
  p.y=height(s)
  const at=(x:number,h:number):V=>[p.x+r.x*x,p.y+h,p.z+r.z*x]
  return {p,at}
}

type Section=ReturnType<typeof section>
function span(b: Block, a: Section, c: Section, enclosed: boolean, distance: number, length: number) {
  function band(u:number,y:number,v:number,h:number,tint:RGB) {
    b.face(a.at(u,y),a.at(v,h),c.at(v,h),c.at(u,y),tint)
  }
  function fascia(u:number,bottom:number,top:number,tint:RGB) {
    b.face(a.at(u,bottom),c.at(u,bottom),c.at(u,top),a.at(u,top),tint,
      {style:5,u:distance,v:bottom,cols:length,rows:top-bottom,gain:0},.62)
  }
  // A maintenance lane runs in the gap between rail piers and flyover
  // footings. Its grade stays on the reclaimed land as the tracks climb.
  const ground=(row:Section,u:number)=>row.at(u,YARD+.092-row.p.y)
  b.face(ground(a,2.52),ground(a,7.11),ground(c,7.11),ground(c,2.52),steel,
    {style:6,u:0,v:distance,cols:1,rows:length,gain:0})
  // The continuous folded section includes both faces of the box girder.
  band(-2.43,-.22,2.43,-.22,steel)
  band(1.81,-1.88,-1.81,-1.88,dye(steel,.5))
  for(const k of [-1,1]){
    const side=(u:number,y:number,v:number,h:number,rgb:RGB)=>{
      if(k>0)band(u,y,v,h,rgb)
      else band(-v,h,-u,y,rgb)
    }
    side(.65,-.22,.65,0,stone)
    side(.65,0,.81,0,alloy)
    side(.81,0,.81,-.22,stone)
    side(1.87,-.19,2.46,-.19,alloy)
    if(k<0)side(2.46,-.19,2.46,-.54,stone)
    else fascia(2.46,-.54,-.19,stone)
    side(2.46,-.54,1.81,-.59,steel)
    if(k<0)side(1.81,-.59,1.81,-1.72,web)
    else fascia(1.81,-1.72,-.59,web)
    side(1.81,-1.72,1.81,-1.88,stone)
    if(enclosed){
      side(2.42,0,2.42,5.4,steel)
      side(2.65,5.65,2.65,-.28,stone)
      side(2.69,4.6,2.69,4.86,dye(arc,.21))
    }else{
      side(2.28,-.19,2.28,.41,steel)
      side(2.28,.41,2.39,.41,alloy)
      if(k<0)side(2.39,.41,2.39,-.19,web)
      else fascia(2.39,-.19,.41,web)
    }
  }
  if(enclosed){
    band(-2.65,5.65,2.65,5.65,stone)
    band(2.48,5.4,-2.48,5.4,steel)
  }
}

function pier(b: Block, {p,at}: Section) {
  b.box(p.x,YARD,p.z,2.45,p.y-YARD-2.3,2.45,stone)
  b.beam(at(-2.25,-2.26),at(2.25,-2.26),.87,stone,2.67,1,true)
  b.beam(at(-2.36,-1.96),at(2.36,-1.96),.19,web,2.85,1,true)
  for(const k of [-1,1]){
    b.beam(at(.86*k,-4.22),at(1.82*k,-2.49),.54,stone,1.65)
    b.beam(at(1.85*k,-1.84),at(1.85*k,-.48),.22,stone,.28)
  }
}

function workLight(b: Block, lights: Lamps, {at}: Section, colour: RGB) {
  b.beam(at(-2.24,-.23),at(-2.24,5.89),.14,stone)
  b.beam(at(-2.24,5.84),at(-.69,6.08),.1,alloy)
  b.beam(at(-1.32,5.99),at(-.36,5.99),.19,stone,.44,1,true)
  b.beam(at(-1.25,5.87),at(-.43,5.87),.09,dye(colour,2.63),.32)
  lights.lamp(at(-.72,5.78),colour,1.84,1.98)
  b.beam(at(2.43,.21),at(2.43,.43),.28,dye(colour,.65),.31,1,true)
  b.beam(at(1.94,-.61),at(2.46,-.61),.16,dye(colour,1.36),.72)
  lights.lamp(at(2.37,-.76),colour,1.04,2.07)
}

export function marketLine(route: Course, lights: Lamps, material: T.Material, poles: ReturnType<typeof workLights>, extension=0) {
  const cells:T.Mesh[]=[]
  const stops:T.Vector3[]=[]
  const distances:number[]=[]
  let b=new Block()
  const first=start-extension,portal=first+60
  let previous=section(route,first)
  let length=0,lead=0
  for (let s=first; s<=end; s+=step){
    const current=section(route,s)
    if(s>first){
      const delta=current.p.distanceTo(previous.p)
      span(b,previous,current,s<=portal||s>6108,length,delta)
      if(extension&&s<=start+96)gallery(b,previous,current,s,portal)
      length+=delta
    }
    if(s===start)lead=length
    stops.push(current.p)
    distances.push(length)
    if((s-start)%24===0 || s===end)pier(b,current)
    const pole=poles.find(p=>p.s===s)
    if(pole)workLight(b,lights,current,pole.colour)
    if(s>portal&&s<6108){
      const {at}=current
      b.beam(at(2.42,-.51),at(2.42,.45),.12,steel,.13)
      if((s-start)%12===0)b.beam(at(1.85,-1.81),at(1.85,-.53),.15,stone,.16)
      if((s-start)%24===0)b.beam(at(2.48,-.46),at(2.48,-.22),.14,dye(sodium,.38),.61,1,true)
    }
    if(s===portal||s===6108){
      const {at}=current
      b.beam(at(-2.81,5.54),at(2.81,5.54),.63,alloy,.51,1,true)
      for(const k of [-1,1]){
        b.beam(at(2.54*k,-.26),at(2.54*k,5.5),.47,stone)
        lights.lamp(at(2.07*k,4.77),sodium,2.13,2)
      }
    }
    if(s===first||s===end){
      const k=s===first?1:-1
      const {at}=current
      b.face(at(-2.65*k,-.27),at(2.65*k,-.27),at(2.65*k,5.65),at(-2.65*k,5.65),steel)
    }
    if(s===5616||s===5892||s===end){
      const mesh=new T.Mesh(b.finish(),material)
      mesh.name='Salt Market railway '+(cells.length+1)
      cells.push(mesh)
      b=new Block()
    }
    previous=current
  }

  // Route chainage and outside rail distance diverge on a bend. Invert
  // this short distance table for each bogie, using no temporary vectors.
  function sample(d:number,out:T.Vector3) {
    let lo=0, hi=stops.length-1
    while(hi-lo>1){
      const mid=(lo+hi)>>1
      if(distances[mid]<=d)lo=mid
      else hi=mid
    }
    const f=(d-distances[lo])/(distances[hi]-distances[lo])
    return out.lerpVectors(stops[lo],stops[hi],Math.min(1,Math.max(0,f)))
  }
  return {cells,length,sample,lead}
}

// Visible from a few metres away at the Overlook stair. A raised cable
// trunk, service handrail and bolted catenary bents follow each chord.
// The vehicle gauge including end swing stays inside ±1.64 by 4.25 m.
function gallery(b:Block,a:Section,c:Section,s:number,portal:number){
  const start=a.at,end=c.at
  const blue:RGB=[.018,.064,.078],amber:RGB=[.41,.162,.018]
  if(s<=portal){
    b.beam(end(2.67,-.33),end(2.67,5.66),.151,alloy,.151,1,true)
    for(const y of [.21,4.5,5.65])b.beam(start(2.686,y),end(2.686,y),.138,blue)
    for(const y of [.45,.6])b.beam(start(2.69,y),end(2.69,y),.055,steel)
    if((s-portal)%12===0){
      b.beam(end(2.76,2.23),end(2.76,2.68),.46,steel,.43,1,true)
      b.beam(end(2.97,2.34),end(2.97,2.56),.148,dye(arc,.61),.144,1,true)
    }
    return
  }
  for(const side of [-1,1]){
    const u=side*2.34
    b.beam(start(u,.83),end(u,.83),.058,alloy)
    b.beam(start(u,.59),end(u,.59),.025,steel)
    const corner=start(u,0),finish=end(u,0)
    for(const n of [0,.5]){
      const foot:V=corner.map((p,k)=>p*(1-n)+finish[k]*n) as V
      const at=(h:number):V=>[foot[0],foot[1]+h,foot[2]]
      b.beam(at(.373),at(.844),.074,steel,.074,1,true)
      b.beam(at(.413),at(.49),.118,alloy,.118)
      if(side>0)b.beam(at(.712),at(.787),.102,amber)
    }
    if((s-portal)%24===0){
      b.beam(end(2.171*side,-.191),end(2.171*side,5.731),.128,alloy,.128,1,true)
      b.beam(end(2.171*side,.01),end(2.171*side,.53),.246,blue,.246,1,true)
      b.beam(end(2.171*side,4.266),end(1.329*side,5.597),.084,steel)
      b.beam(end(2.174*side,.888),end(2.174*side,1.033),.148,amber)
    }
  }
  // Keep the dark conductor within the work lights' suspension height.
  b.beam(start(0,5.121),end(0,5.121),.026,steel)
  b.beam(start(0,5.47),end(0,5.47),.035,web)
  if((s-portal)%24===0){
    b.beam(end(-2.269,5.65),end(2.269,5.65),.201,steel,.215,1,true)
    b.beam(end(0,5.12),end(0,5.67),.054,alloy)
    for(let i=0;i<3;i++)b.beam(end(0,5.234+i*.08),end(0,5.284+i*.08),.118,alloy,.118,1,true)
    b.beam(end(2.12,5.342),end(2.587,5.342),.105,steel,.254,1,true)
    b.beam(end(2.426,5.283),end(2.571,5.283),.072,dye(arc,1.85),.217)
  }
  for(const z of [2.55,2.67])b.beam(start(z,-.27),end(z,-.27),.096,steel)
  b.beam(end(2.14,-.39),end(2.748,-.39),.141,alloy,.151,1,true)
  // Recessed sleeper tops. Leave the polished rail crowns unobstructed.
  for(let j=0;j<9;j++){
    const at=(x:number):V=>{
      const p=start(x,-.171),q=end(x,-.171)
      return p.map((v,k)=>v+(q[k]-v)*(j+.5)/9) as V
    }
    b.beam(at(-1.29),at(1.29),.194,stone,.084,1,true)
  }
}
