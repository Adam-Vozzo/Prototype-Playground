import * as T from 'three'
import { Block } from '../../harbour/geometry.ts'
import { sign, HOTEL_SIGN, MARKET, SHIOJI } from '../../harbour/signs.ts'
import { dye, GLASS, HOTEL, OFFICE, SHED, type RGB, type V } from '../../harbour/surfaces.ts'
import { arc, sodium } from '../../harbour/water.ts'
import type { Blocks } from './blocks.ts'
import type { Parcels } from './parcels.ts'
import type { Structure } from './port.ts'
import { inside, islands, yard } from './shore.ts'
import { basin, cement, elevator } from './kilns.ts'

const blue:RGB=[.21,.65,.99],amber:RGB=[1,.44,.112]
const stone:RGB=[.027,.036,.044],silver:RGB=[.074,.089,.102],steel:RGB=[.012,.018,.026]
const walls=(style:number,cols:number,rows:number,u:number,v:number,gain:number)=>({style,cols,rows,u,v,gain})

// A pair of chamfered office towers, linked above a narrow courtyard.
// The parapets fold in opposite directions across the upper lounges.
function gardens(b: Block,city: Blocks,x: number,z: number) {
  b.box(x,yard,z,117,19,57,stone,walls(OFFICE,31,5,7,4,1.18))
  b.box(x,yard+18.7,z,118,.82,58,silver)
  // A 24 m clear span between the two inner faces. The four truss bays
  // carry the floor and each end bears on a corbel under the glazing.
  b.box(x,73,z,24.6,10,14,steel,walls(GLASS,8,3,3,2,1.14),true)
  b.box(x,71.92,z,25.1,1.15,14.76,steel,undefined,true)
  b.box(x,82.97,z,24.69,.66,14.77,silver,undefined,true)
  for (const s of [-1,1]) {
    const edge=z+s*7.28
    b.box(x+s*11.66,70.03,z,2.6,1.9,15.1,stone,undefined,true)
    b.box(x,72.13,edge,24.91,.24,.51,dye(blue,.73),undefined,true)
    // Three floors share the ten-metre glazing. Keep both slab noses on
    // the spandrels and the narrow posts between the truss nodes.
    for (const floor of [1,2])
      b.box(x,73+10*floor/3-.14,edge-.1*s,24.72,.28,.4,stone,undefined,true)
    for (let i=0;i<4;i++) {
      const u=x-12+i*6
      b.box(u+3,73,edge-.17*s,.13,10,.27,steel)
      b.beam([u,i%2?82.98:73,edge],[u+6,i%2?73:82.98,edge],.48,silver)
    }
  }
  for(let i=0;i<=4;i++) {
    const u=x-12+i*6
    b.box(u,71.56,z,.5,.42,14.69,stone,undefined,true)
    for(const s of [-1,1]) b.box(u,73,z+s*7.28,.44,10,.48,steel)
  }
  const plan=[[-21,15],[-15,21],[15,21],[21,15],[21,-15],[15,-21],[-15,-21],[-21,-15]]
  for (const side of [-1,1]) {
    const cx=x+side*33,top=side===1?188:132
    const point=(i:number,y:number,scale=1):V=>{
      const [a,c]=plan[i%8]
      return [cx+scale*a,y,z+scale*c]
    }
    const crown=(i:number)=>top+18+side*plan[i%8][0]*.72
    for (let i=0;i<8;i++) {
      const j=i+1
      let base=yard+19
      for (const [n,t] of [44,84,top-24,top].entries()) {
        b.face(point(i,base),point(j,base),point(j,t),point(i,t),stone,
          walls(GLASS,i%2?9:2,Math.round((t-base)/3.68),i*3,n*7,1.51),.71)
        b.beam(point(i,t,1.007),point(j,t,1.007),.93,silver)
        b.beam(point(i,t-.73,1.007),point(j,t-.73,1.007),.34,steel)
        base=t
      }
      b.face(point(i,top),point(j,top),point(j,crown(j)),point(i,crown(i)),silver,undefined,.22)
      b.beam(point(i,top+2),point(j,top+2),.96,dye(blue,.82))
      b.beam(point(i,yard+19),point(i,crown(i)),1.36,steel)
      b.beam(point(i,top-32,1.031),point(i,crown(i),1.031),.57,dye(blue,.81))
      b.beam(point(i,crown(i)),point(j,crown(j)),1.48,dye(blue,1.14))
      b.face(point(i,crown(i)),point(j,crown(j)),[cx,top+13,z],[cx,top+13,z],steel)
      if (i%2===0) {
        city.lamp(point(i,crown(i)+.51),blue,3.35,8)
        city.beacon(...point(i,crown(i)+1.72),2)
      }
    }
  }
}

