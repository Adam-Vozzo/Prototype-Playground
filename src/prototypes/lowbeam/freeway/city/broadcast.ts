import { Block } from '../../harbour/geometry.ts'
import { dye, GLASS, OFFICE, type RGB, type V } from '../../harbour/surfaces.ts'
import { arc, sodium } from '../../harbour/water.ts'
import type { Blocks } from './blocks.ts'
import { yard } from './shore.ts'

const steel: RGB=[.031,.044,.057]
const chalk: RGB=[.19,.204,.21]
const vermilion: RGB=[.42,.062,.013]
const lamp: RGB=[1,.32,.064]

// The broadcast mast between the two ramps. A square truss tapers into
// the enclosed lift shaft. The two outside antenna stages sit above the
// public gallery. The feet and cross braces meet on the transfer roof.
export function broadcast(city: Blocks,x: number,z: number) {
  const b=new Block(),foot=yard+11.4
  b.box(x,yard,z,51,10.6,51,steel,{style:OFFICE,u:4,v:17,cols:13,rows:3,gain:.94})
  b.box(x,yard+10.6,z,52,.8,52,chalk,undefined,true)
  b.box(x,foot,z,4.8,96,4.8,steel)
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]]
  const levels=[[0,21],[12,16.2],[24,12.4],[36,9.6],[48,7.8],[60,6.6],[72,5.7],
    [84,5],[96,4.55],[108,4.12],[120,3.78],[132,3.29],[144,2.62],[156,1.86]]
  function leg(i: number,j: number): V {
    const [a,c]=corners[i%4],[h,r]=levels[j]
    return [x+a*r,foot+h,z+c*r]
  }
  for (let i=0;i<4;i++) {
    const [mx,,mz]=leg(i,0)
    b.box(mx,foot,mz,5.6,3.5,5.6,steel)
    b.box(mx,foot+3.46,mz,5.8,.53,5.8,chalk)
    for (let j=0;j<levels.length-1;j++) {
      const a=leg(i,j),c=leg(i+1,j),d=leg(i,j+1),f=leg(i+1,j+1)
      const tint=j>5 && j%4<2?chalk:vermilion
      const w=1.73-j*.079
      b.beam(a,d,w,dye(tint,1.09),w,.62)
      b.beam(a,c,.65,steel,.6)
      b.beam(a,f,.47,dye(tint,.8),.46,.6)
      b.beam(c,d,.47,dye(tint,.71),.46,.6)
      if (j<6) {
        const pin: V=[(d[0]+f[0])*.5,d[1],(d[2]+f[2])*.5]
        b.beam(a,pin,.28,chalk)
        b.beam(c,pin,.28,chalk)
      }
      if (j===0 || j===4 || j===9 || j===12) {
        b.box(a[0],a[1],a[2],2.65,.53,2.71,dye(tint,.56),undefined,true)
        city.lamp([a[0],a[1]+.64,a[2]],lamp,1.6,3.7)
      }
    }
  }
  function gallery(level: number,r: number) {
    const y=foot+level
    b.cylinder(x,y-3,z,r*.63,3,steel,20,r)
    b.cylinder(x,y,z,r,.69,dye(sodium,1.53),20)
    b.cylinder(x,y+.69,z,r*.96,5.5,steel,20)
    b.cylinder(x,y+6.14,z,r+.56,.92,dye(chalk,.64),20)
    b.cylinder(x,y+7.05,z,r+.21,.42,dye(sodium,1.6),20)
    for (let j=0;j<20;j++) {
      const polar=(k: number,h: number): V=>[x+r*Math.cos(k*Math.PI*.1),y+h,z-r*Math.sin(k*Math.PI*.1)]
      const p=polar(j,1.42),q=polar(j+1,1.42)
      b.face(p,q,polar(j+1,5.48),polar(j,5.48),steel,{style:GLASS,u:j*2,v:4,cols:2,rows:1,gain:1.72})
      b.beam(p,polar(j,6.18),.33,chalk)
      if (j%5===0) {
        const [a,h,c]=polar(j,7.96)
        b.box(a,y+7.47,c,.32,.64,.32,steel)
        city.beacon(a,h+.31,c,4.23)
        city.lamp(polar(j,.26),lamp,2.37,6,true)
      }
    }
  }
  gallery(66,14.8)
  gallery(126,8.4)
  b.cylinder(x,foot+154,z,3.36,3.11,steel,12)
  for (let i=0;i<7;i++) {
    const y=foot+157+i*6
    b.cylinder(x,y,z,1.5-i*.18,6,i%2?chalk:vermilion,8,1.32-i*.18)
    if (i<4) b.cylinder(x,y,z,2.88-i*.41,.43,steel,8)
    if (i===3) b.cylinder(x,y+.52,z,1.24,.57,dye(arc,.79),8)
  }
  city.beacon(x,foot+199.45,z,4.23)
  return b
}
