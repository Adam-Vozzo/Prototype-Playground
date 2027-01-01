import type { Block, Lots } from '../../harbour/geometry.ts'
import { CARGO, dye, SHED, YARD, type RGB, type V } from '../../harbour/surfaces.ts'
import { SHIOJI, sign, SLIP } from '../../harbour/signs.ts'
import { terminal, type BerthPlan } from '../../harbour/terminal.ts'
import { arc, sodium, type Lamps } from '../../harbour/water.ts'
import { Pier } from './depot-light.ts'
import { loadingBay } from './loading.ts'

const steel:RGB=[.037,.055,.069], iron:RGB=[.012,.018,.023]
const cold:RGB=[.14,.162,.17], red:RGB=[.31,.061,.014], blue:RGB=[.018,.089,.194]
const plans:Record<'ridge'|'repair'|'lantern',BerthPlan>={
  ridge:{seed:571,cranes:[[82,69,1.64],[174,0,1.29],[266,82,1.47]],
    berth:151,stack:(_,row)=>row<2},
  repair:{seed:24,cranes:[[177,0,1.33],[274,71,1.81]],
    berth:167,enamel:[.135,.081,.017],lightship:true,stack:(u,row)=>u<76||u>340&&row<2},
  lantern:{seed:694,cranes:[[68,80,1.85],[166,0,1.82],[235,0,1.92],[353,78,1.76]],
    berth:181,enamel:[.022,.093,.114],stack:u=>Math.abs(u-200)>21},
}

// The refrigerated store faces the quay. Compressors sit between two
// parapets. An enclosed corridor leads to the raised sorting room.
function coldStore(b:Block,lights:Lamps) {
  const x=187,z=-111,t=YARD+27
  b.box(x,YARD,z,264,27,38,cold,{style:SHED,u:0,v:1,cols:42,rows:5,gain:.72})
  b.box(x,t,z,265,.9,39,steel)
  b.box(x,YARD+5.86,z+21,263,.74,4.8,steel,undefined,true)
  for (let i=-9;i<=9;i++) {
    const u=x+13.35*i,power=i%2===0?2.21:0
    const lamp:V=[u,YARD+5.53,z+23.13]
    loadingBay(b,YARD,z+19,1,8.1,5.86,lamp,arc,power)
    b.box(u+6.23,YARD,z+19,.72,27,.91,steel)
    if(power)lights.lamp(lamp,arc,power,5.13,true)
    if(i%3===0){
      b.box(u,t+.89,z,22,3.2,14,steel)
      for (const k of [-6,0,6]) b.cylinder(u+k,t+4.07,z,2.5,.95,iron,10)
    }
  }
  b.box(x,YARD+21,z+19.54,264,.52,.67,dye(arc,.42))
  sign(b,x+97,YARD+11,z+19.63,20,0,9.72,SHIOJI,1.51)
  b.box(326,YARD+19,z,24,5.2,9.9,steel,undefined,true)
  b.box(352,YARD,z,37,47,38,cold,{style:SHED,u:3,v:5,cols:6,rows:8,gain:1.84})
  b.box(352,YARD+47,z,38,1.23,39,steel)
  b.box(352,YARD+48.23,z,19,7,21,steel)
  lights.beacon(352,YARD+55.69,z)
}

