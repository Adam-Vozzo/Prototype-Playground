import { Block } from '../geometry'
import { dye, SEA, YARD, type RGB, type V } from '../surfaces'
import { arc, sodium, type Lamps } from '../water'
import { office, saloon, upperDeck } from './paint'

const concrete: RGB=[.036,.049,.059], rubber: RGB=[.006,.011,.015]
const enamel: RGB=[.145,.182,.197], navy: RGB=[.008,.031,.049]
const orange: RGB=[.345,.104,.021], brass: RGB=[.33,.192,.061]

// A short double-deck ferry alongside the landing. The forward sections
// narrow and rake out to the stem. All heights are measured from the sea.
function ferry() {
  const b=new Block()
  const sections=[[-26,3.76,.12],[-23,5.17,.01],[-15,5.52,0],[10,5.52,0],
    [17,5.22,.27],[22,3.76,.62],[25,2.11,.98],[27,0,1.32]]
  const at=([x,w,rise]:number[],k:number,h:number):V=>{
    const lift=Math.min(1,Math.max(0,(h-1)*.5))
    return [x+(x>17?(h-3)*.46:0),SEA+h+rise*lift,w*k*(1-(1-lift)*.1)]
  }
  for(let i=1;i<sections.length;i++){
    const a=sections[i-1],c=sections[i]
    b.face(at(a,1,3.11),at(c,1,3.11),at(c,-1,3.11),at(a,-1,3.11),concrete)
    for(const k of [-1,1]){
      const l=k>0?a:c,r=k>0?c:a
      function plate(h:number,t:number,tint:RGB){
        b.face(at(l,k,h),at(r,k,h),at(r,k,t),at(l,k,t),tint,undefined,.54)
      }
      plate(-.65,.36,dye(orange,.29))
      plate(.36,2.15,navy)
      plate(2.15,2.4,rubber)
      plate(2.4,3.11,enamel)
      b.beam(at(l,k,3.89),at(r,k,3.89),.092,enamel)
      b.beam(at(l,k,3.08),at(l,k,3.9),.09,concrete)
    }
  }
  const stern=sections[0]
  b.face(at(stern,-1,-.66),at(stern,1,-.66),at(stern,1,3.11),at(stern,-1,3.11),navy)
  for(let j=0;j<2;j++){
    const y=SEA+3.11+j*3.11,k=j?3.58:4.69
    const x=j?-.25:-3.5,w=j?25:33
    b.box(x,y,0,w,2.96,k*2,enamel)
    b.box(x,y+2.93,0,w+3.2,.19,k*2+1.16,dye(enamel,1.52),undefined,true)
    b.box(x,y+.49,0,w+.13,.27,k*2+.17,j?orange:navy)
    for(const side of [-1,1]){
      const l=x-side*(w/2-1),r=x+side*(w/2-1),z=side*(k+.09)
      b.face([l,y+1,z],[r,y+1,z],[r,y+2.66,z],[l,y+2.66,z],
        j?[1.15,.98,.62]:[.59,.83,.94],j?upperDeck:saloon,.71)
      b.box(x,y+2.78,side*(k+.41),w-1,.071,.13,dye(sodium,j?.82:.29))
    }
  }
  // Recessed wheelhouse glass, eyebrow, two uptakes and a radar tree.
  const y=SEA+9.33
  b.box(8,y,0,7.53,1.19,7.03,enamel)
  b.box(8,y+1.17,0,7.43,1.58,6.9,[.038,.085,.101])
  b.box(8,y+2.71,0,8.88,.28,8.07,dye(enamel,1.36),undefined,true)
  for(const side of [-1,1]){
    b.cylinder(-7,y,side*2.17,1.29,2.77,orange,8,1.02)
    b.cylinder(-7,y+2.77,side*2.17,1.03,.77,rubber,8)
    for(const i of [-1,0,1]) b.box(8+i*3.56,y+1.16,side*3.47,.15,1.58,.16,enamel)
    b.beam([4.26,y+2.74,side*1.87],[5.33,y+6.78,side*.31],.17,enamel)
    b.box(-15,y-3.11,side*3.2,3.42,.92,1.04,brass)
    b.box(9,y+2.99,side*3.31,1.28,.34,.36,side>0?[.02,2.3,.98]:[2,.021,.005])
  }
  for(const i of [-1,0,1]) b.box(11.76,y+1.16,i*3.29,.18,1.58,.15,enamel)
  b.box(5.36,y+2.88,0,.33,6.7,.33,enamel)
  b.box(5.36,y+6.68,0,3.67,.21,.36,enamel,undefined,true)
  b.box(8,y+3,0,1,.82,1,concrete)
  b.box(8,y+3.79,0,3.04,.32,.72,enamel,undefined,true)
  b.box(-20.09,SEA+4.26,0,.22,1.55,7.89,navy)
  b.box(-20.21,SEA+4.53,0,.06,.89,3.74,dye(sodium,.21))
  b.box(-26.03,SEA+1.87,0,.24,.39,7.47,rubber)
  return b
}

