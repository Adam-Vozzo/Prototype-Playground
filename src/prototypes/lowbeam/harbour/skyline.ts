import type { Block, Lots } from './geometry'
import { dye, GLASS, HOTEL, OFFICE, YARD, type RGB, type V } from './surfaces'
import { arc, sodium, type Lamps } from './water'
import { HOTEL_SIGN, sign } from './signs'

const silver: RGB = [.034,.042,.053]
const shadow: RGB = [.006,.01,.017]

// Paired, unequal crowns facing the start of the straight. A short glazed
// walkway crosses the slot between the towers, far above their common podium.
function pair(b: Block, lights: Lamps, x: number, z: number) {
  const flash: RGB = [.51,.78,1]
  b.box(x,YARD,z,102,19,48,silver,{style:OFFICE,cols:28,rows:5,gain:.45,u:7,v:19})
  b.box(x,YARD+19,z,103,.72,49,shadow,undefined,true)
  for(const side of [-1,1]) {
    const centre = x+side*30
    const n=z-17, f=z+17
    const outer = centre+side*16, inner=centre-side*16
    const stories=side<0 ? 30 : 36
    const h=stories*3.65, top=YARD+19.72+h
    const roof=top+18
    b.box(centre,YARD+19.72,z,32,h,34,silver,{
      style:GLASS,cols:10,rows:stories,gain:.79,u:side*6,v:17+side*5,
    })
    for(const dir of [-1,1]) {
      const wall=z+dir*17
      for(const x0 of [inner,outer,centre]) b.box(x0,YARD+19.72,wall,1.36,h,.95,silver)
      const a: V = [outer,top,wall], v: V=[inner,top,wall], c: V=[inner,roof,wall]
      if(dir*side>0) b.face(a,c,v,v,silver)
      else b.face(v,c,a,a,silver)
      b.beam(a,c,1.02,dye(flash,1.28),1.02)
      b.beam(c,[inner,top-12,wall],.67,dye(flash,.79))
    }
    const left=side>0 ? inner : outer, right=side>0 ? outer : inner
    const yL=side>0 ? roof : top, yR=side>0 ? top : roof
    b.face([left,yL,f],[right,yR,f],[right,yR,n],[left,yL,n],shadow)
    b.box(inner,top,z,1,18,34,silver)
    b.box(inner,roof,z,1.11,.78,34.6,dye(flash,.82))
    b.box(inner,roof,z,.42,14,.42,silver)
    lights.beacon(inner,roof+14.2,z,2.4)
    for(const offset of [0,13,61]) {
      b.box(centre,top-offset-.56,z,32.5,.62,34.9,shadow)
      b.box(centre,top-offset-1.15,z,32.7,.43,35.1,dye(flash,offset===0 ? .69 : .15))
    }
    b.box(outer,YARD+19.72,z,1.5,h,4.24,silver)
  }
  b.box(x,65,z,29,8.2,12,shadow,{style:OFFICE,cols:12,rows:2,gain:1.2,u:4,v:32},true)
  b.box(x,72.92,z,29,.66,13.2,dye(sodium,.58))
  b.box(x,64.58,z,29,.43,13.2,silver,undefined,true)
}

// The eastern edge of the city steps down to the water. The curve is made
// of individual glass bays rather than wrapping planar UVs round the tower.
function hotel(b: Block, lights: Lamps, x: number, z: number, floors: number, r: number) {
  const segments=16, style={style:HOTEL,cols:3,rows:floors,gain:1.18,u:0,v:10}
  const h=floors*3.5, top=YARD+h
  for (let i=0; i<segments; i++) {
    const a=i*Math.PI*2/segments, next=(i+1)*Math.PI*2/segments
    const px = x + Math.cos(a)*r, pz = z - Math.sin(a)*r
    const qx = x + Math.cos(next)*r, qz = z - Math.sin(next)*r
    style.u = i*3
    b.face([px,YARD,pz],[qx,YARD,qz],[qx,top,qz],[px,top,pz],
      dye(silver,.66+.32*Math.sin(a-1.14)),style,.44)
    if(i%2===0) {
      b.box(px,YARD,pz,1.33,h+1.1,1.33,silver)
      b.box(px,top-10.5,pz,1.39,10.92,1.39,dye(arc,.085))
    }
    if(i%4===0) {
      b.box(px,YARD,pz,2.55,h*.41,2.55,shadow)
      b.box(px,YARD+h*.41,pz,2.58,.39,2.58,dye(sodium,.53))
    }
  }
  // An occupied sky lounge sits below the three recessed service decks.
  b.cylinder(x,top-5.17,z,r+.56,.75,shadow,16)
  b.cylinder(x,top-4.42,z,r+.45,1.36,dye(sodium,.34),16)
  b.cylinder(x,top-3.06,z,r+.79,.58,silver,16)
  b.cylinder(x,top-h*.43,z,r+.6,1.96,shadow,16)
  b.cylinder(x,top-h*.43+1.96,z,r+.84,.53,dye(arc,.116),16)
  for (let j=0; j<3; j++) {
    const y=top+j*4.1
    b.cylinder(x,y,z,r-j*2.3,3.72,shadow,16)
    b.cylinder(x,y+3.72,z,r-j*2.3+.6,.61,dye(arc,.67),16)
  }
  b.cylinder(x,top+12.3,z,6,3.6,silver,12)
  if(floors===30) {
    b.box(x-r-.75,top-16,z,1.95,6.8,24.57,shadow,undefined,true)
    sign(b,x-r-1.85,top-15.85,z,0,12,6.45,HOTEL_SIGN,1.04)
  }
  lights.beacon(x,top+16.26,z,4.47)
}

export function skyline(lots: Lots, lights: Lamps) {
  pair(lots.at(53,-515),lights,53,-515)
  const hotelRow=lots.at(2260,72)
  hotel(hotelRow,lights,2243,39,30,23)
  hotel(hotelRow,lights,2227,108,23,20)
  hotel(hotelRow,lights,2213,165,16,17)
}