// Plate assembly at Dry Docks. The high, single box girder rides on two
// widely spaced rails. Its travelling hoists hang outside either web.
function shipyard(b:Block,lights:Lamps) {
  const y=YARD+87,z=-88
  for (const s of [-1,1]){
    const x=210+s*109
    b.box(x,YARD,-94,1,.31,78,iron)
    for(const k of [-1,1]){
      const foot=z+k*16
      b.box(x,YARD+.26,foot,6,2.55,16,iron)
      b.box(x,YARD+2.81,foot,7.31,2.91,16.43,red)
      b.beam([x,YARD+5,foot],[x,y,z+k*1.32],s>0?2.53:5.56,blue,3.38,.53,true)
      b.beam([x,YARD+5,foot],[x-2*s,YARD+36,z+k*10.59],.81,cold)
    }
    b.box(x,y-5,z,7.22,5.6,10.45,blue,undefined,true)
    b.box(x,y-6,z,9.7,.87,11.74,cold,undefined,true)
    lights.beacon(x,y+12.29,z)
    for(const k of [-1,1]){
      const t=x-s*8
      b.box(t,y+9.92,z+k*3.11,24,.45,.53,iron)
      lights.lamp([x,y-6.45,z+k*4.68],arc,6.22,12.7,true)
    }
  }
  b.box(210,y,z,238,10.1,8.35,blue,undefined,true)
  sign(b,125,y+1.81,z+4.29,14,0,6.33,SLIP,1.14)
  for(const s of [-1,1]){
    b.box(210,y+.56,z+s*4.25,236,.4,.47,cold,undefined,true)
    b.box(210,y+10.05,z+s*3.68,238,.57,.68,iron,undefined,true)
    const u=210+s*36
    b.box(u,y+10.63,z,16,4.62,14,red,undefined,true)
    b.box(u,y+15.19,z,16.5,.54,14.5,steel,undefined,true)
    for (const k of [-1,1]) {
      const v=z+5.55*k
      b.box(u,y+.95,v,6.18,9.87,2.34,red,undefined,true)
      for (const a of [-2,2]) b.beam([u+a,y+1.12,v],[u+a,YARD+52,v],.16,iron)
      b.box(u,YARD+51,v,12.54,1.37,1.38,red,undefined,true)
      lights.lamp([u,y+.69,v],sodium,4.12,6.09)
    }
  }
  // Welded hull sections and a low workshop behind the lift.
  b.box(204,YARD,-121,178,21,22,steel,{style:SHED,u:1,v:5,cols:26,rows:4,gain:1.64})
  b.box(204,YARD+21,-121,180,.68,23,cold)
  for(let i=0;i<4;i++){
    const x=142+i*42
    b.box(x,YARD,z,36,8.1,23,iron)
    b.box(x,YARD+8,z,36.1,.54,23.1,steel)
    for(let j=-2;j<=2;j++)b.box(x+7*j,YARD+8.54,z,.37,3.93,23,red)
    lights.lamp([x,YARD+14,-109],sodium,4.81,6.9,true)
  }
}

// Rail-mounted yard cranes cross four rows. A trussed runway clears the
// tallest stack, including a single container on top of the block.
function yardCrane(b:Block,lights:Lamps,x:number,hoists:Block=b) {
  const z=-86,y=YARD+30
  for(const s of [-1,1]){
    const p=(t:number,h:number):V=>[x+s*4.37,y+h,z+t]
    for(const k of [-1,1]){
      const v=z+k*32
      // Two wheel housings bear on the narrow rail. Close the underside
      // of the wider crosshead where it projects over the paving.
      for(const u of [-1.7,1.7])b.box(x+s*6.1+u,YARD+.22,v,2.1,.5,1.36,iron,undefined,true)
      b.box(x+s*6.1,YARD+.72,v,6,2.05,2.46,steel,undefined,true)
      b.beam([x+s*6.1,YARD+2.7,v],p(k*32,3.4),1.72,blue,2.04,.6,true)
      b.beam([x+s*6.1,YARD+9,v],p(k*27,.15),.84,blue)
      if(s>0)b.box(x,y,v,11.91,4.43,2.43,blue,undefined,true)
      lights.lamp(p(k*31,-.59),arc,3.42,6.24)
    }
    for(const h of [0,4]) b.beam(p(-35,h),p(41,h),.69,cold,.9,1,true)
    for(let i=0;i<19;i++){
      const t=-35+4*i
      b.beam(p(t,i%2?0:4),p(t+4,i%2?4:0),.51,cold)
    }
    b.box(x+s*4.37,y+4.36,z+3,.65,.44,76,iron)
    // The lower chord is 90 cm deep. Seat the two runners against its
    // underside and stop short of the knee braces at the outer stack.
    hoists.box(x+s*4.37,y-.68,z+7,1.02,.23,6.86,steel,undefined,true)
    for(const k of [-1,1]) {
      const eye=7+k*2
      hoists.beam(p(eye,-1.1),p(eye,-10),.12,iron)
      hoists.box(...p(eye,-9.92),.51,.19,.49,steel)
    }
  }
  hoists.box(x,y-1.65,z+7,11,.97,6.4,red,undefined,true)
  hoists.box(x,y-10.7,z+7,12.12,.78,4.7,dye(red,.72),undefined,true)
  hoists.box(x,y-13.27,z+7,12.12,2.57,2.42,cold,{style:CARGO,u:0,v:0,cols:5,rows:1,gain:0},true)
}

export function depot(dock:Lots,lights:Lamps,width:number,kind:keyof typeof plans,hoists?:Block) {
  // Each terminal occupies the origin cell of a fresh, locally framed
  // harbour lot. Keep the caller's existing batch if one was supplied.
  if(!dock.lots.has(0))dock.lots.set(0,new Pier())
  const b=dock.at(0,0)
  if(b instanceof Pier)lights=b.sources(lights)
  terminal(dock,lights,0,0,width,plans[kind])
  if(kind==='ridge')coldStore(b,lights)
  else if(kind==='repair')shipyard(b,lights)
  else {
    for(const k of [-1,1]) b.box(width*.5,YARD,-86+k*32,width,.23,.57,steel)
    for(const x of [78,204,318]) yardCrane(b,lights,x,hoists)
  }
}