export function landing(lights:Lamps) {
  const b=new Block()
  // Close the gap under the existing promenade lights west of the road.
  b.box(-78.5,SEA-1,16.5,11,4.5,393,concrete)
  b.box(-80.64,SEA-1,217,6.72,4.5,8,concrete)
  b.box(-78.5,SEA-1,278,11,4.5,114,concrete)
  b.box(-83.68,YARD,89,1.22,.56,492,dye(concrete,2.1))
  for(let z=-148;z<335;z+=17.5) b.box(-84.16,SEA,z,.77,4.1,1.31,rubber)
  const x=-117,z=-151
  const dock=z-12
  b.box(-120.5,SEA-1,dock,73,4.5,11.1,concrete)
  b.box(-120.5,YARD,dock+5.23,73,.24,.71,enamel)
  const face=dock+5.59, tide=dye(concrete,.33)
  b.face([-157,SEA,face],[-84,SEA,face],[-84,SEA+1.04,face],[-157,SEA+1.04,face],tide,undefined,.32)
  b.face([-84.03,SEA,-180],[-84.03,SEA,335],[-84.03,SEA+.82,335],[-84.03,SEA+.82,-180],tide,undefined,.31)
  for(let u=-153;u<-84;u+=8){
    b.box(u,SEA,dock+5.76,1.48,3.9,.74,rubber)
    b.box(u,YARD,dock+4.41,.84,.67,.86,brass)
    b.face([u+1,YARD,face],[u+3.22,YARD,face],[u+3.22,YARD+.24,face],[u+1,YARD+.24,face],brass)
  }
  b.box(-128,YARD,dock-1.53,34,4.96,7.16,navy)
  b.face([-144,YARD+.83,dock+2.1],[-112,YARD+.83,dock+2.1],
    [-112,YARD+4.51,dock+2.1],[-144,YARD+4.51,dock+2.1],enamel,office)
  b.box(-128,YARD+4.86,dock-.77,37,.54,9.52,concrete,undefined,true)
  b.append(ferry(),x,z,0)
  for(const k of [-1,1]){
    b.beam([x+k*21,SEA+3.52,z-4.52],[x+k*28,YARD+.54,dock+4.43],.124,brass)
    lights.lamp([x+k*14,SEA+6.05,z+5.46],sodium,2.81,3.34,true)
  }
  lights.lamp([x+9,SEA+12.67,z+3.63],[.1,1,.65],2.66,2.69,true)
  lights.lamp([x+5.36,SEA+19.14,z],arc,2.54,3.17,true)
  for(const u of [-153,-100,-89]){
    b.box(u,YARD,dock+3.7,.27,10,.27,concrete)
    b.box(u,YARD+9.87,dock+3.7,1.49,.44,.82,enamel,undefined,true)
    lights.lamp([u,YARD+9.72,dock+4.14],arc,2.42,4.1,true)
  }
  return b
}