// The cylindrical hotel faces the illuminated wheel across the street.
function club(b: Block,city: Blocks,x: number,z: number) {
  const n=24
  const point=(i:number,r:number,y:number):V=>
    [x+r*Math.cos(i*Math.PI*2/n),y,z-r*Math.sin(i*Math.PI*2/n)]
  // Fascias carry the strip lights. Keep the whole roof and soffit out
  // of the emission colour, especially when looking down in photo mode.
  function ring(r:number,y:number,width:number,gain:number) {
    const light=dye(sodium,gain)
    for(let i=0;i<n;i++) b.face(point(i,r,y),point(i+1,r,y),
      point(i+1,r,y+width),point(i,r,y+width),light)
  }
  b.cylinder(x,yard,z,31,12.64,stone,n)
  b.cylinder(x,8.06,z,35,1.23,stone,n)
  ring(35.08,8.37,.48,.84)
  for(let i=0;i<n;i++){
    b.face(point(i,31.25,yard),point(i+1,31.25,yard),point(i+1,31.25,8.07),point(i,31.25,8.07),
      steel,walls(GLASS,3,3,i*3,13,.95))
    b.beam(point(i,34.1,yard),point(i,34.1,8.1),.84,silver)
    b.face(point(i+1,35,8.06),point(i,35,8.06),point(i,31,8.06),point(i+1,31,8.06),steel)
    if(i%3===0)city.lamp(point(i,33.6,7.84),sodium,1.92,3.16)
  }
  for (let j=0;j<5;j++) {
    const y=9.29+21*j,r=28-j*.69
    for (let i=0;i<n;i++) {
      b.face(point(i,r,y),point(i+1,r,y),point(i+1,r,y+20.42),point(i,r,y+20.42),silver,
        walls(HOTEL,2,6,i*2+3,j*6,1.5),.52)
      b.beam(point(i,r,y),point(i,r,y+20.63),.44,i%4?stone:dye(amber,.21))
      if (i%6===0 && j===4) city.lamp(point(i,r+.32,y+20.71),sodium,2.71,5.18)
    }
    b.cylinder(x,y+20.4,z,r+.87,.6,stone,n)
    ring(r+.96,y+20.51,.34,j===4?.91:.49)
  }
  b.cylinder(x,114.29,z,22,4,steel,n)
  b.cylinder(x,118.29,z,23,4,silver,n,32)
  b.cylinder(x,122.29,z,31,7.3,stone,n)
  for (let i=0;i<n;i++) {
    // Close the overhanging floor between the struts. The underside is
    // visible from Hotel Row, the two levels are visible from above.
    b.face(point(i,23,122.29),point(i+1,23,122.29),point(i+1,31,122.29),point(i,31,122.29),stone,undefined,.42)
    b.face(point(i,31.2,122.48),point(i+1,31.2,122.48),point(i+1,31.2,129),point(i,31.2,129),
      steel,walls(GLASS,2,2,i*2,4,1.79))
    b.face(point(i,31.29,125.6),point(i+1,31.29,125.6),point(i+1,31.29,125.87),point(i,31.29,125.87),silver,undefined,.46)
    b.face(point(i,31,129.59),point(i+1,31,129.59),point(i+1,32,129.59),point(i,32,129.59),stone)
    b.beam(point(i,22.78,118.28),point(i,31.7,122.39),.69,silver)
    b.beam(point(i,31.31,122.39),point(i,31.31,129.64),.43,silver)
    b.beam(point(i,31.31,123.07),point(i+1,31.31,123.07),.28,steel)
    if(i%6===0)city.beacon(...point(i,30,131),4)
  }
  b.cylinder(x,129.59,z,32,1.25,silver,n,31)
  ring(31.99,129.72,.72,1.02)
  b.cylinder(x,130.84,z,14,6,steel,n,6)
  for(let i=0;i<n;i+=3) {
    const [a,y,c]=point(i,19,130.84)
    b.cylinder(a,y,c,2.17,1.64,stone,10)
    b.cylinder(a,y+1.64,c,1.71,.23,steel,10)
  }
  sign(b,x+28.45,16,z,0,-13,6.5,HOTEL_SIGN,1.04)
}

// West-facing clerestories over the covered unloading aisles. The long
// illuminated west frontage appears before the driver reaches Salt Market.
function hall(b: Block,city: Blocks,x: number,z: number) {
  b.box(x,yard,z,143,20,47,stone,walls(SHED,24,4,3,9,.81))
  const y=yard+20
  for (let i=0;i<8;i++) {
    const a=x-71.5+i*17.875
    const p=(dx:number,dy:number,k:number):V=>[a+dx,y+dy,z+23.5*k]
    b.face(p(0,0,-1),p(0,0,1),p(0,8,1),p(0,8,-1),silver,walls(OFFICE,13,2,i,6,1.59))
    b.face(p(0,8,1),p(17.875,0,1),p(17.875,0,-1),p(0,8,-1),silver)
    for(const k of [-1,1]) {
      const foot=p(0,0,k),tip=p(0,8,k),eave=p(17.875,0,k)
      b.face(foot,k>0?eave:tip,k>0?tip:eave,foot,stone)
      b.beam(p(0,8,k),p(17.875,0,k),.46,steel)
      b.box(a+8.925,yard,z+23.58*k,12.85,6.12,.49,steel)
      b.box(a+8.925,yard+6.12,z+24.61*k,15.22,.63,4.18,stone,undefined,true)
      city.lamp([a+8.925,yard+5.69,z+26.12*k],i%3?arc:sodium,2.91,4.13)
    }
  }
  for(const k of [-1,1]) {
    b.box(x,y-4.9,z+23.56*k,144,.51,.68,dye(arc,.43))
    b.box(x,y-.47,z+23.5*k,144,.64,1.29,steel)
  }
  sign(b,x-71.63,y-10.54,z,0,17,8.5,MARKET,1.18)
  sign(b,x+45,y-11.87,z+23.91,14,0,6.8,SHIOJI,1.39)
}

type Group=typeof hall
export function* addresses(city: Blocks,sites: Parcels,pieces: Structure[]) {
  function site(name:string,builder:Group,w:number,d:number,candidates:number[][]) {
    for (const [x,z] of candidates) {
      if (sites.distance(x,z,w,d)<16 || !sites.free(x,z,w,d)) continue
      if (!islands.some(([,shape])=>inside(shape,x,z,Math.hypot(w,d)*.5))) continue
      const b=new Block()
      builder(b,city,x,z)
      sites.reserve(x,z,w+8,d+8)
      pieces.push({name,geometry:b.finish(),frame:new T.Matrix4()})
      return
    }
  }
  site('Glass Mile gardens',gardens,122,62,[[903,-1284],[952,-1236],[1091,-1325]])
  site('Promenade club',club,74,74,[[2006,1878],[1893,1842],[2070,1981]])
  yield
  site('Market sheds',hall,148,56,[[-4883,1645],[-4769,1736],[-4714,1751]])
  yield
  site('West Terminal elevator',elevator,163,52,[[-3404,-2342],[-3551,-2395]])
  site('Kiln Cut elevator',cement,163,52,[[-2225,-1195],[-2616,-1232]])
  yield
  site('East Cut elevator',elevator,163,52,[[3973,-1782],[3794,-1864]])
  site('Basin elevator',basin,163,52,[[4402,1719],[4253,1782]])
  yield
}
